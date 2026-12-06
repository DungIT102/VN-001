// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/axe-dialog.cjs "/?view=qa-<id>" "qa-od-1,qa-od-2" [chromium|firefox|webkit]
// Với mỗi dialog id: bấm nút mở (command=show-modal, commandfor=id), kiểm open/:modal,
// chạy axe giới hạn include('#id'), in ariaSnapshot của dialog, đóng bằng nút command=close.
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

(async () => {
  const [, , path = '/', ids = '', browserName = 'chromium'] = process.argv;
  const { browser, page } = await openPreview({ path, browserName });
  const out = [];
  for (const id of ids.split(',').filter(Boolean)) {
    await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
    const dlg = page.locator('#' + id);
    const state = await dlg.evaluate((d) => ({ open: d.open, modal: d.matches(':modal'), labelledby: d.getAttribute('aria-labelledby') }));
    const res = await new AxeBuilder({ page })
      .include('#' + id)
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    const snap = await dlg.ariaSnapshot();
    const closeName = await dlg.locator('[command="close"]').first().getAttribute('aria-label');
    const h2 = await dlg.locator('h2').evaluateAll((e) => e.map((x) => ({ id: x.id, text: x.textContent.trim() })));
    await dlg.locator('[command="close"]').first().click();
    const closed = await dlg.evaluate((d) => d.open);
    out.push({
      id, state, violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')), help: v.help })),
      incomplete: res.incomplete.map((v) => v.id), snap, closeName, h2, openAfterClose: closed,
    });
  }
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
