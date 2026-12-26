/* PRD-29 J1-J4 on the static page of product-model-static.cjs (its helpers are reused). JS_DIR=<dir> serves the scripts of that directory.
   node product-model-ready-static.cjs <chromium|firefox|webkit> [key,leave,noposter,away]   WHEN="at load,poster" limits leave */
const fs = require('fs');
const Module = require('module');
const FILE = 'C:/Users/Le Dung/Desktop/VN-003/tools/qa/product-model-static.cjs';
const body = `
const rec = (page) => page.evaluate((s) => {
  const el = document.querySelector(s); window.T = {};
  const mark = (k) => { window.T[k] ??= Math.round(performance.now()); };
  for (const n of ['load', 'poster-dismissed']) el.addEventListener(n, (e) => { if (e.target.localName === 'model-viewer') mark(n); }, true);
  new MutationObserver(() => { if (el.dataset.state === 'open') { mark('open'); window.T.inner = !!document.activeElement.shadowRoot?.activeElement; } }).observe(el, { attributes: true, attributeFilter: ['data-state'] });
}, M(101));
const theta = (page) => page.evaluate((s) => document.querySelector(s + ' model-viewer')?.getCameraOrbit().theta, M(101));
Object.assign(tests, {
  async key() {
    for (let i = 0; i < 4; i += 1) {
      const { page, context, errors } = await setup(); await show(page, 1); await rec(page);
      await page.evaluate((s) => document.querySelector(s + ' [data-model-open]').focus(), M(101)); await page.keyboard.press('Enter');
      await page.waitForFunction((s) => document.querySelector(s).dataset.state === 'open', M(101), { polling: 'raf', timeout: 30000 });
      const from = await theta(page); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(900); const to = await theta(page);
      const T = await page.evaluate(() => window.T);
      check('J1 first ArrowRight at once, run ' + (i + 1), T.inner && from !== to && await index(page) === 1 && await state(page) === 'open' && !errors.length, { T, from, to, errors });
      await context.close();
    }
  },
  // The slide change starts around "load", when the viewer moves the focus
  async leave() {
    for (const when of (process.env.WHEN || 'before load,at load,poster,at open').split(',')) for (let i = 0; i < 6; i += 1) {
      const { page, context, errors } = await setup(); await show(page, 1);
      await page.evaluate(([s, when]) => {
        const el = document.querySelector(s); const go = () => document.querySelector('.carousel__next').click(); const o = { capture: true, once: true };
        if (when === 'before load') el.addEventListener('progress', function p(e) { if (e.target.localName === 'model-viewer' && e.detail.totalProgress > 0.5) { el.removeEventListener('progress', p, true); go(); } }, true);
        if (when === 'at load') el.addEventListener('load', go, o);
        if (when === 'poster') el.addEventListener('load', () => setTimeout(go, 0), o);
        if (when === 'at open') new MutationObserver((l, m) => { if (el.dataset.state === 'open') { m.disconnect(); go(); } }).observe(el, { attributes: true });
      }, [M(101), when]);
      await press(page);
      await page.waitForFunction(() => document.querySelector('carousel-slider').index === 2, null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(2500);
      const got = await page.evaluate(() => { const c = document.querySelector('carousel-slider'); return [c.index, +(c.track.scrollLeft / c.track.clientWidth).toFixed(2)]; });
      const active = await who(page);
      check('J2 change ' + when + ' ' + (i + 1), got[0] === 2 && got[1] === 2 && await state(page) === 'none' && await viewers(page) === 0 && !errors.length, [got, await state(page), active, errors]);
      await context.close();
    }
  },
  async noposter() {
    const init = () => { const add = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function a(t, ...r) { return t === 'poster-dismissed' ? undefined : add.call(this, t, ...r); }; };
    const { page, context, errors } = await setup({ init }); await show(page, 1); await rec(page);
    const from = Date.now(); const ok = await openModel(page); const T = await page.evaluate(() => window.T);
    check('J4 no poster-dismissed: open after the grace', ok && T.open - T.load >= 950 && T.open - T.load < 1700 && !errors.length, [T, Date.now() - from, errors]);
    await page.keyboard.press('Escape'); const back = await who(page);
    check('J4 Escape', await state(page) === 'none' && back.includes('View in 3D'), back);
    await press(page); await page.waitForFunction((s) => document.querySelector(s + ' model-viewer')?.loaded, M(101)); await page.waitForTimeout(150); const at = await state(page);
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    check('J4 Escape inside the grace: stays closed', at === 'loading' && await state(page) === 'none' && await viewers(page) === 0 && !errors.length, [at, errors]);
    await context.close();
  },
  async away() {
    const { page, context, errors } = await setup(); await show(page, 1); await press(page); await page.locator('#after').focus();
    await waitState(page, 'open'); await page.waitForTimeout(1000);
    check('J3 focus elsewhere kept', await who(page) === 'button#after' && !errors.length, await who(page)); await context.close();
  }
});
`;
const text = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const marker = 'let browser;\n';
if (!text.includes(marker)) throw new Error('marker not found');
process.argv[3] ||= 'key,leave,noposter,away';
const mod = new Module(FILE, module);
mod.filename = FILE;
mod.paths = Module._nodeModulePaths(FILE);
mod._compile(text.replace(marker, () => body + marker), FILE);
