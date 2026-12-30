/**
 * video-player.cjs: behaviour of section `video` in click mode on a real page (PRD-23 H1c b-N1..N4, N6).
 *
 * Run from tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/video-player.cjs <engine> <cases>
 *   engine: chromium | chrome | firefox | webkit (webkit needs the https proxy in QA_BASE)
 *   cases : comma list: probe,n1,n2,n2js,n3,n3js,n4,n4fs,n6,n6back,n6swap
 * Fixture: /?view=qa-home-h1c (v1 click; v2 click + phone video; v3 auto). Env QA_PATH overrides it.
 * Env QA_MEDIA_ORIGIN=https://<store> moves the mp4 <source>s there (WebKit cannot load media through the
 * https proxy). page.route does not see WebKit media requests, so delayed/blocked mp4 cases report hits=0 there.
 * The player's one control is button[data-video-toggle]; JS takes the native controls away for good
 * (assets/video-player.js:109,112). "Cover shown" = the <video> is hidden over its cover picture
 * (click mode, idle or loading: sections/video.liquid:289).
 * Env QA_JS=<file> serves that copy instead of assets/video-player.js (show a case FAILS on a broken build).
 * Output: one JSON line per check. "hits" counts page.route matches; a routed case with hits=0 fails.
 * Exit 1 = at least one FAIL, 2 = a route never matched.
 */
const { openPreview, safeGoto, STORE } = require('./preview.cjs');

const [engine = 'chromium', only = 'probe'] = process.argv.slice(2);
const PATH = process.env.QA_PATH || '/?view=qa-home-h1c';
const URL_ = `${STORE}${PATH}`;
const MP4 = /\.mp4(\?|$)/;
const JS = /video-player\.js/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
let empty = 0;
const out = (id, ok, data) => {
  if (ok === false) failed += 1;
  console.log(JSON.stringify({ id, engine, ok, ...data }));
};

// Runs before page scripts: records play() calls, rejections and pageshow.
const spy = () => {
  window.__plays = [];
  window.__rej = [];
  window.__shows = [];
  addEventListener('unhandledrejection', (e) => window.__rej.push(String(e.reason)));
  addEventListener('pageshow', (e) => window.__shows.push(e.persisted));
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    window.__plays.push({
      section: this.closest('.shopify-section')?.id.split('__').pop(),
      event: window.event?.type ?? null,
      activation: navigator.userActivation?.isActive ?? null,
    });
    return play.apply(this, args);
  };
};

const sel = (s) => `[id$="__${s}"] video-player`;
const video = (p, s) => p.locator(`${sel(s)} video`);
const toggle = (p, s) => p.locator(`${sel(s)} [data-video-toggle]`);

const snap = (p, s) => p.evaluate((q) => {
  const el = document.querySelector(q);
  const v = el.querySelector('video');
  const c = el.querySelector('[data-video-toggle]');
  const status = el.querySelector('[data-video-status]');
  const a = document.activeElement;
  return {
    state: el.dataset.state ?? null, paused: v.paused, muted: v.muted, controls: v.controls,
    btn: !c.hidden, asPrinted: v.muted === v.defaultMuted, vis: getComputedStyle(v).visibility, t: +v.currentTime.toFixed(2),
    label: c.getAttribute('aria-label') === c.dataset.labelPlay ? 'play' : c.getAttribute('aria-label') === c.dataset.labelPause ? 'pause' : '?',
    error: el.hasAttribute('data-error'), saidError: status.textContent === status.dataset.labelError,
    focus: a === v ? 'video' : a === c ? 'toggle' : a === document.body ? 'body' : `${a.tagName}.${a.className}`.slice(0, 60),
    src: v.currentSrc.split('/').pop().split('?')[0], err: v.error?.code ?? null, net: v.networkState,
  };
}, sel(s));

const waitState = (p, s, state, timeout = 20000) => p.waitForFunction(
  ([q, st]) => document.querySelector(q)?.dataset.state === st, [sel(s), state], { timeout },
).then(() => true, () => false);
const waitTime = (p, s, min = 0.2) => p.waitForFunction(
  ([q, m]) => { const v = document.querySelector(q).querySelector('video'); return !v.paused && v.currentTime > m; },
  [sel(s), min], { timeout: 20000 },
).then(() => true, () => false);
const seekEnd = (p, s) => video(p, s).evaluate((v) => { v.currentTime = v.duration - 0.3; });
const center = (p, s) => p.locator(sel(s)).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
const click = async (p, s) => { await center(p, s); await toggle(p, s).click({ timeout: 8000 }); };
const report = (p) => p.evaluate(() => ({ rej: window.__rej, plays: window.__plays }));
const fileNames = (p, s) => video(p, s).evaluate((v) => [...v.querySelectorAll('source')].map((x) => x.src.split('/').pop().split('?')[0]));

async function fresh(ctx, { viewport = { width: 1440, height: 900 }, routes = [], init, waitUntil = 'load' } = {}) {
  const page = await ctx.newPage();
  await page.setViewportSize(viewport);
  page.__mp4 = [];
  page.__err = [];
  page.__hits = {};
  page.on('request', (r) => { if (MP4.test(r.url())) page.__mp4.push(r.url().split('/').pop().split('?')[0]); });
  page.on('pageerror', (e) => page.__err.push(`pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') page.__err.push(`${m.text()} @${m.location().url}`.slice(0, 300)); });
  await page.addInitScript(spy);
  if (process.env.QA_MEDIA_ORIGIN) {
    await page.addInitScript((origin) => {
      const swap = () => document.querySelectorAll('video-player source[type="video/mp4"]').forEach((n) => {
        const u = new URL(n.src);
        if (u.origin !== origin) n.src = origin + u.pathname + u.search;
      });
      new MutationObserver(swap).observe(document, { subtree: true, childList: true });
    }, process.env.QA_MEDIA_ORIGIN);
  }
  if (init) await page.addInitScript(init);
  const all = [...routes];
  if (process.env.QA_JS && !all.some(([n]) => n === 'js')) {
    const body = require('fs').readFileSync(process.env.QA_JS, 'utf8');
    all.push(['brokenjs', JS, (route) => route.fulfill({ contentType: 'text/javascript', body })]);
  }
  for (const [name, match, handler] of all) {
    page.__hits[name] = 0;
    await page.route(match, async (route) => { page.__hits[name] += 1; await handler(route).catch(() => {}); });
  }
  await safeGoto(page, URL_, { waitUntil });
  if (page.url().includes('/password')) throw new Error('redirected to /password');
  if (waitUntil === 'load') {
    await page.waitForFunction(() => document.querySelector('[id$="__v1"] video-player')?.dataset.state || !customElements.get('video-player'), null, { timeout: 10000 }).catch(() => {});
  }
  return page;
}
const hitCheck = (page) => {
  Object.entries(page.__hits).forEach(([name, n]) => { if (!n) { empty += 1; out(`route-${name}`, false, { hits: 0 }); } });
  return page.__hits;
};
const delayed = (ms) => async (route) => { await sleep(ms); await route.continue(); };
// The held script of n2js, with QA_JS when given.
const lateJs = (ms) => async (route) => {
  await sleep(ms);
  if (process.env.QA_JS) await route.fulfill({ contentType: 'text/javascript', body: require('fs').readFileSync(process.env.QA_JS, 'utf8') });
  else await route.continue();
};
// Errors the theme could own; platform scripts (shopifycloud) are not counted.
const themeErr = (page) => page.__err.filter((e) => e.startsWith('pageerror') || (/video-player|\/assets\/|unhandled/i.test(e) && !/shopifycloud|origin_trials/.test(e)));

const CASES = {
  async probe(ctx) {
    const p = await fresh(ctx);
    const info = await video(p, 'v1').evaluate((v) => ({
      h264: v.canPlayType('video/mp4; codecs="avc1.64001F, mp4a.40.2"'),
      host: new URL(v.querySelector('source').src).host, ua: navigator.userAgent.slice(-40),
    }));
    await click(p, 'v1');
    await sleep(5000);
    out('probe', null, { ...info, after: await snap(p, 'v1'), mp4: p.__mp4.length, err: p.__err.slice(0, 4) });
  },

  async n1(ctx) {
    for (const how of ['mouse', 'Enter', 'Space']) {
      const p = await fresh(ctx);
      await sleep(1000);
      const before = p.__mp4.length;
      const start = await snap(p, 'v1');
      if (how === 'mouse') await click(p, 'v1');
      else { await center(p, 'v1'); await toggle(p, 'v1').focus(); await p.keyboard.press(how); }
      const playing = await waitState(p, 'v1', 'playing') && await waitTime(p, 'v1');
      const mid = await snap(p, 'v1');
      const { plays } = await report(p);
      // Sound as the server printed it (video-player.js:6); the button keeps focus and reads "Pause" (:116), no native controls (:109).
      out(`n1-${how}`, before === 0 && start.state === 'idle' && !start.controls && start.btn && start.label === 'play' && start.vis === 'hidden' && playing && mid.asPrinted && !mid.controls && mid.vis === 'visible' && mid.label === 'pause' && mid.focus === 'toggle' && plays.length === 1 && plays[0].event === 'click',
        { mp4Before: before, mp4After: p.__mp4.length, start: start.state, mid, plays });
      await seekEnd(p, 'v1');
      const idle = await waitState(p, 'v1', 'idle');
      const end = await snap(p, 'v1');
      const r = await report(p);
      // "ended" goes back to the cover (video-player.js:202); focus never left the button.
      out(`n1-${how}-ended`, idle && end.vis === 'hidden' && !end.controls && end.label === 'play' && end.focus === 'toggle' && !r.rej.length && !themeErr(p).length,
        { end, rej: r.rej, err: themeErr(p) });
      if (how === 'mouse') {
        // Right after the replay click currentTime is still at the end: wait for the state and a restarted clock.
        await click(p, 'v1');
        await waitState(p, 'v1', 'playing');
        await p.waitForFunction((q) => { const v = document.querySelector(q).querySelector('video'); return !v.paused && v.currentTime > 0.2 && v.currentTime < 5; }, sel('v1'), { timeout: 15000 });
        const where = await p.evaluate(() => {
          const l = [...document.querySelectorAll('header a[href]')].find((a) => a.offsetParent);
          l.focus({ preventScroll: true });
          return document.activeElement === l;
        });
        await seekEnd(p, 'v1');
        await waitState(p, 'v1', 'idle');
        const s = await snap(p, 'v1');
        out('n1-replay-ended-focus-elsewhere', where && s.state === 'idle' && s.focus !== 'toggle' && s.focus !== 'video', { s });
      }
      await p.close();
    }
  },

  async n2(ctx) {
    let p = await fresh(ctx, { routes: [['mp4', MP4, delayed(2000)]] });
    await p.evaluate((q) => {
      const el = document.querySelector(q);
      addEventListener('click', () => { window.__t0 ??= performance.now(); }, true);
      new MutationObserver(() => { if (el.dataset.state === 'loading') window.__t1 ??= performance.now(); }).observe(el, { attributes: true });
    }, sel('v1'));
    await center(p, 'v1');
    const box = await toggle(p, 'v1').boundingBox();
    const xy = [box.x + box.width / 2, box.y + box.height / 2];
    await p.mouse.click(...xy);
    const ms = await p.evaluate(() => window.__t1 - window.__t0);
    const loading = await snap(p, 'v1');
    const img = await p.evaluate((q) => { const i = document.querySelector(`${q} img`); return { complete: i.complete, w: i.naturalWidth, vis: getComputedStyle(i).visibility }; }, sel('v1'));
    // A press during a start that has not played yet cancels it (video-player.js:6-7, :219, :239):
    // three more presses end cancelled, and nothing starts by itself afterwards.
    await p.mouse.dblclick(...xy);
    await sleep(100);
    await p.mouse.click(...xy);
    await sleep(3000);
    const still = await snap(p, 'v1');
    await p.mouse.click(...xy);
    const playing = await waitState(p, 'v1', 'playing') && await waitTime(p, 'v1', 0.5);
    const after = await snap(p, 'v1');
    const r = await report(p);
    out('n2-slow-multiclick', ms <= 100 && loading.state === 'loading' && loading.vis === 'hidden' && img.w > 0 && still.state === 'idle' && still.paused && still.label === 'play' && playing && !after.paused && r.plays.length === 3 && !r.rej.length,
      { ms: +ms.toFixed(1), loading: loading.state, img, still: still.state, after, plays: r.plays.length, rej: r.rej, hits: hitCheck(p) });
    // WebKit does not focus a clicked button, so a repeated click can leave focus elsewhere.
    out('n2-multiclick-focus', after.focus === 'toggle', { focus: after.focus });
    await p.close();

    // double click with no delay: play, then the second press stops it, whether it has played yet or not (video-player.js:219)
    p = await fresh(ctx);
    await center(p, 'v1');
    await toggle(p, 'v1').dblclick();
    await sleep(1500);
    const d = await snap(p, 'v1');
    const dr = await report(p);
    out('n2-dblclick-fast', ['idle', 'paused'].includes(d.state) && d.paused && d.label === 'play' && !dr.rej.length, { d, rej: dr.rej });
    await p.close();

    for (const key of ['Tab', 'Shift+Tab']) {
      p = await fresh(ctx, { routes: [['mp4', MP4, delayed(2000)]] });
      await center(p, 'v1');
      await toggle(p, 'v1').focus();
      await p.keyboard.press('Enter');
      await p.keyboard.press(key);
      const moved = await snap(p, 'v1');
      await waitState(p, 'v1', 'playing');
      await sleep(300);
      const end = await snap(p, 'v1');
      out(`n2-${key}-while-loading`, moved.state === 'loading' && moved.focus !== 'toggle' && end.state === 'playing' && end.focus === moved.focus,
        { movedTo: moved.focus, endFocus: end.focus, state: end.state, hits: hitCheck(p) });
      await p.close();
    }
  },

  async n2js(ctx) {
    for (const how of ['click', 'keyboard']) {
      const p = await fresh(ctx, { routes: [['js', JS, lateJs(5000)]], waitUntil: 'commit' });
      await p.waitForSelector(`${sel('v1')} video`);
      await sleep(800);
      const defined = await p.evaluate(() => !!customElements.get('video-player'));
      await center(p, 'v1');
      if (how === 'click') {
        const b = await video(p, 'v1').boundingBox();
        await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      } else {
        await video(p, 'v1').focus();
        await p.keyboard.press('Space');
      }
      const early = await waitTime(p, 'v1', 0.1);
      const still = !(await p.evaluate(() => !!customElements.get('video-player')));
      await p.waitForFunction(() => !!customElements.get('video-player'), null, { timeout: 15000 });
      await sleep(600);
      const s = await snap(p, 'v1');
      // The early start is kept; the script swaps the native controls for its button and moves their focus to it (video-player.js:108-113).
      out(`n2js-early-${how}`, !defined && early && still ? (s.state === 'playing' && !s.paused && s.vis === 'visible' && !s.controls && s.btn && s.label === 'pause' && (how !== 'keyboard' || s.focus === 'toggle')) : null,
        { startedBeforeJs: early && still, state: s.state, paused: s.paused, controls: s.controls, focus: s.focus, hits: hitCheck(p) });
      await p.close();
    }
    // paused by the customer before JS attached
    const p = await fresh(ctx, { routes: [['js', JS, lateJs(6000)]], waitUntil: 'commit' });
    await p.waitForSelector(`${sel('v1')} video`);
    await video(p, 'v1').evaluate((v) => v.play().catch(() => {}));
    const early = await waitTime(p, 'v1', 0.3);
    await video(p, 'v1').evaluate((v) => v.pause());
    const still = !(await p.evaluate(() => !!customElements.get('video-player')));
    await p.waitForFunction(() => !!customElements.get('video-player'), null, { timeout: 15000 });
    await sleep(400);
    const s = await snap(p, 'v1');
    out('n2js-early-paused', early && still && s.state === 'paused' && s.vis === 'visible' && !s.controls && s.btn && s.label === 'play', { state: s.state, vis: s.vis, controls: s.controls, hits: hitCheck(p) });
    await p.close();
  },

  async n3(ctx) {
    const deny = () => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('denied', 'NotAllowedError')); };
    let p = await fresh(ctx, { init: deny });
    await click(p, 'v1');
    await sleep(800);
    let s = await snap(p, 'v1');
    await click(p, 'v1');
    await sleep(500);
    let r = await report(p);
    // Blocked: back to the cover with the button, no error message, and a press tries again (video-player.js:250-258).
    out('n3-notallowed', s.state === 'idle' && s.paused && s.btn && s.label === 'play' && !s.controls && s.vis === 'hidden' && s.focus === 'toggle' && !s.error && r.plays.length === 0 && !r.rej.length && !themeErr(p).length, { s, rej: r.rej, err: themeErr(p) });
    await p.close();

    const all = [['404', (route) => route.fulfill({ status: 404, body: 'x' })], ['abort', (route) => route.abort()]];
    for (const [name, handler] of all) {
      p = await fresh(ctx, { routes: [['mp4', MP4, handler]] });
      await click(p, 'v1');
      await p.waitForFunction((q) => document.querySelector(q).hasAttribute('data-error'), sel('v1'), { timeout: 10000 }).catch(() => {});
      await sleep(800);
      s = await snap(p, 'v1');
      r = await report(p);
      // A file that cannot play leaves the button, data-error and the message (video-player.js:9, :163-176).
      out(`n3-mp4-${name}`, s.state === 'idle' && s.paused && s.btn && s.label === 'play' && s.error && s.saidError && s.vis === 'hidden' && !r.rej.length && !themeErr(p).length,
        { s, rej: r.rej, themeErr: themeErr(p), otherErr: p.__err.length, hits: hitCheck(p) });
      await p.close();
    }

    // phone file blocked -> main file; both blocked -> paused
    for (const both of [false, true]) {
      const viewport = { width: 375, height: 812 };
      const q = await fresh(ctx, { viewport });
      const urls = await video(q, 'v2').evaluate((v) => [...v.querySelectorAll('source')].map((x) => x.src));
      await q.close();
      const blocked = both ? urls : [urls[0]];
      p = await fresh(ctx, { viewport, routes: [['mp4', (u) => blocked.includes(u.href), (route) => route.abort()]] });
      await click(p, 'v2');
      if (both) await p.waitForFunction((q) => document.querySelector(q).hasAttribute('data-error'), sel('v2'), { timeout: 15000 }).catch(() => {});
      else await waitState(p, 'v2', 'playing', 15000);
      await sleep(800);
      s = await snap(p, 'v2');
      r = await report(p);
      const main = urls.at(-1).split('/').pop().split('?')[0];
      const ok = urls.length === 2 && !r.rej.length && !themeErr(p).length
        && (both ? s.state === 'idle' && s.paused && s.btn && s.error && s.saidError : s.state === 'playing' && !s.paused && !s.error && s.src === main);
      out(both ? 'n3-both-blocked' : 'n3-phone-blocked', ok, { sources: urls.length, main, s, rej: r.rej, themeErr: themeErr(p), hits: hitCheck(p) });
      await p.close();
    }
  },

  async n3js(ctx) {
    const p = await fresh(ctx, { routes: [['js', JS, (route) => route.abort()]] });
    await center(p, 'v1');
    const s = await snap(p, 'v1');
    const b = await video(p, 'v1').boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    let how = 'click';
    if (!(await waitTime(p, 'v1', 0.2))) {
      how = 'keyboard';
      await video(p, 'v1').focus();
      await p.keyboard.press('Space');
    }
    let ok = await waitTime(p, 'v1', 0.2);
    if (!ok) { how = 'script'; await video(p, 'v1').evaluate((v) => v.play()); ok = await waitTime(p, 'v1', 0.2); }
    const a = await snap(p, 'v1');
    // Without the script the button stays hidden (sections/video.liquid:156) and the native controls work.
    out('n3js-blocked', s.state === null && s.controls && !s.btn && s.vis === 'visible' && ok && how !== 'script',
      { before: { state: s.state, controls: s.controls, btn: s.btn, vis: s.vis }, how, playing: !a.paused, hits: hitCheck(p) });
    await p.close();
  },

  async n4(ctx) {
    const tall = { width: 1440, height: 2800 };
    let p = await fresh(ctx, { viewport: tall });
    const auto = await waitState(p, 'v3', 'playing');
    await toggle(p, 'v1').click();
    await waitTime(p, 'v1', 0.5);
    const a1 = await snap(p, 'v1');
    const a3 = await snap(p, 'v3');
    out('n4-auto-vs-click', auto && a1.state === 'playing' && !a1.paused && a3.state === 'playing' && !a3.paused, { v1: a1.state, v3: a3.state });
    await toggle(p, 'v2').click();
    await waitTime(p, 'v2', 0.5);
    const b1 = await snap(p, 'v1');
    const b2 = await snap(p, 'v2');
    const b3 = await snap(p, 'v3');
    // The stopped player keeps its frame and its button (video-player.js:205-207); no native controls (:109).
    out('n4-second-stops-first', b1.paused && b1.state === 'paused' && !b1.controls && b1.btn && b1.label === 'play' && b1.vis === 'visible' && !b2.paused && b2.asPrinted && !b3.paused, { v1: b1.state, v2: b2.state, v3: b3.state });
    await video(p, 'v1').evaluate((v) => v.play());
    await sleep(700);
    const c1 = await snap(p, 'v1');
    const c2 = await snap(p, 'v2');
    out('n4-native-resume-stops-other', !c1.paused && c1.state === 'playing' && c2.paused && c2.state === 'paused', { v1: c1.state, v2: c2.state });
    await p.close();

    // Normal viewport: with a tall one the auto player has already cached the shared mp4.
    p = await fresh(ctx, { routes: [['mp4', MP4, delayed(3000)]] });
    await click(p, 'v1');
    await sleep(200);
    const l = await snap(p, 'v1');
    await click(p, 'v2');
    await sleep(500);
    const i1 = await snap(p, 'v1');
    await waitState(p, 'v2', 'playing');
    const i2 = await snap(p, 'v2');
    const after = await snap(p, 'v1');
    const r = await report(p);
    // ok=null when v1 was never "loading": the delay did not reach the media cache.
    out('n4-first-loading', l.state !== 'loading' ? null : i1.state === 'idle' && i1.vis === 'hidden' && after.state === 'idle' && after.paused && i2.state === 'playing' && !r.rej.length,
      { before: l.state, v1: i1.state, v1later: after.state, v2: i2.state, rej: r.rej, hits: hitCheck(p) });
    await p.close();
  },

  async n4fs(ctx) {
    const p = await fresh(ctx);
    await click(p, 'v1');
    await waitTime(p, 'v1');
    const entered = await video(p, 'v1').evaluate((v) => v.requestFullscreen().then(() => true, (e) => e.message));
    await sleep(800);
    const fit = await video(p, 'v1').evaluate((v) => ({ is: document.fullscreenElement === v, fit: getComputedStyle(v).objectFit }));
    await seekEnd(p, 'v1');
    await p.waitForFunction((q) => document.querySelector(q).querySelector('video').ended, sel('v1'), { timeout: 10000 }).catch(() => {});
    await sleep(500);
    const inFs = await snap(p, 'v1');
    await p.evaluate(() => document.exitFullscreen().catch(() => {}));
    const idle = await waitState(p, 'v1', 'idle', 5000);
    const s = await snap(p, 'v1');
    // "ended" goes to the cover at once, fullscreen or not (video-player.js:202). Full screen is only reachable
    // by script or before the script ran, as the native controls are gone; inFs.vis is recorded for that reason.
    out('n4fs', fit.is ? fit.fit === 'contain' && inFs.state === 'idle' && idle && s.vis === 'hidden' && s.label === 'play' && s.focus !== 'video' : null,
      { entered, fit, inFs: { state: inFs.state, vis: inFs.vis }, after: s });
    await p.close();
  },

  async n6(ctx) {
    const sizes = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
    for (const viewport of sizes) {
      for (const s of ['v1', 'v2']) {
        const p = await fresh(ctx, { viewport });
        const urls = await fileNames(p, s);
        await click(p, s);
        await waitTime(p, s);
        const got = (await snap(p, s)).src;
        const want = viewport.width < 768 ? urls[0] : urls.at(-1);
        out(`n6-src-${s}-${viewport.width}`, got === want, { got, want, sources: urls.length });
        await p.close();
      }
    }
    for (const [from, to] of [[sizes[0], sizes[1]], [sizes[1], sizes[0]]]) {
      const p = await fresh(ctx, { viewport: from });
      const urls = await fileNames(p, 'v2');
      const want = to.width < 768 ? urls[0] : urls.at(-1);
      await p.setViewportSize(to);
      await sleep(600);
      const idleMp4 = p.__mp4.length;
      await click(p, 'v2');
      await waitTime(p, 'v2', 0.5);
      const s = await snap(p, 'v2');
      out(`n6-resize-idle-${from.width}to${to.width}`, s.src === want && s.state === 'playing' && urls.length === 2, { got: s.src, want, mp4BeforeClick: idleMp4 });
      await p.setViewportSize(from);
      await sleep(1200);
      const t = await snap(p, 'v2');
      out(`n6-resize-playing-${to.width}to${from.width}`, t.src === s.src && !t.paused && t.t > s.t && t.state === 'playing', { before: [s.src, s.t], after: [t.src, t.t, t.state] });
      // after the end, the next play picks the file of the current width
      await seekEnd(p, 'v2');
      await waitState(p, 'v2', 'idle');
      await click(p, 'v2');
      await waitTime(p, 'v2', 0.3);
      const u = await snap(p, 'v2');
      const wantBack = from.width < 768 ? urls[0] : urls.at(-1);
      out(`n6-replay-after-resize-${from.width}`, u.src === wantBack, { got: u.src, want: wantBack });
      await p.close();
    }
  },

  async n6back(ctx) {
    for (const prior of ['playing', 'loading']) {
      const p = await fresh(ctx, prior === 'loading' ? { routes: [['mp4', MP4, delayed(4000)]] } : {});
      await click(p, 'v1');
      if (prior === 'playing') await waitTime(p, 'v1', 0.5);
      // synthetic bfcache round trip
      await p.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
      await sleep(300);
      await p.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await sleep(prior === 'loading' ? 5000 : 800);
      const s = await snap(p, 'v1');
      if (s.state === 'idle') await click(p, 'v1'); else await video(p, 'v1').evaluate((v) => v.play());
      const again = await waitTime(p, 'v1', 0.2);
      const r = await report(p);
      out(`n6back-synthetic-${prior}`, s.paused && s.state === (prior === 'playing' ? 'paused' : 'idle') && again && !r.rej.length, { s: s.state, paused: s.paused, again, rej: r.rej, ...(prior === 'loading' ? { hits: hitCheck(p) } : {}) });
      await p.close();
    }
    const p = await fresh(ctx);
    await click(p, 'v1');
    await waitTime(p, 'v1', 0.5);
    await safeGoto(p, `${STORE}/cart`, { waitUntil: 'load' });
    await p.goBack({ waitUntil: 'load' });
    await sleep(2500);
    const s = await snap(p, 'v1');
    const shows = await p.evaluate(() => window.__shows);
    if (s.state === 'idle') await click(p, 'v1'); else await video(p, 'v1').evaluate((v) => v.play());
    const again = await waitTime(p, 'v1', 0.2);
    out('n6back-real', s.paused && ['idle', 'paused'].includes(s.state) && again, { restoredFromBfcache: shows.includes(true), s: s.state, paused: s.paused, t: s.t, again });
    await p.close();
  },

  async n6swap(ctx) {
    const p = await fresh(ctx);
    const cdp = engine.startsWith('chrom') ? await ctx.newCDPSession(p) : null;
    const listeners = async () => {
      if (!cdp) return null;
      const count = {};
      for (const target of ['document', 'window']) {
        const { result } = await cdp.send('Runtime.evaluate', { expression: target });
        const { listeners: list } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
        list.filter((l) => ['video-player:play', 'pagehide', 'pageshow'].includes(l.type))
          .forEach((l) => { const key = `${target}:${l.type}`; count[key] = (count[key] ?? 0) + 1; });
      }
      return count;
    };
    const before = await listeners();
    const how = [];
    await click(p, 'v1');
    await waitTime(p, 'v1', 0.5);
    for (let i = 0; i < 3; i += 1) {
      how.push(await p.evaluate(async (path) => {
        const node = document.querySelector('[id$="__v1"]');
        const id = node.id.replace('shopify-section-', '');
        const res = await fetch(`${path}&section_id=${id}`);
        const html = res.ok ? await res.text() : '';
        (window.__old ??= []).push(node.querySelector('video'));
        if (html.includes('<video-player')) { node.outerHTML = html; return `section_id ${res.status}`; }
        return `fail ${res.status}`;
      }, PATH));
      await waitState(p, 'v1', 'idle', 5000);
      await p.evaluate(() => { window.__plays.length = 0; });
      await click(p, 'v1');
      await waitTime(p, 'v1', 0.3);
    }
    const s = await snap(p, 'v1');
    const r = await report(p);
    const orphans = await p.evaluate(() => window.__old.map((v) => ({ paused: v.paused, connected: v.isConnected })));
    const after = await listeners();
    out('n6swap', how.every((m) => m.startsWith('section_id')) && orphans.every((o) => o.paused && !o.connected) && r.plays.length === 1 && s.state === 'playing' && !s.paused && !r.rej.length && !themeErr(p).length && JSON.stringify(before) === JSON.stringify(after),
      { how, orphans, playsAfterLastSwap: r.plays.length, state: s.state, listenersBefore: before, listenersAfter: after, err: themeErr(p) });
    await p.close();
  },
};

(async () => {
  const wanted = only.split(',');
  const browserName = engine === 'chrome' ? 'chromium' : engine;
  const launchOptions = engine === 'chrome' ? { channel: 'chrome' } : {};
  const { browser, context, page } = await openPreview({ path: PATH, browserName, launchOptions, viewport: { width: 1440, height: 900 } });
  await page.close();
  for (const [name, run] of Object.entries(CASES)) {
    if (!wanted.includes(name)) continue;
    try {
      await run(context);
    } catch (e) {
      out(name, false, { crashed: e.message.split('\n')[0] });
      if (/BLOCKED_429|password/.test(e.message)) break;
    }
    for (const pg of context.pages()) await pg.close().catch(() => {});
  }
  await browser.close();
  process.exit(empty ? 2 : failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
