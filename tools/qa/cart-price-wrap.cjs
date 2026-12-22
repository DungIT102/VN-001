/**
 * cart-price-wrap.cjs — cột giá ở /cart: giá dòng và giá theo đơn vị (.unit-price) có bị bẻ giữa số không (FIX-37).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/cart-price-wrap.cjs
 * Chỉ sửa chữ trong DOM. PASS = mỗi chuỗi có số dòng = 1. Dọn giỏ khi xong.
 */
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');
const VARIANT = 68913452056872;
const CASES = [['240.000 VND', '24.000₫/100ml'], ['12.400.000 VND', '1.200.000₫/100ml'], ['$1,240.00 USD', '$120.00/100ml']];

(async () => {
  const opened = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  const { browser, page } = opened;
  let failed = 0;
  try {
    await page.evaluate((id) => fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id, quantity: 2 }] }) }), VARIANT);
    for (const width of [600, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await safeGoto(page, STORE + '/cart', { waitUntil: 'load' });
      await settle(page, 'main');
      for (const [price, unit] of CASES) {
        const r = await page.evaluate(([price, unit]) => {
          const cell = document.querySelector('.main-cart .cart-line-item__price');
          const row = cell.querySelector('.unit-price');
          cell.firstChild.data = price;
          row.lastChild.data = unit;
          const rows = (node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return new Set([...range.getClientRects()].map((b) => Math.round(b.top))).size;
          };
          return { cell: Math.round(cell.getBoundingClientRect().width), price: rows(cell.firstChild), unit: rows(row.lastChild) };
        }, [price, unit]);
        const ok = r.unit === 1;
        if (!ok) failed++;
        console.log(`${ok ? 'PASS' : 'FAIL'} | ${width} | cột ${r.cell}px | "${price}" ${r.price} dòng | "${unit}" ${r.unit} dòng`);
      }
    }
  } finally {
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })).catch(() => {});
    await browser.close();
  }
  console.log('FAIL=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
