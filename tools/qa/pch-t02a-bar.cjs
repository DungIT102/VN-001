/** PRD-08c T02a: is the zone bar visible? zoomed strip at media bottom + elementFromPoint. Run: STORE_PASSWORD=.. QA_BASE=.. node qa/pch-t02a-bar.cjs <outDir> */
const { openPreview, settle } = require('./preview.cjs');
const outDir = process.argv[2];
(async () => {
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 }, contextOptions: { deviceScaleFactor: 3 } });
  await page.addStyleTag({ content: 'newsletter-popup{display:none!important}' }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('.product-card__zone-image template').forEach((t) => t.replaceWith(t.content.cloneNode(true))));
  const loc = page.locator('[data-product-card]').nth(0);
  await loc.scrollIntoViewIfNeeded();
  const z = await loc.locator('.product-card__zone').nth(0).boundingBox();
  await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2 - 40); await settle(page, '[data-product-card]');
  const m = await loc.locator('.product-card__media').boundingBox();
  const bottom = m.y + m.height;
  const probe = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); const z = document.querySelector('.product-card__zone'); const zr = z.getBoundingClientRect(); const img = z.querySelector('.product-card__zone-image'); return { top: e && e.className, zoneBottom: zr.bottom, imgBottom: img.getBoundingClientRect().bottom, imgPos: getComputedStyle(img).position, zonePos: getComputedStyle(z).position }; }, [z.x + 10, bottom - 0.5]);
  await page.screenshot({ path: outDir + '/1440-bar-strip-zoom.png', clip: { x: m.x, y: bottom - 12, width: m.width, height: 24 } });
  console.log(JSON.stringify({ bottom, probe }));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
