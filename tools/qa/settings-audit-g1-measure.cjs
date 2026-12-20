/**
 * settings-audit-g1-measure.cjs — FIX-32 nhóm G1: đo tác dụng icon_thickness, icon_sharpness, radius_buttons, page_width,
 * button_input_height, listing_column_gap, theme_style, overlay_backdrop_blur/opacity trên theme preview.
 * Chạy từ tools/:
 *   PREVIEW_THEME_ID=193039761704 STORE_PASSWORD=<env> CART_VARIANT_IDS=68791036903720 MSYS_NO_PATHCONV=1 node qa/settings-audit-g1-measure.cjs <outDir> <tag> [widths=375,1440] [axe=0|1]
 * Ghi <outDir>/<tag>.json. Đo: biến :root, stroke-width/linejoin/linecap của icon header, .button (cao/bo góc), .main-product (rộng),
 * .main-collection__grid (gap), h1/h2/body (font-weight, letter-spacing), ::backdrop của menu drawer (màu, backdrop-filter).
 * axe=1: axe (wcag2a/aa/21aa/22aa/best-practice) trên "/" và "/collections/all" ở 1440, ghi số vi phạm + id/target.
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0';
const widths = (process.argv[4] || '375,1440').split(',').map(Number);
const doAxe = process.argv[5] === '1';
fs.mkdirSync(outDir, { recursive: true });

const VARS = ['--stf-icon-stroke-width', '--stf-icon-stroke-linejoin', '--stf-icon-stroke-linecap', '--stf-button-radius-factor', '--stf-button-r', '--stf-bh',
  '--stf-page-width', '--stf-product-grid-gap', '--stf-product-grid-border-width', '--stf-overlay-backdrop-blur', '--stf-overlay-backdrop-opacity', '--stf-overlay-backdrop-filter'];

const MEASURE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const first = (sel) => [...document.querySelectorAll(sel)].find(vis);
  const root = getComputedStyle(document.documentElement);
  const o = { vars: {} };
  for (const n of ['--stf-icon-stroke-width', '--stf-icon-stroke-linejoin', '--stf-icon-stroke-linecap', '--stf-button-radius-factor', '--stf-button-r', '--stf-bh', '--stf-page-width', '--stf-product-grid-gap', '--stf-product-grid-border-width', '--stf-overlay-backdrop-blur', '--stf-overlay-backdrop-opacity', '--stf-overlay-backdrop-filter']) o.vars[n] = root.getPropertyValue(n).trim();
  const ic = first('.icon svg path, .icon svg line, .icon svg circle, .icon svg polyline');
  if (ic) { const c = getComputedStyle(ic); o.icon = { tag: ic.tagName, sw: c.strokeWidth, join: c.strokeLinejoin, cap: c.strokeLinecap }; }
  const b = first('.button');
  if (b) { const c = getComputedStyle(b), r = b.getBoundingClientRect(); o.button = { cls: String(b.className).slice(0, 60), h: Math.round(r.height * 10) / 10, radius: c.borderTopLeftRadius, fs: c.fontSize }; }
  o.buttons = {};
  for (const sel of ['.product-form__submit', '.newsletter-form__submit', '.cart__checkout, [name=checkout]', '.button']) { const e = first(sel); if (e) { const c = getComputedStyle(e); o.buttons[sel] = { h: Math.round(e.getBoundingClientRect().height * 10) / 10, radius: c.borderTopLeftRadius }; } }
  const mp = first('.main-product');
  if (mp) { const c = getComputedStyle(mp); o.mainProduct = { w: Math.round(mp.getBoundingClientRect().width), maxWidth: c.maxWidth }; }
  const g = first('.main-collection__grid');
  if (g) { const c = getComputedStyle(g); const card = g.querySelector('.product-card'); const cc = card && getComputedStyle(card); o.grid = { columnGap: c.columnGap, rowGap: c.rowGap, cardBorder: cc && cc.borderTopWidth + '/' + cc.borderRightWidth }; }
  const t = {};
  for (const [k, s] of [['h1', 'h1'], ['h2', 'h2'], ['p', 'main p']]) { const e = first(s); if (e) { const c = getComputedStyle(e); t[k] = { fw: c.fontWeight, ls: c.letterSpacing, fs: c.fontSize }; } }
  o.type = t;
  const wide = first('.shopify-section'); if (wide) o.sectionW = Math.round(wide.getBoundingClientRect().width);
  return o;
};

const BACKDROP = () => {
  const d = document.querySelector('dialog[open]');
  if (!d) return { open: false };
  const c = getComputedStyle(d, '::backdrop');
  return { open: true, id: d.id, bg: c.backgroundColor, filter: c.backdropFilter, opacity: c.opacity };
};

(async () => {
  const result = { tag, date: new Date().toISOString(), byViewport: {}, axe: {} };
  for (const w of widths) {
    const vp = { width: w, height: w === 375 ? 812 : 900 };
    const ctx = w === 375 ? { isMobile: true, hasTouch: true } : {};
    const res = {};
    for (const pg of ['/', '/collections/all', '/products/heeled-sandals', '/cart']) {
      const { page, browser } = await openPreview({ path: pg, viewport: vp, noPopup: true, contextOptions: ctx });
      try {
        await page.waitForLoadState('load');
        if (pg === '/cart') { await seedCart(page, { lines: 1 }); await page.goto(new URL(pg, page.url()).href); await page.waitForLoadState('load'); }
        await settle(page, 'body');
        res[pg] = await page.evaluate(MEASURE);
        if (pg === '/') {
          const btn = page.locator('[data-site-header-menu]').first();
          await btn.click();
          await page.locator('dialog[open]').first().waitFor({ state: 'visible' });
          await settle(page, 'dialog[open]');
          res[pg].backdrop = await page.evaluate(BACKDROP);
        }
        if (doAxe && w === 1440 && (pg === '/' || pg === '/collections/all')) {
          if (pg === '/') { await page.keyboard.press('Escape'); await settle(page, 'body'); }
          const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          result.axe[pg] = { count: r.violations.length, items: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0] && v.nodes[0].target.join(' ') })) };
        }
      } finally { await browser.close(); }
    }
    result.byViewport[w] = res;
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(result, null, 2));
  console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
