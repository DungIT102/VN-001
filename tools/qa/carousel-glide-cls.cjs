/**
 * carousel-glide-cls.cjs — FIX-25 P2: CLS (tính cả shift ngay sau thao tác) và request thêm khi slideshow / thanh thông báo trượt.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/carousel-glide-cls.cjs
 * Font bị chặn để tách khỏi CLS do đổi font. Mỗi carousel: tiếp ×4, lùi ×2, bấm nhanh ×3. Mã thoát 1 khi CLS > 0.
 */
const { openPreview } = require('./preview.cjs');
(async () => {
  let failed = false;
  for (const width of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/', noPopup: true, viewport: { width, height: 900 } });
    try {
      await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (r) => r.abort());
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(2500);
      for (const sel of ['.slideshow carousel-slider', '.announcement-bar carousel-slider']) {
        const requests = [];
        const log = (r) => requests.push(r.url().split('?')[0].split('/').pop());
        page.on('request', log);
        const result = await page.evaluate(async (s) => {
          const car = document.querySelector(s), wait = (ms) => new Promise((f) => setTimeout(f, ms));
          const shifts = [], tasks = [];
          const a = new PerformanceObserver((l) => l.getEntries().forEach((e) => shifts.push({ v: +e.value.toFixed(5), from: (e.sources || []).map((x) => x.node && (x.node.className || x.node.nodeName)).slice(0, 3) })));
          const b = new PerformanceObserver((l) => l.getEntries().forEach((e) => tasks.push(Math.round(e.duration))));
          a.observe({ type: 'layout-shift' }); b.observe({ type: 'longtask' });
          if (!car.f.user) car.pause.click();
          for (let i = 0; i < 4; i++) { car.querySelector('.carousel__next').click(); await wait(800); }
          for (let i = 0; i < 2; i++) { car.querySelector('.carousel__prev').click(); await wait(800); }
          for (let i = 0; i < 3; i++) { car.querySelector('.carousel__next').click(); await wait(120); }
          await wait(1200);
          a.disconnect(); b.disconnect();
          return { cls: shifts.reduce((t, e) => t + e.v, 0), shifts, longTasks: tasks };
        }, sel);
        page.off('request', log);
        failed ||= result.cls > 0;
        console.log(result.cls ? 'FAIL' : 'PASS', width, sel.split(' ')[0], JSON.stringify(result), 'request:', JSON.stringify([...new Set(requests)].slice(0, 8)));
      }
    } finally { await browser.close(); }
  }
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log('ERR', e.message.slice(0, 300)); process.exitCode = 1; });
