// product-card-size-add.cjs — PRD-08b: nút cỡ trên thẻ sản phẩm thêm vào giỏ (chuột, rồi Enter), drawer mở, số giỏ đúng, Esc trả focus; axe thẻ khi focus (sau settle).
// Chạy (từ tools/): QA_BASE=https://127.0.0.1:9242 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/product-card-size-add.cjs [chromium|firefox|webkit]
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default;
const engine = process.argv[2] || 'chromium';
let failures = 0;
const report = (ok, name, info) => { if (!ok) failures++; console.log(ok ? 'PASS' : 'FAIL', engine, name, JSON.stringify(info)); };

(async () => {
  for (const width of [1440, 375]) {
    const mobile = width < 768 && engine !== 'firefox';
    const { page, browser } = await openPreview({ path: '/?view=qa-product-card', browserName: engine, noPopup: true, viewport: { width, height: 850 }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
    const origin = new URL(page.url()).origin;
    await page.context().request.post(origin + '/cart/clear.js');
    // PRD-08d: dưới 48em thẻ > 6 cỡ ẩn lưới → chỉ chọn nút cỡ đang hiển thị
    const size = page.locator('.product-card__size:not([disabled]):not([aria-disabled="true"]):visible').first();
    const isOpen = () => page.evaluate(() => !!document.querySelector('cart-drawer dialog[open]'));
    const count = async () => (await (await page.context().request.get(origin + '/cart.js')).json()).item_count;
    const waitOpen = () => page.waitForSelector('cart-drawer dialog[open]', { timeout: 10000 }).catch(() => {});
    await size.evaluate((el) => el.closest('.product-card').scrollIntoView({ block: 'center' }));

    await size.focus();
    await settle(page, '.product-card');
    await page.waitForTimeout(400);
    const axe = await new AxeBuilder({ page }).include('.product-card:has(:focus)').analyze();
    report(axe.violations.length === 0, `${width} axe thẻ khi focus`, axe.violations.map((v) => v.id));

    if (!mobile) await size.hover();
    await size.click();
    await waitOpen();
    report((await isOpen()) && (await count()) === 1, `${width} bấm nút cỡ: giỏ mở, có 1 món`, { open: await isOpen(), count: await count() });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    report(!(await isOpen()), `${width} Esc đóng giỏ`, await page.evaluate(() => document.activeElement.className));

    await size.focus();
    await page.keyboard.press('Enter');
    await waitOpen();
    report((await isOpen()) && (await count()) === 2, `${width} Enter trên nút cỡ: giỏ mở, có 2 món`, { open: await isOpen(), count: await count() });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    const back = await page.evaluate(() => document.activeElement.className);
    report(/product-card__size/.test(back), `${width} Esc trả focus về nút cỡ`, back);
    report(errors.length === 0, `${width} không lỗi JS`, errors);
    await page.context().request.post(origin + '/cart/clear.js');
    await browser.close();
  }
  console.log(failures ? `${failures} mục trượt` : 'Tất cả ĐẠT');
  process.exit(failures ? 1 : 0);
})();
