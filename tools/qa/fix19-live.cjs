/**
 * fix19-live.cjs - FIX-19: #CartDrawer-Live doc "Added to cart. Your cart has N item(s)." sau Add.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/fix19-live.cjs <outDir> <mode> [1440|375]
 * mode: qv (quick view -> Add), card (quick add size tren the). error (Add 422 -> 0 Added), repeat (Add 2 lan), regress (header mo, +, xoa), refresh (POST ok nhung ?sections= 500 -> 0 Added; ca phu). Ca error/repeat/refresh dung size tren the, 1440.
 * Don gio truoc/sau, in item_count cuoi. Hook window.__live = MutationObserver tren #CartDrawer-Live.
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PATH = '/collections/all?view=qa-quick-view&page=3';
const H = 'short-sequinned-strappy-dress';
const clean = (page) => page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner,.shopify-pc__banner__dialog').forEach((e) => e.remove()));
const clearCart = (page) => page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); return (await (await fetch('/cart.js')).json()).item_count; });
const HOOK = () => { window.__live = []; const go = () => { const l = document.querySelector('#CartDrawer-Live'); if (!l || l.__o) return; l.__o = 1; new MutationObserver(() => window.__live.push(l.textContent.trim())).observe(l, { childList: true, characterData: true, subtree: true }); }; go(); setInterval(go, 200); };

const CARD = async (page) => {
  const pick = await page.evaluate(() => { const b = document.querySelector('.product-card__sizes form [type=submit], form[data-product-card-form] [type=submit]'); if (!b) return null; b.setAttribute('data-qa-size', ''); b.scrollIntoView({ block: 'center' }); return true; });
  if (!pick) throw new Error('no card size button');
  await page.locator('[data-qa-size]').locator("xpath=ancestor::*[@data-product-card][1]").hover().catch(() => {}); await sleep(1200); await clean(page);
};
const PRESS = async (page) => { await page.evaluate(() => document.querySelector('[data-qa-size]').focus()); await page.keyboard.press('Enter'); };
const mark = (page) => page.evaluate(() => window.__live.length);
const slice = (page, n) => page.evaluate((k) => window.__live.slice(k), n);
const nAdded = (a) => a.filter((t) => /Added to cart/.test(t)).length;
const cartCount = (page) => page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count);

async function extra(mode, page, R) {
  const open = () => page.locator('cart-drawer dialog').evaluate((d) => d.open);
  if (mode === 'error' || mode === 'refresh') {
    if (mode === 'error') await page.route('**/cart/add*', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, description: 'Test error' }) }));
    else await page.route('**/?sections=*', (r) => (r.request().url().includes('cart-drawer') ? r.fulfill({ status: 500, body: 'x' }) : r.continue()));
    await CARD(page); await PRESS(page); await sleep(3500);
    R.live = await page.evaluate(() => window.__live); R.addedCount = nAdded(R.live); R.drawerOpen = await open();
    R.cartItems = await cartCount(page);
    R.pass = R.addedCount === 0 && (mode === 'refresh' || !R.drawerOpen);
  } else if (mode === 'repeat') {
    await CARD(page); await PRESS(page);
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 }); await settle(page, 'cart-drawer'); await sleep(1500);
    R.afterFirst = await page.evaluate(() => window.__live.slice());
    await page.keyboard.press('Escape'); await sleep(1000);
    R.closed = !(await open());
    const m = await mark(page);
    await page.evaluate(() => document.querySelector('[data-qa-size]').scrollIntoView({ block: 'center' })); await PRESS(page);
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 }); await settle(page, 'cart-drawer'); await sleep(1500);
    R.second = await slice(page, m); R.live = await page.evaluate(() => window.__live);
    R.addedCount = nAdded(R.live); R.cartItems = await cartCount(page);
    R.pass = R.addedCount === 2 && R.live.includes('Added to cart. Your cart has 1 item.') && R.live.includes('Added to cart. Your cart has 2 items.');
  } else if (mode === 'regress') {
    await page.evaluate(async (h) => { const p = await (await fetch('/products/' + h + '.js')).json(); const v = p.variants.find((x) => x.available); await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id: v.id, quantity: 1 }] }) }); }, H);
    await page.reload({ waitUntil: 'load' }); await sleep(1500); await clean(page); await page.evaluate(HOOK);
    R.seed = await cartCount(page);
    await page.locator('[data-cart-drawer-trigger]').first().click();
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 }); await settle(page, 'cart-drawer'); await sleep(2000);
    R.step1 = await page.evaluate(() => window.__live.slice()); R.step1Added = nAdded(R.step1);
    let m = await mark(page);
    await page.locator('cart-drawer .quantity-input__button--plus').first().click(); await sleep(2500);
    R.step2 = await slice(page, m); R.step2Updated = R.step2.filter((t) => t === 'Cart updated: 2 items').length;
    m = await mark(page);
    await page.locator('cart-drawer .cart-line-item__remove').first().click(); await sleep(2500);
    R.step3 = await slice(page, m); R.step3Removed = R.step3.filter((t) => /^Item removed\./.test(t)).length;
    R.pass = R.step1Added === 0 && R.step2Updated === 1 && R.step3Removed === 1;
  }
  await page.screenshot({ path: R.dir + '/' + mode + '.png' });
}

async function run(mode, vw, vh, dir) {
  const R = { mode, vw, dir };
  const { browser, page } = await openPreview({ path: PATH, viewport: { width: vw, height: vh } });
  try {
    R.start = await clearCart(page);
    await page.reload({ waitUntil: 'load' }); await sleep(1500); await clean(page); await page.evaluate(HOOK);
    if (mode === 'qv') {
      const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
      await icon.scrollIntoViewIfNeeded();
      await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {});
      await sleep(600); await clean(page);
      await icon.evaluate((e) => e.focus());
      await page.keyboard.press('Enter');
      await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 15000 });
      await settle(page, '[data-quick-view-root]'); await sleep(800);
      await page.evaluate(HOOK);
      const ok = await page.evaluate(() => { const b = document.querySelector('[data-quick-view-content] button[type=submit]'); if (!b) return false; b.focus(); return true; });
      R.submitFound = ok;
      await page.keyboard.press('Enter');
    } else if (mode === 'card') {
      const pick = await page.evaluate(() => { const b = document.querySelector('.product-card__sizes form [type=submit], form[data-product-card-form] [type=submit]'); if (!b) return null; b.setAttribute('data-qa-size', ''); b.scrollIntoView({ block: 'center' }); return (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 40); });
      R.cardPick = pick;
      if (!pick) throw new Error('no card size button');
      await page.locator('[data-qa-size]').locator("xpath=ancestor::*[@data-product-card][1]").hover().catch(() => {}); await sleep(1200); await clean(page);
      await page.evaluate(() => document.querySelector('[data-qa-size]').focus());
      await page.keyboard.press('Enter');
    } else { await extra(mode, page, R); R.finalItemCount = await clearCart(page).catch(() => 'err'); await browser.close(); return R; }
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
    await settle(page, 'cart-drawer'); await sleep(2000);
    R.live = await page.evaluate(() => window.__live);
    R.liveFinal = await page.evaluate(() => document.querySelector('#CartDrawer-Live')?.textContent.trim());
    R.addedCount = R.live.filter((t) => /Added to cart/.test(t)).length;
    R.otherNonEmpty = R.live.filter((t) => t && !/Added to cart/.test(t));
    R.cart = await page.evaluate(async () => { const c = await (await fetch('/cart.js')).json(); return { item_count: c.item_count }; });
    R.expected = 'Added to cart. Your cart has ' + R.cart.item_count + (R.cart.item_count === 1 ? ' item.' : ' items.');
    R.exactMatch = R.live.filter((t) => t === R.expected).length;
    await page.screenshot({ path: dir + '/' + mode + '-' + vw + '.png' });
  } catch (e) { R.error = String((e && e.stack) || e).slice(0, 500); }
  R.finalItemCount = await clearCart(page).catch(() => 'err');
  await browser.close();
  return R;
}
(async () => {
  const dir = process.argv[2]; const mode = process.argv[3]; fs.mkdirSync(dir, { recursive: true });
  const vws = process.argv[4] ? [+process.argv[4]] : [1440, 375];
  for (const vw of vws) {
    const R = await run(mode, vw, vw === 1440 ? 900 : 812, dir);
    fs.writeFileSync(dir + '/' + mode + '-' + vw + '.json', JSON.stringify(R, null, 1));
    console.log(JSON.stringify(R, null, 1));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
