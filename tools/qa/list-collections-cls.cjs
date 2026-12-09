// Cách chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… node qa/list-collections-cls.cjs [outFile.json]
// AC-T02-P2 (main-list-collections): CLS lúc tải, 1440 và 375, chặn webfont (route), 3 trang: /collections,
// /collections?view=qa, /collections?view=qa-dense. Báo CLS tổng và CLS có nguồn nằm trong .list-collections.
// Đạt khi sectionCls = 0 ở mọi tổ hợp. Không sửa file theme.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const OBS = () => {
  window.__ls = { ls: [] };
  const inS = (n) => { const el = n && n.nodeType === 1 ? n : n && n.parentElement; return !!(el && el.closest && el.closest('.list-collections')); };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, inSec: (e.sources || []).some((s) => inS(s.node)), src: (e.sources || []).map((s) => s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement) ? ((s.node.nodeType === 1 ? s.node : s.node.parentElement).className || '').toString().slice(0, 50) : null) }); }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const outFile = process.argv[2] || '';
  const out = [];
  for (const p of ['/collections', '/collections?view=qa', '/collections?view=qa-dense'])
    for (const vw of [1440, 375]) {
      const { browser, context, page } = await openPreview({ path: p, viewport: { width: vw, height: 900 } });
      await page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', '1'); } catch (e) {} });
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await page.addInitScript(OBS);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(2500);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1000);
      const d = await page.evaluate(() => window.__ls);
      const sum = (a) => +a.reduce((x, e) => x + e.v, 0).toFixed(5);
      out.push({ path: p, vw, totalCls: sum(d.ls), sectionCls: sum(d.ls.filter((e) => e.inSec)), shifts: d.ls.length, detail: d.ls });
      await browser.close();
    }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e); process.exit(1); });
