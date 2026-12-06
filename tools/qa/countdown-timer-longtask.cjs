// countdown-timer-longtask.cjs — PRD-05c AC-T03-P2: long task do assets/countdown-timer.js (375x812, CDP CPU throttle) + tab ẩn không ghi DOM.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-longtask.cjs "/?view=qa-countdown-timer" [cpu=4] [ticks=30] [hiddenSec=10] [outFile]
// Pha 1: reload có trace (connectedCallback), pha 2: trace ticks giây (tick() đo bằng wrap prototype), pha 3: giả lập tab ẩn (override document.hidden + visibilitychange), đếm mutation trên .countdown-timer__value.
// In JSON: long task >50 ms (tách nguồn), tick max ms, mutation khi ẩn, mutation sau khi hiện lại.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/?view=qa-countdown-timer', cpu = '4', ticksArg = '30', hidArg = '10', outFile] = process.argv;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
  await context.addInitScript(() => {
    window.__c = []; window.__t = [];
    const orig = customElements.define.bind(customElements);
    customElements.define = function (n, c, o) {
      if (n === 'countdown-timer') {
        const cb = c.prototype.connectedCallback; const tk = c.prototype.tick;
        c.prototype.connectedCallback = function () { const t0 = performance.now(); const x = cb.apply(this, arguments); window.__c.push(+(performance.now() - t0).toFixed(2)); return x; };
        c.prototype.tick = function () { const t0 = performance.now(); const x = tk.apply(this, arguments); window.__t.push(+(performance.now() - t0).toFixed(2)); return x; };
      }
      return orig(n, c, o);
    };
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
  const trace = async (fn) => {
    const ev = []; const h = (d) => ev.push(...d.value);
    cdp.on('Tracing.dataCollected', h);
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' });
    await fn();
    const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
    await cdp.send('Tracing.end'); await done;
    cdp.off('Tracing.dataCollected', h);
    return ev;
  };
  const isCt = (e) => /countdown-timer\.js/.test(e.args?.data?.url || '');
  const analyze = (ev) => {
    const own = ev.filter((e) => isCt(e) && e.dur);
    const rt = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const tasks = rt.map((t) => {
      const inside = (e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur;
      const kids = {};
      for (const k of ev.filter((e) => inside(e) && e.dur > 5000 && e.name !== 'RunTask')) { const key = k.name + (k.args?.data?.url ? ' ' + k.args.data.url.split('?')[0].split('/').pop() : ''); kids[key] = Math.max(kids[key] || 0, Math.round(k.dur / 1000)); }
      return { ms: Math.round(t.dur / 1000), countdownTimer: own.some(inside), kids };
    });
    return { over50: tasks.length, over50CountdownTimer: tasks.filter((t) => t.countdownTimer).length, over50Other: tasks.filter((t) => !t.countdownTimer).length, maxTimerEventMs: +(Math.max(0, ...own.map((e) => e.dur)) / 1000).toFixed(2), timerEvents: own.length, tasks };
  };
  const loadEv = await trace(async () => { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000); });
  const connect = await page.evaluate(() => window.__c);
  const info = await page.evaluate(() => ({ timers: document.querySelectorAll('countdown-timer').length, values: document.querySelectorAll('.countdown-timer__value').length, ticksSoFar: window.__t.length }));
  await page.evaluate(() => { window.__t.length = 0; });
  const tickEv = await trace(async () => { await page.waitForTimeout((+ticksArg) * 1000 + 500); });
  const tickMs = await page.evaluate(() => window.__t.slice());
  // tab ẩn
  await page.evaluate(() => {
    window.__m = 0;
    window.__mo = new MutationObserver((l) => { window.__m += l.length; });
    window.__mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    window.__t.length = 0;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    window.__m = 0; // bỏ qua mutation do chính thao tác giả lập
  });
  await page.waitForTimeout(+hidArg * 1000);
  const hidden = await page.evaluate(() => ({ mutations: window.__m, ticks: window.__t.length }));
  await page.evaluate(() => {
    delete document.hidden; delete document.visibilityState;
    window.__m = 0; window.__t.length = 0;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(3500);
  const resumed = await page.evaluate(() => ({ mutations: window.__m, ticks: window.__t.length }));
  const bytes = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /countdown-timer\.js/.test(e.name)).map((e) => ({ transfer: e.transferSize, decoded: e.decodedBodySize })));
  const res = JSON.stringify({
    jsBytes: bytes, cpu: +cpu, info, connectMs: connect,
    load: analyze(loadEv),
    ticks: { count: tickMs.length, maxMs: Math.max(0, ...tickMs), avgMs: +(tickMs.reduce((a, b) => a + b, 0) / (tickMs.length || 1)).toFixed(2), ...analyze(tickEv) },
    hiddenSec: +hidArg, hidden, resumed,
  }, null, 1);
  if (outFile) require('fs').writeFileSync(outFile, res);
  console.log(res);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
