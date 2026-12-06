/**
 * carousel-behavior.cjs — Carousel Task.03 sanity: prev/next/dots, loop, keys, vertical axis, resize, 2 instances, outerHTML swap.
 * Chay tu tools/:  STORE_PASSWORD=... node qa/carousel-behavior.cjs "/?view=qa-carousel" [chromium|firefox|webkit]
 * In JSON verdict moi buoc + loi console. Khong ghi mat khau vao file.
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [path = '/?view=qa-carousel', browserName = 'chromium'] = process.argv.slice(2);
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(800);

  const ids = await page.$$eval('carousel-slider', (els) => els.filter((e) => e.querySelector('.carousel__prev')).map((e) => e.id));
  const out = { browserName, ids, errors, results: {} };
  const state = (id) => page.evaluate((id) => {
    const el = document.getElementById(id), t = el.querySelector('.carousel__track');
    const dots = [...el.querySelectorAll('.carousel__dot')].map((d) => d.getAttribute('aria-current'));
    return { defined: !!customElements.get('carousel-slider'), n: el.querySelectorAll('.carousel__slide').length, left: Math.round(t.scrollLeft), top: Math.round(t.scrollTop), cur: dots.indexOf('true'), trues: dots.filter((d) => d === 'true').length, dots: dots.length, snap: getComputedStyle(t).scrollSnapType };
  }, id);
  const settle = () => page.waitForTimeout(900);

  for (const id of ids) {
    const r = (out.results[id] = {});
    r.init = await state(id);
    const sel = (c) => `#${id} ${c}`;
    const seq = [];
    for (let i = 0; i < r.init.n + 1; i++) { await page.click(sel('.carousel__next')); await settle(); const s = await state(id); seq.push([s.cur, s.trues, s.left, s.top]); }
    r.next = seq;
    await page.click(sel('.carousel__prev')); await settle();
    r.prevWrap = await state(id);
    if (r.init.dots > 1) { await page.click(`${sel('.carousel__dot')}:nth-of-type(${r.init.dots})`); await settle(); r.dotLast = await state(id); }
    // keys: focus the track
    await page.focus(sel('.carousel__track'));
    const before = await state(id);
    await page.keyboard.press('ArrowRight'); await settle(); const k1 = await state(id);
    await page.keyboard.press('ArrowDown'); await settle(); const k2 = await state(id);
    r.keys = { before: [before.cur, before.left, before.top], afterRight: [k1.cur, k1.left, k1.top], afterDown: [k2.cur, k2.left, k2.top] };
    await page.evaluate((id) => document.getElementById(id).dataset.t = '1', id);
  }

  // outside focus: key does nothing
  if (ids[0]) {
    const a = await state(ids[0]);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('ArrowRight'); await settle();
    const b = await state(ids[0]);
    out.outsideKeyMoved = a.cur !== b.cur;
  }

  // resize 1440 -> 375
  if (ids[0]) {
    await page.setViewportSize({ width: 375, height: 800 }); await page.waitForTimeout(400);
    const s0 = await state(ids[0]);
    await page.click(`#${ids[0]} .carousel__next`); await settle();
    const s1 = await state(ids[0]);
    out.resize375 = { snap: s0.snap, before: [s0.left, s0.top], after: [s1.left, s1.top] };
    await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(400);
  }

  // swap outerHTML x3 and count document/window listeners (Chromium only)
  if (ids[0]) {
    let cdp = null, base = null;
    if (browserName === 'chromium') {
      cdp = await page.context().newCDPSession(page);
      const count = async () => {
        const { result } = await cdp.send('Runtime.evaluate', { expression: 'document' });
        const d = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
        const w = await cdp.send('Runtime.evaluate', { expression: 'window' });
        const wl = await cdp.send('DOMDebugger.getEventListeners', { objectId: w.result.objectId });
        return d.listeners.length + wl.listeners.length;
      };
      base = await count();
      out.swapListeners = { base };
      for (let i = 0; i < 3; i++) {
        await page.evaluate((id) => { const s = document.getElementById(id).closest('.shopify-section'); s.outerHTML = s.outerHTML; }, ids[0]);
        await page.waitForTimeout(300);
      }
      out.swapListeners.after = await count();
    } else {
      for (let i = 0; i < 3; i++) {
        await page.evaluate((id) => { const s = document.getElementById(id).closest('.shopify-section'); s.outerHTML = s.outerHTML; }, ids[0]);
        await page.waitForTimeout(300);
      }
    }
    await page.click(`#${ids[0]} .carousel__next`); await settle();
    out.afterSwap = await state(ids[0]);
  }

  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
