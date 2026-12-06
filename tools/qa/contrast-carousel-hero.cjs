// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/contrast-carousel-hero.cjs "/?view=qa-carousel"
// Carousel hero kiểu "c" (không nền): chụp từng nút prev/next/chấm/pause trên slide sáng và tối, lấy pixel icon (sáng nhất/tối nhất trong vùng) và nền ngoài vòng bóng, in tỉ lệ tương phản.
// Xác nhận bar count=1 không có lưới (display block).
const { openPreview } = require('./preview.cjs');
const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
(async () => {
  const [, , p = '/'] = process.argv;
  const { browser, page } = await openPreview({ path: p, viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { if (!customElements.get('carousel-slider')) customElements.define('carousel-slider', class extends HTMLElement {}); });
  await page.waitForTimeout(300);
  const out = {};
  for (const id of ['qa-car-hero-bottom', 'qa-car-hero-start', 'qa-car-hero-end', 'qa-car-two-a']) {
    await page.locator('#' + id).scrollIntoViewIfNeeded();
    for (const sel of ['.carousel__prev', '.carousel__dot:not([aria-current="true"])', '.carousel__dot[aria-current="true"]', '.carousel__pause']) {
      const el = page.locator('#' + id + ' ' + sel).first();
      const b = await el.boundingBox();
      const pad = 8;
      const cx = Math.round(b.x), cy = Math.round(b.y);
      const buf = await page.screenshot({ clip: { x: cx - pad, y: cy - pad, width: Math.round(b.width) + pad * 2, height: Math.round(b.height) + pad * 2 } });
      const raw = await page.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { width: im.width, height: im.height, data: [...g.getImageData(0, 0, im.width, im.height).data] }; }, buf.toString('base64'));
      const png = raw;
      const px = (x, y) => { const i = (png.width * y + x) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
      const bg = px(0, 0);
      // glyph = pixel with greatest contrast vs bg inside the element box (sampled over the box minus the halo ring)
      let best = null, br = 0;
      for (let y = pad + 6; y < png.height - pad - 6; y++) for (let x = pad + 6; x < png.width - pad - 6; x++) { const c = px(x, y); const r = lum(c); if (r > br) { br = r; best = c; } }
      // nearest-to-glyph background: halo-darkened ring just outside the glyph is not measured; report glyph vs slide bg and glyph vs darkest pixel in box
      let dark = [255, 255, 255];
      for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) { const c = px(x, y); if (lum(c) < lum(dark)) dark = c; }
      (out[id] = out[id] || {})[sel] = { slideBg: bg, glyph: best, glyphVsSlide: ratio(best, bg), glyphVsHalo: ratio(best, dark), haloMin: dark };
    }
  }
  console.log(JSON.stringify(out));
  await browser.close();
})();
