/**
 * video-player-auto.cjs: behaviour of section `video` in auto mode on a real page (PRD-23 H1c b-N5).
 *
 * Run from tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/video-player-auto.cjs <engine> <cases> [widths]
 *   engine: chromium | chrome | firefox | webkit (webkit needs the https proxy in QA_BASE)
 *   cases : comma list of a1 (lazy start/stop), a2 (button), a3 (native pause/play), a4 (reduced motion),
 *           a5 (tab hidden, Back), a6 (broken mp4), a7 (next to a click player), a8 (section replaced),
 *           j (script held or blocked)
 *   widths: comma list, default 1440,375
 * Fixture: /?view=qa-home-h1c (v3 auto). Env QA_PATH overrides it.
 * Env QA_JS=<file> serves that copy instead of assets/video-player.js (show a case FAILS on an old build).
 * Env QA_MEDIA_ORIGIN=https://<store> moves the mp4 <source>s there (WebKit).
 * "Tab hidden" is simulated (document.hidden is overridden): headless browsers never hide a page.
 * Output: one JSON line per check. Exit 1 = at least one FAIL, 2 = a route never matched.
 */
const fs = require('fs');
const { openPreview, safeGoto, STORE } = require('./preview.cjs');

const [engine = 'chromium', only = 'a1', sizes = '1440,375'] = process.argv.slice(2);
const PATH = process.env.QA_PATH || '/?view=qa-home-h1c';
const URL_ = `${STORE}${PATH}`;
const MP4 = /\.mp4(\?|$)/;
const JS = /video-player\.js/;
const Q = '[id$="__v3"] video-player';
const Q1 = '[id$="__v1"] video-player';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
let empty = 0;
let width = 1440;
const out = (id, ok, data = {}) => {
  if (ok === false) failed += 1;
  console.log(JSON.stringify({ id, engine, width, ok, ...data }));
};

const spy = () => {
  window.__rej = [];
  window.__shows = [];
  window.__ls = [];
  window.__obs = { made: 0, off: 0 };
  // Media events do not bubble: capture them to know which <video> got data.
  window.__media = [];
  for (const type of ['progress', 'loadedmetadata']) document.addEventListener(type, (e) => window.__media.push(e.target), true);
  addEventListener('unhandledrejection', (e) => window.__rej.push(String(e.reason)));
  addEventListener('pageshow', (e) => window.__shows.push(e.persisted));
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    const name = this === document ? 'document' : this === window ? 'window' : this instanceof MediaQueryList ? 'mql' : null;
    if (name && o?.signal) window.__ls.push({ key: `${name}:${type}`, signal: o.signal });
    return add.call(this, type, fn, o);
  };
  const IO = window.IntersectionObserver;
  window.IntersectionObserver = class extends IO {
    constructor(cb, o) { super(cb, o); this.mine = String(o?.threshold) === '0,0.25'; if (this.mine) window.__obs.made += 1; }
    disconnect() { if (this.mine) window.__obs.off += 1; super.disconnect(); }
  };
};

async function fresh(ctx, { routes = [], reduced = false, waitUntil = 'load', height } = {}) {
  const page = await ctx.newPage();
  await page.setViewportSize({ width, height: height ?? (width < 768 ? 812 : 900) });
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  page.__mp4 = [];
  page.__err = [];
  page.__hits = {};
  page.on('request', (r) => { if (MP4.test(r.url())) page.__mp4.push(r.url().split('/').pop().split('?')[0]); });
  page.on('pageerror', (e) => page.__err.push(e.message.slice(0, 200)));
  await page.addInitScript(spy);
  if (process.env.QA_MEDIA_ORIGIN) {
    await page.addInitScript((origin) => {
      new MutationObserver(() => document.querySelectorAll('video-player source[type="video/mp4"]').forEach((n) => {
        const u = new URL(n.src);
        if (u.origin !== origin) n.src = origin + u.pathname + u.search;
      })).observe(document, { subtree: true, childList: true });
    }, process.env.QA_MEDIA_ORIGIN);
  }
  const all = [...routes];
  if (process.env.QA_JS && !all.some(([n]) => n === 'js')) {
    const body = fs.readFileSync(process.env.QA_JS, 'utf8');
    all.push(['oldjs', JS, (route) => route.fulfill({ contentType: 'text/javascript', body })]);
  }
  for (const [name, match, handler] of all) {
    page.__hits[name] = 0;
    await page.route(match, async (route) => { page.__hits[name] += 1; await handler(route).catch(() => {}); });
  }
  await safeGoto(page, URL_, { waitUntil });
  if (page.url().includes('/password')) throw new Error('redirected to /password');
  if (waitUntil === 'load' && !all.some(([n]) => n === 'js')) {
    await page.waitForFunction((q) => document.querySelector(q)?.dataset.state, Q, { timeout: 10000 });
  }
  return page;
}
const done = async (page, id) => {
  Object.entries(page.__hits).forEach(([name, n]) => { if (!n) { empty += 1; out(`route-${name}`, false, { hits: 0 }); } });
  const rej = await page.evaluate(() => window.__rej);
  if (rej.length || page.__err.length) out(`${id}-errors`, false, { rej, err: page.__err.slice(0, 3) });
  await page.close();
};

const snap = (p, q = Q) => p.evaluate((sel) => {
  const el = document.querySelector(sel);
  const v = el.querySelector('video');
  const t = el.querySelector('[data-video-toggle]');
  const r = el.getBoundingClientRect();
  const a = document.activeElement;
  return {
    state: el.dataset.state ?? null, paused: v.paused, muted: v.muted, loop: v.loop, controls: v.controls,
    t: +v.currentTime.toFixed(2),
    label: t ? (t.getAttribute('aria-label') === t.dataset.labelPlay ? 'play' : t.getAttribute('aria-label') === t.dataset.labelPause ? 'pause' : '?') : null,
    btn: t ? !t.hidden : null,
    focus: a === v ? 'video' : a === t ? 'toggle' : a === document.body ? 'body' : a.tagName,
    ratio: +(Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height).toFixed(2),
  };
}, q);
// Scrolls so that `f` of v3 shows at the bottom edge; f < 0 leaves it wholly below the screen.
const show = (p, f) => p.evaluate(([q, part]) => {
  const r = document.querySelector(q).getBoundingClientRect();
  scrollTo({ top: r.top + scrollY - innerHeight + part * r.height, behavior: 'instant' });
}, [Q, f]);
const past = (p) => p.evaluate((q) => scrollTo({ top: document.querySelector(q).getBoundingClientRect().bottom + scrollY + 100, behavior: 'instant' }), Q);
// What the auto player itself has fetched. The click players of the fixture share its mp4 URL and fetch
// metadata ahead on purpose (assets/video-player.js:82), so requests cannot be counted by URL.
const own = (p) => video(p, (v) => ({ preload: v.preload, ready: v.readyState, buffered: v.buffered.length, events: window.__media.filter((t) => t === v).length }));
const nothing = (o) => o.preload === 'none' && o.ready === 0 && o.buffered === 0 && o.events === 0;
const center = (p) => p.locator(Q).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
const playing = (p, q = Q) => p.waitForFunction((sel) => {
  const v = document.querySelector(sel).querySelector('video');
  return !v.paused && v.currentTime > 0.2 && v.readyState > 2;
}, q, { timeout: 15000 }).then(() => true, () => false);
const advances = async (p) => { const a = (await snap(p)).t; await sleep(700); const b = (await snap(p)).t; return b !== a; };
const still = async (p, ms = 1200) => { await sleep(ms); const s = await snap(p); return s.paused; };
const away = async (p) => { await show(p, -0.5); await sleep(500); await center(p); await sleep(300); };
const video = (p, fn) => p.locator(`${Q} video`).evaluate(fn);
const isHeld = (s) => s.paused && s.state === 'paused' && s.label === 'play';
const isOn = (s) => !s.paused && s.state === 'playing' && s.label === 'pause';
const started = async (ctx, opts) => { const p = await fresh(ctx, opts); await center(p); await playing(p); return p; };

const failedNow = (p) => p.waitForFunction((q) => document.querySelector(q).hasAttribute('data-error'), Q, { timeout: 12000 }).then(() => true, () => false);
const message = (p) => p.evaluate((q) => { const s = document.querySelector(q).querySelector('[data-video-status]'); return s.textContent !== '' && s.textContent === s.dataset.labelError; }, Q);

const CASES = {
  async a1(ctx) {
    const p = await fresh(ctx);
    await sleep(2500);
    let s = await snap(p);
    out('a1-unseen', p.__mp4.length === 0 && s.paused && s.ratio === 0, { mp4: p.__mp4.length, s });
    await show(p, 0.15);
    await sleep(1500);
    s = await snap(p);
    const fetched = await own(p);
    out('a1-15pct-no-start', s.paused && nothing(fetched), { ratio: s.ratio, state: s.state, fetched, mp4All: p.__mp4.length });
    await show(p, 0.27);
    const on = await playing(p);
    s = await snap(p);
    out('a1-27pct-plays', on && isOn(s) && s.muted && s.loop && !s.controls && s.btn, { s, mp4: p.__mp4 });
    await show(p, 0.1);
    const moving = await advances(p);
    s = await snap(p);
    out('a1-10pct-keeps-playing', moving && isOn(s), { ratio: s.ratio, state: s.state });
    await show(p, -0.2);
    await sleep(600);
    s = await snap(p);
    const frozen = !(await advances(p));
    // The name says "Pause" only while playing (assets/video-player.js:116-119).
    out('a1-hidden-below-stops', s.paused && s.state === 'idle' && s.label === 'play' && frozen, { s });
    await center(p);
    await playing(p);
    s = await snap(p);
    out('a1-back-resumes', isOn(s), { t: s.t });
    await past(p);
    await sleep(600);
    s = await snap(p);
    out('a1-hidden-above-stops', s.paused && s.ratio === 0 && s.state === 'idle', { s });
    await center(p);
    await playing(p);
    await video(p, (v) => { v.currentTime = v.duration - 0.4; });
    const looped = await p.waitForFunction((q) => { const v = document.querySelector(q).querySelector('video'); return !v.paused && v.currentTime < v.duration - 1; }, Q, { timeout: 10000 }).then(() => true, () => false);
    await sleep(500);
    s = await snap(p);
    out('a1-loops', looped && isOn(s), { t: s.t, state: s.state });
    await done(p, 'a1');
  },

  async a2(ctx) {
    for (const how of ['mouse', 'Enter', 'Space']) {
      const p = await started(ctx);
      const press = async () => {
        const t = p.locator(`${Q} [data-video-toggle]`);
        if (how === 'mouse') await t.click({ timeout: 8000 });
        else { await t.focus(); await p.keyboard.press(how); }
      };
      await press();
      const a = await snap(p);
      await away(p);
      const stays = await still(p);
      const b = await snap(p);
      out(`a2-${how}-pause`, isHeld(a) && stays && isHeld(b) && b.t === a.t, { a, afterScroll: { state: b.state, t: b.t, label: b.label } });
      await press();
      await playing(p);
      const c = await snap(p);
      out(`a2-${how}-play`, isOn(c) && await advances(p), { state: c.state, label: c.label, focus: c.focus });
      await done(p, `a2-${how}`);
    }
  },

  async a3(ctx) {
    const p = await started(ctx);
    await video(p, (v) => v.pause());
    await sleep(500);
    const a = await snap(p);
    await away(p);
    const stays = await still(p);
    const b = await snap(p);
    out('a3-native-pause', isHeld(a) && stays && isHeld(b), { a: { state: a.state, label: a.label, paused: a.paused }, afterScroll: { state: b.state, label: b.label, paused: b.paused } });
    await video(p, (v) => v.play());
    await playing(p);
    const c = await snap(p);
    await away(p);
    await playing(p);
    const d = await snap(p);
    out('a3-native-play', isOn(c) && isOn(d), { c: { state: c.state, label: c.label }, d: { state: d.state, label: d.label } });
    await video(p, (v) => v.pause());
    await sleep(300);
    await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
    await sleep(800);
    const e = await snap(p);
    out('a3-button-after-native-pause', isOn(e), { state: e.state, label: e.label, paused: e.paused });
    await done(p, 'a3');
  },

  async a4(ctx) {
    const p = await fresh(ctx, { reduced: true });
    await center(p);
    await sleep(2500);
    const a = await snap(p);
    const fetched = await own(p);
    out('a4-reduced-no-autoplay', isHeld(a) && a.btn && nothing(fetched), { a, fetched, mp4All: p.__mp4.length });
    await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
    await playing(p);
    const b = await snap(p);
    await away(p);
    await playing(p);
    const c = await snap(p);
    out('a4-reduced-button-plays', isOn(b) && isOn(c), { b: b.state, c: c.state });
    await done(p, 'a4');
    const q = await started(ctx);
    await q.emulateMedia({ reducedMotion: 'reduce' });
    await sleep(600);
    const d = await snap(q);
    await away(q);
    const stays = await still(q);
    out('a4-reduce-midway-stops', isHeld(d) && stays, { d });
    await q.emulateMedia({ reducedMotion: 'no-preference' });
    await playing(q);
    const e = await snap(q);
    out('a4-reduce-off-resumes', isOn(e), { state: e.state });
    await done(q, 'a4');
  },

  async a5(ctx) {
    const hide = (p, hidden) => p.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    const p = await started(ctx);
    await hide(p, true);
    await sleep(500);
    const a = await snap(p);
    await hide(p, false);
    await playing(p);
    const b = await snap(p);
    // Same rule for a hidden tab: idle, so "Play" (assets/video-player.js:116-119, :333).
    out('a5-tab-hidden-shown', a.paused && a.state === 'idle' && a.label === 'play' && isOn(b), { hidden: a.state, shown: b.state });
    await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
    await hide(p, true);
    await hide(p, false);
    const stays = await still(p);
    const c = await snap(p);
    out('a5-tab-paused-stays', stays && isHeld(c), { state: c.state });
    await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
    await playing(p);
    await p.evaluate(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); });
    await sleep(300);
    const d = await snap(p);
    await p.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
    await playing(p);
    const e = await snap(p);
    // leave() drops "playing" first, so the button reads "Play" (assets/video-player.js:187-190).
    out('a5-pagehide-pageshow-simulated', d.paused && d.label === 'play' && isOn(e), { hide: d.state, show: e.state });
    await safeGoto(p, `${STORE}/pages/contact`, { waitUntil: 'load' });
    await p.goBack({ waitUntil: 'load' });
    await p.waitForFunction((q) => document.querySelector(q)?.dataset.state, Q, { timeout: 10000 });
    await center(p);
    await playing(p);
    const f = await snap(p);
    out('a5-back', isOn(f) && await advances(p), { state: f.state, label: f.label, shows: await p.evaluate(() => window.__shows) });
    await done(p, 'a5');
  },

  async a6(ctx) {
    for (const how of ['abort', '404']) {
      const handler = how === 'abort' ? (r) => r.abort() : (r) => r.fulfill({ status: 404, body: '' });
      const p = await fresh(ctx, { routes: [['mp4', MP4, handler]] });
      await center(p);
      const reported = await failedNow(p);
      await away(p);
      await sleep(800);
      const s = await snap(p);
      const img = await p.locator(`${Q} img`).first().evaluate((i) => ({ ok: i.complete && i.naturalWidth > 0, h: Math.round(i.getBoundingClientRect().height), vis: getComputedStyle(i).visibility }));
      // A file that cannot play leaves the button, data-error and the message; a press tries again
      // (assets/video-player.js:9, :163-183).
      const words = await message(p);
      const before = p.__hits.mp4;
      if (s.btn) await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
      await sleep(1500);
      const again = { asked: p.__hits.mp4 - before, reported: await failedNow(p) };
      out(`a6-${how}`, reported && s.btn && s.paused && s.state === 'idle' && s.label === 'play' && words && img.ok && img.h > 0 && again.asked > 0 && again.reported, { s, words, img, again, hits: p.__hits.mp4 });
      await done(p, `a6-${how}`);
    }
    // Focus on the toggle when the file then fails.
    let release;
    const gate = new Promise((r) => { release = r; });
    const p = await fresh(ctx, { routes: [['mp4', MP4, async (r) => { await gate; await r.abort(); }]] });
    await center(p);
    await p.locator(`${Q} [data-video-toggle]`).focus();
    release();
    const reported = await failedNow(p);
    const s = await snap(p);
    // The button does not leave on a failure (assets/video-player.js:9), so focus stays on it.
    out('a6-focus-kept', reported && s.btn && s.focus === 'toggle', { reported, focus: s.focus, btn: s.btn, hits: p.__hits.mp4 });
    await done(p, 'a6-focus');
  },

  async a7(ctx) {
    // A tall screen keeps v1 and v3 both in view.
    const p = await fresh(ctx, { height: 4000 });
    await playing(p);
    // A click player keeps the sound the server printed (assets/video-player.js:6).
    const v1 = () => p.locator(`${Q1} video`).evaluate((v) => ({ paused: v.paused, asPrinted: v.muted === v.defaultMuted, t: +v.currentTime.toFixed(2) }));
    await p.locator(`${Q1} [data-video-toggle]`).click({ timeout: 8000 });
    await playing(p, Q1);
    await sleep(800);
    let s = await snap(p);
    let o = await v1();
    out('a7-click-player-does-not-stop-auto', isOn(s) && !o.paused && o.asPrinted, { v3: s.state, ratio: s.ratio, v1: o });
    await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
    await p.locator(`${Q} [data-video-toggle]`).click({ timeout: 8000 });
    await playing(p);
    await sleep(500);
    s = await snap(p);
    o = await v1();
    out('a7-auto-does-not-stop-click-player', isOn(s) && !o.paused && o.asPrinted, { v3: s.state, v1: o });
    await done(p, 'a7');
  },

  async a8(ctx) {
    const p = await started(ctx);
    const count = () => p.evaluate(() => {
      const c = {};
      window.__ls.filter((l) => !l.signal.aborted).forEach((l) => { c[l.key] = (c[l.key] ?? 0) + 1; });
      return { c: Object.fromEntries(Object.entries(c).sort()), obs: window.__obs.made - window.__obs.off };
    });
    const before = await count();
    const olds = [];
    for (let i = 0; i < 3; i += 1) {
      await p.evaluate(async (q) => {
        const section = document.querySelector(q).closest('.shopify-section');
        const html = await (await fetch(location.href)).text();
        const next = new DOMParser().parseFromString(html, 'text/html').getElementById(section.id);
        (window.__olds ||= []).push(section.querySelector('video'));
        section.outerHTML = next.outerHTML;
      }, Q);
      await center(p);
      olds.push(await playing(p));
    }
    const after = await count();
    const old = await p.evaluate(() => window.__olds.map((v) => v.paused && !v.isConnected));
    const s = await snap(p);
    out('a8-swap3', old.every(Boolean) && olds.every(Boolean) && JSON.stringify(before) === JSON.stringify(after) && isOn(s), { oldStopped: old, newPlay: olds, before, after });
    await done(p, 'a8');
  },

  async j(ctx) {
    for (const native of ['pause', 'play']) {
      let release;
      const gate = new Promise((r) => { release = r; });
      const body = process.env.QA_JS ? fs.readFileSync(process.env.QA_JS, 'utf8') : null;
      const p = await fresh(ctx, { waitUntil: 'commit', routes: [['js', JS, async (r) => { await gate; if (body) await r.fulfill({ contentType: 'text/javascript', body }); else await r.continue(); }]] });
      await p.waitForSelector(`${Q} video`, { state: 'attached' });
      await sleep(1000);
      await center(p);
      await video(p, (v) => v.play());
      await playing(p);
      if (native === 'pause') await video(p, (v) => v.pause());
      release();
      await p.waitForFunction((q) => document.querySelector(q)?.dataset.state, Q, { timeout: 15000 });
      await sleep(800);
      await away(p);
      await sleep(800);
      const s = await snap(p);
      out(`j-early-native-${native}`, native === 'pause' ? isHeld(s) : isOn(s), { state: s.state, label: s.label, paused: s.paused });
      await done(p, 'j');
    }
    const p = await fresh(ctx, { routes: [['js', JS, (r) => r.abort()]] });
    await center(p);
    await sleep(1000);
    const s = await snap(p);
    out('j-script-blocked', s.controls && !s.btn && s.paused, { controls: s.controls, btn: s.btn });
    await done(p, 'j');
  },
};

(async () => {
  const wanted = only.split(',');
  const browserName = engine === 'chrome' ? 'chromium' : engine;
  const launchOptions = engine === 'chrome' ? { channel: 'chrome' } : {};
  const { browser, context, page } = await openPreview({ path: PATH, browserName, launchOptions, viewport: { width: 1440, height: 900 } });
  await page.close();
  for (const w of sizes.split(',').map(Number)) {
    width = w;
    for (const name of wanted) {
      try {
        await CASES[name](context);
      } catch (e) {
        out(name, false, { crashed: e.message.split('\n')[0] });
        if (/BLOCKED_429|password/.test(e.message)) break;
      }
      for (const pg of context.pages()) await pg.close().catch(() => {});
    }
  }
  await browser.close();
  process.exit(empty ? 2 : failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
