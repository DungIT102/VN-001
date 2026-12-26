/**
 * outfits-errors.cjs: PRD-25 home-h3 Task.03-04, N3 (lỗi khi thêm) và N4 (setting "sau khi thêm", trang giỏ).
 * Trang /?view=qa-home-h3-outfits; ca cart* dùng /cart?view=qa-home-h3 (fixture templates/cart.qa-home-h3.json =
 * templates/cart.json + một section outfits; section đó phải có bộ một tab chứa qa-stock-states).
 *
 * Chạy (từ tools/):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node qa/outfits-errors.cjs <chromium|firefox|webkit> <375|1440> <ca,ca,... | n3 | n4 | cart>
 *   WebKit: QA_BASE=https://127.0.0.1:9242 (gzip-proxy H2=1). 375 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Ca:
 *   n3   = t7a (429 GIẢ LẬP) · t7b (500, thân HTML) · t7c (mất mạng): câu lỗi thấy được, 5 s 0 POST mới, bỏ chặn bấm lại được
 *          t8all · t8one: 422 THẬT, giỏ có sẵn 3 cái qa-stock-states S (kho còn 3)
 *   n4   = drawer · none · page · checkout · custom (đặt data-after-add trên cart-drawer; checkout, custom: điều hướng bị
 *          trả 204, chỉ ghi URL đích, không mở thanh toán)
 *   cart = cartempty · cartfull · cartpage (setting "page") · cart422: danh sách giỏ tự vẽ lại, trang không tải lại
 * Env:
 *   OUT=<thư mục>  ảnh sau mỗi ca
 *   BREAK=<kiểu>   phá file JS trên đường tải, ca ghi cạnh phải FAIL:
 *     retry, mute → t7* | nopartial, norefresh → t8all | allpartial → t8one
 *     noopener → drawer | opens → none | noleave → page, checkout, custom | cartdeaf → cart*
 * Thoát: 0 mọi ca PASS, 1 có FAIL, 2 lỗi môi trường. Tự dọn giỏ trước mỗi ca và khi xong.
 */
const { openPreview, settle, safeGoto, check429, QA_BASE } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '375', caseArg = 'n3'] = process.argv.slice(2);
const width = Number(widthArg);
const GROUPS = { n3: 't7a,t7b,t7c,t8all,t8one', n4: 'drawer,none,page,checkout,custom', cart: 'cartempty,cartfull,cartpage,cart422' };
const names = caseArg.split(',').flatMap((c) => (GROUPS[c] || c).split(','));
const HOME = '/?view=qa-home-h3-outfits';
const CART = '/cart?view=qa-home-h3';
const LOW_STOCK_ID = '68910976041256'; // qa-stock-states S, còn 3
const LOW_STOCK = 3;
const QUIET_MS = 5000;
const isTouch = width < 768 && engine !== 'firefox';

const BREAKS = {
  retry: ['product-set.js', 'else reportFailure(form, error, itemCount);', 'else { reportFailure(form, error, itemCount); setTimeout(() => add(form, body, itemCount, button), 1000); }'],
  mute: ['product-set.js', 'else reportFailure(form, error, itemCount);', 'else clearResult(form);'],
  nopartial: ['product-set.js', 'const isPartial = isRefused && itemCount > 1;', 'const isPartial = false;'],
  allpartial: ['product-set.js', 'const isPartial = isRefused && itemCount > 1;', 'const isPartial = isRefused;'],
  norefresh: ['product-set.js', 'if (isPartial) refreshCart();', ''],
  noopener: ['product-card.js', 'drawer.open(opener);', 'document.activeElement.blur(); drawer.open();'], // without the blur, <dialog> gives the focus back by itself
  opens: ['product-card.js', "if (!drawer || action === 'none' ||", 'if (!drawer ||'],
  noleave: ['product-card.js', 'return url ? leave(() => location.assign(url)) :', 'return'],
  cartdeaf: ['cart-page.js', 'return this.redraw(event.detail);', 'return;'],
};

let page;
let failures = 0;
const net = { mode: null, posts: 0, hits: 0, navigations: [], held: [] };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const press = (locator) => (isTouch ? locator.tap() : locator.click());

/** checks: { tên: boolean }; PASS khi mọi giá trị là true. */
async function report(name, checks, data) {
  const failed = Object.keys(checks).filter((key) => checks[key] !== true);
  if (failed.length) failures += 1;
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${width}${process.env.BREAK ? `-${process.env.BREAK}` : ''}.png` });
  console.log(`${failed.length ? 'FAIL' : 'PASS'} ${engine} ${width} ${name} ${JSON.stringify({ failed, ...data })}`);
}

async function call(url, method = 'GET', body) {
  const res = await page.evaluate(async ([u, m, b]) => {
    const r = await fetch(u, { method: m, ...(b ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) } : {}) });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, [url, method, body]);
  check429(res.status, QA_BASE + url);
  if (res.status !== 200) throw new Error(`${method} ${url} -> ${res.status}`);
  return res.body;
}
const cartNow = async () => {
  const c = await call('/cart.js');
  return { count: c.item_count, lines: c.items.map((i) => `${i.variant_id}x${i.quantity}`).sort(), titles: c.items.map((i) => i.product_title) };
};

async function fresh(path = HOME, seed = 0) {
  Object.assign(net, { mode: null });
  await call('/cart/clear.js', 'POST');
  if (seed) await call('/cart/add.js', 'POST', { items: [{ id: Number(LOW_STOCK_ID), quantity: seed }] });
  await safeGoto(page, QA_BASE + path, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('PASSWORD ' + page.url());
  await page.waitForFunction(() => document.querySelector('[data-product-set]')?.hasAttribute('data-ready'), null, { timeout: 15000 });
  const start = await cartNow();
  if (start.count !== seed) throw new Error(`cart start ${start.count}, expected ${seed}`);
  await page.evaluate(() => { window.qaSameDocument = true; });
  Object.assign(net, { posts: 0, hits: 0, navigations: [], held: [] });
  await settle(page);
}

const section = (n) => page.locator('.s-outfits').nth(n);
const formIn = (n) => section(n).locator('[data-product-set]').first();
const submitOf = (form) => form.locator('[type="submit"]');
const chosen = (form) => form.evaluate((f) => [...f.querySelectorAll('[name$="[id]"]')].map((x) => `${x.value}x1`).sort());
const waitIdle = async (form) => {
  await page.waitForFunction((f) => !f.hasAttribute('data-loading'), await form.elementHandle(), { timeout: 15000 });
  await settle(page);
};
/** Bấm, chờ trả lời thật của /cart/add.js, chờ form hết bận. */
async function pressAndAnswer(button, form) {
  const answer = page.waitForResponse((r) => /\/cart\/add\.js$/.test(new URL(r.url()).pathname), { timeout: 15000 });
  answer.catch(() => {});
  await press(button);
  const res = await answer;
  check429(res.status(), res.url());
  const body = await res.json().catch(() => null);
  await waitIdle(form);
  return { status: res.status(), description: body?.description };
}
/** Câu báo trong form, đo tại chỗ khách vừa bấm (không cuộn thêm). */
const said = (form) => form.evaluate((f) => {
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + Math.min(r.width / 2, 40), r.y + r.height / 2);
    return r.width > 1 && r.height > 1 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility === 'visible' && !!hit && (e === hit || e.contains(hit));
  };
  const status = f.querySelector('[data-set-status]');
  const link = status.querySelector('a');
  return {
    text: status.textContent.trim(),
    seen: seen(status),
    gapToButton: Math.round(status.getBoundingClientRect().top - f.querySelector('[type="submit"]').getBoundingClientRect().bottom),
    state: ['data-loading', 'data-error', 'data-success'].filter((a) => f.hasAttribute(a)),
    busyButtons: f.querySelectorAll('[aria-disabled="true"], button[data-loading]').length,
    link: link && { text: link.textContent.trim(), href: link.getAttribute('href'), seen: seen(link) },
    failedText: f.dataset.textFailed,
    addedText: f.dataset.textAdded,
    partialText: f.dataset.textPartial,
  };
});
const bubbles = () => page.evaluate(() => [...document.querySelectorAll('[data-cart-count]')].map((e) => (e.hidden ? 0 : Number(e.textContent.match(/\d+/)?.[0]))));
/** Chờ số trên biểu tượng giỏ bằng số cần có; hết giờ thì trả số đang hiện để ca báo FAIL. */
async function bubblesAt(count) {
  await page.waitForFunction((n) => {
    const all = [...document.querySelectorAll('[data-cart-count]')];
    return all.length && all.every((e) => (e.hidden ? 0 : Number(e.textContent.match(/\d+/)?.[0])) === n);
  }, count, { timeout: 10000 }).catch(() => {});
  return bubbles();
}
const drawer = () => page.evaluate(() => {
  const d = document.querySelector('cart-drawer dialog');
  return { open: d.open, text: d.textContent.toLowerCase() };
});
const configure = (value, url) => page.evaluate(([v, u]) => {
  const host = document.querySelector('cart-drawer');
  host.dataset.afterAdd = v;
  if (u) host.dataset.afterAddUrl = u;
  else host.removeAttribute('data-after-add-url');
}, [value, url]);
const missingIn = (text, titles) => titles.filter((t) => !text.includes(t.toLowerCase()));

async function simulatedFailure(name, mode) {
  await fresh();
  await configure('drawer');
  const form = formIn(0);
  const expected = await chosen(form);
  net.mode = mode;
  await press(submitOf(form));
  await page.waitForFunction((f) => f.hasAttribute('data-error') || f.hasAttribute('data-success'), await form.elementHandle(), { timeout: 15000 }).catch(() => {});
  await settle(page);
  const error = await said(form);
  await page.waitForTimeout(QUIET_MS); // AC: 5 s không có POST mới
  const quiet = { posts: net.posts, routeHits: net.hits };
  const still = await said(form);
  const cartBlocked = await cartNow();
  net.mode = null;
  await press(submitOf(form));
  await page.waitForFunction(() => document.querySelector('cart-drawer dialog').open, null, { timeout: 15000 }).catch(() => {});
  await waitIdle(form);
  const [after, cart] = [await said(form), await cartNow()];
  await report(name, {
    errorText: error.text !== '' && error.text === error.failedText,
    errorSeen: error.seen,
    errorState: same(error.state, ['data-error']) && error.busyButtons === 0,
    errorStays: still.text === error.text,
    noNewPost: quiet.posts === 1 && quiet.routeHits === 1,
    cartUntouched: cartBlocked.count === 0,
    secondPressAdds: net.posts === 2 && same(cart.lines, expected) && (await drawer()).open,
    errorGone: after.text === '' && !after.state.length,
  }, { mode, text: error.text, gapToButton: error.gapToButton, afterQuiet: quiet, postsAfterRetry: net.posts, got: cart.lines, expected });
}

async function chooseLowStock(form) {
  await form.locator('select').filter({ has: page.locator(`option[value="${LOW_STOCK_ID}"]`) }).selectOption(LOW_STOCK_ID);
}

/** Thêm vào giỏ ở trang giỏ, rồi so danh sách giỏ đang hiện với /cart.js. */
async function onCartPage(name, { seed = 0, setting = 'drawer', refused = false }) {
  await fresh(CART, seed);
  await configure(setting, setting === 'page' ? '/cart' : undefined);
  const form = formIn(0);
  if (refused) await chooseLowStock(form);
  const answer = await pressAndAnswer(submitOf(form), form);
  const cart = await cartNow();
  const read = () => page.evaluate(() => [...document.querySelectorAll('cart-page [data-line]')].map((l) => l.dataset.key.split(':')[0]));
  await page.waitForFunction((n) => document.querySelectorAll('cart-page [data-line]').length === n, cart.lines.length, { timeout: 10000 }).catch(() => {});
  await settle(page);
  const shown = await read();
  const message = await said(form);
  const icon = await bubblesAt(cart.count);
  await report(name, {
    answered: answer.status === (refused ? 422 : 200) && net.posts === 1,
    cartGrew: cart.count > seed,
    listMatches: same([...shown].sort(), cart.lines.map((l) => l.split('x')[0]).sort()),
    noReload: (await page.evaluate(() => window.qaSameDocument === true)) && net.navigations.length === 0,
    drawerClosed: !(await drawer()).open,
    iconMatches: icon.every((n) => n === cart.count),
    message: refused ? message.text.startsWith(answer.description) && message.text.includes(message.partialText) : message.text === message.addedText,
  }, { status: answer.status, seed, setting, shown, cart: cart.lines, icon, message: message.text, navigations: net.navigations });
}

async function leaves(name, target) {
  await fresh();
  await configure(name, target);
  const form = formIn(0);
  const expected = await chosen(form);
  const isHeld = name !== 'page';
  const matches = (url) => url.pathname === target;
  const hold = (route) => {
    if (!route.request().isNavigationRequest()) return route.fallback();
    net.held.push(route.request().url());
    return route.fulfill({ status: 204, body: '' });
  };
  if (isHeld) await page.route(matches, hold);
  await press(submitOf(form));
  const end = Date.now() + 15000;
  while (Date.now() < end && !(isHeld ? net.held.length : page.url() === QA_BASE + target)) await page.waitForTimeout(50);
  if (!isHeld) await page.waitForLoadState('load');
  const [cart, d, url] = [await cartNow(), await drawer(), page.url()];
  const lines = await page.locator('cart-page [data-line]').count();
  if (isHeld) await page.unroute(matches, hold);
  await report(name, {
    onePost: net.posts === 1,
    target: isHeld ? same(net.held, [QA_BASE + target]) : url === QA_BASE + target && lines === 4,
    cart: same(cart.lines, expected),
    drawerClosed: !d.open,
  }, { target: isHeld ? net.held : url, linesOnCartPage: lines, posts: net.posts, got: cart.lines, expected });
}

const CASES = {
  t7a: () => simulatedFailure('t7a', '429'),
  t7b: () => simulatedFailure('t7b', '500'),
  t7c: () => simulatedFailure('t7c', 'offline'),
  async t8all() {
    await fresh(HOME, LOW_STOCK);
    const form = formIn(1);
    await chooseLowStock(form);
    const answer = await pressAndAnswer(submitOf(form), form);
    const cart = await cartNow();
    const icon = await bubblesAt(cart.count);
    const message = await said(form);
    const d = await drawer();
    const checks = {
      refused: answer.status === 422 && net.posts === 1,
      shopifyText: !!answer.description && message.text.startsWith(answer.description),
      partialText: !!message.partialText && message.text.includes(message.partialText),
      seen: message.seen,
      link: !!message.link?.seen,
      iconMatches: icon.length > 0 && icon.every((n) => n === cart.count),
      drawerFresh: !d.open && !missingIn(d.text, cart.titles).length,
    };
    if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/t8all-message-${engine}-${width}.png` });
    if (message.link) {
      await press(form.locator('[data-set-status] a'));
      await page.waitForURL((u) => u.pathname === '/cart', { timeout: 15000 }).catch(() => {});
    }
    checks.linkOpensCart = new URL(page.url()).pathname === '/cart';
    await report('t8all', checks, { status: answer.status, message: message.text, link: message.link, gapToButton: message.gapToButton, seed: LOW_STOCK, itemCount: cart.count, icon, cart: cart.lines });
  },
  async t8one() {
    await fresh(HOME, LOW_STOCK);
    const form = formIn(1);
    await chooseLowStock(form);
    const row = form.locator('[data-set-item]').filter({ has: page.locator(`option[value="${LOW_STOCK_ID}"]`) });
    const before = await cartNow();
    const answer = await pressAndAnswer(row.locator('[data-set-add-one]'), form);
    const [cart, message] = [await cartNow(), await said(form)];
    const icon = await bubbles();
    await report('t8one', {
      refused: answer.status === 422 && net.posts === 1,
      onlyShopifyText: !!answer.description && message.text === answer.description,
      noLink: !message.link,
      cartSame: same(cart.lines, before.lines),
      iconMatches: icon.every((n) => n === cart.count),
      drawerClosed: !(await drawer()).open,
    }, { status: answer.status, message: message.text, seenWithoutScroll: message.seen, before: before.lines, cart: cart.lines, icon });
  },
  async drawer() {
    await fresh();
    await configure('drawer');
    const form = formIn(0);
    const expected = await chosen(form);
    await pressAndAnswer(submitOf(form), form);
    await page.waitForFunction(() => document.querySelector('cart-drawer dialog').open, null, { timeout: 10000 }).catch(() => {});
    await settle(page);
    const [d, cart] = [await drawer(), await cartNow()];
    const icon = await bubblesAt(cart.count);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('cart-drawer dialog').open, null, { timeout: 5000 }).catch(() => {});
    await settle(page);
    const focus = await submitOf(form).evaluate((b) => (b === document.activeElement ? 'pressed button' : document.activeElement.outerHTML.slice(0, 80)));
    await report('drawer', {
      opened: d.open,
      hasNewItems: cart.titles.length === 4 && !missingIn(d.text, cart.titles).length,
      cart: same(cart.lines, expected),
      iconMatches: icon.every((n) => n === cart.count),
      closedByEsc: !(await drawer()).open,
      focusBack: focus === 'pressed button',
    }, { missing: missingIn(d.text, cart.titles), focus, icon, got: cart.lines });
  },
  async none() {
    await fresh();
    await configure('none');
    const form = formIn(0);
    const expected = await chosen(form);
    await pressAndAnswer(submitOf(form), form);
    const [cart, message] = [await cartNow(), await said(form)];
    const icon = await bubblesAt(cart.count);
    await report('none', {
      added: message.text !== '' && message.text === message.addedText && message.seen && same(message.state, ['data-success']),
      drawerClosed: !(await drawer()).open,
      iconMatches: icon.length > 0 && icon.every((n) => n === cart.count),
      cart: same(cart.lines, expected),
      noNavigation: net.navigations.length === 0,
    }, { message: message.text, gapToButton: message.gapToButton, icon, itemCount: cart.count });
  },
  page: () => leaves('page', '/cart'),
  checkout: () => leaves('checkout', '/checkout'),
  custom: () => leaves('custom', '/pages/qa-after-add'),
  cartempty: () => onCartPage('cartempty', {}),
  cartfull: () => onCartPage('cartfull', { seed: 1 }),
  cartpage: () => onCartPage('cartpage', { seed: 1, setting: 'page' }),
  cart422: () => onCartPage('cart422', { seed: LOW_STOCK, refused: true }),
};

(async () => {
  const broken = BREAKS[process.env.BREAK];
  if (process.env.BREAK && !broken) throw new Error('BREAK?');
  if (names.some((name) => !CASES[name])) throw new Error('ca lạ: ' + names.filter((name) => !CASES[name]));
  const contextOptions = isTouch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {};
  const { browser, page: opened } = await openPreview({ path: HOME, browserName: engine, viewport: { width, height: width < 768 ? 812 : 900 }, contextOptions });
  page = opened;
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/cart\/add/.test(r.url())) net.posts += 1;
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) net.navigations.push(new URL(r.url()).pathname);
  });
  await page.route(/\/cart\/add/, async (route) => {
    net.hits += 1;
    if (net.mode === '429') return route.fulfill({ status: 429, contentType: 'application/json', body: '{"status":429,"description":"Too many requests"}' });
    if (net.mode === '500') return route.fulfill({ status: 500, contentType: 'text/html', body: '<h1>Error</h1>' });
    if (net.mode === 'offline') return route.abort('internetdisconnected');
    return route.continue();
  });
  let patched = 0;
  if (broken) {
    await page.route((url) => url.pathname.endsWith(`/${broken[0]}`), async (route) => {
      const response = await route.fetch();
      const source = await response.text();
      if (source.includes(broken[1])) patched += 1;
      await route.fulfill({ response, body: source.replaceAll(broken[1], () => broken[2]) });
    });
  }
  try {
    for (const name of names) {
      try {
        await CASES[name]();
      } catch (error) {
        if (/BLOCKED_429|PASSWORD/.test(error.message)) throw error;
        await report(name, { ran: false }, { error: error.message.split('\n')[0] });
      }
    }
  } finally {
    console.log(`INFO pageerror=${JSON.stringify(errors)}${broken ? ` BREAK=${process.env.BREAK} patched=${patched}` : ''}`);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await call('/cart/clear.js', 'POST').then(async () => console.log(`INFO cart sau dọn: ${(await cartNow()).count}`), (e) => console.log(`INFO chưa dọn được giỏ: ${e.message}`));
    await browser.close();
  }
  if (broken && !patched) throw new Error('BREAK không khớp mã nguồn');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message); process.exit(2); });
