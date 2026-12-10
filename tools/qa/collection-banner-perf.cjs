// PRD-15 collection-banner T06 P1/P2 (chromium, chay tu tools/):
// STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/collection-banner-perf.cjs <out.json> [runs=3]
// P1: LCP element/url/ms, request priority (CDP initialPriority), loading/fetchpriority, so request anh banner, script so voi "/".
// P2: layout-shift theo nguon (trong #CollectionBanner-* / header / khac), chan font (route), 375 & 1440, anh (all-dresses) + plain (best-sellers).
const fs = require('fs');
const { openPreview, safeGoto, STORE } = require('./preview.cjs');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const INIT = () => {
  window.__lcp = null; window.__shifts = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = { t: e.startTime, url: e.url, tag: e.element && e.element.tagName, cls: e.element && String(e.element.className), id: e.element && e.element.id, size: e.size }; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__shifts.push({ v: e.value, t: e.startTime, inp: e.hadRecentInput, src: (e.sources || []).map((s) => { const n = s.node; if (!n || !n.closest) return '?'; const inB = n.closest('[id^="CollectionBanner-"],.collection-banner') ? 'banner' : (n.closest('header,.site-header,#shopify-section-header,[id*=header]') ? 'header' : 'other'); return inB + ':' + n.tagName + '.' + String(n.className).slice(0, 40); }) }); }).observe({ type: 'layout-shift', buffered: true });
};
async function run(context, path, width, blockFonts) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: width < 600 ? 812 : 900 });
  await page.addInitScript(INIT);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const reqs = [];
  cdp.on('Network.requestWillBeSent', (e) => reqs.push({ url: e.request.url, prio: e.request.initialPriority, type: e.type }));
  if (blockFonts) await page.route('**/*', (r) => (r.request().resourceType() === 'font' ? r.abort() : r.continue()));
  await safeGoto(page, STORE + path, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const d = await page.evaluate(() => {
    const img = document.querySelector('[id^="CollectionBanner-"] img, .collection-banner img');
    const res = performance.getEntriesByType('resource');
    return {
      lcp: window.__lcp, shifts: window.__shifts,
      img: img && { loading: img.loading, fp: img.getAttribute('fetchpriority'), cur: img.currentSrc, w: img.naturalWidth, rw: img.clientWidth, sizes: img.sizes },
      scripts: res.filter((r) => r.initiatorType === 'script' || /\.js(\?|$)/.test(r.name)).map((r) => r.name.replace(/\?.*/, '').replace(/^.*\/\//, '')),
      domScripts: [...document.scripts].map((s) => s.src).filter(Boolean).map((u) => u.replace(/\?.*/, '').replace(/^.*\/\//, '')),
    };
  });
  await page.close();
  return { d, reqs };
}
(async () => {
  const out = process.argv[2] || 'cb-perf.json'; const N = +(process.argv[3] || 3);
  const { browser, context } = await openPreview({ path: '/' });
  const res = {};
  const home = await run(context, '/', 1440, false);
  res.homeScripts = home.d.domScripts;
  for (const [name, p] of [['img', '/collections/all-dresses'], ['plain', '/collections/best-sellers']]) {
    for (const w of [375, 1440]) {
      const key = name + '@' + w; const lcpT = []; const runs = [];
      for (let i = 0; i < N; i++) {
        const { d, reqs } = await run(context, p, w, false);
        lcpT.push(d.lcp && d.lcp.t);
        const bannerReqs = d.img ? reqs.filter((r) => r.type === 'Image' && /\/cdn\/shop\//.test(r.url) && d.img.cur && r.url.split('?')[0] === d.img.cur.split('?')[0]) : [];
        const allImg = reqs.filter((r) => r.type === 'Image' && /\/cdn\/shop\//.test(r.url)).map((r) => r.prio + ' ' + r.url.replace(/^.*\/files\//, '').slice(0, 60));
        runs.push({ lcp: d.lcp, img: d.img, bannerReqPrio: bannerReqs.map((r) => r.prio), allImg, domScripts: d.domScripts, extraScripts: d.domScripts.filter((s) => !home.d.domScripts.includes(s)), shiftsNoFont: null });
        await new Promise((r) => setTimeout(r, 1500));
      }
      const cl = [];
      for (let i = 0; i < N; i++) {
        const { d } = await run(context, p, w, true);
        const tot = d.shifts.filter((s) => !s.inp);
        const by = {}; for (const s of tot) { const k = [...new Set(s.src.map((x) => x.split(':')[0]))].join('+') || 'none'; by[k] = (by[k] || 0) + s.v; }
        cl.push({ total: tot.reduce((a, s) => a + s.v, 0), by, detail: tot.map((s) => ({ v: +s.v.toFixed(5), t: Math.round(s.t), src: s.src })) });
        await new Promise((r) => setTimeout(r, 1500));
      }
      res[key] = { lcpMedian: med(lcpT.filter(Boolean)), lcpAll: lcpT, runs, cls: cl };
      console.error('done', key);
    }
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
