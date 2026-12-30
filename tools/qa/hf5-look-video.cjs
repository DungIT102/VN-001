/**
 * hf5-look-video.cjs: PRD-37 vòng 5, Task.V03 (tải sẵn và dùng lại video bộ đồ) và Task.K1 (product-form.js, HTML sản phẩm).
 * node tools/qa/hf5-look-video.cjs <chromium|chrome|firefox|webkit> [ca,…]
 *   Trang tĩnh (mặc định): máy chủ cục bộ, JS và CSS thật đọc từ THEME_DIR (mặc định ../VN-003-home10), video WebM ghi tại chỗ.
 *     Ca: reuse, early, other, step, step-load, again, resize, broken, late, retry, pick, swipe, reclose, save, motion, lifecycle, focus,
 *     k1-reuse, k1-stale, k1-fail, k1-gate, tg6-reuse, tg6-ahead, tg6-drop, tg6-loading (PRD-37 Task.G6: HTML sản phẩm),
 *     g6-cart, g6-refused, g6-show, g6-focus (vòng sửa 1 của Task.G6)
 *   Cửa hàng: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… (kênh chrome). Ca: speed, idle, bytes, k1-speed, focus (thêm axe).
 *     Không có QA_BASE thì bốn ca này chạy THỬ CÚ PHÁP trên trang tĩnh (in DRY, số đo không dùng được).
 *     Bản cũ của hai file JS lấy từ BASE_DIR (mặc định .state/base-1958d50a), trả qua page.route. QA_ROUNDS (mặc định 5).
 *     QA_PRELOAD=auto (speed, bytes): thử preload="auto" thay "metadata".
 * Không đặt ca: chạy mọi ca tĩnh. Mỗi dòng PASS | FAIL | SKIP (chưa kiểm). Cuối cùng FAIL=n; thoát 1 khi có FAIL, 2 lỗi môi trường.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const fs = require('fs');
const path = require('path');
const http = require('http');
const playwright = require('@playwright/test');

const BASE = process.env.QA_BASE || '';
const THEME = path.resolve(process.env.THEME_DIR || path.join(__dirname, '../../../VN-003-home10'));
const ROUNDS = Number(process.env.QA_ROUNDS) || 5;
const [engine = 'chromium', only = ''] = process.argv.slice(2);
const browserName = engine === 'chrome' ? 'chromium' : engine;
const launchOptions = engine === 'chrome' ? { channel: 'chrome' } : {};
// WebKit for Windows loads media but never decodes it: playback cannot be judged there
const canPlay = engine !== 'webkit';
const canTouch = engine !== 'firefox';
const WARM_LINE = 'warm(look, withNeighbours = true) {';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;
let checks = 0;
let current = '';
const check = (name, ok, data) => {
  checks += 1;
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${current} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}`);
};
const note = (kind, name, data) => console.log(`${kind} ${engine} ${current} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}`);

/* ---------- static fixture ---------- */
let video = null;
let origin = BASE;
const server = { log: [], rules: [], videoBytes: 0 };

const recordVideo = async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage();
    const base64 = await page.evaluate(async () => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 160, height: 200 });
      const context = canvas.getContext('2d');
      const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm;codecs=vp8' });
      const chunks = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.start();
      for (let i = 0; i < 50; i += 1) {
        context.fillStyle = `hsl(${i * 7} 80% 50%)`;
        context.fillRect(0, 0, 160, 200);
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      recorder.stop();
      await new Promise((resolve) => (recorder.onstop = resolve));
      return btoa(String.fromCharCode(...new Uint8Array(await new Blob(chunks).arrayBuffer())));
    });
    return Buffer.from(base64, 'base64');
  } finally { await browser.close(); }
};

const css = (file) => (fs.readFileSync(path.join(THEME, file), 'utf8').match(/\{%-? stylesheet -?%\}([\s\S]*?)\{%-? endstylesheet/) || [])[1] || '';
const PICTURE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='500'%3E%3Crect width='400' height='500' fill='%23999'/%3E%3C/svg%3E";
const player = (n) => `<video-player class="b-gallery-image__player" data-mode="auto"><video class="b-gallery-image__player-video" controls muted loop playsinline preload="none" aria-label="Look ${n}">
<source media="(max-width: 47.99em)" src="/media/v${n}s.webm" type="video/webm"><source src="/media/v${n}.webm" type="video/webm"></video>
<button type="button" class="b-gallery-image__toggle" data-video-toggle hidden aria-label="Pause" data-label-play="Play" data-label-pause="Pause">x</button>
<span class="visually-hidden" role="status" data-video-status data-label-loading="Loading video" data-label-error="Video error"></span></video-player>`;
const thumbs = (products) => (products.length < 2 ? '' : `<div class="b-gallery-image__thumbs" data-look-thumbs role="group" aria-label="Products">${products.map((p, i) =>
  `<button type="button" class="b-gallery-image__thumb" data-look-product data-product-url="/products/${p}" aria-current="${i === 0}" aria-label="Product ${p}">${p}</button>`).join('')}</div>`);
const look = (n, products, hasVideo) => {
  const isWindow = hasVideo || products.length > 1;
  // as blocks/_gallery-image.liquid: the cover lies under the video
  const cover = `<img class="b-gallery-image__look-image b-gallery-image__look-cover" alt="" src="${PICTURE}">`;
  const media = hasVideo ? cover + player(n) : `<img class="b-gallery-image__look-image" alt="Look ${n}" src="${PICTURE}">`;
  return `<li class="b-gallery-image" data-look data-n="${n}"><a class="b-gallery-image__link" href="/products/${products[0]}"${isWindow ? ' data-look-open' : ''}><img class="b-gallery-image__image" alt="" src="${PICTURE}">
<span class="visually-hidden">Shop look ${n}</span></a>${isWindow ? `<template data-look-template><div class="b-gallery-image__look-media" data-look-media>${media}</div>${thumbs(products)}</template>` : ''}</li>`;
};
const gallery = (id, second = ['a', 'b']) => `<shoppable-gallery id="${id}" class="s-shoppable-gallery" data-look-view-src="/assets/look-view.js" data-product-form-src="/assets/product-form.js" data-product-card-src="/assets/product-card.js" data-video-player-src="/assets/video-player.js">
<ul class="s-shoppable-gallery__grid" role="list">${look(1, ['z'], false)}${look(2, second, true)}${look(3, ['c', 'd'], false)}${look(4, ['e'], true)}</ul>
<dialog id="LookView-${id}" class="overlay-dialog overlay-dialog--modal s-shoppable-gallery__dialog" aria-label="Look" data-overlay-dialog><div class="overlay-dialog__panel"><div class="overlay-dialog__header"><button type="button" class="overlay-dialog__close" command="close" commandfor="LookView-${id}" aria-label="Close">x</button></div>
<div class="overlay-dialog__body" tabindex="0"><div class="s-shoppable-gallery__look"><div class="s-shoppable-gallery__look-media"><div class="s-shoppable-gallery__media-slot" data-look-slot="media"></div>
<div class="s-shoppable-gallery__steps"><button type="button" data-look-step="-1" aria-label="Previous">p</button><button type="button" data-look-step="1" aria-label="Next">n</button></div></div>
<div class="s-shoppable-gallery__look-info"><div data-look-slot="thumbs"></div><div class="s-shoppable-gallery__product" data-look-product-content></div></div></div>
<p class="s-shoppable-gallery__status" role="status" data-look-status data-loading="Loading" data-error="Error" data-adding="Adding" data-added="Added" data-failed="Failed" data-position="Look [index] of [count]"></p></div></div></dialog></shoppable-gallery>`;
// ?cols=2: from 48em the four looks wrap into two rows (the knob a section prints)
const columns = (query) => (query.get('cols') ? `.s-shoppable-gallery{--stf-s-shoppable-gallery-columns:${Number(query.get('cols'))}}` : '');
const fixture = (query) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>qa</title>
<style>body{margin:0}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}ul{margin:0;padding:0;list-style:none}${css('sections/shoppable-gallery.liquid')}${css('blocks/_gallery-image.liquid')}${columns(query)}</style>
<script type="module" src="/assets/shoppable-gallery.js"></script><script src="/assets/overlay-dialog.js" defer></script></head><body>
<div data-spacer style="height:${Number(query.get('spacer') ?? 2600)}px"></div>${gallery('g1', query.get('many') ? ['a', 'b', 'f'] : undefined)}
${query.get('two') ? `<div style="height:3000px"></div>${gallery('g2')}` : ''}<div style="height:2400px"></div></body></html>`;
const productSection = (handle, sectionId) => {
  const form = `<form data-product-form action="/cart/add" method="post"><input type="hidden" name="id" value="1"><button type="submit" name="add">Add to cart</button></form>`;
  return sectionId === 'quick-view'
    ? `<div><div><h2 id="QuickViewTitle-1">Product ${handle} wide</h2>${form}</div></div>`
    : `<div data-look-product-info><h3>Product ${handle} phone</h3>${form}</div>`;
};

const sendVideo = (request, response) => {
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range || '');
  const head = { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
  const from = range ? +range[1] : 0;
  const to = range?.[2] ? Math.min(+range[2], video.length - 1) : video.length - 1;
  server.videoBytes += to - from + 1; // offered: a dropped element may not take all of it
  if (!range) return response.writeHead(200, { ...head, 'content-length': video.length }).end(video);
  return response.writeHead(206, { ...head, 'content-length': to - from + 1, 'content-range': `bytes ${from}-${to}/${video.length}` }).end(video.subarray(from, to + 1));
};

// a case sets server.rules: { match: RegExp on the URL, delay, status, drop, times }
const serve = async (request, response) => {
  const url = new URL(request.url, 'http://x');
  server.log.push(request.url);
  // product HTML requests open at the same time
  if (url.searchParams.has('section_id')) {
    server.open = (server.open || 0) + 1;
    server.mostOpen = Math.max(server.mostOpen || 0, server.open);
    response.once('close', () => (server.open -= 1));
  }
  const rule = server.rules.find((one) => one.match.test(request.url) && one.times !== 0);
  if (rule) {
    if (rule.times) rule.times -= 1;
    if (rule.delay) await sleep(rule.delay);
    if (rule.drop) return response.destroy();
    if (rule.status) return response.writeHead(rule.status, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('no ' + 'x'.repeat(rule.size || 2000));
  }
  const send = (type, body) => response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
  if (url.pathname.startsWith('/assets/')) return send('text/javascript', fs.readFileSync(path.join(THEME, url.pathname)));
  if (url.pathname.startsWith('/media/')) return sendVideo(request, response);
  if (url.searchParams.has('section_id')) return send('text/html', productSection(url.pathname.split('/').pop(), url.searchParams.get('section_id')));
  if (url.pathname === '/') return send('text/html', fixture(url.searchParams));
  return send('text/html', `<!doctype html><title>${url.pathname}</title><p>page ${url.pathname}</p>`);
};

/* ---------- harness of the static cases ---------- */
const spy = () => {
  window.qa = { loaded: [], listeners: [], observers: [], said: [] };
  const load = HTMLMediaElement.prototype.load;
  HTMLMediaElement.prototype.load = function () {
    if (this.querySelector('source')) {
      window.qa.loaded.push(this);
      this.qaLoads = (this.qaLoads || 0) + 1;
      this.qaLoadedHere = this.ownerDocument === document; // not in the inert document of a <template>
    }
    return load.call(this);
  };
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (options?.signal) window.qa.listeners.push({ type, target: this, signal: options.signal });
    return add.call(this, type, listener, options);
  };
  const Observer = window.IntersectionObserver;
  window.IntersectionObserver = class extends Observer {
    constructor(callback, options) {
      super(callback, options);
      // the gallery's two: the gate (a margin in px) and the exposure (many thresholds)
      this.entry = { isOfGallery: (options?.rootMargin || '').includes('px 0px') || options?.threshold?.length > 2, isOff: false };
      window.qa.observers.push(this.entry);
    }
    disconnect() { this.entry.isOff = true; super.disconnect(); }
  };
  document.addEventListener('DOMContentLoaded', () => new MutationObserver((records) => records.forEach((record) => {
    const element = record.target.nodeType === 1 ? record.target : record.target.parentElement;
    if (element?.matches('[data-look-status]') && element.textContent) window.qa.said.push(element.textContent);
  })).observe(document.body, { subtree: true, childList: true, characterData: true }));
};
const saveData = () => Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true }) });

const withPage = async ({ width = 375, query = '', init = [], reducedMotion = 'no-preference', routes = [], rules = [], waitUntil = 'load' } = {}, run) => {
  const browser = await playwright[browserName].launch(launchOptions);
  try {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 812 : 900 }, reducedMotion, ...(width < 768 && canTouch ? { hasTouch: true } : {}) });
    await context.addInitScript(spy);
    for (const script of init) await context.addInitScript(script);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const consoleErrors = [];
    page.on('console', (message) => message.type() === 'error' && consoleErrors.push(message.text()));
    for (const [match, handler] of routes) await page.route(match, handler);
    server.log = [];
    server.videoBytes = 0;
    server.rules = rules;
    await page.goto(origin + '/' + query, { waitUntil });
    await run(page, errors, consoleErrors);
  } finally {
    server.rules = [];
    await browser.close();
  }
};
const count = (pattern) => server.log.filter((url) => pattern.test(url)).length;
const VIDEO = /\/media\//;
const HTML = /section_id=(quick-view|look-product)/;
const until = async (test, ms = 6000) => {
  const end = Date.now() + ms;
  let value = await test();
  while (!value && Date.now() < end) {
    await sleep(50);
    value = await test();
  }
  return value;
};
const link = (page, n, id = 'g1') => page.locator(`#${id} [data-n="${n}"] [data-look-open]`);
const near = (page, id = 'g1') => page.evaluate((id) => document.querySelector('#' + id).scrollIntoView({ block: 'center', behavior: 'instant' }), id);
const dwell = async (page, ms = 1500) => {
  await near(page);
  await sleep(ms);
};
const press = (page, locator, width) => (width < 768 && canTouch ? locator.tap() : locator.click());
const opened = (page, id = 'g1') => page.waitForFunction((id) => document.querySelector(`#${id} dialog[open] [data-product-form]`), id, { timeout: 8000 }).then(() => true, () => false);
const windowState = (page, id = 'g1') => page.evaluate((id) => {
  const dialog = document.querySelector(`#${id} dialog`);
  const element = dialog.querySelector('[data-look-slot="media"] video');
  return {
    open: dialog.open, dialogs: document.querySelectorAll('dialog[open]').length,
    title: dialog.querySelector('[data-look-product-content] h2, [data-look-product-content] h3')?.textContent || '',
    src: element?.currentSrc.split('/').pop() || '', muted: element?.muted, paused: element?.paused, controls: element?.controls,
    early: element ? window.qa.loaded.slice(0, window.qa.beforePress ?? 0).includes(element) : false,
    toggle: dialog.querySelector('[data-video-toggle]:not([hidden])')?.getAttribute('aria-label') || '',
  };
}, id);
const markPress = (page) => page.evaluate(() => { window.qa.beforePress = window.qa.loaded.length; });
const playing = (page, id = 'g1') => (canPlay
  ? page.waitForFunction((id) => { const v = document.querySelector(`#${id} dialog[open] video`); return v && !v.paused && v.currentTime > 0; }, id, { timeout: 8000 }).then(() => true, () => false)
  : sleep(500).then(() => true));
const closeWindow = async (page) => {
  await page.keyboard.press('Escape');
  await until(() => page.evaluate(() => !document.querySelector('dialog[open]')));
};
// the video that must be in the window: the right file and, where the engine decodes, running
const shows = async (page, file, name, id = 'g1') => {
  await opened(page, id);
  const isPlaying = await playing(page, id);
  const state = await windowState(page, id);
  check(name, state.open && state.dialogs === 1 && state.src === file && isPlaying, { src: state.src, dialogs: state.dialogs, isPlaying, title: state.title });
  return state;
};
// also where the engine decodes nothing: the element in the window is a working <video-player>
const upgraded = async (page, name, id = 'g1') => {
  const read = () => page.evaluate((id) => {
    const player = document.querySelector(`#${id} dialog[open] video-player`);
    const video = player?.querySelector('video');
    const toggle = player?.querySelector('[data-video-toggle]');
    return { defined: !!player?.matches(':defined'), state: player?.dataset.state || '', button: !!toggle && !toggle.hidden, controls: !!video?.controls };
  }, id);
  const isDone = await until(async () => { const s = await read(); return s.defined && !!s.state && s.button && !s.controls; }, 5000);
  check(name, !!isDone, await read());
};

/* ---------- V03, static ---------- */
const cases = {};

cases.reuse = async () => {
  for (const width of [375, 1440]) {
    await withPage({ width }, async (page, errors) => {
      await dwell(page, 3000);
      const file = width < 768 ? 'v2s.webm' : 'v2.webm';
      const before = [...new Set(server.log.filter((url) => VIDEO.test(url)))];
      check(`${width} one video asked for before the press`, before.length === 1 && before[0] === '/media/' + file, before);
      await markPress(page);
      await press(page, link(page, 2), width);
      const state = await shows(page, file, `${width} the window plays the right file`);
      check(`${width} the <video> is the element made ready`, state.early, { early: state.early });
      await upgraded(page, `${width} <video-player> is upgraded`);
      if (canPlay) check(`${width} muted, with a pause button`, state.muted === true && !state.paused && state.toggle === 'Pause', state);
      else note('SKIP', `${width} muted playback and button name: this engine decodes no video`);
      check(`${width} no page error`, !errors.length, errors);
    });
  }
};

cases.early = async () => {
  await withPage({}, async (page, errors) => {
    await near(page);
    await press(page, link(page, 2), 375);
    await shows(page, 'v2s.webm', 'press at once after the scroll: one window, its video');
    check('no page error', !errors.length, errors);
  });
  // the file of the gallery comes late: a scroll made before it ran still counts
  const late = [[/shoppable-gallery\.js/, async (route) => { await sleep(1500); await route.continue(); }]];
  await withPage({ routes: late, waitUntil: 'commit' }, async (page) => {
    await page.waitForSelector('#g1 [data-n="2"]', { state: 'attached' });
    await near(page);
    const isAsked = await until(() => count(VIDEO) > 0, 8000);
    check('scrolled before the script: the video is still asked for', !!isAsked, server.log);
  });
};

cases.other = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await markPress(page);
    await link(page, 4).evaluate((element) => element.click());
    await shows(page, 'v4s.webm', 'another look than the prepared one');
    const left = await page.evaluate(() => window.qa.loaded.slice(0, window.qa.beforePress).map((v) => [v.querySelectorAll('source').length, v.isConnected]));
    check('the unused element lost its sources', left.length > 0 && left.every(([sources, isConnected]) => !sources && !isConnected), left);
    check('no page error', !errors.length, errors);
  });
};

cases.step = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await press(page, link(page, 2), 375);
    await shows(page, 'v2s.webm', 'open look 2');
    const next = page.locator('#g1 [data-look-step="1"]');
    await next.click();
    await next.click();
    await shows(page, 'v4s.webm', 'two steps on: look 4');
    const previous = page.locator('#g1 [data-look-step="-1"]');
    await previous.click();
    await previous.click();
    await shows(page, 'v2s.webm', 'two steps back: look 2 again');
    check('no page error', !errors.length, errors);
  });
};

/* G5: a look without an element made ready (next, previous, a direct press on another look): its <video> has picked its
   source in the inert document of the <template>, so it has to be told to load() here, once. */
const builtNow = async (page, file, name) => {
  await shows(page, file, `${name}: the video runs`);
  const state = await page.evaluate(() => {
    const element = document.querySelector('#g1 dialog[open] [data-look-slot="media"] video');
    return { loads: element?.qaLoads || 0, isHere: element?.qaLoadedHere === true, networkState: element?.networkState };
  });
  state.requests = count(new RegExp('/media/' + file));
  check(`${name}: load() once in this document, a source picked, one request at most`, state.loads === 1 && state.isHere && state.networkState !== 3 && state.requests <= 1, state);
};

cases['step-load'] = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await press(page, link(page, 2), 375);
    await shows(page, 'v2s.webm', 'open look 2, made ready ahead');
    const step = (by) => page.locator(`#g1 [data-look-step="${by}"]`).click();
    server.log = [];
    await step(1);
    await step(1);
    await builtNow(page, 'v4s.webm', 'next to look 4');
    server.log = [];
    await step(-1);
    await step(-1);
    await builtNow(page, 'v2s.webm', 'previous to look 2');
    check('no page error', !errors.length, errors);
  });
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await link(page, 4).evaluate((element) => element.click());
    await builtNow(page, 'v4s.webm', 'direct press on a look not made ready');
    check('no page error', !errors.length, errors);
  });
  // no more than the play() that follows asks for: preload stays as the server printed it
  for (const [name, options] of [['reduced motion', { reducedMotion: 'reduce' }], ['data saver', { init: [saveData] }]]) {
    await withPage(options, async (page, errors) => {
      await dwell(page);
      await link(page, 4).evaluate((element) => element.click());
      await opened(page);
      await sleep(1500);
      const preload = await page.evaluate(() => document.querySelector('#g1 dialog[open] video').preload);
      note('NUMBERS', `${name}: after the press`, { preload, requests: count(VIDEO) });
      check(`${name}: preload stays "none"`, preload === 'none', preload);
      // held under reduced motion: the press of the button starts it
      if (options.reducedMotion) await page.locator('#g1 dialog[open] [data-video-toggle]').click();
      check(`${name}: the video runs`, await playing(page), await windowState(page));
      check(`${name}: no page error`, !errors.length, errors);
    });
  }
};

cases.again = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await press(page, link(page, 2), 375);
    await shows(page, 'v2s.webm', 'first opening');
    await closeWindow(page);
    await press(page, link(page, 2), 375);
    await shows(page, 'v2s.webm', 'closed and opened again');
    check('no page error', !errors.length, errors);
  });
};

cases.resize = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await page.setViewportSize({ width: 900, height: 812 });
    await sleep(800);
    await markPress(page);
    await link(page, 2).click();
    const state = await shows(page, 'v2.webm', 'across 48em before the press: the wide file');
    check('the element of the new width was made ready', state.early, state);
    await page.setViewportSize({ width: 375, height: 812 });
    await until(() => page.evaluate(() => document.querySelector('#g1 [data-look-product-content] h3')));
    const after = await windowState(page);
    check('across 48em while open: the phone column', after.title === 'Product a phone' && after.dialogs === 1, after);
    check('no page error', !errors.length, errors);
  });
};

cases.broken = async () => {
  await withPage({ rules: [{ match: /look-view\.js/, status: 404 }] }, async (page) => {
    await dwell(page);
    await link(page, 2).evaluate((element) => element.click());
    const isThere = await page.waitForURL(/\/products\/a$/, { timeout: 8000 }).then(() => true, () => false);
    check('look-view.js fails: the press leads to the product', isThere, page.url());
  });
  await withPage({ rules: [{ match: /video-player\.js/, status: 404 }] }, async (page, errors) => {
    await dwell(page);
    await link(page, 2).evaluate((element) => element.click());
    await opened(page);
    const state = await windowState(page);
    check('video-player.js fails: the window keeps the native controls', state.open && state.controls === true && state.src === 'v2s.webm', state);
    check('no page error', !errors.length, errors);
  });
  // the file is missing until the press: both <source>s, and the tries an engine makes by itself
  await withPage({ rules: [{ match: /\/media\/v2/, status: 404 }] }, async (page, errors) => {
    await dwell(page, 3000);
    await markPress(page);
    const early = await page.evaluate(() => ({
      said: window.qa.said.slice(), marked: document.querySelectorAll('video-player[data-error]').length,
      broken: window.qa.loaded.map((v) => v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || !!v.error),
      states: window.qa.loaded.map((v) => [v.networkState, v.readyState, v.error?.code || 0, v.currentSrc.split('/').pop()]),
    }));
    early.requests = server.log.filter((url) => VIDEO.test(url));
    check('the fetch ahead failed, and nothing is said before the press', early.broken.length > 0 && early.broken.every(Boolean) && !early.said.length && !early.marked, early);
    server.rules = [];
    await link(page, 2).evaluate((element) => element.click());
    const state = await shows(page, 'v2s.webm', 'the video fetched ahead failed: a fresh element plays');
    check('the broken element is not the one in the window', !state.early, state);
    await upgraded(page, 'the fresh <video-player> is upgraded');
    check('no page error', !errors.length, errors);
  });
};

// LƯU Ý 1 of V03: the elements are made ready before video-player.js has defined <video-player>
cases.late = async () => {
  const slow = [[/video-player\.js/, async (route) => { await sleep(2500); await route.continue(); }]];
  await withPage({ routes: slow }, async (page, errors) => {
    await near(page);
    await until(() => count(VIDEO) > 0, 4000);
    const isDefined = await page.evaluate(() => !!customElements.get('video-player'));
    await markPress(page);
    await press(page, link(page, 2), 375);
    const state = await shows(page, 'v2s.webm', 'video-player.js comes late: one window, its video');
    check('the element was made ready before the definition', !isDefined && state.early, { isDefined, early: state.early });
    await upgraded(page, 'late definition: <video-player> is upgraded');
    check('no page error', !errors.length, errors);
  });
};

/* F1: an import asked ahead fails ONCE; the press must still open the window. A browser may keep a failed import. */
const failOnce = (name, fault, seen) => [new RegExp(name.replace('.', '\\.')), async (route) => {
  seen.requests.push(route.request().url().split('/assets/')[1]);
  if (seen.requests.length > 1) return route.continue();
  if (seen.delay) await sleep(seen.delay);
  return fault === 'drop' ? route.abort() : route.fulfill({ status: 404, contentType: 'text/plain', body: 'no' });
}];
const retried = async (name, fault, { delay = 0, width = 375 } = {}) => {
  const seen = { requests: [], delay };
  const label = `${name} ${fault === 'drop' ? 'offline' : '404'} once${delay ? ', still in flight' : ''}`;
  await withPage({ width, routes: [failOnce(name, fault, seen)] }, async (page, errors) => {
    if (delay) await near(page);
    else await dwell(page);
    const asked = await until(() => seen.requests.length, 4000);
    if (!delay) await sleep(300);
    await press(page, link(page, 2), width);
    const isOpen = await opened(page);
    check(`${label}: the window opens with its form`, !!asked && isOpen && new URL(page.url()).pathname === '/', { url: page.url(), requests: seen.requests });
    check(`${label}: no page error`, !errors.length, errors);
  });
};

cases.retry = async () => {
  for (const name of ['look-view.js', 'product-form.js']) {
    for (const fault of ['404', 'drop']) await retried(name, fault);
  }
  await retried('look-view.js', '404', { delay: 1500 });
  // video-player.js: the window must still end with a working player
  const seen = { requests: [] };
  await withPage({ routes: [failOnce('video-player.js', 'drop', seen)] }, async (page, errors) => {
    await dwell(page);
    await press(page, link(page, 2), 375);
    await opened(page);
    await upgraded(page, 'video-player.js offline once: <video-player> is upgraded');
    check('video-player.js offline once: no page error', !errors.length, errors);
  });
  // product-card.js is first imported by the press itself
  const card = { requests: [] };
  await withPage({ routes: [failOnce('product-card.js', '404', card)] }, async (page, errors) => {
    await dwell(page);
    await press(page, link(page, 2), 375);
    await opened(page);
    const has = await until(() => page.evaluate(() => !!window.productCardQuickAdd), 4000);
    check('product-card.js 404 once: window.productCardQuickAdd is there', !!has, card.requests);
    // the same file under its own URL afterwards: the guard keeps one copy
    const isSame = await page.evaluate(async () => {
      const first = window.productCardQuickAdd;
      await import('/assets/product-card.js');
      return !!first && window.productCardQuickAdd === first;
    });
    check('the same module under two URLs does not replace the shared object', isSame);
    check('product-card.js 404 once: no page error', !errors.length, errors);
  });
  // the network stays broken: as before, the product page
  await withPage({ rules: [{ match: /product-form\.js/, status: 404 }] }, async (page) => {
    await dwell(page);
    await link(page, 2).evaluate((element) => element.click());
    const isThere = await page.waitForURL(/\/products\/a$/, { timeout: 8000 }).then(() => true, () => false);
    check('product-form.js always fails: the press leads to the product', isThere, page.url());
  });
};

/* F2: the look showing most of itself in the window, not the first one within the margin */
const loadedFiles = () => [...new Set(server.log.filter((url) => VIDEO.test(url)))].map((url) => url.split('/').pop());
cases.pick = async () => {
  await withPage({ width: 1440, query: '?cols=2' }, async (page, errors) => {
    // two rows of 900px: the first shows a fifth of itself, the second the rest
    const rows = await page.evaluate(() => {
      const [first, second] = [2, 4].map((n) => document.querySelector(`#g1 [data-n="${n}"]`));
      const top = first.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + first.offsetHeight * 0.8, behavior: 'instant' });
      return [first.offsetHeight, second.getBoundingClientRect().top - first.getBoundingClientRect().top];
    });
    check('the grid has two rows', rows[0] > 0 && rows[1] > rows[0] - 2, rows);
    await sleep(1500);
    check('look 4 shows most: only its video is asked for', JSON.stringify(loadedFiles()) === '["v4.webm"]', loadedFiles());
    await page.evaluate(() => scrollBy({ top: -scrollY + document.querySelector('#g1').offsetTop, behavior: 'instant' }));
    await until(() => loadedFiles().length > 1, 6000);
    check('back to the first row: the video of look 2', loadedFiles().join() === 'v4.webm,v2.webm', loadedFiles());
    check('no page error', !errors.length, errors);
  });
  await withPage({ width: 375 }, async (page, errors) => {
    await page.evaluate(() => {
      const gallery = document.querySelector('#g1');
      const track = gallery.querySelector('ul');
      track.scrollLeft = track.scrollWidth;
      gallery.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    await sleep(1500);
    check('375, the row swiped to its end: only the video of look 4', JSON.stringify(loadedFiles()) === '["v4s.webm"]', loadedFiles());
    check('no page error', !errors.length, errors);
  });
};

// the row below 48em, moved five times between look 4 and look 2
const swipes = (page, pause) => page.evaluate(async (pause) => {
  const track = document.querySelector('#g1 ul');
  track.style.scrollSnapType = 'none';
  for (const n of Array.from({ length: 5 }, () => [4, 2]).flat()) {
    const card = track.querySelector(`[data-n="${n}"]`);
    track.scrollLeft += card.getBoundingClientRect().left - track.getBoundingClientRect().left;
    await new Promise((resolve) => setTimeout(resolve, pause));
  }
}, pause);

/* F3: five swipes there and back. 100 ms apart is one gesture after another, 600 ms lets each one settle. */
cases.swipe = async () => {
  for (const pause of [100, 600]) {
    await withPage({}, async (page, errors) => {
      await dwell(page);
      const loadsNow = () => page.evaluate(() => window.qa.loaded.length);
      const before = { loads: await loadsNow(), requests: count(VIDEO), bytes: server.videoBytes };
      // timed in the page: the round trip to the test must not stretch a pause
      await swipes(page, pause);
      await sleep(1000);
      // loads: a new load() of a file; a browser may answer some from its own media cache
      const numbers = { loads: (await loadsNow()) - before.loads, requests: count(VIDEO) - before.requests, bytes: server.videoBytes - before.bytes, oneVideoKB: Math.round(video.length / 1024) };
      if (pause < 200) check(`5 swipes 2 <-> 4, ${pause} ms apart: nothing loaded again`, numbers.loads === 0, numbers);
      // each swipe settles: without a new load the fake swipe changed no look and the case above proves nothing
      else check(`5 swipes 2 <-> 4, ${pause} ms apart: the video follows the look`, numbers.loads > 0, numbers);
      await markPress(page);
      await link(page, 2).evaluate((element) => element.click());
      const state = await shows(page, 'v2s.webm', `${pause} ms: then look 2 opens`);
      check(`${pause} ms: its element had been made ready`, state.early, state);
      check(`${pause} ms: no page error`, !errors.length, errors);
    });
  }
};

// the files of the elements made ready and not taken: detached, with a source
const waitingFiles = (page) => page.evaluate(() => [...new Set(window.qa.loaded)]
  .filter((v) => !v.isConnected && v.querySelector('source')).map((v) => v.currentSrc.split('/').pop()));
const setHidden = (page, isHidden) => page.evaluate((isHidden) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
  document.dispatchEvent(new Event('visibilitychange'));
}, isHidden);
// while the window is open the element is dropped and no other can be made
const CHANGES_WHILE_OPEN = {
  'across 48em while open': { file: 'v2.webm', act: (page) => page.setViewportSize({ width: 900, height: 812 }) },
  'tab hidden and shown while open': { file: 'v2s.webm', act: async (page) => { await setHidden(page, true); await setHidden(page, false); } },
};

/* F3: a window opened before anything was ready, closed again: the look showing is made ready then */
cases.reclose = async () => {
  await withPage({}, async (page, errors) => {
    // near and pressed in the same task: the press comes before any video is made ready
    await link(page, 2).evaluate((element) => {
      element.closest('shoppable-gallery').scrollIntoView({ block: 'center', behavior: 'instant' });
      element.click();
    });
    await opened(page);
    await sleep(800);
    const during = await waitingFiles(page);
    await closeWindow(page);
    await sleep(1200);
    const after = await waitingFiles(page);
    check('opened before anything was ready; after closing, one element is', !during.length && after.length === 1, { during, after });
    check('no page error', !errors.length, errors);
  });
  for (const [name, { file, act }] of Object.entries(CHANGES_WHILE_OPEN)) {
    await withPage({}, async (page, errors) => {
      await dwell(page);
      await press(page, link(page, 2), 375);
      await shows(page, 'v2s.webm', `${name}: open look 2`);
      await act(page);
      await sleep(800);
      const during = await waitingFiles(page);
      await closeWindow(page);
      // no scroll from here: only the closing may make the element ready
      await sleep(1200);
      const after = await waitingFiles(page);
      check(`${name}: after closing, one element is ready again`, !during.length && after.join() === file, { during, after });
      check(`${name}: no page error`, !errors.length, errors);
    });
  }
};

cases.save = async () => {
  await withPage({ init: [saveData] }, async (page, errors) => {
    await dwell(page);
    check('data saver: no video before the press', count(VIDEO) === 0, server.log);
    check('data saver: look-view.js and video-player.js are loaded', count(/look-view\.js/) === 1 && count(/video-player\.js/) === 1, server.log);
    check('data saver: no product-form.js, no product HTML', count(/product-form\.js/) === 0 && count(HTML) === 0, server.log);
    await press(page, link(page, 2), 375);
    await shows(page, 'v2s.webm', 'data saver: the press still opens the window');
    check('no page error', !errors.length, errors);
  });
};

cases.motion = async () => {
  await withPage({ reducedMotion: 'reduce' }, async (page, errors) => {
    await dwell(page);
    check('reduced motion: no video before the press', count(VIDEO) === 0, server.log);
    check('reduced motion: the files are loaded', count(/look-view\.js/) === 1 && count(/video-player\.js/) === 1, server.log);
    await press(page, link(page, 2), 375);
    check('reduced motion: the press still opens the window', await opened(page), await windowState(page));
    check('no page error', !errors.length, errors);
  });
};

const bound = (page) => page.evaluate(() => {
  const live = window.qa.listeners.filter(({ signal, target }) => !signal.aborted && (target === window || target === document || target.localName === 'shoppable-gallery' || target instanceof MediaQueryList));
  return {
    listeners: live.map(({ type, target }) => `${target.localName || (target === window ? 'window' : target === document ? 'document' : 'mql')}:${type}`).sort(),
    observers: window.qa.observers.filter((one) => !one.isOff && one.isOfGallery).length,
  };
});

const silent = (errors, consoleErrors) => check('no page error, no console error', !errors.length && !consoleErrors.length, { errors, consoleErrors });

cases.lifecycle = async () => {
  await withPage({}, async (page, errors, consoleErrors) => {
    await dwell(page);
    const first = await bound(page);
    for (let i = 0; i < 2; i += 1) {
      await page.evaluate(() => { const g = document.querySelector('#g1'); const next = g.nextElementSibling; g.remove(); next.before(g); });
      await near(page);
      await sleep(700);
    }
    const last = await bound(page);
    // video-player and overlay-dialog keep their own; the set of the gallery must not grow
    check('moved twice: the same listeners, one observer', JSON.stringify(last) === JSON.stringify(first) && last.observers === 1, { first: first.listeners.length, last: last.listeners.length, observers: last.observers });
    await markPress(page);
    await press(page, link(page, 2), 375);
    const state = await shows(page, 'v2s.webm', 'after the moves the window works');
    check('after the moves the element is still made ready', state.early, state);
    silent(errors, consoleErrors);
  });
  await withPage({ query: '?two=1' }, async (page, errors, consoleErrors) => {
    await dwell(page);
    await near(page, 'g2');
    await sleep(1500);
    await markPress(page);
    await link(page, 2, 'g2').evaluate((element) => element.click());
    const second = await shows(page, 'v2s.webm', 'two instances: the second has its own element', 'g2');
    check('two instances: that element was made ready', second.early, second);
    await closeWindow(page);
    await markPress(page);
    await near(page);
    await link(page, 2).evaluate((element) => element.click());
    const first = await shows(page, 'v2s.webm', 'two instances: the first keeps its own');
    check('two instances: the first element was made ready', first.early, first);
    silent(errors, consoleErrors);
  });
  await withPage({ rules: [{ match: /\/media\//, delay: 4000 }] }, async (page, errors, consoleErrors) => {
    await dwell(page, 800);
    const during = await page.evaluate(() => window.qa.loaded.map((v) => v.networkState));
    await page.evaluate(() => document.querySelector('#g1').remove());
    await sleep(300);
    const after = await page.evaluate(() => window.qa.loaded.map((v) => [v.querySelectorAll('source').length, v.networkState]));
    check('removed while loading: the video request stops', during.includes(2) && after.every(([sources, state]) => !sources && state !== 2), { during, after });
    silent(errors, consoleErrors);
  });
  await withPage({}, async (page, errors, consoleErrors) => {
    await dwell(page);
    await setHidden(page, true);
    const dropped = await page.evaluate(() => window.qa.loaded.map((v) => v.querySelectorAll('source').length));
    check('tab hidden: the sources are removed', dropped.length > 0 && dropped.every((n) => n === 0), dropped);
    await setHidden(page, false);
    await sleep(500);
    await markPress(page);
    await press(page, link(page, 2), 375);
    const state = await shows(page, 'v2s.webm', 'tab shown again');
    check('tab shown again: made ready anew', state.early, state);
    silent(errors, consoleErrors);
  });
};

const focusState = (page) => page.evaluate(() => ({
  inside: !!document.activeElement.closest('dialog[open]'),
  n: document.activeElement.closest('[data-n]')?.dataset.n,
  isLink: document.activeElement.matches('[data-look-open]'),
}));
const axeWindow = async () => {
  const { openPreview } = require('./preview.cjs');
  const AxeBuilder = require('@axe-core/playwright').default;
  const { browser, page } = await openPreview({ path: '/', browserName, launchOptions, viewport: { width: 375, height: 812 } });
  try {
    for (const width of [320, 375]) {
      for (const height of [600, 812]) {
        for (const text of ['100%', '200%']) {
          await page.setViewportSize({ width, height });
          await page.reload({ waitUntil: 'load' });
          await page.evaluate((text) => { document.documentElement.style.fontSize = text; document.querySelector('[data-look]:has([data-look-template])').scrollIntoView({ block: 'center', behavior: 'instant' }); }, text);
          await sleep(1500);
          await page.locator('[data-look]:has([data-look-template]) [data-look-open]').first().click();
          await page.waitForSelector('shoppable-gallery dialog[open] [data-product-form]', { timeout: 20000 });
          await sleep(800);
          const { violations } = await new AxeBuilder({ page }).include('shoppable-gallery dialog[open]').analyze();
          check(`axe in the window ${width}x${height} text ${text}`, !violations.length, violations.map((v) => `${v.id}:${v.impact}:${v.nodes.length}`));
        }
      }
    }
  } finally { await browser.close(); }
};

cases.focus = async () => {
  if (BASE) return axeWindow();
  for (const width of [375, 1440]) {
    await withPage({ width }, async (page, errors) => {
      await dwell(page);
      const ways = { mouse: () => link(page, 2).click(), Enter: async () => { await link(page, 2).focus(); await page.keyboard.press('Enter'); }, Space: async () => { await link(page, 2).focus(); await page.keyboard.press(' '); } };
      for (const [way, act] of Object.entries(ways)) {
        await act();
        await opened(page);
        const inside = await focusState(page);
        check(`${width} ${way}: focus goes into the window`, inside.inside, inside);
        await closeWindow(page);
        await sleep(200);
        const back = await focusState(page);
        check(`${width} ${way}: focus returns to the link`, back.n === '2' && back.isLink, back);
      }
      check(`${width} no page error`, !errors.length, errors);
    });
  }
  note('SKIP', 'axe in the window and button names: run with QA_BASE, and home-feedback-4.cjs');
};

/* ---------- K1, static ---------- */
const down = (page, n, extra = {}) => link(page, n).evaluate((element, extra) => {
  element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'touch', ...extra }));
  element.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch' }));
}, extra);
const columnOf = (page) => page.evaluate(() => ({
  titles: document.querySelector('#g1 [data-look-product-content]').textContent.replace(/\s+/g, ' ').trim(),
  forms: document.querySelectorAll('#g1 [data-look-product-content] [data-product-form]').length,
  said: window.qa.said,
  focus: document.activeElement.getAttribute('aria-label') || document.activeElement.localName,
}));

cases['k1-reuse'] = async () => {
  for (const width of [375, 1440]) {
    const name = width < 768 ? 'phone' : 'wide';
    for (const delay of [0, 1500]) {
      // at the top of the page and not scrolled: nothing is asked for before the mouse and the press
      await withPage({ width, query: '?spacer=0', rules: [{ match: HTML, delay }] }, async (page, errors) => {
        await link(page, 2).hover();
        await page.mouse.down();
        const isEarly = await until(() => count(product('a')) === 1, 1000);
        check(`${width} delay ${delay}: the HTML is asked for before the click`, !!isEarly, htmlLog());
        if (!delay) await sleep(300);
        await page.mouse.up();
        await opened(page);
        const column = await columnOf(page);
        check(`${width} delay ${delay}: one request for it, the right product`, count(product('a')) === 1 && column.titles.startsWith(`Product a ${name}`) && column.forms === 1, { requests: htmlLog(), titles: column.titles });
        check(`${width} delay ${delay}: no page error`, !errors.length, errors);
      });
    }
    // the same focus and sentences as the path without a request ahead
    const seen = {};
    for (const way of ['ahead', 'plain']) {
      await withPage({ width, query: '?spacer=0', rules: [{ match: HTML, delay: 800 }] }, async (page) => {
        if (way === 'ahead') await down(page, 2);
        await link(page, 2).focus();
        await page.keyboard.press('Enter');
        await opened(page);
        await sleep(300);
        const column = await columnOf(page);
        seen[way] = { said: column.said, focus: column.focus, requests: count(product('a')) };
      });
    }
    check(`${width} live region and focus as without the request ahead`, JSON.stringify(seen.ahead) === JSON.stringify(seen.plain), seen);
  }
  await withPage({ rules: [{ match: HTML, delay: 1500 }] }, async (page, errors) => {
    await dwell(page);
    await down(page, 2);
    await link(page, 2).evaluate((element) => element.click());
    await page.waitForSelector('#g1 dialog[open] [data-product-url="/products/b"]');
    await page.locator('#g1 [data-product-url="/products/b"]').evaluate((element) => element.click());
    const titles = [];
    for (let i = 0; i < 40; i += 1) {
      titles.push((await columnOf(page)).titles);
      await sleep(100);
    }
    check('product changed while waiting: the old one never shows', !titles.some((t) => t.startsWith('Product a')) && titles.at(-1).startsWith('Product b'), titles.at(-1));
    check('no page error', !errors.length, errors);
  });
  for (const [from, to, name] of [[375, 900, 'wide'], [900, 375, 'phone']]) {
    await withPage({ width: from }, async (page) => {
      await dwell(page);
      await down(page, 2);
      await page.setViewportSize({ width: to, height: 812 });
      await sleep(500);
      await link(page, 2).evaluate((element) => element.click());
      await opened(page);
      const column = await columnOf(page);
      check(`pressed at ${from}, opened at ${to}: the ${name} column`, column.titles.startsWith(`Product a ${name}`) && column.forms === 1, column.titles);
    });
  }
};

cases['k1-stale'] = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    for (let i = 0; i < 3; i += 1) await down(page, 2);
    await sleep(500);
    check('three swipes on one look: no product asked for twice', count(product('a')) === 1 && isEachOnce(), htmlLog());
    await cartUpdated(page);
    server.log = [];
    await link(page, 2).evaluate((element) => element.click());
    await opened(page);
    await sleep(500);
    check('swipe, cart:updated, press: the product is asked for once more', count(product('a')) === 1 && isEachOnce() && (await columnOf(page)).forms === 1, htmlLog());
    check('no page error', !errors.length, errors);
  });
};

cases['k1-fail'] = async () => {
  const faults = { 404: { status: 404 }, 500: { status: 500 }, 429: { status: 429 }, offline: { drop: true } };
  for (const [name, fault] of Object.entries(faults)) {
    // offline is cut in the browser: a browser may ask again by itself when the server just drops the connection
    const cut = { requests: 0, failed: 0 };
    const routes = fault.drop ? [[product('a'), (route) => (cut.requests++ ? route.continue() : route.abort())]] : [];
    await withPage({ routes, rules: fault.drop ? [] : [{ match: product('a'), times: 1, ...fault }] }, async (page, errors) => {
      page.on('requestfailed', (request) => HTML.test(request.url()) && (cut.failed += 1));
      await dwell(page);
      const asked = () => (fault.drop ? cut.requests : count(product('a')));
      await until(() => asked() >= 1, 3000);
      await sleep(600);
      const early = await page.evaluate(() => window.qa.said.slice());
      check(`${name}: one request ahead, nothing said`, !early.length && asked() === 1 && (!fault.drop || cut.failed === 1), { early, requests: asked(), failed: cut.failed });
      await link(page, 2).evaluate((element) => element.click());
      const isOpen = await opened(page);
      check(`${name}: the failed answer is not kept, the window opens with its form`, isOpen && asked() === 2 && /\/$/.test(new URL(page.url()).pathname), { url: page.url(), requests: asked() });
      if (name === '429') {
        const before = count(HTML);
        await closeWindow(page);
        await down(page, 3);
        await sleep(600);
        check('after a 429 no more requests ahead', count(HTML) === before, { before, after: count(HTML) });
      }
      check(`${name}: no page error`, !errors.length, errors);
    });
  }
  await withPage({ query: '?spacer=0' }, async (page) => {
    for (const extra of [{ button: 1 }, { button: 2 }, { ctrlKey: true }, { metaKey: true }]) await down(page, 2, { pointerType: 'mouse', ...extra });
    await sleep(600);
    check('middle, right, Ctrl, Meta: no request', count(HTML) === 0, count(HTML));
  });
};

cases['k1-gate'] = async () => {
  const FORM = /product-form\.js/;
  for (const width of [375, 1440]) {
    for (const spacer of [0, 2600]) {
      await withPage({ width, query: '?spacer=' + spacer }, async (page) => {
        await sleep(5000);
        check(`${width} section at ${spacer}px, no scroll, load + 5 s: nothing ahead`, count(FORM) + count(HTML) + count(VIDEO) + count(/look-view|video-player/) === 0, server.log);
      });
    }
  }
  // one screen is near, one and a half is not
  for (const [screens, isNear] of [[0.6, true], [1.6, false]]) {
    await withPage({ query: '?spacer=' + Math.round(812 * (1 + screens) + 1) }, async (page) => {
      await page.evaluate(() => scrollTo(0, 1));
      await sleep(1200);
      check(`first look ${screens} screens below the window: ${isNear ? 'loads' : 'nothing'}`, (count(/look-view\.js/) === 1) === isNear, server.log);
    });
  }
  await withPage({ init: [saveData] }, async (page) => {
    await dwell(page);
    await down(page, 2);
    await sleep(600);
    check('data saver, scrolled and pressed: no product-form.js, no HTML', count(FORM) === 0 && count(HTML) === 0, server.log);
  });
  // megabytes: a body nobody reads does not end
  await withPage({ rules: [{ match: HTML, status: 404, size: 8e6 }] }, async (page) => {
    const finished = [];
    page.on('requestfinished', (request) => HTML.test(request.url()) && finished.push(request.url()));
    await dwell(page);
    await down(page, 2);
    await sleep(1500);
    check('404 answers are read to the end', !!(await until(() => finished.length > 0 && finished.length === count(HTML), 5000)), { finished: finished.length, asked: count(HTML) });
  });
};

/* ---------- G6, static: product HTML is kept, asked for ahead, and "Loading" waits ---------- */
const product = (handle) => new RegExp(`/products/${handle}\\?(.*&)?section_id=`);
const htmlLog = () => server.log.filter((url) => HTML.test(url)).map((url) => url.replace('/products/', '').split('?')[0]);
const isEachOnce = () => { const all = server.log.filter((url) => HTML.test(url)); return new Set(all).size === all.length; };
const cartUpdated = (page) => page.evaluate(() => document.dispatchEvent(new CustomEvent('cart:updated', { detail: {} })));
const thumb = (page, handle) => page.locator(`#g1 dialog[open] [data-product-url="/products/${handle}"]`).evaluate((element) => element.click());
const step = (page, by) => page.locator(`#g1 [data-look-step="${by}"]`).evaluate((element) => element.click());
const titled = (page, handle) => until(() => page.evaluate((handle) => {
  const column = document.querySelector('#g1 dialog[open] [data-look-product-content]');
  return column?.querySelector('h2, h3')?.textContent.startsWith(`Product ${handle} `) && !!column.querySelector('[data-product-form]');
}, handle));
const settled = async () => {
  await sleep(400);
  await until(() => !server.open, 8000);
  await sleep(300);
};
const open2 = async (page) => {
  await link(page, 2).evaluate((element) => element.click());
  await opened(page);
};
// every change of the column and every frame: was it ever empty while the window was open?
const watchColumn = (page) => page.evaluate(() => {
  const dialog = document.querySelector('#g1 dialog');
  const column = dialog.querySelector('[data-look-product-content]');
  window.qa.empty = { swaps: 0, frames: 0, seen: 0 };
  const isEmpty = () => dialog.open && !column.querySelector('[data-product-form]');
  new MutationObserver((records) => {
    if (isEmpty() || records.some((record) => record.target === column && record.removedNodes.length && !record.addedNodes.length)) window.qa.empty.swaps += 1;
  }).observe(column, { childList: true });
  const frame = () => {
    window.qa.empty.seen += 1;
    if (isEmpty()) window.qa.empty.frames += 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});

cases['tg6-reuse'] = async () => {
  for (const width of [375, 1440]) {
    await withPage({ width }, async (page, errors) => {
      await dwell(page);
      await open2(page);
      await titled(page, 'a');
      await thumb(page, 'b');
      await titled(page, 'b');
      await settled();
      server.log = [];
      // a request made now would be slow enough to be seen
      server.rules = [{ match: HTML, delay: 1500 }];
      await page.evaluate(() => (window.qa.said.length = 0));
      await watchColumn(page);
      for (const handle of ['a', 'b', 'a']) {
        await thumb(page, handle);
        check(`${width} thumb ${handle} again: it shows`, !!(await titled(page, handle)));
        await sleep(150);
      }
      await thumb(page, 'b');
      await closeWindow(page);
      await open2(page);
      check(`${width} closed and opened again: the first product`, !!(await titled(page, 'a')));
      await sleep(600);
      const seen = await page.evaluate(() => ({ ...window.qa.empty, said: window.qa.said }));
      check(`${width} products loaded before: no request`, count(HTML) === 0, htmlLog());
      check(`${width} the column is never empty, in no swap and no frame`, !seen.swaps && !seen.frames && seen.seen > 10, seen);
      check(`${width} no "Loading"`, !seen.said.includes('Loading'), seen.said);
      check(`${width} no page error`, !errors.length, errors);
    });
  }
};

cases['tg6-ahead'] = async () => {
  await withPage({ query: '?many=1', rules: [{ match: HTML, delay: 600 }] }, async (page, errors) => {
    await sleep(1500);
    check('no scroll: nothing asked for', count(HTML) === 0, htmlLog());
    server.mostOpen = 0;
    await near(page);
    await until(() => count(HTML) >= 3, 8000);
    await settled();
    await sleep(800);
    check('near: every product of the most exposed look, and no other', htmlLog().join() === 'a,b,f', htmlLog());
    check('near: one request at a time', server.mostOpen === 1, server.mostOpen);
    check('no page error', !errors.length, errors);
  });
  await withPage({ query: '?many=1', rules: [{ match: HTML, delay: 1500 }] }, async (page, errors) => {
    await near(page);
    await until(() => count(product('a')) === 1, 4000);
    await open2(page);
    check('pressed while the request ahead runs: it is shared', count(product('a')) === 1, htmlLog());
    await until(() => count(product('b')) === 1, 4000);
    const before = count(product('f'));
    await thumb(page, 'f');
    const isAtOnce = await until(() => count(product('f')) === 1, 500);
    check('a product not asked for yet goes at once, beside the one running', before === 0 && !!isAtOnce && server.open === 2, { before, open: server.open, log: htmlLog() });
    check('it shows', !!(await titled(page, 'f')));
    await settled();
    check('no product asked for twice', isEachOnce(), htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({ width: 1440, query: '?many=1', rules: [{ match: HTML, delay: 800 }] }, async (page, errors) => {
    await near(page);
    await until(() => count(HTML) === 1, 4000);
    await down(page, 4);
    await until(() => count(HTML) >= 5, 8000);
    check('pointerdown: that look, then its neighbour, go before the rest', htmlLog().slice(0, 5).join() === 'a,e,c,b,f', htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({ width: 1440, query: '?spacer=0' }, async (page) => {
    await link(page, 3).hover();
    await settled();
    check('mouse over a look: its products, then the first of the next and the previous', htmlLog().join() === 'c,d,e,a', htmlLog());
  });
  await withPage({ query: '?spacer=0' }, async (page) => {
    await open2(page);
    await settled();
    check('window opened: the look, then the first of the next one', htmlLog().join() === 'a,b,c', htmlLog());
    server.log = [];
    await step(page, 1);
    await settled();
    check('next: the products of that look and of its neighbours not had yet', htmlLog().join() === 'd,e', htmlLog());
  });
};

cases['tg6-drop'] = async () => {
  const again = {
    'cart:updated': (page) => cartUpdated(page),
    'pagehide and pageshow': (page) => page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    }),
    'element removed and put back': (page) => page.evaluate(() => { const g = document.querySelector('#g1'); const next = g.nextElementSibling; g.remove(); next.before(g); }),
  };
  for (const [name, act] of Object.entries(again)) {
    await withPage({}, async (page, errors) => {
      await dwell(page);
      await open2(page);
      await titled(page, 'a');
      await closeWindow(page);
      await settled();
      server.log = [];
      await act(page);
      await open2(page);
      check(`${name}: asked for again`, !!(await titled(page, 'a')) && count(product('a')) === 1, htmlLog());
      check(`${name}: no page error`, !errors.length, errors);
    });
  }
  await withPage({ rules: [{ match: HTML, delay: 1500 }] }, async (page, errors) => {
    await near(page);
    await until(() => count(product('a')) === 1, 4000);
    // far again: nothing is asked for again by itself, so the press shows what was kept
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await sleep(600); // the observer of exposure has had its say
    await cartUpdated(page);
    await sleep(2200);
    server.rules = [];
    server.log = [];
    await open2(page);
    check('an answer that comes after the drop is not kept', !!(await titled(page, 'a')) && count(product('a')) === 1, htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({ rules: [{ match: HTML, delay: 1500 }] }, async (page, errors) => {
    await near(page);
    await until(() => count(product('a')) === 1, 4000);
    await link(page, 2).evaluate((element) => element.click());
    await page.waitForSelector('#g1 dialog[open]');
    await sleep(300);
    await cartUpdated(page);
    check('cart:updated while the window waits: asked once more, the window stays', !!(await titled(page, 'a')) && count(product('a')) === 2 && new URL(page.url()).pathname === '/', { url: page.url(), log: htmlLog() });
    check('no page error', !errors.length, errors);
  });
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await open2(page);
    await settled();
    server.log = [];
    await page.setViewportSize({ width: 900, height: 812 });
    await settled();
    const wide = server.log.filter((url) => product('a').test(url));
    check('across 48em: the other section', wide.length === 1 && wide[0].includes('section_id=quick-view'), wide);
    // the way back asks with ?variant=, another URL; from then on both layouts are kept
    await page.setViewportSize({ width: 375, height: 812 });
    await settled();
    server.log = [];
    await page.setViewportSize({ width: 900, height: 812 });
    await settled();
    await page.setViewportSize({ width: 375, height: 812 });
    await settled();
    check('across 48em and back again: each section URL is kept', count(product('a')) === 0 && !!(await titled(page, 'a')), htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({ init: [saveData] }, async (page, errors) => {
    await dwell(page);
    await down(page, 2);
    await link(page, 2).hover();
    await sleep(600);
    check('data saver: nothing asked ahead', count(HTML) === 0, htmlLog());
    await open2(page);
    await titled(page, 'a');
    await settled();
    check('data saver: only what is pressed', htmlLog().join() === 'a', htmlLog());
    await closeWindow(page);
    server.log = [];
    await open2(page);
    await sleep(600);
    check('data saver: what was loaded is kept', !!(await titled(page, 'a')) && count(HTML) === 0, htmlLog());
    check('no page error', !errors.length, errors);
  });
};

const saidLoading = (page) => page.evaluate(() => window.qa.said.filter((text) => text === 'Loading').length);
const statusNow = (page) => page.evaluate(() => document.querySelector('#g1 [data-look-status]').textContent);
// an add that succeeds after 700 ms, in place of window.productCardQuickAdd
const stubAdd = () => { window.productCardQuickAdd = { drawer: () => true, add: () => new Promise((resolve) => setTimeout(() => resolve('stay'), 700)) }; };

cases['tg6-loading'] = async () => {
  const top = { query: '?spacer=0' }; // nothing is asked for before the press
  const slowB = [{ match: product('b'), delay: 2500 }];
  await withPage({ ...top, rules: [{ match: HTML, delay: 100 }] }, async (page, errors) => {
    await open2(page);
    await titled(page, 'a');
    await sleep(600);
    check('a wait under 400 ms: no "Loading"', (await saidLoading(page)) === 0 && (await statusNow(page)) === '');
    check('no page error', !errors.length, errors);
  });
  await withPage({ ...top, rules: slowB }, async (page, errors) => {
    await open2(page);
    await titled(page, 'a');
    await page.locator('#g1 [data-product-url="/products/b"]').focus();
    await page.keyboard.press('Enter');
    await sleep(150);
    const early = await statusNow(page);
    await sleep(600);
    const late = await statusNow(page);
    check('a long wait: "Loading" after 400 ms, not at once', early === '' && late === 'Loading', { early, late });
    await titled(page, 'b');
    const focus = await page.evaluate(() => document.activeElement.getAttribute('data-product-url'));
    check('said once, gone with the product, the focus stays', (await saidLoading(page)) === 1 && (await statusNow(page)) === '' && focus === '/products/b', { said: await page.evaluate(() => window.qa.said), focus });
    check('no page error', !errors.length, errors);
  });
  for (const [name, act] of Object.entries({ 'another product before 400 ms': (page) => thumb(page, 'a'), 'closed before 400 ms': closeWindow })) {
    await withPage({ ...top, rules: slowB }, async (page, errors) => {
      await open2(page);
      await titled(page, 'a');
      await thumb(page, 'b');
      await act(page);
      await sleep(900);
      check(`${name}: the timer is off`, (await saidLoading(page)) === 0, await page.evaluate(() => window.qa.said));
      check(`${name}: no page error`, !errors.length, errors);
    });
  }
  await withPage({ ...top, rules: [{ match: product('[cd]'), delay: 1500 }] }, async (page, errors) => {
    await open2(page);
    await titled(page, 'a');
    await step(page, 1);
    await sleep(900);
    check('next, slow: "Look x of y" stays', (await statusNow(page)) === 'Look 2 of 3' && (await saidLoading(page)) === 0, await statusNow(page));
    check('no page error', !errors.length, errors);
  });
  await withPage({ ...top, rules: slowB, init: [stubAdd] }, async (page, errors) => {
    await open2(page);
    await titled(page, 'a');
    await page.locator('#g1 dialog[open] [name="add"]').click();
    await thumb(page, 'b'); // waits for the add
    await sleep(1400);
    check('pressed while adding: "Added" is not written over', (await statusNow(page)) === 'Added' && (await saidLoading(page)) === 0, await page.evaluate(() => window.qa.said));
    check('no page error', !errors.length, errors);
  });
  for (const delay of [100, 1500]) {
    await withPage({ ...top, rules: [{ match: /variant=2/, delay }] }, async (page, errors) => {
      await open2(page);
      await titled(page, 'a');
      await page.evaluate(() => {
        const column = document.querySelector('#g1 [data-look-product-content] [data-look-product-info]');
        column.insertAdjacentHTML('beforeend', '<select data-look-variant><option value="1" selected>1</option><option value="2">2</option></select>');
        const select = column.querySelector('select');
        select.value = '2';
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await sleep(2300);
      check(`variant answered in ${delay} ms: "Loading" ${delay < 400 ? 'never' : 'once'}`, (await saidLoading(page)) === (delay < 400 ? 0 : 1) && (await statusNow(page)) === '', await page.evaluate(() => window.qa.said));
      check(`variant ${delay}: no page error`, !errors.length, errors);
    });
  }
};

/* ---------- G6 fix round 1: cart changes, a refused add, BFCache, focus ---------- */
// an add the way product-card.js answers it: with the drawer the window closes first, cart:updated follows a moment later
const drawerAdd = () => {
  window.productCardQuickAdd = { drawer: () => true, add: (url, body, opener, beforeOpen) => new Promise((resolve) => setTimeout(() => {
    beforeOpen();
    setTimeout(() => { document.dispatchEvent(new CustomEvent('cart:updated', { detail: {} })); resolve('drawer'); }, 80);
  }, 200)) };
};
const refusedAdd = () => { window.productCardQuickAdd = { drawer: () => true, add: () => new Promise((resolve, reject) => setTimeout(() => reject({ description: 'Sold out' }), 700)) }; };
const addButton = (page) => page.locator('#g1 dialog[open] [data-look-product-content] [name="add"]');
const show = (page, persisted) => page.evaluate((persisted) => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted })), persisted);
const reopened = async (page) => {
  await open2(page);
  await titled(page, 'a');
  await closeWindow(page);
  await settled();
  server.log = [];
};

cases['g6-cart'] = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await reopened(page);
    await cartUpdated(page);
    await settled();
    check('window closed, near: the most exposed look is asked for again', htmlLog().join() === 'a,b', htmlLog());
    server.log = [];
    for (let i = 0; i < 5; i += 1) {
      await cartUpdated(page);
      await sleep(60);
    }
    const early = htmlLog();
    await settled();
    check('five changes in a row: one round, after they stop', !early.length && htmlLog().join() === 'a,b', { early, all: htmlLog() });
    server.log = [];
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await sleep(600);
    await cartUpdated(page);
    await settled();
    check('scrolled far away: nothing', count(HTML) === 0, htmlLog());
    await near(page);
    await settled();
    check('near again: asked for', htmlLog().join() === 'a,b', htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({}, async (page) => {
    await sleep(800);
    await cartUpdated(page);
    await settled();
    check('never near: no request', count(HTML) === 0, htmlLog());
  });
  await withPage({ init: [drawerAdd] }, async (page, errors) => {
    await dwell(page);
    await open2(page);
    await titled(page, 'a');
    await settled();
    server.log = [];
    await addButton(page).click();
    await until(() => page.evaluate(() => !document.querySelector('dialog[open]')));
    await settled();
    check('added with the drawer: asked for again with the window closed', htmlLog().join() === 'a,b', htmlLog());
    server.log = [];
    server.rules = [{ match: HTML, delay: 1500 }];
    await page.evaluate(() => (window.qa.said.length = 0));
    await open2(page);
    // the first product of the neighbour may be asked for by the opening
    check('added with the drawer: opened again without a wait', !!(await titled(page, 'a')) && !count(product('[ab]')) && !(await saidLoading(page)), htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await open2(page);
    await titled(page, 'a');
    await thumb(page, 'b');
    await titled(page, 'b');
    await settled();
    await page.evaluate(() => (window.qa.form = document.querySelector('#g1 [data-look-product-content] [data-product-form]')));
    server.log = [];
    await cartUpdated(page);
    await settled();
    const isSame = await page.evaluate(() => window.qa.form === document.querySelector('#g1 [data-look-product-content] [data-product-form]'));
    check('window open: its look is asked for again, the column is left alone', htmlLog().join() === 'a,b' && isSame, { log: htmlLog(), isSame });
    check('no page error', !errors.length, errors);
  });
  for (const [name, setup] of Object.entries({ 'data saver': { init: [saveData] }, 'after a 429': { rules: [{ match: HTML, status: 429, times: 1 }] } })) {
    await withPage(setup, async (page) => {
      await dwell(page);
      await settled();
      server.log = [];
      await cartUpdated(page);
      await settled();
      check(`${name}: nothing ahead after a cart change`, count(HTML) === 0, htmlLog());
    });
  }
};

cases['g6-refused'] = async () => {
  await withPage({ init: [refusedAdd] }, async (page, errors) => {
    await dwell(page);
    await open2(page);
    await titled(page, 'a');
    await settled();
    server.log = [];
    await addButton(page).click();
    await sleep(1100);
    check('the message of the refusal shows', (await statusNow(page)) === 'Sold out' && count(HTML) === 0, await statusNow(page));
    await thumb(page, 'b');
    await titled(page, 'b');
    await thumb(page, 'a');
    await titled(page, 'a');
    await settled();
    check('pressed again: only the refused product is asked for anew', htmlLog().join() === 'a', htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({ init: [refusedAdd] }, async (page, errors) => {
    await dwell(page);
    await open2(page);
    await titled(page, 'a');
    await settled();
    server.log = [];
    await addButton(page).click();
    await closeWindow(page);
    await sleep(1100);
    await open2(page);
    await titled(page, 'a');
    await settled();
    check('window closed before the refusal: asked for anew', htmlLog().join() === 'a', htmlLog());
    check('no page error', !errors.length, errors);
  });
};

cases['g6-show'] = async () => {
  await withPage({}, async (page, errors) => {
    await dwell(page);
    await reopened(page);
    await show(page, false);
    await settled();
    check('pageshow of a load: what is kept stays', count(HTML) === 0, htmlLog());
    await show(page, true);
    await settled();
    check('pageshow from BFCache: dropped, then made ready again', htmlLog().join() === 'a,b', htmlLog());
    check('no page error', !errors.length, errors);
  });
  await withPage({ query: '?spacer=0', rules: [{ match: HTML, delay: 1500 }] }, async (page, errors) => {
    await link(page, 2).evaluate((element) => element.click());
    await page.waitForSelector('#g1 dialog[open]');
    await sleep(300);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await sleep(100);
    await show(page, true);
    const isShown = await titled(page, 'a');
    check('left and back while a press waits: the window stays and fills', !!isShown && new URL(page.url()).pathname === '/', { url: page.url(), log: htmlLog() });
    check('no page error', !errors.length, errors);
  });
};

cases['g6-focus'] = async () => {
  const bare = (route) => route.fulfill({ contentType: 'text/html', body: '<div data-look-product-info><h3>Product b phone</h3><form data-product-form></form></div>' });
  for (const [name, routes, expected] of [['a twin', [], 'add'], ['no twin', [[product('b'), bare]], 'column']]) {
    await withPage({ routes }, async (page, errors) => {
      await dwell(page);
      await open2(page);
      await titled(page, 'a');
      await settled();
      await addButton(page).focus();
      await watchColumn(page);
      await thumb(page, 'b');
      await sleep(400);
      const seen = await page.evaluate(() => ({ ...window.qa.empty, focus: document.activeElement.matches('[data-look-product-content]') ? 'column' : document.activeElement.getAttribute('name') || document.activeElement.localName }));
      check(`kept product, ${name}: the focus is on the ${expected}, never on body`, seen.focus === expected, seen);
      check(`kept product, ${name}: the column is never empty`, !seen.swaps && !seen.frames && seen.seen > 5, seen);
      check(`kept product, ${name}: no page error`, !errors.length, errors);
    });
  }
};

/* ---------- store cases (dry run on the static page without QA_BASE) ---------- */
const DEVICES = {
  375: { viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true, deviceScaleFactor: 3 }, latency: 80, down: 9e6 },
  1440: { viewport: { width: 1440, height: 900 }, contextOptions: {}, latency: 40, down: 2e7 },
};
const gate = () => {
  if (browserName !== 'chromium') note('SKIP', 'store cases need CDP: chrome');
  if (!BASE) note('DRY', 'static page: syntax check only, the numbers mean nothing');
  return browserName === 'chromium';
};
// routes: { 'look-view.js': body }
const openStore = async (width, { to = '/', routes = {}, init = [] } = {}) => {
  const device = DEVICES[width];
  let browser;
  let page;
  if (BASE) {
    ({ browser, page } = await require('./preview.cjs').openPreview({ path: to, browserName, launchOptions, viewport: device.viewport, contextOptions: device.contextOptions }));
  } else {
    browser = await playwright.chromium.launch(launchOptions);
    page = await (await browser.newContext({ viewport: device.viewport, ...device.contextOptions })).newPage();
    await page.goto(origin + '/', { waitUntil: 'load' });
  }
  const used = {};
  for (const [name, body] of Object.entries(routes)) {
    await page.route((url) => url.pathname.endsWith('/assets/' + name), (route) => {
      used[name] = true;
      return route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body });
    });
  }
  for (const script of init) await page.addInitScript(script);
  const cdp = await page.context().newCDPSession(page);
  const requests = new Map();
  cdp.on('Network.requestWillBeSent', ({ requestId, request, initiator }) => requests.set(requestId, { url: request.url, by: initiator.type, bytes: 0 }));
  cdp.on('Network.dataReceived', ({ requestId, encodedDataLength }) => { const one = requests.get(requestId); if (one) one.bytes += encodedDataLength; });
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await sleep(500);
  await page.reload({ waitUntil: 'load' });
  if (page.url().includes('/password')) {
    await browser.close();
    throw new Error('mất phiên mật khẩu');
  }
  return { browser, page, cdp, requests, used };
};
const throttle = async (cdp, width, cpu) => {
  const { latency, down: speed } = DEVICES[width];
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: speed / 8, uploadThroughput: 3e6 / 8 });
  if (cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
};
const source = (dir, name) => fs.readFileSync(path.join(dir, 'assets', name), 'utf8');
const FILES = ['shoppable-gallery.js', 'look-view.js'];
const routesOf = (dir) => Object.fromEntries(FILES.map((name) => [name, source(dir, name)]));
const PRELOAD_LINE = "const AHEAD_PRELOAD = 'metadata';";
// QA_PRELOAD=auto: the same files with preload="auto", to compare bytes and time on the store
const newRoutes = () => {
  const routes = routesOf(THEME);
  const wanted = process.env.QA_PRELOAD;
  if (!wanted) return routes;
  if (!routes['shoppable-gallery.js'].includes(PRELOAD_LINE)) throw new Error('không thấy hằng AHEAD_PRELOAD');
  note('INFO', 'preload ' + wanted);
  return { ...routes, 'shoppable-gallery.js': routes['shoppable-gallery.js'].replace(PRELOAD_LINE, "const AHEAD_PRELOAD = '" + wanted + "';") };
};
// the old build is a copy of commit 1958d50a on disk, so it stays right after the new one is merged
const oldRoutes = () => routesOf(path.resolve(process.env.BASE_DIR || path.join(__dirname, '.state/base-1958d50a')));
const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2;
};
const summary = (list) => ({ median: median(list), min: Math.min(...list), max: Math.max(...list), runs: list });

// one opening of the video look number `index`: ms from pointerdown to the product form and to the first video frame
const timeOpening = async ({ width, index, routes, cpu, dwellMs }) => {
  const { browser, page, cdp, requests, used } = await openStore(width, { routes });
  try {
    await throttle(cdp, width, cpu);
    const found = await page.evaluate((index) => {
      const looks = [...document.querySelectorAll('[data-look]')].filter((l) => l.querySelector('[data-look-template]')?.content.querySelector('video'));
      const target = looks[index]?.querySelector('[data-look-open]');
      if (!target) return null;
      target.id = 'qa-target';
      target.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      window.qaTimes = {};
      addEventListener('pointerdown', () => { window.qaTimes.down ??= performance.now(); }, { capture: true, once: true });
      new MutationObserver(() => {
        if (document.querySelector('shoppable-gallery dialog[open] [data-product-form]')) window.qaTimes.form ??= performance.now();
        const element = document.querySelector('shoppable-gallery dialog [data-look-slot="media"] video');
        if (element && !element.qaHooked) {
          element.qaHooked = true;
          element.requestVideoFrameCallback(() => { window.qaTimes.frame ??= performance.now(); });
        }
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
      return new URL(target.href).pathname.split('/').pop();
    }, index);
    if (!found) return null;
    await sleep(dwellMs);
    const bytesBefore = [...requests.values()].filter((r) => /\.(mp4|webm)/.test(r.url)).reduce((n, r) => n + r.bytes, 0);
    const box = await page.locator('#qa-target').boundingBox();
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    if (width < 768) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await sleep(80);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(point.x, point.y);
      await sleep(300);
      await page.mouse.down();
      await sleep(80);
      await page.mouse.up();
    }
    await page.waitForFunction(() => window.qaTimes.form && window.qaTimes.frame, null, { timeout: 30000, polling: 'raf' });
    const times = await page.evaluate(() => window.qaTimes);
    const missed = Object.keys(routes).filter((name) => !used[name]);
    if (missed.length) throw new Error('page.route không trả được ' + missed.join(', '));
    const htmlBytes = [...requests.values()].filter((r) => HTML.test(r.url)).reduce((n, r) => n + r.bytes, 0);
    return { name: found, form: Math.round(times.form - times.down), frame: Math.round(times.frame - times.down), videoKB: Math.round(bytesBefore / 1024), htmlKB: Math.round(htmlBytes / 1024) };
  } finally { await browser.close(); }
};

// two variants in turn, the order swapped each round, every run printed
const compare = async (variants, options) => {
  const results = Object.fromEntries(Object.keys(variants).map((key) => [key, []]));
  for (let round = 0; round < ROUNDS; round += 1) {
    const order = Object.keys(variants);
    if (round % 2) order.reverse();
    for (const key of order) {
      const run = await timeOpening({ ...options, routes: variants[key] });
      if (!run) return null;
      results[key].push(run);
      note('RUN', `${options.width} video look ${options.index + 1} ${key} round ${round + 1}`, run);
    }
  }
  return results;
};

cases.speed = async () => {
  if (!gate()) return;
  const variants = { new: newRoutes(), old: oldRoutes() };
  let measured = 0;
  for (let index = 0; index < 2; index += 1) {
    const results = await compare(variants, { width: 375, index, dwellMs: 3000 });
    if (!results) continue;
    measured += 1;
    const fresh = summary(results.new.map((r) => r.frame));
    const old = summary(results.old.map((r) => r.frame));
    check(`V1 ${results.new[0].name}: slowest new frame < fastest old frame`, fresh.max < old.min, { new: fresh, old, videoKB: results.new.map((r) => r.videoKB) });
  }
  check('both video looks were measured (looks 2 and 4 of /)', measured === 2, measured);
};

cases['k1-speed'] = async () => {
  if (!gate()) return;
  const on = routesOf(THEME);
  if (!on['shoppable-gallery.js'].includes(WARM_LINE)) throw new Error('không thấy hàm warm để tắt');
  const variants = { on, off: { ...on, 'shoppable-gallery.js': on['shoppable-gallery.js'].replace(WARM_LINE, WARM_LINE + ' return;') } };
  const verdict = {};
  for (const width of [375, 1440]) {
    const results = await compare(variants, { width, index: 0, cpu: width < 768 ? 4 : 0, dwellMs: 2000 });
    if (!results) throw new Error('không có bộ đồ nào có video');
    const of = (key, field) => summary(results[key].map((r) => r[field]));
    verdict[width] = { form: { on: of('on', 'form'), off: of('off', 'form') }, frame: { on: of('on', 'frame'), off: of('off', 'frame') }, htmlKB: results.on.map((r) => r.htmlKB) };
    note('NUMBERS', `${width} pointerdown to form / frame`, verdict[width]);
  }
  const phone = verdict[375].form.on.max < verdict[375].form.off.min;
  const desk = verdict[1440].form.on.median <= verdict[1440].form.off.median;
  note('VERDICT', 'AC-TK1-P2 (câu 3)', { ketLuan: phone && desk ? 'GIỮ' : 'BỎ', tachHan375: phone, trungVi1440KhongCham: desk });
  check('first video frame is not clearly slower with the HTML ahead', verdict[375].frame.on.min <= verdict[375].frame.off.max && verdict[1440].frame.on.min <= verdict[1440].frame.off.max);
};

const galleryVideos = (page) => page.evaluate(() => {
  const urls = new Set();
  document.querySelectorAll('shoppable-gallery [data-look]').forEach((l) => {
    [l, l.querySelector('[data-look-template]')?.content].forEach((root) => root?.querySelectorAll('video source').forEach((s) => urls.add(new URL(s.getAttribute('src'), location.href).pathname)));
  });
  return [...urls];
});
const OURS = /(look-view|video-player|product-form)\.js|section_id=(quick-view|look-product)/;

cases.idle = async () => {
  if (!gate()) return;
  for (const width of [375, 1440]) {
    const { browser, page, requests } = await openStore(width);
    try {
      await sleep(5000);
      const videos = await galleryVideos(page);
      // section Video has its own tag for video-player.js (run by the parser, or later by late-scripts.js): not ours
      const hasPlayerTag = await page.evaluate(() => !!document.querySelector('script[src*="video-player"]'));
      const early = [...requests.values()].filter((r) => r.by !== 'parser' && !(hasPlayerTag && /video-player\.js/.test(r.url)) &&
        (OURS.test(r.url) || videos.includes(new URL(r.url).pathname)));
      check(`${width} /, no scroll, load + 5 s: nothing ahead`, videos.length > 0 && !early.length, { videos: videos.length, early: early.map((r) => r.url.split('/').pop()) });
    } finally { await browser.close(); }
  }
  // the section heads the page: scrolled before load, the first request still waits for it
  const scrollEarly = () => document.addEventListener('DOMContentLoaded', () => scrollTo(0, 2));
  const { browser, page } = await openStore(375, { to: '/?view=qa-hf4', init: [scrollEarly] });
  try {
    await sleep(3000);
    const timing = await page.evaluate(() => ({
      loaded: performance.getEntriesByType('navigation')[0].loadEventEnd,
      first: performance.getEntriesByType('resource').filter((e) => /look-view\.js/.test(e.name)).map((e) => e.startTime).sort((a, b) => a - b)[0],
    }));
    if (!BASE) note('SKIP', 'qa-hf4 exists on the dev theme only', timing);
    else check('qa-hf4: the first request ahead comes after loadEventEnd', timing.first > timing.loaded, timing);
  } finally { await browser.close(); }
};

cases.bytes = async () => {
  if (!gate()) return;
  for (const width of [375, 1440]) {
    const watch = () => {
      window.qaLong = [];
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => entry.scripts.forEach((script) => {
        if (/shoppable-gallery|look-view/.test(script.sourceURL) && script.duration > 50) window.qaLong.push([script.sourceURL.split('/').pop(), Math.round(script.duration)]);
      }))).observe({ type: 'long-animation-frame', buffered: true });
    };
    const routes = process.env.QA_PRELOAD ? newRoutes() : {};
    const { browser, page, cdp, requests } = await openStore(width, { init: [watch], routes });
    try {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const videos = await galleryVideos(page);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 400) {
        await page.evaluate((y) => scrollTo(0, y), y);
        await sleep(300);
      }
      await sleep(3000);
      const loaded = {};
      let total = 0;
      for (const r of requests.values()) {
        const file = new URL(r.url).pathname;
        if (!videos.includes(file)) continue;
        loaded[file.split('/').pop()] = (loaded[file.split('/').pop()] || 0) + Math.round(r.bytes / 1024);
        total += Math.round(r.bytes / 1024);
      }
      note('NUMBERS', `${width} KB of gallery video loaded ahead, no press`, { files: loaded, total, renditions: videos.map((v) => v.split('/').pop()) });
      const long = await page.evaluate(() => window.qaLong);
      check(`${width} no script of the two files over 50 ms at CPU x4`, !long.length, long);
    } finally { await browser.close(); }
  }
};

/* ---------- run ---------- */
const STORE_CASES = ['speed', 'idle', 'bytes', 'k1-speed'];
(async () => {
  const wanted = only ? only.split(',') : Object.keys(cases).filter((name) => !STORE_CASES.includes(name));
  const unknown = wanted.filter((name) => !cases[name]);
  if (unknown.length) throw new Error('không có ca: ' + unknown.join(', '));
  const needsStatic = !BASE;
  if (BASE && wanted.some((name) => !STORE_CASES.includes(name) && name !== 'focus')) throw new Error('các ca này chỉ chạy trên trang tĩnh (bỏ QA_BASE)');
  let listener = null;
  if (needsStatic) {
    video = await recordVideo();
    listener = http.createServer((request, response) => serve(request, response).catch((error) => response.destroy(error)));
    await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve));
    origin = 'http://127.0.0.1:' + listener.address().port;
    note('INFO', 'static page, theme ' + THEME);
  }
  for (const name of wanted) {
    current = name;
    const before = checks;
    try {
      await cases[name]();
    } catch (error) {
      check('the case ran to its end', false, error.message.split('\n')[0]);
    }
    if (checks === before && browserName === 'chromium') check('the case made at least one check', false);
  }
  listener?.closeAllConnections();
  listener?.close();
  console.log(`FAIL=${failures} (${checks} checks, ${engine}, ${wanted.join(',')})`);
  process.exit(failures ? 1 : 0);
})().catch((error) => {
  console.error('LỖI', error.message);
  process.exit(2);
});
