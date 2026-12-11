/**
 * PRD-08c product-card-hover Task.02a AC-A1: viền icon/halo/focus 3:1, kích thước >=24, reduced-motion, axe .product-card, forced-colors, swatch.
 * Chạy từ tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t02a-a11y.cjs <outDir> [path=/collections/all]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, path = '/collections/all'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = `[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}`;

const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
const rgb = (s) => (s.match(/rgba?\(([^)]+)\)/) || [, ''])[1].split(',').slice(0, 3).map((n) => parseFloat(n));
const LIGHT = [232, 232, 232], DARK = [63, 50, 46];

async function prep(page) {
  await page.addStyleTag({ content: HIDE }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
}
const pickCard = (page) => page.evaluate(() => {
  const cs = [...document.querySelectorAll('[data-product-card]')];
  const i = cs.findIndex((c) => c.querySelector('.product-card__icon--quick-view') && c.querySelectorAll('.product-card__zone').length >= 2);
  return i >= 0 ? i : cs.findIndex((c) => c.querySelector('.product-card__icon'));
});
const iconInfo = (card) => [...card.querySelectorAll('.product-card__icon')].map((el) => {
  const c = getComputedStyle(el), b = el.getBoundingClientRect(), svg = el.querySelector('svg');
  return { cls: el.className, w: +b.width.toFixed(1), h: +b.height.toFixed(1), x: b.x, y: b.y, bg: c.backgroundColor, color: c.color, border: c.borderTopColor, bw: c.borderTopWidth, shadow: c.boxShadow, outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, glyph: svg ? getComputedStyle(svg).width : null, op: getComputedStyle(el.parentElement.closest('.product-card__icons')).opacity };
});

(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
    await prep(page);
    const idx = await pickCard(page);
    const card = page.locator('[data-product-card]').nth(idx);
    await card.scrollIntoViewIfNeeded();
    await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), idx);
    await settle(page);
    const r = (res[vp.name] = {});
    if (!vp.mobile) {
      await page.mouse.move(5, 5); await settle(page);
      const bb = await card.boundingBox();
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(page, '[data-product-card]');
      r.hover = await card.evaluate(iconInfo);
      r.contrast = r.hover.map((i) => {
        const halo = rgb(i.shadow), border = rgb(i.border), bg = rgb(i.bg), text = rgb(i.color);
        return { cls: i.cls.slice(0, 50), halo, border, bg, haloVsLight: cr(halo, LIGHT), haloVsDark: cr(halo, DARK), borderVsHalo: cr(border, halo), borderVsBg: cr(border, bg), borderVsLight: cr(border, LIGHT), borderVsDark: cr(border, DARK), glyphVsBg: cr(text, bg) };
      });
      await page.screenshot({ path: `${outDir}/${vp.name}-hover.png`, clip: bb });
      // axe hover
      r.axeHover = (await new AxeBuilder({ page }).include('[data-product-card]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 2).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) }));
      // Tab to quick view
      await page.mouse.move(5, 5); await settle(page);
      await page.evaluate((i) => { const c = document.querySelectorAll('[data-product-card]')[i]; (c.querySelector('.product-card__zone') || c.querySelector('a')).focus(); }, idx);
      let found = null;
      for (let k = 1; k <= 8; k++) {
        await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
        const cls = await page.evaluate(() => document.activeElement.className);
        if (/product-card__icon/.test(cls)) { found = k; break; }
      }
      r.tabSteps = found;
      if (found) {
        await page.evaluate(() => document.activeElement.scrollIntoView({ block: 'center' })); await settle(page, '[data-product-card]');
        r.focus = await page.evaluate(() => {
          const el = document.activeElement, c = getComputedStyle(el), b = el.getBoundingClientRect();
          const hdr = [...document.querySelectorAll('header, .site-header, [class*="header"]')].filter((h) => ['fixed', 'sticky'].includes(getComputedStyle(h).position)).map((h) => { const hb = h.getBoundingClientRect(); return { cls: h.className.toString().slice(0, 40), top: hb.top, bottom: hb.bottom }; });
          const pts = [[b.x - 3, b.y - 3], [b.right + 3, b.y - 3], [b.x - 3, b.bottom + 3], [b.right + 3, b.bottom + 3], [b.x + b.width / 2, b.y + b.height / 2], [b.x + b.width / 2, b.y - 3]].map(([x, y]) => { const t = document.elementFromPoint(x, y); return t ? (t.className || t.tagName).toString().slice(0, 40) : null; });
          return { fv: el.matches(':focus-visible'), cls: el.className.slice(0, 60), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, shadow: c.boxShadow, bg: c.backgroundColor, rect: [b.x, b.y, b.width, b.height], hdr, pts, vh: innerHeight, iconsOpacity: getComputedStyle(el.closest('.product-card__icons')).opacity };
        });
        const f = r.focus, ol = rgb(f.outline.split(' ').slice(3).join(' ').replace(/ off.*/, ''));
        const sh = rgb(f.shadow);
        r.focusContrast = { outlineVsHalo: cr(ol, sh), outlineVsLight: cr(ol, LIGHT), outlineVsDark: cr(ol, DARK), haloVsLight: cr(sh, LIGHT), haloVsDark: cr(sh, DARK) };
        const bb2 = await card.boundingBox();
        await page.screenshot({ path: `${outDir}/${vp.name}-focus.png`, clip: bb2 });
        r.axeTab = (await new AxeBuilder({ page }).include('[data-product-card]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 2).map((n) => n.target.join(' ')) }));
      }
      // reduced motion
      await page.emulateMedia({ reducedMotion: 'reduce' }); await settle(page);
      r.reduced = await card.evaluate((c) => {
        const td = (el, pseudo) => { if (!el) return null; const s = getComputedStyle(el, pseudo); return { d: s.transitionDuration, p: s.transitionProperty }; };
        return { icons: td(c.querySelector('.product-card__icons')), icon: td(c.querySelector('.product-card__icon')), after: td(c.querySelector('.product-card__zone'), '::after'), zoneImg: td(c.querySelector('.product-card__zone-image')), zoneImg2: td(c.querySelectorAll('.product-card__zone-image')[1]) };
      });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      // forced colors
      await page.emulateMedia({ forcedColors: 'active' }); await settle(page);
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(page, '[data-product-card]');
      r.forcedIcon = await card.evaluate(iconInfo);
      await page.screenshot({ path: `${outDir}/${vp.name}-forced-hover.png`, clip: bb });
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page, '[data-product-card]');
      await page.screenshot({ path: `${outDir}/${vp.name}-forced-focus.png`, clip: await card.boundingBox() });
      await page.emulateMedia({ forcedColors: 'none' });
      // swatch
      r.swatches = await page.evaluate(() => [...document.querySelectorAll('[data-product-card] [class*="swatch"]')].filter((s) => /Pearl|Ivory/i.test(s.getAttribute('aria-label') || s.getAttribute('title') || s.textContent || s.getAttribute('data-name') || '')).slice(0, 3).map((s) => { const c = getComputedStyle(s), b = s.getBoundingClientRect(); return { tag: s.tagName, cls: s.className.toString().slice(0, 70), bg: c.backgroundColor, bgImg: c.backgroundImage.slice(0, 60), border: `${c.borderTopWidth} ${c.borderTopColor}`, shadow: c.boxShadow, rect: [b.x, b.y, b.width, b.height] }; }));
    } else {
      r.touch = await card.evaluate(iconInfo);
      await card.screenshot({ path: `${outDir}/${vp.name}-card.png` });
    }
    r.vp = vp.name;
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
