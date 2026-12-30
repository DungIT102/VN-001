// row-preload.cjs: images of a horizontal row and of the next tab are asked for ahead (home-lifestyle Task.07).
// Static, no storefront: an internal server prints the pages, delays the images and logs every request.
// Run: node tools/qa/row-preload.cjs [--root <theme dir under test>] [--base <theme dir without the preload>]
//      [--only chromium,firefox,webkit] [--widths 414,1440] [--delay <ms per image>] [--case <text in the case name>]
// The three scripts and product-tabs.js are the real files of --root; the CSS is read from its {% stylesheet %} tags.
// Engines also start lazy images of a row on their own (Chromium and Firefox about 1250px around, WebKit the next item),
// which no script can hold back. So that the order of the script can be seen, the cases set the items of a row and the
// sections 3000px apart; "base" (same requests as the old theme) and the "native" print use the real gaps.
// --base defaults to the VN-003 folder next to this theme; it is the reference of the "no new request" checks.
// Exit 0 all PASS, 1 a FAIL, 2 not measured.
const fs = require('fs');
const http = require('http');
const path = require('path');

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf('--' + name);
  return at < 0 ? fallback : argv.splice(at, 2)[1];
};
const OWN = path.resolve(__dirname, '../..');
const ROOT = path.resolve(flag('root', OWN));
const BASE = path.resolve(flag('base', path.join(OWN, '../VN-003')));
const ENGINES = flag('only', 'chromium,firefox,webkit').split(',');
const WIDTHS = flag('widths', '414,1440').split(',').map(Number);
const DELAY = Number(flag('delay', 300));
const ONLY_CASE = flag('case', '');
const HEIGHTS = { 414: 736, 1440: 900 };

function playwright() {
  try {
    return require('@playwright/test');
  } catch {
    return require(path.join(OWN, '../VN-003/tools/node_modules/@playwright/test'));
  }
}

const SHEETS = ['snippets/scroll-row.liquid', 'sections/collection-tabs.liquid', 'blocks/_outfit.liquid',
  'sections/outfits.liquid', 'snippets/outfit-slide.liquid'];
const SETTINGS = ':root{--stf-layout-padding:16px;--stf-layout-gutter:16px;--stf-page-width:1600px;--stf-product-grid-gap:8px;'
  + '--stf-space-4:4px;--stf-space-8:8px;--stf-space-16:16px;--stf-space-20:20px;--stf-space-32:32px;--stf-space-64:64px;'
  + '--stf-size-24:24px;--stf-size-36:36px;--stf-size-44:44px;--stf-card-image-aspect-ratio:3/4}';
// The thumbnails of a set are small; without the real outfit-set they would fill the screen
const HARNESS = 'body{margin:0}outfit-set{display:flex;flex-wrap:wrap}outfit-set img{width:60px;height:60px}.card{width:100%;aspect-ratio:3/4}';
const APART = '.scroll-row .scroll-row__list{gap:3000px}';

function cssOf(root) {
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const sheets = SHEETS.map((file) => read(file).match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/)[1]);
  return [read('assets/base.css'), ...sheets].join('\n');
}

// ---- server ---------------------------------------------------------------------------------------------------------
const runs = new Map(); // run id -> { options, log, pending }
let runCount = 0;
const each = (count, make) => Array.from({ length: count }, (_, i) => make(i + 1)).join('');
const image = (run, id, sizes, extra = '') => {
  const url = (w) => `/img/${run}/${id}.svg?w=${w}`;
  return `<img data-id="${id}" alt="" src="${url(1100)}" srcset="${url(360)} 360w, ${url(750)} 750w, ${url(1100)} 1100w" sizes="${sizes}" ${extra}>`;
};

function row(classes, items, dots, id) {
  const arrow = (way) => `<button type="button" class="scroll-row__arrow scroll-row__arrow--${way}" data-row-${way} aria-label="${way} tab-row-name">${way[0]}</button>`;
  return `<scroll-row class="scroll-row scroll-row--over ${classes}" id="${id}"><div class="scroll-row__header"><div class="scroll-row__controls">${arrow('prev')}${arrow('next')}</div></div>`
    + `<ul class="scroll-row__list" role="list" data-row-list>${items}</ul>`
    + (dots ? '<div class="scroll-row__dots" role="group" aria-label="p" data-row-dots data-text-dot="[index]/[count]"></div>' : '')
    + '</scroll-row>';
}

// ids: t<tab>o<outfit>-<k>; k 0 is the large picture, 1..4 the products; "-hidden" and "-tpl" must never be asked for
function outfit(run, tab, n) {
  const small = [1, 2, 3, 4].map((k) => image(run, `t${tab}o${n}-${k}`, '60px', 'loading="lazy" width="60" height="60"')).join('');
  return `<div class="sn-outfit-slide"><div class="sn-outfit-slide__media">${image(run, `t${tab}o${n}-0`, '(min-width: 48em) 45vw, 75vw', 'class="sn-outfit-slide__image" loading="lazy" width="750" height="938"')}</div>`
    + `<div class="sn-outfit-slide__products"><outfit-set>${small}${image(run, `t${tab}o${n}-hidden`, '60px', 'loading="lazy" style="display:none"')}`
    + `<template>${image(run, `t${tab}o${n}-tpl`, '60px', 'loading="lazy"')}</template></outfit-set></div></div>`;
}

function outfits(run, counts) {
  const tabs = counts.map((_, i) => `<a class="s-outfits__tab" id="OutfitTab-${i + 1}" href="#Outfit-${i + 1}">Tab ${i + 1}</a>`).join('');
  const panels = counts.map((count, i) => {
    const tab = i + 1;
    const body = count > 1
      ? row('b-outfit__row', each(count, (n) => `<li class="scroll-row__item b-outfit__item">${outfit(run, tab, n)}</li>`), true, `OutfitRow-${tab}`)
      : outfit(run, tab, 1);
    return `<div class="b-outfit" data-section-tab-panel id="Outfit-${tab}">${body}</div>`;
  }).join('');
  return `<section-tabs class="s-outfits" data-tabs-src="/assets/product-tabs.js"><div class="s-outfits__tabs" role="group" aria-label="t" data-section-tabs>${tabs}</div><div class="s-outfits__panels">${panels}</div></section-tabs>`;
}

// ids: c<tab>p<card>; the "-tpl" one is the hover picture of the card, kept in a <template>
const card = (run, tab, n) => `<li class="scroll-row__item s-collection-tabs__item">${image(run, `c${tab}p${n}`, '45vw', 'class="card" loading="lazy" width="750" height="1000"')}`
  + `<template>${image(run, `c${tab}p${n}-tpl`, '45vw', 'loading="lazy"')}</template></li>`;

function collectionTabs(run, cards, count = 4) {
  const tabs = each(count, (i) => `<a class="b-collection-tab" id="CollTab-${i}" href="/collections/c${i}?run=${run}" data-collection-tab data-view-all="All ${i}"${i === 1 ? ' aria-current="true"' : ''}>Coll ${i}</a>`);
  const first = row('s-collection-tabs__row', each(cards, (n) => card(run, 1, n)), true, 'CollRow-1');
  return `<collection-tabs class="s-collection-tabs" data-tabs-src="/assets/product-tabs.js" data-limit="8" data-card-sizes="45vw" data-layout="carousel" data-scroll-row-src="/assets/scroll-row.js" data-product-card-src="/assets/stub.js" data-text-loading="loading" data-text-loaded="loaded" data-text-error="error" data-text-empty="empty">`
    + `<div class="s-collection-tabs__tabs" role="group" aria-label="c" data-collection-tabs-list>${tabs}</div>`
    + `<div class="s-collection-tabs__panels" data-collection-tabs-panels><div class="s-collection-tabs__panel" data-collection-tabs-panel>${first}</div></div>`
    + `<p role="status" data-collection-tabs-status></p>`
    + `<template data-collection-tabs-row>${row('s-collection-tabs__row', '', true, 'CollRow-t')}</template>`
    + `<template data-collection-tabs-message><p><span data-collection-tabs-message-text></span> <a data-collection-tabs-message-link></a></p></template></collection-tabs>`;
}

// A row in a closed dialog: nothing of it may be asked for by the script
const dialog = (run) => `<dialog id="d">${row('s-collection-tabs__row', each(4, (n) => `<li class="scroll-row__item">${image(run, `d${n}`, '60px', 'class="card" loading="lazy"')}</li>`), false, 'DialogRow')}</dialog>`;

function pageOf(run) {
  const { options } = runs.get(run);
  const spacer = `<div style="height:${options.real ? '120vh' : '3000px'}"></div>`;
  const hold = options.holdLoad ? `<img alt="" src="/img/${run}/hold.svg">` : '';
  const body = hold + spacer + collectionTabs(run, options.cards ?? 8, options.tabs) + (options.real ? '' : spacer) + outfits(run, options.outfits ?? [3, 3, 3]) + dialog(run) + '<div style="height:300vh"></div>';
  return `<!doctype html><html dir="${options.dir ?? 'ltr'}"><head><meta charset="utf-8"><link rel="icon" href="data:,"><style>${SETTINGS}${cssOf(options.root)}${HARNESS}${options.real ? '' : APART}</style></head><body>${body}`
    + ['scroll-row', 'section-tabs', 'collection-tabs'].map((name) => `<script type="module" src="/assets/${name}.js?run=${run}"></script>`).join('')
    + '</body></html>';
}

const svg = (w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}"><rect width="100%" height="100%" fill="#999"/></svg>`;

function serve(request, response) {
  const url = new URL(request.url, 'http://x');
  const reply = (status, type, body) => {
    response.writeHead(status, { 'content-type': type, 'cache-control': status === 200 ? 'max-age=600' : 'no-store' });
    response.end(body);
  };
  const [, kind, first, second] = url.pathname.split('/');
  if (kind === 'p') return reply(200, 'text/html; charset=utf-8', pageOf(Number(first)));
  if (kind === 'assets') {
    if (first === 'stub.js') return reply(200, 'text/javascript', 'export {};');
    // the scripts are those of the root of the run that asks; a module imported by a script has no run of its own
    const run = runs.get(Number(url.searchParams.get('run') ?? (request.headers.referer ?? '').match(/(?:\/p\/|run=)(\d+)/)?.[1]));
    return reply(200, 'text/javascript', fs.readFileSync(path.join(run?.options.root ?? ROOT, 'assets', first)));
  }
  const isImage = kind === 'img';
  const run = runs.get(Number(isImage ? first : url.searchParams.get('run')));
  if (!run) return reply(404, 'text/plain', '');
  const entry = { id: isImage ? second.replace('.svg', '') : first, w: url.searchParams.get('w') };
  const { options } = run;
  const delay = isImage ? options.delay?.(entry.id) ?? DELAY : options.cardsDelay ?? 100;
  setTimeout(() => {
    if (response.destroyed) return;
    if (isImage) return options.broken?.includes(entry.id) ? reply(404, 'text/plain', '') : reply(200, 'image/svg+xml', svg(Number(entry.w)));
    const status = options.cardStatus?.(entry.id) ?? 200;
    if (status !== 200) return reply(status, 'text/plain', '');
    const tab = Number(entry.id.slice(1));
    return reply(200, 'text/html; charset=utf-8', `<ul data-collection-tab-cards>${each(options.cards ?? 8, (n) => card(Number(url.searchParams.get('run')), tab, n))}</ul>`);
  }, delay);
}

// ---- page helpers ---------------------------------------------------------------------------------------------------
// Logged when the browser creates the request: the server sees it only when one of its six HTTP/1.1 connections is free,
// which a storefront (HTTP/2) does not do
function record(page, log) {
  const entries = new Map();
  page.on('request', (request) => {
    const url = new URL(request.url());
    const [, kind, first, second] = url.pathname.split('/');
    if (kind !== 'img' && kind !== 'collections') return;
    const isImage = kind === 'img';
    const entry = { id: isImage ? second.replace('.svg', '') : first, w: url.searchParams.get('w'), isImage, start: Date.now(), end: 0, aborted: false };
    entries.set(request, entry);
    log.push(entry);
  });
  const finish = (aborted) => (request) => {
    const entry = entries.get(request);
    if (entry) Object.assign(entry, { end: Date.now(), aborted });
  };
  page.on('requestfinished', finish(false));
  page.on('requestfailed', finish(true));
}
const results = new Map();
function check(code, ok, note) {
  const entry = results.get(code) || { pass: 0, fail: 0, notes: [] };
  results.set(code, entry);
  if (ok) entry.pass += 1;
  else {
    entry.fail += 1;
    entry.notes.push(note);
  }
}

// Counts the observers still observing and the window listeners not yet taken away
const PROBE = () => {
  const watching = new Set();
  const Native = window.IntersectionObserver;
  window.IntersectionObserver = class extends Native {
    observe(target) { watching.add(this); this.target = target; super.observe(target); }
    disconnect() { watching.delete(this); super.disconnect(); }
  };
  const signals = [];
  const add = window.addEventListener;
  window.addEventListener = function (type, listener, options) {
    if (options?.signal) signals.push({ type, signal: options.signal });
    return add.call(this, type, listener, options);
  };
  window.probe = () => ({ observers: watching.size, listeners: signals.filter(({ signal }) => !signal.aborted).length });
};
// Reads of a scroll position made by these scripts while the page is still loading: each one can force a layout.
// Not those of a ResizeObserver callback: it runs once layout is done, so a read there forces nothing
const READS = () => {
  window.earlyReads = [];
  let resizing = 0;
  window.ResizeObserver = class extends ResizeObserver {
    constructor(callback) {
      super((...args) => {
        resizing += 1;
        try {
          callback(...args);
        } finally {
          resizing -= 1;
        }
      });
    }
  };
  const wrap = (owner, name) => {
    const { get, ...rest } = Object.getOwnPropertyDescriptor(owner, name);
    Object.defineProperty(owner, name, { ...rest, get() {
      Error.stackTraceLimit = 40;
      const stack = document.readyState === 'complete' || resizing ? '' : new Error().stack;
      const from = stack.match(/(scroll-row|section-tabs)\.js[^\n]*/)?.[0];
      if (from) window.earlyReads.push(`${name} ${from}`);
      return get.call(this);
    } });
  };
  wrap(Object.getOwnPropertyDescriptor(window, 'scrollY') ? window : Window.prototype, 'scrollY');
  wrap(Element.prototype, 'scrollLeft');
};
const SAVE_DATA = () => Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true }) });

async function open(context, options) {
  const { browser, port, engine, width } = context;
  const run = ++runCount;
  runs.set(run, { options: { root: ROOT, ...options }, log: [] });
  const page = await browser.newPage({ viewport: { width, height: HEIGHTS[width] ?? 900 }, reducedMotion: options.motion ?? 'no-preference' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // a refused image or card request is the case itself, not an error of the script
  page.on('console', (message) => message.type() === 'error' && !/Failed to load resource|status of (404|429)/.test(message.text()) && errors.push(message.text()));
  const log = runs.get(run).log;
  record(page, log);
  await page.addInitScript(PROBE);
  if (options.saveData) await page.addInitScript(SAVE_DATA);
  if (options.countReads) await page.addInitScript(READS);
  await page.goto(`http://127.0.0.1:${port}/p/${run}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('collection-tabs[data-upgraded]') && document.querySelector('section-tabs[data-upgraded]') && customElements.get('scroll-row'));
  // the first frame of a new browser can take a second: nothing lazy starts before it
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const quiet = async (idle = Math.max(700, DELAY * 2)) => {
    let last = -1;
    let since = Date.now();
    const limit = Date.now() + 20000;
    while (Date.now() < limit) {
      const open = log.filter((e) => !e.end).length;
      if (log.length !== last || open) {
        last = log.length;
        since = Date.now();
      } else if (Date.now() - since >= idle) return;
      await page.waitForTimeout(50);
    }
  };
  const close = async () => {
    check('R0 no script or console error', !errors.length, `${engine} ${width} ${context.name}: ${errors.slice(0, 2).join(' | ')}`);
    await page.close();
  };
  return { page, log, quiet, close };
}

const scrollToSection = (page, selector) => page.evaluate((s) => {
  scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - 40, behavior: 'instant' });
}, selector);

// The row shows item `index` by `share` of the list width (1 = fully): snapping off, so a small share stays
const show = (page, selector, index, share = 1) => page.evaluate(([s, i, part]) => {
  const list = document.querySelector(s + ' [data-row-list]');
  list.style.scrollSnapType = 'none';
  const rtl = getComputedStyle(list).direction === 'rtl';
  const box = list.getBoundingClientRect();
  const own = list.children[i].getBoundingClientRect();
  const distance = rtl ? own.right - box.right : own.left - box.left;
  const hidden = (rtl ? -1 : 1) * (1 - part) * box.width;
  list.scrollTo({ left: list.scrollLeft + distance - hidden, behavior: 'instant' });
}, [selector, index, share]);

const images = (log) => log.filter((e) => e.isImage);
const asked = (log, pattern) => images(log).filter((e) => pattern.test(e.id));
const ids = (log, pattern) => [...new Set(asked(log, pattern).map((e) => e.id))].sort();
const startOf = (log, pattern) => Math.min(...asked(log, pattern).map((e) => e.start));
const endOf = (log, pattern) => Math.max(...asked(log, pattern).map((e) => e.end || Infinity));
// Every image of the outfit (the large one and four products), and each only after all of `before` had answered
const whole = (log, tab, n) => ids(log, new RegExp(`^t${tab}o${n}-\\d$`)).length === 5;
const after = (log, later, before) => asked(log, later).length > 0 && startOf(log, later) >= endOf(log, before) - 20;
const order = (log) => {
  const zero = Math.min(...log.map((e) => e.start));
  return images(log).filter((e) => /^t/.test(e.id) && /-0$/.test(e.id)).map((e) => `${e.id}@${e.start - zero}`).join(' ');
};

// ---- cases ----------------------------------------------------------------------------------------------------------
const PANEL = (tab) => `#Outfit-${tab}`;
const COLL = '.s-collection-tabs__panels > [data-collection-tabs-panel]:not([hidden])';

async function outfitOrder(context, options, label) {
  const { page, log, quiet, close } = await open(context, options);
  const where = `${context.engine} ${context.width} ${label}`;
  await scrollToSection(page, '.s-outfits');
  await quiet();
  check('N1 open tab: outfit 1 whole, then outfit 2', whole(log, 1, 1) && whole(log, 1, 2) && after(log, /^t1o2-\d$/, /^t1o1-\d$/), `${where} ${order(log)} o2 ${ids(log, /^t1o2-/)}`);
  check('N1 outfit 3 not asked for yet', !asked(log, /^t1o3-/).length, `${where} ${ids(log, /^t1o3-/)}`);
  check('N4 first picture of tab 2 after outfits 1 and 2', after(log, /^t2o1-0$/, /^t1o[12]-\d$/), `${where} ${order(log)}`);
  check('N4 only that one of tab 2, none of tab 3', ids(log, /^t[23]o/).join() === 't2o1-0', `${where} ${ids(log, /^t[23]o/)}`);
  if (context.print) console.log(`     ${where} order: ${order(log)}`);
  await show(page, PANEL(1), 1, 0.15);
  await quiet();
  check('N1 outfit 2 peeks: outfit 3 asked for', whole(log, 1, 3), `${where} ${ids(log, /^t1o3-/)}`);
  await page.locator('.s-outfits__tab').nth(1).click();
  await quiet();
  check('N1 tab 2: outfit 1, then 2, not 3', whole(log, 2, 1) && whole(log, 2, 2) && after(log, /^t2o2-\d$/, /^t2o1-\d$/) && !asked(log, /^t2o3-/).length, `${where} ${order(log)} o3 ${ids(log, /^t2o3-/)}`);
  check('N4 first picture of tab 3 after outfits 1 and 2 of tab 2', after(log, /^t3o1-0$/, /^t2o[12]-\d$/) && ids(log, /^t3o/).length === 1, `${where} ${order(log)} ${ids(log, /^t3o/)}`);
  if (context.print) console.log(`     ${where} order: ${order(log)}`);
  check('P1 no hidden or template image', !asked(log, /(hidden|tpl)$/).length, `${where} ${ids(log, /(hidden|tpl)$/)}`);
  const seen = images(log).map((e) => e.id);
  check('P1 every image asked for once, one width', seen.length === new Set(seen).size, `${where} ${seen.filter((id, i) => seen.indexOf(id) !== i).slice(0, 4)}`);
  await close();
}

// The cards in view and two more, from the first one on
async function cardsAhead(context, page, log, tab, label) {
  const want = await page.evaluate((s) => {
    const list = document.querySelector(s + ' [data-row-list]');
    const box = list.getBoundingClientRect();
    const showing = [...list.children].map((li) => li.getBoundingClientRect()).map((own) => Math.min(own.right, box.right) - Math.max(own.left, box.left) > 1);
    return Math.min(showing.lastIndexOf(true) + 3, list.children.length);
  }, COLL);
  const missing = Array.from({ length: want }, (_, i) => `c${tab}p${i + 1}`).filter((id) => !asked(log, new RegExp(`^${id}$`)).length);
  check('N2 two cards after the one showing', !missing.length, `${context.engine} ${context.width} ${label} tab ${tab}: missing ${missing}`);
}

async function newIn(context, options, label) {
  const { page, log, quiet, close } = await open(context, options);
  await scrollToSection(page, '.s-collection-tabs');
  await quiet();
  await cardsAhead(context, page, log, 1, label);
  for (const index of [2, 4]) {
    await show(page, COLL, index, 0.3);
    await quiet();
    await cardsAhead(context, page, log, 1, label);
  }
  await page.locator('.b-collection-tab').nth(1).click();
  await quiet();
  await cardsAhead(context, page, log, 2, label);
  await show(page, COLL, 3, 0.3);
  await quiet();
  await cardsAhead(context, page, log, 2, label);
  check('P1 no hover picture from a template', !asked(log, /tpl$/).length, `${context.engine} ${context.width} ${label} ${ids(log, /tpl$/)}`);
  await close();
}

const fetched = (log) => log.filter((e) => !e.isImage).map((e) => e.id);
const cardsShown = (page) => page.evaluate((s) => document.querySelectorAll(s + ' .scroll-row__item').length, COLL);

async function tabsAhead(context) {
  const where = `${context.engine} ${context.width}`;
  const press = async (page, quiet, n) => {
    await page.locator('.b-collection-tab').nth(n - 1).click();
    await quiet();
  };
  let { page, log, quiet, close } = await open(context, {});
  await scrollToSection(page, '.s-collection-tabs');
  await quiet();
  check('N3 near: the next tab only', fetched(log).join() === 'c2', `${where} ${fetched(log)}`);
  await press(page, quiet, 2);
  check('N3 tab 2: tab 3 ahead, tab 2 not asked again', fetched(log).join() === 'c2,c3', `${where} ${fetched(log)}`);
  await press(page, quiet, 3);
  check('N3 tab 3: tab 4 ahead', fetched(log).join() === 'c2,c3,c4', `${where} ${fetched(log)}`);
  await press(page, quiet, 4);
  check('N3 all loaded: nothing more', fetched(log).join() === 'c2,c3,c4' && await cardsShown(page) === 8, `${where} ${fetched(log)}`);
  await close();

  // the next tab is already asked for: nothing else in its place
  ({ page, log, quiet, close } = await open(context, {}));
  await scrollToSection(page, '.s-collection-tabs');
  await quiet();
  await press(page, quiet, 1);
  check('G1 next tab already asked for: no other one', fetched(log).join() === 'c2', `${where} ${fetched(log)}`);
  await close();

  // the last tab first: no next one, so the first tab neither loaded nor asked for
  ({ page, log, quiet, close } = await open(context, {}));
  await scrollToSection(page, '.s-collection-tabs');
  await quiet();
  await press(page, quiet, 4);
  check('G1 last tab, tab 2 already asked for: tab 3 ahead, once', fetched(log).join() === 'c2,c4,c3', `${where} ${fetched(log)}`);
  await press(page, quiet, 4);
  check('G1 same tab again: no further request', fetched(log).join() === 'c2,c4,c3', `${where} ${fetched(log)}`);
  await press(page, quiet, 2);
  await press(page, quiet, 3);
  check('G1 the tabs asked for ahead: no request when pressed', fetched(log).join() === 'c2,c4,c3' && await cardsShown(page) === 8, `${where} ${fetched(log)}`);
  await close();

  // several changes of tab while one request ahead is on its way: it is followed by one, which nothing drops
  ({ page, log, quiet, close } = await open(context, { tabs: 5, cardsDelay: 1500 }));
  await scrollToSection(page, '.s-collection-tabs');
  await asks(page, log, /^c1p1$/);
  await quiet(1800);
  await collTab(page, 2);
  await page.waitForTimeout(100);
  for (const n of [1, 2, 1]) await collTab(page, n);
  await quiet(1800);
  check('G1 changes of tab while one is on its way: none dropped', log.filter((e) => !e.isImage).every((e) => !e.aborted), `${where} ${JSON.stringify(log.filter((e) => !e.isImage).map((e) => [e.id, e.aborted]))}`);
  await close();

  // a request ahead still on its way is not dropped when another tab is picked
  ({ page, log, quiet, close } = await open(context, { cardsDelay: 1500 }));
  await scrollToSection(page, '.s-collection-tabs');
  await page.waitForTimeout(600);
  await page.locator('.b-collection-tab').nth(2).click();
  await quiet(1800);
  check('N3 the request ahead is not dropped', log.filter((e) => e.id === 'c2' && !e.isImage).every((e) => !e.aborted) && await cardsShown(page) === 8, `${where} ${JSON.stringify(log.filter((e) => !e.isImage).map((e) => [e.id, e.aborted]))}`);
  await close();

  for (const status of [429, 500]) {
    let calls = 0;
    ({ page, log, quiet, close } = await open(context, { cardStatus: (id) => (id === 'c2' && ++calls === 1 ? status : 200) }));
    await scrollToSection(page, '.s-collection-tabs');
    await quiet();
    const silent = await page.evaluate(() => !document.querySelector('collection-tabs [role="status"]').textContent && !document.querySelector('[data-collection-tabs-panel][data-state="error"]'));
    check(`N3 ${status} ahead: silent`, silent && fetched(log).join() === 'c2', `${where} ${fetched(log)}`);
    await press(page, quiet, 2);
    check(`N3 ${status} ahead: pressing the tab still loads`, await cardsShown(page) === 8, `${where} cards ${await cardsShown(page)}`);
    // throttled: nothing is asked ahead any more, the press is the only further request
    if (status === 429) check('G3 429: nothing more ahead after the press', fetched(log).join() === 'c2,c2', `${where} ${fetched(log)}`);
    await close();
  }
  ({ page, log, quiet, close } = await open(context, {}));
  let dropped = 0;
  await page.route(/collections\/c2/, (route) => (dropped++ ? route.continue() : route.abort()));
  await scrollToSection(page, '.s-collection-tabs');
  await quiet();
  await press(page, quiet, 2);
  check('N3 network error ahead: pressing the tab still loads', await cardsShown(page) === 8 && dropped === 2, `${where} tries ${dropped}`);
  await close();
}

// The same requests as the theme without the preload
async function sameAsBase(context) {
  const where = `${context.engine} ${context.width}`;
  const collect = async (options, act) => {
    const { page, log, quiet, close } = await open(context, options);
    await act(page, quiet);
    await quiet(1200);
    const out = [...log.map((e) => e.id)].sort().join();
    await close();
    return out;
  };
  const still = async () => {};
  const base = await collect({ root: BASE, real: true }, still);
  const now = await collect({ real: true }, still);
  check('P1 no scroll: no new request', now === base, `${where} new ${now} | base ${base}`);
  const scroll = async (page, quiet) => {
    await scrollToSection(page, '.s-collection-tabs');
    await quiet();
    await scrollToSection(page, '.s-outfits');
    await quiet();
    await show(page, PANEL(1), 1, 0.2);
  };
  const baseSaver = await collect({ root: BASE, saveData: true, real: true }, scroll);
  const nowSaver = await collect({ saveData: true, real: true }, scroll);
  check('P1 saveData: no request ahead', nowSaver === baseSaver, `${where} new ${nowSaver} | base ${baseSaver}`);
}

async function hardCases(context) {
  const where = `${context.engine} ${context.width}`;
  // two outfits swiped past before the first one is in
  let { page, log, quiet, close } = await open(context, { delay: () => 1200 });
  await scrollToSection(page, '.s-outfits');
  await page.waitForTimeout(250);
  await show(page, PANEL(1), 1);
  await page.waitForTimeout(100);
  await show(page, PANEL(1), 2);
  await page.waitForTimeout(400);
  check('X fast swipe: the outfit reached is asked for at once', whole(log, 1, 3), `${where} ${ids(log, /^t1o3-/)}`);
  await quiet();
  await close();

  // another tab picked while the open one is still loading
  ({ page, log, quiet, close } = await open(context, { delay: () => 1000 }));
  await scrollToSection(page, '.s-outfits');
  await page.waitForTimeout(300);
  await page.locator('.s-outfits__tab').nth(1).click();
  await quiet(1500);
  check('X tab change mid load: tab 2 in order, then one of tab 3', whole(log, 2, 2) && after(log, /^t2o2-\d$/, /^t2o1-\d$/) && after(log, /^t3o1-0$/, /^t2o[12]-\d$/) && ids(log, /^t3o/).length === 1, `${where} ${order(log)}`);
  await close();

  ({ page, log, quiet, close } = await open(context, { broken: ['t1o1-0', 't1o1-2'] }));
  const before = Date.now();
  await scrollToSection(page, '.s-outfits');
  await quiet();
  check('X broken images do not hold the next outfit', whole(log, 1, 2) && startOf(log, /^t1o2-/) - before < 3000 && asked(log, /^t2o1-0$/).length === 1, `${where} ${order(log)}`);
  await close();

  ({ page, log, quiet, close } = await open(context, { outfits: [1, 3], cards: 1 }));
  await scrollToSection(page, '.s-collection-tabs');
  await quiet();
  await scrollToSection(page, '.s-outfits');
  await quiet();
  check('X single item: its image, then the first of the next tab', asked(log, /^c1p1$/).length === 1 && after(log, /^t2o1-0$/, /^t1o1-\d$/) && ids(log, /^t2o/).length === 1, `${where} ${order(log)}`);
  await close();

  ({ page, log, quiet, close } = await open(context, {}));
  await scrollToSection(page, '.s-outfits');
  await quiet();
  check('X closed dialog: nothing of its row by the script', await page.evaluate(() => [...document.querySelectorAll('#d img')].every((img) => img.loading === 'lazy') && !document.querySelector('#DialogRow').hasAttribute('data-preloaded')), `${where} ${ids(log, /^d/)}`);
  await page.evaluate(() => document.querySelector('#d').showModal());
  await quiet();
  check('X dialog opened: its row loads', await page.evaluate(() => document.querySelector('#DialogRow').hasAttribute('data-preloaded')), where);
  await close();

  for (const [label, options] of [['rtl', { dir: 'rtl' }], ['reduced motion', { motion: 'reduce' }]]) {
    await outfitOrder(context, options, label);
    await newIn(context, options, label);
  }
}

async function lifecycle(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, {});
  const markup = () => page.evaluate(() => {
    window.kept = [...document.querySelectorAll('collection-tabs, section-tabs, dialog')];
    window.anchor = window.kept[0].previousElementSibling;
    window.kept.forEach((element) => {
      element.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
      element.remove();
    });
    return window.probe();
  });
  const removed = await markup();
  check('R1 removed: no observer, no window listener left', removed.observers === 0 && removed.listeners === 0, `${where} ${JSON.stringify(removed)}`);
  const count = log.length;
  await page.evaluate(() => scrollTo(0, 300));
  await page.waitForTimeout(600);
  check('R1 removed: a scroll asks for nothing', log.length === count, `${where} ${log.slice(count).map((e) => e.id)}`);
  await page.evaluate(() => window.anchor.after(...window.kept));
  await scrollToSection(page, '.s-outfits');
  await quiet();
  check('R1 put back: works again', whole(log, 1, 2) && asked(log, /^t2o1-0$/).length === 1, `${where} ${order(log)}`);
  // what a page kept by the browser gets
  await page.evaluate(() => {
    dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await show(page, PANEL(1), 1, 0.3);
  await quiet();
  check('R1 after pagehide and pageshow: rows still load ahead', whole(log, 1, 3), `${where} ${ids(log, /^t1o3-/)}`);
  await scrollToSection(page, '.s-collection-tabs');
  await page.locator('.b-collection-tab').nth(2).click();
  await quiet();
  check('R1 after pagehide and pageshow: tabs still load', await cardsShown(page) === 8, `${where} ${fetched(log)}`);
  await close();
}

// What a visitor gets with the real gaps, before and after: printed, not judged (it is the engine that decides most of it)
async function native(context) {
  for (const [label, root] of [['old', BASE], ['new', ROOT]]) {
    const { page, log, quiet, close } = await open(context, { root, real: true });
    await scrollToSection(page, '.s-outfits');
    await quiet(1500);
    const count = (n) => ids(log, new RegExp(`^t1o${n}-\\d$`)).length;
    console.log(`     ${context.engine} ${context.width} native ${label}: images asked for in outfits 1, 2, 3 = ${count(1)}, ${count(2)}, ${count(3)}; large ones ${order(log)}`);
    await close();
  }
}

const tab = (page, n) => page.locator('.s-outfits__tab').nth(n - 1).click();
const collTab = (page, n) => page.locator('.b-collection-tab').nth(n - 1).click();
const slow = (pattern) => (id) => (pattern.test(id) ? 1500 : DELAY);
const flagged = (page, selector) => page.evaluate((s) => document.querySelector(s).hasAttribute('data-preloaded'), selector);
const asks = async (page, log, pattern) => {
  const limit = Date.now() + 10000;
  while (!asked(log, pattern).length && Date.now() < limit) await page.waitForTimeout(20);
};

// Only the first picture of a tab never opened, whatever is done in the open one
async function oneAhead(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, {});
  const only = (step, isTabTwoOpen) => {
    const want = isTabTwoOpen ? 't3o1-0' : 't2o1-0';
    const got = ids(log, isTabTwoOpen ? /^t3o/ : /^t[23]o/).join();
    check('F1 a tab never opened: one picture only', got === want, `${where} ${step}: ${got}`);
  };
  await scrollToSection(page, '.s-outfits');
  await quiet();
  for (const index of [1, 2]) {
    await show(page, PANEL(1), index);
    await quiet();
    only(`swiped to outfit ${index + 1}`);
  }
  for (const again of [1, 2]) {
    await tab(page, 1);
    await quiet();
    only(`tab 1 pressed again ${again}`);
  }
  for (const n of [2, 1, 2, 1]) {
    await tab(page, n);
    await quiet();
    only(`then tab ${n}`, true);
  }
  await close();
}

// The row is hidden while it waits for its first images: it starts again when it shows
async function hiddenOutfits(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, { delay: slow(/^t1o1-/) });
  await scrollToSection(page, '.s-outfits');
  await asks(page, log, /^t1o1-0$/);
  await page.waitForTimeout(100);
  await tab(page, 2);
  await quiet(1800);
  check('F2 hidden row: not marked done without the next item', whole(log, 1, 2) || !(await flagged(page, '#OutfitRow-1')), `${where} ${ids(log, /^t1o2-/)}`);
  await tab(page, 1);
  await quiet();
  check('F2 outfits: back on the tab, outfit 2 asked for', whole(log, 1, 2) && await flagged(page, '#OutfitRow-1') && !asked(log, /^t1o3-/).length, `${where} o2 ${ids(log, /^t1o2-/)}`);
  await close();
}

async function hiddenNewIn(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, { delay: slow(/^c1p/) });
  await scrollToSection(page, '.s-collection-tabs');
  await asks(page, log, /^c1p1$/);
  await page.waitForTimeout(200);
  await collTab(page, 2);
  await quiet(1800);
  await collTab(page, 1);
  await quiet();
  await cardsAhead(context, page, log, 1, 'F2 back on the tab');
  check('F2 New In: back on the tab, row done', await flagged(page, '#CollRow-1'), where);
  await close();
}

async function hiddenDialog(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, { delay: slow(/^d1$/) });
  await scrollToSection(page, '.s-outfits');
  await quiet();
  await page.evaluate(() => document.querySelector('#d').showModal());
  await asks(page, log, /^d1$/);
  await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('#d').close());
  await quiet(1800);
  check('F2 closed dialog: not marked done', !(await flagged(page, '#DialogRow')), `${where} ${ids(log, /^d/)}`);
  await page.evaluate(() => document.querySelector('#d').showModal());
  await quiet();
  check('F2 dialog opened again: the two next asked for', await flagged(page, '#DialogRow') && ['d2', 'd3'].every((id) => asked(log, new RegExp(`^${id}$`)).length), `${where} ${ids(log, /^d/)}`);
  await close();
}

// Tabs flipped many times, a swipe while waiting and a broken picture, then the same on outfit 2
async function flips(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, { delay: slow(/^t1o[12]-/), broken: ['t1o1-2'] });
  await scrollToSection(page, '.s-outfits');
  await asks(page, log, /^t1o1-0$/);
  for (const n of [2, 1, 3, 1, 2]) await tab(page, n);
  await page.waitForTimeout(2000);
  await tab(page, 1);
  await quiet();
  check('F2 flips: outfit 2 asked for, row done', whole(log, 1, 2) && await flagged(page, '#OutfitRow-1'), `${where} ${ids(log, /^t1o2-/)}`);
  await show(page, PANEL(1), 1);
  await page.waitForTimeout(100);
  for (const n of [2, 1, 2]) await tab(page, n);
  await quiet(1800);
  await tab(page, 1);
  await quiet();
  check('F2 flips after a swipe: outfit 3 asked for', whole(log, 1, 3), `${where} ${ids(log, /^t1o3-/)}`);
  const seen = images(log).map((e) => e.id);
  check('P1 every image asked for once, one width', seen.length === new Set(seen).size, `${where} ${seen.filter((id, i) => seen.indexOf(id) !== i).slice(0, 4)}`);
  await close();
}

// A, then B still loading, then back to A: B was dropped, so it is asked for ahead again
async function backWhileLoading(context) {
  const where = `${context.engine} ${context.width}`;
  const { page, log, quiet, close } = await open(context, { cardsDelay: 1500 });
  const calls = () => log.filter((e) => !e.isImage);
  const list = () => JSON.stringify(calls().map((e) => [e.id, e.aborted]));
  await scrollToSection(page, '.s-collection-tabs');
  await asks(page, log, /^c1p1$/);
  await page.waitForTimeout(400);
  await collTab(page, 2);
  await page.waitForTimeout(200);
  await collTab(page, 1);
  await quiet(1800);
  check('F4 back on the tab shown: the next one asked for ahead', fetched(log).join() === 'c2,c2' && !calls()[1].aborted, `${where} ${list()}`);
  for (let i = 0; i < 3; i += 1) await collTab(page, 1);
  await quiet(1800);
  check('F4 pressed again: no further request', calls().length === 2, `${where} ${list()}`);
  check('F4 never two requests at once', calls().every((e, i) => !i || e.start >= calls()[i - 1].end - 20), `${where} ${list()}`);
  await collTab(page, 2);
  await quiet(1800);
  check('F4 tab 2 then shows its cards without asking again', await cardsShown(page) === 8 && fetched(log).filter((id) => id === 'c2').length === 2, `${where} ${list()}`);
  await close();
}

// No scroll position is read while the page is loading
async function earlyReads(context) {
  const { page, close } = await open(context, { countReads: true, holdLoad: true, delay: (id) => (id === 'hold' ? 2000 : DELAY), outfits: [3, 1] });
  const reads = await page.evaluate(() => window.earlyReads);
  check('F3 no scroll position read while loading', !reads.length, `${context.engine} ${context.width} ${reads.length} reads: ${reads.slice(0, 2).join(' | ')}`);
  await close();
}

const CASES = {
  oneAhead,
  hiddenOutfits,
  hiddenNewIn,
  hiddenDialog,
  flips,
  backWhileLoading,
  earlyReads,
  native,
  outfit: (context) => outfitOrder({ ...context, print: true }, {}, 'default'),
  newin: (context) => newIn(context, {}, 'default'),
  tabs: tabsAhead,
  base: sameAsBase,
  hard: hardCases,
  lifecycle,
};

(async () => {
  const pw = playwright();
  const server = http.createServer(serve);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  console.log(`root ${ROOT}\nbase ${BASE}`);
  for (const engine of ENGINES) {
    const browser = await pw[engine].launch();
    for (const width of WIDTHS) {
      for (const [name, run] of Object.entries(CASES)) {
        if (!name.includes(ONLY_CASE)) continue;
        // a case that cannot finish (the old theme never gets there) is a FAIL, not the end of the run
        await run({ browser, port, engine, width, name }).catch((error) => check(`X case ${name} finished`, false, `${engine} ${width} ${error.message.split('\n')[0]}`));
      }
      console.log('done', engine, width);
    }
    await browser.close();
  }
  server.close();
  let failed = 0;
  for (const [code, { pass, fail, notes }] of [...results].sort()) {
    failed += fail;
    console.log(`${fail ? 'FAIL' : 'PASS'} ${code}: ${pass} pass, ${fail} fail`);
    notes.slice(0, 3).forEach((note) => console.log('     ' + note.slice(0, 400)));
  }
  console.log('FAIL =', failed);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
