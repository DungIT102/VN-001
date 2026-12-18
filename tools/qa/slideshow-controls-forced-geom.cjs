// forced-geom.cjs: VW SECTION — kích thước ::before từng dot (forced-colors) sau pause + dot 1 hiện tại; reflow scrollWidth
const { openPreview, settle } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const VW = +process.env.VW, S = +process.env.SECTION;
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-slideshow-controls', viewport: { width: VW, height: 812 }, contextOptions: { deviceScaleFactor: 2, hasTouch: true, isMobile: true, forcedColors: 'active' }, noPopup: true });
  await page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const p = c.querySelector('.carousel__pause'); if (!c.hasAttribute('data-paused')) p.click(); c.querySelectorAll('.carousel__dot')[0].click(); }, S);
  await settle(page);
  const r = await page.evaluate((n) => {
    const c = document.querySelectorAll('carousel-slider.carousel--hero')[n];
    const dots = [...c.querySelectorAll('.carousel__dot')].map((d) => {
      const b = getComputedStyle(d, '::before'), a = getComputedStyle(d, '::after');
      return { cur: d.getAttribute('aria-current'), w: b.width, h: b.height, tf: b.transform, bg: b.backgroundColor, clip: b.clipPath, aOp: a.opacity, aBg: a.backgroundColor };
    });
    return { dots, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
  }, S);
  console.log(JSON.stringify(r)); await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(2); });
