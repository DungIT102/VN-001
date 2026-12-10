/**
 * mc-t02b-fidelity.cjs — PRD-16 main-collection T02b: cot (N1) + do toolbar/drawer (N2), chi doc, anh ra outDir.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-t02b-fidelity.cjs <outDir>
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs'), np = require('path');
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const res = {};
const cols = (page) => page.evaluate(() => {
  const g = document.querySelector('.main-collection__grid');
  const cs = getComputedStyle(g);
  return { cols: cs.gridTemplateColumns.split(' ').length, gap: cs.columnGap, w: g.getBoundingClientRect().width, tpl: cs.gridTemplateColumns };
});
const m = (page) => page.evaluate(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +(b.y + scrollY).toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  const c = (el, p) => { if (!el) return null; const s = getComputedStyle(el); return Object.fromEntries(p.map(k => [k, s[k]])); };
  const T = ['fontSize','lineHeight','fontWeight','letterSpacing','textTransform','color','backgroundColor','padding','gap','borderRadius','borderTopWidth','borderBottomWidth','borderColor','boxShadow','width','height'];
  const q = (s, root = document) => root.querySelector(s);
  const d = {};
  const tb = q('.main-collection__toolbar');
  d.toolbar = { r: r(tb), c: c(tb, ['padding','gap','justifyContent','alignItems','backgroundColor']) };
  d.count = { r: r(q('.main-collection__count')), c: c(q('.main-collection__count'), T) };
  d.btn = { r: r(q('.main-collection__filter-button')), c: c(q('.main-collection__filter-button'), T) };
  d.btnIcon = r(q('.main-collection__filter-icon'));
  d.size = { r: r(q('.main-collection__size')), opts: [...document.querySelectorAll('.main-collection__size-option')].map(r) };
  const g = q('.main-collection__grid');
  d.grid = { r: r(g), firstItem: r(q('.main-collection__item')), c: c(g, ['columnGap','rowGap','paddingLeft','paddingRight']) };
  d.layoutPad = getComputedStyle(document.documentElement).getPropertyValue('--stf-layout-padding');
  d.docW = document.documentElement.scrollWidth;
  const dl = q('dialog[open]');
  if (dl) {
    d.dialog = { r: r(dl), c: c(dl, ['backgroundColor','padding','boxShadow']) };
    const dh = [...dl.querySelectorAll('h2,h3,[class*="title"]')][0];
    d.title = { r: r(dh), c: c(dh, T), txt: dh && dh.textContent.trim() };
    d.close = [...dl.querySelectorAll('button')].slice(0, 2).map(b => ({ r: r(b), c: c(b, ['borderRadius','backgroundColor','width','height']), txt: b.textContent.trim() || b.getAttribute('aria-label') }));
    d.groups = [...dl.querySelectorAll('.facet-filters__group')].map(x => ({ name: x.dataset.filter, open: x.open, r: r(x), sum: r(x.querySelector('summary')), sumC: c(x.querySelector('summary'), ['fontSize','lineHeight','fontWeight','padding','borderBottomWidth','borderTopWidth','borderColor','color','textTransform']), gC: c(x, ['padding','borderBottomWidth','borderTopWidth','borderColor']) }));
    const sw = q('.facet-filters__input--switch', dl); d.switch = { r: r(sw), c: c(sw, ['width','height','borderRadius','backgroundColor','borderColor','borderTopWidth']) };
    const lb = q('.facet-filters__label', dl); d.label = { r: r(lb), c: c(lb, T) };
    d.price = [...dl.querySelectorAll('.facet-filters__price-input')].map(i => ({ r: r(i), c: c(i, ['fontSize','lineHeight','padding','borderTopWidth','borderColor','borderRadius','backgroundColor','color']) }));
    d.priceLbl = c(q('.facet-filters__price-label', dl), T);
    d.priceBox = r(q('.facet-filters__price', dl));
    d.sort = { r: r(q('.facet-filters__select', dl)), c: c(q('.facet-filters__select', dl), T) };
    d.apply = c(q('.main-collection__apply', dl), T); d.applyR = r(q('.main-collection__apply', dl));
    d.clear = r(q('.main-collection__clear', dl));
  }
  return d;
});
(async () => {
  for (const [name, P] of [['all', '/collections/all-dresses'], ['fix', '/collections/all-dresses?view=qa-main-collection']]) {
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      const { browser, page } = await openPreview({ path: P, viewport: { width: w, height: h } });
      const k = `${name}-${w}`;
      res[k] = { base: await cols(page) };
      // Small
      const small = page.locator('.main-collection__size-option', { hasText: /small/i }).first();
      if (await small.count() && await small.isVisible()) {
        await small.click(); await settle(page);
        res[k].small = await cols(page);
        res[k].sizeLabels = await page.locator('.main-collection__size-option').allTextContents();
      } else res[k].small = 'size selector hidden/absent';
      if (name === 'all') {
        await page.reload({ waitUntil: 'load' }); await settle(page);
        // reset size via first option? just reload may persist; measure fresh
        res[k].afterReload = await cols(page);
        res[k].m = await m(page);
        await page.screenshot({ path: np.join(out, `toolbar-${w}.png`), clip: { x: 0, y: 0, width: w, height: Math.min(h, 520) } });
        await page.locator('.main-collection__filter-button').first().click();
        await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
        for (const n of ['filter.v.availability', 'filter.v.price']) {
          const s = page.locator(`dialog[open] details[data-filter="${n}"]`);
          if (await s.count() && !(await s.evaluate(e => e.open))) await s.locator('summary').click();
        }
        await settle(page, 'dialog[open]');
        res[k].drawer = await m(page);
        await page.screenshot({ path: np.join(out, `drawer-${w}.png`) });
      }
      await browser.close();
    }
  }
  fs.writeFileSync(np.join(out, 'result.json'), JSON.stringify(res, null, 1));
  console.log('done');
})().catch(e => { console.error(e.message); fs.writeFileSync(np.join(out, 'partial.json'), JSON.stringify(res, null, 1)); process.exit(1); });
