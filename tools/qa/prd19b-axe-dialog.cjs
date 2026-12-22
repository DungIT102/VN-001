// Chạy từ tools/: QA_BASE=... QA_NO_POPUP=1 STORE_PASSWORD=... node qa/prd19b-axe-dialog.cjs
// T07-A1 phần dialog: axe khi hộp thoại bảng size mở, 375/1440
const { openPreview, settle } = require('./preview.cjs');
const m = require('@axe-core/playwright');
const AxeBuilder = m.default || m;
(async () => {
  let bad = 0;
  for (const width of [375, 1440]) {
    const { browser, page } = await openPreview({ path: '/products/qa-stock-states?view=qa-product-info', viewport: { width, height: 900 }, noPopup: true });
    try {
      await page.locator('.product-variant-picker__size-chart').click();
      await page.waitForSelector('dialog.size-chart[open]');
      await settle(page, 'dialog.size-chart');
      await page.waitForTimeout(800);
      for (const scope of ['dialog.size-chart', null]) {
        const b = new AxeBuilder({ page });
        if (scope) b.include(scope);
        const r = await b.analyze();
        bad += r.violations.length;
        console.log(width, scope || 'trang', 'vi pham', r.violations.length, 'luat dat', r.passes.length, JSON.stringify(r.violations.map((v) => [v.id, v.impact, v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' | ' + n.failureSummary.slice(0, 200))])));
      }
    } finally { await browser.close(); }
  }
  console.log('FAIL=' + bad);
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e.message); process.exit(2); });
