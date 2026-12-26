/* PRD-29 T03-04: is the first arrow key after opening a 3D model handled by the viewer? Real page.
   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node product-model-first-key.cjs <chromium|firefox|webkit> <width> <delays ms, comma> [path]
   Opens with Enter; one line per delay after data-state="open": which element had focus, when focus went inside the viewer, what the arrow did.
   delay "idle": no key, only the time at which focus reaches the inner control (up to 4 s). Exit 1 when a key changed slide or closed the model. */
const { openPreview } = require('./preview.cjs');
const [browserName = 'chromium', widthArg = '1440', list = 'idle,0,300,600,1000', path = '/products/qa-3d'] = process.argv.slice(2);
const width = Number(widthArg);
(async () => {
  let failed = 0;
  const { browser, page, status } = await openPreview({ path, browserName, viewport: { width, height: width < 768 ? 812 : 900 } });
  if (status !== 200) throw new Error('HTTP ' + status);
  await page.waitForFunction(() => document.querySelector('.product-media carousel-slider')?.go);
  for (const [run, delay] of list.split(',').entries()) {
    await page.evaluate(() => { const c = document.querySelector('.product-media carousel-slider'); const el = c.querySelector('product-model'); el.querySelector('[data-model-close]').click(); if (!c.isStatic) c.go(c.slides.findIndex((s) => s.contains(el)), 'instant'); });
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      const c = document.querySelector('.product-media carousel-slider'); const el = c.querySelector('product-model');
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const log = window.__log = { openAt: 0, innerAt: null };
      const watch = () => {
        const a = document.activeElement;
        if (!log.openAt && el.dataset.state === 'open') log.openAt = performance.now();
        if (log.openAt && log.innerAt === null && a.localName === 'model-viewer' && a.shadowRoot?.activeElement) log.innerAt = Math.round(performance.now() - log.openAt);
        if (window.__log === log) requestAnimationFrame(watch);
      };
      watch(); el.querySelector('[data-model-open]').focus();
    });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__log.openAt > 0, null, { timeout: 20000, polling: 'raf' });
    const look = () => page.evaluate(() => { const c = document.querySelector('.product-media carousel-slider'); const el = c.querySelector('product-model'); const a = document.activeElement; const o = el.querySelector('model-viewer')?.getCameraOrbit(); return { state: el.dataset.state ?? 'none', index: c.index, theta: o ? Number(o.theta.toFixed(2)) : null, active: a.localName + (a.shadowRoot?.activeElement ? '>>inner' : ''), innerAt: window.__log.innerAt, since: Math.round(performance.now() - window.__log.openAt) }; });
    if (delay === 'idle') { await page.waitForTimeout(4000); console.log('INFO', `[${browserName} ${width}] ${run ? 'warm' : 'cold'} idle`, JSON.stringify(await look())); continue; }
    await page.waitForTimeout(Number(delay)); const before = await look();
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1400); const after = await look();
    const ok = after.state === 'open' && after.index === before.index && after.theta !== before.theta;
    if (!ok) failed += 1;
    console.log(ok ? 'PASS' : 'FAIL', `[${browserName} ${width}] ${run ? 'warm' : 'cold'} ArrowRight ${delay} ms after open`, JSON.stringify({ before, after }));
  }
  await browser.close(); console.log(failed ? 'FAILED ' + failed : 'ALL PASS'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('ERR', e.message.slice(0, 400)); process.exit(1); });
