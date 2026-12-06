// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/contrast-carousel-dots-c1.cjs "/?view=qa-carousel"
// Carousel hero kiểu "c1" (pill tối scrim): đo PIXEL chấm thường (idle) và chấm hiện tại so với pill kề bên, và pill so slide, ở 1440 và 375.
// Chấm = tâm ::before trong ô 24px; pill = pixel cùng cột, cách tâm 8px (trong ô, ngoài chấm). In JSON + lưu ảnh vào thư mục tham số 2 (mặc định cwd).
const { openPreview } = require('./preview.cjs');
const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
(async () => {
  const [, , p = '/', dir = '.'] = process.argv;
  const out = [];
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 800 }]) {
    const { browser, page } = await openPreview({ path: p, viewport: vp });
    await page.evaluate(() => { if (!customElements.get('carousel-slider')) customElements.define('carousel-slider', class extends HTMLElement {}); });
    await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    const ids = await page.evaluate(() => [...document.querySelectorAll('.carousel--hero')].filter((e) => e.querySelector('.carousel__dot')).map((e) => e.id || (e.closest('[id]') || {}).id));
    for (const id of ids) {
      const root = page.locator('#' + id);
      await page.evaluate(() => document.querySelectorAll('*').forEach((e) => { if (getComputedStyle(e).position === 'fixed' && !e.querySelector('.carousel')) e.style.visibility = 'hidden'; }));
      await root.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      const dots = root.locator('.carousel__dot');
      const n = await dots.count();
      const cur = await root.locator('.carousel__dot[aria-current="true"]').first().boundingBox();
      const idle = await root.locator('.carousel__dot:not([aria-current="true"])').first().boundingBox();
      const pillB = await root.locator('.carousel__dots').first().boundingBox();
      if (!cur || !idle || !pillB) continue;
      const clip = { x: Math.floor(pillB.x) - 12, y: Math.floor(pillB.y) - 12, width: Math.ceil(pillB.width) + 24, height: Math.ceil(pillB.height) + 24 };
      const buf = await page.screenshot({ clip });
      require('fs').writeFileSync(require('path').join(dir, `dots-${vp.width}-${id}.png`), buf);
      const raw = await page.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: im.width, data: [...g.getImageData(0, 0, im.width, im.height).data] }; }, buf.toString('base64'));
      const px = (x, y) => { const i = (raw.w * Math.round(y - clip.y) + Math.round(x - clip.x)) * 4; return [raw.data[i], raw.data[i + 1], raw.data[i + 2]]; };
      const ctr = (b) => [b.x + b.width / 2, b.y + b.height / 2];
      const horiz = pillB.width >= pillB.height;
      const off = (c) => (horiz ? [c[0], c[1] - 8] : [c[0] - 8, c[1]]);
      const [ix, iy] = ctr(idle), [cx, cy] = ctr(cur);
      const idlePx = px(ix, iy), idlePill = px(...off([ix, iy]));
      const curPx = px(cx, cy), curPill = px(...off([cx, cy]));
      const slide = px(pillB.x - 6, pillB.y + pillB.height / 2);
      out.push({ vp: vp.width, id, n, slide, pill: idlePill, idleDot: idlePx, idleVsPill: ratio(idlePx, idlePill), curDot: curPx, curVsPill: ratio(curPx, curPill), pillVsSlide: ratio(idlePill, slide) });
    }
    await browser.close();
  }
  console.log(JSON.stringify(out, null, 0));
})();
