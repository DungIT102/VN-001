// menu-drawer-longtask.cjs — PRD-05b AC-T03-P2: long task do assets/menu-drawer.js (375x812, CDP CPU throttle).
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-longtask.cjs "/?view=qa-menu-drawer" [cpu=4] [runs=3] [cycles=3] [outFile]
// Mỗi run: reload có trace (pha tải: connectedCallback) + trace mở drawer và cycles×4 lần đổi cấp (vào cấp 2, vào cấp 3, Back, Back).
// In: byte JS, connectedCallback ms, RunTask >50 ms tách theo nguồn (menu-drawer.js), tổng ms script của file. outFile (tuỳ chọn) ghi JSON.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/?view=qa-menu-drawer', cpu = '4', runsArg = '3', cyclesArg = '3', outFile] = process.argv;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
  await context.addInitScript(() => {
    window.__c = [];
    const orig = customElements.define.bind(customElements);
    customElements.define = function (n, c, o) {
      if (n === 'menu-drawer') { const cb = c.prototype.connectedCallback; c.prototype.connectedCallback = function () { const t0 = performance.now(); const x = cb.apply(this, arguments); window.__c.push(+(performance.now() - t0).toFixed(2)); return x; }; }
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
  const isMd = (e) => /menu-drawer\.js/.test(e.args?.data?.url || '');
  const analyze = (ev) => {
    const own = ev.filter((e) => isMd(e) && e.dur);
    const rt = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const tasks = rt.map((t) => {
      const inside = (e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur;
      const md = own.some(inside);
      const kids = {};
      for (const k of ev.filter((e) => inside(e) && e.dur > 5000 && e.name !== 'RunTask')) { const key = k.name + (k.args?.data?.url ? ' ' + k.args.data.url.split('?')[0].split('/').pop() : ''); kids[key] = Math.max(kids[key] || 0, Math.round(k.dur / 1000)); }
      return { ms: Math.round(t.dur / 1000), menuDrawer: md, kids };
    });
    const sum = own.filter((e) => ['FunctionCall', 'EvaluateScript', 'v8.compile'].includes(e.name)).reduce((a, e) => a + e.dur, 0);
    return { over50: tasks.length, over50MenuDrawer: tasks.filter((t) => t.menuDrawer).length, over50Other: tasks.filter((t) => !t.menuDrawer).length, maxMenuDrawerEventMs: +(Math.max(0, ...own.map((e) => e.dur)) / 1000).toFixed(2), scriptTotalMs: +(sum / 1000).toFixed(2), menuDrawerEvents: own.length, tasks };
  };
  const out = [];
  for (let r = 0; r < +runsArg; r++) {
    const loadEv = await trace(async () => { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000); });
    const connect = await page.evaluate(() => window.__c);
    const info = await page.evaluate(() => ({ md: document.querySelectorAll('menu-drawer').length, enhanced: document.querySelector('menu-drawer')?.hasAttribute('data-enhanced'), style: document.querySelector('menu-drawer')?.dataset.style, panels: document.querySelectorAll('.menu-drawer__panel').length }));
    let changes = 0;
    const navEv = await trace(async () => {
      await page.click('[data-site-header-menu]');
      await page.waitForTimeout(600);
      const md = page.locator('menu-drawer');
      const fwd = async () => {
        const b = md.locator('.menu-drawer__open:visible').first();
        if (await b.count()) { await b.click(); changes++; await page.waitForTimeout(450); }
      };
      const bk = async () => {
        const b = md.locator('.menu-drawer__back:visible').first();
        if (await b.count()) { await b.click(); changes++; await page.waitForTimeout(450); }
      };
      for (let i = 0; i < +cyclesArg; i++) { await fwd(); await fwd(); await bk(); await bk(); }
      await page.waitForTimeout(300);
    });
    const lvl = await page.evaluate(() => document.querySelector('menu-drawer')?.dataset.level);
    out.push({ run: r + 1, info, connectMs: connect, load: analyze(loadEv), nav: { changes, finalLevel: lvl, ...analyze(navEv) } });
  }
  const bytes = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /menu-drawer\.js/.test(e.name)).map((e) => ({ transfer: e.transferSize, decoded: e.decodedBodySize })));
  const res = JSON.stringify({ jsBytes: bytes, cpu: +cpu, runs: out }, null, 1);
  if (outFile) require('fs').writeFileSync(outFile, res);
  console.log(res);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
