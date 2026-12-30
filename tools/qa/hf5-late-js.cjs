/**
 * hf5-late-js.cjs — home-feedback-5 Task.P03: phần nạp JS trễ (assets/late-scripts.js). Bảng 5.2 của docs/tasks/home-feedback-5.md.
 *   Trang tĩnh: origin giả, JS thật đọc từ THEME_DIR (mặc định ../VN-003-home10), thẻ hoãn in theo hợp đồng 5.1, Cart API giả.
 *   LOADER=simple: thay late-scripts.js bằng bản chỉ hoãn đơn giản (không giữ lượt bấm) — các ô "G" phải FAIL (U2).
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=…: chỉ các ca network, inp, cls chạy trên cửa hàng.
 * node tools/qa/hf5-late-js.cjs <chromium|chrome|firefox|webkit> [ca,…]; in FAIL=n, thoát 1 khi trượt, 2 khi không đo được.
 */
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');

const BASE = process.env.QA_BASE || '';
const ORIGIN = BASE || 'http://qa.static.test';
const CDN = 'http://cdn.qa.static.test';
const THEME = process.env.THEME_DIR || path.resolve(__dirname, '../../../VN-003-home10');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const read = (file) => fs.readFileSync(path.join(THEME, file), 'utf8');
const css = (file) => (read(file).match(/\{%-? stylesheet -?%\}([\s\S]*?)\{%-? endstylesheet/) || [])[1] || '';

// HTML order of the deferred files
const LATE = ['shoppable-gallery', 'product-card', 'collection-tabs', 'scroll-row', 'section-tabs', 'product-set', 'outfit-set','video-player', 'localization-search', 'footer-accordion', 'newsletter-popup'];
const SIMPLE = `(() => { let done = false; const run = () => { if (done) return; done = true;
  const add = () => new Map([...document.querySelectorAll('script[type="text/late"]')].map((t) => [t.getAttribute('src'), t.dataset.late])).forEach((kind, src) => {
    const s = document.createElement('script'); if (kind === 'module') s.type = 'module'; s.async = false; s.src = src; document.head.append(s); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add, { once: true }); else add(); };
  ['pointerdown', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, run, true)); addEventListener('load', run); })();`;
// BREAK=twice|say: breaks the served code on purpose, to see the focus checks FAIL; exits 2 when nothing matches.
// BREAK=ready: product-card.js is there before the press (ps1, ps3, ps6), to see their preconditions FAIL
const BREAKS = {
  twice: ['product-card', 'say(text.added);', 'say(text.added); setTimeout(() => say(text.added), 300);'],
  say: ['late-scripts', 'clientX, clientY }));', 'clientX, clientY })); setTimeout(() => { (link.closest("collection-tabs")?.querySelector("[data-collection-tabs-status]") || document.querySelector("[data-product-set-notice]")).textContent = "Tab chosen"; }, 500);'],
};
if (process.env.BREAK && !['ready', ...Object.keys(BREAKS)].includes(process.env.BREAK)) {
  console.log('ERR unknown BREAK:', process.env.BREAK, '- known:', [...Object.keys(BREAKS), 'ready'].join(', '));
  process.exit(2);
}
const source = (name) => {
  const code = read(`assets/${name}.js`);
  const [file, from, to] = BREAKS[process.env.BREAK] || [];
  if (file !== name) return code;
  if (!code.includes(from)) { console.log('ERR BREAK matches nothing:', from); process.exit(2); }
  return code.replace(from, () => to);
};
const loader = () => (process.env.LOADER === 'simple' ? SIMPLE : source('late-scripts'));

/* ---------- static fixture ---------- */
const lines = '<form id="CartDrawer-Form"><ul class="cart-drawer__items" id="CartDrawer-Items" tabindex="-1"><li data-key="k1">Line</li></ul><button name="checkout">Checkout</button></form>';
const content = (count) => `<div class="cart-drawer__content" id="CartDrawer-Content" data-live-added="Item added to your cart">${count ? lines : '<div data-cart-empty><p>Empty</p></div>'}</div>`;
const STATUS = '<div class="product-card__status" role="status" data-adding="Adding" data-added="Added to your cart" data-failed="Add failed"></div>';
const drawer = `<cart-drawer id="CartDrawer" class="cart-drawer" data-section-id="s" data-after-add="drawer" data-update-src="/assets/cart-drawer-update.js">
<dialog id="CartDrawer-Dialog" class="overlay-dialog" data-overlay-dialog aria-label="Cart"><button type="button" command="close" commandfor="CartDrawer-Dialog">Close</button>
<div class="overlay-dialog__body" tabindex="0"><p id="CartDrawer-Live" aria-live="polite"></p>${content(0)}</div></dialog></cart-drawer>`;

// links that do not leave the page, a field to type in; (secondCard) another card with colors of its own
const EXTRAS = '<a id="mail" href="mailto:qa@example.test">Mail</a> <a id="tel" href="tel:+100">Call</a> <a id="dl" href="/file.txt" download>File</a> <input id="typing" aria-label="Note">';
const sizes3 = (a) => `<form class="product-card__sizes" data-product-card-form action="/cart/add" method="post"><button type="submit" name="id" value="${a}">S</button><button type="submit" name="id" value="${a + 1}">M</button></form>`;
const secondSwatchCard = `<article data-product-card id="c3"><div class="product-card__media"></div><div class="product-card__action">${sizes3(301)}${STATUS}</div><a class="product-card__title" href="/products/p3">Card 3</a>
<input type="radio" name="sw3x" id="sw31" aria-label="Color 31" data-swatch-url="/products/p3?variant=301" checked><input type="radio" name="sw3x" id="sw32" aria-label="Color 32" data-swatch-url="/products/p3?variant=311">
<template data-swatch-sizes="sw31">${sizes3(301)}</template><template data-swatch-sizes="sw32">${sizes3(311)}</template></article>`;
const swatchImage = (n) => `<template data-swatch-images="sw${n}"><img class="product-card__image--swatch" data-color="${n}" alt=""></template>`;

function page0({ assets = '/assets', realCard = false, slow = false, secondCard = false, openDialog = false, holdParse = false } = {}) {
  const src = (name) => `${assets}/${name}.js?v=1`;
  const late = (name, kind = 'module') => `<script type="text/late" data-late="${kind}" src="${src(name)}"></script>`;
  const cardScript = late('product-card', 'classic');
  const plus = `<article data-product-card id="c1"><div class="product-card__media"><a data-quick-view href="/products/p1">Quick p1</a></div>
<div class="product-card__action"><form data-product-card-form action="/cart/add" method="post"><input type="hidden" name="id" value="201"><button type="submit" id="plus">+</button></form>${STATUS}</div>
<div class="product-card__info"></div>${cardScript}</article>`;
  const grid = (a, b, isSoldOut) => `<form class="product-card__sizes" data-product-card-form action="/cart/add" method="post"><button type="submit" name="id" value="${a}">S</button><button type="submit" name="id" value="${b}"${isSoldOut ? ' disabled' : ''}>M</button></form>`;
  const radio = (n, variant) => `<input type="radio" name="sw" id="sw${n}" aria-label="Color ${n}" data-swatch-url="/products/p2?variant=${variant}"${n === 1 ? ' checked' : ''}>`;
  const sized = `<article data-product-card id="c2"><div class="product-card__media"><a class="product-card__title" href="/products/p2">Card 2</a></div>
<div class="product-card__action">${grid(101, 102)}${STATUS}</div><div class="product-card__info">${radio(1, 101)}${radio(2, 111)}${radio(3, 121)}${radio(4, 131)}
<template data-swatch-sizes="sw1">${grid(101, 102)}</template><template data-swatch-sizes="sw2">${grid(111, 112)}</template><template data-swatch-sizes="sw3">${grid(121, 122, true)}</template>${[1, 2, 3].map(swatchImage).join('')}</div>${cardScript}</article>`;
  const tab = (id, handle, on) => `<a id="${id}" data-collection-tab href="/collections/${handle}" data-view-all="All ${handle}"${on ? ' aria-current="true"' : ''}>Tab ${handle}</a>`;
  const collections = `<collection-tabs data-tabs-src="${assets}/product-tabs.js" data-limit="4" data-card-sizes="50vw" data-product-card-src="${src('product-card')}" data-scroll-row-src="${src('scroll-row')}" data-layout="grid" data-text-loading="Loading" data-text-loaded="Loaded" data-text-error="Error" data-text-empty="Empty">
<div data-collection-tabs-list>${tab('ct1', 'a', true)} ${tab('ct2', 'b')} ${tab('ct3', 'c')}</div><div data-collection-tabs-panels><div data-collection-tabs-panel><ul data-row-list><li>a1</li></ul></div></div>
<p data-collection-tabs-status role="status"></p><template data-collection-tabs-row><ul data-row-list></ul></template><template data-collection-tabs-message><p data-collection-tabs-message-text></p><a data-collection-tabs-message-link></a></template></collection-tabs>${late('collection-tabs')}`;
  const row = `<scroll-row><button type="button" data-row-prev>Prev</button><ul data-row-list><li><a href="#x">One</a></li><li>Two</li></ul><button type="button" data-row-next>Next</button></scroll-row>${late('scroll-row')}`;
  const outfit = `<outfit-set data-tabs-src="${assets}/product-tabs.js"><div data-outfit-tabs><a id="t1" data-panel="p1" href="/products/t1">Thumb 1</a> <a id="t2" data-panel="p2" href="/products/t2">Thumb 2</a></div><div data-set-item id="p1">Item 1</div><div data-set-item id="p2">Item 2</div></outfit-set>`;
  const item = (i) => `<div data-set-item><input type="hidden" name="items[${i}][id]" value="${401 + i}"><input type="hidden" name="items[${i}][quantity]" value="1"></div>`;
  const set = `<form id="set1" data-product-set action="/cart/add" method="post" data-set-name="Set" data-text-adding="Adding" data-text-added="Set added to your cart" data-text-failed="Add failed" data-text-partial="Partial">${item(0)}${item(1)}<p data-set-status role="status"></p><template data-set-cart-link><a href="/cart">View cart</a></template><button type="submit">Add all</button></form>`;
  const outfits = `<div id="shopify-section-outfits"><section-tabs data-tabs-src="${assets}/product-tabs.js"><div data-section-tabs><a id="st1" href="#outfit-1">Outfit one</a> <a id="st2" href="#outfit-2">Outfit two</a></div>
<div data-section-tab-panel id="outfit-1">${outfit}${set}</div><div data-section-tab-panel id="outfit-2">Second outfit</div></section-tabs><p data-product-set-notice data-text-named="[set]: [message]" role="status"></p>
<template data-quick-view-template><div data-quick-view-root data-quick-view-src="${assets}/quick-view.js"><dialog id="QuickView" aria-label="Quick view"><form method="dialog"><button>Close</button></form></dialog></div></template></div>
${late('section-tabs')}${cardScript}${late('product-set')}${late('outfit-set')}`;
  const gallery = `<shoppable-gallery data-look-view-src="${assets}/look-view.js"><ul><li data-look><a data-look-open href="/products/look1">Look one</a></li></ul></shoppable-gallery>${late('shoppable-gallery')}`;
  const video = `<video-player data-mode="click"><video controls preload="none" width="320" height="180" muted><source src="/media/a.wav" type="audio/wav"></video><button type="button" data-video-toggle hidden data-label-play="Play" data-label-pause="Pause">Toggle</button><p data-video-status role="status"></p></video-player>${late('video-player', 'classic')}`;
  const localization = `<dialog id="loc" aria-label="Country"><div><localization-search data-results="[total]" data-no-results="None"><div data-localization-search-field hidden><input aria-label="Search" data-localization-search-input></div>
<p data-localization-search-status role="status"></p><div data-localization-search-group><ul><li data-localization-search-item>Vietnam</li><li data-localization-search-item>France</li></ul></div></localization-search></div><button type="button" id="locclose">Close</button></dialog>${late('localization-search')}`;
  const footer = `<footer-accordion><details><summary>Help</summary><p>Answer</p></details></footer-accordion>${late('footer-accordion', 'classic')}<newsletter-popup data-delay="999"><dialog aria-label="News"></dialog></newsletter-popup>${late('newsletter-popup', 'classic')}`;
  const real = realCard ? `<script src="${src('product-card')}" defer></script>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>qa</title>
<style>${css('sections/cart-drawer.liquid')} a, button, input, summary { min-width: 24px; min-height: 24px; display: inline-block; } [hidden] { display: none !important; }</style>${real}
<script>${loader()}</script></head><body><main>${gallery}${plus}${sized}${collections}${row}${outfits}${video}${localization}${footer}${EXTRAS}${secondCard ? secondSwatchCard : ''}</main>${drawer}${openDialog ? '<dialog open id="chat">Chat app, not modal</dialog>' : ''}
${slow ? '<img src="/slow.png" alt="">' : ''}<script src="${assets}/overlay-dialog.js" defer></script><script src="${assets}/cart-drawer.js" defer></script>${holdParse ? '<script src="/parse-hold.js" defer></script>' : ''}</body></html>`;
}

const STUBS = {
  'quick-view': 'export function prefetch() {} export function open(link, detail) { (window.qaViews ||= []).push({ href: link.getAttribute("href"), detail }); document.getElementById("QuickView").showModal(); }',
  'look-view': 'export const createLookView = () => ({ open(link, detail) { (window.qaLooks ||= []).push({ href: link.getAttribute("href"), detail }); }, destroy() {} });',
};

function wav(seconds) {
  const size = 8000 * seconds;
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + size, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(8000, 24); head.writeUInt32LE(8000, 28);
  head.writeUInt16LE(1, 32); head.writeUInt16LE(8, 34); head.write('data', 36); head.writeUInt32LE(size, 40);
  return Buffer.concat([head, Buffer.alloc(size, 128)]);
}

/* ---------- harness ---------- */
const html = (body) => ({ contentType: 'text/html', body });
const json = (body) => ({ contentType: 'application/json', body: JSON.stringify(body) });

// WebKit plays a media file only when its range requests are answered
function media(route) {
  const body = wav(20);
  const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || '');
  if (!range) return route.fulfill({ contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body });
  const from = Number(range[1]);
  const to = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
  return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${body.length}` }, body: body.subarray(from, to + 1) });
}

async function asset(t, route, url) {
  const name = path.basename(url.pathname, '.js');
  const cors = url.origin === CDN ? { 'access-control-allow-origin': '*' } : {};
  t.requested.push(name);
  const { options } = t;
  if (LATE.includes(name)) {
    if (options.hang === name) await t.released;
    if (options.lag === name) await sleep(1000);
    if (options.abortOnce === name && !t.aborted) {
      t.aborted = true;
      await sleep(100);
      return route.abort();
    }
    await sleep(options.abort === name ? options.abortAfter ?? 800 : options.delay ?? 0);
    if (options.abort === name) return route.abort();
  }
  const code = STUBS[name] ?? source(name);
  const mark = LATE.includes(name) ? `\n;(window.qaRan ||= []).push('${name}');` : '';
  return route.fulfill({ contentType: 'text/javascript', headers: cors, body: code + mark });
}

async function answer(t, route) {
  const request = route.request();
  const url = new URL(request.url());
  const sections = () => ({ s: `<div>${content(t.cart)}</div>` });
  if (url.pathname.startsWith('/assets/')) return asset(t, route, url);
  if (url.pathname === '/media/a.wav') return media(route);
  // a last deferred script that does not answer: the ones before it run, DOMContentLoaded waits
  if (url.pathname === '/parse-hold.js') { await t.released; return route.fulfill({ contentType: 'text/javascript', body: '' }); }
  if (url.pathname === '/slow.png') { await sleep(t.options.slowMs ?? 5000); return route.fulfill({ status: 404, body: '' }); }
  if (url.pathname === '/cart/add.js') {
    const post = request.postData() || '';
    t.adds.push([...post.matchAll(/name="(?:items\[\d+\]\[id\]|id)"\r\n\r\n(\d+)/g)].map((m) => m[1]).join());
    await sleep(t.options.addMs ?? 200);
    if (t.options.addStatus) return route.fulfill({ status: t.options.addStatus, ...json({ description: 'Sold out' }) });
    t.cart += 1;
    return route.fulfill(json({ id: 1 }));
  }
  if (url.pathname === '/cart/add') {
    const post = new URLSearchParams(request.postData() || '');
    t.native.push([...post].filter(([key]) => /^id$|\[id\]$/.test(key)).map(([, value]) => value).join());
    return route.fulfill(html('<p id="native">cart</p>'));
  }
  if (url.searchParams.get('section_id') === 'collection-tab-cards') {
    t.cards.push(url.pathname);
    return route.fulfill(html(`<ul data-collection-tab-cards><li>card of ${url.pathname.slice(-1)}</li></ul>`));
  }
  if (url.searchParams.has('sections')) return route.fulfill(json(sections()));
  if (url.pathname === '/cart.js') return route.fulfill(json({ items: [], item_count: t.cart }));
  if (url.pathname === '/') return route.fulfill(html(page0(t.options)));
  if (url.pathname === '/other') await sleep(2500); // slower than the files: the next page is not there at once
  return route.fulfill(html(`<p>page ${url.pathname}</p>`));
}

async function open(browser, options = {}) {
  const width = options.width ?? 1440;
  const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 768, javaScriptEnabled: options.js !== false });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const t = { context, page, options, errors: [], adds: [], native: [], cards: [], requested: [], cart: 0, navigations: [] };
  t.released = new Promise((resolve) => { t.release = resolve; });
  page.on('pageerror', (error) => t.errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource|ERR_FAILED|a\.wav|Button failed to load, iconName/.test(message.text())) t.errors.push(message.text()); }); // the last: WebKit's own video controls
  // movedAt: when the browser first left or changed the address, however long the script takes to see it
  page.on('request', (request) => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) t.movedAt ??= Date.now(); });
  page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) { t.movedAt ??= Date.now(); t.navigations.push(frame.url().replace(ORIGIN, '')); } });
  await page.route(/qa\.static\.test/, (route) => answer(t, route).catch(() => {}));
  if (options.init) await page.addInitScript(options.init);
  // early: the DOM is there and "load" is not; loading: "load" has fired and the files are on their way
  t.go = async (phase = 'loading') => {
    if (phase === 'early') t.options.slowMs ??= 6000;
    t.options.slow = phase === 'early';
    const isReady = process.env.BREAK === 'ready';
    if (isReady) t.options.realCard = true;
    await page.goto(ORIGIN + '/', { waitUntil: phase === 'early' ? 'domcontentloaded' : 'load' });
    await page.waitForFunction(() => document.getElementById('plus'), null, { polling: 20 });
    if (isReady) await page.waitForFunction(() => window.productCardQuickAdd, null, { polling: 20 });
    t.navigations.length = 0;
    t.movedAt = null;
  };
  return t;
}

const MODES = [
  // force: a held button is aria-disabled, which Playwright would wait on; the customer can still press it
  { name: 'touch375', width: 375, press: (page, selector) => page.tap(selector, { noWaitAfter: true, force: true }) },
  { name: 'mouse1440', width: 1440, press: (page, selector) => page.click(selector, { noWaitAfter: true, force: true }) },
  { name: 'key1440', width: 1440, press: async (page, selector) => { await page.focus(selector); await page.keyboard.press(selector.startsWith('#sw') ? 'Space' : 'Enter'); } },
];

const at = (t) => t.page.url().replace(ORIGIN, '');
const probe = (t, fn, arg) => t.page.evaluate(fn, arg).catch(() => null);
const state = (t) => probe(t, () => {
  const one = (s) => document.querySelector(s);
  const selected = (id) => one('#' + id)?.getAttribute('aria-selected') === 'true';
  return {
    drawer: one('#CartDrawer-Dialog')?.open === true,
    views: window.qaViews || [],
    looks: window.qaLooks || [],
    ct2: selected('ct2'), ct3: selected('ct3'), st1: selected('st1'), st2: selected('st2'), t1: selected('t1'), t2: selected('t2'),
    panel: one('collection-tabs [data-collection-tabs-panel]:not([hidden])')?.textContent.trim(),
    link: one('#c2 .product-card__title')?.getAttribute('href'),
    sizes: [...document.querySelectorAll('#c2 .product-card__action form button')].map((b) => b.value).join(),
    checked: one('#c2 input:checked')?.id,
    busy: document.querySelectorAll('[data-loading], [aria-disabled="true"]:not([data-row-prev], [data-row-next])').length,
  };
});
// waits until the check holds, then keeps watching for a second, so that a second send would show
async function settled(t, check, ms = 9000) {
  const end = Date.now() + ms;
  let now = null;
  while (Date.now() < end) {
    now = await state(t);
    if (now && check(now)) break;
    await sleep(100);
  }
  await sleep(900);
  now = await state(t);
  return { ok: Boolean(now && check(now)), now };
}

const added = (ids) => (t) => (s) => t.adds.join('|') === ids && !t.native.length && s.drawer && t.navigations.length === 0 && s.busy === 0;
const posted = (ids) => (t) => () => t.native.join('|') === ids && !t.adds.length;
const stayed = (check) => (t) => (s) => check(s, t) && at(t) === '/';
const went = (url) => (t) => () => at(t) === url;
// the product page of the chosen color: nothing is put in the cart
const toColor = (url) => (t) => () => at(t) === url && !t.adds.length && !t.native.length;
const COLOR_PAGE = '/products/p2?variant=111';

// press: what the customer does; file: the one it needs; ok: the result with the file; fallback: without it
const OPS = {
  plus: { press: ['#plus'], file: 'product-card', ok: added('201'), fallback: posted('201'), busy: '#plus' },
  size: { press: ['#c2 form button[value="102"]'], file: 'product-card', ok: added('102'), fallback: posted('102'), busy: '#c2 form button[value="102"]' },
  set: { press: ['#set1 [type="submit"]'], file: 'product-set', ok: added('401,402'), fallback: posted('401,402'), busy: '#set1 [type="submit"]' },
  quickview: { press: ['#c1 a[data-quick-view]'], file: 'product-card', wide: true, ok: stayed((s) => s.views.length === 1), fallback: went('/products/p1') },
  look: { press: ['[data-look-open]'], file: 'shoppable-gallery', ok: stayed((s) => s.looks.length === 1), fallback: went('/products/look1') },
  coltab: { press: ['#ct2'], file: 'collection-tabs', ok: stayed((s) => s.ct2 && s.panel === 'card of b'), fallback: went('/collections/b') },
  sectab: { press: ['#st2'], file: 'section-tabs', ok: stayed((s) => s.st2), fallback: went('/#outfit-2') },
  thumb: { press: ['#t2'], file: 'outfit-set', ok: stayed((s) => s.t2), fallback: went('/products/t2') },
  swatch: { press: ['#sw2'], file: 'product-card', ok: stayed((s) => s.link === '/products/p2?variant=111' && s.sizes === '111,112'), fallback: stayed((s) => s.link === '/products/p2' && s.sizes === '101,102' && s.checked === 'sw2') },
  swatchAdd: { press: ['#sw2', '#c2 form button[value="102"]'], file: 'product-card', ok: added('112'), fallback: toColor(COLOR_PAGE) },
};
const opsFor = (mode) => Object.entries(OPS).filter(([, op]) => !op.wide || mode.width >= 768);

async function perform(t, mode, op) {
  // safe to ignore: with nothing holding the first press the page has left and the target is gone; the checks then fail
  for (const selector of op.press) await mode.press(t.page, selector).catch(() => {});
}
const report = (checks, data, key, ok, detail) => {
  checks[key] = Boolean(ok);
  if (!ok) data[key] = detail;
};
const summary = (t, now) => ({ at: at(t), adds: t.adds, native: t.native, now, errors: t.errors });
async function each(list, run, size = list.length) {
  for (let i = 0; i < list.length; i += size) await Promise.all(list.slice(i, i + size).map(run));
}

/* ---------- cases ---------- */
async function phaseCase(browser, phase) {
  const checks = {}; const data = {};
  for (const mode of MODES) {
    await each(opsFor(mode), async ([name, op]) => {
      const key = `${mode.name} ${name}`;
      const t = await open(browser, { width: mode.width, delay: 2000, slowMs: 6000 });
      await t.go(phase);
      const before = await probe(t, () => [document.readyState, Boolean(window.productCardQuickAdd)]);
      await perform(t, mode, op);
      const held = op.busy && await probe(t, (s) => {
        const b = document.querySelector(s);
        return b.hasAttribute('data-loading') && b.getAttribute('aria-disabled') === 'true';
      }, op.busy);
      const unmoved = at(t) === '/' && !t.native.length;
      const { ok, now } = await settled(t, op.ok(t));
      report(checks, data, key, ok && unmoved && !t.errors.length, summary(t, now));
      report(checks, data, `${key} pressed in the wait`, before && !before[1] && (phase === 'early') === (before[0] !== 'complete'), before);
      if (op.busy && process.env.LOADER !== 'simple') report(checks, data, `${key} busy while held`, held, held);
      await t.context.close();
    });
  }
  return { checks, data };
}

async function brokenCase(browser) {
  const checks = {}; const data = {};
  const mode = MODES[1];
  for (const late of [false, true]) {
    await each(Object.entries(OPS), async ([name, op]) => {
      const key = `${late ? 'pressed after the failure' : 'held'} ${name}`;
      const t = await open(browser, { abort: op.file, abortAfter: late ? 0 : 900, delay: 100 });
      await t.go();
      if (late) await sleep(800);
      const start = Date.now();
      await perform(t, mode, op);
      const { ok, now } = await settled(t, op.fallback(t), 4000);
      // well before the 5 s limit: the failure itself sends the press
      const ms = t.movedAt ? t.movedAt - start : 0;
      report(checks, data, key, ok && ms < 4000, { ms, ...summary(t, now) });
      if (name === 'swatch') { // the loader must have noted the color: a size after it may not add color 1
        await perform(t, mode, { press: OPS.size.press });
        const next = await settled(t, toColor(COLOR_PAGE)(t), 4000);
        report(checks, data, `${key}, then a size: page of color 2`, next.ok, summary(t, next.now));
      }
      await t.context.close();
    }, 3); // 3 pages at once: more of them slow Firefox down past the 4 s this case measures
  }
  return { checks, data };
}

async function timeoutCase(browser) {
  const checks = {}; const data = {};
  const mode = MODES[1];
  await each(Object.entries(OPS), async ([name, op]) => {
    const t = await open(browser, { hang: op.file });
    await t.go('early');
    const start = Date.now();
    await perform(t, mode, op);
    const pressed = Date.now(); // the press itself can take a while: the limit is measured from after it
    await sleep(Math.max(0, 4300 - (Date.now() - start)));
    const early = !t.native.length && !t.adds.length && at(t) === '/';
    const isSame = op.fallback(t);
    while (Date.now() - pressed < 9000 && !isSame(await state(t) || {})) await sleep(100);
    if (name === 'swatch') await sleep(Math.max(0, 6000 - (Date.now() - pressed))); // nothing shows: wait past the limit
    const ms = t.movedAt ? t.movedAt - pressed : null; // null: this cell stays on the page
    t.release();
    await sleep(1500);
    const now = await state(t);
    report(checks, data, `${name} nothing before 5 s`, early, summary(t, now));
    // a color chosen before the file came late is drawn then: the card follows the checked swatch
    const after = name === 'swatch' ? stayed((s) => s.sizes === '111,112' && s.checked === 'sw2' && s.link === COLOR_PAGE)(t) : isSame;
    report(checks, data, `${name} fallback at 5 s, not redone`, after(now || {}) &&(ms === null || ms < 5800) && !t.adds.length && t.native.length <= 1, { ms, ...summary(t, now) });
    await t.context.close();
  });
  return { checks, data };
}

const TWICE = {
  plus: { press: ['#plus', '#plus'], ok: added('201') },
  size: { press: ['#c2 form button[value="102"]', '#c2 form button[value="102"]'], ok: added('102') },
  set: { press: ['#set1 [type="submit"]', '#set1 [type="submit"]'], ok: added('401,402') },
  quickview: { press: ['#c1 a[data-quick-view]', '#c1 a[data-quick-view]'], wide: true, ok: OPS.quickview.ok },
  look: { press: ['[data-look-open]', '[data-look-open]'], ok: OPS.look.ok },
  coltab: { press: ['#ct2', '#ct3'], ok: stayed((s, t) => s.ct3 && s.panel === 'card of c' && t.cards.join() === '/collections/c') },
  sectab: { press: ['#st2', '#st1'], ok: stayed((s) => s.st1 && !s.st2) },
  thumb: { press: ['#t2', '#t1'], ok: stayed((s) => s.t1 && !s.t2) },
  swatch: { press: ['#sw2', '#sw3'], ok: stayed((s) => s.link === '/products/p2?variant=121' && s.sizes === '121,122') },
  swatchSoldOut: { press: ['#sw3', '#c2 form button[value="102"]'], ok: toColor('/products/p2?variant=121') },
};

async function twiceCase(browser) {
  const checks = {}; const data = {};
  for (const mode of MODES) {
    await each(Object.entries(TWICE).filter(([, op]) => !op.wide || mode.width >= 768), async ([name, op]) => {
      const t = await open(browser, { width: mode.width, delay: 2000, slowMs: 6000 });
      await t.go('early');
      await perform(t, mode, op);
      const { ok, now } = await settled(t, op.ok(t));
      report(checks, data, `${mode.name} ${name}`, ok, summary(t, now));
      await t.context.close();
    });
  }
  // a modified or middle click is the browser's: not held
  const t = await open(browser, { delay: 3000 });
  await t.go('early');
  const kept = await t.page.evaluate(() => {
    const seen = [];
    window.addEventListener('click', (event) => { seen.push(event.defaultPrevented); event.preventDefault(); });
    for (const init of [{ ctrlKey: true }, { button: 1 }, { shiftKey: true }]) {
      document.getElementById('ct2').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
    }
    return seen;
  });
  report(checks, data, 'modified and middle clicks not held', kept.join() === 'false,false,false', kept);
  await t.context.close();
  return { checks, data };
}

async function leaveCase(browser) {
  const checks = {}; const data = {};
  const mode = MODES[1];
  await each(Object.entries(OPS).filter(([name]) => name !== 'swatchAdd'), async ([name, op]) => {
    const t = await open(browser, { delay: 1500 });
    await t.go('early');
    await perform(t, mode, op);
    await probe(t, () => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await probe(t, () => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await sleep(3000);
    const now = await state(t);
    const dropped = name === 'swatch'
      ? op.ok(t)(now)
      : now && !t.adds.length && !t.native.length && at(t) === '/' && now.busy === 0 && !now.views.length && !now.looks.length && !now.ct2 && !now.st2 && !now.t2;
    report(checks, data, `${name} ${name === 'swatch' ? 'follows the checked color' : 'dropped'}`, now && dropped, summary(t, now));
    await t.context.close();
  });
  const t = await open(browser, { delay: 1500, init: () => window.addEventListener('pageshow', (event) => { window.qaPersisted = event.persisted; }) });
  await t.go('early');
  await mode.press(t.page, '#plus');
  // as a link would (page.goto is aborted by Firefox while the page still loads)
  await t.page.evaluate((url) => { setTimeout(() => location.assign(url)); }, ORIGIN + '/other');
  // not waitForURL: Firefox reports the aborted load of the page being left as its failure
  for (let i = 0; i < 50 && at(t) !== '/other'; i += 1) await sleep(100);
  await sleep(500);
  // safe to ignore the same report on the way back: the checks below read the page that is there
  await t.page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await sleep(4000);
  const now = await state(t);
  const skipped = [];
  if (await probe(t, () => window.qaPersisted)) report(checks, data, 'left and back (bfcache): 0 POST, button free', !t.adds.length && !t.native.length && now && now.busy === 0, summary(t, now));
  else skipped.push('left and back: this browser did not use the bfcache');
  await t.context.close();
  return { checks, data, skipped };
}

// cells where the browser does the work itself
async function nativeCase(browser) {
  const checks = {}; const data = {}; const skipped = [];
  let t = await open(browser, { width: 375, delay: 2000 });
  await t.go('early');
  await t.page.tap('#c1 a[data-quick-view]', { noWaitAfter: true });
  await t.page.waitForURL('**/products/p1');
  report(checks, data, 'quick view below 48em: product page once', t.navigations.join() === '/products/p1', t.navigations);
  await t.context.close();

  t = await open(browser, { width: 375, delay: 2000 });
  await t.go('early');
  await t.page.tap('summary');
  const isOpen = () => t.page.evaluate(() => document.querySelector('details').open);
  const opened = await isOpen();
  // nothing is held here: the file starts at "load", not at this press
  await t.page.waitForFunction(() => customElements.get('footer-accordion'), null, { timeout: 15000 });
  const stays = await isOpen();
  await t.page.tap('summary');
  report(checks, data, 'footer: opens before the file, stays, closes', opened && stays && !(await isOpen()) && !t.errors.length, { opened, stays, errors: t.errors });
  await t.context.close();

  t = await open(browser, { delay: 2000 });
  await t.go('early');
  await t.page.mouse.click(1, 1);
  const playing = await t.page.evaluate(async () => { const v = document.querySelector('video'); v.muted = true; await v.play().catch(() => {}); return !v.paused; });
  await t.page.waitForFunction(() => customElements.get('video-player'), null, { timeout: 15000 });
  await sleep(500);
  const after = await t.page.evaluate(() => ({ paused: document.querySelector('video').paused, state: document.querySelector('video-player').dataset.state }));
  // Playwright's WebKit on Windows plays no media at all here: not measured, neither passed nor failed
  if (!playing && browser.browserType().name() === 'webkit') skipped.push('NOT CHECKED webkit: video cannot play in this build');
  else report(checks, data, 'video: started with the native controls, not interrupted', playing && !after.paused && after.state === 'playing', { playing, after });
  await t.context.close();

  for (const broken of [false, true]) {
    t = await open(browser, { delay: 2000, abort: broken ? 'localization-search' : undefined });
    await t.go('early');
    await t.page.evaluate(() => document.getElementById('loc').showModal());
    const read = () => t.page.evaluate(() => ({ field: !document.querySelector('[data-localization-search-field]').hidden, focus: document.activeElement.id || document.activeElement.localName, rows: document.querySelectorAll('[data-localization-search-item]:not([hidden])').length }));
    const first = await read();
    await t.page.waitForLoadState('load'); // nothing is held here: the files start at "load"
    await sleep(3000);
    const later = await read();
    report(checks, data, `country box, file ${broken ? 'fails: full list, no field' : 'arrives: field, focus still'}`, !first.field && first.rows === 2 && later.field === !broken && later.rows === 2 && (broken || later.focus === first.focus), { first, later });
    await t.context.close();
  }
  return { checks, data, skipped };
}

const HEARD = () => {
  window.qaHeard = [];
  new MutationObserver((records) => {
    for (const region of new Set(records.map((r) => (r.target.nodeType === 1 ? r.target : r.target.parentElement)?.closest('[aria-live], [role="status"]')))) {
      const text = (region?.textContent || '').trim();
      const dialog = region?.closest('dialog');
      // every sentence counts, but not the "Adding" and "Loading" said while waiting
      if (text && !/^(adding|loading)/i.test(text) && region.getClientRects().length && !(dialog && !dialog.open)) window.qaHeard.push(text);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
};
const where = (t) => t.page.evaluate(() => {
  const a = document.activeElement;
  return !a || a === document.body ? 'body' : (a.closest('dialog[open]')?.id ? 'in:' + a.closest('dialog').id : a.id || a.value || a.localName);
});

async function focusCase(browser) {
  const checks = {}; const data = {};
  const mode = MODES[2];
  // [op, add.js status, how many sentences are said]
  // two for a card add: the card's own status, then the drawer's live region, each with its own words
  for (const [name, status, sentences] of [['plus', 0, 2], ['size', 0, 2], ['set', 0, 1], ['swatchAdd', 0, 2], ['plus', 422, 1], ['size', 422, 1], ['set', 422, 1], ['coltab', 0, 0], ['sectab', 0, 0], ['thumb', 0, 0]]) {
    // the same press with every file already there: what is said without any hold
    const control = await open(browser, { addStatus: status || undefined });
    await control.go();
    await sleep(1000);
    await control.page.evaluate(HEARD);
    // with the files there the color changes the grid at once: the same size is another button
    const press = name === 'swatchAdd' ? ['#sw2', '#c2 form button[value="112"]'] : OPS[name].press;
    await perform(control, mode, { press });
    await sleep(2500);
    const usual = await control.page.evaluate(() => window.qaHeard);
    await control.context.close();
    const t = await open(browser, { delay: 1500, addStatus: status || undefined });
    await t.go('early');
    await t.page.evaluate(HEARD);
    await perform(t, mode, OPS[name]);
    const held = await t.page.evaluate((selector) => Boolean(document.activeElement?.matches(selector)), OPS[name].press.at(-1));
    await sleep(4500);
    const focus = await where(t);
    const heard = await t.page.evaluate(() => window.qaHeard || []); // none: the page has left
    const key = `${name}${status ? ' ' + status : ''}`;
    report(checks, data, `${key}: held control keeps focus`, held, held);
    report(checks, data, `${key}: focus not on body after`, focus !== 'body' && !t.errors.length, { focus, errors: t.errors });
    console.log('   said', key, JSON.stringify({ held: heard, loaded: usual }));
    report(checks, data, `${key}: says what a loaded page says`, heard.join('|') === usual.join('|') && heard.length === sentences && new Set(heard).size === sentences, { heard, usual });
    if (name === 'plus' && !status) {
      await t.page.keyboard.press('Escape');
      await sleep(400);
      report(checks, data, 'plus: Escape gives focus back to the button', (await where(t)) === 'plus', await where(t));
    }
    await t.context.close();
  }
  return { checks, data };
}

async function orderCase(browser) {
  const checks = {}; const data = {};
  const ran = (t) => t.page.evaluate(() => window.qaRan || []);
  for (const [name, options] of [['deferred only', {}], ['slow first file', { lag: LATE[0] }], ['plain product-card tag too', { realCard: true }]]) {
    const t = await open(browser, options);
    await t.go();
    await sleep(1500);
    const order = await ran(t);
    const want = options.realCard ? ['product-card', ...LATE.filter((x) => x !== 'product-card')] : LATE;
    const upgraded = await t.page.evaluate(() => [
      document.querySelectorAll('collection-tabs[data-upgraded], section-tabs[data-upgraded], outfit-set[data-upgraded]').length,
      ['scroll-row', 'shoppable-gallery', 'video-player', 'localization-search', 'footer-accordion', 'newsletter-popup'].filter((tag) => customElements.get(tag)).length,
      Boolean(window.productCardQuickAdd),
    ]);
    report(checks, data, `${name}: each once, HTML order`, order.join() === want.join(), order);
    report(checks, data, `${name}: all at work, no error`, upgraded.join() === '3,6,true' && !t.errors.length, { upgraded, errors: t.errors });
    await t.context.close();
  }
  return { checks, data };
}

async function blockedCase(browser) {
  const checks = {}; const data = {};
  await each(LATE, async (name) => {
    const t = await open(browser, { abort: name, abortAfter: 100 });
    await t.go();
    await sleep(2000);
    const order = await t.page.evaluate(() => window.qaRan || []);
    report(checks, data, `${name} blocked: the others run, in order`, order.join() === LATE.filter((x) => x !== name).join(), order);
    await t.context.close();
  });
  return { checks, data };
}

async function crossCase(browser) {
  const t = await open(browser, { assets: `${CDN}/assets` });
  await t.go();
  await sleep(2000);
  const order = await t.page.evaluate(() => window.qaRan || []);
  await t.page.click('#ct2');
  const { ok, now } = await settled(t, OPS.coltab.ok(t));
  const checks = { '11 files run from another origin': order.join() === LATE.join(), 'a tab works': ok, 'no console error': !t.errors.length };
  await t.context.close();
  return { checks, data: { order, now, errors: t.errors } };
}

// listeners and timers made by the inline script: the first qa.static.test frame of the stack is the document itself
const TRACK = () => {
  const own = () => /qa\.static\.test\/:\d/.test(new Error().stack.split('\n').find((line) => line.includes('qa.static.test')) || '');
  const live = { listeners: new Set(), timers: new Set(), made: 0 };
  window.qaLive = live;
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, options) {
    if (!own()) return add.call(this, type, fn, options);
    // the browser keeps one copy of the same listener
    const entry = [...live.listeners].find((x) => x.target === this && x.type === type && x.fn === fn) || { target: this, type, fn };
    live.listeners.add(entry);
    live.made += 1;
    const gone = () => live.listeners.delete(entry);
    if (options?.signal) add.call(options.signal, 'abort', gone);
    if (!options?.once) return add.call(this, type, fn, options);
    return add.call(this, type, function (event) { gone(); return fn.call(this, event); }, options);
  };
  const remove = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.removeEventListener = function (type, fn, options) {
    live.listeners.forEach((x) => { if (x.target === this && x.type === type && x.fn === fn) live.listeners.delete(x); });
    return remove.call(this, type, fn, options);
  };
  const [set, clear] = [window.setTimeout, window.clearTimeout];
  window.setTimeout = (fn, ms, ...rest) => {
    if (!own()) return set(fn, ms, ...rest);
    const id = set((...args) => { live.timers.delete(id); fn(...args); }, ms, ...rest);
    live.timers.add(id);
    return id;
  };
  window.clearTimeout = (id) => { live.timers.delete(id); clear(id); };
};

async function cleanupCase(browser) {
  const checks = {}; const data = {};
  const read = (t) => t.page.evaluate(() => ({ listeners: [...window.qaLive.listeners].map((x) => x.type), timers: window.qaLive.timers.size, made: window.qaLive.made }));
  for (const [name, options, op] of [['idle', {}], ['after a held add', { delay: 1500 }, OPS.plus], ['after a failed file', { abort: 'section-tabs' }], ['product-tabs never upgrades', { delay: 100 }]]) {
    const t = await open(browser, { ...options, init: TRACK });
    if (name === 'product-tabs never upgrades') await t.page.route(/product-tabs\.js/, (route) => route.abort());
    await t.go(op ? 'early' : 'loading');
    if (op) await perform(t, MODES[1], op);
    await sleep(op ? 9000 : 7000);
    const left = await read(t);
    report(checks, data, `${name}: 0 listener, 0 timer`, left.made > 0 && !left.listeners.length && !left.timers, left);
    await t.context.close();
  }
  // on purpose: without product-card.js a chosen color is never drawn, so the adds of a page with swatches stay watched
  const t = await open(browser, { abort: 'product-card', init: TRACK });
  await t.go();
  await sleep(7000);
  const left = await read(t);
  report(checks, data, 'product-card failed, swatches: only the holding listeners, 0 timer', !left.timers && left.listeners.sort().join() === 'change,click,pagehide,pageshow,submit', left);
  await t.context.close();
  return { checks, data };
}

async function nojsCase(browser) {
  const checks = {}; const data = {};
  for (const mode of [MODES[0], MODES[1]]) {
    for (const [name, op] of [['plus', OPS.plus], ['set', OPS.set], ['coltab', OPS.coltab], ['look', OPS.look], ['sectab', OPS.sectab]]) {
      const t = await open(browser, { width: mode.width, js: false });
      await t.page.goto(ORIGIN + '/');
      await mode.press(t.page, op.press[0]);
      await sleep(700);
      report(checks, data, `${mode.name} ${name}`, op.fallback(t)(), summary(t));
      await t.context.close();
    }
  }
  return { checks, data };
}

/* ---------- measurements: static page for reference, the store with QA_BASE ---------- */
async function openMeasured(browser, width, init) {
  if (!BASE) {
    const t = await open(browser, { width, slowMs: 1500, init });
    t.visit = (waitUntil) => { t.options.slow = true; return t.page.goto(ORIGIN + '/', { waitUntil }); };
    return t;
  }
  const store = await require('./preview.cjs').openPreview({ path: '/search', browserName: browser.browserType().name(), noPopup: true, viewport: { width, height: 812 }, contextOptions: { hasTouch: width < 768 } });
  if (init) await store.page.addInitScript(init);
  store.context.on('close', () => store.browser.close().catch(() => {}));
  return { context: store.context, page: store.page, visit: (waitUntil) => store.page.goto(ORIGIN + '/', { waitUntil }) };
}

async function throttle(t, rate) {
  const session = await t.context.newCDPSession(t.page);
  await session.send('Emulation.setCPUThrottlingRate', { rate });
}

async function networkCase(browser) {
  const t = await openMeasured(browser, 375, () => {
    window.qaLong = PerformanceObserver.supportedEntryTypes.includes('longtask') ? [] : null; // null: not measurable
    if (window.qaLong) new PerformanceObserver((list) => window.qaLong.push(...list.getEntries().map((e) => Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
  });
  if (browser.browserType().name() === 'chromium') await throttle(t, 4);
  await t.visit('load');
  await sleep(4000);
  const data = await t.page.evaluate((names) => ({
    load: Math.round(performance.getEntriesByType('navigation')[0].loadEventStart),
    files: performance.getEntriesByType('resource').filter((e) => names.includes(new URL(e.name).pathname.split('/').pop().replace('.js', ''))).map((e) => [new URL(e.name).pathname.split('/').pop(), Math.round(e.startTime)]),
    longTasks: window.qaLong,
  }), LATE);
  const checks = {
    '0 late file requested before loadEventStart': data.files.every(([, start]) => start >= data.load),
    '11 late files requested after it': new Set(data.files.map(([name]) => name)).size === LATE.length,
  };
  const skipped = [];
  if (data.longTasks) checks['0 long task over 50 ms (whole page, CPU x4)'] = !data.longTasks.length;
  else skipped.push('long tasks: this browser does not report them');
  console.log('network', JSON.stringify(data));
  await t.context.close();
  return { checks, data, skipped };
}

async function inpCase(browser) {
  const checks = {}; const runs = [];
  const selector = BASE ? 'form[data-product-card-form] [type="submit"]:enabled' : '#plus';
  for (let i = 0; i < 5; i += 1) {
    const t = await openMeasured(browser, 375, () => {
      window.qaEvents = [];
      new PerformanceObserver((list) => window.qaEvents.push(...list.getEntries().filter((e) => /pointer|click|touch/.test(e.name)).map((e) => e.duration))).observe({ type: 'event', durationThreshold: 16 });
      addEventListener('click', () => { const start = performance.now(); requestAnimationFrame(() => setTimeout(() => { window.qaFrame ??= Math.round(performance.now() - start); })); }, true);
    });
    await throttle(t, 4);
    await t.visit('domcontentloaded');
    await t.page.locator(selector).first().tap({ noWaitAfter: true });
    await sleep(1200);
    runs.push(await t.page.evaluate(() => ({ frame: window.qaFrame, event: Math.max(0, ...window.qaEvents) })));
    await t.context.close();
  }
  console.log('inp (ms; event 0 = under 16)', JSON.stringify(runs));
  runs.forEach((run, i) => { checks[`run ${i + 1}: next frame <= 200 ms`] = run.frame <= 200 && run.event <= 200; });
  return { checks, data: runs };
}

async function clsCase(browser) {
  const checks = {}; const data = {}; const skipped = [];
  for (const width of [375, 1440]) {
    const t = await openMeasured(browser, width, () => {
      window.qaShift = PerformanceObserver.supportedEntryTypes.includes('layout-shift') ? 0 : null; // null: not measurable
      if (window.qaShift === 0) new PerformanceObserver((list) => list.getEntries().forEach((e) => { if (!e.hadRecentInput) window.qaShift += e.value; })).observe({ type: 'layout-shift', buffered: true });
    });
    await t.visit('domcontentloaded');
    await t.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sleep(8000);
    data[width] = await t.page.evaluate(() => window.qaShift);
    if (data[width] === null) skipped.push(`${width}: CLS, this browser does not report layout shifts`);
    else checks[`${width}: CLS <= 0.1`] = data[width] <= 0.1;
    await t.context.close();
  }
  console.log('cls', JSON.stringify(data));
  return { checks, data, skipped };
}

/* ---------- fix round 1 (F1..F6 of the review) ---------- */
async function f1Case(browser) {
  const checks = {}; const data = {};
  const mode = MODES[1];
  const size = OPS.size.press;
  // [name, options, phase, wait before pressing]
  for (const [name, options, phase, wait] of [['file fails while held', { abort: 'product-card', abortAfter: 900 }, 'loading', 0], ['file failed before', { abort: 'product-card', abortAfter: 0 }, 'loading', 800], ['5 s limit', { hang: 'product-card' }, 'early', 0]]) {
    const t = await open(browser, options);
    await t.go(phase);
    await sleep(wait);
    await perform(t, mode, { press: ['#sw2', ...size] });
    const { ok, now } = await settled(t, toColor(COLOR_PAGE)(t));
    report(checks, data, `${name}: color 2 then a size: page of color 2, nothing added`, ok, summary(t, now));
    await t.context.close();
  }
  // the file comes after the color press gave up: the card follows the checked color, the next add is that color
  const t = await open(browser, { hang: 'product-card' });
  await t.go('early');
  await perform(t, mode, { press: ['#sw2'] });
  await sleep(5600);
  t.release();
  await sleep(2500);
  await perform(t, mode, { press: ['#c2 form button[value="112"], #c2 form button[value="102"]'] });
  const { ok, now } = await settled(t, added('112')(t));
  report(checks, data, 'file after 5 s: the next size is color 2', ok, summary(t, now));
  await t.context.close();
  return { checks, data };
}

async function f2Case(browser) {
  const checks = {}; const data = {};
  const size = OPS.size.press[0];
  // the pressed size (M) is sold out in color 3, and color 4 has no grid: 0 POST, the product page of the color
  for (const mode of MODES) {
    await each([['size, then sold-out color', [size, '#sw3'], 121], ['sold-out color, then size', ['#sw3', size], 121], ['size, then color without grid', [size, '#sw4'], 131], ['color without grid, then size', ['#sw4', size], 131]], async ([name, press, variant]) => {
      const t = await open(browser, { width: mode.width, delay: 2000, slowMs: 6000 });
      await t.go('early');
      await perform(t, mode, { press });
      const { ok, now } = await settled(t, toColor(`/products/p2?variant=${variant}`)(t));
      report(checks, data, `${mode.name} ${name}`, ok, summary(t, now));
      await t.context.close();
    });
  }
  return { checks, data };
}

const sizeOf = (value) => `#c2 form button[value="${value}"], #c3 form button[value="${value}"]`;
const card = (t, id) => probe(t, (s) => {
  const root = document.querySelector(s);
  return {
    checked: root.querySelector('input:checked')?.id,
    sizes: [...root.querySelectorAll('.product-card__action form:not([hidden]) button')].map((b) => b.value).join(),
    image: [...root.querySelectorAll('.product-card__media img')].map((i) => i.dataset.color).join(),
    link: root.querySelector('.product-card__title')?.getAttribute('href'),
  };
}, id);
const isColor = (now, n) => now && now.checked === `sw${n}` && now.sizes === `1${n - 1}1,1${n - 1}2` && now.image === String(n) && now.link === `/products/p2?variant=1${n - 1}1`;

const isBeforeCard = async (t) => (await probe(t, () => !window.productCardQuickAdd)) === true;

// only the color chosen last counts, for each card
async function ps1Case(browser) {
  const checks = {}; const data = {};
  const mode = MODES[1];
  const s = sizeOf(101);
  for (const phase of ['early', 'loading']) {
    // [name, presses, color of card 2 at the end, what is added]
    await each([['size, color 2, color 3', [s, '#sw2', '#sw3'], 3, '121'], ['size, color 2, back to 1', [s, '#sw2', '#sw1'], 1, '101'], ['color 2, size, color 3', ['#sw2', s, '#sw3'], 3, '121'], ['colors on two cards', ['#sw2', '#sw32', '#sw3'], 3, '']], async ([name, press, color, ids]) => {
      const key = `${phase} ${name}`;
      const t = await open(browser, { delay: 2000, slowMs: 6000, secondCard: true });
      await t.go(phase);
      await perform(t, mode, { press });
      report(checks, data, `${key}: pressed before product-card.js ran`, await isBeforeCard(t), 'the file had run');
      await sleep(4000);
      const now = await card(t, '#c2');
      report(checks, data, `${key}: grid, image, link follow the radio`, isColor(now, color) && t.adds.join('|') === ids && !t.native.length && at(t) === '/', { now, ...summary(t) });
      if (!ids) {
        const other = await card(t, '#c3');
        report(checks, data, `${key}: the other card keeps its own`, other.checked === 'sw32' && other.sizes === '311,312' && other.link === '/products/p3?variant=311', other);
      }
      await t.page.keyboard.press('Escape'); // the drawer of the first add
      await sleep(400);
      const next = `1${color - 1}1`;
      await perform(t, mode, { press: [sizeOf(next)] });
      await sleep(1500);
      report(checks, data, `${key}: the next size is that color`, t.adds.join('|') === [ids, next].filter(Boolean).join('|') && !t.native.length, summary(t));
      await t.context.close();
    });
  }
  return { checks, data };
}

// an open dialog that is not modal (chat, cookie bar) is not where the customer has gone
async function ps3Case(browser) {
  const checks = {}; const data = {};
  await each(['quickview', 'look'], async (name) => {
    const t = await open(browser, { delay: 2000, openDialog: true });
    await t.go('early');
    await perform(t, MODES[1], OPS[name]);
    report(checks, data, `${name}: pressed before product-card.js ran`, await isBeforeCard(t), 'the file had run');
    const { ok, now } = await settled(t, OPS[name].ok(t));
    report(checks, data, `${name} with a non-modal dialog on the page: sent again`, ok, summary(t, now));
    await t.context.close();
  });
  return { checks, data };
}

// product-card.js is a plain tag and DOMContentLoaded comes after the 5 s limit: the color is drawn then
async function ps5Case(browser) {
  const t = await open(browser, { realCard: true, delay: 6500 });
  await t.page.goto(ORIGIN + '/', { waitUntil: 'commit' });
  await t.page.waitForSelector('#sw2');
  await perform(t, MODES[1], { press: ['#sw2'] });
  const early = await probe(t, () => [document.readyState, Boolean(window.productCardQuickAdd)]);
  await sleep(8000);
  const now = await card(t, '#c2');
  await t.context.close();
  return { checks: { 'pressed before the file ran and before DOMContentLoaded': early && early[0] !== 'complete' && !early[1], 'the grid is color 2': isColor(now, 2) }, data: { early, now } };
}

// product-card.js is a plain tag that has run and DOMContentLoaded has not come: a color it drew is not drawn again
// when the loader starts, in the middle of an add. isHeld: the color was pressed before the tag ran.
const SIZE2 = '#c2 form button[value="112"]';
const adding = (t) => probe(t, (s) => {
  const button = document.querySelector(s);
  return { parsed: Boolean(window.qaParsed), changes: window.qaChanges, busy: button?.hasAttribute('data-loading'), focused: document.activeElement === button, said: document.querySelector('#c2 [role="status"]').textContent };
}, SIZE2);

async function pressColorThenSize(browser, isHeld) {
  const mode = MODES[2];
  const isReadyFirst = process.env.BREAK === 'ready';
  const t = await open(browser, { realCard: true, holdParse: true, delay: isHeld ? 1500 : 0, addMs: 3000, init: () => document.addEventListener('DOMContentLoaded', () => { window.qaParsed = true; }) });
  await t.page.goto(ORIGIN + '/', { waitUntil: 'commit' });
  await t.page.waitForSelector('#sw2');
  const isUp = () => t.page.waitForFunction(() => window.productCardQuickAdd && customElements.get('cart-drawer'), null, { polling: 20 });
  if (isReadyFirst) {
    t.release();
    await t.page.waitForFunction(() => window.qaParsed, null, { polling: 20 });
  }
  if (!isHeld || isReadyFirst) await isUp();
  await t.page.evaluate(() => { window.qaChanges = 0; document.addEventListener('change', () => { window.qaChanges += 1; }); });
  await mode.press(t.page, '#sw2');
  const isEarly = await isBeforeCard(t);
  await isUp();
  await t.page.waitForSelector(SIZE2, { state: 'attached' });
  await mode.press(t.page, SIZE2);
  return { t, isEarly };
}

async function ps6Case(browser) {
  const checks = {}; const data = {};
  for (const isHeld of [false, true]) {
    const key = isHeld ? 'color held until the tag ran' : 'color after the tag ran';
    const { t, isEarly } = await pressColorThenSize(browser, isHeld);
    const before = await adding(t);
    t.release();
    await t.page.waitForFunction(() => window.qaParsed, null, { polling: 20 });
    await sleep(300);
    const during = await adding(t);
    await MODES[1].press(t.page, SIZE2); // once more while the add is on its way
    await sleep(4000);
    const now = await state(t);
    const said = (await adding(t))?.said;
    if (isHeld) report(checks, data, `${key}: pressed before the tag ran`, isEarly, isEarly);
    report(checks, data, `${key}: tag ran, DOMContentLoaded not yet, add on its way`, before && !before.parsed && before.busy && t.adds.length >= 1, before);
    report(checks, data, `${key}: no extra change`, during?.changes === 1, during);
    report(checks, data, `${key}: button still loading and focused`, during?.busy && during.focused, during);
    report(checks, data, `${key}: result line kept`, during?.said === 'Adding' && said === 'Added to your cart', { during: during?.said, said });
    report(checks, data, `${key}: one POST of color 2`, t.adds.join('|') === '112' && !t.native.length && !t.errors.length, summary(t, now));
    await t.context.close();
  }
  return { checks, data };
}

async function f3Case(browser) {
  const checks = {}; const data = {};
  for (const link of ['#mail', '#tel', '#dl']) {
    const t = await open(browser, { delay: 2000 });
    await t.go('early');
    await perform(t, MODES[1], { press: ['#plus', link] });
    const { ok, now } = await settled(t, (s) => t.adds.join() === '201' && s.drawer && s.busy === 0);
    report(checks, data, `held add, then ${link}: still added`, ok, summary(t, now));
    await t.context.close();
  }
  return { checks, data };
}

// the bfcache is made by hand: the script errors, then "pageshow" says the page came back from it
async function f4Case(browser) {
  const checks = {}; const data = {};
  // a classic file and a module one: a browser may keep the failed result of a module URL
  for (const file of ['product-card', 'collection-tabs']) {
    const t = await open(browser, { abortOnce: file });
    await t.go();
    await sleep(200);
    await t.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await sleep(2000);
    const isBack = await t.page.evaluate((name) => (name === 'product-card' ? Boolean(window.productCardQuickAdd) : Boolean(customElements.get(name))), file);
    report(checks, data, `${file}: stopped by leaving, runs again after the return`, isBack, { requested: t.requested.filter((x) => x === file).length, errors: t.errors });
    await t.context.close();
  }
  return { checks, data };
}

async function f5Case(browser) {
  const checks = {}; const data = {};
  const openDialog = () => document.getElementById('loc').showModal();
  const type = () => document.getElementById('typing').focus();
  for (const [name, press, meanwhile] of [['quick view, another dialog', '#c1 a[data-quick-view]', openDialog], ['look, another dialog', '[data-look-open]', openDialog], ['look, typing', '[data-look-open]', type], ['quick view, typing, file fails', '#c1 a[data-quick-view]', type]]) {
    const t = await open(browser, { delay: 2000, abort: name.endsWith('fails') ? 'product-card' : undefined, abortAfter: 1500 });
    await t.go('early');
    await perform(t, MODES[1], { press: [press] });
    await t.page.evaluate(meanwhile);
    await sleep(5500);
    const now = await state(t);
    report(checks, data, `${name}: press left out`, !now.views.length && !now.looks.length && at(t) === '/', summary(t, now));
    await t.context.close();
  }
  return { checks, data };
}

async function f6Case(browser) {
  const checks = {}; const data = {};
  for (const [name, options] of [['with the files', { delay: 1500 }], ['file fails', { abort: true }]]) {
    for (const op of ['quickview', 'look', 'coltab']) {
      const { press: [selector], file } = OPS[op];
      const t = await open(browser, { ...options, abort: options.abort ? file : undefined, abortAfter: 1500 });
      await t.go('early');
      const busy = () => probe(t, (s) => document.querySelector(s)?.getAttribute('aria-busy') ?? null, selector);
      await perform(t, MODES[1], { press: [selector] });
      const during = await busy();
      await sleep(4500);
      const after = await busy();
      report(checks, data, `${op}, ${name}: aria-busy while held, not after`, during === 'true' && after === null, { during, after });
      await t.context.close();
    }
  }
  return { checks, data };
}

const lateTags = (names) => [...document.head.querySelectorAll('script[src]:not([type="text/late"])')].filter((s) => names.includes(s.getAttribute('src').split('?')[0].split('/').pop().replace('.js', ''))).length;
// the frame that answers a held press holds none of the files; a press or key that is not held starts nothing
async function frameCase(browser) {
  const checks = {}; const data = {};
  const init = `addEventListener('click', () => requestAnimationFrame(() => { window.qaFrame ??= { files: (${lateTags})(${JSON.stringify(LATE)}), busy: !!document.querySelector('[data-loading], [aria-busy="true"]'), state: document.readyState }; }), true);`;
  for (const mode of MODES) {
    for (const name of ['plus', 'coltab']) {
      const t = await open(browser, { width: mode.width, delay: 500, slowMs: 6000, init });
      await t.go('early');
      await perform(t, mode, OPS[name]);
      const { ok, now } = await settled(t, OPS[name].ok(t));
      const frame = await probe(t, () => window.qaFrame);
      report(checks, data, `${mode.name} ${name}: busy and 0 file in the first frame`, frame && frame.files === 0 && frame.busy && frame.state !== 'complete', { frame });
      report(checks, data, `${mode.name} ${name}: then done`, ok, summary(t, now));
      await t.context.close();
    }
  }
  const t = await open(browser, { slowMs: 6000 });
  await t.go('early');
  await t.page.keyboard.press('Shift');
  await t.page.mouse.click(1, 1);
  await sleep(1000);
  const asked = await probe(t, lateTags, LATE);
  report(checks, data, 'a key and a press on nothing held: 0 file before "load"', asked === 0, { asked });
  await t.page.waitForLoadState('load');
  await sleep(1500);
  report(checks, data, 'then 11 files', (await probe(t, lateTags, LATE)) === LATE.length, t.requested);
  await t.context.close();
  return { checks, data };
}

// a tab in the background draws no frame (made by hand: the document's requestAnimationFrame never answers)
const NO_FRAME = () => {
  const frame = window.requestAnimationFrame.bind(window);
  window.qaSwallowed = 0;
  window.requestAnimationFrame = (fn) => {
    // the caller only, as TRACK does: a file's frame asked for while the loader sends a press again is still drawn
    const caller = new Error().stack.split('\n').find((line) => line.includes('qa.static.test')) || '';
    if (!/qa\.static\.test\/:\d/.test(caller)) return frame(fn);
    window.qaSwallowed += 1;
    return 0;
  };
};
async function hiddenCase(browser) {
  const checks = {}; const data = {};
  const t = await open(browser, { slowMs: 9000, init: NO_FRAME });
  await t.go('early');
  await perform(t, MODES[1], OPS.plus);
  await sleep(3000);
  const now = await state(t);
  const page = await probe(t, () => ({ swallowed: window.qaSwallowed, state: document.readyState }));
  report(checks, data, 'no frame: the loader asked for one', page?.swallowed > 0, page);
  report(checks, data, 'no frame: the held add is sent before "load" and the 5 s limit', page?.state !== 'complete' && OPS.plus.ok(t)(now), { page, ...summary(t, now) });
  await t.context.close();
  return { checks, data };
}

const CASES = {
  frame: frameCase, hidden: hiddenCase,
  ps1: ps1Case, ps3: ps3Case, ps5: ps5Case, ps6: ps6Case,
  f1: f1Case, f2: f2Case, f3: f3Case, f4: f4Case, f5: f5Case, f6: f6Case,
  order: orderCase,blocked: blockedCase,
  early: (b) => phaseCase(b, 'early'), loading: (b) => phaseCase(b, 'loading'),
  broken: brokenCase, timeout: timeoutCase, twice: twiceCase, leave: leaveCase, native: nativeCase,
  cross: crossCase, focus: focusCase, cleanup: cleanupCase, nojs: nojsCase,
  network: networkCase, inp: inpCase, cls: clsCase,
};
const MEASURES = ['network', 'inp', 'cls']; // not part of the default run

(async () => {
  const engine = process.argv[2] || 'chromium';
  const names = process.argv[3] ? process.argv[3].split(',') : Object.keys(CASES).filter((name) => !MEASURES.includes(name));
  const browser = await playwright[engine === 'chrome' ? 'chromium' : engine].launch(engine === 'chrome' ? { channel: 'chrome' } : {});
  let failed = 0; let errored = 0; let skips = 0;
  for (const name of names) {
    if (BASE && !MEASURES.includes(name)) { errored += 1; console.log('ERR', engine, name, 'ca này chỉ chạy trên trang tĩnh'); continue; }
    try {
      const { checks, data, skipped = [] } = await CASES[name](browser);
      skips += skipped.length;
      skipped.forEach((reason) => console.log('SKIP', engine, name, reason));
      // every check left out (its SKIP line is above): not a PASS
      if (!Object.keys(checks).length) {
        if (!skipped.length) { skips += 1; console.log('SKIP', engine, name, 'nothing was checked'); }
        continue;
      }
      const bad = Object.keys(checks).filter((key) => !checks[key]);
      failed += bad.length;
      console.log(bad.length ? 'FAIL' : 'PASS', engine, name, `${Object.keys(checks).length - bad.length}/${Object.keys(checks).length}`);
      bad.forEach((key) => console.log('   x', key, JSON.stringify(data[key] ?? data).slice(0, 400)));
    } catch (error) {
      errored += 1;
      console.log('ERR', engine, name, error.message.split('\n')[0]);
    }
  }
  await browser.close();
  console.log(`FAIL=${failed} ERR=${errored} SKIP=${skips}`);
  process.exit(failed ? 1 : errored ? 2 : 0);
})();
