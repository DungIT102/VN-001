// announcement-bar-longtask.cjs — PRD-03 AC-T06-P2: pha TẢI của thanh thông báo (375x812, CDP CPU throttle, chạy lạnh mỗi lần).
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/announcement-bar-longtask.cjs "/" [cpu=4] [runs=3] [traceOut.json]
// In: số request carousel-slider.js và overlay-dialog.js (+ byte), số carousel-slider trên trang, thời gian connectedCallback từng instance,
// RunTask > 50 ms từ trace (+ sự kiện con >5 ms, tách theo URL), longtask API, CLS tải (không hadRecentInput). Khác carousel-longtask.cjs: bỏ pha autoplay/next.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/', cpu = '4', runsArg = '3', traceOut = ''] = process.argv;
  const all = [];
  for (let r = 0; r < +runsArg; r++) {
    const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
    await context.addInitScript(() => {
      window.__m = { lt: [], ls: [], connect: [] };
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput }); }).observe({ type: 'layout-shift', buffered: true });
      const orig = customElements.define.bind(customElements);
      customElements.define = function (n, c, o) {
        if (n === 'carousel-slider') { const cb = c.prototype.connectedCallback; c.prototype.connectedCallback = function () { const t0 = performance.now(); const x = cb.apply(this, arguments); window.__m.connect.push(+(performance.now() - t0).toFixed(1)); return x; }; }
        return orig(n, c, o);
      };
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
    const events = [];
    cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
    await cdp.send('Tracing.end'); await done;
    if (traceOut && r === 0) fs.writeFileSync(traceOut, JSON.stringify({ traceEvents: events }));
    const rt = events.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const tasks = rt.map((t) => {
      const kids = events.filter((e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && e.dur > 5000 && e.name !== 'RunTask');
      const sum = {}; for (const k of kids) { const key = k.name + (k.args?.data?.url ? ' ' + k.args.data.url.split('?')[0].split('/').pop() : ''); sum[key] = Math.max(sum[key] || 0, Math.round(k.dur / 1000)); }
      return { ms: Math.round(t.dur / 1000), kids: sum };
    });
    const load = await page.evaluate(() => {
      const res = (re) => performance.getEntriesByType('resource').filter((e) => re.test(e.name)).map((e) => ({ transfer: e.transferSize, decoded: e.decodedBodySize }));
      return {
        lt: window.__m.lt, connect: window.__m.connect,
        cls: window.__m.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0),
        instances: document.querySelectorAll('carousel-slider').length,
        bars: document.querySelectorAll('.announcement-bar').length,
        slides: document.querySelectorAll('.announcement-bar .carousel__slide, .announcement-bar [data-slide]').length,
        carouselJs: res(/carousel-slider\.js/), overlayJs: res(/overlay-dialog\.js/),
      };
    });
    all.push({ run: r + 1, carouselRequests: load.carouselJs.length, carouselJs: load.carouselJs, overlayRequests: load.overlayJs.length, overlayJs: load.overlayJs, instances: load.instances, bars: load.bars, connectMs: load.connect, maxConnectMs: Math.max(0, ...load.connect), longtaskApi: load.lt, tasksOver50: tasks.length, tasks, cls: +load.cls.toFixed(5) });
    await browser.close();
  }
  console.log(JSON.stringify(all, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
