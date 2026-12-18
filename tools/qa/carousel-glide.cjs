/**
 * carousel-glide.cjs — FIX-25: mỗi bước của slideshow / thanh thông báo trượt đúng một khung, đúng hướng, không trôi, không hở.
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/carousel-glide.cjs [chromium|firefox|webkit] [step|interrupt|all]
 * Chỉ dùng hợp đồng công khai: nút điều khiển, index/slides/track/isVertical, data-glide, data-sliding. Trang: /
 *   step: N1 (tiến, cuối→đầu, lùi; thời gian, trôi, hở, giật lùi) và RTL ở 375
 *   interrupt: N2 (bấm nhanh, chạm, lăn, đổi kích thước, gắn lại, phím, chấm, autoplay) và A1 (reduced motion)
 * Mã thoát 1 khi có mục trượt.
 */
const { openPreview } = require('./preview.cjs');
const engine = process.argv[2] || 'chromium';
const mode = process.argv[3] || 'all';
const TARGETS = [['slideshow', '.slideshow carousel-slider'], ['bar', '.announcement-bar carousel-slider']];
let failed = 0;
const ok = (id, pass, detail) => { if (!pass) failed++; console.log(`${pass ? 'PASS' : 'FAIL'} ${engine} ${id} ${JSON.stringify(detail ?? '')}`); };

async function open(width, { rtl = false, reduced = false } = {}) {
  const contextOptions = { ...(width < 700 && engine !== 'firefox' ? { isMobile: true, hasTouch: true } : {}), ...(reduced ? { reducedMotion: 'reduce' } : {}) };
  const opened = await openPreview({ path: '/', noPopup: true, browserName: engine, viewport: { width, height: width < 700 ? 812 : 900 }, contextOptions });
  const { page } = opened;
  page.on('pageerror', (e) => ok('không lỗi JS', false, e.message));
  if (rtl) {
    await page.route((url) => url.pathname === '/', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const response = await route.fetch();
      return route.fulfill({ response, body: (await response.text()).replace(/<html(?=[\s>])/, '<html dir="rtl"') });
    });
    await page.reload({ waitUntil: 'load' });
  }
  await page.waitForTimeout(1500);
  return opened;
}

// Stop autoplay and bring the carousel into view.
const prepare = (page, sel) => page.evaluate(async (s) => {
  const car = document.querySelector(s);
  car.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  if (car.f && !car.f.user && !car.f.still) car.pause.click();
  await new Promise((f) => setTimeout(f, 900));
  return { count: car.slides.length, vertical: car.isVertical, glide: car.hasAttribute('data-glide'), paused: car.hasAttribute('data-paused') };
}, sel);

const traceStep = (page, sel, dir) => page.evaluate(async ([s, d]) => {
  const car = document.querySelector(s);
  const edge = car.isVertical ? 'top' : 'left', key = car.isVertical ? 'scrollTop' : 'scrollLeft';
  const size = car.isVertical ? car.track.clientHeight : car.track.clientWidth;
  const sign = car.isRtl && !car.isVertical ? -1 : 1;
  const from = car.index, n = car.slides.length, to = (from + d + n) % n;
  const place = (i) => car.slides[i].getBoundingClientRect()[edge] - car.track.getBoundingClientRect()[edge];
  const start = performance.now();
  car.querySelector(d > 0 ? '.carousel__next' : '.carousel__prev').click();
  const rest = car.track[key];
  let first = null, drift = 0, gap = 0, back = 0, previous = Infinity, end = null, frames = 0;
  while (performance.now() - start < 1500) {
    await new Promise(requestAnimationFrame);
    if (!car.hasAttribute('data-sliding')) { end = performance.now() - start; break; }
    frames++;
    const a = place(from), b = place(to);
    if (first === null) first = b;
    drift = Math.max(drift, Math.abs(car.track[key] - rest));
    if (Math.abs(b) > 1) gap = Math.max(gap, Math.abs(Math.abs(b - a) - size));
    if (Math.abs(b) > previous + 1) back++;
    previous = Math.abs(b);
  }
  await new Promise((f) => setTimeout(f, 400));
  return {
    step: `${from}>${to}`, ms: end && Math.round(end), frames, drift: Math.round(drift), gap: Math.round(gap), back,
    direction: first !== null && Math.sign(first) === d * sign, atRest: Math.abs(place(to)) < 1.5, index: car.index === to,
    snap: getComputedStyle(car.track).scrollSnapType !== 'none', current: !car.dots.length || car.dots[to].getAttribute('aria-current') === 'true',
  };
}, [sel, dir]);

async function steps(width, options = {}) {
  const { browser, page } = await open(width, options);
  try {
    for (const [name, sel] of TARGETS) {
      const info = await prepare(page, sel);
      const tag = `${width}${options.rtl ? ' rtl' : ''} ${name}`;
      ok(`${tag} data-glide`, info.glide, info);
      const directions = [...Array(info.count).fill(1), ...Array(info.count).fill(-1)];
      for (const dir of directions) {
        const r = await traceStep(page, sel, dir);
        ok(`${tag} N1 ${r.step}`, r.ms >= 540 && r.ms <= 700 && r.frames > 10 && r.drift <= 1 && r.gap <= 1 && !r.back && r.direction && r.atRest && r.index && r.snap && r.current, r);
      }
    }
  } finally { await browser.close(); }
}

const rest = (page, sel, wait = 900) => page.evaluate(async ([s, w]) => {
  const car = document.querySelector(s);
  await new Promise((f) => setTimeout(f, w));
  const edge = car.isVertical ? 'top' : 'left';
  return {
    index: car.index, sliding: car.hasAttribute('data-sliding'), leftovers: car.querySelectorAll('[data-slide-move]').length,
    snap: getComputedStyle(car.track).scrollSnapType, vertical: car.isVertical,
    offset: Math.round(car.slides[car.index].getBoundingClientRect()[edge] - car.track.getBoundingClientRect()[edge]),
  };
}, [sel, wait]);
const settled = (r) => !r.sliding && !r.leftovers && r.snap !== 'none' && Math.abs(r.offset) <= 1;

async function interrupts(width) {
  const { browser, page } = await open(width);
  try {
    for (const [name, sel] of TARGETS) {
      const { count } = await prepare(page, sel);
      const tag = `${width} ${name}`;
      const index = () => page.evaluate((s) => document.querySelector(s).index, sel);
      const press = (cls) => page.evaluate(([s, c]) => document.querySelector(s).querySelector(c).click(), [sel, cls]);
      let from = await index();
      for (let i = 0; i < 3; i++) { await press('.carousel__next'); await page.waitForTimeout(150); }
      let r = await rest(page, sel);
      ok(`${tag} N2 bấm tiếp x3`, r.index === (from + 3) % count && settled(r), { from, count, ...r });
      from = r.index;
      await press('.carousel__next'); await page.waitForTimeout(150); await press('.carousel__prev');
      r = await rest(page, sel);
      ok(`${tag} N2 tiếp rồi lùi ngay`, r.index === from && settled(r), { from, ...r });

      // A late animationcancel of the first step must not cut the second one short
      const second = await page.evaluate(async (s) => {
        const car = document.querySelector(s), out = {};
        for (const [first, then] of [['next', 'prev'], ['prev', 'next'], ['next', 'next']]) {
          car.querySelector('.carousel__' + first).click();
          await new Promise((f) => setTimeout(f, 200));
          car.querySelector('.carousel__' + then).click();
          const start = performance.now();
          while (car.hasAttribute('data-sliding') && performance.now() - start < 1500) await new Promise(requestAnimationFrame);
          out[first + '+' + then] = Math.round(performance.now() - start);
          await new Promise((f) => setTimeout(f, 500));
        }
        return out;
      }, sel);
      ok(`${tag} N2 bước hai vẫn trượt trọn vẹn`, Object.values(second).every((ms) => ms >= 540 && ms <= 700), second);
      r = await rest(page, sel);

      for (const type of ['pointerdown', 'wheel', 'touchstart']) {
        await press('.carousel__next');
        await page.waitForTimeout(200);
        const cut = await page.evaluate(async ([s, t]) => {
          const car = document.querySelector(s), was = car.hasAttribute('data-sliding');
          car.track.dispatchEvent(t === 'wheel' ? new WheelEvent(t, { bubbles: true }) : t === 'pointerdown' ? new PointerEvent(t, { bubbles: true }) : new Event(t, { bubbles: true }));
          await new Promise((f) => setTimeout(f, 80));
          return { was, after: car.hasAttribute('data-sliding'), snap: getComputedStyle(car.track).scrollSnapType };
        }, [sel, type]);
        r = await rest(page, sel);
        ok(`${tag} N2 ${type} giữa chừng`, cut.was && !cut.after && cut.snap !== 'none' && settled(r), { cut, r });
      }

      from = r.index;
      await page.evaluate((s) => document.querySelector(s).track.focus({ preventScroll: true }), sel);
      await page.keyboard.press(r.vertical ? 'ArrowDown' : 'ArrowRight');
      r = await rest(page, sel);
      ok(`${tag} N2 phím mũi tên`, r.index === (from + 1) % count && settled(r), { from, ...r });
      await page.evaluate(() => document.activeElement.blur());

      if (await page.evaluate((s) => document.querySelector(s).dots.length, sel)) {
        const last = count - 1;
        await page.evaluate((s) => document.querySelector(s).dots[0].click(), sel); await rest(page, sel);
        await page.evaluate(([s, i]) => document.querySelector(s).dots[i].click(), [sel, last]);
        r = await rest(page, sel);
        ok(`${tag} N2 chấm 0 → cuối`, r.index === last && settled(r), r);
      }

      await press('.carousel__next'); await page.waitForTimeout(200);
      await page.evaluate((s) => { const car = document.querySelector(s), p = car.parentNode, next = car.nextSibling; car.remove(); p.insertBefore(car, next); }, sel);
      r = await rest(page, sel);
      ok(`${tag} N2 gỡ và gắn lại giữa chừng`, !r.sliding && !r.leftovers && r.snap !== 'none', r);

      const ran = await page.evaluate(async (s) => {
        const car = document.querySelector(s);
        if (car.f.user || car.f.still) car.pause.click();
        Object.assign(car.f, { hover: false, focus: false });
        car.sync();
        const start = car.index, sawSliding = [];
        const t = performance.now();
        while (performance.now() - t < parseInt(car.dataset.interval, 10) + 1200) { await new Promise(requestAnimationFrame); if (car.hasAttribute('data-sliding')) sawSliding.push(1); }
        const result = { start, end: car.index, frames: sawSliding.length, running: car.isRunning, status: car.status.textContent };
        car.pause.click();
        return result;
      }, sel);
      ok(`${tag} N2 tự chạy cũng trượt`, ran.end === (ran.start + 1) % count && ran.frames > 10, ran);
    }

    if (width > 700) {
      const [, sel] = TARGETS[0];
      await page.evaluate((s) => document.querySelector(s).querySelector('.carousel__next').click(), sel);
      await page.waitForTimeout(150);
      await page.setViewportSize({ width: 600, height: 812 });
      const r = await rest(page, sel, 1200);
      // PRD-11d (G2a 2026-12-18): controls_position 'end' giữ track dọc ở MỌI viewport; chỉ 'bottom' về ngang dưới 48em
      const isEnd = await page.evaluate((s) => document.querySelector(s).classList.contains('carousel--controls-end'), sel);
      ok(`${width} slideshow N2 đổi cỡ qua 48em giữa chừng`, r.vertical === isEnd && settled(r), { ...r, isEnd });
    }
  } finally { await browser.close(); }
}

async function reducedMotion() {
  const { browser, page } = await open(1440, { reduced: true });
  try {
    for (const [name, sel] of TARGETS) {
      const { count } = await prepare(page, sel);
      const r = await page.evaluate(async (s) => {
        const car = document.querySelector(s), from = car.index;
        car.querySelector('.carousel__next').click();
        await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
        const edge = car.isVertical ? 'top' : 'left';
        return { from, index: car.index, sliding: car.hasAttribute('data-sliding'), offset: Math.round(car.slides[car.index].getBoundingClientRect()[edge] - car.track.getBoundingClientRect()[edge]) };
      }, sel);
      ok(`1440 ${name} A1 giảm chuyển động: đổi ngay`, r.index === (r.from + 1) % count && !r.sliding && Math.abs(r.offset) <= 1, r);
    }
  } finally { await browser.close(); }
}

(async () => {
  if (mode !== 'interrupt') { for (const width of [1440, 375]) await steps(width); await steps(375, { rtl: true }); }
  if (mode !== 'step') { for (const width of [1440, 375]) await interrupts(width); await reducedMotion(); }
  console.log(failed ? `${failed} mục trượt` : 'Tất cả ĐẠT');
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log('ERR', e.message.slice(0, 400)); process.exitCode = 1; });
