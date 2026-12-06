/**
 * cart-drawer-t03b-perf.cjs — PRD-07 AC-T03b-P1: long task khi cap nhat gio 3 dong (bam +/- dong 1), CPU x4, tach JS / trinh duyet.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03b-perf.cjs <out.json> [runs=5] [cpu=4]
 * Chi Chromium. Moi run: trace khi bam nut (xen ke tang/giam de so luong khong troi), PerformanceObserver longtask trong trang,
 * va phan tich RunTask > 50 ms: JS cart-drawer-update.js (FunctionCall/EvaluateScript), ParseHTML, UpdateLayoutTree, Layout, Paint/khac.
 * Cung do (ngoai trace): thoi gian response change.js -> DOM ap xong (MutationObserver cuoi) bang performance.now.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, runsArg = '5', cpu = '4'] = process.argv;
(async () => {
  const { browser, context, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: 1440, height: 900 } });
  const out = { cpu: +cpu, runs: [] };
  try {
    await seedCart(page, { lines: 3 });
    await page.addInitScript(() => {
      window.__lt = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ start: e.startTime, dur: e.duration }); }).observe({ type: 'longtask', buffered: true });
      const of = window.fetch; window.__t = {};
      window.fetch = async function (...a) { const r = await of.apply(this, a); if (/cart\/change\.js/.test(String(a[0]))) { window.__t.resp = performance.now(); } return r; };
    });
    await page.reload({ waitUntil: 'load' }); await sleep(1500);
    await page.click('[data-cart-drawer-trigger]'); await sleep(1500); // opens drawer + loads update module
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
    const lines = await page.evaluate(() => document.querySelectorAll('cart-drawer [data-key]').length);
    out.lines = lines;
    for (let r = 0; r < +runsArg; r++) {
      const kind = r % 2 === 0 ? 'increase' : 'decrease';
      await page.evaluate(() => { window.__lt.length = 0; window.__t = {}; const c = document.querySelector('#CartDrawer-Content'); window.__mo = null; new MutationObserver(() => { window.__t.last = performance.now(); }).observe(document.querySelector('cart-drawer'), { childList: true, subtree: true, characterData: true }); });
      const reqs = []; const rq = (q) => reqs.push(q.method() + ' ' + new URL(q.url()).pathname.slice(0, 60)); page.on('request', rq);
      const ev = []; const h = (d) => ev.push(...d.value);
      cdp.on('Tracing.dataCollected', h);
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' });
      await page.click('cart-drawer [data-key] [data-quantity-action="' + kind + '"]');
      await sleep(1500);
      const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
      await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', h);
      page.off('request', rq);
      const pg = await page.evaluate(() => ({ lt: window.__lt, t: window.__t, n: document.querySelectorAll('cart-drawer [data-key]').length }));
      const upd = (e) => /cart-drawer-update\.js/.test(e.args?.data?.url || '');
      const cdUpdate = ev.filter((e) => upd(e) && e.dur);
      // task chua JS cart-drawer-update sau khi response ve = task ap DOM
      const tasks = ev.filter((e) => e.name === 'RunTask' && e.dur > 8000);
      const rep = tasks.map((t) => {
        const inside = ev.filter((e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && e !== t && e.dur);
        const sum = (names) => Math.round(inside.filter((e) => names.includes(e.name)).reduce((a, e) => a + (e.ph === 'X' ? e.dur : 0), 0) / 1000);
        const js = inside.some((e) => upd(e));
        // JS: top-level FunctionCall/EvaluateScript in cart-drawer-update.js: take max enclosing (avoid nesting)
        const fc = inside.filter((e) => e.name === 'FunctionCall' && upd(e)).reduce((a, e) => Math.max(a, e.dur), 0);
        return { ms: +(t.dur / 1000).toFixed(1), hasUpdateJs: js, jsFunctionCallMs: +(fc / 1000).toFixed(1), parseHTML: sum(['ParseHTML']), styleRecalc: sum(['UpdateLayoutTree', 'RecalculateStyles']), layout: sum(['Layout']), paintEtc: sum(['Paint', 'PrePaint', 'Layerize', 'Commit', 'UpdateLayer']), top: inside.filter((e) => e.name !== 'RunTask').sort((a, b) => b.dur - a.dur).slice(0, 3).map((e) => e.name + ' ' + Math.round(e.dur / 1000) + 'ms ' + String((e.args && e.args.data && (e.args.data.url || e.args.data.functionName)) || '').slice(-60)) };
      }).filter((x) => x.ms > 8);
      out.runs.push({ run: r + 1, reqs: reqs.filter((u) => !/.(js|css|png|jpg|woff2?)/.test(u)), kind, linesAfter: pg.n, longtasksInPage: pg.lt.map((x) => +x.dur.toFixed(1)), respToDomMs: pg.t.resp && pg.t.last ? +(pg.t.last - pg.t.resp).toFixed(1) : null, tasks: rep.filter((x) => x.hasUpdateJs || x.ms > 50) });
    }
  } finally { const s = JSON.stringify(out, null, 1); if (outFile) fs.writeFileSync(outFile, s); console.log(s); await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
