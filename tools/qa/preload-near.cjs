/**
 * preload-near.cjs — preload-near Task.K2 (assets/collection-tabs.js), Task.K3 (assets/video-player.js).
 *   node tools/qa/preload-near.cjs <chromium|chrome|firefox|webkit> [ca,…]
 *   Ca: tabs-gate tabs-once tabs-click tabs-fail tabs-life video-gate video-break video-fail video-life (mặc định: cả 9)
 *       tabs-speed video-speed (chrome/chromium; chỉ chạy khi gọi tên)
 *   Trang tĩnh: máy chủ 127.0.0.1 tự dựng (đếm cả request media của WebKit), JS đọc từ THEME_DIR (mặc định ../VN-003-home10),
 *     video là WAV. BASE_DIR (mặc định tools/qa/.state/base-1958d50a) = bản cũ
 *     để so; bản cũ chứa whenNear thì thoát 2. BREAK=no-read|no-silent|no-pending|no-ahead phá bản JS để chứng minh ca bắt được.
 *   Ca *-speed với QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=…: đo trên cửa hàng, ROUNDS (mặc định 5) lượt mỗi bản xen kẽ,
 *     JS cũ/mới trả qua page.route. Không có QA_BASE: chỉ thử đường chạy trên trang tĩnh, số KHÔNG dùng để chấm.
 *   In FAIL=n. Thoát 1 khi trượt, 2 khi không đo được hoặc thiếu lượt.
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const playwright = require('playwright');

const [engine = 'chromium', list = ''] = process.argv.slice(2);
const THEME = process.env.THEME_DIR || path.resolve(__dirname, '../../../VN-003-home10');
const BASE_DIR = process.env.BASE_DIR || path.resolve(__dirname, '.state/base-1958d50a');
const STORE_URL = process.env.QA_BASE || '';
const BREAK = process.env.BREAK || '';
const ROUNDS = Number(process.env.ROUNDS) || 5;
const PHONE = { width: 375, height: 812 };
const DESKTOP = { width: 1440, height: 900 };
const BIG = 8 * 1024 * 1024; // an unread body of this size never finishes
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const BREAKS = {
  'no-read': ["const body = await response.text();\n  if (!response.ok) return null;", "if (!response.ok) return null;\n  const body = await response.text();"],
  'no-silent': ['if (this.isAhead) {', 'if (false) {'],
  'no-pending': ['!this.ahead && !this.pending', '!this.ahead'],
  'no-ahead': ["this.video.preload = 'metadata';", ''],
};

let failed = 0;
let missing = 0;
let skipped = 0;
let current = '';
function check(name, ok, detail) {
  if (!ok) failed += 1;
  console.log(ok ? 'PASS' : 'FAIL', current, name, ok || detail === undefined ? '' : JSON.stringify(detail));
}
// Playwright's WebKit on Windows downloads every <video> although it says preload="none", on 1958d50a too.
const isEagerEngine = engine === 'webkit';
function skip(name) {
  skipped += 1;
  console.log('SKIP', current, name, 'webkit tải media dù preload="none" (1958d50a cũng vậy): CHƯA KIỂM');
}
const checkQuiet = (name, ok, detail) => (isEagerEngine ? skip(name) : check(name, ok, detail));

/* ---------- static fixture ---------- */
function source(dir, file) {
  let code = fs.readFileSync(path.join(dir, 'assets', file), 'utf8').replace(/\r\n/g, '\n');
  const broken = BREAKS[BREAK];
  if (broken && dir === THEME) code = code.replace(broken[0], () => broken[1]);
  return code;
}

function wav(seconds) {
  const size = seconds * 8000;
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + size, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(8000, 24); head.writeUInt32LE(8000, 28);
  head.writeUInt16LE(1, 32); head.writeUInt16LE(8, 34); head.write('data', 36); head.writeUInt32LE(size, 40);
  return Buffer.concat([head, Buffer.alloc(size, 128)]);
}
const SOUND = wav(30);

const tab = (id, handle, on) => `<a id="${id}" data-collection-tab href="/collections/${handle}" data-view-all="All ${handle}"${on ? ' aria-current="true"' : ''}>Tab ${handle}</a>`;
const TABS = `<collection-tabs data-tabs-src="/assets/product-tabs.js" data-limit="4" data-card-sizes="50vw" data-product-card-src="/stub/product-card.js" data-scroll-row-src="/stub/scroll-row.js" data-layout="grid" data-text-loading="Loading" data-text-loaded="Loaded" data-text-error="Error" data-text-empty="Empty">
<div data-collection-tabs-list>${tab('ct1', 'a', true)} ${tab('ct2', 'b')} ${tab('ct3', 'c')}</div>
<div data-collection-tabs-panels><div data-collection-tabs-panel><ul data-row-list><li>card of a</li></ul></div></div>
<p data-collection-tabs-status role="status"></p>
<template data-collection-tabs-row><ul data-row-list></ul></template>
<template data-collection-tabs-message><p data-collection-tabs-message-text></p><a data-collection-tabs-message-link></a></template></collection-tabs>`;

const player = (id, mode) => `<video-player id="${id}" data-mode="${mode}">
<video controls playsinline preload="none"${mode === 'auto' ? ' muted loop' : ''}>
<source media="(max-width: 47.99em)" src="/media/${id}-phone.wav" type="audio/wav"><source src="/media/${id}-desk.wav" type="audio/wav"></video>
<button type="button" data-video-toggle hidden aria-label="Play" data-label-play="Play" data-label-pause="Pause">toggle</button>
<span role="status" data-video-status data-label-loading="Loading" data-label-error="Error"></span></video-player>`;

const FIXTURES = {
  tabs: { body: `${TABS}<div style="height:4000px"></div>`, tag: '<script type="module" src="/assets/collection-tabs.js"></script>', file: 'collection-tabs.js', type: 'module' },
  video: { body: `${player('v1', 'click')}${player('v3', 'auto')}<div style="height:3000px"></div>${player('v2', 'click')}<div style="height:3000px"></div>`, tag: '<script defer src="/assets/video-player.js"></script>', file: 'video-player.js', type: 'classic' },
};
const html = (kind, withScript) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0}collection-tabs,video-player{display:block}video{display:block;width:100%;height:200px}button,a{display:inline-block;min-width:80px;min-height:44px}</style>
<div id="gap"></div>${FIXTURES[kind].body}${withScript ? FIXTURES[kind].tag : ''}`;

function sendMedia(req, res) {
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
  const from = range ? Number(range[1]) : 0;
  const to = range && range[2] ? Number(range[2]) : SOUND.length - 1;
  const headers = { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'content-length': to - from + 1, 'cache-control': 'no-store' };
  if (range) headers['content-range'] = `bytes ${from}-${to}/${SOUND.length}`;
  res.writeHead(range ? 206 : 200, headers);
  res.end(SOUND.subarray(from, to + 1));
}

function sendCards(res, url, mode) {
  const list = `<ul data-collection-tab-cards><li>card of ${url.pathname.slice(-1)}</li></ul>`;
  const status = Number(mode) || 200;
  const body = status !== 200 ? 'x'.repeat(BIG) : mode === 'other' ? '<form action="/password"><input type="password"></form>' : list;
  res.writeHead(status, { 'content-type': 'text/html', 'cache-control': 'no-store' });
  res.end(body);
}

// server.set changes its behaviour during a case; server.media and server.cards list what reached it.
async function serve(kind, dir, set) {
  const state = { set, media: [], cards: [] };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const script = (body) => { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(body); };
    if (url.pathname.startsWith('/assets/')) return script(source(dir, path.basename(url.pathname)));
    if (url.pathname.startsWith('/stub/')) return script('');
    if (url.pathname.startsWith('/media/')) {
      state.media.push(path.basename(url.pathname, '.wav'));
      await sleep(state.set.mediaDelay || 0);
      if (state.set.media === 'drop') return req.socket.destroy();
      if (state.set.media) { res.writeHead(state.set.media); return res.end(); }
      return sendMedia(req, res);
    }
    if (url.searchParams.get('section_id') === 'collection-tab-cards') {
      state.cards.push(url.pathname.slice(-1));
      await sleep(state.set.cardsDelay || 0);
      if (state.set.cards === 'drop') return req.socket.destroy();
      return sendCards(res, url, state.set.cards);
    }
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(html(kind, state.set.script !== false));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  state.url = `http://127.0.0.1:${server.address().port}/`;
  state.close = () => { server.closeAllConnections(); server.close(); };
  return state;
}

// Counts the listeners and observers of the gate, and can stand in for data saver.
function spy(isSaving) {
  const signals = [];
  const observers = new Set();
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (this === window && type === 'scroll' && options?.signal) signals.push(options.signal);
    return add.call(this, type, listener, options);
  };
  const Observer = window.IntersectionObserver;
  window.IntersectionObserver = class extends Observer {
    constructor(callback, options) { super(callback, options); this.isGate = /^\d+px/.test(options?.rootMargin || ''); }
    observe(target) { if (this.isGate) observers.add(this); super.observe(target); }
    disconnect() { observers.delete(this); super.disconnect(); }
  };
  window.qaGate = () => ({ listeners: signals.filter((s) => !s.aborted).length, observers: observers.size });
  if (isSaving) Object.defineProperty(Navigator.prototype, 'connection', { configurable: true, get: () => ({ saveData: true }) });
}

async function open(browser, kind, { viewport = DESKTOP, dir = THEME, save = false, wait = true, ...set } = {}) {
  const server = await serve(kind, dir, set);
  const context = await browser.newContext({ viewport });
  await context.addInitScript(spy, save);
  const page = await context.newPage();
  const t = { page, server, errors: [], finished: [], stopped: [] };
  page.on('pageerror', (error) => t.errors.push(error.message));
  page.on('requestfinished', (request) => request.url().includes('section_id') && t.finished.push(request.url()));
  page.on('requestfailed', (request) => request.url().includes('section_id') && t.stopped.push(request.url()));
  await page.goto(server.url, { waitUntil: 'load' });
  if (wait && set.script !== false) await ready(t, kind);
  t.close = async () => { await context.close(); server.close(); };
  return t;
}
const ready = (t, kind) => t.page.waitForFunction((k) => (k === 'tabs'
  ? document.querySelector('collection-tabs[data-upgraded]')
  : document.querySelector('video-player[data-state]')), kind, { timeout: 10000 });

// Puts the first element `distance` px below the screen, then scrolls 10 px (the first scroll).
async function approach(t, distance, settle = 1200) {
  await t.page.evaluate((d) => {
    if (d !== null) document.getElementById('gap').style.height = `${innerHeight + d}px`;
    scrollTo(0, 10);
  }, distance);
  await sleep(settle);
}
const gate = (t) => t.page.evaluate(() => window.qaGate());
// The auto player plays as soon as it is on screen: only the click players are judged.
const clickMedia = (t) => t.server.media.filter((name) => !name.startsWith('v3'));
const move = async (t, selector) => {
  await t.page.evaluate((s) => { const e = document.querySelector(s); e.parentElement.insertBefore(e, e.nextSibling); }, selector);
  await sleep(500);
};
const press = (t, selector) => t.page.evaluate((s) => document.querySelector(s).click(), selector);
const hover = (t, selector) => t.page.evaluate((s) => document.querySelector(s)
  .dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })), selector);

const tabsNow = (t) => t.page.evaluate(() => {
  const root = document.querySelector('collection-tabs');
  const panels = root.querySelector('[data-collection-tabs-panels]');
  const shown = [...panels.children].find((p) => !p.hidden);
  return {
    focus: document.activeElement.id || document.activeElement.tagName,
    ariaBusy: panels.getAttribute('aria-busy'),
    dataBusy: root.querySelectorAll('[data-busy]').length,
    status: root.querySelector('[role="status"]').textContent,
    panels: panels.innerHTML,
    shown: shown?.textContent.trim(),
    state: shown?.dataset.state,
  };
});
const playerNow = (t, id = 'v1') => t.page.evaluate((i) => {
  const root = document.getElementById(i);
  const video = root.querySelector('video');
  return {
    state: root.dataset.state,
    preload: video.preload,
    error: root.hasAttribute('data-error'),
    status: root.querySelector('[role="status"]').textContent,
    label: root.querySelector('button').getAttribute('aria-label'),
    focus: document.activeElement === root.querySelector('button') ? 'toggle' : document.activeElement.tagName,
    src: video.currentSrc.split('/').pop(),
    time: video.currentTime,
    paused: video.paused,
  };
}, id);
const playing = (t, after = 0.2) => t.page.waitForFunction((min) => {
  const video = document.querySelector('#v1 video');
  return !video.paused && video.currentTime > min && document.getElementById('v1').dataset.state === 'playing';
}, after, { timeout: 15000 }).then(() => true, () => false);

/* ---------- cases: tabs ---------- */
const CASES = {
  async 'tabs-gate'(browser) {
    let t = await open(browser, 'tabs');
    await sleep(5000);
    check('P1 on screen, not scrolled, load + 5 s: 0 requests', t.server.cards.length === 0, t.server.cards);
    await t.close();
    for (const viewport of [PHONE, DESKTOP]) {
      const at = viewport.width;
      t = await open(browser, 'tabs', { viewport });
      await approach(t, Math.round(viewport.height * 1.5));
      check(`N1 ${at}: 1.5 screens away: 0`, t.server.cards.length === 0, t.server.cards);
      await t.close();
      t = await open(browser, 'tabs', { viewport, cardsDelay: 1500 });
      await t.page.focus('#ct1');
      await t.page.evaluate((d) => { document.getElementById('gap').style.height = `${innerHeight + d}px`; }, 600);
      const before = await tabsNow(t);
      await approach(t, null, 600);
      const during = await tabsNow(t);
      await sleep(1600);
      const after = await tabsNow(t);
      check(`N1 ${at}: 600 px away: 1 request, the next tab`, t.server.cards.join() === 'b', t.server.cards);
      const same = JSON.stringify(before) === JSON.stringify(during) && JSON.stringify(before) === JSON.stringify(after);
      check(`A1 ${at}: focus, busy, live region, panels unchanged during and after`, t.server.cards.length === 1 && same, { before, during, after, cards: t.server.cards });
      await t.close();
    }
    t = await open(browser, 'tabs', { script: false });
    await approach(t, 600, 200);
    await sleep(2000);
    await t.page.addScriptTag({ url: `${t.server.url}assets/collection-tabs.js`, type: 'module' });
    await sleep(1500);
    check('N1 scrolled 2 s before the file ran: 1 request', t.server.cards.join() === 'b', t.server.cards);
    await t.close();
    t = await open(browser, 'tabs', { save: true });
    await approach(t, 100, 2000);
    check('P1 data saver, scrolled, near: 0 requests', t.server.cards.length === 0, t.server.cards);
    await t.close();
    for (const status of [404, 429, 500]) {
      t = await open(browser, 'tabs', { cards: status });
      await approach(t, 600, 4000);
      check(`P1 ${status}: 1 request and its body is read (finished)`, t.server.cards.length === 1 && t.finished.length === 1, { cards: t.server.cards, finished: t.finished.length });
      await t.close();
    }
  },

  async 'tabs-once'(browser) {
    // Hover: tab 3, so a fetch ahead of tab 2 would drop it. Press: tab 2, still pending when the gate opens,
    // so a fetch ahead would ask for tab 3.
    for (const [name, act, selector, asked] of [['hovered tab 3', hover, '#ct3', 'c'], ['pressed tab 2', press, '#ct2', 'b']]) {
      const t = await open(browser, 'tabs', { cardsDelay: 2500 });
      await act(t, selector);
      await sleep(400);
      await approach(t, 100, 3200);
      check(`N2 ${name} before the gate: not dropped, nothing fetched ahead`, t.server.cards.join() === asked && t.stopped.length === 0, { cards: t.server.cards, stopped: t.stopped });
      await t.close();
    }
    let t = await open(browser, 'tabs');
    await approach(t, 100);
    await press(t, '#ct2');
    await sleep(600);
    await t.page.evaluate(() => scrollTo(0, 3000));
    await sleep(500);
    await t.page.evaluate(() => scrollTo(0, 0));
    await sleep(1200);
    check('N2 after the gate: change tab, scroll again: no new request', t.server.cards.join() === 'b', t.server.cards);
    await t.close();
    t = await open(browser, 'tabs');
    await press(t, '#ct3');
    await sleep(1000);
    await approach(t, 100);
    check('N2 last tab selected at the gate: nothing fetched ahead', t.server.cards.join() === 'c', t.server.cards);
    await t.close();
    t = await open(browser, 'tabs');
    await press(t, '#ct2');
    await sleep(1000);
    await approach(t, 100);
    check('tab 2 loaded before the gate: tab 3, the one after it, is fetched', t.server.cards.join() === 'b,c', t.server.cards);
    await t.close();
  },

  async 'tabs-click'(browser) {
    for (const [selector, shown, requests] of [['#ct2', 'card of b', 'b'], ['#ct3', 'card of c', 'b,c']]) {
      const t = await open(browser, 'tabs', { cardsDelay: 2000 });
      await approach(t, 100, 500);
      const sent = t.server.cards.join();
      await press(t, selector);
      await sleep(3000);
      const now = await tabsNow(t);
      check(`N3 press ${selector} while tab 2 is being fetched: ${requests}`, sent === 'b' && t.server.cards.join() === requests && now.shown === shown && now.state === 'ready', { sent, cards: t.server.cards, now });
      await t.close();
    }
  },

  async 'tabs-fail'(browser) {
    for (const mode of [404, 429, 'drop', 'other']) {
      const t = await open(browser, 'tabs', { cards: mode });
      await t.page.focus('#ct1');
      await t.page.evaluate(() => { document.getElementById('gap').style.height = `${innerHeight + 100}px`; });
      const before = await tabsNow(t);
      await approach(t, null, 3000);
      const after = await tabsNow(t);
      const asked = t.server.cards.length;
      check(`N3 ${mode}: asked ahead, nothing changes on screen`, asked >= 1 && JSON.stringify(before) === JSON.stringify(after), { asked, before, after });
      t.server.set.cards = undefined;
      await press(t, '#ct2');
      await sleep(1500);
      const now = await tabsNow(t);
      check(`N3 ${mode}: the press asks again and shows the cards`, t.server.cards.length === asked + 1 && now.shown === 'card of b', { asked, cards: t.server.cards, now });
      check(`N3 ${mode}: no error`, t.errors.length === 0, t.errors);
      await t.close();
    }
  },

  async 'tabs-life'(browser) {
    const t = await open(browser, 'tabs');
    const is = async (name, listeners, observers) => {
      const now = await gate(t);
      check(`R1 ${name}: ${listeners} scroll listener, ${observers} observer`, now.listeners === listeners && now.observers === observers, now);
    };
    const replace = async () => {
      await t.page.evaluate(async () => {
        const doc = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
        document.querySelector('collection-tabs').replaceWith(document.adoptNode(doc.querySelector('collection-tabs')));
      });
      await ready(t, 'tabs');
      await sleep(300);
    };
    await move(t, 'collection-tabs');
    await move(t, 'collection-tabs');
    await is('moved twice before a scroll', 1, 0);
    await approach(t, 3000, 500);
    await is('scrolled, far', 1, 1);
    await move(t, 'collection-tabs');
    await is('moved', 1, 1);
    await replace();
    await is('HTML replaced', 1, 1);
    await t.page.setViewportSize({ width: 1440, height: 1000 });
    await sleep(500);
    await is('screen height changed, still far', 1, 1);
    await t.page.evaluate(() => { window.qaKept = document.querySelector('collection-tabs'); window.qaKept.remove(); });
    await sleep(300);
    await is('removed', 0, 0);
    await t.page.evaluate(() => document.getElementById('gap').after(window.qaKept));
    await sleep(800);
    await is('put back', 1, 1);
    check('R1 far: no request yet', t.server.cards.length === 0, t.server.cards);
    await t.page.setViewportSize({ width: 1440, height: 3100 });
    await sleep(1500);
    check('R1 a taller screen brings it within one screen: 1 request', t.server.cards.join() === 'b', t.server.cards);
    await is('after the gate', 0, 0);
    await move(t, 'collection-tabs');
    await is('moved after the gate', 0, 0);
    check('R1 still 1 request, no error', t.server.cards.length === 1 && t.errors.length === 0, { cards: t.server.cards, errors: t.errors });
    await t.close();
  },

  /* ---------- cases: video ---------- */
  async 'video-gate'(browser) {
    let t = await open(browser, 'video');
    await sleep(5000);
    const idle = await playerNow(t);
    check('P1 on screen, not scrolled, load + 5 s: click players "none"', idle.preload === 'none', idle);
    checkQuiet('P1 on screen, not scrolled, load + 5 s: click players ask for nothing', !clickMedia(t).length, t.server.media);
    await t.close();
    for (const viewport of [PHONE, DESKTOP]) {
      const at = viewport.width;
      const file = at < 768 ? 'v1-phone' : 'v1-desk';
      t = await open(browser, 'video', { viewport });
      await approach(t, Math.round(viewport.height * 1.5));
      check(`N1 ${at}: 1.5 screens away: "none"`, (await playerNow(t)).preload === 'none');
      checkQuiet(`N1 ${at}: 1.5 screens away: 0 media`, !clickMedia(t).length, t.server.media);
      await t.close();
      t = await open(browser, 'video', { viewport });
      await approach(t, 600, 2000);
      const all = [await playerNow(t), await playerNow(t, 'v2'), await playerNow(t, 'v3')];
      const preloads = all.map((p) => p.preload).join();
      check(`N1 ${at}: near click "metadata", far click and auto "none"`, preloads === 'metadata,none,none', preloads);
      checkQuiet(`N1 ${at}: only ${file} is asked for`, clickMedia(t).length > 0 && clickMedia(t).every((m) => m === file), t.server.media);
      await t.close();
    }
    t = await open(browser, 'video', { script: false });
    await approach(t, 600, 200);
    await sleep(2000);
    await t.page.addScriptTag({ url: `${t.server.url}assets/video-player.js` });
    await sleep(2000);
    check('N1 scrolled 2 s before the file ran: "metadata"', (await playerNow(t)).preload === 'metadata' && t.server.media.includes('v1-desk'), t.server.media);
    await t.close();
    t = await open(browser, 'video', { save: true });
    await approach(t, 100, 2000);
    const saved = await playerNow(t);
    check('P1 data saver, scrolled, near: "none"', saved.preload === 'none', saved);
    checkQuiet('P1 data saver, scrolled, near: click players ask for nothing', !clickMedia(t).length, t.server.media);
    await t.close();
  },

  async 'video-break'(browser) {
    if (isEagerEngine) return skip('N2, A1 (AC đòi chrome)');
    for (const [from, to, file] of [[DESKTOP, PHONE, 'v1-phone.wav'], [PHONE, DESKTOP, 'v1-desk.wav']]) {
      for (const when of ['before', 'after']) {
        const t = await open(browser, 'video', { viewport: from });
        if (when === 'after') await approach(t, 100);
        await t.page.setViewportSize(to);
        await sleep(300);
        if (when === 'before') await approach(t, 100);
        await t.page.click('#v1 button');
        const isPlaying = await playing(t);
        const now = await playerNow(t);
        const wrong = when === 'before' && t.server.media.includes(file.includes('phone') ? 'v1-desk' : 'v1-phone');
        check(`N2 ${from.width} to ${to.width} ${when} the gate: plays ${file}`, isPlaying && now.src === file && !wrong, { now, media: t.server.media });
        await t.close();
      }
    }
    // Crossed while the file had not run yet: there was no listener to see it.
    for (const [from, to, file] of [[DESKTOP, PHONE, 'v1-phone'], [PHONE, DESKTOP, 'v1-desk']]) {
      const late = await open(browser, 'video', { viewport: from, script: false });
      await late.page.setViewportSize(to);
      await sleep(300);
      await late.page.addScriptTag({ url: `${late.server.url}assets/video-player.js` });
      await ready(late, 'video');
      await approach(late, 100);
      await late.page.click('#v1 button');
      const isPlaying = await playing(late);
      const now = await playerNow(late);
      const wrong = late.server.media.includes(file === 'v1-phone' ? 'v1-desk' : 'v1-phone');
      check(`N2 ${from.width} to ${to.width} before the file ran: plays ${file}.wav`, isPlaying && now.src === `${file}.wav` && !wrong, { now, media: late.server.media });
      await late.close();
    }

    const t = await open(browser, 'video');
    await t.page.click('#v1 button');
    await playing(t, 1);
    await t.page.click('#v1 button');
    const paused = await playerNow(t);
    await t.page.setViewportSize(PHONE);
    await sleep(300);
    await t.page.evaluate(() => scrollTo(0, 10));
    await sleep(1500);
    const kept = await playerNow(t);
    check('N2 pressed before the gate: position, source and preload kept', kept.time >= paused.time && paused.time > 1 && kept.src === 'v1-desk.wav' && kept.preload === paused.preload, { paused, kept });
    await t.page.click('#v1 button');
    check('N2 resumes where it was', await playing(t, paused.time + 0.1), await playerNow(t));
    await t.close();

    const run = async (dir) => {
      const side = await open(browser, 'video', { dir, mediaDelay: 3000 });
      const steps = [];
      const read = async () => { const { state, label, status, focus, error } = await playerNow(side); steps.push({ state, label, status, focus, error }); };
      await approach(side, 100, 300);
      await read();
      await side.page.focus('#v1 button');
      await side.page.keyboard.press('Enter');
      await sleep(900);
      await read();
      await playing(side);
      await read();
      await side.close();
      return steps;
    };
    const [now, before] = await Promise.all([run(THEME), run(BASE_DIR)]);
    check('A1 name, focus, live region before, during and after the press: as 1958d50a', JSON.stringify(now) === JSON.stringify(before) && now[0].status === '' && now[1].status === 'Loading', { now, before });
  },

  async 'video-fail'(browser) {
    if (isEagerEngine) return skip('N3, A1 (AC đòi chrome, Firefox)');
    for (const mode of [404, 'drop']) {
      const t = await open(browser, 'video', { media: mode });
      await approach(t, 100, 2500);
      const quiet = await playerNow(t);
      check(`N3 ${mode} ahead: asked, no error, live region empty`, clickMedia(t).length > 0 && !quiet.error && quiet.status === '' && quiet.state === 'idle' && quiet.label === 'Play', { quiet, media: t.server.media });
      await move(t, '#v1');
      const moved = await playerNow(t);
      check(`N3 ${mode}: still silent after the element is moved`, !moved.error && moved.status === '', moved);
      t.server.set.media = undefined;
      await t.page.click('#v1 button');
      check(`N3 ${mode}: network back, the press plays`, await playing(t) && !(await playerNow(t)).error, await playerNow(t));
      check(`N3 ${mode}: no error thrown`, t.errors.length === 0, t.errors);
      await t.close();

      const run = async (dir) => {
        const side = await open(browser, 'video', { dir, media: mode });
        await approach(side, 100, 2500);
        await side.page.click('#v1 button');
        await sleep(2500);
        const { state, error, status, label, focus } = await playerNow(side);
        await side.close();
        return { state, error, status, label, focus };
      };
      const [now, before] = await Promise.all([run(THEME), run(BASE_DIR)]);
      check(`N3 ${mode}, A1: still broken, the press reports it as 1958d50a`, now.error && JSON.stringify(now) === JSON.stringify(before), { now, before });
    }
  },

  async 'video-life'(browser) {
    const t = await open(browser, 'video');
    const is = async (name, listeners, observers) => {
      const now = await gate(t);
      check(`R1 ${name}: ${listeners} scroll listeners, ${observers} observers`, now.listeners === listeners && now.observers === observers, now);
    };
    await move(t, '#v1');
    await move(t, '#v1');
    await is('two click players, one moved twice', 2, 0);
    await approach(t, 3000, 500);
    await is('scrolled, far', 2, 2);
    await move(t, '#v1');
    await move(t, '#v1');
    await is('moved twice', 2, 2);
    await t.page.evaluate(() => { window.qaKept = document.getElementById('v1'); window.qaKept.remove(); });
    await sleep(300);
    await is('one removed', 1, 1);
    await t.page.evaluate(() => document.getElementById('gap').after(window.qaKept));
    await t.page.evaluate(() => { document.getElementById('gap').style.height = `${innerHeight + 100}px`; });
    await sleep(1500);
    await is('near: that gate is gone', 1, 1);
    await move(t, '#v1');
    await is('moved after the gate', 1, 1);
    check('R1 "metadata", no error', (await playerNow(t)).preload === 'metadata' && t.errors.length === 0, t.errors);
    await t.close();
  },

  /* ---------- speed ---------- */
  'tabs-speed': (browser) => speed(browser, 'tabs'),
  'video-speed': (browser) => speed(browser, 'video'),
};

/* ---------- speed: pointerdown to result, both builds taking turns ---------- */
const DEVICES = [
  { name: '375', viewport: PHONE, net: { latency: 80, down: 9e6 }, context: { isMobile: true, hasTouch: true }, cpu: 4 },
  { name: '1440', viewport: DESKTOP, net: { latency: 40, down: 2e7 }, context: {}, cpu: 1 },
];
const TARGETS = {
  tabs: {
    ready: 'collection-tabs[data-upgraded]', own: /section_id=collection-tab-cards/,
    find: () => document.querySelector('collection-tabs').querySelectorAll('[data-collection-tab]')[1],
    done: () => { const tab = document.querySelector('collection-tabs').querySelectorAll('[data-collection-tab]')[1]; const panel = document.getElementById(tab.getAttribute('aria-controls')); return panel && !panel.hidden && panel.dataset.state === 'ready' && performance.now(); },
  },
  video: {
    ready: 'video-player[data-mode="click"][data-state]', own: /\.(mp4|wav)(\?|$)/,
    find: () => document.querySelector('video-player[data-mode="click"] [data-video-toggle]'),
    done: () => window.qaPlayedAt,
  },
};

async function openSpeed(kind, dir, device) {
  if (!STORE_URL) {
    const own = await playwright.chromium.launch(engine === 'chrome' ? { channel: 'chrome' } : {});
    const context = await own.newContext({ viewport: device.viewport, ...device.context });
    const server = await serve(kind, dir, {});
    const page = await context.newPage();
    await page.goto(server.url, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('gap').style.height = `${innerHeight * 2}px`; });
    return { page, close: async () => { await own.close(); server.close(); } };
  }
  const { openPreview } = require('./preview.cjs');
  const { browser: own, page } = await openPreview({
    path: '/', noPopup: true, viewport: device.viewport, contextOptions: device.context,
    launchOptions: engine === 'chrome' ? { channel: 'chrome' } : {},
  });
  const hits = { count: 0 };
  const file = FIXTURES[kind].file;
  await page.route((url) => url.pathname.endsWith(`/assets/${file}`), (route) => {
    hits.count += 1;
    return route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: source(dir, file) });
  });
  await page.reload({ waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('lost the storefront session');
  return { page, hits, close: () => own.close() };
}

// One press: returns { ms, kb } or throws.
async function measure(kind, dir, device) {
  const target = TARGETS[kind];
  const t = await openSpeed(kind, dir, device);
  try {
    const { page } = t;
    await page.waitForSelector(target.ready, { state: 'attached', timeout: 20000 });
    if (t.hits && !t.hits.count) throw new Error('page.route never matched the script');
    await sleep(1000);
    const cdp = await page.context().newCDPSession(page);
    const urls = new Map();
    const received = [];
    cdp.on('Network.requestWillBeSent', ({ requestId, request }) => urls.set(requestId, request.url));
    cdp.on('Network.dataReceived', ({ requestId, encodedDataLength }) => { received.push([urls.get(requestId) || '', encodedDataLength]); });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: device.net.latency, downloadThroughput: device.net.down / 8, uploadThroughput: 3e6 / 8 });
    if (device.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: device.cpu });
    await page.evaluate((control) => {
      window.qaTarget = control;
      window.qaTarget.scrollIntoView({ block: 'center', behavior: 'instant' });
      if (scrollY === 0) scrollTo(0, 1); // the gate waits for a first scroll, which a customer always makes
      addEventListener('pointerdown', () => { window.qaDownAt ??= performance.now(); }, { capture: true, once: true });
      // Only the pressed player: an autoplay video on screen fires "playing" too.
      const player = control.closest('video-player');
      player?.addEventListener('playing', () => { if (window.qaDownAt) window.qaPlayedAt ??= performance.now(); }, { capture: true });
    }, await page.evaluateHandle(target.find));
    // Video bytes: the files of the pressed player only, not the autoplay ones on the page.
    const files = await page.evaluate(() => [...(window.qaTarget.closest('video-player')?.querySelectorAll('source') ?? [])].map((s) => s.src));
    const isOwn = (url) => (files.length ? files.includes(url) : target.own.test(url));
    await sleep(2000);
    const kb = Math.round(received.filter(([url]) => isOwn(url)).reduce((sum, [, size]) => sum + size, 0) / 1024);
    const spot = await page.evaluate(() => {
      const box = window.qaTarget.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      return { x, y, isFree: window.qaTarget.contains(document.elementFromPoint(x, y)) };
    });
    if (!spot.isFree) throw new Error('the control is covered');
    if (device.context.hasTouch) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: spot.x, y: spot.y }] });
      await sleep(80);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(spot.x, spot.y);
      await sleep(300);
      await page.mouse.down();
      await sleep(80);
      await page.mouse.up();
    }
    const done = await page.waitForFunction(target.done, null, { timeout: 20000, polling: 'raf' }).then((h) => h.jsonValue());
    const down = await page.evaluate(() => window.qaDownAt);
    if (!down) throw new Error('no pointerdown seen');
    return { ms: Math.round(done - down), kb };
  } finally {
    await t.close();
  }
}

async function speed(browser, kind) {
  if (!['chrome', 'chromium'].includes(engine)) throw new Error('speed cases need chrome or chromium (CDP)');
  if (!STORE_URL) console.log('NOTE', current, 'trang tĩnh: chỉ thử đường chạy, số KHÔNG dùng để chấm');
  for (const device of DEVICES) {
    const rows = { old: [], new: [] };
    for (let round = 0; round < ROUNDS; round += 1) {
      for (const build of round % 2 ? ['new', 'old'] : ['old', 'new']) {
        try {
          rows[build].push(await measure(kind, build === 'new' ? THEME : BASE_DIR, device));
          console.log('ROW', current, device.name, build, JSON.stringify(rows[build].at(-1)));
        } catch (error) {
          missing += 1;
          console.log('MISSING', current, device.name, build, error.message.split('\n')[0]);
        }
      }
    }
    const summary = Object.fromEntries(Object.entries(rows).map(([build, list]) => {
      const ms = list.map((r) => r.ms).sort((a, b) => a - b);
      return [build, { n: ms.length, min: ms[0], median: ms[ms.length >> 1], max: ms.at(-1), kbBefore: Math.max(0, ...list.map((r) => r.kb)) }];
    }));
    console.log('SUMMARY', current, device.name, JSON.stringify(summary));
    const isComplete = rows.old.length === ROUNDS && rows.new.length === ROUNDS;
    if (STORE_URL) check(`P2 ${device.name}: slowest new < fastest 1958d50a`, isComplete && summary.new.max < summary.old.min, summary);
  }
}

(async () => {
  const names = list ? list.split(',') : Object.keys(CASES).filter((name) => !name.endsWith('speed'));
  const unknown = names.filter((name) => !CASES[name]);
  if (unknown.length) throw new Error(`no such case: ${unknown.join()}`);
  if (BREAK && !BREAKS[BREAK]) throw new Error(`no such BREAK: ${BREAK}`);
  // Comparing the new build with itself would pass for the wrong reason.
  for (const { file } of Object.values(FIXTURES)) {
    if (source(BASE_DIR, file).includes('whenNear')) throw new Error(`BASE_DIR is not the old build: ${file} has whenNear (${BASE_DIR})`);
  }
  const type = engine === 'chrome' ? 'chromium' : engine;
  const browser = await playwright[type].launch(engine === 'chrome' ? { channel: 'chrome' } : {});
  console.log('THEME_DIR', THEME, engine, BREAK);
  for (const name of names) {
    current = name;
    try {
      await CASES[name](browser);
    } catch (error) {
      missing += 1;
      console.log('MISSING', name, error.message.split('\n')[0]);
    }
  }
  await browser.close();
  console.log(`FAIL=${failed}${missing ? ` MISSING=${missing}` : ''}${skipped ? ` SKIP=${skipped}` : ''}`);
  process.exit(missing ? 2 : failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
