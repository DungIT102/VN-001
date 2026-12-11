/**
 * FIX-13 fix-size-grid T01 (N1/N2/N3 + ghi thêm): hover thẻ qa-ten-sizes, đo mép lưới size vs icon quick view vs media, rộng/cao/căn trái ô, scrollWidth, cắt chữ; chụp ảnh thẻ; mô phỏng hàng thiếu (gỡ 2 nút).
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-size-grid-fix13.cjs <outDir> [handle=qa-ten-sizes] [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const [, , outDir, handle = 'qa-ten-sizes', path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const measure = () => {
  const c = document.querySelector('.qa-target');
  const R = (s) => { const e = c.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const media = R('.product-card__media'), grid = R('.product-card__sizes'), icon = R('.product-card__icon--quick-view');
  const cells = [...c.querySelectorAll('.product-card__size')].map((el) => { const b = el.getBoundingClientRect(); return { t: el.textContent.trim(), l: +b.left.toFixed(2), top: +b.top.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2), clipped: el.scrollWidth > el.clientWidth, sw: el.scrollWidth, cw: el.clientWidth }; });
  const rows = {}; cells.forEach((x) => { (rows[Math.round(x.top)] = rows[Math.round(x.top)] || []).push(x); });
  const rowKeys = Object.keys(rows).sort((a, b) => a - b);
  const gs = grid && getComputedStyle(c.querySelector('.product-card__sizes'));
  return { media, grid, icon, gridDisplay: gs && gs.display, justify: gs && gs.justifyContent, cols: gs && gs.gridTemplateColumns,
    leftInsetGrid: grid && media ? +(grid.l - media.l).toFixed(2) : null, rightInsetGrid: grid && media ? +(media.r - grid.r).toFixed(2) : null,
    rightInsetIcon: icon && media ? +(media.r - icon.r).toFixed(2) : null, edgeDiffRight: grid && icon ? +(grid.r - icon.r).toFixed(2) : null,
    cellWidths: [...new Set(cells.map((x) => x.w))], cellHeights: [...new Set(cells.map((x) => x.h))], rowFirstLeft: rowKeys.map((k) => rows[k][0].l), rowCounts: rowKeys.map((k) => rows[k].length),
    clipped: cells.filter((x) => x.clipped), cells,
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth };
};
(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    const found = await page.evaluate((h) => { const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true; }, handle);
    const r = (res[vp.name] = { found });
    if (!found) { await browser.close(); continue; }
    const card = page.locator('[data-product-card].qa-target');
    await settle(page);
    if (vp.mobile) { await page.evaluate(() => document.querySelector('.qa-target .product-card__size:not([disabled])').focus()); }
    else { const bb = await card.boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3); }
    await settle(page, '[data-product-card]');
    r.full = await page.evaluate(measure);
    await page.screenshot({ path: outDir + '/' + vp.name + '-grid.png', clip: await card.boundingBox() });
    await page.evaluate(() => { const b = [...document.querySelectorAll('.qa-target .product-card__size')]; b.slice(-2).forEach((e) => e.remove()); });
    await settle(page, '[data-product-card]');
    const m = await page.evaluate(measure); r.short = { cellWidths: m.cellWidths, cellHeights: m.cellHeights, rowFirstLeft: m.rowFirstLeft, rowCounts: m.rowCounts };
    await page.screenshot({ path: outDir + '/' + vp.name + '-grid-short.png', clip: await card.boundingBox() });
    await browser.close();
  }
  fs.writeFileSync(outDir + '/result.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, (k, v) => (k === 'cells' ? undefined : v), 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
