// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=… MSYS_NO_PATHCONV=1 node qa/forced-focus-thumbs.cjs "/?view=qa-carousel" qa-car-thumbs <thư-mục-ra>
// forced-colors: ảnh thumb với ô chọn + Tab tới ô, ghi outline computed. Gỡ popup newsletter/banner che khung.
const { openPreview, settle } = require('./preview.cjs');
(async () => {
  const [, , path, id, D] = process.argv;
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  const popups = await page.evaluate(() => [...document.querySelectorAll('dialog[open], [role=dialog], .shopify-pc__banner__dialog, [class*=popup]')].map((e) => { const c = e.className; e.remove(); return e.tagName + '.' + c; }));
  console.log('removed', popups);
  await page.emulateMedia({ forcedColors: 'active' });
  await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'center' }), id);
  await settle(page, '#' + id);
  await page.locator('#' + id).screenshot({ path: D + '/' + id + '-forced-clean.png' });
  await page.locator('#' + id + ' .carousel__prev').focus();
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await settle(page, '#' + id);
  console.log(JSON.stringify(await page.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { label: a.getAttribute('aria-label'), outline: [cs.outlineStyle, cs.outlineWidth, cs.outlineColor], fv: a.matches(':focus-visible') }; })));
  await page.locator('#' + id).screenshot({ path: D + '/' + id + '-forced-focus.png' });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
