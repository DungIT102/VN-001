/**
 * PRD-08d product-card-refine T02 (AC-T02-N1/N2): lưới size + vị trí icon quick view, F-6/F-7/F-10/F-11 (+ qa-over-250) x 375 (isMobile) / 768 / 1440,
 * nghỉ và sau chọn màu 2 (click thật tâm radio thứ 2 trong fieldset[data-product-card-swatches]). Ảnh + result.json vào outDir.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-t02-fid.cjs <outDir> [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const [, , outDir, path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HANDLES = ['qa-six-sizes', 'qa-seven-sizes', 'qa-ten-sizes', 'qa-eleven-sizes', 'qa-over-250'];
const VPS = [{ name: '375', width: 375, height: 812, mobile: true }, { name: '768', width: 768, height: 1024 }, { name: '1440', width: 1440, height: 900 }];
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const measure = () => {
  const c = document.querySelector('.qa-target');
  const R = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const media = R(c.querySelector('.product-card__media'));
  const qv = R(c.querySelector('.product-card__icon--quick-view'));
  const icons = c.querySelector('.product-card__icons');
  const form = c.querySelector('form.product-card__sizes');
  const cells = [...c.querySelectorAll('.product-card__size')].map((el) => { const b = el.getBoundingClientRect(); return { t: el.textContent.trim(), top: +b.top.toFixed(1), w: +b.width.toFixed(2), h: +b.height.toFixed(2), clipped: el.scrollWidth > el.clientWidth }; });
  const rows = {}; cells.forEach((x) => { rows[Math.round(x.top)] = (rows[Math.round(x.top)] || 0) + 1; });
  return {
    rootClass: c.className,
    formCount: c.querySelectorAll('form.product-card__sizes').length,
    formDisplay: form ? getComputedStyle(form).display : null,
    cellCount: cells.length, rowCounts: Object.keys(rows).sort((a, b) => a - b).map((k) => rows[k]),
    cellWidths: [...new Set(cells.map((x) => x.w))], cellHeights: [...new Set(cells.map((x) => x.h))],
    clippedCells: cells.filter((x) => x.clipped).length,
    iconsInsetStart: icons ? getComputedStyle(icons).insetInlineStart : null,
    iconsInsetEnd: icons ? getComputedStyle(icons).insetInlineEnd : null,
    qvVsMedia: media && qv ? { right: +(media.r - qv.r).toFixed(2), bottom: +(media.b - qv.b).toFixed(2), w: +qv.w.toFixed(2), h: +qv.h.toFixed(2) } : null,
    media: media && { w: +media.w.toFixed(2), h: +media.h.toFixed(2) },
    swatchRadios: c.querySelectorAll('fieldset[data-product-card-swatches] input[type=radio]').length,
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  };
};
(async () => {
  const res = {};
  for (const vp of VPS) {
    const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    res[vp.name] = {};
    for (const h of HANDLES) {
      const r = (res[vp.name][h] = {});
      const found = await page.evaluate((hh) => {
        document.querySelectorAll('.qa-target').forEach((e) => e.classList.remove('qa-target'));
        const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + hh + '"]'));
        if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true;
      }, h);
      r.found = found; if (!found) continue;
      await settle(page);
      const card = page.locator('[data-product-card].qa-target');
      const hover = async () => { const bb = await card.boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3); await settle(page, '[data-product-card]'); };
      if (!vp.mobile) await hover();
      r.rest = await page.evaluate(measure);
      await page.screenshot({ path: `${outDir}/${vp.name}-${h}-rest.png`, clip: await card.boundingBox() });
      if (r.rest.swatchRadios >= 2) {
        const idx = 1;
        await page.evaluate((i) => { document.querySelectorAll('.qa-target fieldset[data-product-card-swatches] input[type=radio]')[i].scrollIntoView({ block: 'center' }); }, idx);
        const pt = await page.evaluate((i) => { const inp = document.querySelectorAll('.qa-target fieldset[data-product-card-swatches] input[type=radio]')[i]; const lab = inp.labels && inp.labels[0] || inp; const b = lab.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, idx);
        await page.mouse.click(pt.x, pt.y);
        await settle(page, '[data-product-card]');
        if (!vp.mobile) await hover();
        r.color2 = await page.evaluate(measure);
        r.color2.checked = await page.evaluate(() => [...document.querySelectorAll('.qa-target fieldset[data-product-card-swatches] input[type=radio]')].map((x) => x.checked));
        await page.screenshot({ path: `${outDir}/${vp.name}-${h}-color2.png`, clip: await card.boundingBox() });
      } else r.color2 = 'no second color';
      if (h === 'qa-six-sizes' && vp.mobile) {
        await page.evaluate(() => { document.querySelectorAll('.qa-target').forEach((e) => e.scrollIntoView({ block: 'center' })); const s = document.querySelector('.qa-target .product-card__size'); if (s) s.setAttribute('data-loading', ''); });
        await settle(page, '[data-product-card]');
        await page.screenshot({ path: `${outDir}/375-qa-six-sizes-loading.png`, clip: await card.boundingBox() });
      }
    }
    await browser.close();
  }
  fs.writeFileSync(outDir + '/t02-fid.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
