// ctl-mobile.cjs <outDir> ; env VW SECTION ; đo tương phản dot nghỉ theo đúng trục + forced dot dài/nghỉ (ButtonText), autoplay đã dừng
const fs = require('fs');
const { openPreview, settle } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const OUT = process.argv[2], VW = +process.env.VW, S = +process.env.SECTION; fs.mkdirSync(OUT, { recursive: true });
const L = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const R = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
async function prep(page) {
  await page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const p = c.querySelector('.carousel__pause'); if (!c.hasAttribute('data-paused')) p.click(); c.querySelectorAll('.carousel__dot')[0].click(); c.querySelector('.carousel__dots').scrollIntoView({ block: 'center' }); }, S);
  await page.mouse.move(2, 2); await settle(page);
}
async function analyse(page, buf, axis, bgLum, mode) {
  return page.evaluate(async ({ b64, axis, bgLum, mode }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
    const W = c.width, H = c.height, len = axis === 'y' ? H : W, cross = axis === 'y' ? W : H;
    const lum = (x, y) => { const i = (y * W + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
    const at = (p, k) => axis === 'y' ? lum((cross >> 1) + k, p) : lum(p, (cross >> 1) + k);
    const runs = []; let s = -1, ext = null;
    for (let p = 0; p < len; p++) {
      let m = 0, e = mode === 'white' ? 255 : 0;
      for (let k = -2; k <= 2; k++) { const v = at(p, k); m = Math.max(m, Math.abs(v - bgLum)); e = mode === 'white' ? Math.min(e, v) : Math.max(e, v); }
      const hit = m > 40;
      if (hit) { if (s < 0) { s = p; ext = e; } else ext = mode === 'white' ? Math.min(ext, e) : Math.max(ext, e); }
      if ((!hit || p === len - 1) && s >= 0) { runs.push({ len: (p - s) / 2, ext }); s = -1; }
    }
    return runs;
  }, { b64: buf.toString('base64'), axis, bgLum, mode });
}
const dotsRect = (page) => page.evaluate((n) => { const e = document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; }, S);
(async () => {
  const o = {};
  const ctx = { deviceScaleFactor: 2, hasTouch: true, isMobile: true };
  const { browser, page } = await openPreview({ path: '/?view=qa-slideshow-controls', viewport: { width: VW, height: 812 }, contextOptions: ctx, noPopup: true });
  const axis = await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].classList.contains('carousel--controls-end') ? 'y' : 'x', S);
  for (const [mode, bg, bgL] of [['black', '#000', 0], ['white', '#fff', 255]]) {
    await page.addStyleTag({ content: '.slide__overlay{background:' + bg + '!important;opacity:1!important}.slide__content{display:none!important}.carousel__slide img,.carousel__slide video,.carousel__slide picture{visibility:hidden!important}.carousel__track,.carousel__slide{background:' + bg + '!important}' });
    await prep(page);
    const r = await dotsRect(page);
    const buf = await page.screenshot({ clip: { x: r.x - 8, y: r.y - 8, width: r.w + 16, height: r.h + 16 } });
    fs.writeFileSync(OUT + '/contrast-' + mode + '.png', buf);
    o[mode] = (await analyse(page, buf, axis, bgL, mode)).map((x) => ({ len: x.len, ratio: +R(x.ext, bgL).toFixed(2) }));
  }
  await browser.close();
  const f = await openPreview({ path: '/?view=qa-slideshow-controls', viewport: { width: VW, height: 812 }, contextOptions: { ...ctx, forcedColors: 'active' }, noPopup: true });
  await prep(f.page);
  const r = await dotsRect(f.page);
  const buf = await f.page.screenshot({ clip: { x: r.x - 8, y: r.y - 8, width: r.w + 16, height: r.h + 16 } });
  fs.writeFileSync(OUT + '/forced-dots.png', buf);
  const bgL = await f.page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const p = g.getImageData(1, 1, 1, 1).data; return (p[0] + p[1] + p[2]) / 3; }, buf.toString('base64'));
  o.forcedBgLum = bgL;
  o.forced = (await analyse(f.page, buf, axis, bgL, bgL > 128 ? 'white' : 'black')).map((x) => x.len);
  o.forcedBtn = await f.page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; return ['.carousel__prev', '.carousel__next', '.carousel__pause'].map((s) => { const e = c.querySelector(s), cs = getComputedStyle(e), r = e.getBoundingClientRect(); return [s, cs.borderTopWidth + ' ' + cs.borderTopStyle, Math.round(r.width) + 'x' + Math.round(r.height), cs.visibility]; }); }, S);
  await f.browser.close();
  o.axis = axis; console.log(JSON.stringify(o));
})().catch((e) => { console.error('ERR', e.stack); process.exit(2); });
