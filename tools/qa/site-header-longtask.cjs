// site-header-longtask.cjs — PRD-04 AC-T03-P2: long task do assets/site-header.js (375x812, CDP CPU throttle).
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/site-header-longtask.cjs "/?view=qa-site-header" [cpu=4] [runs=3] [scrolls=20]
// 1 lần openPreview (đăng nhập + tải 1) rồi mỗi run = reload có trace (pha connect) + 20 mouse.wheel 300px có trace (pha cuộn).
// In: byte site-header.js, connectedCallback ms, RunTask >50 ms tách theo nguồn (site-header.js = có FunctionCall/EvaluateScript url site-header.js bên trong), max dur sự kiện site-header.js.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/?view=qa-site-header', cpu = '4', runsArg = '3', scrollsArg = '20'] = process.argv;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
  await context.addInitScript(() => {
    window.__c = [];
    const orig = customElements.define.bind(customElements);
    customElements.define = function (n, c, o) {
      if (n === 'site-header') { const cb = c.prototype.connectedCallback; c.prototype.connectedCallback = function () { const t0 = performance.now(); const x = cb.apply(this, arguments); window.__c.push(+(performance.now() - t0).toFixed(2)); return x; }; }
      return orig(n, c, o);
    };
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
  const trace = async (fn) => {
    const ev = [];
    const h = (d) => ev.push(...d.value);
    cdp.on('Tracing.dataCollected', h);
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' });
    await fn();
    const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
    await cdp.send('Tracing.end'); await done;
    cdp.off('Tracing.dataCollected', h);
    return ev;
  };
  const isSh = (e) => /site-header\.js/.test(e.args?.data?.url || '');
  const analyze = (ev) => {
    const own = ev.filter((e) => isSh(e) && e.dur);
    const rt = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const tasks = rt.map((t) => {
      const inside = (e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur;
      const sh = own.some(inside);
      const kids = {};
      for (const k of ev.filter((e) => inside(e) && e.dur > 5000 && e.name !== 'RunTask')) { const key = k.name + (k.args?.data?.url ? ' ' + k.args.data.url.split('?')[0].split('/').pop() : ''); kids[key] = Math.max(kids[key] || 0, Math.round(k.dur / 1000)); }
      return { ms: Math.round(t.dur / 1000), siteHeader: sh, kids };
    });
    return { over50: tasks.length, over50SiteHeader: tasks.filter((t) => t.siteHeader).length, over50Other: tasks.filter((t) => !t.siteHeader).length, maxSiteHeaderEventMs: +(Math.max(0, ...own.map((e) => e.dur)) / 1000).toFixed(2), siteHeaderEvents: own.length, tasks };
  };
  const out = [];
  for (let r = 0; r < +runsArg; r++) {
    await page.evaluate(() => { window.scrollTo(0, 0); });
    const loadEv = await trace(async () => { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000); });
    const connect = await page.evaluate(() => window.__c);
    const info = await page.evaluate(() => ({ sh: document.querySelectorAll('site-header').length, h: document.documentElement.scrollHeight, sticky: document.querySelector('site-header')?.hasAttribute('data-sticky'), hide: document.querySelector('site-header')?.hasAttribute('data-hide-on-scroll'), ready: !!document.querySelector('[data-transparent-header-ready]') }));
    await page.mouse.move(180, 400);
    const scrollEv = await trace(async () => {
      for (let i = 0; i < +scrollsArg; i++) { await page.mouse.wheel(0, i < 12 ? 300 : -300); await page.waitForTimeout(120); }
      await page.waitForTimeout(500);
    });
    const hidden = await page.evaluate(() => ({ y: scrollY, hidden: document.querySelector('site-header')?.hasAttribute('data-hidden'), solid: document.querySelector('site-header')?.hasAttribute('data-solid') }));
    out.push({ run: r + 1, info, connectMs: connect, load: analyze(loadEv), scroll: analyze(scrollEv), after: hidden });
  }
  const bytes = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /site-header\.js/.test(e.name)).map((e) => ({ transfer: e.transferSize, decoded: e.decodedBodySize })));
  console.log(JSON.stringify({ jsBytes: bytes, runs: out }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
