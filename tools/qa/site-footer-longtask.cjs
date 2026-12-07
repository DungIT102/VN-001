// site-footer-longtask.cjs — PRD-12b AC-T06-P1: request footer-accordion.js + long task do assets/footer-accordion.js (CDP CPU throttle).
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-longtask.cjs "/" [cpu=4] [runs=3] [outFile]
// Mỗi run, 375x812: reload có trace (connectedCallback lúc tải), rồi trace đồng bộ resize 1440 -> 375.
// In: số request footer-accordion.js (+ transfer/decoded), số <details> collapse, connectedCallback ms,
// RunTask > 50 ms tách theo nguồn (footer-accordion.js có nằm trong task hay không). Truyền path khác (/cart, /?view=qa-site-footer) để so.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/', cpu = '4', runsArg = '3', outFile] = process.argv;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
  await context.addInitScript(() => {
    try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {}
    window.__c = [];
    const orig = customElements.define.bind(customElements);
    customElements.define = function (n, c, o) {
      if (n === 'footer-accordion') { const cb = c.prototype.connectedCallback; c.prototype.connectedCallback = function () { const t0 = performance.now(); const x = cb && cb.apply(this, arguments); window.__c.push(+(performance.now() - t0).toFixed(2)); return x; }; }
      return orig(n, c, o);
    };
  });
  const reqs = [];
  page.on('request', (r) => { if (/footer-accordion\.js/.test(r.url())) reqs.push(r.url().split('?')[0]); });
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
  const isFa = (e) => /footer-accordion\.js/.test(e.args?.data?.url || '');
  const analyze = (ev) => {
    const own = ev.filter((e) => isFa(e) && e.dur);
    const rt = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000);
    const tasks = rt.map((t) => {
      const inside = (e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur;
      const kids = {};
      for (const k of ev.filter((e) => inside(e) && e.dur > 5000 && e.name !== 'RunTask')) { const key = k.name + (k.args?.data?.url ? ' ' + k.args.data.url.split('?')[0].split('/').pop() : ''); kids[key] = Math.max(kids[key] || 0, Math.round(k.dur / 1000)); }
      return { ms: Math.round(t.dur / 1000), footerAccordion: own.some(inside), kids };
    });
    const sum = own.filter((e) => ['FunctionCall', 'EvaluateScript', 'v8.compile'].includes(e.name)).reduce((a, e) => a + e.dur, 0);
    return { over50: tasks.length, over50FooterAccordion: tasks.filter((t) => t.footerAccordion).length, over50Other: tasks.filter((t) => !t.footerAccordion).length, maxFaEventMs: +(Math.max(0, ...own.map((e) => e.dur)) / 1000).toFixed(2), scriptTotalMs: +(sum / 1000).toFixed(2), faEvents: own.length, tasks };
  };
  const out = [];
  for (let r = 0; r < +runsArg; r++) {
    reqs.length = 0;
    const loadEv = await trace(async () => { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000); });
    const connect = await page.evaluate(() => window.__c);
    const info = await page.evaluate(() => ({ footerAccordion: document.querySelectorAll('footer-accordion').length, details: document.querySelectorAll('footer-accordion details').length, jsReqInDom: document.querySelectorAll('script[src*="footer-accordion.js"]').length }));
    const res = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /footer-accordion\.js/.test(e.name)).map((e) => ({ transfer: e.transferSize, decoded: e.decodedBodySize })));
    const loadReqs = reqs.length;
    const rsEv = await trace(async () => {
      for (let i = 0; i < 3; i++) {
        await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(400);
        await page.setViewportSize({ width: 375, height: 812 }); await page.waitForTimeout(400);
      }
    });
    out.push({ run: r + 1, path: p, requestsFooterAccordionJs: loadReqs, info, res, connectMs: connect, load: analyze(loadEv), resize: analyze(rsEv) });
  }
  const s = JSON.stringify({ cpu: +cpu, runs: out }, null, 1);
  if (outFile) require('fs').writeFileSync(outFile, s); else console.log(s);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
