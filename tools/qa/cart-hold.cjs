/* FIX-62 on the REAL /cart: what the shopper presses before cart-drawer-update.js is there, or when it never comes (static version: .state/fix62/hold.cjs).
   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 CART_VARIANT_IDS=<two in-stock variant ids> QA_BASE=http://127.0.0.1:9239 \
   node tools/qa/cart-hold.cjs [chromium|firefox|webkit] [width=1440] [only: text in the case name]
   WebKit: QA_BASE=https://127.0.0.1:9242. Every case seeds two lines of quantity 2 in its own session; /cart.js is the judge. Checkout is never
   reached: POST /cart with "checkout" is answered 204 here, its numbers are read. JS_FILE=<cart-page.js> tests another version. Exit 0 pass, 1 fail. */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const [browserName = 'chromium', widthArg = '1440', only = ''] = process.argv.slice(2);
const width = Number(widthArg);
const DELAY = 3000;
let failed = 0;
const check = (name, ok, detail) => { if (!ok) failed += 1; console.log(ok ? 'PASS' : 'FAIL', `[${browserName} ${width}]`, name, JSON.stringify(detail)); };

async function open(module) {
  const isPhone = width < 768;
  const contextOptions = isPhone ? { hasTouch: true, ...(browserName === 'firefox' ? {} : { isMobile: true }) } : {};
  const opened = await openPreview({ path: '/cart', browserName, viewport: { width, height: isPhone ? 812 : 900 }, contextOptions });
  const { page, context } = opened;
  await seedCart(page, { lines: 2, qty: 2 });
  const log = { errors: [], checkout: [], posts: [], module: 0 };
  page.on('pageerror', (e) => log.errors.push(e.message.slice(0, 160)));
  page.on('request', (r) => { const u = new URL(r.url()); if (r.method() === 'POST' && /^\/cart/.test(u.pathname)) log.posts.push(u.pathname); });
  if (process.env.JS_FILE) await page.route(/\/cart-page\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.JS_FILE, 'utf8') }));
  await page.route(/\/cart-drawer-update\.js/, async (route) => {
    log.module += 1;
    if (module === 'broken') return route.abort();
    if (module === 'slow') await new Promise((resolve) => setTimeout(resolve, DELAY));
    return route.continue().catch(() => {});
  });
  await page.route((url) => url.pathname === '/cart', (route) => {
    const body = route.request().postData() || '';
    if (route.request().method() !== 'POST' || !/checkout/.test(body)) return route.fallback();
    log.checkout.push([...body.matchAll(/name="updates\[\]"\s+(\d+)/g)].map((m) => +m[1]).concat([...new URLSearchParams(body).getAll('updates[]')].map(Number)));
    return route.fulfill({ status: 204 });
  });
  await page.goto(new URL('/cart', page.url()).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.querySelectorAll('.shopify-pc__banner__dialog').forEach((d) => d.remove()); return customElements.whenDefined('cart-page').then(() => true); });
  const line = (n) => page.locator('.main-cart [data-key]').nth(n);
  const press = (n, action) => line(n).locator(`[data-quantity-action="${action}"]`).click();
  const cart = async () => { const c = await page.evaluate(() => fetch('/cart.js', { headers: { accept: 'application/json' } }).then((r) => r.json())); return c.items.map((i) => i.quantity); };
  const shown = () => page.locator('.main-cart [data-quantity-field]').evaluateAll((fields) => fields.map((f) => +f.value));
  // Waits until the store and the page agree on the wanted numbers
  const settled = async (want) => { const end = Date.now() + 15000; let got; do { await page.waitForTimeout(400); try { got = { cart: await cart(), shown: await shown() }; } catch { got = {}; } } while (JSON.stringify([got.cart, got.shown]) !== JSON.stringify([want, want]) && Date.now() < end); return got; };
  const focus = () => page.evaluate(() => { const a = document.activeElement; return a.localName + (a.matches('[data-quantity-field]') ? '[field]' : '') + (a.dataset.quantityAction ? '[' + a.dataset.quantityAction + ']' : ''); });
  return { ...opened, page, context, log, line, press, cart, shown, settled, focus };
}
const same = (got, want) => JSON.stringify(got.cart) === JSON.stringify(want) && JSON.stringify(got.shown) === JSON.stringify(want);
const errorText = (t, n) => t.line(n).locator('.cart-line-item__error').textContent();
const checkoutButton = (t) => t.page.locator('.main-cart [name="checkout"]').first();

const CASES = {
  'slow: +++ on line 1, + on line 2': ['slow', async (t) => {
    for (let i = 0; i < 3; i += 1) await t.press(0, 'increase');
    await t.press(1, 'increase'); const early = await t.shown(); const got = await t.settled([5, 3]);
    return [same(got, [5, 3]) && JSON.stringify(early) === '[5,3]', { early, ...got }];
  }],
  'slow: ++-': ['slow', async (t) => { await t.press(0, 'increase'); await t.press(0, 'increase'); await t.press(0, 'decrease'); const got = await t.settled([3, 2]); return [same(got, [3, 2]), got]; }],
  'slow: typed 4, pressed elsewhere: number kept, focus not pulled back': ['slow', async (t) => {
    const field = t.line(0).locator('[data-quantity-field]'); await field.fill('4'); await t.page.locator('h1').first().click();
    const got = await t.settled([4, 2]); const focus = await t.focus(); return [same(got, [4, 2]) && !focus.includes('[field]'), { ...got, focus }];
  }],
  'slow: Remove line 1, + on line 2': ['slow', async (t) => { await t.line(0).locator('.cart-line-item__remove').click(); await t.press(1, 'increase'); const got = await t.settled([3]); return [same(got, [3]), got]; }],
  'slow: + then a link: the link wins': ['slow', async (t) => {
    await t.press(0, 'increase'); await t.page.evaluate(() => { const a = document.createElement('a'); a.href = '/collections/all'; a.id = 'qa-link'; a.textContent = 'x'; document.querySelector('.main-cart').prepend(a); });
    await t.page.locator('#qa-link').click(); await t.page.waitForTimeout(DELAY + 2500); const at = new URL(t.page.url()).pathname; return [at === '/collections/all', { at }];
  }],
  'slow: Remove then a link: the link wins': ['slow', async (t) => {
    await t.page.evaluate(() => { const a = document.createElement('a'); a.href = '/collections/all'; a.id = 'qa-link'; a.textContent = 'x'; document.querySelector('.main-cart').prepend(a); });
    await t.line(0).locator('.cart-line-item__remove').click(); await t.page.locator('#qa-link').click(); await t.page.waitForTimeout(DELAY + 2500); const at = new URL(t.page.url()).pathname; return [at === '/collections/all', { at }];
  }],
  'slow: ++ then Checkout: the new numbers are posted': ['slow', async (t) => { await t.press(0, 'increase'); await t.press(0, 'increase'); await checkoutButton(t).click(); await t.page.waitForTimeout(1200); const sent = t.log.checkout; return [JSON.stringify(sent) === '[[4,2]]', { sent }]; }],
  'slow: Remove then Checkout: 0 is posted': ['slow', async (t) => { await t.line(0).locator('.cart-line-item__remove').click(); await checkoutButton(t).click(); await t.page.waitForTimeout(1200); const sent = t.log.checkout; return [JSON.stringify(sent) === '[[0,2]]', { sent }]; }],
  'broken: + shows the number and an error, Checkout posts it': ['broken', async (t) => {
    await t.press(0, 'increase'); await t.page.waitForFunction(() => document.querySelector('.main-cart .cart-line-item__error').textContent.trim(), null, { timeout: 8000 }).catch(() => {});
    const error = (await errorText(t, 0)).trim(); const shown = await t.shown(); await checkoutButton(t).click(); await t.page.waitForTimeout(1200);
    return [!!error && shown[0] === 3 && JSON.stringify(t.log.checkout) === '[[3,2]]', { error, shown, sent: t.log.checkout }];
  }],
  'broken: Remove removes the line': ['broken', async (t) => { await t.line(0).locator('.cart-line-item__remove').click(); const got = await t.settled([2]); return [same(got, [2]), got]; }],
  'broken: Enter posts the form': ['broken', async (t) => {
    const field = t.line(0).locator('[data-quantity-field]'); await field.focus(); await t.page.waitForTimeout(1500); await field.fill('5'); await field.press('Enter');
    const got = await t.settled([5, 2]); return [same(got, [5, 2]), { ...got, posts: t.log.posts }];
  }],
  'ready: one request for each press': ['ready', async (t) => {
    await t.line(0).locator('[data-quantity-field]').focus(); await t.page.waitForTimeout(2500); t.log.posts.length = 0;
    await t.press(0, 'increase'); await t.settled([3, 2]); await t.press(1, 'decrease'); const got = await t.settled([3, 1]);
    return [same(got, [3, 1]) && t.log.posts.length === 2, { ...got, posts: t.log.posts }];
  }],
  'ready: + then a link, Back: same number as the cart': ['ready', async (t) => {
    await t.press(0, 'increase'); await t.settled([3, 2]); await t.page.goto(new URL('/collections/all', t.page.url()).href); await t.page.goBack({ waitUntil: 'load' }); const got = await t.settled([3, 2]);
    return [same(got, [3, 2]), got];
  }]
};

(async () => {
  for (const [name, [module, run]] of Object.entries(CASES)) {
    if (only && !name.includes(only)) continue;
    let t;
    try { t = await open(module); const [ok, detail] = await run(t); // WebKit reports a ?sections= request cancelled by leaving the page as a page error; only the link cases leave while one runs
      const errors = t.log.errors.filter((message) => !(browserName === 'webkit' && / then a link/.test(name) && /\/\?sections=\S+ due to access control checks/.test(message)));
      check(name, ok && !errors.length, { ...detail, module: t.log.module, errors: errors.length ? errors : undefined, cancelled: t.log.errors.length - errors.length || undefined }); }
    catch (error) { check(name + ' threw', false, error.message.slice(0, 220)); }
    await t?.browser.close();
  }
  console.log(failed ? `FAILED ${failed}` : 'ALL PASS');
  process.exitCode = failed ? 1 : 0;
})();
