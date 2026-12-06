// menu-drawer-t03-p2-below.cjs — FIX-06 AC-T03-P2: (a) listener resize trên window do menu-drawer.js gắn sau mỗi lần đóng (10 chu kỳ, CDP DOMDebugger), (b) long task > 50 ms khi mở drawer Below (CPU x4) trước/sau fix.
// Chạy qua wrapper (đặt drawer_style=below): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-t03-p2-below.cjs
// Env BEFORE_JS=<file> = bản menu-drawer.js trước fix; RUNS (mặc định 5). Chỉ chạy khi tag=below (đối số 3).
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , outDir, tag] = process.argv;
  if (tag && tag !== 'below') return;
  const beforeJs = require('child_process').execFileSync('git',['-C',path.resolve(__dirname,'../..'),'show','HEAD:assets/menu-drawer.js'],{encoding:'utf8'});
  const RUNS = +(process.env.RUNS || 5);
  const { browser, context, page } = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: 1440, height: 900 } });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Debugger.enable');
  const scripts = {}; cdp.on('Debugger.scriptParsed', (s) => (scripts[s.scriptId] = s.url));
  await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch {} });
  const res = { style: null, cycles: [], longtask: { before: [], after: [] } };
  const prep = async () => {
    await page.evaluate(() => { document.querySelectorAll('newsletter-popup, #NewsletterPopup').forEach((e) => e.remove()); });
  };
  const resizeCount = async () => {
    const { result } = await cdp.send('Runtime.evaluate', { expression: 'window' });
    const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
    const rs = listeners.filter((l) => l.type === 'resize');
    const md = rs.filter((l) => /menu-drawer\.js/.test(scripts[l.scriptId] || ''));
    return { totalResize: rs.length, menuDrawer: md.length, urls: rs.map((l) => (scripts[l.scriptId] || '?').split('/').pop().split('?')[0]) };
  };
  const open = async () => { await page.click('[data-site-header-menu]'); await page.waitForSelector('menu-drawer', { state: 'visible' }); await page.waitForTimeout(500); };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog[open] menu-drawer') && ![...document.querySelectorAll('dialog')].some((d) => d.open && d.contains(document.querySelector('menu-drawer'))), null, { timeout: 5000 }); await page.waitForTimeout(400); };
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500); await prep();
  res.style = await page.evaluate(() => document.querySelector('menu-drawer')?.dataset.style);
  res.before0 = await resizeCount();
  for (let i = 1; i <= 10; i++) {
    await open(); const o = await resizeCount();
    const vars = await page.evaluate(() => { const d = document.querySelector('menu-drawer').closest('dialog'); return { top: d.style.getPropertyValue('--stf-md-top'), bottom: d.style.getPropertyValue('--stf-md-bottom') }; });
    await close(); const c = await resizeCount();
    res.cycles.push({ cycle: i, whileOpen: o.menuDrawer, afterClose: c.menuDrawer, totalResizeAfterClose: c.totalResize, vars });
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const measure = async () => {
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500); await prep();
    await page.evaluate(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask' }); });
    await open(); await close(); await open(); await close();
    return page.evaluate(() => window.__lt);
  };
  for (let r = 0; r < RUNS; r++) {
    for (const v of ['before', 'after']) {
      if (v === 'before') await context.route('**/menu-drawer.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: beforeJs }));
      else await context.unroute('**/menu-drawer.js*');
      const lt = await measure();
      const src = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /menu-drawer\.js/.test(e.name)).length);
      res.longtask[v].push({ run: r + 1, over50: lt.filter((d) => d > 50).length, durations: lt, scriptLoaded: src });
    }
  }
  res.longtaskSum = Object.fromEntries(['before', 'after'].map((v) => [v, res.longtask[v].map((x) => x.over50)]));
  fs.writeFileSync(path.join(outDir, 'p2-below.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ style: res.style, cycles: res.cycles.map((c) => [c.cycle, c.whileOpen, c.afterClose]), longtaskSum: res.longtaskSum }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
