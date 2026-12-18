// PRD-11c Task.03 (AC-T03-N1..N3): thanh tien do cua dot hien tai khop nhip tu chuyen.
// Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 timeout 110 node qa/slideshow-controls-progress.cjs <mode> [idx]
//   mode: cycle (N1) | hold (N2) | reset (N3) | nextmouse | resize | remount | touch (ca bo sung, cam ung that qua CDP, chi chromium)
//   nextmouse: BLUR=1 bo focus nut Next luc roi chuot (nut duoc focus khi bam that nen focus dang giu tam dung, hanh vi co san).
//   idx : carousel.carousel--hero thu may (0 = end_on, 1 = bottom_on); mac dinh 0. ENGINE=chromium|firefox|webkit (mac dinh chromium).
//   Env tuy chon (khong dat = hanh vi cu): VW, VH (viewport, mac dinh 1440x900; mode resize van co 1440->700->1440 theo VW), TOUCH=1 (them isMobile, hasTouch luon bat),
//   FIXTURE (mac dinh /?view=qa-slideshow-controls; F2 = /?view=qa-slideshow-controls-all), SECTION (chi so carousel--hero; thay cho idx argv neu dat).
// Thoat 1 neu co ca truot. Mat khau chi lay tu env STORE_PASSWORD.
const { openPreview, settle } = require('./preview.cjs');
const [mode = 'cycle', which = '0'] = process.argv.slice(2);
const I = process.env.SECTION ? +process.env.SECTION : +which;
const VW = process.env.VW ? +process.env.VW : 1440;
const VH = process.env.VH ? +process.env.VH : 900;
const FIXTURE = process.env.FIXTURE || '/?view=qa-slideshow-controls';
const ENGINE = process.env.ENGINE || 'chromium';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Math.round(n);
const near = (v, target, tol) => Math.abs(v - target) <= tol;

(async () => {
  const { browser, page, context } = await openPreview({ path: FIXTURE, browserName: ENGINE, viewport: { width: VW, height: VH }, noPopup: true, contextOptions: { hasTouch: true, ...(process.env.TOUCH === '1' ? { isMobile: true } : {}) } });
  await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').scrollIntoView({ block: 'center' }), I);
  await page.mouse.move(2, 2); await settle(page);
  await page.evaluate((n) => {
    const el = document.querySelectorAll('carousel-slider.carousel--hero')[n];
    window.__el = el; window.__log = []; window.__t0 = performance.now();
    const tick = () => {
      const dot = el.querySelector('.carousel__dot[aria-current="true"]');
      let s = -1;
      if (dot) { const sc = getComputedStyle(dot, '::after').scale; const v = sc === 'none' ? [1, 1] : sc.split(' ').map(Number); s = Math.min(...v); }
      window.__log.push([performance.now() - window.__t0, [...el.querySelectorAll('.carousel__dot')].indexOf(dot), s, el.hasAttribute('data-running') ? 1 : 0]);
      requestAnimationFrame(tick);
    };
    tick();
  }, I);
  const log = () => page.evaluate(() => window.__log);
  const now = () => page.evaluate(() => performance.now() - window.__t0);
  const changes = (L) => L.filter((r, i) => i && r[1] !== L[i - 1][1]).map((r) => r[0]);
  const before = (L, t) => { let r = null; for (const x of L) { if (x[0] < t) r = x; } return r; };
  const at = (L, t) => L.find((x) => x[0] >= t);
  const waitChange = async () => { const n = changes(await log()).length; for (let k = 0; k < 400; k++) { await sleep(50); if (changes(await log()).length > n) return; } };
  const box = (sel) => page.evaluate((s) => { const r = window.__el.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  console.log('engine', ENGINE, 'idx', I, 'interval', await page.evaluate(() => window.__el.dataset.interval));
  const out = []; // moi ca: { name, pass, ... }
  const add = (name, pass, data) => out.push({ name, pass: !!pass, ...data });

  // sau mot hanh dong luc t: doi slide dau tien >= t-5, do scale 100 ms sau do va khoang toi lan tu chuyen ke tiep
  const afterAction = async (name, t) => {
    await waitChange();
    const L = await log(); const ch = changes(L);
    const act = ch.find((c) => c >= t - 5);
    let next = ch[ch.indexOf(act) + 1];
    if (next === undefined) { await waitChange(); next = changes(await log())[ch.length]; }
    const L2 = await log(); const s = at(L2, act + 100);
    const period = next - act;
    add(name, s && s[2] <= 0.05 && near(period, 5000, 200), { scaleAt100ms: s && +s[2].toFixed(3), nextAutoMs: fmt(period) });
  };
  const realSwipe = async (dx) => {
    const [x, y] = await box('.carousel__track');
    const cdp = await context.newCDPSession(page);
    const send = (type, px) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y, id: 1 }] });
    await send('touchStart', x + dx / 2);
    for (let k = 1; k <= 12; k++) { await send('touchMove', x + dx / 2 - (dx * k) / 12); await sleep(16); }
    await send('touchEnd', 0);
  };

  if (mode === 'cycle') {
    for (let k = 0; k < 6; k++) await waitChange();
    const L = await log(); const ch = changes(L);
    for (let k = 1; k < ch.length; k++) {
      const b = before(L, ch[k]);
      add('cycle ' + k, near(ch[k] - ch[k - 1], 5000, 150) && (1 - b[2]) * 5000 <= 150, { period: fmt(ch[k] - ch[k - 1]), gapToFullMs: fmt((1 - b[2]) * 5000), idx: b[1] });
    }
    if (ch.length < 6) add('enough cycles', false, { changes: ch.length });
  }

  const holdCase = async (name, start, end) => {
    await waitChange(); await sleep(2000);
    const t1 = await now(); await start();
    const a = (before(await log(), await now()) || [])[2];
    await sleep(3000);
    const b = (before(await log(), await now()) || [])[2]; const t2 = await now();
    await end(); const n = changes(await log()).length; await waitChange();
    const ch = changes(await log()); const run = ch[n] - ch[n - 1] - (t2 - t1);
    add(name, Math.abs(b - a) <= 0.01 && near(run, 5000, 200), { scaleDuringHold: [+a.toFixed(3), +b.toFixed(3)], runMs: fmt(run), holdMs: fmt(t2 - t1) });
  };
  if (mode === 'hold') {
    const c = await box('.carousel__track');
    await holdCase('hover', () => page.mouse.move(...c), () => page.mouse.move(2, 2));
    await holdCase('focus prev', () => page.evaluate(() => window.__el.querySelector('.carousel__prev').focus()), () => page.evaluate(() => document.activeElement.blur()));
    await holdCase('scrolled out', () => page.evaluate(() => window.scrollBy(0, 3000)), () => page.evaluate(() => window.__el.querySelector('.carousel__dots').scrollIntoView({ block: 'center' })));
    await holdCase('tab hidden', () => page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }), () => page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }));
    await waitChange(); await sleep(2000);
    const c2 = await box('.carousel__track');
    for (let k = 0; k < 2; k++) { await page.mouse.move(...c2); await sleep(1000); await page.mouse.move(2, 2); await sleep(500); }
    const n = changes(await log()).length; await waitChange();
    const ch = changes(await log()); const run = ch[n] - ch[n - 1] - 2000;
    add('hover x2 (1 s moi lan)', near(run, 5000, 200), { runMs: fmt(run) });
  }

  if (mode === 'reset') {
    const reset = async (name, act) => { await waitChange(); await sleep(3000); const t = await now(); await act(); await afterAction(name, t); };
    await reset('Next', () => page.evaluate(() => window.__el.querySelector('.carousel__next').click()));
    if (I === 0) await reset('dot 4', () => page.evaluate(() => window.__el.querySelectorAll('.carousel__dot')[3].click()));
    if (I === 1 && ENGINE === 'chromium') await reset('swipe (CDP touch that)', () => realSwipe(-500));
    await waitChange(); await sleep(3000);
    const pb = await box('.carousel__pause');
    await page.mouse.move(...pb); await page.mouse.down(); await page.mouse.up(); await sleep(150);
    const st = await page.evaluate(() => ({ paused: window.__el.hasAttribute('data-paused'), running: window.__el.hasAttribute('data-running') }));
    const lp = (await log()).slice(-1)[0];
    add('Pause', st.paused && !st.running && lp[2] >= 0.99, { ...st, scale: +lp[2].toFixed(3) });
    await sleep(1500);
    const tp = await now(); const n2 = changes(await log()).length;
    await page.mouse.down(); await page.mouse.up(); await sleep(130);
    const s = at(await log(), tp + 100); await waitChange();
    const run = changes(await log())[n2] - tp;
    add('Play (chuot tren nut)', s[2] <= 0.05 && near(run, 5000, 200), { scaleAt100ms: +s[2].toFixed(3), runMs: fmt(run) });
  }

  if (mode === 'touch') {
    if (ENGINE !== 'chromium') { console.log('touch: chi chromium'); process.exit(0); }
    await waitChange(); await sleep(3000); const t = await now();
    await realSwipe(-500); await afterAction('swipe that', t);
    await waitChange(); await sleep(3000); const t2 = await now();
    await realSwipe(500); await afterAction('swipe nguoc', t2);
  }

  if (mode === 'nextmouse') {
    await waitChange(); await sleep(1500);
    const nb = await box('.carousel__next');
    await page.mouse.move(...nb); await sleep(300);
    const n = changes(await log()).length;
    await page.mouse.down(); await page.mouse.up(); await waitChange();
    await sleep(1200);
    const s1 = (await log()).slice(-1)[0][2];
    const tl = await now(); if (process.env.BLUR) await page.evaluate(() => document.activeElement.blur()); await page.mouse.move(2, 2); await sleep(130);
    const s = at(await log(), tl + 100); const held = tl - changes(await log())[n];
    await waitChange();
    const run = changes(await log())[n + 1] - tl;
    add('Next khi chuot tren slideshow, roi chuot', s1 <= 0.01 && s[2] <= 0.05 && near(run, 5000, 200), { scaleWhileHover: +s1.toFixed(3), scaleAt100msAfterLeave: +s[2].toFixed(3), runAfterLeaveMs: fmt(run), hoverMs: fmt(held) });
  }

  if (mode === 'resize') {
    await waitChange(); await sleep(1000);
    const tShrink = await now(); await page.setViewportSize({ width: 700, height: 900 });
    await sleep(1500);
    const tGrow = await now(); await page.setViewportSize({ width: VW, height: VH });
    await sleep(2000);
    const s = (await log()).slice(-1)[0]; const elapsed = (await now()) - tGrow;
    const nBefore = changes(await log()).length;
    const ch0 = changes(await log());
    const early = ch0.filter((c) => c > tShrink && c < tShrink + 4800).length;
    await waitChange();
    const ch = changes(await log()); const next = ch[nBefore];
    add('resize 1440->700->1440', early === 0 && Math.abs(s[2] - elapsed / 5000) <= 0.1 && s[3] === 1 && near(next - tGrow, 5000, 400), { changesWithin4800AfterShrink: early, scaleAfterGrow: +s[2].toFixed(3), expected: +(elapsed / 5000).toFixed(3), msFromGrowToNextChange: fmt(next - tGrow), running: s[3] });
    await page.setViewportSize({ width: VW, height: VH });
  }

  if (mode === 'remount') {
    await waitChange(); await sleep(500);
    await page.evaluate(() => { const el = window.__el, p = el.parentNode, nx = el.nextSibling; el.remove(); p.insertBefore(el, nx); });
    await sleep(300);
    const t = await now(); const n = changes(await log()).length;
    for (let k = 0; k < 3; k++) await waitChange();
    const L = await log(); const ch = changes(L).slice(n);
    const steps = []; let prev = null;
    for (const c of ch) { const r = at(L, c); steps.push(r[1]); }
    const gaps = ch.map((c, i) => fmt(c - (i ? ch[i - 1] : t)));
    const total = await page.evaluate(() => window.__el.dots.length);
    const stepOk = steps.every((v, i) => i === 0 || v === (steps[i - 1] + 1) % total);
    add('remove + insert lai', ch.length >= 3 && stepOk && gaps.slice(1).every((g) => near(g, 5000, 200)), { gapsMs: gaps, dotIdx: steps, firstGapNote: 'tinh tu luc gan lai (~300 ms sau) nen <= 5000' });
  }

  console.table(out);
  console.log(JSON.stringify(out));
  await browser.close();
  process.exit(out.some((r) => !r.pass) || !out.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
