// PRD-16 AC-T02b-P2: CLS trong .main-collection lúc tải (chặn font) 375/1440 x3, và Large<->Small x3 @1440 (shift không input).
// Chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-t02b-cls.cjs <out.json> [path=/collections/all-dresses]
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const OBS = () => {
  window.__ls = [];
  const inMC = (n) => !!(n && n.nodeType === 1 && n.closest && n.closest('.main-collection'));
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/)[0] : '') : null);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, mc: (e.sources || []).some((s) => inMC(s.node)), src: (e.sources || []).map((s) => d(s.node)) }); }).observe({ type: 'layout-shift', buffered: true });
};
const sum = (a) => +a.reduce((x, e) => x + e.v, 0).toFixed(5);
(async () => {
  const [, , outFile = '', path = '/collections/all-dresses'] = process.argv;
  const out = [];
  for (const vw of [375, 1440]) {
    for (let run = 0; run < 3; run++) {
      const { browser, context, page } = await openPreview({ path, viewport: { width: vw, height: vw === 375 ? 812 : 900 } });
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
      await page.addInitScript(OBS);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(2500);
      const all = await page.evaluate(() => window.__ls);
      const rec = { vw, run, phase: 'load', sectionCLS: sum(all.filter((e) => e.mc && !e.input)), pageCLS: sum(all.filter((e) => !e.input)), shifts: all };
      if (vw === 1440) {
        rec.sizeVisible = await page.locator('.main-collection__size').isVisible();
        const labels = page.locator('.main-collection__size-option');
        const g = () => page.evaluate(() => getComputedStyle(document.querySelector('.main-collection__grid')).gridTemplateColumns.split(' ').length);
        rec.cols = [await g()];
        let prev = all.length; const sw = [];
        for (let i = 0; i < 3; i++) {
          for (const idx of [1, 0]) {
            await labels.nth(idx).scrollIntoViewIfNeeded(); await labels.nth(idx).click();
            await page.waitForTimeout(1000); await settle(page, '.main-collection');
            rec.cols.push(await g());
            const a = await page.evaluate(() => window.__ls); const s = a.slice(prev); prev = a.length;
            sw.push({ to: idx ? 'small' : 'large', mcNoInput: sum(s.filter((e) => e.mc && !e.input)), pageNoInput: sum(s.filter((e) => !e.input)), withInput: sum(s.filter((e) => e.input)), shifts: s });
          }
        }
        rec.swaps = sw;
      }
      out.push(rec);
      await browser.close();
    }
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
  for (const r of out) console.log(r.vw, r.run, 'sec', r.sectionCLS, 'page', r.pageCLS, r.swaps ? 'swapNoInput(sec/page) ' + r.swaps.map((x) => x.mcNoInput + '/' + x.pageNoInput).join(',') + ' cols ' + r.cols : '');
})().catch((e) => { console.error(e.message); process.exit(1); });
