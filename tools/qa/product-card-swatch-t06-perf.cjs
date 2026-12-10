/**
 * product-card-swatch-t06-perf.cjs — PRD-08b AC-T06-P1 (+ số HTML gzip thẻ swatch cho P2).
 * Mỗi viewport (375, 1440) chạy N lần, chưa tương tác: tổng request ảnh CDN, ảnh trong mọi <template> (tách
 * template[data-swatch-images] và template khác) có bị request không, phần tử LCP (tag, loading, fetchpriority),
 * thẻ swatch (số radio, số template), gzip outerHTML từng thẻ swatch.
 * Chạy từ tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239; node qa/product-card-swatch-t06-perf.cjs <out.json> [runs=3] ["/?view=qa-product-card"]
 */
const fs = require('fs');
const zlib = require('zlib');
const { openPreview } = require('./preview.cjs');
const [, , outFile = 'qa/.state/product-card-swatch-t06-perf.json', runsArg = '3', P = '/?view=qa-product-card'] = process.argv;
const VPS = [[375, 812, true], [1440, 900, false]];
const base = (u) => u.split('?')[0].split('/').pop();
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const INIT = () => {
  window.__lcp = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcpEl = e.element; window.__lcp.push({ t: Math.round(e.startTime), url: e.url }); } }).observe({ type: 'largest-contentful-paint', buffered: true });
};
const DOM = () => {
  const b = (u) => (u || '').split('?')[0].split('/').pop();
  const ss = (s) => (s || '').split(',').map((x) => b(x.trim().split(' ')[0])).filter(Boolean);
  const bs = (i) => [b(i.getAttribute('src')), ...ss(i.getAttribute('srcset'))].filter(Boolean);
  const cards = [...document.querySelectorAll('.product-card')];
  const dom = new Set(); const sw = []; const tplAll = [];
  cards.forEach((c, ci) => {
    c.querySelectorAll('img').forEach((i) => bs(i).forEach((x) => dom.add(x)));
    c.querySelectorAll('template').forEach((t) => {
      const isSw = t.hasAttribute('data-swatch-images');
      [...t.content.querySelectorAll('img')].forEach((i) => tplAll.push({ ci, isSw, bases: bs(i) }));
    });
    const radios = c.querySelectorAll('input[type=radio]').length;
    const swT = c.querySelectorAll('template[data-swatch-images]').length;
    if (radios || swT) sw.push({ ci, radios, swatchTemplates: swT, html: c.outerHTML });
  });
  const el = window.__lcpEl; let lcp = null;
  if (el) { const c = el.closest && el.closest('.product-card'); lcp = { tag: el.tagName, card: c ? cards.indexOf(c) + 1 : -1, loading: el.getAttribute('loading'), fp: el.getAttribute('fetchpriority') }; }
  return { cards: cards.length, dom: [...dom], tplAll, sw, lcp, lcpAll: window.__lcp };
};
(async () => {
  const result = {};
  for (const [w, h, mobile] of VPS) {
    const ctxOpt = mobile ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
    const runs = [];
    for (let r = 0; r < +runsArg; r++) {
      const { browser, context, page } = await openPreview({ path: P, viewport: { width: w, height: h }, contextOptions: ctxOpt });
      const R = {};
      try {
        await context.addInitScript(INIT);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        const reqs = [];
        page.on('request', (q) => reqs.push({ url: q.url(), type: q.resourceType() }));
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
        await page.waitForTimeout(2500);
        const d = await page.evaluate(DOM);
        const img = reqs.filter((q) => q.type === 'image' && /\/cdn\//.test(q.url)).map((q) => base(q.url));
        const rs = new Set(img); const dom = new Set(d.dom);
        const tplNotInDomRequested = d.tplAll.filter((t) => t.bases.some((x) => !dom.has(x) && rs.has(x)));
        const swTpl = d.tplAll.filter((t) => t.isSw);
        Object.assign(R, {
          cards: d.cards, imgReqTotal: img.length, imgReqUnique: rs.size,
          swatchTplImgs: swTpl.length, swatchTplImgsRequestedButNotInDom: swTpl.filter((t) => t.bases.some((x) => !dom.has(x) && rs.has(x))).length,
          swatchTplImgsAnyRequested: swTpl.filter((t) => t.bases.some((x) => rs.has(x))).length,
          allTplImgs: d.tplAll.length, allTplRequestedNotInDom: tplNotInDomRequested.length,
          lcp: d.lcp, lcpMs: d.lcpAll.length ? d.lcpAll[d.lcpAll.length - 1].t : null,
          swatchCards: d.sw.map((s) => ({ card: s.ci + 1, radios: s.radios, swatchTemplates: s.swatchTemplates, htmlBytes: Buffer.byteLength(s.html), gzip: zlib.gzipSync(s.html, { level: 9 }).length })),
        });
      } catch (e) { R.fatal = String(e).slice(0, 300); }
      runs.push(R);
      await browser.close();
    }
    result[w] = { runs, median: { imgReqTotal: med(runs.map((x) => x.imgReqTotal)), lcpMs: med(runs.map((x) => x.lcpMs)) } };
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { median: v.median, runs: v.runs.map((x) => ({ ...x, swatchCards: undefined })), swatchCards: v.runs[0].swatchCards }])), null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
