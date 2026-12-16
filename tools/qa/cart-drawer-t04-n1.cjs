/**
 * cart-drawer-t04-n1.cjs - PRD-07 AC-T04-N1: anh + so do cho thuong/busy/422/loi mang/hover/focus x 1440/375 + /cart (thuong, hover).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t04-n1.cjs <outDir>
 * Chi chromium.
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = process.argv[2] || '.'; fs.mkdirSync(OUT, { recursive: true });
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)); };
const VID = '68219698938152';
const meas = (page) => page.evaluate(() => {
  const li = document.querySelector('cart-drawer .cart-line-item'); const c = document.querySelector('#CartDrawer-Content');
  const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10]; };
  const lines = [...document.querySelectorAll('cart-drawer .cart-line-item')].map((l) => ({ key: l.dataset.key || (l.closest('[data-key]') || {}).dataset?.key, h: Math.round(l.getBoundingClientRect().height * 10) / 10, qty: (l.querySelector('[data-quantity-field]') || {}).value, err: (l.querySelector('.cart-line-item__error') || {}).textContent, errIn: l.querySelector('.cart-line-item__error') ? (() => { const e = l.querySelector('.cart-line-item__error'); const cs = getComputedStyle(e); return { color: cs.color, fs: cs.fontSize, lh: cs.lineHeight, mt: cs.marginTop, mb: cs.marginBottom, role: e.getAttribute('role'), rect: r(e) }; })() : null }));
  const m = li.querySelector('.cart-line-item__media'); const n = li.querySelector('.cart-line-item__name'); const p = li.querySelector('.cart-line-item__price');
  return { busy: c.getAttribute('aria-busy'), cursor: getComputedStyle(c).cursor, mediaOpacity: getComputedStyle(m).opacity, nameOpacity: getComputedStyle(n).opacity, priceOpacity: p ? getComputedStyle(p).opacity : null, contentRect: r(c), lineRect: r(li), lines };
});
const cartJs = (page) => page.evaluate(async () => { const j = await (await fetch('/cart.js')).json(); return j.items.map((i) => ({ id: String(i.variant_id), q: i.quantity })); });
async function run(w, h, tag) {
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: w, height: h }, noPopup: true });
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${tag}-${n}.png`) });
  const open = async () => { await page.reload({ waitUntil: 'load' }); await sleep(800); await page.locator('[data-cart-drawer-trigger]').first().focus(); await page.keyboard.press('Enter'); await sleep(1500); };
  try {
    await seedCart(page, { variantIds: (process.env.CART_VARIANT_IDS || '').split(',') });
    await open();
    log(tag + ':normal', await meas(page)); await shot('1-normal');
    // busy
    await page.route('**/cart/change.js', async (r) => { await sleep(3000); r.continue(); });
    await page.locator('cart-drawer [data-quantity-action=increase]').first().click(); await sleep(1000);
    log(tag + ':busy', await meas(page)); await shot('2-busy');
    await sleep(3500); await page.unroute('**/cart/change.js');
    // 422
    await open();
    const f = page.locator(`cart-drawer [data-quantity-field]`).first();
    const tgt = await page.evaluate((v) => { const fs = [...document.querySelectorAll('cart-drawer [data-quantity-field]')]; const i = fs.findIndex((x) => (x.closest('[data-key]') || {}).dataset.key?.startsWith(v)); return i; }, VID);
    const fld = page.locator('cart-drawer [data-quantity-field]').nth(Math.max(tgt, 0));
    await fld.focus(); await page.keyboard.press('Control+A'); await page.keyboard.type('9999'); await page.keyboard.press('Enter'); await sleep(2500);
    log(tag + ':422', { ...(await meas(page)), server: await cartJs(page), fieldIdx: tgt }); await shot('3-422');
    // network error
    await open();
    await page.route('**/cart/change.js', (r) => r.abort());
    await page.locator('cart-drawer [data-quantity-action=increase]').nth(1).click(); await sleep(2000);
    log(tag + ':neterr', { ...(await meas(page)), server: await cartJs(page) }); await shot('4-neterr');
    await page.unroute('**/cart/change.js');
    // focus-visible
    await open();
    const foc = async (name, sel, i = 0) => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.locator(sel).nth(i).focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await sleep(150);
      log(tag + ':focus-' + name, await page.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { el: a.getAttribute('aria-label') || a.className, fv: a.matches(':focus-visible'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset }; }));
      await page.locator('cart-drawer .cart-line-item').first().screenshot({ path: path.join(OUT, `${tag}-6-focus-${name}.png`) }); };
    await foc('plus', 'cart-drawer [data-quantity-action=increase]'); await foc('field', 'cart-drawer [data-quantity-field]'); await foc('remove', 'cart-drawer .cart-line-item__remove');
    // hover (1440 only)
    if (w >= 768) {
      const hov = async (name, sel) => { await page.mouse.move(5, 5); const el = page.locator(sel).first(); const before = await el.evaluate((e) => { const cs = getComputedStyle(e); return { bg: cs.backgroundColor, color: cs.color, td: cs.textDecorationLine + ' ' + cs.textDecorationThickness, op: cs.opacity, cursor: cs.cursor }; });
        await el.hover(); await sleep(400); const after = await el.evaluate((e) => { const cs = getComputedStyle(e); return { bg: cs.backgroundColor, color: cs.color, td: cs.textDecorationLine + ' ' + cs.textDecorationThickness, op: cs.opacity, cursor: cs.cursor }; });
        log(tag + ':hover-' + name, { before, after }); await page.locator('cart-drawer .cart-line-item').first().screenshot({ path: path.join(OUT, `${tag}-5-hover-${name}.png`) }); };
      await hov('plus', 'cart-drawer [data-quantity-action=increase]'); await hov('minus', 'cart-drawer [data-quantity-action=decrease]'); await hov('remove', 'cart-drawer .cart-line-item__remove'); await hov('name', 'cart-drawer .cart-line-item__name');
    }
    // /cart
    await page.goto(new URL('/cart', page.url()).href, { waitUntil: 'load' }); await sleep(1000);
    log(tag + ':cartpage-normal', await meas(page).catch((e) => String(e))); await page.screenshot({ path: path.join(OUT, `${tag}-7-cartpage.png`), fullPage: true });
    if (w >= 768) for (const [n, s] of [['name', '.cart-line-item__name'], ['remove', '.cart-line-item__remove']]) {
      const el = page.locator(s).first(); const g = () => el.evaluate((e) => { const cs = getComputedStyle(e); return { color: cs.color, td: cs.textDecorationLine + ' ' + cs.textDecorationThickness, cursor: cs.cursor }; });
      const b = await g(); await el.hover(); await sleep(400); log(tag + ':cartpage-hover-' + n, { before: b, after: await g() }); await page.screenshot({ path: path.join(OUT, `${tag}-8-cartpage-hover-${n}.png`) });
    }
    log(tag + ':cartpage-err', await page.evaluate(() => { const e = document.querySelector('.cart-line-item__error'); if (!e) return null; const cs = getComputedStyle(e); return { text: e.textContent, color: cs.color, fs: cs.fontSize, display: cs.display, h: e.getBoundingClientRect().height }; }));
  } catch (e) { R[tag + ':error'] = String(e); console.error(e); }
  await browser.close();
}
(async () => { await run(1440, 900, 'd1440'); await run(375, 812, 'm375'); fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1)); })();
