/**
 * slideshow-video-b.cjs — PRD-11 Task.03 phan bo sung: two (2 instance), a2 (nut .slide__video-toggle), n3b (listener CDP + 1 slide video, nhu n3).
 * Chay tu thu muc tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-video-b.cjs <two|a2|all> [out.json]
 * Chi chromium. Fixture: qa-slideshow-video, qa-slideshow-video-2.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const [mode = 'all', outFile] = process.argv.slice(2);
const results = {};
const rec = (k, v) => { results[k] = v; console.log(k, JSON.stringify(v)); };
const HIDE = '#PBarNextFrameWrapper,[id*=cookie],[class*=cookie-banner],[id*=shopify-pc]{display:none!important}';

async function open(view, viewport, ctxOpts = {}) {
  const o = await openPreview({ path: '/?view=' + view, browserName: 'chromium', viewport, contextOptions: { reducedMotion: 'no-preference', ...ctxOpts } });
  const { page, context } = o;
  const log = { mp4: [], errors: [], bad: [] };
  page.on('request', (r) => { if (/\.mp4/.test(r.url())) log.mp4.push(r.url().split('?')[0].split('/').pop()); });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('response', (r) => { if (r.status() >= 400) log.bad.push(r.status() + ' ' + r.url().slice(0, 120)); });
  await context.addInitScript(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.reload({ waitUntil: 'load' });
  await page.addStyleTag({ content: HIDE });
  await page.evaluate(() => {
    const last = [...document.querySelectorAll('.shopify-section')].filter((s) => s.querySelector('carousel-slider')).pop();
    const sp = document.createElement('div'); sp.style.height = '3000px'; last.after(sp);
  });
  return { ...o, log };
}
const vstate = (page, i) => page.evaluate((i) => { const v = document.querySelectorAll('slide-video video')[i]; return v ? { paused: v.paused, rs: v.readyState, t: +v.currentTime.toFixed(2) } : null; }, i);
async function wait(page, i, paused, ms = 6000) {
  try { await page.waitForFunction(([i, p]) => { const v = document.querySelectorAll('slide-video video')[i]; return v && v.paused === p; }, [i, paused], { timeout: ms }); return { ok: true, ...(await vstate(page, i)) }; } catch (e) { return { ok: false, ...(await vstate(page, i)) }; }
}
const dot = (page, sec, n) => page.locator('.slideshow carousel-slider').nth(sec).locator('.carousel__dot').nth(n).click();
const scrollTo = (page, y) => page.evaluate((y) => window.scrollTo(0, y), y);

async function two() {
  const t = await open('qa-slideshow-video-2', { width: 1440, height: 900 });
  const p = t.page; const q = {};
  q.carousels = await p.evaluate(() => document.querySelectorAll('.slideshow carousel-slider').length);
  q.slideVideos = await p.evaluate(() => document.querySelectorAll('slide-video').length);
  q.dupIds = await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.length - new Set(ids).size; });
  const top = await p.evaluate(() => [...document.querySelectorAll('.slideshow carousel-slider')].map((c) => Math.round(c.getBoundingClientRect().top + scrollY)));
  q.tops = top;
  await dot(p, 0, 1);
  q.A_shown = await wait(p, 0, false);
  q.B_idle = await vstate(p, 1);
  await p.evaluate(() => document.querySelectorAll('.slideshow carousel-slider')[1].go(1, 'instant'));
  q.B_selectedOffscreen = await wait(p, 1, false, 2500);
  await scrollTo(p, top[1]);
  q.scrollToB_B = await wait(p, 1, false);
  q.scrollToB_A = await wait(p, 0, true);
  await scrollTo(p, 0);
  q.backToA_A = await wait(p, 0, false);
  q.backToA_B = await wait(p, 1, true);
  q.mp4 = t.log.mp4; q.errors = t.log.errors; q.bad = t.log.bad;
  rec('two_chromium', q);
  await t.browser.close();
}

async function a2() {
  const st = (page) => page.evaluate(() => { const b = document.querySelector('.slide__video-toggle'); const v = document.querySelector('slide-video video'); const r = b.getBoundingClientRect(); return { label: b.getAttribute('aria-label'), dataPaused: b.hasAttribute('data-paused'), videoPaused: v.paused, vis: b.checkVisibility(), box: [Math.round(r.width), Math.round(r.height)] }; });
  const wb = async (page, paused) => { try { await page.waitForFunction((p) => document.querySelector('slide-video video').paused === p, paused, { timeout: 5000 }); } catch (e) { /* ghi nhan */ } return st(page); };
  const { browser, page, log } = await open('qa-slideshow-video', { width: 1440, height: 900 });
  const r = {};
  await dot(page, 0, 1);
  await wait(page, 0, false);
  const btn = page.locator('.slide__video-toggle').first();
  r.initial = await st(page);
  await btn.hover(); await btn.click(); r.mouse1 = await wb(page, true);
  await btn.click(); r.mouse2 = await wb(page, false);
  await btn.focus(); await page.keyboard.press('Enter'); r.enter1 = await wb(page, true);
  await page.keyboard.press('Enter'); r.enter2 = await wb(page, false);
  await page.keyboard.press('Space'); r.space1 = await wb(page, true);
  await page.keyboard.press('Space'); r.space2 = await wb(page, false);
  await btn.click(); r.held = await wb(page, true);
  await dot(page, 0, 2);
  await dot(page, 0, 1);
  await page.waitForFunction(() => document.querySelector('slide-video').closest('.carousel__slide').getBoundingClientRect().width > 0);
  await new Promise((res) => setTimeout(res, 1500));
  r.heldAfterReturn = await st(page);
  await btn.click(); r.resumed = await wb(page, false);
  await browser.close();
  const m = await open('qa-slideshow-video', { width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  await dot(m.page, 0, 1);
  await new Promise((res) => setTimeout(res, 1500));
  r.rm_initial = await st(m.page);
  await m.page.locator('.slide__video-toggle').first().click(); r.rm_click = await wb(m.page, false);
  await m.page.locator('.slide__video-toggle').first().click(); r.rm_click2 = await wb(m.page, true);
  r.errors = log.errors.concat(m.log.errors); r.bad = log.bad.concat(m.log.bad); r.mp4 = m.log.mp4;
  rec('a2_chromium', r);
  await m.browser.close();
}

(async () => {
  const run = { two, a2 };
  for (const m of mode === 'all' ? ['two', 'a2'] : [mode]) {
    try { await run[m](); } catch (e) { rec(m + '_ERROR', String(e.message || e).slice(0, 400)); if (/BLOCKED_429|password/i.test(e.message)) break; }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
})();
