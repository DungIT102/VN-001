/**
 * slide-video-controls.cjs: nút phát/dừng của slide video có đè lên hàng điều khiển hay chữ của slideshow không.
 * Chạy: QA_BASE=http://127.0.0.1:9239 node tools/qa/slide-video-controls.cjs [chromium|firefox|webkit] [view=qa-slideshow-video,...]
 * Đo ở 320, 375, 767, 1440, chữ 100 và 200 %; đặt lớp Right và Bottom tại chỗ (chỉ lớp CSS, không đổi setting). Thoát 0/1/2.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const { openPreview } = require('./preview.cjs');
const [, , engine = 'chromium', views = 'qa-slideshow-video,qa-slideshow-adapt-video,qa-slideshow-video-1'] = process.argv;
let failures = 0;

(async () => {
  for (const view of views.split(',')) {
    const { browser, page } = await openPreview({ path: `/?view=${view}`, browserName: engine, viewport: { width: 1440, height: 900 } });
    await page.waitForTimeout(1200);
    for (const width of [320, 375, 767, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      for (const size of ['100%', '200%']) {
        await page.evaluate((s) => { document.documentElement.style.fontSize = s === '100%' ? '' : s; }, size);
        await page.waitForTimeout(500);
        const rows = await page.evaluate(() => [...document.querySelectorAll('.slideshow')].flatMap((root, index) => {
          const video = root.querySelector('.slide__video-toggle');
          const carousel = root.querySelector('.carousel');
          if (!video || !carousel) return [];
          const slide = video.closest('.carousel__slide');
          const track = root.querySelector('.carousel__track');
          const box = (e) => e.getBoundingClientRect();
          const apart = (a, b) => Math.round(Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom) * 10) / 10;
          const right = carousel.classList.contains('carousel--controls-end');
          return ['end', 'bottom'].map((mode) => {
            carousel.classList.toggle('carousel--controls-end', mode === 'end');
            carousel.classList.toggle('carousel--controls-bottom', mode === 'bottom');
            const shift = { x: box(track).left - box(slide).left, y: box(track).top - box(slide).top };
            const v = box(video);
            const at = { left: v.left + shift.x, right: v.right + shift.x, top: v.top + shift.y, bottom: v.bottom + shift.y };
            const controls = [...root.querySelectorAll('.carousel__prev, .carousel__next, .carousel__pause, .carousel__dots')].filter((e) => e.offsetWidth);
            const texts = [...slide.querySelectorAll('.slide__content h1, .slide__content h2, .slide__content h3, .slide__content p, .slide__content a')].filter((e) => e.offsetWidth);
            const result = { index, mode, size: Math.round(v.width), gap: Math.min(...controls.map((c) => apart(at, box(c)))), text: Math.min(999, ...texts.map((t) => apart(v, box(t)))), row: Math.min(999, ...controls.flatMap((c) => texts.map((t) => { const b = box(t); return apart(box(c), { left: b.left + shift.x, right: b.right + shift.x, top: b.top + shift.y, bottom: b.bottom + shift.y }); }))), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            carousel.classList.toggle('carousel--controls-end', right);
            carousel.classList.toggle('carousel--controls-bottom', !right);
            return result;
          });
        }));
        for (const r of rows) {
          const ok = r.gap >= 0 && r.text >= 0 && r.row >= 0 && r.sideways <= 0 && r.size >= 24;
          if (!ok) failures += 1;
          console.log(ok ? 'PASS' : 'FAIL', engine, view, width, size, JSON.stringify(r));
        }
        if (!rows.length) { failures += 1; console.log('FAIL', view, 'không thấy slide video'); }
      }
    }
    await browser.close();
  }
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI', e.message); process.exit(2); });
