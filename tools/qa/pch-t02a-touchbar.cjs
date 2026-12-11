/** PRD-08c T02a: at 375 hasTouch the zone ::after is hidden. Run: STORE_PASSWORD=.. QA_BASE=.. node qa/pch-t02a-touchbar.cjs */
const { openPreview } = require('./preview.cjs');
(async () => {
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 375, height: 800 }, contextOptions: { hasTouch: true, isMobile: true } });
  console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.product-card__zone')].slice(0, 5).map((z) => [getComputedStyle(z).display, getComputedStyle(z, '::after').display]))));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
