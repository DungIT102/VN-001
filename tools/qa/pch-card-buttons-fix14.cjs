/**
 * FIX-14 card-buttons T01 (N1-N4 + ghi thêm): ô size (cao, border/shadow nghỉ, hover đảo màu, hết hàng), icon quick view, "+", swatch (nghỉ/đã chọn, swatch sáng nhất), mép lưới vs icon, ảnh thẻ + ảnh phóng to swatch.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-card-buttons-fix14.cjs <outDir> [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const [, , outDir, path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const cs = (el, props) => { const s = getComputedStyle(el); const o = {}; props.forEach((p) => (o[p] = s[p])); return o; };
const P = ['color', 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'boxShadow', 'cursor', 'textDecorationLine', 'minHeight'];
const measure = () => {
  const c = document.querySelector('.qa-target');
  const R = (s) => { const e = c.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, h: b.height }; };
  const grid = R('.product-card__sizes'), icon = R('.product-card__icon--quick-view'), media = R('.product-card__media');
  const cells = [...c.querySelectorAll('.product-card__size')];
  const style = (el) => { const s = getComputedStyle(el); return { color: s.color, bg: s.backgroundColor, border: s.borderTopColor, bw: s.borderTopWidth, shadow: s.boxShadow, cursor: s.cursor, deco: s.textDecorationLine }; };
  const normal = cells.find((e) => !e.disabled && !e.classList.contains('product-card__size--sold-out'));
  const sold = cells.find((e) => e.classList.contains('product-card__size--sold-out'));
  const ic = c.querySelector('.product-card__icon--quick-view');
  return { heights: [...new Set(cells.map((e) => +e.getBoundingClientRect().height.toFixed(2)))], edgeDiffRight: grid && icon ? +(grid.r - icon.r).toFixed(2) : null,
    gridRightInset: grid && media ? +(media.r - grid.r).toFixed(2) : null, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
    normal: normal && { t: normal.textContent.trim(), ...style(normal) }, sold: sold && { t: sold.textContent.trim(), disabled: sold.disabled, ...style(sold) }, icon: ic && style(ic) };
};
const swatches = () => [...document.querySelectorAll('.product-card__swatch')].map((l, i) => {
  const s = getComputedStyle(l), inp = l.previousElementSibling; const b = l.getBoundingClientRect();
  return { i, name: l.textContent.trim(), fill: s.backgroundColor, img: s.backgroundImage.slice(0, 30), checked: !!(inp && inp.checked), border: s.borderTopColor, bw: s.borderTopWidth, shadow: s.boxShadow, w: b.width, h: b.height };
});
(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    const mark = (h) => page.evaluate((h) => { document.querySelectorAll('.qa-target').forEach((e) => e.classList.remove('qa-target')); const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true; }, h);
    const r = (res[vp.name] = {});
    r.found = await mark('qa-ten-sizes');
    const card = page.locator('[data-product-card].qa-target');
    await settle(page);
    if (vp.mobile) await page.evaluate(() => document.querySelector('.qa-target .product-card__size:not([disabled])').focus());
    else { const bb = await card.boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3); }
    await settle(page, '[data-product-card]');
    r.rest = await page.evaluate(measure);
    await page.screenshot({ path: outDir + '/' + vp.name + '-grid.png', clip: await card.boundingBox() });
    if (!vp.mobile) {
      const cell = page.locator('.qa-target .product-card__size:not([disabled]):not(.product-card__size--sold-out)').first();
      await cell.hover(); await settle(page, '[data-product-card]');
      r.hoverNormal = await cell.evaluate((e) => { const s = getComputedStyle(e); return { color: s.color, bg: s.backgroundColor }; });
      await page.screenshot({ path: outDir + '/1440-hover-cell.png', clip: await card.boundingBox() });
      const sold = page.locator('.qa-target .product-card__size--sold-out').first();
      await sold.hover({ force: true }); await settle(page, '[data-product-card]');
      r.hoverSold = await sold.evaluate((e) => { const s = getComputedStyle(e); return { color: s.color, bg: s.backgroundColor, cursor: s.cursor }; });
      const ic = page.locator('.qa-target .product-card__icon--quick-view');
      await ic.hover(); await settle(page, '[data-product-card]');
      r.hoverIcon = await ic.evaluate((e) => { const s = getComputedStyle(e); return { color: s.color, bg: s.backgroundColor }; });
    }
    r.swatchRest = await page.evaluate(swatches);
    const tgt = await page.evaluate(() => { const l = [...document.querySelectorAll('.product-card__swatch')].map((e, i) => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || []; return { i, lum: m.length >= 3 ? +m[0] + +m[1] + +m[2] : -1 }; }).sort((a, b) => b.lum - a.lum); return l[0]; });
    r.lightest = tgt;
    // "+" trên qa-one-image
    r.plusFound = await mark('qa-one-image');
    if (r.plusFound) {
      await settle(page);
      const bb = await page.locator('[data-product-card].qa-target').boundingBox();
      if (vp.mobile) await page.evaluate(() => { const b = document.querySelector('.qa-target .product-card__icon--quick-add'); b && b.focus(); }); else await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3);
      await settle(page, '[data-product-card]');
      r.plus = await page.evaluate(() => { const e = document.querySelector('.qa-target .product-card__icon--quick-add') || document.querySelector('.qa-target .product-card__icon'); if (!e) return null; const s = getComputedStyle(e); return { cls: e.className, color: s.color, bg: s.backgroundColor, border: s.borderTopColor, shadow: s.boxShadow }; });
      await page.screenshot({ path: outDir + '/' + vp.name + '-plus.png', clip: await page.locator('[data-product-card].qa-target').boundingBox() });
    }
    // swatch: chọn swatch sáng nhất, ảnh phóng to
    if (tgt && tgt.i >= 0) {
      const lab = page.locator('.product-card__swatch').nth(tgt.i);
      await lab.scrollIntoViewIfNeeded(); await settle(page);
      await lab.evaluate(function(e){e.closest('.product-card__swatches').classList.add('qa-sw');});
const sw = page.locator('.qa-sw');
      await sw.screenshot({ path: outDir + '/' + vp.name + '-swatches-rest.png', scale: 'device' }).catch(() => {});
      const bb = await sw.boundingBox();
      await page.screenshot({ path: outDir + '/' + vp.name + '-swatches-zoom.png', clip: { x: Math.max(0, bb.x - 8), y: Math.max(0, bb.y - 8), width: Math.min(bb.width + 16, vp.width), height: bb.height + 16 }, scale: 'device' }).catch(() => {});
      await lab.click({ force: true }).catch(() => {}); await settle(page, '[data-product-card]');
      r.swatchChecked = await page.evaluate(swatches);
      await sw.screenshot({ path: outDir + '/' + vp.name + '-swatches-checked.png' }).catch(() => {});
    }
    await browser.close();
  }
  fs.writeFileSync(outDir + '/result.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
