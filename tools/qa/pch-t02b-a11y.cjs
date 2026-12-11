/**
 * PRD-08c product-card-hover Task.02b AC-A1: ô size: tương phản chữ/viền/halo (nghỉ, hover), rect >=24, Tab, forced-colors, axe.
 * Chạy từ tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t02b-a11y.cjs <outDir> [path=/collections/all]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, path = '/collections/all'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = `[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}`;
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
const rgb = (s) => (String(s).match(/rgba?\(([^)]+)\)/) || [, '0,0,0'])[1].split(',').slice(0, 3).map((n) => parseFloat(n));
const LIGHT = [232, 232, 232], DARK = [63, 50, 46];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axe = async (page) => (await new AxeBuilder({ page }).include('[data-product-card]').withTags(TAGS).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 2).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) }));
const sizeInfo = (card) => [...card.querySelectorAll('.product-card__size')].map((el) => {
  const c = getComputedStyle(el), b = el.getBoundingClientRect();
  return { t: el.textContent, so: el.disabled, w: +b.width.toFixed(1), h: +b.height.toFixed(1), x: +b.x.toFixed(1), y: +b.y.toFixed(1), color: c.color, bg: c.backgroundColor, border: c.borderTopColor, bw: c.borderTopWidth, shadow: c.boxShadow, outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, deco: c.textDecorationLine, vis: getComputedStyle(el.closest('.product-card__sizes')).opacity + '/' + getComputedStyle(el.closest('.product-card__sizes')).visibility };
});
const contrast = (i) => { const halo = rgb(i.shadow), border = rgb(i.border), bg = rgb(i.bg), text = rgb(i.color); return { t: i.t, so: i.so, text: cr(text, bg), borderVsBg: cr(border, bg), borderVsLight: cr(border, LIGHT), borderVsDark: cr(border, DARK), haloVsLight: cr(halo, LIGHT), haloVsDark: cr(halo, DARK), borderVsHalo: cr(border, halo), colors: { text, bg, border, halo } }; };

(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    const idx = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].findIndex((c) => c.querySelector('.product-card__size--sold-out') && c.querySelector('.product-card__size:not(:disabled)')));
    const card = page.locator('[data-product-card]').nth(idx);
    await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), idx);
    await settle(page);
    const r = (res[vp.name] = { idx });
    if (!vp.mobile) {
      await page.mouse.move(5, 5); await settle(page);
      r.rest = await card.evaluate(sizeInfo);
      const bb = await card.boundingBox();
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(page, '[data-product-card]');
      r.hover = await card.evaluate(sizeInfo);
      r.hoverContrast = r.hover.map(contrast);
      // hover trực tiếp ô còn hàng đầu tiên
      const first = card.locator('.product-card__size:not(:disabled)').first();
      const fb = await first.boundingBox();
      await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2); await settle(page, '[data-product-card]');
      r.hoverCell = (await card.evaluate(sizeInfo))[0];
      r.hoverCellContrast = contrast(r.hoverCell);
      await page.screenshot({ path: `${outDir}/${vp.name}-hover.png`, clip: bb });
      r.axeHover = await axe(page);
      await page.mouse.move(5, 5); await settle(page);
      r.axeRest = await axe(page);
      // Tab
      await page.evaluate((i) => { const c = document.querySelectorAll('[data-product-card]')[i]; (c.querySelector('a') || c).focus(); }, idx);
      const order = [];
      for (let k = 1; k <= 14; k++) {
        await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
        const d = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, cls: a.className.toString().slice(0, 45), txt: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40), inCard: !!a.closest('[data-product-card]') }; });
        order.push(d);
        if (/product-card__size/.test(d.cls) && !r.focus) {
          await page.evaluate(() => document.activeElement.scrollIntoView({ block: 'center' })); await settle(page, '[data-product-card]');
          r.focus = await page.evaluate(() => {
            const el = document.activeElement, c = getComputedStyle(el), b = el.getBoundingClientRect();
            const hdr = [...document.querySelectorAll('header, .site-header')].filter((h) => ['fixed', 'sticky'].includes(getComputedStyle(h).position)).map((h) => { const hb = h.getBoundingClientRect(); return { top: hb.top, bottom: hb.bottom }; });
            const pts = [[b.x - 3, b.y - 3], [b.right + 3, b.y - 3], [b.x - 3, b.bottom + 3], [b.right + 3, b.bottom + 3], [b.x + b.width / 2, b.y + b.height / 2]].map(([x, y]) => { const t = document.elementFromPoint(x, y); return t ? (t.className || t.tagName).toString().slice(0, 40) : null; });
            return { fv: el.matches(':focus-visible'), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, shadow: c.boxShadow, bg: c.backgroundColor, color: c.color, rect: [b.x, b.y, b.width, b.height], hdr, pts, vh: innerHeight };
          });
          const ol = rgb(r.focus.outline.split(' ').slice(2).join(' ').replace(/ off.*/, ''));
          r.focusContrast = { outlineVsLight: cr(ol, LIGHT), outlineVsDark: cr(ol, DARK), outlineVsHalo: cr(ol, rgb(r.focus.shadow)), haloVsLight: cr(rgb(r.focus.shadow), LIGHT), haloVsDark: cr(rgb(r.focus.shadow), DARK) };
          await page.screenshot({ path: `${outDir}/${vp.name}-focus.png`, clip: await card.boundingBox() });
          r.axeTab = await axe(page);
          // tiếp: Tab qua ô sau + Shift+Tab, đếm số ô trong thứ tự
        }
        if (!d.inCard && k > 2) break;
      }
      r.order = order;
      // forced colors
      await page.emulateMedia({ forcedColors: 'active' }); await settle(page);
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(page, '[data-product-card]');
      r.forced = (await card.evaluate(sizeInfo)).slice(0, 8).map((i) => ({ t: i.t, so: i.so, color: i.color, bg: i.bg, border: i.border, bw: i.bw, shadow: i.shadow, deco: i.deco }));
      await page.screenshot({ path: `${outDir}/${vp.name}-forced-hover.png`, clip: await card.boundingBox() });
      await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].querySelector('.product-card__size:not(:disabled)').focus(), idx);
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
      r.forcedFocus = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return { cls: document.activeElement.className, outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` }; });
      await page.screenshot({ path: `${outDir}/${vp.name}-forced-focus.png`, clip: await card.boundingBox() });
      await page.emulateMedia({ forcedColors: 'none' });
    } else {
      r.rest = await card.evaluate(sizeInfo);
      r.restContrast = r.rest.map(contrast);
      r.axeRest = await axe(page);
      await card.screenshot({ path: `${outDir}/${vp.name}-card.png` });
      await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].querySelector('.product-card__size:not(:disabled)').focus(), idx);
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
      r.focus = await page.evaluate(() => { const el = document.activeElement, c = getComputedStyle(el), b = el.getBoundingClientRect(); return { cls: el.className.slice(0, 50), fv: el.matches(':focus-visible'), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}`, shadow: c.boxShadow, rect: [b.x, b.y, b.width, b.height] }; });
      r.axeTab = await axe(page);
      await page.screenshot({ path: `${outDir}/${vp.name}-focus.png`, clip: await card.boundingBox() });
      await page.emulateMedia({ forcedColors: 'active' }); await settle(page);
      r.forced = (await card.evaluate(sizeInfo)).map((i) => ({ t: i.t, so: i.so, color: i.color, bg: i.bg, border: i.border, bw: i.bw, deco: i.deco }));
      await page.screenshot({ path: `${outDir}/${vp.name}-forced.png`, clip: await card.boundingBox() });
      await page.emulateMedia({ forcedColors: 'none' });
    }
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(res, null, 1));
  console.log('written');
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
