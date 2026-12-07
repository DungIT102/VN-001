// PRD-12b T03: AX + axe cua footer-accordion o 1440/375 (chromium|firefox). node qa/site-footer-t03-ax.cjs <engine>
const { openPreview } = require('./preview.cjs');
(async () => {
  const eng = process.argv[2] || 'chromium';
  const { page, browser } = await openPreview({ path: '/?view=qa-site-footer', browserName: eng, viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { document.querySelector('newsletter-popup')?.remove(); });
  const out = {};
  for (const w of [1440, 375]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(300);
    out[w] = await page.locator('footer-accordion').first().ariaSnapshot();
    if (eng === 'chromium') {
      const AxeBuilder = require('@axe-core/playwright').default;
      const r = await new AxeBuilder({ page }).include('.site-footer').analyze();
      out[w + 'axe'] = r.violations.map((v) => v.id + ':' + v.nodes.length);
    }
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
  process.exit(0);
})();
