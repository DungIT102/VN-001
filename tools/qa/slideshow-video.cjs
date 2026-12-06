/**
 * slideshow-video.cjs — PRD-11 Task.03 (slide-video.js) AC-T03-N1/N2/N3.
 * Chay tu thu muc tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-video.cjs <n1|n2|n3|nojs|all> [chromium|firefox|webkit] [out.json]
 * Fixture (gitignored): templates/index.qa-slideshow-video.json (3 slide, slide 2 video),
 *   index.qa-slideshow-video-2.json (2 instance a/b, slide 2 video), index.qa-slideshow-video-1.json (1 slide video).
 * n1: phat/tam dung theo slide, nut pause carousel, cuon di, tab an, reduced-motion, designMode, 2 instance.
 * n2: currentSrc 375 vs 1440 (+ videoWidth/Height neu giai ma duoc).
 * n3: thay outerHTML section x3, dem listener window/document qua CDP (chi chromium), 1 slide video.
 * nojs: JS tat -> poster, 0 loi, 0 request mp4.
 * PATCH=1: phuc vu ban slide-video.js da va 'ratio >= threshold' thanh 'ratio >= threshold - 0.001' (route, KHONG sua nguon) de kiem phan con lai.
 */
const fs = require('fs');
const { openPreview, authFile, STORE, safeGoto } = require('./preview.cjs');
const pw = require('@playwright/test');

const [mode = 'all', engine = 'chromium', outFile] = process.argv.slice(2);
const results = {};
const rec = (k, v) => { results[k] = v; console.log(k, JSON.stringify(v)); };

const HIDE = '#PBarNextFrameWrapper,[id*=cookie],[class*=cookie-banner],[id*=shopify-pc]{display:none!important}';

async function open(view, viewport, ctxOpts = {}) {
  const o = await openPreview({ path: '/?view=' + view, browserName: engine, viewport, contextOptions: { reducedMotion: 'no-preference', ...ctxOpts } });
  const { page, context } = o;
  const log = { mp4: [], errors: [], bad: [], failed: [] };
  page.on('request', (r) => { if (/\.mp4/.test(r.url())) log.mp4.push(r.url().split('?')[0].split('/').pop()); });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('response', (r) => { if (r.status() >= 400) log.bad.push(r.status() + ' ' + r.url().slice(0, 120)); });
  page.on('requestfailed', (r) => log.failed.push(r.url().slice(0, 120) + ' ' + (r.failure() || {}).errorText));
  if (process.env.PATCH) { const src = fs.readFileSync(require('path').join(__dirname, '..', '..', 'assets', 'slide-video.js'), 'utf8').replace('>= threshold', '>= threshold - 0.001'); await context.route(/slide-video.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: src })); }
  await context.addInitScript(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.reload({ waitUntil: 'load' });
  await page.addStyleTag({ content: HIDE });
  // spacer sau section cuoi cung de co cho cuon
  await page.evaluate(() => {
    const secs = document.querySelectorAll('.shopify-section');
    const last = [...secs].filter((s) => s.querySelector('carousel-slider')).pop();
    const sp = document.createElement('div'); sp.id = 'qa-spacer'; sp.style.height = '3000px';
    last.after(sp);
  });
  return { ...o, log };
}

const vstate = (page, i) => page.evaluate((i) => {
  const v = document.querySelectorAll('slide-video video')[i];
  return v ? { paused: v.paused, rs: v.readyState, t: +v.currentTime.toFixed(2), src: (v.currentSrc || '').split('/').pop().split('?')[0], err: v.error && v.error.code, w: v.videoWidth, h: v.videoHeight } : null;
}, i);
async function wait(page, i, paused, ms = 6000) {
  try {
    await page.waitForFunction(([i, p]) => { const v = document.querySelectorAll('slide-video video')[i]; return v && v.paused === p; }, [i, paused], { timeout: ms });
    return { ok: true, ...(await vstate(page, i)) };
  } catch (e) { return { ok: false, ...(await vstate(page, i)) }; }
}
const dot = (page, sec, n) => page.locator('carousel-slider').nth(sec).locator('.carousel__dot').nth(n).click();
const scrollTo = (page, y) => page.evaluate((y) => window.scrollTo(0, y), y);
const setHidden = (page, h) => page.evaluate((h) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, h);

async function n1() {
  const { browser, page, log } = await open('qa-slideshow-video', { width: 1440, height: 900 });
  const r = {};
  r.initial = await vstate(page, 0);
  r.mp4BeforeShow = log.mp4.length;
  await dot(page, 0, 1);
  r.shown2 = await wait(page, 0, false);
  r.mp4AfterShow = log.mp4.slice();
  await dot(page, 0, 2);
  r.slide3 = await wait(page, 0, true);
  await dot(page, 0, 1);
  r.back2 = await wait(page, 0, false);
  await page.locator('.carousel__pause').first().click();
  r.pauseCarousel = await wait(page, 0, true);
  r.pauseAttr = await page.evaluate(() => document.querySelector('carousel-slider').hasAttribute('data-paused'));
  await page.locator('.carousel__pause').first().click();
  r.resumeCarousel = await wait(page, 0, false);
  await scrollTo(page, 2500);
  r.scrolledAway = await wait(page, 0, true);
  await scrollTo(page, 0);
  r.scrolledBack = await wait(page, 0, false);
  await setHidden(page, true);
  r.tabHidden = await wait(page, 0, true);
  await setHidden(page, false);
  r.tabVisible = await wait(page, 0, false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  r.reducedMotion = await wait(page, 0, true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  r.noReduced = await wait(page, 0, false);
  r.mp4Total = log.mp4.slice();
  r.errors = log.errors; r.bad = log.bad; r.failed = log.failed;
  rec('n1_single_' + engine, r);

  // designMode: Shopify.designMode -> carousel data-paused -> video dung yen
  const d = await open('qa-slideshow-video', { width: 1440, height: 900 });
  await d.context.addInitScript(() => { window.Shopify = window.Shopify || {}; window.Shopify.designMode = true; });
  await d.page.reload({ waitUntil: 'load' });
  await d.page.addStyleTag({ content: HIDE });
  await dot(d.page, 0, 1);
  await d.page.waitForTimeout(0).catch(() => {});
  rec('n1_designMode_' + engine, { carouselPaused: await d.page.evaluate(() => document.querySelector('carousel-slider').hasAttribute('data-paused')), video: await wait(d.page, 0, true, 3000), mp4: d.log.mp4 });
  await d.browser.close();
  await browser.close();

  // 2 instance
  const t = await open('qa-slideshow-video-2', { width: 1440, height: 900 });
  const p = t.page; const q = {};
  q.sections = await p.evaluate(() => [...document.querySelectorAll('carousel-slider')].map((c) => c.id || c.closest('.shopify-section').id));
  q.ids = await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.length - new Set(ids).size; });
  const top = await p.evaluate(() => [...document.querySelectorAll('carousel-slider')].map((c) => Math.round(c.getBoundingClientRect().top + scrollY)));
  q.tops = top;
  await dot(p, 0, 1);
  q.A_shown = await wait(p, 0, false);
  q.B_idle = await vstate(p, 1);
  await p.evaluate(() => document.querySelectorAll('carousel-slider')[1].go(1, 'instant')); // B ngoai man hinh (khong cuon trang)
  q.B_selectedOffscreen = await wait(p, 1, false, 2500); q.B_selectedOffscreen.scrollY = await p.evaluate(() => scrollY); // mong doi ok:false (dung yen)
  await scrollTo(p, top[1]);
  q.afterScrollToB_B = await wait(p, 1, false);
  q.afterScrollToB_A = await wait(p, 0, true);
  await scrollTo(p, 0);
  q.backToA_A = await wait(p, 0, false);
  q.backToA_B = await wait(p, 1, true);
  await dot(p, 0, 2);
  q.A_slide3 = await wait(p, 0, true);
  q.mp4 = t.log.mp4; q.errors = t.log.errors; q.bad = t.log.bad;
  rec('n1_two_' + engine, q);
  await t.browser.close();
}

async function n2() {
  const out = {};
  for (const [name, vp, mobile] of [['375', { width: 375, height: 812 }, true], ['1440', { width: 1440, height: 900 }, false]]) {
    const { browser, page, log } = await open('qa-slideshow-video', vp, mobile ? { hasTouch: true, isMobile: engine !== 'firefox' } : {});
    await dot(page, 0, 1);
    const s = await wait(page, 0, false);
    await page.waitForFunction(() => document.querySelector('slide-video video').currentSrc, null, { timeout: 4000 }).catch(() => {});
    await page.waitForFunction(() => document.querySelector('slide-video video').readyState >= 1, null, { timeout: 6000 }).catch(() => {});
    out[name] = { ...(await vstate(page, 0)), waitPlaying: s.ok, canPlay: await page.evaluate(() => { const v = document.createElement('video'); return v.canPlayType('video/mp4'); }), mp4: log.mp4, errors: log.errors, bad: log.bad };
    await browser.close();
  }
  rec('n2_' + engine, out);
}

async function nojs() {
  // lay phien da luu qua mot lan mo thuong, roi context JS tat
  const first = await openPreview({ path: '/?view=qa-slideshow-video', browserName: engine, viewport: { width: 1440, height: 900 } });
  const state = await first.context.storageState();
  await first.browser.close();
  const browser = await pw[engine].launch();
  const out = {};
  for (const [name, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
    const ctx = await browser.newContext({ viewport: vp, javaScriptEnabled: false, storageState: { cookies: state.cookies, origins: [] } });
    const page = await ctx.newPage();
    const log = { mp4: [], errors: [], bad: [] };
    page.on('request', (r) => { if (/\.mp4/.test(r.url())) log.mp4.push(r.url()); });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.errors.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => log.errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) log.bad.push(r.status() + ' ' + r.url().slice(0, 120)); });
    const res = await safeGoto(page, STORE + '/?view=qa-slideshow-video', { waitUntil: 'load' });
    const html = await page.content();
    const m = html.match(/<slide-video[\s\S]*?<\/slide-video>/);
    const slideHtml = html.match(/<(?:div|li)[^>]*carousel__slide[^>]*>[\s\S]*?<\/(?:li|div)>\s*(?=<(?:div|li)[^>]*carousel__slide|<\/ul>|<\/div>\s*<\/div>)/g);
    out[name] = { status: res.status(), url: page.url(), hasSlideVideo: !!m, videoTagPreload: (html.match(/<video[^>]*>/) || [])[0], mp4: log.mp4, errors: log.errors, bad: log.bad, posterImgs: (html.match(/slide__image/g) || []).length };
    fs.mkdirSync('C:/Users/LEDUNG~1/AppData/Local/Temp/claude/s/374209483446/scratchpad', { recursive: true });
    await page.screenshot({ path: 'C:/Users/LEDUNG~1/AppData/Local/Temp/claude/s/374209483446/scratchpad/nojs-' + engine + '-' + name + '.png' });
    await ctx.close();
  }
  rec('nojs_' + engine, out);
  await browser.close();
}

async function n3() {
  const { browser, context, page, log } = await open('qa-slideshow-video', { width: 1440, height: 900 });
  const r = {};
  const cdp = engine === 'chromium' ? await context.newCDPSession(page) : null;
  const counts = async () => {
    if (!cdp) return null;
    const out = {};
    for (const expr of ['window', 'document']) {
      const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
      const m = {}; listeners.forEach((l) => { m[l.type] = (m[l.type] || 0) + 1; });
      out[expr] = { total: listeners.length, byType: m };
    }
    return out;
  };
  await dot(page, 0, 1); await wait(page, 0, false);
  r.before = await counts();
  const replace = () => page.evaluate(async () => {
    const sec = document.querySelector('.shopify-section:has(carousel-slider)');
    const id = sec.id.replace('shopify-section-', '');
    sec.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true, detail: { sectionId: id } }));
    const res = await fetch('/?view=qa-slideshow-video&section_id=' + id);
    const html = await res.text();
    sec.outerHTML = html;
    const neu = document.getElementById('shopify-section-' + id);
    neu.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true, detail: { sectionId: id } }));
    return { status: res.status, sameId: !!neu, slideVideos: neu.querySelectorAll('slide-video').length };
  });
  r.replaces = [];
  for (let i = 0; i < 3; i++) {
    r.replaces.push(await replace());
    r.replaces[i].after = await counts();
  }
  r.after = r.replaces[2].after;
  r.listenersEqual = !cdp ? 'n/a (chi chromium)' : JSON.stringify(r.before) === JSON.stringify(r.after);
  // hanh vi sau thay: dot 2 -> play, dot 3 -> pause, 1 carousel / 1 slide-video, 1 video
  r.nodes = await page.evaluate(() => ({ carousels: document.querySelectorAll('carousel-slider').length, slideVideos: document.querySelectorAll('slide-video').length, dots: document.querySelectorAll('.carousel__dot').length }));
  await dot(page, 0, 1);
  r.playAfter = await wait(page, 0, false);
  await dot(page, 0, 2);
  r.pauseAfter = await wait(page, 0, true);
  await page.locator('.carousel__pause').first().click();
  await dot(page, 0, 1);
  r.pausedCarouselNoPlay = await wait(page, 0, false, 2000);
  r.mp4 = log.mp4; r.errors = log.errors; r.bad = log.bad;
  rec('n3_replace_' + engine, r);
  await browser.close();

  // 1 slide video
  const o = await open('qa-slideshow-video-1', { width: 1440, height: 900 });
  const s = {};
  s.nodes = await o.page.evaluate(() => ({ slides: document.querySelectorAll('.carousel__slide').length, dots: document.querySelectorAll('.carousel__dot').length, pause: document.querySelectorAll('.carousel__pause').length, dataAutoplay: document.querySelector('carousel-slider').hasAttribute('data-autoplay') }));
  s.onLoad = await wait(o.page, 0, false);
  await scrollTo(o.page, 2500);
  s.scrolledAway = await wait(o.page, 0, true);
  await scrollTo(o.page, 0);
  s.scrolledBack = await wait(o.page, 0, false);
  await setHidden(o.page, true);
  s.tabHidden = await wait(o.page, 0, true);
  await setHidden(o.page, false);
  s.tabVisible = await wait(o.page, 0, false);
  s.errors = o.log.errors; s.bad = o.log.bad; s.mp4 = o.log.mp4;
  rec('n3_oneSlide_' + engine, s);
  await o.browser.close();
}

(async () => {
  const run = { n1, n2, n3, nojs };
  const list = mode === 'all' ? ['n1', 'n2', 'n3', 'nojs'] : [mode];
  for (const m of list) {
    try { await run[m](); } catch (e) { rec(m + '_ERROR_' + engine, String(e.message || e).slice(0, 400)); if (/BLOCKED_429|password/i.test(e.message)) break; }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
})();
