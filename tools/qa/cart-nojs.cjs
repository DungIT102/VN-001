/**
 * cart-nojs.cjs — PRD-07 AC-T01-N3: giỏ hàng khi JavaScript TẮT (javaScriptEnabled:false).
 * Seed giỏ 3 dòng ở context có JS, chép cookie sang context không JS. Các bước:
 * (0) kiểm −/+ (button[data-quantity-action]) không hiển thị ở trang chủ/giỏ khi no-JS;
 * (1) icon giỏ header -> /cart; (2) đổi số lượng dòng 1 = 3 + Update; (3) xóa dòng 2 bằng link xóa;
 * (4) ghi chú + Update (cần settings.cart_note bật; tắt thì kiểm ô ghi chú vắng); (5) Checkout -> /checkout(s)/; (6) giỏ rỗng.
 * Mỗi bước in /cart.js (đọc bằng request riêng cùng cookie).
 * Chạy (từ thư mục tools/): [QA_BASE=http://127.0.0.1:9239 (proxy theme dev, bỏ preview_theme_id)] [CART_VARIANT_IDS=id1,id2,id3] STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/cart-nojs.cjs [chromium|webkit|firefox] [homePath=/]
 */
const { openPreview, STORE, THEME_ID, QA_BASE, safeRequest, check429 } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pv = (p) => (QA_BASE ? `${STORE}${p}` : `${STORE}${p}${p.includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`);

async function main() {
  const [engine = 'chromium', home = '/'] = process.argv.slice(2);
  const res = {};
  const log = (k, v) => { res[k] = v; console.log(k, JSON.stringify(v)); };
  const { browser, context: ctxJs, page: pageJs } = await openPreview({ path: home, browserName: engine });
  const seeded = await seedCart(pageJs, { lines: 3 });
  const state = await ctxJs.storageState();
  // proxy HTTPS cục bộ (cert tự ký) cho WebKit: như preview.cjs
  const ctx = await browser.newContext({ javaScriptEnabled: false, ...(STORE.startsWith('https://127.0.0.1') ? { ignoreHTTPSErrors: true } : {}), storageState: { cookies: state.cookies, origins: [] } });
  const page = await ctx.newPage();
  const cartJs = async (label) => {
    await sleep(1500);
    const r = await safeRequest(ctx.request, 'get', pv('/cart.js'));
    const j = await r.json();
    const slim = { status: r.status(), item_count: j.item_count, note: j.note, items: j.items.map((i) => ({ v: i.variant_id, q: i.quantity })) };
    log(label + ' /cart.js', slim);
    return j;
  };
  const guard = async (fn) => { const r = await fn(); if (r) check429(r.status(), r.url()); return r; };
  const visibleSteppers = () => page.locator('button[data-quantity-action]').evaluateAll((els) => ({
    total: els.length,
    visible: els.filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('dialog:not([open])'); }).length,
  }));
  log('seed', { item_count: seeded.item_count, lines: seeded.items.length });

  // (1)
  const r0 = await guard(() => page.goto(pv(home), { waitUntil: 'load' }));
  log('home status', r0 && r0.status());
  log('(0) steppers on home (no-JS)', await visibleSteppers());
  const link = page.locator('a.site-header__cart').first();
  log('(1) cart link href', await link.getAttribute('href'));
  await Promise.all([page.waitForURL(/\/cart/), link.click()]);
  log('(1) url after click', page.url());
  const before = await cartJs('(1)');
  const inputs = await page.locator('input[name="updates[]"]:visible').count();
  log('(1) qty inputs / lines', { inputs, lines: before.items.length, updateBtn: await page.locator('.main-cart__update').count(), steppers: await visibleSteppers() });

  // (2) đổi số lượng dòng 1 = 3
  await page.locator('input[name="updates[]"]:visible').first().fill('3');
  await Promise.all([page.waitForLoadState('load'), page.locator('.main-cart__update').click()]);
  log('(2) url', page.url());
  const c2 = await cartJs('(2)');
  log('(2) verdict', { line1Qty: c2.items[0] && c2.items[0].quantity, pass: c2.items[0] && c2.items[0].quantity === 3 && c2.items.length === 3 });

  // (3) xóa dòng 2
  const removedVariant = c2.items[1].variant_id;
  await Promise.all([page.waitForLoadState('load'), page.locator('.cart-line-item__remove:visible').nth(1).click()]);
  log('(3) url', page.url());
  const c3 = await cartJs('(3)');
  log('(3) verdict', { pass: c3.items.length === 2 && !c3.items.some((i) => i.variant_id === removedVariant) });

  // (4) ghi chú
  const noteField = page.locator('.main-cart textarea[name=note]');
  if (await noteField.count()) {
    await noteField.fill('Ghi chu nojs test');
    await Promise.all([page.waitForLoadState('load'), page.locator('.main-cart__update').click()]);
    const c4 = await cartJs('(4)');
    log('(4) verdict', { note: c4.note, pass: c4.note === 'Ghi chu nojs test' });
  } else log('(4) verdict', { pass: null, reason: 'Khong co textarea ghi chu (settings.cart_note tat) - o ghi chu vang dung theo setting' });

  // (5) checkout
  await Promise.all([page.waitForURL(/checkout/, { timeout: 30000 }).catch(() => null), page.locator('.cart-checkout__button, .main-cart__checkout').first().click()]);
  log('(5) url', page.url());
  log('(5) verdict', { pass: /checkout/.test(decodeURIComponent(page.url())) });
  await cartJs('(5)');

  // (6) giỏ rỗng
  await safeRequest(ctx.request, 'post', pv('/cart/clear.js'));
  await guard(() => page.goto(pv('/cart'), { waitUntil: 'load' }));
  const empty = {
    msg: (await page.locator('.main-cart__empty-message').textContent().catch(() => null)),
    btn: await page.locator('.main-cart__empty a').first().getAttribute('href').catch(() => null),
    btnText: (await page.locator('.main-cart__empty a').first().textContent().catch(() => null) || '').trim(),
    footer: await page.locator('.main-cart__footer, .main-cart__summary').count(),
  };
  log('(6)', empty);
  await cartJs('(6)');
  await page.screenshot({ path: process.env.QA_OUT ? `${process.env.QA_OUT}/cart-nojs-${engine}.png` : undefined }).catch(() => {});
  await browser.close();
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });
