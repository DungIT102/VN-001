// product-card-size-add.cjs — PRD-08b: nút cỡ trên thẻ sản phẩm thêm vào giỏ (chuột/chạm, rồi Enter), drawer mở, số giỏ đúng, Esc trả focus; axe thẻ khi focus (sau settle).
// SỬA 2026-12-20 (lượt dựng công cụ): ở 375 fixture /?view=qa-product-card KHÔNG có thẻ nào có lưới cỡ hiển thị: mọi thẻ có cỡ đều > 6 cỡ
//   nên root có class product-card--sizes-many và CSS "@media (width < 48em)" ẩn .product-card__sizes (snippets/product-card.liquid:211-213, :1082-1085).
//   Bản cũ chờ nút cỡ :visible mãi nên timeout: lỗi CÔNG CỤ (fixture/locator), không phải lỗi theme.
//   Ở 375 script này: (1) in N/A cho thẻ > 6 cỡ kèm bằng chứng DOM (lưới display:none);
//   (2) chạy luồng cỡ trên /collections/qa-test (có qa-six-sizes: 6 cỡ, lưới hiện), dùng nút cỡ hiển thị đầu tiên không disabled, thao tác bằng CHẠM (tap).
// Chạy (từ tools/): QA_BASE=https://127.0.0.1:9242 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/product-card-size-add.cjs [chromium|firefox|webkit]
const path = require('path');
const { createRequire } = require('module');
const toolsRequire = createRequire(path.resolve(process.cwd(), 'package.json'));
let pv;
try { pv = require('./preview.cjs'); } catch (e) { pv = toolsRequire('./qa/preview.cjs'); }
const { openPreview, settle } = pv;
let AxeBuilder;
try { AxeBuilder = require('@axe-core/playwright').default; } catch (e) { AxeBuilder = toolsRequire('@axe-core/playwright').default; }
const engine = process.argv[2] || 'chromium';
let failures = 0;
const report = (ok, name, info) => { if (!ok) failures++; console.log(ok ? 'PASS' : 'FAIL', engine, name, JSON.stringify(info)); };

(async () => {
  for (const width of [1440, 375]) {
    const mobile = width < 768 && engine !== 'firefox';
    const { page, browser } = await openPreview({ path: width < 768 ? '/collections/qa-test' : '/?view=qa-product-card', browserName: engine, noPopup: true, viewport: { width, height: 850 }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
    const origin = new URL(page.url()).origin;
    await page.context().request.post(origin + '/cart/clear.js');
    // PRD-08d: dưới 48em thẻ > 6 cỡ ẩn lưới → chỉ chọn nút cỡ đang hiển thị
    const size = page.locator('.product-card__size:not([disabled]):not([aria-disabled="true"]):visible').first();
    const isOpen = () => page.evaluate(() => !!document.querySelector('cart-drawer dialog[open]'));
    const count = async () => (await (await page.context().request.get(origin + '/cart.js')).json()).item_count;
    const waitOpen = () => page.waitForSelector('cart-drawer dialog[open]', { timeout: 10000 }).catch(() => {});
    if (width < 768) {
      const many = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('.product-card--sizes-many')];
        return { cards: cards.length, gridsHidden: cards.filter((c) => { const g = c.querySelector('.product-card__sizes'); return g && getComputedStyle(g).display === 'none'; }).length };
      });
      const okNA = many.cards > 0 && many.cards === many.gridsHidden;
      console.log(okNA ? 'N/A ' : 'FAIL', engine, `${width} thẻ > 6 cỡ: lưới cỡ ẩn dưới 48em theo thiết kế (snippets/product-card.liquid:211-213, :1082-1085)`, JSON.stringify(many));
      if (!okNA) failures++;
      if ((await size.count()) === 0) { report(false, `${width} fixture không có thẻ <= 6 cỡ với nút hiển thị`, {}); await browser.close(); continue; }
    }
    await size.evaluate((el) => el.closest('.product-card').scrollIntoView({ block: 'center' }));

    await size.focus();
    await settle(page, '.product-card');
    const axe = await new AxeBuilder({ page }).include('.product-card:has(:focus)').analyze();
    report(axe.violations.length === 0, `${width} axe thẻ khi focus`, axe.violations.map((v) => v.id));

    if (!mobile) await size.hover();
    if (mobile) await size.tap(); else await size.click();
    await waitOpen();
    report((await isOpen()) && (await count()) === 1, `${width} ${mobile ? 'chạm' : 'bấm'} nút cỡ: giỏ mở, có 1 món`, { open: await isOpen(), count: await count() });
    await page.keyboard.press('Escape');
    await page.waitForSelector('cart-drawer dialog[open]', { state: 'detached', timeout: 5000 }).catch(() => {});
    await settle(page, 'cart-drawer');
    report(!(await isOpen()), `${width} Esc đóng giỏ`, await page.evaluate(() => document.activeElement.className));

    await size.focus();
    await page.keyboard.press('Enter');
    await waitOpen();
    report((await isOpen()) && (await count()) === 2, `${width} Enter trên nút cỡ: giỏ mở, có 2 món`, { open: await isOpen(), count: await count() });
    await page.keyboard.press('Escape');
    await page.waitForSelector('cart-drawer dialog[open]', { state: 'detached', timeout: 5000 }).catch(() => {});
    await settle(page, 'cart-drawer');
    const back = await page.evaluate(() => document.activeElement.className);
    report(/product-card__size/.test(back), `${width} Esc trả focus về nút cỡ`, back);
    report(errors.length === 0, `${width} không lỗi JS`, errors);
    await page.context().request.post(origin + '/cart/clear.js');
    await browser.close();
  }
  console.log(failures ? `${failures} mục trượt` : 'Tất cả ĐẠT');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI CÔNG CỤ', e.message.split('\n')[0]); process.exit(2); });
