/**
 * cart-drawer-empty.cjs — PRD-36 Task.03 và Task.04: nạp gợi ý của ngăn giỏ rỗng; thêm giỏ, xem nhanh, focus (ca t04-*, chỉ trang tĩnh). Ca đặt tên theo mã AC, thoát 1 khi trượt, 2 khi không đo được.
 *   Trang tĩnh (mặc định): origin giả, JS thật đọc từ THEME_DIR (mặc định ../VN-003-blog), section và Cart API giả bằng page.route.
 *   Cửa hàng: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… CART_VARIANT_IDS=<id còn hàng> (F0: 2 bộ sưu tập, 4 sản phẩm).
 *   PRODUCT_CARD=<file> thay assets/product-card.js của THEME_DIR (khi bản nháp đang sửa dở). Ca t04-gs* theo mã GS-1, GS-2, GS-4 đến GS-10, GS-12, GS-13.
 *   EMPTY_JS=<file> thay assets/cart-drawer-empty.js (chạy ca mới trên bản trước).
 * node qa/cart-drawer-empty.cjs [--browser chromium,webkit,firefox] [--case n1,n2-hang,...]
 */
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');

const BASE = process.env.QA_BASE || '';
const ORIGIN = BASE || 'http://qa.static.test';
const THEME = process.env.THEME_DIR || path.resolve(__dirname, '../../../VN-003-blog');
const arg = (name, fallback) => {
  const at = process.argv.indexOf('--' + name);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SECTION = /[?&]section_id=cart-drawer-empty/;
const MODULE = /\/cart-drawer-empty\.js/;

const OVERRIDES = { '/assets/product-card.js': process.env.PRODUCT_CARD, '/assets/cart-drawer-empty.js': process.env.EMPTY_JS };

/* ---------- static fixture ---------- */
const css = (file) => (fs.readFileSync(path.join(THEME, file), 'utf8').match(/\{%-? stylesheet -?%\}([\s\S]*?)\{%-? endstylesheet/) || [])[1] || '';
const emptyContent = '<div class="cart-drawer__empty" data-cart-empty><p class="cart-drawer__empty-message">Empty</p><a class="button" href="/collections/all">Shop</a></div>';
const lines = '<form id="CartDrawer-Form"><ul class="cart-drawer__items" id="CartDrawer-Items" tabindex="-1"><li data-key="k1"><a class="cart-line-item__remove" href="/cart/change?id=k1&quantity=0">Remove</a><input type="number" value="1" aria-label="Qty" data-quantity-field></li></ul><button name="checkout">Checkout</button></form>';
const content = (count) => `<div class="cart-drawer__content" id="CartDrawer-Content" data-live-added="Item added to your cart">${count ? lines : emptyContent}</div>`;
const STATUS = '<div class="product-card__status" role="status" data-adding="Adding" data-added="Added to your cart" data-failed="Add failed"></div>';
const plus = (id, value) => `<form id="${id}" data-product-card-form action="/cart/add" method="post"><input type="hidden" name="id" value="${value}"><button type="submit" aria-label="Add">+</button></form>`;
const outsideCard = `<script src="/assets/product-card.js" defer></script><article data-product-card><div class="product-card__action">${plus('outside', 900)}${STATUS}</div></article>`;
const appArea = '<div data-cart-apps><form id="app" action="/apps/x"><button>App</button></form></div>';
const page0 = (count, { element = true, shell = false, after = 'drawer', outside = false } = {}) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>qa</title>
<style>${css('sections/cart-drawer.liquid')}</style>
<script src="/assets/overlay-dialog.js" defer></script><script src="/assets/cart-drawer.js" defer></script></head><body>
<a href="/cart" data-cart-drawer-trigger>Cart</a>
<cart-drawer id="CartDrawer" class="cart-drawer" data-section-id="s" data-after-add="${after}" data-update-src="/assets/cart-drawer-update.js">
<dialog id="CartDrawer-Dialog" class="overlay-dialog" data-overlay-dialog aria-label="Cart"><button type="button" id="close" command="close" commandfor="CartDrawer-Dialog">Close</button>
<div class="overlay-dialog__body" tabindex="0"><p id="CartDrawer-Live" aria-live="polite"></p>${content(count)}
${element ? '<cart-drawer-empty class="cart-drawer__more" data-src="/assets/cart-drawer-empty.js" data-url="/?section_id=cart-drawer-empty"></cart-drawer-empty>' : ''}
${outside ? appArea : ''}</div></dialog></cart-drawer>${outside ? outsideCard : ''}${shell ? '<div data-quick-view-root id="own-shell"></div>' : ''}</body></html>`;
const sizes = '<form class="product-card__sizes" data-product-card-form action="/cart/add" method="post"><button type="submit" name="id" value="101">S</button><button type="submit" name="id" value="102">M</button></form>';
const card = (i) => `<li class="s-cart-drawer-empty__product"><article data-product-card><div class="product-card__media"><a data-quick-view href="/products/p${i}">P${i}</a></div>
<div class="product-card__action">${i === 1 ? sizes : i === 2 ? plus('plus', 201) : i === 3 ? plus('plus3', 203) : ''}${STATUS}</div></article></li>`;
const quickShell = `<div data-quick-view-root data-quick-view-src="/assets/quick-view.js" data-product-form-src="/assets/product-form.js"><dialog id="QuickView" data-overlay-dialog aria-labelledby="QuickView-title">
<h2 id="QuickView-title">Quick view</h2><button type="button" command="close" commandfor="QuickView">Close</button><p role="status" data-quick-view-status data-adding="Adding" data-added="Added to your cart" data-failed="Failed" data-loading="Loading"></p><div data-quick-view-content></div></dialog></div>`;
const quickView = '<div class="quick-view"><h2 id="QuickViewTitle-1">P</h2><form data-product-form action="/cart/add" method="post"><input type="hidden" name="id" value="301"><button type="submit" name="add">Add to cart</button></form></div>';
const section = () => `<div id="shopify-section-cart-drawer-empty"><style data-section-stylesheet>${css('sections/cart-drawer-empty.liquid')}</style>
<div class="s-cart-drawer-empty" data-cart-empty-content>
<ul class="s-cart-drawer-empty__collections">${[1, 2].map((i) => `<li><a class="s-cart-drawer-empty__collection" href="/c${i}">C${i}</a></li>`).join('')}</ul>
<ul class="s-cart-drawer-empty__products">${[1, 2, 3, 4].map(card).join('')}</ul></div>
${quickShell}
<script src="/assets/qa-card.js?v=1" defer></script><script src="/assets/product-card.js?v=1" defer></script></div>`;

/* ---------- harness ---------- */
async function open(browser, { count = 0, options, js = true, route = '/', width = 1440 } = {}) {
  // Store: preview.cjs opens the page itself, with the saved session. One password POST per case would lock the store out.
  const store = BASE && await require('./preview.cjs').openPreview({ path: '/search', browserName: browser.browserType().name(), noPopup: true, viewport: { width, height: 900 }, contextOptions: { javaScriptEnabled: js } });
  const context = store ? store.context : await browser.newContext({ javaScriptEnabled: js, viewport: { width, height: 900 } });
  const page = store ? store.page : await context.newPage();
  if (store) context.on('close', () => store.browser.close().catch(() => {}));
  const t = { context, page, errors: [], sections: 0, modules: 0, cards: 0, adds: [], addStatus: 200, addDelay: 300, cart: count, onSection: null, onModule: null };
  page.on('pageerror', (error) => t.errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource|status of 500|cart-drawer-empty/.test(message.text())) t.errors.push(message.text()); });
  page.on('request', (request) => {
    if (SECTION.test(request.url())) t.sections += 1;
    if (MODULE.test(request.url())) t.modules += 1;
  });
  if (!BASE) {
    await page.route(`${ORIGIN}/**`, (r) => {
      const url = new URL(r.request().url());
      const json = (body) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
      const sections = () => ({ s: `<div>${content(t.cart)}</div>` });
      if (url.pathname.startsWith('/assets/')) {
        if (url.pathname.endsWith('qa-card.js')) { t.cards += 1; return r.fulfill({ contentType: 'text/javascript', body: 'window.qaCard = (window.qaCard || 0) + 1;' }); }
        return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(OVERRIDES[url.pathname] || path.join(THEME, url.pathname.slice(1)), 'utf8') });
      }
      if (url.searchParams.has('sections')) return json(sections());
      if (url.pathname === '/cart/add.js') {
        t.adds.push((r.request().postData() || '').match(/name="id"\r?\n\r?\n(\d+)/)?.[1] || '?');
        return sleep(t.addDelay).then(() => {
          if (t.addStatus === 0) return r.abort();
          if (t.addStatus !== 200) return r.fulfill({ status: t.addStatus, contentType: 'application/json', body: JSON.stringify(t.noDescription ? {} : { description: 'Sold out' }) });
          t.cart = 1;
          return json({ id: 1 });
        });
      }
      if (url.searchParams.get('section_id') === 'quick-view') return r.fulfill({ contentType: 'text/html', body: quickView });
      if (url.searchParams.has('section_id')) return r.fulfill({ contentType: 'text/html', body: section() });
      if (url.pathname === '/cart/change.js') { t.cart = 0; return json({ items: [], item_count: 0, sections: sections() }); }
      if (url.pathname === '/cart.js') return json({ items: t.cart ? [{ key: 'k1', quantity: 1 }] : [], item_count: t.cart });
      return r.fulfill({ contentType: 'text/html', body: page0(t.cart, options) });
    });
  }
  // later routes win: a case sets onSection / onModule to hold, fail or delay; unset, the request goes on
  await page.route((url) => SECTION.test(url.href), (r) => (t.onSection ? t.onSection(r) : r.fallback()));
  await page.route(MODULE, (r) => (t.onModule ? t.onModule(r) : r.fallback()));
  if (BASE) await setCart(t, count);
  t.go = () => page.goto(ORIGIN + route, { waitUntil: 'load' });
  return t;
}
async function setCart(t, count) {
  if (!BASE) { t.cart = count; return; }
  const id = Number((process.env.CART_VARIANT_IDS || '').split(',')[0]);
  if (count && !id) throw new Error('thiếu CART_VARIANT_IDS');
  await t.page.goto(ORIGIN + '/search', { waitUntil: 'domcontentloaded' });
  await t.page.evaluate(async ([variant, quantity]) => {
    const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    await post('/cart/clear.js', {});
    if (quantity) await post('/cart/add.js', { id: variant, quantity });
  }, [id, count]);
}
const clickIcon = (t) => t.page.evaluate(() => document.querySelector('[data-cart-drawer-trigger]').click());
const close = (t) => t.page.evaluate(() => document.querySelector('#CartDrawer-Dialog').close());
const refresh = (t) => t.page.evaluate(() => document.dispatchEvent(new CustomEvent('cart:refresh')));
const removeLast = (t) => t.page.click('cart-drawer .cart-line-item__remove');
const state = (t) => t.page.evaluate(() => {
  const el = document.querySelector('cart-drawer-empty');
  const list = el && el.querySelector('.s-cart-drawer-empty__products');
  return {
    state: el ? el.dataset.state || '' : null,
    collections: el ? el.querySelectorAll('.s-cart-drawer-empty__collection').length : 0,
    products: el ? el.querySelectorAll('.s-cart-drawer-empty__product').length : 0,
    columns: list ? getComputedStyle(list).gridTemplateColumns.split(' ').length : 0,
    height: el ? Math.round(el.getBoundingClientRect().height) : 0,
    message: Boolean(document.querySelector('cart-drawer .cart-drawer__empty-message')?.offsetHeight),
    button: Boolean(document.querySelector('cart-drawer .cart-drawer__empty a')?.offsetHeight),
    shells: document.querySelectorAll('[data-quick-view-root]').length,
    shellAtBody: document.querySelector('[data-quick-view-root]')?.parentElement === document.body,
    scripts: el ? el.querySelectorAll('script').length : 0,
  };
});
const until = async (t, test, ms = 8000) => {
  const end = Date.now() + ms;
  let now = await state(t);
  while (!test(now) && Date.now() < end) { await sleep(50); now = await state(t); }
  return now;
};
const ready = (t) => until(t, (s) => s.state === 'ready');
const delayed = (ms) => async (r) => { await sleep(ms); await r.fallback().catch(() => {}); };

/* ---------- Task.04 helpers ---------- */
// every "added" sentence written into a live region the screen reader can reach at that moment
const listen = (t) => t.page.evaluate(() => {
  window.qaSaid = [];
  new MutationObserver((records) => {
    const seen = new Set();
    for (const record of records) {
      const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      const region = node?.closest('[aria-live], [role="status"]');
      if (!region || seen.has(region) || !/added/i.test(region.textContent)) continue;
      seen.add(region);
      const modal = document.querySelector('#QuickView[open]');
      const dialog = region.closest('dialog');
      if (region.getClientRects().length && (!dialog || dialog.open) && (!modal || modal.contains(region))) window.qaSaid.push(region.id || region.className || 'quick-view');
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
});
const where = (t) => t.page.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return 'body';
  if (a.matches('[data-cart-drawer-trigger]')) return 'trigger';
  if (a.matches('a[data-quick-view]')) return 'link:' + a.textContent;
  return a.id || a.textContent.trim() || a.localName;
});
const isOpen = (t, id) => t.page.evaluate((x) => document.getElementById(x)?.open === true, id);
const SIZE_M = 'cart-drawer-empty button[value="102"]';
const PLUS = '#plus button';
const press = async (t, selector, mode) => {
  if (mode === 'mouse') return t.page.click(selector);
  await t.page.focus(selector);
  return t.page.keyboard.press('Enter');
};
const filled = (t) => t.page.waitForSelector('cart-drawer .cart-drawer__items', { state: 'attached' });
async function drawerOpen(browser, opts) {
  const t = await open(browser, opts);
  await t.go(); await clickIcon(t); await ready(t); await listen(t);
  t.navigations = 0;
  t.page.on('framenavigated', (frame) => { if (frame === t.page.mainFrame()) t.navigations += 1; });
  return t;
}
const openQuickView = async (t, mode) => {
  await press(t, 'cart-drawer-empty a[href="/products/p1"]', mode);
  await t.page.waitForSelector('#QuickView[open] [data-product-form]');
};

/* ---------- cases: each returns { checks, data } ---------- */
const CASES = {
  async n1(browser) {
    const checks = {}; const data = {};
    const routes = BASE ? ['/', '/collections/all', process.env.PDP_PATH || '/products/fitted-lace-midi-dress'] : ['/'];
    for (const route of routes) {
      const t = await open(browser, { route }); await t.go(); await clickIcon(t);
      const s = await ready(t);
      data[route] = s;
      Object.assign(checks, { [`${route} 2+4`]: s.collections === 2 && s.products === 4, [`${route} style`]: s.columns === 2,
        [`${route} one request`]: t.sections === 1, [`${route} shell at body`]: s.shells === 1 && (BASE || s.shellAtBody), [`${route} no console error`]: !t.errors.length });
      if (!BASE) Object.assign(checks, { 'card script run once, tag removed': (await t.page.evaluate(() => window.qaCard)) === 1 && s.scripts === 0 });
      if (t.errors.length) data.errors = t.errors;
      await t.context.close();
    }
    const t = await open(browser, { count: 1 }); await t.go(); await clickIcon(t); await sleep(600);
    checks['filled cart: 0 request'] = t.sections === 0;
    await removeLast(t);
    const s = await ready(t);
    Object.assign(checks, { 'last line removed: shown': s.collections === 2 && s.products === 4 && s.height > 0, 'last line removed: one request': t.sections === 1 });
    data.removed = s; await t.context.close();
    if (!BASE) {
      const own = await open(browser, { options: { shell: true } }); await own.go(); await clickIcon(own);
      const o = await ready(own);
      checks['page with its own shell: still one'] = o.shells === 1; await own.context.close();
    }
    return { checks, data };
  },
  // row 1: two quick presses, close and reopen, in the three module states
  async 'n2-double'(browser) {
    const t = await open(browser); t.onModule = delayed(1500); await t.go();
    await clickIcon(t); await clickIcon(t); await close(t); await clickIcon(t);
    const first = await ready(t); const unattached = t.sections;
    await t.context.close();
    const u = await open(browser); u.onSection = delayed(1500); await u.go(); await clickIcon(u);
    await until(u, (s) => s.state === 'loading');
    await clickIcon(u); await close(u); await clickIcon(u); await ready(u);
    const loading = u.sections;
    await close(u); await clickIcon(u); await sleep(400);
    const loaded = u.sections; await u.context.close();
    return { checks: { 'unattached: 1': unattached === 1 && first.state === 'ready', 'loading: 1': loading === 1, 'loaded: 0 more': loaded === 1 }, data: { unattached, loading, loaded } };
  },
  // row 2: the drawer is closed
  async 'n2-close'(browser) {
    const t = await open(browser); t.onModule = delayed(1500); await t.go(); await clickIcon(t); await close(t); await sleep(2500);
    const closed = t.sections; await clickIcon(t); await ready(t); const reopened = t.sections; await t.context.close();
    const u = await open(browser); u.onSection = delayed(1500); await u.go(); await clickIcon(u);
    await until(u, (s) => s.state === 'loading'); await close(u);
    const s = await ready(u); const sent = u.sections;
    await clickIcon(u); await sleep(300);
    const kept = await state(u); await u.context.close();
    return { checks: { 'unattached closed: 0': closed === 0, 'next open loads': reopened === 1, 'loading closed: inserted': s.products === 4 && sent === 1, 'loaded: kept': kept.products === 4 && u.sections === 1 }, data: { closed, reopened, sent } };
  },
  // row 3: goods added, cart:refresh
  async 'n2-refresh'(browser) {
    const t = await open(browser); await t.go(); await refresh(t); await sleep(1500);
    const unattached = t.sections; await t.context.close();
    const u = await open(browser); u.onSection = delayed(2000); await u.go(); await clickIcon(u);
    await until(u, (s) => s.state === 'loading');
    await setCartLive(u, 1); await refresh(u);
    await u.page.waitForSelector('cart-drawer .cart-drawer__items');
    await u.page.focus('cart-drawer .cart-line-item__remove');
    const s = await ready(u);
    const focus = await u.page.evaluate(() => document.activeElement.className);
    await setCartLive(u, 0); await refresh(u);
    const back = await until(u, (x) => x.height > 0);
    await u.context.close();
    return { checks: { 'not loaded on refresh while closed': unattached === 0, 'arrives on a filled cart: hidden': s.state === 'ready' && s.products === 4 && s.height === 0, 'focus unchanged': focus === 'cart-line-item__remove', 'empty again: shown, no second request': back.height > 0 && u.sections === 1 }, data: { unattached, focus, height: back.height, sections: u.sections } };
  },
  // row 4: the last line is removed
  async 'n2-remove'(browser) {
    const t = await open(browser, { count: 1 }); t.onModule = delayed(2000); await t.go(); await clickIcon(t); await sleep(500);
    await removeLast(t);
    const s = await ready(t); const unattached = t.sections; await t.context.close();
    const u = await open(browser); u.onSection = delayed(2500); await u.go(); await clickIcon(u);
    await until(u, (x) => x.state === 'loading');
    await setCartLive(u, 1); await refresh(u); await u.page.waitForSelector('cart-drawer .cart-drawer__items');
    await removeLast(u);
    const done = await ready(u); const loading = u.sections;
    await setCartLive(u, 1); await refresh(u); await u.page.waitForSelector('cart-drawer .cart-drawer__items');
    await removeLast(u);
    const loaded = await until(u, (x) => x.height > 0, 3000); await u.context.close();
    return { checks: { 'unattached: checks itself': s.products === 4 && unattached === 1, 'loading: no extra request': loading === 1 && done.height > 0, 'loaded: shown at once': loaded.height > 0 && u.sections === 1 }, data: { unattached, loading, loaded: u.sections } };
  },
  // row 5: offline and 500, retried by the next open and the next redraw
  async 'n2-fail'(browser) {
    const checks = {}; const data = {};
    const faults = { offline: (r) => r.abort(), 500: (r) => r.fulfill({ status: 500, body: 'x' }), 'other page (200)': (r) => r.fulfill({ contentType: 'text/html', body: '<p>password</p>' }) };
    for (const [name, fault] of Object.entries(faults)) {
      const t = await open(browser); t.onSection = fault; await t.go(); await clickIcon(t); await sleep(800);
      const s = await state(t);
      checks[`${name}: message and button, no state`] = s.message && s.button && s.state === '' && s.height === 0 && t.sections === 1;
      await close(t); await clickIcon(t); await sleep(800);
      checks[`${name}: next open retries`] = t.sections === 2;
      t.onSection = null; await refresh(t);
      const after = await ready(t);
      checks[`${name}: next redraw retries`] = after.products === 4 && t.sections === 3;
      checks[`${name}: no uncaught`] = !t.errors.length;
      data[name] = { sections: t.sections, errors: t.errors };
      await t.context.close();
    }
    return { checks, data };
  },
  // row 6: never answered, or answered late
  async 'n2-hang'(browser) {
    const t = await open(browser); let release;
    t.onSection = async (r) => { await new Promise((resolve) => { release = resolve; }); await r.fallback().catch(() => {}); };
    await t.go(); await clickIcon(t); await until(t, (s) => s.state === 'loading');
    const started = Date.now();
    const s = await until(t, (x) => x.state === '', 18000); const ms = Date.now() - started;
    release(); await sleep(800);
    const late = await state(t);
    t.onSection = null; await close(t); await clickIcon(t);
    const again = await ready(t); await t.context.close();
    return { checks: { 'dropped after 15 s': s.state === '' && ms > 14000 && ms < 17000, 'late answer not inserted': late.products === 0 && late.message, 'next open retries': again.products === 4 && t.sections === 2 }, data: { ms, sections: t.sections } };
  },
  // row 7: moved and redrawn (editor), J9 and CE2 to CE4
  async 'n2-move'(browser) {
    const t = await open(browser); t.onSection = delayed(1500); await t.go(); await clickIcon(t); await until(t, (s) => s.state === 'loading');
    for (let i = 0; i < 3; i += 1) await t.page.evaluate(() => { const el = document.querySelector('cart-drawer-empty'); el.parentElement.append(el); });
    const s = await ready(t); const moved = t.sections;
    await t.page.evaluate(() => { const el = document.querySelector('cart-drawer-empty'); el.parentElement.append(el); });
    await sleep(500); const after = t.sections;
    t.onSection = null;
    for (let i = 0; i < 3; i += 1) {
      await t.page.evaluate(() => {
        const old = document.querySelector('cart-drawer-empty'); const next = old.cloneNode(false);
        delete next.dataset.state; old.replaceWith(next);
      });
      await ready(t);
    }
    const redrawn = t.sections - after; const end = await state(t);
    await t.page.evaluate(() => { window.qaGone = document.querySelector('cart-drawer-empty'); window.qaGone.remove(); delete window.qaGone.dataset.state; });
    await close(t); await clickIcon(t); await refresh(t); await sleep(1000);
    const gone = t.sections - after - redrawn; await t.context.close();
    return { checks: { 'moved while loading: runs again, one copy': s.products === 4 && moved >= 2 && !t.errors.length, 'moved when ready: 0 request': after === moved, '3 redraws: 1 request each': redrawn === 3 && end.products === 4 && end.shells === 1, 'removed: listeners and observer gone': gone === 0 }, data: { moved, redrawn, gone } };
  },
  async n3(browser) {
    const t = await open(browser); t.onModule = (r) => r.abort(); await t.go(); await clickIcon(t); await sleep(1200);
    const blocked = await state(t); const errors = t.errors.slice(); const sent = t.sections; await t.context.close();
    const u = await open(browser, { js: false }); await u.go();
    const off = await u.page.evaluate(() => document.querySelector('cart-drawer-empty').getBoundingClientRect().height); await u.context.close();
    return { checks: { 'blocked: message and button': blocked.message && blocked.button, 'blocked: height 0, 0 request': blocked.height === 0 && sent === 0, 'blocked: no uncaught': !errors.length, 'JS off: height 0': off === 0 }, data: { errors } };
  },
  async p1(browser) {
    const t = await open(browser); await t.go();
    await t.page.hover('[data-cart-drawer-trigger]'); await t.page.focus('[data-cart-drawer-trigger]'); await sleep(1000);
    const before = { sections: t.sections, modules: t.modules };
    for (let i = 0; i < 3; i += 1) { await clickIcon(t); await sleep(500); await close(t); await sleep(200); }
    const after = { sections: t.sections, modules: t.modules }; await t.context.close();
    const checks = { 'load, hover, focus: 0': before.sections === 0 && before.modules === 0, 'open/close x3: 1': after.sections === 1 && after.modules === 1 };
    const data = { before, after };
    if (!BASE) {
      const u = await open(browser, { options: { element: false } }); await u.go(); await clickIcon(u); await sleep(1000);
      checks['no element: 0 module, 0 section'] = u.modules === 0 && u.sections === 0 && !u.errors.length;
      data.none = { modules: u.modules, sections: u.sections, errors: u.errors }; await u.context.close();
    }
    return { checks, data };
  },
};
const setCartLive = async (t, count) => {
  if (!BASE) { t.cart = count; return; }
  await t.page.evaluate(async ([variant, quantity]) => {
    const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    await post('/cart/clear.js', {});
    if (quantity) await post('/cart/add.js', { id: variant, quantity });
  }, [Number((process.env.CART_VARIANT_IDS || '').split(',')[0]), count]);
};
Object.assign(CASES, {
  async 't04-add'(browser) {
    const checks = {}; const data = {};
    for (const [name, selector, value, width] of [['size 1440', SIZE_M, '102', 1440], ['plus 375', PLUS, '201', 375]]) {
      for (const mode of ['mouse', 'key']) {
        const t = await drawerOpen(browser, { width }); const key = `${name} ${mode}`;
        if (mode === 'mouse') await t.page.dblclick(selector);
        else { await press(t, selector, 'key'); await t.page.keyboard.press('Enter'); }
        await sleep(1500);
        const s = await state(t); const focus = await where(t); const said = await t.page.evaluate(() => window.qaSaid);
        data[key] = { adds: t.adds, focus, said, height: s.height, navigations: t.navigations };
        checks[`${key}: one add.js, right variant`] = t.adds.length === 1 && t.adds[0] === value;
        checks[`${key}: 0 navigation, redrawn, suggestions hidden`] = t.navigations === 0 && s.height === 0 && (await isOpen(t, 'CartDrawer-Dialog'));
        checks[`${key}: focus on the lines`] = focus === 'CartDrawer-Items';
        checks[`${key}: one "added"`] = said.length === 1 && said[0] === 'CartDrawer-Live';
        if (t.adds.length) {
          await removeLast(t);
          const back = await until(t, (x) => x.height > 0, 3000);
          checks[`${key}: removed, shown again, no second section`] = back.height > 0 && t.sections === 1;
        }
        checks[`${key}: no error`] = !t.errors.length;
        await t.context.close();
      }
    }
    return { checks, data };
  },
  async 't04-422'(browser) {
    const checks = {}; const data = {};
    for (const [selector, value] of [[SIZE_M, 'M'], [PLUS, '+']]) {
      const t = await drawerOpen(browser); t.addStatus = 422;
      await press(t, selector, 'key'); await sleep(900);
      const s = await state(t); const focus = await where(t);
      const card = await t.page.evaluate((x) => { const a = document.querySelector(x).closest('.product-card__action'); return [a.hasAttribute('data-error'), a.querySelector('[role=status]').textContent, document.querySelector(x).hasAttribute('data-loading')]; }, selector);
      data[value] = { focus, card, height: s.height };
      checks[`${value}: card says the error`] = card[0] && card[1] === 'Sold out' && !card[2];
      checks[`${value}: suggestions stay, focus kept`] = s.height > 0 && focus === value && t.sections === 1;
      await t.context.close();
    }
    return { checks, data };
  },
  // A4: the customer moved on while the add was running
  async 't04-moved'(browser) {
    const t = await drawerOpen(browser); t.addDelay = 1500;
    await press(t, PLUS, 'key'); await t.page.focus('#close'); await filled(t); await sleep(500);
    const focus = await where(t); await t.context.close();
    return { checks: { 'focus stays where the customer went': focus === 'close' }, data: { focus } };
  },
  // the loader's submit guard: only the suggestions are newly let through
  async 't04-guard'(browser) {
    const t = await open(browser, { options: { outside: true } }); await t.go();
    await t.page.click('#outside button'); await t.page.waitForSelector('#CartDrawer-Dialog[open]'); await sleep(900);
    const outside = { adds: t.adds.join(), open: await isOpen(t, 'CartDrawer-Dialog') };
    await t.page.evaluate(() => {
      window.qaSubmits = [];
      document.addEventListener('submit', (e) => { window.qaSubmits.push([e.target.id, e.defaultPrevented]); e.preventDefault(); });
    });
    await t.page.click('#app button');
    await t.page.press('#CartDrawer-Items [data-quantity-field]', 'Enter'); await sleep(400);
    const submits = await t.page.evaluate(() => window.qaSubmits);
    const held = await t.page.evaluate(() => !document.getElementById('CartDrawer-Form').dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true })));
    await t.context.close();
    return { checks: { 'quick add outside the drawer: adds, opens': outside.adds === '900' && outside.open, 'app form not prevented; Enter sends no form': JSON.stringify(submits) === '[["app",false]]', 'drawer form still held': held }, data: { outside, submits } };
  },
  async 't04-quickview'(browser) {
    const checks = {}; const data = {};
    for (const mode of ['mouse', 'key']) {
      const t = await drawerOpen(browser);
      const rounds = [];
      for (let i = 0; i < 2; i += 1) {
        await openQuickView(t, mode); await sleep(300);
        const onTop = await t.page.evaluate(() => Boolean(document.elementFromPoint(innerWidth / 2, document.querySelector('#QuickView').getBoundingClientRect().top + 10)?.closest('#QuickView')));
        const shells = (await state(t)).shells;
        await t.page.keyboard.press('Escape'); await sleep(400);
        const first = [await isOpen(t, 'QuickView'), await isOpen(t, 'CartDrawer-Dialog'), await where(t)];
        rounds.push({ onTop, shells, first });
      }
      await t.page.keyboard.press('Escape'); await sleep(400);
      const last = [await isOpen(t, 'CartDrawer-Dialog'), await where(t)];
      data[mode] = { rounds, last };
      checks[`${mode}: above the drawer, one shell`] = rounds.every((r) => r.onTop && r.shells === 1);
      checks[`${mode}: first Esc closes quick view only, focus on the link`] = rounds.every((r) => !r.first[0] && r.first[1] && r.first[2] === 'link:P1');
      checks[`${mode}: next Esc closes the drawer, focus on the cart link`] = !last[0] && last[1] === 'trigger';
      checks[`${mode}: no error`] = !t.errors.length;
      await t.context.close();
    }
    return { checks, data };
  },
  async 't04-a1'(browser) {
    const checks = {}; const data = {};
    for (const after of ['drawer', 'none']) {
      for (const from of ['card', 'quickview']) {
        for (const mode of ['mouse', 'key']) {
          const t = await drawerOpen(browser, { options: { after } }); const key = `${after} ${from} ${mode}`;
          if (from === 'card') await press(t, PLUS, mode);
          else { await openQuickView(t, mode); await press(t, '#QuickView button[name="add"]', mode); }
          await filled(t); await sleep(1200);
          const d = data[key] = {};
          if (from === 'quickview' && after === 'none') {
            d.open = await isOpen(t, 'QuickView'); d.before = await where(t);
            checks[`${key}: quick view stays, focus not on body`] = d.open && d.before !== 'body';
            await t.page.keyboard.press('Escape'); await sleep(500);
          }
          d.focus = await where(t); d.said = await t.page.evaluate(() => window.qaSaid);
          checks[`${key}: one add`] = t.adds.length === 1;
          checks[`${key}: one "added" on a shown region`] = d.said.length === 1;
          checks[`${key}: focus on the lines`] = d.focus === 'CartDrawer-Items' && !(await isOpen(t, 'QuickView'));
          checks[`${key}: no error, 0 navigation`] = !t.errors.length && t.navigations === 0;
          if (t.errors.length) d.errors = t.errors;
          await t.context.close();
        }
      }
    }
    return { checks, data };
  },
});
// every result sentence written into a live region the screen reader can reach at that moment, as "region:text"
const heard = (t) => t.page.evaluate(() => {
  window.qaHeard = [];
  new MutationObserver((records) => {
    for (const region of new Set(records.map((r) => (r.target.nodeType === 1 ? r.target : r.target.parentElement)?.closest('[aria-live], [role="status"]')))) {
      const text = region?.textContent || '';
      const dialog = region?.closest('dialog');
      if (!/added|sold out|add failed/i.test(text) || !region.getClientRects().length || (dialog && !dialog.open)) continue;
      window.qaHeard.push((region.id || (dialog ? 'card' : 'outside')) + ':' + text);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
});
const regions = (t) => t.page.evaluate(() => document.querySelectorAll('cart-drawer > [role="status"]').length);
const RESULTS = { ok: [200, false, 'Added to your cart'], 422: [422, false, 'Sold out'], '422 no text': [422, true, 'Add failed'], offline: [0, false, 'Add failed'] };
Object.assign(CASES, {
  async 't04-gs1'(browser) {
    const checks = {}; const data = {};
    const runs = ['closed', 'open', 'reopened'].flatMap((when) => Object.keys(RESULTS).map((result) => ['none', when, result]));
    runs.push(['drawer', 'closed', 'ok'], ['drawer', 'closed', '422'], ['drawer', 'open', '422']);
    for (const [after, when, result] of runs) {
      const t = await drawerOpen(browser, { options: { after } }); const key = `${after} ${when} ${result}`;
      const [status, noDescription, sentence] = RESULTS[result];
      Object.assign(t, { addStatus: status, noDescription, addDelay: 900 });
      await heard(t);
      const before = await regions(t);
      await press(t, PLUS, 'key');
      if (when !== 'open') await close(t);
      if (when === 'reopened') { await sleep(150); await clickIcon(t); }
      await sleep(1900);
      const said = data[key] = await t.page.evaluate(() => window.qaHeard);
      // "drawer": success reopens the drawer and it says it; a failure is said like with the other actions
      let region = when === 'closed' ? 'outside' : result === 'ok' ? 'CartDrawer-Live' : 'card';
      if (after === 'drawer' && result === 'ok') region = 'CartDrawer-Live';
      const words = region === 'CartDrawer-Live' ? 'Item added to your cart' : sentence; // the drawer has its own words
      checks[`${key}: ${region}`] = said.length === 1 && said[0] === `${region}:${words}`;
      if (after === 'none') checks[`${key}: region there before the press`] = before === 1;
      checks[`${key}: no error`] = !t.errors.length;
      await t.context.close();
    }
    // the same failure twice is said twice
    const t = await drawerOpen(browser, { options: { after: 'none' } }); t.addStatus = 422; t.addDelay = 900;
    await heard(t);
    for (let i = 0; i < 2; i += 1) { await press(t, PLUS, 'key'); await close(t); await sleep(1500); await clickIcon(t); await sleep(200); }
    data.twice = await t.page.evaluate(() => window.qaHeard);
    checks['same failure twice: two sentences'] = data.twice.filter((x) => x === 'outside:Sold out').length === 2;
    await t.context.close();
    return { checks, data };
  },
  // a press that failed, or whose drawer was closed, must not pull the focus at a later redraw
  async 't04-gs2'(browser) {
    const checks = {}; const data = {};
    for (const name of ['failed', 'closed']) {
      const t = await drawerOpen(browser);
      Object.assign(t, name === 'failed' ? { addStatus: 422 } : { addDelay: 6000 });
      await press(t, PLUS, 'key'); await sleep(900);
      if (name === 'closed') { await close(t); await sleep(200); await clickIcon(t); await sleep(300); }
      await t.page.evaluate(() => document.activeElement.blur());
      t.cart = 1; await refresh(t); await filled(t); await sleep(600);
      data[name] = await where(t);
      checks[`${name}: focus not pulled to the lines`] = data[name] !== 'CartDrawer-Items';
      await t.context.close();
    }
    return { checks, data };
  },
  async 't04-gs4'(browser) {
    const t = await drawerOpen(browser, { options: { after: 'none' } });
    const counts = [await regions(t)];
    await t.page.evaluate(() => { const el = document.querySelector('cart-drawer-empty'); for (let i = 0; i < 3; i += 1) el.parentElement.append(el); });
    counts.push(await regions(t));
    await t.page.evaluate(() => { const old = document.querySelector('cart-drawer-empty'); const next = old.cloneNode(false); delete next.dataset.state; old.replaceWith(next); });
    await ready(t); counts.push(await regions(t));
    t.addStatus = 422; t.addDelay = 900; await heard(t);
    await press(t, PLUS, 'key'); await close(t); await sleep(1800);
    const said = await t.page.evaluate(() => window.qaHeard);
    await t.page.evaluate(() => document.querySelector('cart-drawer-empty').remove());
    counts.push(await regions(t));
    await t.context.close();
    return { checks: { 'one region after move and redraw, none after removal': counts.join() === '1,1,1,0', 'redrawn element: one sentence': said.length === 1, 'no error': !t.errors.length }, data: { counts, said } };
  },
});
Object.assign(CASES, {
  // "drawer", closed while the POST runs: a failure is said once outside the dialog, a success only by the reopened drawer
  async 't04-gs5'(browser) {
    const checks = {}; const data = {};
    for (const [result, [status, noDescription, sentence]] of Object.entries(RESULTS)) {
      const t = await drawerOpen(browser, { options: { after: 'drawer' } });
      Object.assign(t, { addStatus: status, noDescription, addDelay: 900 });
      await heard(t);
      await press(t, PLUS, 'key'); await close(t); await sleep(1900);
      const said = data[result] = await t.page.evaluate(() => window.qaHeard);
      const expected = result === 'ok' ? 'CartDrawer-Live:Item added to your cart' : `outside:${sentence}`;
      checks[`${result}: ${expected}`] = said.length === 1 && said[0] === expected;
      checks[`${result}: no error`] = !t.errors.length;
      await t.context.close();
    }
    return { checks, data };
  },
  // the drawer stays open, another add fills the cart (CSS hides the suggestions), then this one fails
  async 't04-gs6'(browser) {
    const checks = {}; const data = {};
    for (const after of ['drawer', 'none']) {
      for (const result of ['422', '422 no text', 'offline']) {
        const t = await drawerOpen(browser, { options: { after } }); const key = `${after} ${result}`;
        const [status, noDescription, sentence] = RESULTS[result];
        Object.assign(t, { addStatus: status, noDescription, addDelay: 2000 });
        await heard(t);
        await press(t, PLUS, 'key'); await sleep(200);
        t.cart = 1; await refresh(t); await filled(t); await sleep(300);
        const isHidden = (await state(t)).height === 0;
        await sleep(2300);
        const said = data[key] = await t.page.evaluate(() => window.qaHeard);
        checks[`${key}: suggestions hidden, drawer open`] = isHidden && (await isOpen(t, 'CartDrawer-Dialog'));
        checks[`${key}: one sentence in the dialog`] = said.length === 1 && said[0] === `CartDrawer-Live:${sentence}`;
        checks[`${key}: no error`] = !t.errors.length;
        await t.context.close();
      }
    }
    return { checks, data };
  },
  // the region has its role where ARIA reflection does not exist
  async 't04-gs7'(browser) {
    const t = await open(browser);
    await t.page.addInitScript(() => { delete Element.prototype.role; });
    await t.go(); await clickIcon(t); await ready(t);
    const count = await regions(t);
    await t.context.close();
    return { checks: { 'role="status" attribute without reflection': count === 1 }, data: { count } };
  },
});
// every batch of changes of the outside region, as [text, time]
const trace = (t) => t.page.evaluate(() => {
  window.qaLive = document.querySelector('cart-drawer > [role="status"]');
  window.qaTrace = [];
  new MutationObserver(() => window.qaTrace.push([window.qaLive.textContent, Math.round(performance.now())])).observe(window.qaLive, { childList: true, characterData: true, subtree: true });
});
// opens the drawer or removes the element 10 ms after the card marks its error: inside the wait of the region
const afterError = (t, then) => t.page.evaluate((then) => {
  const action = document.querySelector('#plus').closest('.product-card__action');
  new MutationObserver((records, observer) => {
    if (!action.hasAttribute('data-error')) return;
    observer.disconnect();
    setTimeout(() => {
      if (then === 'open') document.getElementById('CartDrawer-Dialog').showModal();
      else if (then === 'app') window.qaAppResult();
      else document.querySelector('cart-drawer-empty').remove();
    }, 10);
  }).observe(action, { attributeFilter: ['data-error'] });
}, then);
const toggleInner = (t, name) => t.page.evaluate((name) => {
  document.querySelector('#CartDrawer-Dialog .overlay-dialog__body').appendChild(document.createElement(name)).setAttribute('open', '');
}, name);
Object.assign(CASES, {
  // two adds fail with the same words after the drawer closed: the region is emptied between them
  async 't04-gs8'(browser) {
    const checks = {}; const data = {};
    const t = await drawerOpen(browser); t.addStatus = 422; t.addDelay = 900;
    await trace(t);
    await press(t, PLUS, 'key'); await sleep(100);
    t.addDelay = 1600;
    await press(t, SIZE_M, 'key'); await close(t); await sleep(2600);
    data.trace = await t.page.evaluate(() => window.qaTrace);
    const texts = data.trace.map(([text]) => text);
    checks['two errors: two sentences'] = texts.filter((x) => x === 'Sold out').length === 2;
    checks['emptied between them, written later'] = texts.join('|') === 'Sold out||Sold out' && data.trace[2][1] - data.trace[1][1] >= 40;
    checks['no error'] = !t.errors.length;
    await t.context.close();
    for (const then of ['open', 'remove']) {
      const u = await drawerOpen(browser); u.addStatus = 422; u.addDelay = 900;
      await trace(u); await afterError(u, then);
      await press(u, PLUS, 'key'); await close(u); await sleep(1600);
      data[then] = await u.page.evaluate(() => window.qaTrace.map(([text]) => text).filter(Boolean));
      checks[then + ' during the wait: nothing written'] = data[then].length === 0 && !u.errors.length;
      await u.context.close();
    }
    return { checks, data };
  },
  // the customer moved to another control: a later redraw with the focus nowhere must not use the old press
  async 't04-gs9'(browser) {
    const t = await drawerOpen(browser); t.addDelay = 8000;
    await press(t, PLUS, 'key'); await t.page.focus('#close');
    t.cart = 1; await refresh(t); await filled(t); await sleep(600);
    const moved = await where(t);
    await t.page.evaluate(() => document.activeElement.blur());
    await refresh(t); await sleep(1000);
    const later = await where(t); await t.context.close();
    return { checks: { 'focus stays on the other control': moved === 'close', 'later redraw: focus not pulled to the lines': later !== 'CartDrawer-Items' }, data: { moved, later } };
  },
  // "open" of a details or dialog inside the drawer is not the drawer's
  async 't04-gs10'(browser) {
    const checks = {}; const data = {};
    for (const name of ['details', 'dialog']) {
      const t = await drawerOpen(browser); t.addDelay = 8000;
      await press(t, PLUS, 'key'); await toggleInner(t, name);
      await t.page.evaluate(() => document.activeElement.blur());
      t.cart = 1; await refresh(t); await filled(t); await sleep(600);
      const focus = await where(t); await t.context.close();
      const u = await drawerOpen(browser); u.addStatus = 422; u.addDelay = 900;
      await press(u, PLUS, 'key'); await close(u); await sleep(1600);
      await toggleInner(u, name); await sleep(300);
      const text = await u.page.evaluate(() => document.querySelector('cart-drawer > [role="status"]').textContent);
      data[name] = { focus, text };
      checks[name + ': the press is remembered'] = focus === 'CartDrawer-Items';
      checks[name + ': the sentence stays'] = text === 'Sold out';
      await u.context.close();
    }
    return { checks, data };
  },
});
// an app block in the dialog, outside the suggestions, which marks its own results with the attributes of the cards
const addApp = (t) => t.page.evaluate(() => {
  const box = document.querySelector('#CartDrawer-Dialog .overlay-dialog__body').appendChild(document.createElement('div'));
  box.innerHTML = '<p role="status">Sold out app</p>';
  window.qaAppResult = (name = 'data-error') => box.setAttribute(name, '');
});
const appResult = async (t, name) => { await t.page.evaluate((x) => window.qaAppResult(x), name); await sleep(300); };
const live = (t) => t.page.evaluate(() => document.querySelector('cart-drawer > [role="status"]').textContent);
const PLUS3 = '#plus3 button';
Object.assign(CASES, {
  // data-error, data-success of an element outside <cart-drawer-empty> are not results of its cards
  async 't04-gs12'(browser) {
    const checks = {}; const data = {};
    for (const name of ['data-error', 'data-success']) {
      // the press is remembered
      const t = await drawerOpen(browser, { options: { after: 'none' } }); t.addDelay = 8000; await addApp(t);
      await press(t, PLUS, 'key'); await appResult(t, name);
      await t.page.evaluate(() => document.activeElement.blur());
      t.cart = 1; await refresh(t); await filled(t); await sleep(600);
      const focus = await where(t); await t.context.close();
      // drawer closed: nothing is said
      const u = await drawerOpen(browser, { options: { after: 'none' } }); await addApp(u);
      await close(u); await sleep(100); await appResult(u, name);
      const closed = await live(u); await u.context.close();
      // drawer open, suggestions hidden: the drawer is not asked to say it
      const v = await drawerOpen(browser, { options: { after: 'none' } }); await addApp(v);
      v.cart = 1; await refresh(v); await filled(v); await sleep(300);
      await appResult(v, name); await sleep(600);
      const said = await v.page.evaluate(() => document.getElementById('CartDrawer-Live').textContent); await v.context.close();
      data[name] = { focus, closed, said };
      checks[`${name}: the press is remembered`] = focus === 'CartDrawer-Items';
      checks[`${name}: drawer closed, nothing said`] = closed === '';
      checks[`${name}: drawer open, not said by the drawer`] = !said.includes('app');
    }
    // the sentence of a card that waits to be written, or is written, stays
    const t = await drawerOpen(browser); t.addStatus = 422; t.addDelay = 900; await addApp(t);
    await afterError(t, 'app');
    await press(t, PLUS, 'key'); await close(t); await sleep(1600);
    data.waiting = await live(t); await appResult(t, 'data-success'); data.written = await live(t);
    checks['waiting sentence written'] = data.waiting === 'Sold out';
    checks['written sentence stays'] = data.written === 'Sold out';
    checks['no error'] = !t.errors.length;
    await t.context.close();
    return { checks, data };
  },
  // two "+" pressed with the mouse: the failure of the first, while the second is pending, keeps the second press
  async 't04-gs13'(browser) {
    const checks = {}; const data = {};
    const t = await drawerOpen(browser, { options: { after: 'none' } }); t.addStatus = 422; t.addDelay = 900;
    await press(t, PLUS, 'mouse'); await sleep(100);
    t.addDelay = 2500;
    await press(t, PLUS3, 'mouse');
    await t.page.waitForSelector('#plus button:not([data-loading])');
    const isPending = await t.page.evaluate((x) => document.querySelector(x).hasAttribute('data-loading'), PLUS3);
    t.addStatus = 200;
    await filled(t); await sleep(1200);
    data.two = { adds: t.adds, focus: await where(t) };
    checks['first failed while the second was pending'] = isPending && t.adds.join() === '201,203';
    checks['second added: focus on the lines'] = data.two.focus === 'CartDrawer-Items';
    checks['no error'] = !t.errors.length;
    await t.context.close();
    const u = await drawerOpen(browser, { options: { after: 'none' } }); u.addStatus = 422;
    await press(u, PLUS, 'mouse'); await sleep(900);
    await u.page.evaluate(() => document.activeElement.blur());
    u.cart = 1; await refresh(u); await filled(u); await sleep(600);
    data.one = await where(u); await u.context.close();
    checks['one failure, later redraw: focus not pulled'] = data.one !== 'CartDrawer-Items';
    return { checks, data };
  },
});
const AC = { 't04-gs12': 'GS-12', 't04-gs13': 'GS-13', 't04-gs8': 'GS-8', 't04-gs9': 'GS-9', 't04-gs10': 'GS-10', 't04-gs5': 'GS-5', 't04-gs6': 'GS-6', 't04-gs7': 'GS-7', 't04-gs1': 'GS-1', 't04-gs2': 'GS-2', 't04-gs4': 'GS-4', n1: 'AC-T03-N1', n3: 'AC-T03-N3', p1: 'AC-T03-P1', 't04-add': 'AC-T04-N1', 't04-422': 'AC-T04-N1', 't04-moved': 'AC-T04-N1', 't04-guard': 'AC-T04-N1', 't04-quickview': 'AC-T04-N2', 't04-a1': 'AC-T04-A1' };

(async () => {
  const only = arg('case', '');
  const names = only ? only.split(',') : Object.keys(CASES).filter((name) => !BASE || !name.startsWith('t04-'));
  let failed = 0; let errored = 0;
  for (const engine of arg('browser', 'chromium,webkit,firefox').split(',')) {
    const browser = await playwright[engine].launch();
    for (const name of names) {
      const ac = AC[name] || 'AC-T03-N2';
      try {
        const { checks, data } = await CASES[name](browser);
        const bad = Object.keys(checks).filter((key) => !checks[key]);
        failed += bad.length ? 1 : 0;
        console.log(bad.length ? 'FAIL' : 'PASS', ac, engine, name, `${Object.keys(checks).length - bad.length}/${Object.keys(checks).length}`, JSON.stringify(bad.length ? { bad, data } : name === 'n1' ? {} : data));
      } catch (error) {
        errored += 1;
        console.log('ERR', ac, engine, name, error.message.split('\n')[0]);
      }
    }
    await browser.close();
  }
  console.log(`FAIL=${failed} ERR=${errored}`);
  process.exit(failed ? 1 : errored ? 2 : 0);
})();
