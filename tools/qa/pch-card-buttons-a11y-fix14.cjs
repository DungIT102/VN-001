/**
 * FIX-14 T01 AC-A1: axe (nghỉ, hover, Tab ô size, Tab+chọn swatch), computed nút (size/icon/+/hết hàng/swatch), tương phản vòng swatch, forced-colors 375.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-card-buttons-a11y-fix14.cjs <outDir> [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axe = async (page) => {
  const r = await new AxeBuilder({ page }).include('[data-product-card].qa-target').withTags(TAGS).analyze();
  return { violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) })), incomplete: r.incomplete.map((i) => i.id) };
};
const mark = (page, h) => page.evaluate((h) => { document.querySelectorAll('.qa-target').forEach((e) => e.classList.remove('qa-target')); const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true; }, h);
const comp = () => {
  const pick = (sel) => { const e = document.querySelector('.qa-target ' + sel); if (!e) return null; const s = getComputedStyle(e), b = e.getBoundingClientRect(); return { sel, text: e.textContent.trim().slice(0, 6), color: s.color, bg: s.backgroundColor, border: s.borderTopColor, bw: s.borderTopWidth, bs: s.borderTopStyle, shadow: s.boxShadow, deco: s.textDecorationLine, cursor: s.cursor, outline: s.outlineStyle + ' ' + s.outlineColor, w: +b.width.toFixed(2), h: +b.height.toFixed(2) }; };
  return { size: pick('.product-card__size:not([disabled])'), soldOut: pick('.product-card__size[disabled]'), icon: pick('.product-card__icon'), plus: pick('.product-card__icon--add'), swatch: pick('.product-card__swatch') };
};
(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    for (const forced of [false, true]) {
      if (forced && !vp.mobile) continue;
      for (const handle of ['qa-ten-sizes', 'qa-one-image']) {
        const key = vp.name + (forced ? '-forced' : '') + '-' + handle;
        const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
        if (forced) await page.emulateMedia({ forcedColors: 'active' });
        await page.addStyleTag({ content: HIDE }).catch(() => {});
        await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
        const r = (res[key] = { found: await mark(page, handle) });
        if (!r.found) { await browser.close(); continue; }
        const card = page.locator('[data-product-card].qa-target');
        await settle(page); await settle(page, '[data-product-card]');
        r.rest = { axe: await axe(page), comp: await page.evaluate(comp) };
        await page.screenshot({ path: outDir + '/' + key + '-rest.png', clip: await card.boundingBox() });
        if (!vp.mobile) {
          const bb = await card.boundingBox();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3); await settle(page, '[data-product-card]');
          r.hover = { axe: await axe(page), comp: await page.evaluate(comp) };
        }
        if (handle === 'qa-ten-sizes') {
          await page.evaluate(() => document.querySelector('.qa-target .product-card__size:not([disabled])').focus());
          await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
          await page.evaluate(() => document.querySelector('.qa-target').scrollIntoView({ block: 'center' })); await settle(page, '[data-product-card]');
          r.tabSize = { axe: await axe(page) };
          await page.evaluate(() => document.querySelector('.qa-target .product-card__swatch-input').focus());
          await page.keyboard.press('Space'); await settle(page, '[data-product-card]');
          await page.evaluate(() => document.querySelector('.qa-target').scrollIntoView({ block: 'center' })); await settle(page, '[data-product-card]');
          r.tabSwatchChecked = { axe: await axe(page), comp: await page.evaluate(comp) };
          await page.screenshot({ path: outDir + '/' + key + '-swatch-checked.png', clip: await card.boundingBox() });
          // vòng swatch: màu bóng + nền thẻ + mẫu pixel ảnh quanh swatch
          r.ring = await page.evaluate(() => {
            const sw = document.querySelector('.qa-target .product-card__swatch-input:checked + .product-card__swatch');
            const s = getComputedStyle(sw), card = document.querySelector('.qa-target');
            const b = sw.getBoundingClientRect();
            return { shadow: s.boxShadow, border: s.borderTopColor, cardBg: getComputedStyle(card).backgroundColor, rect: { x: b.x, y: b.y, w: b.width, h: b.height }, inMedia: !!sw.closest('.product-card__media') };
          });
        }
        await browser.close();
      }
    }
  }
  fs.writeFileSync(outDir + '/a1-result.json', JSON.stringify(res, null, 1));
  const short = (c) => c && Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v && (v.color ? `${v.text}|c=${v.color}|bg=${v.bg}|bd=${v.border} ${v.bw} ${v.bs}|sh=${v.shadow}|deco=${v.deco}|cur=${v.cursor}|${v.w}x${v.h}` : v)]));
  console.log(JSON.stringify(res, (k, v) => (k === 'comp' ? short(v) : v), 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
