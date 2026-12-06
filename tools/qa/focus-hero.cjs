// Contrast of hero controls and the two-layer focus ring, measured on ADJACENT screenshot pixels.
// usage (from tools/): STORE_PASSWORD=.. node qa/focus-hero.cjs "/?view=qa-carousel" [browser]
// Prints per scheme|carousel|control: slide bg, control bg, glyph/dot, outline, halo and ratios. Defines a fake carousel-slider so :defined styles apply.
const { openPreview } = require('./preview.cjs');
const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
(async () => {
  const [, , p = '/', bn = 'chromium'] = process.argv;
  const { browser, page } = await openPreview({ path: p, browserName: bn, viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { if (!customElements.get('carousel-slider')) customElements.define('carousel-slider', class extends HTMLElement {}); });
  await page.waitForTimeout(300);
  const out = {};
  for (const scheme of ['color-scheme-1', 'color-scheme-2']) {
    await page.evaluate((s) => { document.querySelectorAll('.page-width[class*="color-scheme-"]').forEach((w) => { w.className = w.className.replace(/color-scheme-\d+/, s); }); }, scheme);
    for (const id of ['qa-car-hero-start', 'qa-car-hero-bottom', 'qa-car-hero-end']) {
      await page.locator('#' + id).scrollIntoViewIfNeeded();
      for (const [n, s] of [['prev', '.carousel__prev'], ['dotCur', '.carousel__dot[aria-current="true"]'], ['dot', '.carousel__dot:not([aria-current="true"])'], ['pause', '.carousel__pause'], ['next', '.carousel__next']]) {
        const el = page.locator('#' + id + ' ' + s).first();
        await page.keyboard.press('Tab');
        await el.focus();
        await page.waitForTimeout(100);
        const cs = await el.evaluate((e) => { const c = getComputedStyle(e); return { ow: parseFloat(c.outlineWidth), off: parseFloat(c.outlineOffset), oc: c.outlineColor, sh: c.boxShadow, fv: e.matches(':focus-visible') }; });
        const b = await el.boundingBox();
        const pad = 14;
        const clip = { x: Math.max(0, Math.round(b.x) - pad), y: Math.max(0, Math.round(b.y) - pad), width: Math.round(b.width) + 2 * pad, height: Math.round(b.height) + 2 * pad };
        const buf = await page.screenshot({ clip });
        const raw = await page.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: [...g.getImageData(0, 0, im.width, im.height).data] }; }, buf.toString('base64'));
        const px = (x, y) => { const i = (raw.w * Math.round(y) + Math.round(x)) * 4; return [raw.d[i], raw.d[i + 1], raw.d[i + 2]]; };
        const cx = pad + b.width / 2, top = pad; // top edge of border box, sample on vertical axis above center
        const inside = px(cx, top + 1); // control background right inside the edge
        const outline = px(cx, top - cs.off - cs.ow / 2);
        const halo = px(cx, top - cs.off - cs.ow - 1);
        const slide = px(cx, top - 13);
        out[scheme + '|' + id + '|' + n] = { fv: cs.fv, oc: cs.oc, sh: cs.sh, inside, outline, halo, slide, outlineVsInside: ratio(outline, inside), outlineVsHalo: ratio(outline, halo), haloVsSlide: ratio(halo, slide), outlineVsSlide: ratio(outline, slide) };
      }
    }
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
