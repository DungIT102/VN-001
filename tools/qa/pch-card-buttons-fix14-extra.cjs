/**
 * FIX-14 phần bổ sung: computed của "+" (qa-one-image, .product-card__icon--add), ảnh phóng to swatch với màu nhạt giả lập (trắng, kem) ở nghỉ và đã chọn trên nền thẻ.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-card-buttons-fix14-extra.cjs <outDir> [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const [, , outDir, path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 }, contextOptions: { deviceScaleFactor: 4 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  const out = {};
  const mark = (h) => page.evaluate((h) => { const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true; }, 'qa-one-image');
  out.found = await mark();
  await settle(page);
  const bb = await page.locator('.qa-target').boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3);
  await settle(page, '[data-product-card]');
  out.plus = await page.evaluate(() => { const e = document.querySelector('.qa-target .product-card__icon--add'); if (!e) return null; const s = getComputedStyle(e); return { color: s.color, bg: s.backgroundColor, border: s.borderTopColor, bw: s.borderTopWidth, shadow: s.boxShadow }; });
  await page.screenshot({ path: outDir + '/1440-plus-4x.png', clip: bb });
  const plus = page.locator('.qa-target .product-card__icon--add');
  if (await plus.count()) { await plus.hover(); await settle(page, '[data-product-card]'); out.plusHover = await plus.evaluate((e) => { const s = getComputedStyle(e); return { color: s.color, bg: s.backgroundColor }; }); }
  // swatch nhạt giả lập trên thẻ qa-ten-sizes
  await page.evaluate(() => { const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/qa-ten-sizes"]')); c.classList.add('qa-sw-card'); c.scrollIntoView({ block: 'center' }); const l = c.querySelectorAll('.product-card__swatch'); l[0].style.setProperty('--stf-product-card-swatch-color', '#ffffff'); l[1].style.setProperty('--stf-product-card-swatch-color', '#f3ead8'); });
  await settle(page);
  const sw = page.locator('.qa-sw-card .product-card__swatches');
  const b = await sw.boundingBox();
  const clip = { x: b.x - 6, y: b.y - 6, width: b.width + 12, height: b.height + 12 };
  await page.screenshot({ path: outDir + '/swatch-light-rest-4x.png', clip });
  await page.locator('.qa-sw-card .product-card__swatch').nth(0).click({ force: true });
  await settle(page, '[data-product-card]');
  await page.screenshot({ path: outDir + '/swatch-light-checked-4x.png', clip });
  out.lightChecked = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.qa-sw-card .product-card__swatch')); return { shadow: s.boxShadow, border: s.borderTopColor }; });
  await browser.close();
  fs.writeFileSync(outDir + '/extra.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
