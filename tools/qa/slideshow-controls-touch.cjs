// node qa/slideshow-controls-touch.cjs [sections=0,1]   (cwd tools/; env QA_BASE; 375x812 hasTouch+isMobile)
// NOTE: Input.synthesizeScrollGesture(touch) is a no-op here; uses Input.dispatchTouchEvent. Snap resolution after CDP touch is unreliable (WARN).
// 0=S1 Right+fit, 1=S2 Bottom+fit, 2=S3 Right+adapt, 3=S4 Bottom+adapt. Exit 1 on any FAIL.
const { openPreview, settle } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const secs = (process.argv[2] || '0,1').split(',').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
let STEPS = 12, GAP = 16; // slow drag (no fling) for Right so the following taps are not swallowed; fast flick for Bottom
const chk = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + info); };
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-slideshow-controls-all', browserName: 'chromium', viewport: { width: 375, height: 812 }, noPopup: true, contextOptions: { hasTouch: true, isMobile: true } });
  const cdp = await page.context().newCDPSession(page);
  const S = (i) => page.evaluate((i) => {
    const el = document.querySelectorAll('carousel-slider.carousel--hero')[i], t = el.querySelector('.carousel__track');
    const dots = [...el.querySelectorAll('.carousel__dot')];
    return { cur: dots.findIndex((d) => d.getAttribute('aria-current') === 'true') + 1, st: t.scrollTop, sl: t.scrollLeft, sy: scrollY, dir: getComputedStyle(t).flexDirection };
  }, i);
  const center = (i) => page.evaluate((i) => {
    const t = document.querySelectorAll('carousel-slider.carousel--hero')[i].querySelector('.carousel__track');
    const r = t.getBoundingClientRect();
    scrollTo(0, Math.max(0, scrollY + r.top + r.height / 2 - innerHeight / 2));
    const r2 = t.getBoundingClientRect();
    return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2, room: document.documentElement.scrollHeight - innerHeight - scrollY };
  }, i);
  const swipe = async (c, dx, dy) => {
    // synthesizeScrollGesture(touch) is a no-op in this Chromium build (measured): drive real touch events instead
    const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p });
    await send('touchStart', [{ x: c.x, y: c.y }]);
    for (let k = 1; k <= STEPS; k++) { await send('touchMove', [{ x: c.x + dx * k / STEPS, y: c.y + dy * k / STEPS }]); await sleep(GAP); }
    await send('touchEnd', []);
    await settle(page); await sleep(300); await settle(page);
  };
  const tap = async (i, sel) => {
    const [x, y] = await page.evaluate(([i, sel]) => { const b = document.querySelectorAll('carousel-slider.carousel--hero')[i].querySelector(sel); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [i, sel]);
    await settle(page); let p = -1; for (let k = 0; k < 40; k++) { const q = await page.evaluate(() => scrollY); if (q === p) break; p = q; await sleep(150); } /* page fling must end, else the tap only stops it */ const [x2, y2] = await page.evaluate(([i, sel]) => { const r = document.querySelectorAll('carousel-slider.carousel--hero')[i].querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [i, sel]); await page.evaluate(() => { window.__ev = []; if (!window.__evOn) { window.__evOn = 1; for (const t of ["pointerdown", "pointerup", "pointercancel", "touchstart", "touchend", "touchcancel", "click"]) document.addEventListener(t, (e) => window.__ev.push(t + ":" + (e.target.closest && e.target.closest("button") ? e.target.closest("button").className.split(" ").pop() : e.target.nodeName)), true); } });
const hit = await page.evaluate(([i, sel, x, y]) => !!document.elementFromPoint(x, y)?.closest(sel), [i, sel, x2, y2]); if (!hit) console.log("WARN tap target not under point", sel); await page.touchscreen.tap(x2, y2); await sleep(300); if (!(await page.evaluate(() => window.__ev.includes("click:" + window.__ev[0].split(":")[1])))) { console.log("   NOTE first tap after CDP fling produced no click (Chromium swallows tap that stops a fling); retapping once"); await page.touchscreen.tap(x2, y2); } await settle(page); await sleep(600); await settle(page); console.log("   tap", sel, "events", JSON.stringify(await page.evaluate(() => window.__ev)));
  };
  for (const i of secs) {
    const right = i % 2 === 0; STEPS = right ? 12 : 20; GAP = right ? 16 : 5; const tag = 'S' + (i + 1) + (right ? ' Right' : ' Bottom');
    await page.evaluate(() => scrollTo(0, 0));
    let c = await center(i); await settle(page);
    let b = await S(i); console.log(tag, 'start', JSON.stringify(b), 'room', c.room);
    if (right) {
      chk(tag + ' track column', b.dir === 'column', b.dir);
      await swipe(c, 0, -300); let a = await S(i);
      chk(tag + ' yDistance -300 (finger up): cur kept', a.cur === b.cur, b.cur + '->' + a.cur);
      chk(tag + ' yDistance -300: scrollTop kept', Math.abs(a.st - b.st) <= 1, b.st + '->' + a.st);
      chk(tag + ' yDistance -300: scrollY >= +150', a.sy - b.sy >= 150, b.sy + '->' + a.sy);
      c = await center(i); await settle(page); b = await S(i);
      await swipe(c, 0, 300); a = await S(i);
      console.log(tag, 'yDistance +300 (finger down) info', 'cur ' + b.cur + '->' + a.cur + ' scrollTop ' + b.st + '->' + a.st + ' scrollY ' + b.sy + '->' + a.sy);
      chk(tag + ' yDistance +300: cur & scrollTop kept', a.cur === b.cur && Math.abs(a.st - b.st) <= 1, '');
      for (const dx of [-200, 200]) {
        c = await center(i); await settle(page); b = await S(i);
        await swipe(c, dx, 0); a = await S(i);
        chk(tag + ' xDistance ' + dx + ': cur/scrollTop/scrollLeft kept', a.cur === b.cur && Math.abs(a.st - b.st) <= 1 && Math.abs(a.sl - b.sl) <= 1, 'cur ' + b.cur + '->' + a.cur + ' st ' + b.st + '->' + a.st + ' sl ' + b.sl + '->' + a.sl);
      }
      await page.evaluate((i) => document.querySelectorAll('carousel-slider.carousel--hero')[i].go(0), i); await settle(page); await sleep(1500);
      await tap(i, '.carousel__next'); let s = await S(i); chk(tag + ' tap Next ->2', s.cur === 2, JSON.stringify(s));
      await tap(i, '.carousel__next'); s = await S(i); chk(tag + ' tap Next ->3', s.cur === 3, JSON.stringify(s));
      await tap(i, '.carousel__dot'); s = await S(i); chk(tag + ' tap dot1 ->1', s.cur === 1, JSON.stringify(s));
    } else {
      chk(tag + ' track row', b.dir === 'row', b.dir);
      await swipe(c, -200, 0); let a = await S(i);
      if (a.cur === 2) chk(tag + ' xDistance -200: slide 2', true, 'sl ' + a.sl); else if (a.sl > 0) console.log('WARN ' + tag + ' xDistance -200: track moved (scrollLeft ' + a.sl + ') but CDP touch does not resolve scroll-snap (same on a plain snap div): needs real device', 'cur ' + a.cur); else chk(tag + ' xDistance -200: slide 2', false, 'scrollLeft 0, track did not move');
      c = await center(i); await settle(page);
      await swipe(c, 200, 0); a = await S(i);
      console.log(tag, 'xDistance +200 info: cur', a.cur);
      c = await center(i); await settle(page); b = await S(i);
      await swipe(c, 0, -300); a = await S(i);
      chk(tag + ' yDistance -300: scrollY >= +150', a.sy - b.sy >= 150, b.sy + '->' + a.sy + ' cur ' + b.cur + '->' + a.cur);
      c = await center(i); await settle(page); b = await S(i);
      await swipe(c, 0, 300); a = await S(i);
      console.log(tag, 'yDistance +300 info', 'scrollY ' + b.sy + '->' + a.sy + ' cur ' + b.cur + '->' + a.cur);
    }
  }
  await browser.close();
  console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
