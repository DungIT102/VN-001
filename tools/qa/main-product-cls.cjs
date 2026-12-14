// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 node qa/main-product-cls.cjs "/products/<handle>?view=qa-main-product" [blockFonts=1] [runs=3] [outFile.json]
// AC-T02-P2 (main-product): CLS tải (layout-shift buffered) ở 1440x900 và 375x812; ghi tổng, tổng trong .main-product (nguồn là node nằm trong .main-product),
// nguồn từng entry (node, prev/cur rect), phần tử LCP (tagName, class, currentSrc) và trung vị các lượt.
// Kèm kiểm markup/mạng: loading + fetchpriority của img media đầu, img slide còn lại, img.carousel__thumb; số request ảnh zoom (width>=2000) trong lúc tải.
// blockFonts=1 chặn webfont (tách CLS do font swap).
const fs = require('fs');
const { openPreview } = require('./preview.cjs');

const OBS = () => {
  window.__ls = { entries: [], lcp: null };
  const root = () => document.querySelector('.main-product');
  const desc = (n) => { if (!n || n.nodeType !== 1) return n ? '#text(' + (n.parentElement ? n.parentElement.tagName.toLowerCase() : '') + ')' : null; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const r = root();
    window.__ls.entries.push({ t: e.startTime, v: e.value, input: e.hadRecentInput,
      inMain: (e.sources || []).some((s) => r && s.node && r.contains(s.node)),
      src: (e.sources || []).map((s) => ({ node: desc(s.node), inMain: !!(r && s.node && r.contains(s.node)), prev: rc(s.previousRect), cur: rc(s.currentRect) })) });
  } }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { const es = l.getEntries(); const e = es[es.length - 1];
    window.__ls.lcp = { t: Math.round(e.startTime), tag: e.element ? e.element.tagName.toLowerCase() : null, cls: e.element && typeof e.element.className === 'string' ? e.element.className : null, src: e.element ? (e.element.currentSrc || null) : null, url: e.url };
  }).observe({ type: 'largest-contentful-paint', buffered: true });
};
const r5 = (n) => +n.toFixed(5);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

(async () => {
  const [, , path = '/', blockFonts = '1', runsArg = '3', outFile = ''] = process.argv;
  const runs = +runsArg;
  const out = { path, runs: [], median: [], markup: [] };
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const rows = [];
    for (let run = 1; run <= runs; run++) {
      const { browser, context, page } = await openPreview({ path, viewport });
      const imgReqs = [];
      page.on('request', (r) => { if (r.resourceType() === 'image') imgReqs.push(r.url()); });
      if (blockFonts === '1') await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await page.evaluate(OBS);
      await page.waitForTimeout(2500);
      const { entries, lcp } = await page.evaluate(() => ({ entries: window.__ls.entries, lcp: window.__ls.lcp }));
      const total = entries.reduce((a, e) => a + e.v, 0);
      const inMain = entries.filter((e) => e.inMain).reduce((a, e) => a + e.v, 0);
      rows.push({ vw: viewport.width, run, total: r5(total), noInput: r5(entries.filter((e) => !e.input).reduce((a, e) => a + e.v, 0)), inMain: r5(inMain), inMainCount: entries.filter((e) => e.inMain).length, count: entries.length, lcp, sources: entries.map((e) => ({ t: Math.round(e.t), v: r5(e.v), src: e.src })) });
      if (run === 1) {
        const mk = await page.evaluate(() => {
          const a = (i) => ({ loading: i.getAttribute('loading'), fetchpriority: i.getAttribute('fetchpriority'), cls: i.className, inDialog: !!i.closest('dialog') });
          const main = document.querySelector('.main-product');
          const imgs = main ? [...main.querySelectorAll('img')] : [];
          return { imgs: imgs.map(a), dialogCount: main ? main.querySelectorAll('dialog').length : 0 };
        });
        const zoomReq = imgReqs.filter((u) => /[?&]width=(2[0-9]{3}|[3-9][0-9]{3})\b/.test(u));
        out.markup.push({ vw: viewport.width, imgReqs: imgReqs.length, zoomReqs: zoomReq, ...mk });
      }
      await browser.close();
    }
    out.runs.push(...rows);
    const mid = rows.find((r) => r.total === med(rows.map((x) => x.total))) || rows[0];
    out.median.push({ vw: viewport.width, total: med(rows.map((r) => r.total)), inMain: med(rows.map((r) => r.inMain)), max: Math.max(...rows.map((r) => r.total)), lcp: mid.lcp });
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); else console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
