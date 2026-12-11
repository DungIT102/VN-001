/**
 * PRD-08c product-card-hover AC-T02b-A1 (nợ kiểm mốc template): thẻ qa-ten-sizes: forced-colors 375 (computed ô thường/disabled/focus + ảnh + axe), axe 1440 thường (nghỉ, hover, Tab).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-forced-ten-sizes.cjs <outDir> [handle=qa-ten-sizes] [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, handle = 'qa-ten-sizes', path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axe = async (page) => (await new AxeBuilder({ page }).include('[data-product-card].qa-target').withTags(TAGS).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) }));
const info = () => [...document.querySelector('[data-product-card].qa-target').querySelectorAll('.product-card__size')].map((el) => {
  const c = getComputedStyle(el), b = el.getBoundingClientRect();
  return { t: el.textContent.trim(), so: el.disabled, soldCls: el.classList.contains('product-card__size--sold-out'), w: +b.width.toFixed(1), h: +b.height.toFixed(1), color: c.color, bg: c.backgroundColor, bt: c.borderTopStyle + ' ' + c.borderTopWidth + ' ' + c.borderTopColor, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, shadow: c.boxShadow, deco: c.textDecorationLine + ' ' + c.textDecorationColor, ff: c.forcedColorAdjust, op: c.opacity };
});
const active = () => { const a = document.activeElement; return { cls: a.className.toString().slice(0, 45), txt: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30), dis: a.disabled }; };
(async () => {
  const res = {};
  for (const vp of [{ width: 375, height: 812, name: '375', mobile: true }, { width: 1440, height: 900, name: '1440' }]) {
    const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    const found = await page.evaluate((h) => { const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); c.scrollIntoView({ block: 'center' }); return true; }, handle);
    const r = (res[vp.name] = { found });
    if (!found) { await browser.close(); continue; }
    const card = page.locator('[data-product-card].qa-target');
    await settle(page);
    const shot = async (n) => { await settle(page, '[data-product-card]'); await page.screenshot({ path: outDir + '/' + vp.name + '-' + n + '.png', clip: await card.boundingBox() }); };
    const tabLoop = async (onCell) => {
      await page.evaluate(() => { const c = document.querySelector('.qa-target'); (c.querySelector('a') || c).focus(); });
      const order = [];
      for (let k = 1; k <= 16; k++) {
        await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
        const d = await page.evaluate(active);
        order.push(d);
        if (/product-card__size/.test(d.cls) && !r.focusCell) {
          await page.evaluate(() => document.activeElement.scrollIntoView({ block: 'center' })); await settle(page, '[data-product-card]');
          r.focusCell = await page.evaluate(() => { const el = document.activeElement, c = getComputedStyle(el), b = el.getBoundingClientRect(); return { t: el.textContent.trim(), fv: el.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor + ' off ' + c.outlineOffset, shadow: c.boxShadow, bg: c.backgroundColor, color: c.color, bt: c.borderTopStyle + ' ' + c.borderTopWidth + ' ' + c.borderTopColor, rect: [b.x, b.y, b.width, b.height] }; });
          await onCell();
        }
      }
      r.order = order;
    };
    if (vp.mobile) {
      await page.emulateMedia({ forcedColors: 'active' }); await settle(page);
      r.forcedMedia = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
      r.sysColors = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'color:Canvas;background:GrayText;border:1px solid ButtonBorder'; document.body.append(d); const c = getComputedStyle(d); const o = { canvas: c.color, grayText: c.backgroundColor, buttonBorder: c.borderTopColor }; d.remove(); return o; });
      r.rest = await page.evaluate(info);
      await shot('forced-rest');
      r.axeRest = await axe(page);
      await tabLoop(async () => { await shot('forced-focus'); r.axeFocus = await axe(page); });
    } else {
      await page.mouse.move(5, 5); await settle(page);
      r.rest = await page.evaluate(info);
      r.axeRest = await axe(page);
      const bb = await card.boundingBox();
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(page, '[data-product-card]');
      r.hover = await page.evaluate(info);
      await shot('hover');
      r.axeHover = await axe(page);
      const db = await card.locator('.product-card__size--sold-out').first().boundingBox();
      await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2); await settle(page, '[data-product-card]');
      r.hoverDisabled = (await page.evaluate(info)).filter((i) => i.so);
      r.axeHoverDisabled = await axe(page);
      await page.mouse.move(5, 5); await settle(page);
      await tabLoop(async () => { await shot('focus'); r.axeTab = await axe(page); });
    }
    await browser.close();
  }
  fs.writeFileSync(outDir + '/result.json', JSON.stringify(res, null, 1));
  console.log('written');
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
