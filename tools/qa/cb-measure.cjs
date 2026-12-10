// Run (from tools/): STORE_PASSWORD=… node qa/cb-measure.cjs "<path>" <width> [shotPath]
// collection-banner T02: rects of banner/content/h1/desc/nav + computed; header rect.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p, w = '1440', shot = 'cb.png'] = process.argv;
  const { browser, page } = await openPreview({ path: p, viewport: { width: +w, height: 900 } });
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const rc = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top + scrollY, b.width, b.height].map((n) => Math.round(n * 10) / 10); };
    const b = document.querySelector('.collection-banner'); const q = (s) => b.querySelector(s);
    const cs = getComputedStyle(b);
    const hd = document.querySelector('header, .site-header');
    const links = [...b.querySelectorAll('.collection-banner__link')].map((a) => rc(a).slice(2));
    const ov = q('.collection-banner__overlay');
    return { overlay: ov && [getComputedStyle(ov).backgroundColor, getComputedStyle(ov).opacity], maxH: cs.maxHeight, text: getComputedStyle(q('h1')).color, cls: b.className, banner: rc(b), pad: [cs.paddingTop, cs.paddingBottom], ar: cs.aspectRatio, content: rc(q('.collection-banner__content')), h1: rc(q('h1')), desc: rc(q('.collection-banner__description')), nav: rc(q('nav')), links: links, par: [b.parentElement.tagName + '.' + b.parentElement.className, rc(b.parentElement), getComputedStyle(b.parentElement).display, rc(b.parentElement.parentElement)], list: rc(q('ul')), lis: [...b.querySelectorAll('li')].map((l) => rc(l).join(',')), header: rc(hd), sh: getComputedStyle(document.documentElement).getPropertyValue('--stf-sh-height'), sw: [document.documentElement.scrollWidth, document.documentElement.clientWidth], img: rc(q('img')), wide: [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !b.contains(e)).slice(0, 6).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ':' + Math.round(e.getBoundingClientRect().right)) };
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: +w, height: 700 } });
  await browser.close();
})();
