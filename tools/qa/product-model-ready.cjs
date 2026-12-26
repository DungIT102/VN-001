/* PRD-29: how long after "open" the 3D viewer really answers (real page).
   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node product-model-ready.cjs [chromium|firefox] [width] [path]
   Every 250 ms for WATCH ms (12000) after data-state="open": where the focus is, whether the viewer still shows its poster, camera orbit.
   One ArrowRight each second. Prints only the changes. NOKEYS=1 presses nothing; CLICK=1 clicks zoom in at 1 s. */
const { openPreview } = require('./preview.cjs');
const [browserName = 'chromium', width = '1440', path = '/products/qa-3d'] = process.argv.slice(2);
const WATCH = Number(process.env.WATCH || 12000);

(async () => {
  const { browser, page, status } = await openPreview({ path, browserName, viewport: { width: Number(width), height: 900 } });
  if (status !== 200) throw new Error('HTTP ' + status);
  await page.evaluate(() => {
    const model = document.querySelector('.product-media product-model');
    const slider = document.querySelector('.product-media carousel-slider');
    slider?.go?.(slider.slides.findIndex((slide) => slide.contains(model)), 'instant');
    model.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  await page.waitForTimeout(1000);
  await page.locator('.product-media product-model [data-model-open]').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.product-media product-model').dataset.state === 'open', null, { timeout: 30000, polling: 30 });
  const read = () => page.evaluate(() => {
    const viewer = document.querySelector('.product-media model-viewer');
    if (!viewer) return { viewer: 'gone', active: document.activeElement.localName };
    const poster = viewer.shadowRoot.querySelector('.slot.poster');
    const inner = viewer.shadowRoot.activeElement;
    const orbit = viewer.getCameraOrbit();
    const active = document.activeElement;
    return {
      active: active.localName + '.' + String(active.className).slice(0, 40) + (inner ? ' >> ' + inner.localName + '.' + inner.className : ''),
      posterShown: poster?.classList.contains('show') ?? null,
      posterOpacity: poster ? Number(getComputedStyle(poster).opacity).toFixed(1) : null,
      loaded: viewer.loaded, visible: viewer.modelIsVisible,
      theta: orbit.theta.toFixed(2), radius: orbit.radius.toFixed(3), fov: viewer.getFieldOfView().toFixed(1),
      size: viewer.clientWidth + 'x' + viewer.clientHeight,
    };
  });
  const started = Date.now(); let last = ''; let step = 0;
  while (Date.now() - started < WATCH) {
    const now = await read(); const text = JSON.stringify(now);
    if (text !== last) console.log(String(Date.now() - started).padStart(6), 'ms', text);
    last = text; step += 1;
    if (step % 4 === 0 && !process.env.NOKEYS) await page.keyboard.press('ArrowRight');
    if (step === 4 && process.env.CLICK) await page.locator('.product-media [class*="zoom-in"]').first().click({ timeout: 3000 }).then(() => console.log('zoom in clicked'), (e) => console.log('zoom in:', e.message.slice(0, 300)));
    await page.waitForTimeout(250);
  }
  await browser.close();
})().catch((error) => { console.error('ERROR', error.message); process.exit(1); });
