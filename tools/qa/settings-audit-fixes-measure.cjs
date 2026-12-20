/**
 * settings-audit-fixes-measure.cjs — FIX-33 Bước 0 / so sánh sau sửa: đo viền+gap lưới, chữ menu trong drawer (cấp 1 và cấp 2), count/nhãn lọc, biến :root.
 * Chạy từ tools/ (đầu ra ổn định: khóa theo selector + chỉ số):
 *   QA_BASE=http://127.0.0.1:9250 STORE_PASSWORD=<env> CART_VARIANT_IDS=68791036903720 MSYS_NO_PATHCONV=1 node qa/settings-audit-fixes-measure.cjs <outDir> <tag> [widths=375,1440] [axe=0|1]
 * (không đặt PREVIEW_THEME_ID khi dùng QA_BASE). Đổi setting trước khi đo bằng qa/settings-audit-push.cjs (override/reset). Ghi <outDir>/<tag>.json:
 *   byViewport[w] = { vars, grids:{ '/collections/all': {...}, '/products/heeled-sandals': {...} }, drawer, drawerLevel2, collectionLabels }
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0';
const widths = (process.argv[4] || '375,1440').split(',').map(Number);
const doAxe = process.argv[5] === '1';
fs.mkdirSync(outDir, { recursive: true });

const ROOT_VARS = () => { const r = getComputedStyle(document.documentElement); const o = {}; for (const n of ['--stf-fw-menu', '--stf-ls-menu', '--stf-tt-menu', '--stf-ff-menu', '--stf-product-grid-border-width', '--stf-product-grid-gap']) o[n] = r.getPropertyValue(n).trim() || '(unset)'; return o; };

const GRID = ({ scopeSel, gridSel, itemSel }) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const scope = document.querySelector(scopeSel) || document;
  const cards = [...scope.querySelectorAll('.product-card')].filter(vis);
  if (!cards.length) return { found: false };
  const grid = scope.querySelector(gridSel) || cards[0].parentElement; const g = getComputedStyle(grid);
  const sides = ['Top', 'Right', 'Bottom', 'Left'];
  return {
    found: true, gridSel: grid.tagName.toLowerCase() + '.' + String(grid.className).trim().split(/\s+/).join('.'),
    display: g.display, columnGap: g.columnGap, rowGap: g.rowGap, overflow: g.overflow, clipPath: g.clipPath, cols: g.gridTemplateColumns, cardsTotal: cards.length,
    cards: cards.slice(0, 12).map((c, i) => {
      const s = getComputedStyle(c); const r = c.getBoundingClientRect();
      const o = { i, x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), shadow: s.boxShadow, outline: s.outlineStyle + ' ' + s.outlineWidth };
      for (const sd of sides) o['b' + sd[0]] = s['border' + sd + 'Width'] + ' ' + s['border' + sd + 'Style'];
      const it = c.closest(itemSel);
      if (it) { const is = getComputedStyle(it); o.item = {}; for (const sd of sides) o.item['b' + sd[0]] = is['border' + sd + 'Width'] + ' ' + is['border' + sd + 'Style']; }
      return o;
    }),
  };
};

const DRAWER = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const d = document.querySelector('dialog[open]'); if (!d) return { open: false };
  const probe = document.createElement('span'); probe.style.fontFamily = 'var(--stf-ff-menu)'; d.appendChild(probe);
  const menuFF = getComputedStyle(probe).fontFamily; probe.remove();
  const root = getComputedStyle(document.documentElement);
  const selOf = (e) => e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).trim().split(/\s+/).join('.') : '');
  const groups = {};
  for (const e of d.querySelectorAll('*')) {
    if (!vis(e)) continue;
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) continue;
    const c = getComputedStyle(e); const k = selOf(e);
    if (!groups[k]) groups[k] = { count: 0, ff: c.fontFamily.slice(0, 50), readsMenuFF: c.fontFamily === menuFF, fw: c.fontWeight, ls: c.letterSpacing, tt: c.textTransform, fs: c.fontSize, sample: e.textContent.trim().slice(0, 20) };
    groups[k].count++;
  }
  const ordered = {}; for (const k of Object.keys(groups).sort()) ordered[k] = groups[k];
  return { open: true, menuFF, rootTT: root.getPropertyValue('--stf-tt-menu').trim(), groups: ordered };
};

const LABELS = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const o = {};
  for (const sel of ['.main-collection__count', '.main-collection__filter-button', '.main-collection__sort', '.main-collection__filter-label', '.main-collection__filters-title']) {
    const e = [...document.querySelectorAll(sel)].find(vis);
    if (!e) { o[sel] = null; continue; }
    const c = getComputedStyle(e); o[sel] = { text: e.textContent.trim().slice(0, 24), tt: c.textTransform, ls: c.letterSpacing, fw: c.fontWeight, fs: c.fontSize };
  }
  return o;
};

(async () => {
  const result = { tag, date: new Date().toISOString(), byViewport: {}, axe: {} };
  for (const w of widths) {
    const vp = { width: w, height: w === 375 ? 812 : 900 };
    const ctx = w === 375 ? { isMobile: true, hasTouch: true } : {};
    const r = { grids: {} };
    for (const p of ['/collections/all', '/products/heeled-sandals', '/']) {
      const { page, browser } = await openPreview({ path: p, viewport: vp, noPopup: true, contextOptions: ctx });
      try {
        await page.waitForLoadState('load'); await settle(page, 'body'); await page.evaluate(() => document.fonts.ready);
        if (!r.vars) r.vars = await page.evaluate(ROOT_VARS);
        if (p === '/collections/all') {
          r.grids[p] = await page.evaluate(GRID, { scopeSel: 'main', gridSel: '.main-collection__grid', itemSel: '.main-collection__item' });
          r.collectionLabels = await page.evaluate(LABELS);
          if (doAxe) { const a = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); result.axe[w + p] = { count: a.violations.length, items: a.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, first: v.nodes[0] && v.nodes[0].target.join(' ') })) }; }
        } else if (p === '/products/heeled-sandals') {
          await page.locator('product-recommendations, .product-recommendations').first().scrollIntoViewIfNeeded().catch(() => {});
          await page.locator('.product-recommendations .product-card, product-recommendations .product-card').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
          await settle(page, 'body');
          r.grids[p] = await page.evaluate(GRID, { scopeSel: '.product-recommendations, product-recommendations', gridSel: '.product-recommendations__grid', itemSel: '.product-recommendations__item' });
        } else {
          const btn = page.locator('.site-header__menu, [data-site-header-menu]').first();
          if (await btn.isVisible().catch(() => false)) {
            const b = await btn.boundingBox();
            await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
            await page.locator('dialog[open]').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
            await settle(page, 'dialog[open]');
            r.drawer = await page.evaluate(DRAWER);
            const sum = page.locator('dialog[open] summary').first();
            if (await sum.count()) {
              await sum.click();
              await settle(page, 'dialog[open]');
              r.drawerLevel2 = await page.evaluate(DRAWER);
            }
          } else r.drawer = { open: false, note: 'no visible Menu button' };
        }
      } finally { await browser.close(); }
    }
    result.byViewport[w] = r;
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(result, null, 2));
  console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
