// carousel-longtask.cjs — Carousel AC-T06-P2: long task lúc connect + CLS qua tải, 3 autoplay, 3 bấm next (375x812, CDP CPU throttle, trang cao).
// Chạy (từ tools/): STORE_PASSWORD=… node qa/carousel-longtask.cjs "/?view=qa-carousel" [cpu=4] [runs=3] [outTrace.json]
// Mỗi lần chạy LẠNH (browser mới, cache tắt). Bọc customElements.define('carousel-slider') để đo thời gian connectedCallback từng instance;
// trace (devtools.timeline) lấy RunTask > 50 ms + sự kiện con (EvaluateScript/FunctionCall/Layout…) để phân biệt Layout lần đầu với JS của theme.
// Sau tải: lấy carousel-slider[data-autoplay] đầu tiên, chờ 3 lần đổi slide tự động (~16 s), rồi bấm next 3 lần. In JSON.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/?view=qa-carousel', cpu = '4', runsArg = '3', traceOut = ''] = process.argv;
  const all = [];
  for (let r = 0; r < +runsArg; r++) {
    const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
    await context.addInitScript(() => {
      window.__m = { lt: [], ls: [], connect: [] };
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lt.push({ t: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__m.ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => (s.node && (s.node.nodeName + '.' + (s.node.className || ''))) || '?') });
      }).observe({ type: 'layout-shift', buffered: true });
      const orig = customElements.define.bind(customElements);
      customElements.define = function (n, c, o) {
        if (n === 'carousel-slider') { const cb = c.prototype.connectedCallback; c.prototype.connectedCallback = function () { const t0 = performance.now(); const x = cb.apply(this, arguments); window.__m.connect.push(+(performance.now() - t0).toFixed(1)); return x; }; }
        return orig(n, c, o);
      };
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('div'); s.style.height = '3000px'; document.body.appendChild(s); });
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
    // RunTask > 50 ms ở renderer main + sự kiện con
    const rt = events.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const tasks = rt.map((t) => {
      const kids = events.filter((e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && e.dur > 5000 && e.name !== 'RunTask');
      const sum = {}; for (const k of kids) { const key = k.name + (k.args?.data?.url ? ' ' + k.args.data.url.split('?')[0].split('/').pop() : ''); sum[key] = Math.max(sum[key] || 0, Math.round(k.dur / 1000)); }
      return { ms: Math.round(t.dur / 1000), kids: sum };
    });
    const load = await page.evaluate(() => ({ lt: window.__m.lt.map((x) => [Math.round(x.t), Math.round(x.d)]), connect: window.__m.connect, ls: window.__m.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0), lsSrc: window.__m.ls.map((x) => [Math.round(x.t), +x.v.toFixed(4), x.input, x.src]), n: document.querySelectorAll('carousel-slider').length, scripts: performance.getEntriesByType('resource').filter((e) => /carousel-slider\.js/.test(e.name)).length }));
    // sau tải: autoplay x3 + next x3 (quan sát từ đầu, dùng mốc đo mới)
    const idx0 = await page.evaluate(() => { const el = document.querySelector('carousel-slider[data-autoplay]'); el.scrollIntoView({ block: 'center' }); window.__after = { ls: [] }; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__after.ls.push({ t: Math.round(e.startTime), ch: window.__changes, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => s.node ? s.node.nodeName + '.' + s.node.className : '(removed)') }); }).observe({ type: 'layout-shift', buffered: false }); window.__after.lt = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__after.lt = Math.max(window.__after.lt, e.duration); }).observe({ type: 'longtask' }); window.__changes = 0; let last = el.index; setInterval(() => { if (el.index !== last) { last = el.index; window.__changes++; } }, 50); return el.index; });
    const t0 = Date.now();
    while (Date.now() - t0 < 40000 && (await page.evaluate(() => window.__changes)) < 3) await page.waitForTimeout(250);
    const autoplayChanges = await page.evaluate(() => window.__changes);
    const autoplayMs = Date.now() - t0;
    // dừng autoplay để bấm tay rõ ràng
    const next = page.locator('carousel-slider[data-autoplay] .carousel__next').first();
    for (let i = 0; i < 3; i++) { await next.click(); await page.waitForTimeout(900); }
    const afterT = await page.evaluate(() => Math.round(performance.now())); const after = await page.evaluate(() => window.__after);
    all.push({ run: r + 1, scriptRequests: load.scripts, instances: load.n, connectMs: load.connect, maxConnectMs: Math.max(0, ...load.connect), longtaskApiLoadCount: load.lt.length, carouselTasks: tasks.filter((t)=>Object.keys(t.kids).some((k)=>/carousel/.test(k))), tasksOver50: tasks.length, tasksMax: Math.max(0,...tasks.map((t)=>t.ms)), clsLoadNoInput: +load.ls.toFixed(5), lsLoad: load.lsSrc, autoplayChanges, autoplayMs, afterLongtaskMax: Math.round(after.lt), afterCls: +after.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0).toFixed(5), afterLs: after.ls, afterEndT: afterT });
    await browser.close();
  }
  console.log(JSON.stringify(all, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
