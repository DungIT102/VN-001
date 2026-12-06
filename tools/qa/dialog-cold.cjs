// dialog-cold.cjs — tách nguyên nhân long task ở lần mở LẠNH đầu tiên của dialog (biến thể CSS inject, không sửa theme).
// Chạy (từ tools/): STORE_PASSWORD=… node qa/dialog-cold.cjs "/?view=qa-overlay-dialog" <targetId> <warmId> <variant A|B|C|D|E> [runs=5] [cpu=4]
// Mỗi run: browser mới, trang mới, tall 3000px, CPU throttle, trace CDP quanh ĐÚNG lần click mở đầu tiên.
// Biến thể: A hiện trạng · B backdrop-filter none · C transition none · D B+C · E hiện trạng nhưng mở/đóng <warmId> trước.
// In JSON: mỗi run {longTasks, maxMs, breakdown của RunTask dài nhất (ms theo tên sự kiện), elementCount recalc}.
const { openPreview } = require('./preview.cjs');
const CSS = {
  A: '', E: '',
  B: '.overlay-dialog::backdrop{backdrop-filter:none !important}',
  C: '.overlay-dialog,.overlay-dialog::backdrop{transition:none !important}',
  D: '.overlay-dialog::backdrop{backdrop-filter:none !important}.overlay-dialog,.overlay-dialog::backdrop{transition:none !important}',
};
const NAMES = ['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'FunctionCall', 'EvaluateScript', 'HitTest', 'UpdateLayer', 'RunMicrotasks'];
(async () => {
  const [, , p, target, warm, variant, runsArg = '5', cpu = '4'] = process.argv;
  const res = [];
  for (let r = 0; r < +runsArg; r++) {
    const { browser, context, page } = await openPreview({ path: p, viewport: { width: 375, height: 812 } });
    await page.evaluate(() => { const s = document.createElement('div'); s.style.height = '3000px'; document.body.appendChild(s); window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask' }); });
    if (CSS[variant]) await page.addStyleTag({ content: CSS[variant] });
    await page.waitForTimeout(1500);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
    if (variant === 'E') {
      const w = page.locator(`[commandfor="${warm}"][command="show-modal"]`).first();
      await w.scrollIntoViewIfNeeded(); await w.click(); await page.waitForTimeout(800);
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
      await page.evaluate(() => { window.__lt.length = 0; });
    }
    const op = page.locator(`[commandfor="${target}"][command="show-modal"]`).first();
    await op.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    await page.evaluate(() => { window.__lt.length = 0; });
    const ev = []; cdp.on('Tracing.dataCollected', (d) => ev.push(...d.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
    await op.click(); await page.waitForTimeout(900);
    const done = new Promise((x) => cdp.once('Tracing.tracingComplete', x)); await cdp.send('Tracing.end'); await done;
    const lt = await page.evaluate(() => window.__lt.slice());
    // luồng main: tid có nhiều RunTask nhất
    const tasks = ev.filter((e) => e.name === 'RunTask' && e.ph === 'X');
    const cnt = {}; ev.filter((e) => e.name === 'UpdateLayoutTree' || e.name === 'Layout').forEach((t) => { const k = t.pid + ':' + t.tid; cnt[k] = (cnt[k] || 0) + 1; });
    const main = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0];
    const mt = tasks.filter((t) => t.pid + ':' + t.tid === main).sort((a, b) => b.dur - a.dur);
    const top = mt[0]; const bd = {}; let elems = 0;
    if (top) for (const e of ev) if (e.ph === 'X' && e.pid + ':' + e.tid === main && e.ts >= top.ts && e.ts + e.dur <= top.ts + top.dur && NAMES.includes(e.name)) {
      bd[e.name] = +(((bd[e.name] || 0) + e.dur / 1000)).toFixed(1);
      if (e.name === 'UpdateLayoutTree') elems += e.args?.elementCount || 0;
    }
    const over = mt.filter((t) => t.dur > 50000).map((t) => Math.round(t.dur / 1000));
    res.push({ run: r + 1, longTaskApi: lt, traceTasksOver50: over, topTaskMs: top ? Math.round(top.dur / 1000) : 0, topBreakdownMs: bd, recalcElements: elems });
    await browser.close();
  }
  const o = JSON.stringify({ variant, target, cpu: +cpu, res }); if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, o); else console.log(o);
})().catch((e) => { console.error(e); process.exit(1); });
