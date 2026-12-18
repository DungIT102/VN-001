// node n2.cjs play|resize   (cwd tools/; env QA_BASE VW VH TOUCH)
const { openPreview, settle } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const mode = process.argv[2] || 'play';
const VW = +(process.env.VW || 375), VH = +(process.env.VH || 800);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-slideshow-controls', browserName: 'chromium', viewport: { width: VW, height: VH }, noPopup: true, contextOptions: { hasTouch: true, isMobile: true } });
  await page.evaluate(() => document.querySelectorAll('carousel-slider.carousel--hero')[0].querySelector('.carousel__dots').scrollIntoView({ block: 'center' }));
  await settle(page);
  await page.evaluate(() => {
    const el = document.querySelectorAll('carousel-slider.carousel--hero')[0];
    window.__el = el; window.__log = []; window.__t0 = performance.now();
    const tick = () => {
      const dot = el.querySelector('.carousel__dot[aria-current="true"]');
      let s = -1;
      if (dot) { const sc = getComputedStyle(dot, '::after').scale; const v = sc === 'none' ? [1, 1] : sc.split(' ').map(Number); s = Math.min(...v); }
      window.__log.push([performance.now() - window.__t0, [...el.querySelectorAll('.carousel__dot')].indexOf(dot), s, el.hasAttribute('data-running') ? 1 : 0]);
      requestAnimationFrame(tick);
    };
    tick();
  });
  const log = () => page.evaluate(() => window.__log);
  const now = () => page.evaluate(() => performance.now() - window.__t0);
  const changes = (L) => L.filter((r, i) => i && r[1] !== L[i - 1][1]).map((r) => r[0]);
  const waitChange = async () => { const n = changes(await log()).length; for (let k = 0; k < 400; k++) { await sleep(50); if (changes(await log()).length > n) return; } };
  const box = (sel) => page.evaluate((s) => { const r = window.__el.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  if (mode === 'play') {
    await waitChange(); await sleep(3000);
    const [x, y] = await box('.carousel__pause');
    await page.touchscreen.tap(x, y); await sleep(200);
    const st = await page.evaluate(() => ({ paused: window.__el.hasAttribute('data-paused'), running: window.__el.hasAttribute('data-running') }));
    const lp = (await log()).slice(-1)[0];
    console.log('Pause(tap)', st, 'scale', lp[2].toFixed(3));
    await sleep(1500);
    const n2 = changes(await log()).length;
    const tp = await now();
    await page.touchscreen.tap(x, y);
    await sleep(600);
    const L = await log();
    const rows = L.filter((r) => r[0] >= tp && r[0] <= tp + 400).filter((r, i) => i % 3 === 0).map((r) => [Math.round(r[0] - tp), +r[2].toFixed(3), r[3]]);
    console.log('samples [ms after tp, scale, running]', JSON.stringify(rows));
    await waitChange();
    const ch = changes(await log());
    console.log('Play(tap) run to next change ms', Math.round(ch[n2] - tp));
  }
  if (mode === 'resize') {
    // 375 -> 1440 -> 375, ghi lai moi lan doi slide va scale
    await waitChange(); await sleep(1200);
    const t0 = await now();
    const marks = [];
    const nCh = changes(await log()).length;
    const sizes = [[1440, 900], [VW, VH]];
    for (const [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      marks.push(['setViewport ' + w, Math.round(await now())]);
      await sleep(1500);
      const s = (await log()).slice(-1)[0];
      marks.push(['scale', +s[2].toFixed(3), 'running', s[3], 'idx', s[1]]);
    }
    const tEnd = await now();
    // chay them 3 lan doi slide de kiem do nhan doi
    for (let k = 0; k < 3; k++) await waitChange();
    const L = await log(); const ch = changes(L);
    console.log(JSON.stringify(marks));
    const all = ch.slice(nCh - 1).map((c) => Math.round(c));
    const gaps = all.slice(1).map((c, i) => c - all[i]);
    console.log('change times(ms)', JSON.stringify(all), 'gaps', JSON.stringify(gaps), 'tShrinkStart', Math.round(t0), 'tEnd', Math.round(tEnd));
    // scale vs thoi gian con lai: voi moi mau, kiem scale ~ (t - lastChange)/5000
    let maxErr = 0;
    for (const r of L) { if (r[0] < t0) continue; const lc = Math.max(...ch.filter((c) => c <= r[0])); const e = Math.abs(r[2] - (r[0] - lc) / 5000); if (e > maxErr) maxErr = e; }
    console.log('max |scale - elapsed/5000| trong cua so', maxErr.toFixed(3));
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
