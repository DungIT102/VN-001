/**
 * list-collections-fidelity.cjs — PRD-13 T02 AC-N1: rect/computed lưới collection, phân trang, tên thẻ,
 * 1440/375/320 x outside/inside/dense. Ảnh top/bottom + result-n1.json.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/list-collections-fidelity.cjs <outDir>
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs'); const path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const R = {};
const cases = [
  ['outside', '/collections', 1440, 900], ['inside', '/collections?view=qa', 1440, 900],
  ['dense', '/collections?view=qa-dense', 1440, 900],
  ['outside', '/collections', 375, 812], ['inside', '/collections?view=qa', 375, 812], ['dense', '/collections?view=qa-dense', 375, 812],
  ['outside', '/collections', 320, 700],
];
const measure = () => {
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: +b.x.toFixed(2), y: +(b.y + scrollY).toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) }; };
  const cs = (e, props) => { if (!e) return null; const c = getComputedStyle(e); const o = {}; props.forEach((p) => o[p] = c[p]); return o; };
  const grid = document.querySelector('.list-collections__grid');
  const cards = [...document.querySelectorAll('.collection-card')];
  const g = grid && getComputedStyle(grid);
  const tp = ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform', 'color', 'textAlign', 'fontFamily'];
  const links = [...document.querySelectorAll('.pagination__link')];
  const rt = document.documentElement;
  const rootV = (n) => getComputedStyle(rt).getPropertyValue(n).trim();
  const c0 = cards[0];
  return {
    docScrollW: rt.scrollWidth, innerW: innerWidth, rootFs: getComputedStyle(rt).fontSize,
    cardCount: cards.length,
    h1: { rect: r(document.querySelector('h1')), cs: cs(document.querySelector('h1'), tp) },
    grid: grid && { rect: r(grid), cols: g.gridTemplateColumns, colGap: g.columnGap, rowGap: g.rowGap, padding: cs(document.querySelector('.list-collections'), ['paddingLeft', 'paddingRight', 'paddingTop']) },
    vars: { gridGap: rootV('--stf-product-grid-gap'), dur: rootV('--stf-duration-base'), ease: rootV('--stf-ease-out'), onMedia: rootV('--stf-color-on-media') },
    cards: cards.slice(0, 6).map((c) => ({ rect: r(c), media: r(c.querySelector('.collection-card__media')), img: r(c.querySelector('img')), title: r(c.querySelector('.collection-card__title')) })),
    card0: c0 && {
      titleCs: cs(c0.querySelector('.collection-card__title'), tp.concat(['marginTop', 'paddingLeft'])),
      imgCs: cs(c0.querySelector('img'), ['transform', 'transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'objectFit', 'borderRadius', 'boxShadow']),
      cardCs: cs(c0, ['borderRadius', 'boxShadow', 'borderTopWidth', 'textDecorationLine']),
    },
    pagination: { nav: r(document.querySelector('.pagination')), items: links.map((l) => ({ t: l.textContent.trim(), rect: r(l), cs: cs(l, ['fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'borderRadius']) })), list: cs(document.querySelector('.pagination__list'), ['gap', 'columnGap', 'justifyContent']) },
  };
};
(async () => {
  for (const [tag, p, w, h] of cases) {
    const { browser, page } = await openPreview({ path: p, browserName: 'chromium', viewport: { width: w, height: h } });
    await page.evaluate(() => { document.querySelector('newsletter-popup')?.remove(); });
    await page.waitForTimeout(800);
    const key = tag + '@' + w;
    R[key] = await page.evaluate(measure);
    await page.screenshot({ path: path.join(out, key + '-top.png') });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, key + '-bottom.png') });
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'result-n1.json'), JSON.stringify(R, null, 1));
  console.log('done', Object.keys(R).join(','));
})().catch((e) => { console.error('ERR', e.message); fs.writeFileSync(path.join(out, 'result-n1.json'), JSON.stringify(R, null, 1)); process.exit(1); });
