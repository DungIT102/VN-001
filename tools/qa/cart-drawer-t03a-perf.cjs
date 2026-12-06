/**
 * cart-drawer-t03a-perf.cjs — PRD-07 AC-T03a-P1: (2) request + initiator co/khong cart-drawer.js, (3) long task do cart-drawer.js (CPU x4).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03a-perf.cjs <out.json> [runs=5] [cpu=4]
 * Chi Chromium. Moi run: reload co trace (tai) + trace mo (click) + dong (Esc). Request: dem theo host/initiator, chay them 1 lan chan cart-drawer.js (page.route abort).
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, runsArg = '5', cpu = '4'] = process.argv;
const P = '/?view=qa-cart-drawer';
(async () => {
  const { browser, context, page } = await openPreview({ path: P, viewport: { width: 1440, height: 900 } });
  const out = { cpu: +cpu, runs: [], net: {} };
  try {
    await seedCart(page, { lines: 2 });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    // (2) network with / without script
    const netRun = async (block) => {
      const reqs = [];
      const h = (e) => reqs.push({ url: e.request.url.split('?')[0].slice(0, 110), type: e.type, initType: e.initiator.type, initUrl: (e.initiator.url || (e.initiator.stack && e.initiator.stack.callFrames[0] && e.initiator.stack.callFrames[0].url) || '').split('?')[0].slice(-60) });
      cdp.on('Network.requestWillBeSent', h);
      if (block) await page.route('**/cart-drawer.js*', (r) => r.abort());
      await page.reload({ waitUntil: 'load' }); await sleep(3000);
      const pre = reqs.length;
      await page.click('[data-cart-drawer-trigger]'); await sleep(800); await page.keyboard.press('Escape'); await sleep(800);
      cdp.off('Network.requestWillBeSent', h);
      if (block) await page.unroute('**/cart-drawer.js*');
      return { total: reqs.length, afterLoad: reqs.length - pre, byInitiator: reqs.filter((r) => /cart-drawer\.js/.test(r.initUrl)).length, reqs };
    };
    for (const [k, b] of [['withScript', false], ['blocked', true], ['withScript2', false]]) { const n = await netRun(b); out.net[k] = { total: n.total, afterOpenClose: n.afterLoad, initiatedByCartDrawer: n.byInitiator, urls: n.reqs.map((r) => r.url.split('/').slice(-2).join('/') + ' <- ' + r.initType + ' ' + r.initUrl) }; }
    // (3) long task
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
    const trace = async (fn) => {
      const ev = []; const h = (d) => ev.push(...d.value);
      cdp.on('Tracing.dataCollected', h);
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' });
      await fn();
      const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
      await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', h); return ev;
    };
    const isCd = (e) => /cart-drawer\.js/.test(e.args?.data?.url || '');
    const an = (ev) => {
      const own = ev.filter((e) => isCd(e) && e.dur);
      const rt = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000);
      const tasks = rt.map((t) => { const inside = (e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur; return { ms: Math.round(t.dur / 1000), cartDrawer: own.some(inside) }; });
      const sum = own.filter((e) => ['FunctionCall', 'EvaluateScript', 'v8.compile'].includes(e.name)).reduce((a, e) => a + e.dur, 0);
      return { over50: tasks.length, over50CartDrawer: tasks.filter((t) => t.cartDrawer).length, over50Other: tasks.filter((t) => !t.cartDrawer).map((t) => t.ms), maxOwnEventMs: +(Math.max(0, ...own.map((e) => e.dur)) / 1000).toFixed(2), scriptTotalMs: +(sum / 1000).toFixed(2), ownEvents: own.length };
    };
    for (let r = 0; r < +runsArg; r++) {
      const load = an(await trace(async () => { await page.reload({ waitUntil: 'load' }); await sleep(2000); }));
      const open = an(await trace(async () => { await page.click('[data-cart-drawer-trigger]'); await sleep(800); }));
      const opened = await page.evaluate(() => document.querySelector('cart-drawer dialog').open);
      const close = an(await trace(async () => { await page.keyboard.press('Escape'); await sleep(800); }));
      out.runs.push({ run: r + 1, opened, load, open, close });
    }
    out.bytes = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /cart-drawer\.js/.test(e.name)).map((e) => ({ transfer: e.transferSize, decoded: e.decodedBodySize })));
  } finally { const s = JSON.stringify(out, null, 1); if (outFile) fs.writeFileSync(outFile, s); console.log(s); await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
