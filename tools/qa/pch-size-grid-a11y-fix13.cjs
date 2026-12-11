/**
 * FIX-13 T01 AC-A1: axe (nghỉ, hover/focus, Tab vào ô size) + rect ô ở 1440 và 375; forced-colors 375 + focus ring.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-size-grid-a11y-fix13.cjs <outDir> [handle=qa-ten-sizes] [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, handle = 'qa-ten-sizes', path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axe = async (page) => {
  const r = await new AxeBuilder({ page }).include('[data-product-card].qa-target').withTags(TAGS).analyze();
  const ts = (list) => (list.find((p) => p.id === 'target-size') || { nodes: [] }).nodes;
  return {
    violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) })),
    targetSizePasses: ts(r.passes).length,
    targetSizeIncomplete: ts(r.incomplete).map((n) => n.html.slice(0, 80) + ' :: ' + (n.any[0] && n.any[0].message)),
    incompleteIds: r.incomplete.map((i) => i.id),
  };
};
const rects = () => [...document.querySelectorAll('.qa-target .product-card__size')].map((el) => { const b = el.getBoundingClientRect(); return { t: el.textContent.trim(), w: +b.width.toFixed(2), h: +b.height.toFixed(2), l: +b.left.toFixed(1), dis: el.disabled }; });
const focusInfo = () => {
  const a = document.activeElement, c = getComputedStyle(a), b = a.getBoundingClientRect();
  const sibs = [...document.querySelectorAll('.qa-target .product-card__size')].map((e) => { const s = getComputedStyle(e); return e.textContent.trim() + ':' + s.position + '/' + s.zIndex; });
  return { t: a.textContent.trim(), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, offset: c.outlineOffset, z: c.zIndex, pos: c.position, w: +b.width.toFixed(2), h: +b.height.toFixed(2), sibs };
};
(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    for (const forced of [false, true]) {
      if (forced && !vp.mobile) continue;
      const key = vp.name + (forced ? '-forced' : '');
      const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
      if (forced) await page.emulateMedia({ forcedColors: 'active' });
      await page.addStyleTag({ content: HIDE }).catch(() => {});
      await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
      const found = await page.evaluate((h) => { const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true; }, handle);
      const r = (res[key] = { found });
      if (!found) { await browser.close(); continue; }
      const card = page.locator('[data-product-card].qa-target');
      await settle(page); await settle(page, '[data-product-card]');
      r.rest = { axe: await axe(page), rects: await page.evaluate(rects) };
      if (!vp.mobile) {
        const bb = await card.boundingBox();
        await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3);
        await settle(page, '[data-product-card]');
        r.hover = { axe: await axe(page), rects: await page.evaluate(rects) };
      }
      await page.evaluate(() => { document.querySelector('.qa-target .product-card__size:not([disabled])').focus(); });
      await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
      await page.evaluate(() => document.querySelector('.qa-target').scrollIntoView({ block: 'center' }));
      await settle(page, '[data-product-card]');
      r.tab = { axe: await axe(page), focus: await page.evaluate(focusInfo) };
      await page.screenshot({ path: outDir + '/' + key + '-tab.png', clip: await card.boundingBox() });
      await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
      r.tab2 = { focus: await page.evaluate(focusInfo) };
      await page.screenshot({ path: outDir + '/' + key + '-tab2.png', clip: await card.boundingBox() });
      await browser.close();
    }
  }
  fs.writeFileSync(outDir + '/a1-result.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, (k, v) => (k === 'rects' ? v.map((x) => x.t + ':' + x.w + 'x' + x.h + (x.dis ? 'D' : '')).join(' ') : v), 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
