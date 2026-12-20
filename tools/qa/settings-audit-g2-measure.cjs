/**
 * settings-audit-g2-measure.cjs — FIX-32 nhóm G2 (màu): đo background-color/color của header, announcement (+modal), countdown,
 * slideshow, footer, bong bóng giỏ, menu drawer, thẻ sản phẩm, quick add/view, badge sold out/sale, quick view dialog.
 * Chạy từ tools/:
 *   PREVIEW_THEME_ID=<id> STORE_PASSWORD=<env> CART_VARIANT_IDS=<id> MSYS_NO_PATHCONV=1 node qa/settings-audit-g2-measure.cjs <outDir> <tag> [widths=375,1440] [axe=0|1]
 * Ghi <outDir>/<tag>.json: theo viewport, theo trang: mỗi khóa = {cls, bg, color, schemeBg, schemeText} của phần tử hiển thị đầu tiên khớp selector
 * (null nếu không có), cộng biến :root badge/bubble. axe=1: axe trên "/" và "/collections/all" ở 1440 (số vi phạm + id/target).
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0';
const widths = (process.argv[4] || '375,1440').split(',').map(Number);
const doAxe = process.argv[5] === '1';
fs.mkdirSync(outDir, { recursive: true });

const MEASURE = (sels) => {
  const root = getComputedStyle(document.documentElement);
  const out = { vars: {} };
  for (const n of ['--stf-badge-soldout-bg', '--stf-badge-soldout-text', '--stf-badge-sale-bg', '--stf-badge-sale-text', '--stf-cart-bubble-bg', '--stf-cart-bubble-text', '--stf-scheme-bg', '--stf-scheme-text']) out.vars[n] = root.getPropertyValue(n).trim();
  for (const [k, sel] of Object.entries(sels)) {
    const e = [...document.querySelectorAll(sel)].find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!e) { out[k] = null; continue; }
    const c = getComputedStyle(e);
    out[k] = { cls: String(e.className).slice(0, 90), bg: c.backgroundColor, color: c.color, schemeBg: c.getPropertyValue('--stf-scheme-bg').trim(), schemeText: c.getPropertyValue('--stf-scheme-text').trim() };
  }
  return out;
};

const HOME = { header: '.site-header', announcement: '.announcement-bar', countdown: '.countdown-timer', slideshow: '.slideshow .carousel__slide', slideText: '.slideshow h1, .slideshow h2', footer: '.site-footer', bubble: '.site-header__cart-count' };
const PANEL = { panel: 'dialog[open] .overlay-dialog__panel', dialogCls: 'dialog[open]' };
const LIST = { card: '.product-card', quickAdd: '.product-card__action', quickAddBtn: '.product-card__action button, .product-card__action a', quickViewIcon: '.product-card__icon--quick-view', soldOut: '.product-card__badge--sold-out', sale: '.product-card__badge--sale' };

(async () => {
  const result = { tag, date: new Date().toISOString(), byViewport: {}, axe: {} };
  for (const w of widths) {
    const vp = { width: w, height: w === 375 ? 812 : 900 };
    const ctx = w === 375 ? { isMobile: true, hasTouch: true } : {};
    const res = {};
    {
      const { page, browser } = await openPreview({ path: '/', viewport: vp, noPopup: true, contextOptions: ctx });
      try {
        await page.waitForLoadState('load');
        await seedCart(page, { lines: 1 }); await page.goto(new URL('/', page.url()).href); await page.waitForLoadState('load');
        await settle(page, 'body');
        res['/'] = await page.evaluate(MEASURE, HOME);
        await page.locator('[data-site-header-menu]').first().click();
        await page.locator('dialog[open]').first().waitFor({ state: 'visible' }); await settle(page, 'dialog[open]');
        res['/'].menuDrawer = await page.evaluate(MEASURE, PANEL);
        await page.keyboard.press('Escape'); await settle(page, 'body');
        const more = page.locator('.announcement-bar__more').first();
        if (await more.count() && await more.isVisible()) {
          await more.click(); await page.locator('dialog[open]').first().waitFor({ state: 'visible' }); await settle(page, 'dialog[open]');
          res['/'].announcementModal = await page.evaluate(MEASURE, PANEL);
          await page.keyboard.press('Escape'); await settle(page, 'body');
        } else res['/'].announcementModal = null;
        if (doAxe && w === 1440) {
          const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          result.axe['/'] = { count: r.violations.length, items: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0] && v.nodes[0].target.join(' ') })) };
        }
      } finally { await browser.close(); }
    }
    {
      const { page, browser } = await openPreview({ path: '/collections/all', viewport: vp, noPopup: true, contextOptions: ctx });
      try {
        await page.waitForLoadState('load'); await settle(page, 'body');
        res['/collections/all'] = await page.evaluate(MEASURE, LIST);
        if (!res['/collections/all'].soldOut) {
          for (const alt of ['/collections/qa-test', '/collections/all?page=2', '/collections/all?page=3']) {
            await page.goto(new URL(alt, page.url()).href); await page.waitForLoadState('load'); await settle(page, 'body');
            const m = await page.evaluate(MEASURE, { soldOut: LIST.soldOut, sale: LIST.sale });
            if (m.soldOut) { res['/collections/all'].soldOut = m.soldOut; res['/collections/all'].soldOutPage = alt; break; }
          }
          await page.goto(new URL('/collections/all', page.url()).href); await page.waitForLoadState('load'); await settle(page, 'body');
        }
        if (doAxe && w === 1440) {
          const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          result.axe['/collections/all'] = { count: r.violations.length, items: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0] && v.nodes[0].target.join(' ') })) };
        }
        if (w === 1440) {
          const card = page.locator('.product-card').first(); await card.hover();
          const qv = page.locator('.product-card__icon--quick-view').first();
          await qv.waitFor({ state: 'visible' }); await settle(page, '.product-card');
          await qv.click();
          await page.locator('#quick-view-dialog[open]').waitFor({ state: 'visible' }); await settle(page, '#quick-view-dialog');
          res['/collections/all'].quickViewDialog = await page.evaluate(MEASURE, { panel: '#quick-view-dialog .overlay-dialog__panel', dialogCls: '#quick-view-dialog' });
        }
      } finally { await browser.close(); }
    }
    result.byViewport[w] = res;
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(result, null, 2));
  console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
