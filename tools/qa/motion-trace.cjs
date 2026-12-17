/**
 * motion-trace.cjs — đo chuyển động theo khung hình: đổi slide (slideshow, announcement bar) và header khi cuộn.
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/motion-trace.cjs [path=/]
 * In ra mỗi bước đổi slide: thời gian di chuyển (ms), quãng đường (số slide), khung dài nhất;
 * header: trạng thái cờ data-* và màu nền ở các mốc cuộn, số lần ẩn/hiện khi cuộn rung ±2 px.
 * Chromium, 1440×900 và 375×812 cảm ứng. Không sửa gì trên trang.
 */
const { openPreview, settle } = require('./preview.cjs');
const PATH = process.argv[2] || '/';

const traceCarousel = (page, sel) => page.evaluate(async (s) => {
  const car = document.querySelector(s);
  if (!car || !car.slides || car.slides.length < 2) return null;
  car.closest('.shopify-section').scrollIntoView({ block: 'start', behavior: 'instant' });
  car.pause?.click(); // dừng tự chạy để chỉ đo bước do script gọi
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(1200);
  const out = [];
  const n = car.slides.length;
  for (let step = 0; step < n; step++) {
    const from = car.index;
    const key = car.isVertical ? 'scrollTop' : 'scrollLeft';
    const size = car.isVertical ? car.track.clientHeight : car.track.clientWidth;
    const start = performance.now(), p0 = car.track[key];
    let last = p0, lastMove = start, prev = start, worst = 0, t = start;
    car.go(from + 1);
    while (t - start < 2000) {
      t = await new Promise(requestAnimationFrame);
      if (t > start) worst = Math.max(worst, t - prev);
      prev = t;
      if (Math.abs(car.track[key] - last) > 0.5) { last = car.track[key]; lastMove = t; }
    }
    out.push({ from, to: car.index, ms: Math.round(lastMove - start), slidesPassed: +Math.abs((last - p0) / size).toFixed(2), worstFrame: Math.round(worst) });
  }
  return { vertical: car.isVertical, steps: out };
}, sel);

(async () => {
  for (const v of [{ n: '1440', w: 1440, h: 900, o: {} }, { n: '375', w: 375, h: 812, o: { isMobile: true, hasTouch: true } }]) {
    const { browser, page } = await openPreview({ path: PATH, noPopup: true, viewport: { width: v.w, height: v.h }, contextOptions: v.o });
    try {
      await page.waitForTimeout(1500);
      const state = () => page.evaluate(() => {
        const h = document.querySelector('site-header'), b = getComputedStyle(h);
        return { y: Math.round(scrollY), flags: [...h.attributes].map((a) => a.name).filter((a) => /^data-(transparent|solid|stuck|hidden)$/.test(a)).join(' '), bg: b.backgroundColor };
      });
      const to = async (y) => { await page.evaluate((t) => scrollTo({ top: t, behavior: 'instant' }), y); await page.waitForTimeout(500); return state(); };
      const header = [];
      for (const y of [0, 20, 60, 300, 280, 700, 600, 20, 0]) header.push(await to(y));
      await to(600);
      const jitter = await page.evaluate(async () => {
        const h = document.querySelector('site-header'); let flips = 0;
        const o = new MutationObserver((r) => { flips += r.length; }); o.observe(h, { attributeFilter: ['data-hidden'] });
        for (let i = 0; i < 10; i++) { scrollBy({ top: i % 2 ? 2 : -2, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
        o.disconnect(); return flips;
      });
      console.log(v.n, 'header', JSON.stringify(header));
      console.log(v.n, 'hiddenFlipsFor10Jitters', jitter);
      console.log(v.n, 'slideshow', JSON.stringify(await traceCarousel(page, '.slideshow carousel-slider')));
      console.log(v.n, 'bar', JSON.stringify(await traceCarousel(page, '.announcement-bar carousel-slider')));
      await settle(page);
    } finally { await browser.close(); }
  }
})();
