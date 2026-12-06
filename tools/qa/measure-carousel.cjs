// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/measure-carousel.cjs "/?view=qa-carousel" "<thư-mục-ảnh>" [defined=1|0] [chromium|firefox|webkit]
// Carousel Task.02: ở 1440/768/375 đo rect controls/prev/next/pause/dots/track + computed (overflow, scroll-snap-type, visibility, block-size) cho mọi #qa-car-*.
// defined=1: định nghĩa carousel-slider rỗng bằng page.evaluate (chưa có JS) để bật chế độ dọc; defined=0: giữ :not(:defined).
// Kèm: đổi data-paused trên carousel và đo display 2 icon pause; ảnh chụp từng carousel mỗi viewport.
const { openPreview } = require('./preview.cjs');
const path = require('path');
(async () => {
  const [, , p = '/', dir = '.', defined = '1', browserName = 'chromium'] = process.argv;
  const out = {};
  for (const w of [1440, 768, 375]) {
    const { browser, page } = await openPreview({ path: p, browserName, viewport: { width: w, height: 900 } });
    if (defined === '1') await page.evaluate(() => { if (!customElements.get('carousel-slider')) customElements.define('carousel-slider', class extends HTMLElement {}); });
    await page.waitForTimeout(300);
    const ids = await page.evaluate(() => [...document.querySelectorAll('carousel-slider')].map((e) => e.id));
    out[w] = {};
    for (const id of ids) {
      out[w][id] = await page.evaluate((id) => {
        const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); const o = document.getElementById(id).getBoundingClientRect(); return [Math.round(b.left - o.left), Math.round(b.top - o.top), Math.round(b.width), Math.round(b.height)]; };
        const root = document.getElementById(id); const q = (s) => root.querySelector(s);
        const t = q('.carousel__track'); const cs = getComputedStyle(t); const cc = q('.carousel__controls');
        const res = {
          root: r(root) && [r(root)[2], r(root)[3]], controls: r(cc), prev: r(q('.carousel__prev')), next: r(q('.carousel__next')), pause: r(q('.carousel__pause')),
          dots: r(q('.carousel__dots')), dot0: r(q('.carousel__dot')), track: r(t),
          overflow: cs.overflowX + '/' + cs.overflowY, snap: cs.scrollSnapType, trackH: cs.blockSize, dir: cs.flexDirection,
          vis: cc ? getComputedStyle(cc).visibility : null,
        };
        const ps = root.querySelector('.carousel__pause');
        if (ps) { const ic = ps.querySelectorAll('.icon'); res.pauseIcons = [...ic].map((i) => getComputedStyle(i).display); root.setAttribute('data-paused', ''); res.pausedIcons = [...ic].map((i) => getComputedStyle(i).display); root.removeAttribute('data-paused'); }
        return res;
      }, id);
      await page.locator('#' + id).scrollIntoViewIfNeeded();
      await page.locator('#' + id).screenshot({ path: path.join(dir, `${id}-${w}-d${defined}.png`) });
    }
    await browser.close();
  }
  if (process.env.OUT_FILE) require('fs').writeFileSync(process.env.OUT_FILE, JSON.stringify(out));
  else console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
