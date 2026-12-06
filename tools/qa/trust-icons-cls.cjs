// Cách chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 node qa/trust-icons-cls.cjs [outFile.json] [path=/?view=qa-trust-icons]
// AC-T02-P2 (trust-icons): 1440 và 375, chặn webfont (route), ghi layout-shift và largest-contentful-paint.
// Báo: CLS tổng, CLS có nguồn nằm trong từng .trust-icons (fixture A = section thứ 1, B = thứ 2 trong trang), và
// ứng viên LCP có phần tử nằm trong .trust-icons. Đạt khi sectionCls = 0 và lcpInSection = 0. Không sửa file theme.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const OBS = () => {
  window.__ls = { ls: [], lcp: [] };
  const inTI = (n) => { const el = n && n.nodeType === 1 ? n : n && n.parentElement; const s = el && el.closest && el.closest('.trust-icons'); return s ? [...document.querySelectorAll('.trust-icons')].indexOf(s) : -1; };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, secs: (e.sources || []).map((s) => inTI(s.node)) }); }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.lcp.push({ t: e.startTime, sec: inTI(e.element), el: e.element ? e.element.tagName.toLowerCase() + '.' + String(e.element.className).slice(0, 40) : null, size: e.size }); }).observe({ type: 'largest-contentful-paint', buffered: true });
};
(async () => {
  const [, , outFile = '', path = '/?view=qa-trust-icons'] = process.argv;
  const out = [];
  for (const vw of [1440, 375]) for (const run of [1, 2]) {
    const { browser, context, page } = await openPreview({ path, viewport: { width: vw, height: 900 } });
    await page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', '1'); } catch (e) {} });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await page.addInitScript(OBS);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2500);
    // cuộn qua từng section để cả phần dưới màn hình đầu được vẽ và quan sát
    const n = await page.evaluate(() => document.querySelectorAll('.trust-icons').length);
    for (let i = 0; i < n; i++) { await page.evaluate((k) => document.querySelectorAll('.trust-icons')[k].scrollIntoView(), i); await page.waitForTimeout(500); }
    await page.waitForTimeout(1000);
    const d = await page.evaluate(() => window.__ls);
    const sum = (a) => +a.reduce((x, e) => x + e.v, 0).toFixed(5);
    out.push({
      vw, run, sections: n, totalCls: sum(d.ls),
      sectionCls: sum(d.ls.filter((e) => e.secs.some((s) => s >= 0))),
      perSection: Array.from({ length: n }, (_, k) => sum(d.ls.filter((e) => e.secs.includes(k)))),
      shifts: d.ls.length, lcpInSection: d.lcp.filter((e) => e.sec >= 0).length, lcpFinal: d.lcp.slice(-1)[0] || null, lcpAll: d.lcp,
    });
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e); process.exit(1); });
