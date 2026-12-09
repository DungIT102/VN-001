// PRD-13 AC-T06-P1: phan tu LCP, loading/fetchpriority, currentSrc vs rect x DPR vs widths, danh sach request JS.
// Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/list-collections-lcp.cjs [path=/collections] [out.json]
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const WIDTHS = [240, 360, 480, 720, 960, 1440];
(async () => {
  const path = process.argv[2] || '/collections';
  const out = process.argv[3];
  const results = [];
  for (const [w, h, dpr, mobile] of [[375, 812, 2, true], [1440, 900, 1, false]]) {
    const { browser, page, context } = await openPreview({
      path, viewport: { width: w, height: h },
      contextOptions: { deviceScaleFactor: dpr, isMobile: mobile },
    }).catch(e => { throw e; });
    const js = [];
    page.on('request', r => { if (r.resourceType() === 'script') js.push(r.url().replace(/\?.*/, '').split('/').slice(-2).join('/')); });
    await page.addInitScript(() => {
      window.__lcp = null;
      new PerformanceObserver(l => { const e = l.getEntries().pop(); window.__lcp = { url: e.url, t: e.startTime, size: e.size, tag: e.element && e.element.tagName, cls: e.element && e.element.className }; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const info = await page.evaluate(() => {
      const lcp = window.__lcp;
      const imgs = [...document.querySelectorAll('.collection-card__image')].map(i => ({ loading: i.loading, fp: i.getAttribute('fetchpriority'), cur: i.currentSrc, rw: Math.round(i.getBoundingClientRect().width), top: Math.round(i.getBoundingClientRect().top) }));
      const el = [...document.querySelectorAll('img')].find(i => lcp && i.currentSrc.split('?')[0] === lcp.url.split('?')[0]);
      return { lcp, nImgs: imgs.length, imgs: imgs.slice(0, 12), lcpEl: el ? { loading: el.loading, fp: el.getAttribute('fetchpriority'), currentSrc: el.currentSrc, rw: el.getBoundingClientRect().width, sizes: el.sizes } : null,
        hrefScripts: [...document.scripts].map(s => (s.src || 'inline').replace(/\?.*/, '').split('/').slice(-1)[0]) };
    });
    const m = info.lcpEl && /[?&]width=(\d+)/.exec(info.lcpEl.currentSrc);
    info.chosenWidth = m ? +m[1] : null;
    info.needPx = info.lcpEl ? Math.round(info.lcpEl.rw * dpr) : null;
    info.smallestWidthGE = info.needPx ? WIDTHS.find(x => x >= info.needPx) || 1440 : null;
    info.viewport = w; info.dpr = dpr; info.jsRequests = js;
    results.push(info);
    await browser.close();
  }
  console.log(JSON.stringify(results, null, 1));
  if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
