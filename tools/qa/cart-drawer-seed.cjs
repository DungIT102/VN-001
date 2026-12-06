/**
 * cart-drawer-seed.cjs — PRD-07: đặt giỏ hàng thử trên storefront (qua trình duyệt, cookie cart riêng của phiên).
 *
 * Dùng trong script:
 *   const { seedCart } = require('./cart-drawer-seed.cjs');   // chạy từ thư mục tools/
 *   await seedCart(page, { lines: 3 });   // lines: số dòng (variant khác nhau); qty: mỗi dòng (mặc định 1)
 *   await seedCart(page, { lines: 3, variantIds: [1,2,3] });  // id cố định -> KHÔNG gọi /products.json
 * Một POST /cart/add.js {items:[...]}; chỉ clear khi /cart.js khác giỏ mong muốn; 429 -> ném BLOCKED_429 ngay (cầu dao preview.cjs).
 * Env CART_VARIANT_IDS="id1,id2,id3" tương đương variantIds. Khi chưa có id, gọi /products.json MỘT lần
 * và in ra stderr dòng "CART_VARIANT_IDS=..." để dùng lại cho các lần sau (giảm request, tránh 429).
 * Dòng lệnh (in /cart.js sau khi seed):
 *   STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/cart-drawer-seed.cjs [lines=3] [path=/?view=qa-cart-drawer] [engine]
 */
const { openPreview, assertNotBlocked, check429 } = require('./preview.cjs');

async function seedCart(page, { lines = 3, qty = 1, variantIds } = {}) {
  if (!variantIds && process.env.CART_VARIANT_IDS) {
    variantIds = process.env.CART_VARIANT_IDS.split(',').map((x) => Number(x.trim())).filter(Boolean);
  }
  assertNotBlocked(page.url());
  // Không retry: 429 -> trả {blocked:url} để ném BLOCKED_429 ngay (ghi cầu dao). Giỏ đã đúng thì không gọi clear/add.
  const runSeed = () => page.evaluate(async ({ lines, qty, variantIds }) => {
    const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
    const call = async (url, init) => {
      const res = await fetch(url, init);
      if (res.status === 429) return { blocked: url };
      return { res };
    };
    let r = await call(root + 'cart.js');
    if (r.blocked) return r;
    const cur = await r.res.json();
    let picked = variantIds && variantIds.length ? variantIds.slice(0, lines) : null;
    if (!picked) {
      r = await call(root + 'products.json?limit=250');
      if (r.blocked) return r;
      const { products } = await r.res.json();
      const variants = [];
      for (const p of products) for (const v of p.variants) if (v.available) variants.push(v.id);
      picked = variants.slice(0, lines);
    }
    if (picked.length < lines) throw new Error('Chỉ có ' + picked.length + ' variant còn hàng');
    const same = cur.items.length === picked.length && picked.every((id, i) => cur.items[i] && cur.items[i].variant_id === id && cur.items[i].quantity === qty) && !cur.note;
    if (same) return { cart: cur };
    if (cur.item_count > 0 || cur.note) {
      r = await call(root + 'cart/clear.js', { method: 'POST' });
      if (r.blocked) return r;
    }
    r = await call(root + 'cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: picked.map((id) => ({ id, quantity: qty })) }),
    });
    if (r.blocked) return r;
    if (!r.res.ok) throw new Error('cart/add.js ' + r.res.status + ' ' + (await r.res.text()).slice(0, 200));
    r = await call(root + 'cart.js');
    if (r.blocked) return r;
    return { cart: await r.res.json() };
  }, { lines, qty, variantIds: variantIds || null });
  let out;
  for (let t = 0; t < 4; t++) {
    try { await page.waitForLoadState('load'); out = await runSeed(); break; }
    catch (e) { if (t === 3 || !/context was destroyed|navigation/i.test(e.message)) throw e; await new Promise((r) => setTimeout(r, 3000)); }
  }
  if (out.blocked) check429(429, new URL(out.blocked, page.url()).href);
  const cart = out.cart;
  console.error('CART_VARIANT_IDS=' + cart.items.map((i) => i.variant_id).join(','));
  return cart;
}

module.exports = { seedCart };

if (require.main === module) {
  (async () => {
    const [lines = '3', path = '/?view=qa-cart-drawer', browserName = 'chromium'] = process.argv.slice(2);
    const { browser, page } = await openPreview({ path, browserName });
    const cart = await seedCart(page, { lines: Number(lines) });
    console.log(JSON.stringify({ item_count: cart.item_count, lines: cart.items.length }));
    await browser.close();
  })().catch((e) => { console.error(e.message); process.exit(1); });
}
