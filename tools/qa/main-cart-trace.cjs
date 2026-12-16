/**
 * main-cart-trace.cjs — moc template M3: phan ra long task (> 50 ms) khi bam "+" dong 1 tren /cart (gio 2 dong), Chromium, CPU xN, kem Event Timing (INP) cua click.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-trace.cjs <out.json> [runs=10] [cpu=4] [width=1440]
 * Env BLOCK="chuoi1,chuoi2": chan request co URL chua chuoi (tach phan script Shopify).
 * self ms gom theo loai su kien + URL script. Thoat 0 chay du, 3 loi.
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, runsArg = '10', cpuArg = '4', widthArg = '1440'] = process.argv;
const BLOCK = (process.env.BLOCK || '').split(',').filter(Boolean);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };

function longTasks(buffer) {
  const events = JSON.parse(buffer.toString()).traceEvents;
  const marks = events.filter((e) => e.name === 'qa-click');
  const mark = marks[marks.length - 1];
  if (!mark) throw new Error('Khong thay moc qa-click trong trace');
  const main = events.filter((e) => e.pid === mark.pid && e.tid === mark.tid && e.ph === 'X' && e.ts >= mark.ts).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  return main.filter((e) => /RunTask$/.test(e.name) && e.dur > 50000).map((task) => {
    const inside = main.filter((e) => e !== task && e.ts >= task.ts && e.ts + e.dur <= task.ts + task.dur);
    const self = new Map();
    const stack = [];
    for (const e of inside) {
      while (stack.length && e.ts >= stack[stack.length - 1].ts + stack[stack.length - 1].dur) stack.pop();
      const url = e.args?.data?.url || e.args?.data?.scriptName || '';
      const owner = url || stack[stack.length - 1]?.owner || '';
      const node = { ts: e.ts, dur: e.dur, owner, key: `${e.name} ${owner.split('?')[0].split('/').slice(-2).join('/')}`.trim() };
      const parent = stack[stack.length - 1];
      if (parent) self.set(parent.key, (self.get(parent.key) || 0) - e.dur);
      self.set(node.key, (self.get(node.key) || 0) + e.dur);
      stack.push(node);
    }
    return { atMs: Math.round((task.ts - mark.ts) / 1000), ms: Math.round(task.dur / 1000), top: [...self].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${Math.round(v / 100) / 10} ${k}`) };
  });
}

(async () => {
  const width = +widthArg;
  const { browser, context, page } = await openPreview({ path: '/cart', viewport: { width, height: width < 500 ? 812 : 900 }, contextOptions: width < 500 ? { isMobile: true, hasTouch: true } : {}, noPopup: true });
  if (BLOCK.length) await context.route((u) => BLOCK.some((b) => u.href.includes(b)), (r) => r.abort());
  const origin = new URL(page.url()).origin;
  const cdp = await context.newCDPSession(page);
  const runs = [];
  for (let i = 0; i < +runsArg; i++) {
    await seedCart(page, { lines: 2, qty: 1 });
    await cdp.send('Network.clearBrowserCache');
    await page.goto(`${origin}/cart?pb=0`, { waitUntil: 'load' });
    await page.locator('.main-cart [data-key]').first().waitFor();
    await sleep(1500);
    await settle(page, 'body');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpuArg });
    await browser.startTracing(page, { categories: ['devtools.timeline', 'toplevel', 'blink.user_timing', 'v8.execute', 'disabled-by-default-devtools.timeline'] });
    await page.evaluate(() => {
      window.__ev = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.interactionId) window.__ev.push([e.name, Math.round(e.duration)]); })).observe({ type: 'event', durationThreshold: 16 });
      performance.mark('qa-click');
    });
    const button = page.locator('.main-cart [data-quantity-action="increase"]').first();
    const changed = page.waitForResponse((r) => /cart\/change/.test(r.url()), { timeout: 15000 });
    await button.click();
    const status = (await changed).status();
    // Khong goi page.evaluate/waitForFunction trong luc trace: Playwright tiem script rieng -> EvaluateScript khong URL 43-53 ms (CPU x4), long task GIA. POLL=1 de tai hien.
    if (process.env.POLL === '1') await page.waitForFunction(() => !document.querySelector('.main-cart [data-cart-content]').hasAttribute('aria-busy'), null, { timeout: 15000 });
    await sleep(2500);
    const trace = await browser.stopTracing();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const events = await page.evaluate(() => window.__ev);
    const row = { status, inp: Math.max(0, ...events.map((e) => e[1])), tasks: longTasks(trace) };
    runs.push(row);
    console.log(i + 1, status, 'INP', row.inp, JSON.stringify(row.tasks));
  }
  await browser.close();
  const out = { cpu: +cpuArg, width, block: BLOCK, inpMedian: median(runs.map((r) => r.inp)), inpMax: Math.max(...runs.map((r) => r.inp)), runsWithLongTask: runs.filter((r) => r.tasks.length).length, runs };
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log('INP median', out.inpMedian, 'max', out.inpMax, 'runs co long task', out.runsWithLongTask + '/' + runs.length);
})().catch((e) => { console.error(e.message); process.exit(3); });
