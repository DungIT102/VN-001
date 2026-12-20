/**
 * settings-audit-g3b-measure.cjs — FIX-32 nhóm G3b (chữ thành phần): đo computed font-family/weight/text-transform/letter-spacing/font-size
 * của subheading, nút, tiêu đề/giá thẻ, badge, menu (desktop 1440; 375 mở drawer), cộng biến :root --stf-(ff|fw|ls|tt)-*,
 * overflow ngang, và axe "/" + "/collections/all" ở 1440.
 * Chạy từ tools/:
 *   PREVIEW_THEME_ID=<id> STORE_PASSWORD=<env> CART_VARIANT_IDS=<id> MSYS_NO_PATHCONV=1 node qa/settings-audit-g3b-measure.cjs <outDir> <tag> [widths=1440,375] [axe=0|1]
 * Ghi <outDir>/<tag>.json: byViewport[w][path] = {vars, overflow, els:{key:{...}|null}}.
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0';
const widths = (process.argv[4] || '1440,375').split(',').map(Number);
const doAxe = process.argv[5] === '1';
fs.mkdirSync(outDir, { recursive: true });
const PAGES = ['/', '/collections/all', '/products/heeled-sandals'];
const SELS = {
  sub: '.header-text__subheading, .trust-icons__heading--subheading',
  btn: '.button, .product-form__submit',
  title: '.product-card__title',
  price: '.product-card__price',
  priceLeaf: '.product-card__price *',
  badge: '.product-card__badge',
  menu: '.header-nav a, .header-nav button',
  drawer: '.menu-drawer__link, .menu-drawer__summary',
};
const MEASURE = (sels) => {
  const root = getComputedStyle(document.documentElement);
  const out = { vars: {}, els: {} };
  for (const p of ['subheading', 'button', 'product-name', 'product-price', 'badge', 'menu']) for (const k of ['ff', 'fw', 'ls', 'tt']) { const n = `--stf-${k}-${p}`; out.vars[n] = root.getPropertyValue(n).trim().slice(0, 60); }
  out.vars['--stf-fs-subheading'] = root.getPropertyValue('--stf-fs-subheading').trim().slice(0, 80);
  out.overflow = { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
  for (const [k, sel] of Object.entries(sels)) {
    const e = [...document.querySelectorAll(sel)].find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!e) { out.els[k] = null; continue; }
    const c = getComputedStyle(e);
    out.els[k] = { cls: e.className && e.className.toString().slice(0, 40), text: (e.textContent || '').trim().slice(0, 24), fs: c.fontSize, ff: c.fontFamily.slice(0, 60), tt: c.textTransform, ls: c.letterSpacing, fw: c.fontWeight };
  }
  return out;
};

(async () => {
  const result = { tag, date: new Date().toISOString(), byViewport: {}, axe: {} };
  for (const w of widths) {
    const vp = { width: w, height: w === 375 ? 812 : 900 };
    const ctx = w === 375 ? { isMobile: true, hasTouch: true } : {};
    result.byViewport[w] = {};
    for (const p of PAGES) {
      const { page, browser } = await openPreview({ path: p, viewport: vp, noPopup: true, contextOptions: ctx });
      try {
        await page.waitForLoadState('load'); await settle(page, 'body');
        await page.evaluate(() => document.fonts.ready);
        if (w === 375 && p === '/') {
          const b = await page.locator('.site-header__menu').first().boundingBox();
          if (b) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.locator('.menu-drawer__link, .menu-drawer__summary').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {}); await settle(page, 'body'); }
        }
        result.byViewport[w][p] = await page.evaluate(MEASURE, SELS);
        if (doAxe && w === 1440 && (p === '/' || p === '/collections/all')) {
          const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          result.axe[p] = { count: r.violations.length, items: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0] && v.nodes[0].target.join(' ') })) };
        }
      } finally { await browser.close(); }
    }
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(result, null, 2));
  console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
