// dialog-longtask.cjs — long task + CLS khi mở/đóng dialog dưới CPU throttle (Chromium CDP).
// Chạy (từ tools/): STORE_PASSWORD=… node qa/dialog-longtask.cjs "/?view=qa-<id>" "id1,id2" [cpu=4] [runs=3] [tall=1] [outTrace.json]
// Viewport 375x812. Mỗi dialog x runs lần: mở (click thật) -> đóng bằng nút close -> mở -> đóng Esc.
// Đo: PerformanceObserver longtask (+ buffered trong trang), layout-shift (tổng và không-input), computed backdrop-filter khi mở;
// tùy chọn ghi trace CDP Tracing (devtools.timeline) ra file. In JSON tóm tắt.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/', ids = '', cpu = '4', runsArg = '3', tall = '1', traceFile = ''] = process.argv;
  const list = ids.split(',').filter(Boolean), runs = +runsArg;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
  if (tall === '1') await page.evaluate(() => { const s = document.createElement('div'); s.style.height = '3000px'; document.body.appendChild(s); });
  await page.evaluate(() => {
    window.__m = { lt: [], ls: [], marks: [] };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lt.push({ t: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: false });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput }); }).observe({ type: 'layout-shift', buffered: false });
  });
  await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
  const events = [];
  if (traceFile) { cdp.on('Tracing.dataCollected', (d) => events.push(...d.value)); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' }); }
  const mark = (l) => page.evaluate((x) => window.__m.marks.push({ l: x, t: performance.now() }), l);
  const out = { cpu: +cpu, per: [], blur: null };
  for (const id of list) {
    for (let i = 0; i < runs; i++) {
      const before = await page.evaluate(() => ({ lt: window.__m.lt.length, ls: window.__m.ls.length }));
      const opener = page.locator(`[commandfor="${id}"][command="show-modal"]`).first();
      await opener.scrollIntoViewIfNeeded();
      await mark('open1'); await opener.click(); await page.waitForTimeout(800);
      if (!out.blur) out.blur = await page.evaluate((x) => { const d = document.getElementById(x); const b = getComputedStyle(d, '::backdrop'); const dd = getComputedStyle(d); return { dialogOpen: d.open, backdropFilter: b.backdropFilter || b.webkitBackdropFilter, dialogBackdropFilter: dd.backdropFilter }; }, id);
      await mark('close1'); await page.locator(`#${id} [command="close"]`).first().click(); await page.waitForTimeout(800);
      await mark('open2'); await opener.click(); await page.waitForTimeout(800);
      await mark('close2'); await page.keyboard.press('Escape'); await page.waitForTimeout(800);
      const r = await page.evaluate((b) => ({ lt: window.__m.lt.slice(b.lt), ls: window.__m.ls.slice(b.ls) }), before);
      out.marks = out.marks || []; out.marks.push(await page.evaluate(() => window.__m.marks.map((m) => [m.l, Math.round(m.t)]))); out.per.push({ id, run: i + 1, longTasks: r.lt.map((x) => Math.round(x.d)), ltAt: r.lt.map((x) => Math.round(x.t)), maxLongTask: Math.max(0, ...r.lt.map((x) => x.d)), lsDetail: r.ls.map((x) => [Math.round(x.t), +x.v.toFixed(4), x.input]), cls: +r.ls.reduce((a, x) => a + x.v, 0).toFixed(5), clsNoInput: +r.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0).toFixed(5) });
    }
  }
  if (traceFile) { const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done; fs.writeFileSync(traceFile, JSON.stringify({ traceEvents: events })); out.traceEvents = events.length; }
  // task dài nhất từ trace (RunTask > 50ms trong main thread renderer) để đối chiếu longtask API
  if (events.length) { const t = events.filter((e) => e.name === 'RunTask' && e.dur > 50000).map((e) => Math.round(e.dur / 1000)); out.traceRunTasksOver50ms = t; }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
