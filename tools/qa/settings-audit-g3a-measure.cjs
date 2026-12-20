/**
 * settings-audit-g3a-measure.cjs — FIX-32 nhóm G3a (chữ cơ bản): đo computed font-size/family/transform/line-height/letter-spacing
 * của h1, h2, body, p (main), subheading (.header-text__subheading, .trust-icons__heading--subheading), cộng biến :root,
 * font-size của html, document.fonts (family/weight/status) và scrollWidth vs innerWidth.
 * Chạy từ tools/:
 *   PREVIEW_THEME_ID=<id> STORE_PASSWORD=<env> MSYS_NO_PATHCONV=1 node qa/settings-audit-g3a-measure.cjs <outDir> <tag> [widths=375,1440] [axe=0|1]
 * Ghi <outDir>/<tag>.json: byViewport[w][path] = {vars, htmlFs, fonts, overflow, els:{key:{...}|null}}; axe=1: axe "/" và "/collections/all" ở 1440.
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0';
const widths = (process.argv[4] || '375,1440').split(',').map(Number);
const doAxe = process.argv[5] === '1';
fs.mkdirSync(outDir, { recursive: true });
const PAGES = ['/', '/collections/all', '/products/heeled-sandals'];
const SELS = { h1: 'h1', h2: 'main h2', p: 'main p', body: 'body', sub1: '.header-text__subheading', sub2: '.trust-icons__heading--subheading', btn: '.product-card__title, .product-card__name' };

const MEASURE = (sels) => {
  const root = getComputedStyle(document.documentElement);
  const out = { vars: {}, els: {} };
  for (const n of ['--stf-scale-m', '--stf-scale-d', '--stf-ff-heading', '--stf-ff-heading-highlight', '--stf-ff-body', '--stf-ff-subheading', '--stf-tt-heading', '--stf-tt-body', '--stf-lh-heading', '--stf-ls-heading', '--stf-lh-body', '--stf-ls-body', '--stf-fs-subheading']) out.vars[n] = root.getPropertyValue(n).trim();
  out.htmlFs = root.fontSize;
  out.fonts = [...document.fonts].map((f) => f.family.replace(/"/g, '') + '|' + f.weight + '|' + f.style + '|' + f.status).filter((s) => /loaded/.test(s));
  out.overflow = { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
  for (const [k, sel] of Object.entries(sels)) {
    const e = [...document.querySelectorAll(sel)].find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!e) { out.els[k] = null; continue; }
    const c = getComputedStyle(e);
    out.els[k] = { text: (e.textContent || '').trim().slice(0, 30), fs: c.fontSize, ff: c.fontFamily.slice(0, 80), tt: c.textTransform, lh: c.lineHeight, ls: c.letterSpacing, fw: c.fontWeight };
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
