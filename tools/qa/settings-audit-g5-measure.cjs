/**
 * settings-audit-g5-measure.cjs — FIX-32 nhóm G5 (thẻ sản phẩm): đo DOM/computed của .product-card trên /collections/all và /collections/qa-test:
 * vars :root, aspect-ratio ảnh, căn lề, vendor, số dòng tiêu đề, swatch (số, kích thước, bo, vị trí), giá/giá so sánh/khoảng giá, rating,
 * quick add/view, badge (hướng, vị trí, cỡ), hover ảnh (ảnh thứ hai/zones), Tab qua thẻ đầu, axe (1440 /collections/all).
 * Chạy từ tools/:
 *   PREVIEW_THEME_ID=<id> STORE_PASSWORD=<env> CART_VARIANT_IDS=<id> MSYS_NO_PATHCONV=1 node qa/settings-audit-g5-measure.cjs <outDir> <tag> [widths=1440,375] [axe=0|1]
 * Ghi <outDir>/<tag>.json: byViewport[w][path] = {vars, cards:[...], total, hover, tab, axe}.
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0';
const widths = (process.argv[4] || '1440,375').split(',').map(Number);
const doAxe = process.argv[5] === '1';
fs.mkdirSync(outDir, { recursive: true });
const PAGES = ['/collections/all', '/collections/qa-test'];

const MEASURE = () => {
  const root = getComputedStyle(document.documentElement);
  const vars = {};
  for (const n of ['--stf-card-image-aspect-ratio', '--stf-card-content-align', '--stf-card-swatch-width', '--stf-card-swatch-height', '--stf-card-swatch-radius']) vars[n] = root.getPropertyValue(n).trim();
  const cards = [...document.querySelectorAll('.product-card')];
  const q = (c, s) => c.querySelectorAll(s).length;
  const out = cards.slice(0, 30).map((c, i) => {
    const media = c.querySelector('.product-card__media'); const mr = media.getBoundingClientRect();
    const info = c.querySelector('.product-card__info'); const title = c.querySelector('.product-card__title-text'); const tc = getComputedStyle(title);
    const sw = c.querySelector('.product-card__swatch'); const swf = c.querySelector('.product-card__swatches');
    const swc = sw && getComputedStyle(sw); const swr = sw && sw.getBoundingClientRect(); const swfr = swf && swf.getBoundingClientRect();
    const badges = c.querySelector('.product-card__badges'); const br = badges && badges.getBoundingClientRect(); const bd = c.querySelector('.product-card__badge'); const bdc = bd && getComputedStyle(bd);
    const price = c.querySelector('.product-card__price');
    const tr = title.getBoundingClientRect();
    return {
      i, title: title.textContent.trim().slice(0, 30), titleLen: title.textContent.trim().length,
      mediaW: Math.round(mr.width), mediaH: Math.round(mr.height), mediaRatio: +(mr.width / mr.height).toFixed(3), mediaAR: getComputedStyle(media).aspectRatio, mediaStyle: media.getAttribute('style') || '',
      infoAlign: getComputedStyle(info).textAlign, titleAlign: tc.textAlign, titleJustify: getComputedStyle(c.querySelector('.product-card__price') || info).justifyContent,
      vendor: q(c, '.product-card__vendor'),
      clamp: tc.webkitLineClamp, titleH: Math.round(tr.height), titleLineH: tc.lineHeight, titleCls: c.className.match(/product-card--lines-\d/) ? c.className.match(/product-card--lines-\d/)[0] : '',
      swFieldsets: q(c, '.product-card__swatches'), swCount: q(c, '.product-card__swatch'), swMore: q(c, '.product-card__swatch-more'), swCls: swf ? swf.className : '',
      swW: swr && Math.round(swr.width * 10) / 10, swH: swr && Math.round(swr.height * 10) / 10, swRadius: swc && swc.borderRadius,
      swInMedia: swf ? media.contains(swf) : null, swRelRight: swfr ? Math.round(mr.right - swfr.right) : null, swRelTop: swfr ? Math.round(swfr.top - mr.top) : null, swRelBottom: swfr ? Math.round(swfr.top - tr.top) : null,
      price: q(c, '.product-card__price'), priceText: price ? price.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : null, compare: q(c, '.product-card__price-compare'),
      rating: q(c, '.product-card__rating'),
      quickView: q(c, '.product-card__icon--quick-view'), quickAdd: q(c, '.product-card__icon--add'), sizes: q(c, 'form.product-card__sizes'), actionDiv: q(c, '.product-card__action'),
      badgeCls: badges ? badges.className.replace('product-card__badges ', '') : null, badgeFlex: badges ? getComputedStyle(badges).flexDirection : null,
      badgeLeftOff: br ? Math.round(br.left - mr.left) : null, badgeRightOff: br ? Math.round(mr.right - br.right) : null, badgeTopOff: br ? Math.round(br.top - mr.top) : null,
      badgeFs: bdc && bdc.fontSize, badgeH: bd && Math.round(bd.getBoundingClientRect().height), badgePad: bdc && bdc.padding,
      imgs: q(c, '.product-card__image'), secondary: q(c, '.product-card__image--secondary'), zones: q(c, '.product-card__zone'), tpl: q(c, 'template'),
    };
  });
  return { vars, total: cards.length, cards: out };
};

const HOVER = async (page) => {
  // Thẻ đầu có ảnh thứ hai hoặc zones
  const idx = await page.evaluate(() => [...document.querySelectorAll('.product-card')].findIndex((c) => c.querySelector('.product-card__image--secondary') || c.querySelectorAll('.product-card__zone').length > 1));
  if (idx < 0) return { found: false };
  const card = page.locator('.product-card').nth(idx);
  await card.scrollIntoViewIfNeeded();
  const m = card.locator('.product-card__media');
  const b = await m.boundingBox();
  const probe = () => card.evaluate((c) => {
    const sec = c.querySelector('.product-card__image--secondary'); const prim = c.querySelector('.product-card__image--primary') || c.querySelector('.product-card__image');
    const imgs = [...c.querySelectorAll('.product-card__zone-image img')].map((x) => getComputedStyle(x).opacity + '/' + (getComputedStyle(x).display));
    return { secOpacity: sec ? getComputedStyle(sec).opacity : null, primOpacity: prim ? getComputedStyle(prim).opacity : null, zoneImgs: imgs, zones: c.querySelectorAll('.product-card__zone').length };
  });
  const before = await probe();
  await page.mouse.move(b.x + b.width * 0.15, b.y + b.height * 0.5); await settle(page, 'body');
  const z1 = await probe();
  await page.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.5); await settle(page, 'body');
  const z2 = await probe();
  await page.mouse.move(2, 2); await settle(page, 'body');
  return { found: true, idx, before, z1, z2 };
};

const TAB = async (page) => {
  const card = page.locator('.product-card').first();
  await card.scrollIntoViewIfNeeded();
  const list = await card.evaluate((c) => [...c.querySelectorAll('a,button,input,select,[tabindex]')].map((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { tag: e.tagName.toLowerCase(), cls: (e.className || '').toString().split(' ')[0], tabindex: e.getAttribute('tabindex'), w: Math.round(r.width), h: Math.round(r.height), vis: cs.visibility, name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) }; }));
  await card.locator('a,button,input').first().focus();
  const seq = [];
  for (let k = 0; k < 14; k++) {
    seq.push(await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const inside = !!e.closest('.product-card') && e.closest('.product-card') === document.querySelector('.product-card'); return { tag: e.tagName.toLowerCase(), cls: (e.className || '').toString().split(' ')[0], inside, w: Math.round(r.width), h: Math.round(r.height), vis: cs.visibility, name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) }; }));
    await page.keyboard.press('Tab');
  }
  return { focusables: list, seq };
};

(async () => {
  const result = { tag, date: new Date().toISOString(), byViewport: {} };
  for (const w of widths) {
    const vp = { width: w, height: w === 375 ? 812 : 900 };
    const ctx = w === 375 ? { isMobile: true, hasTouch: true } : {};
    result.byViewport[w] = {};
    for (const p of PAGES) {
      const { page, browser } = await openPreview({ path: p, viewport: vp, noPopup: true, contextOptions: ctx });
      try {
        await page.waitForLoadState('load'); await settle(page, 'body');
        await page.evaluate(() => document.fonts.ready);
        const r = await page.evaluate(MEASURE);
        if (w === 1440) r.hover = await HOVER(page);
        if (w === 1440 && p === '/collections/all') {
          r.tab = await TAB(page);
          if (doAxe) {
            await page.evaluate(() => window.scrollTo(0, 0)); await settle(page, 'body');
            const a = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).exclude('#PBarNextFrame').analyze();
            r.axe = { count: a.violations.length, items: a.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0] && v.nodes[0].target.join(' ') })) };
          }
        }
        result.byViewport[w][p] = r;
      } finally { await browser.close(); }
    }
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(result, null, 2));
  console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
