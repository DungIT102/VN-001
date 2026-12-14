// PRD-17a T04 AC-T04-A1: axe (nghỉ/hover/focus nút zoom/slide video), tên truy cập, forced-colors, reduced-motion, ô video.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=… node qa/wrap-or-direct a11y-t04-zoom-label.cjs <thư-mục-ra>
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const dir = process.argv[2] || '.';
fs.mkdirSync(dir, { recursive: true });
const IMG = '/products/short-sequinned-strappy-dress?view=qa-main-product';
const VID = '/products/qa-video?view=qa-main-product';
const out = {};
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const clean = (page) => page.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog,#shopify-pc__banner,.shopify-pc__banner__btns,newsletter-popup,.newsletter-popup').forEach((e) => e.remove()));
async function axe(page) {
  await settle(page);
  const r = await new AxeBuilder({ page }).include('.main-product').withTags(TAGS).analyze();
  return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => ({ t: n.target.join(' '), html: n.html.slice(0, 160), msg: n.any.concat(n.all).map((a) => a.message).slice(0, 2) })) }));
}
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => { const x = L(a), y = L(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
async function center(page, sel) { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await settle(page); }
const Z = 'button.product-media__zoom';

(async () => {
  for (const w of [1440, 375]) {
    const o = (out['w' + w] = {});
    let { browser, page } = await openPreview({ path: IMG, viewport: { width: w, height: 900 } }); await clean(page);
    await center(page, Z);
    o.rest = await axe(page);
    o.name = await page.evaluate((s) => { const b = document.querySelector(s); return { aria: b.getAttribute('aria-label'), text: b.textContent.trim(), labelledby: b.getAttribute('aria-labelledby') }; }, Z);
    o.snapshotRole = await page.getByRole('button', { name: /zoom/i }).count();
    o.ariaSnap = await page.locator(Z).first().ariaSnapshot();
    // hover
    await page.hover(Z); await settle(page);
    o.hover = await axe(page);
    o.labelHover = await page.evaluate((s) => { const b = document.querySelector(s); const l = b.querySelector('.product-media__zoom-label'); const c = getComputedStyle(l), cb = getComputedStyle(b); const r = l.getBoundingClientRect(); return { opacity: c.opacity, color: c.color, btnBg: cb.backgroundColor, rect: [r.x, r.y, r.width, r.height], tr: c.transitionDuration }; }, Z);
    o.labelHover.ratio = cr(rgb(o.labelHover.color), rgb(o.labelHover.btnBg));
    await page.screenshot({ path: `${dir}/hover-${w}.png`, clip: await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.max(0, r.x - 120), y: Math.max(0, r.y - 20), width: 190, height: r.height + 40 }; }, Z) });
    await page.mouse.move(0, 0);
    // focus-visible via Tab: focus previous focusable then Tab
    await page.evaluate((s) => { const b = document.querySelector(s); const all = [...document.querySelectorAll('a[href],button,input,select,[tabindex="0"]')].filter((e) => !e.disabled && e.offsetParent !== null); const i = all.indexOf(b); if (i > 0) all[i - 1].focus(); }, Z);
    await page.keyboard.press('Tab'); await settle(page);
    o.focusInfo = await page.evaluate(() => { const a = document.activeElement; const l = a.querySelector && a.querySelector('.product-media__zoom-label'); return { cls: a.className.slice(0, 40), fv: a.matches(':focus-visible'), labelOpacity: l && getComputedStyle(l).opacity }; });
    o.focus = await axe(page);
    await page.screenshot({ path: `${dir}/focus-${w}.png`, clip: await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.max(0, r.x - 120), y: Math.max(0, r.y - 20), width: 190, height: r.height + 40 }; }, Z) });
    await browser.close();

    // video
    ({ browser, page } = await openPreview({ path: VID, viewport: { width: w, height: 900 } })); await clean(page);
    const v = (o.video = {});
    const dots = page.locator('.product-media__frame .carousel__dot--thumb');
    v.dotCount = await dots.count();
    await dots.nth(1).scrollIntoViewIfNeeded();
    await dots.nth(1).focus();
    await page.keyboard.press('Enter'); await settle(page);
    await page.waitForFunction(() => document.querySelectorAll('.product-media__frame .carousel__dot--thumb')[1]?.getAttribute('aria-current') === 'true').catch(() => {});
    v.state = await page.evaluate((s) => { const b = document.querySelector(s); const a = document.activeElement; const cur = document.querySelector('.product-media__frame .carousel__dot--thumb[aria-current="true"]'); return { mediaType: cur && cur.dataset.mediaType, zoomVisibility: getComputedStyle(b).visibility, active: a.tagName + '.' + String(a.className).slice(0, 50), activeIsDot: a === cur }; }, Z);
    await center(page, '.product-media__frame');
    v.axe = await axe(page);
    // Tab sequence: zoom must not be reached
    const seq = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); seq.push(await page.evaluate(() => { const a = document.activeElement; return a.tagName + '.' + String(a.className).slice(0, 40) + '|' + (a.getAttribute('aria-label') || '').slice(0, 30); })); }
    v.tabSeq = seq; v.zoomReached = seq.some((s) => /product-media__zoom/.test(s));
    await page.screenshot({ path: `${dir}/video-${w}.png` });
    await browser.close();
  }
  // forced-colors + reduced-motion (1440)
  {
    let { browser, page } = await openPreview({ path: IMG, viewport: { width: 1440, height: 900 } }); await clean(page);
    await page.emulateMedia({ forcedColors: 'active' }); await center(page, Z);
    const o = (out.forced = {});
    const clip = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.max(0, r.x - 120), y: Math.max(0, r.y - 20), width: 190, height: r.height + 40 }; }, Z);
    o.rest = await page.evaluate((s) => { const c = getComputedStyle(document.querySelector(s)); return { border: [c.borderStyle, c.borderWidth, c.borderColor], outline: [c.outlineStyle, c.outlineWidth], bg: c.backgroundColor, color: c.color }; }, Z);
    await page.screenshot({ path: `${dir}/forced-rest.png`, clip });
    await page.hover(Z); await settle(page); await page.screenshot({ path: `${dir}/forced-hover.png`, clip });
    o.hoverLabel = await page.evaluate((s) => { const l = document.querySelector(s + ' .product-media__zoom-label'); const c = getComputedStyle(l); return { opacity: c.opacity, color: c.color, bg: getComputedStyle(document.querySelector(s)).backgroundColor }; }, Z);
    await page.mouse.move(0, 0);
    await page.evaluate((s) => { const b = document.querySelector(s); const all = [...document.querySelectorAll('a[href],button,input,select,[tabindex="0"]')].filter((e) => !e.disabled && e.offsetParent !== null); const i = all.indexOf(b); if (i > 0) all[i - 1].focus(); }, Z);
    await page.keyboard.press('Tab'); await settle(page); await page.screenshot({ path: `${dir}/forced-focus.png`, clip });
    o.focusOutline = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return { cls: document.activeElement.className.slice(0, 30), outline: [c.outlineStyle, c.outlineWidth, c.outlineColor] }; });
    await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' }); await settle(page);
    out.reduced = await page.evaluate(() => [...document.querySelectorAll('.product-media, .product-media *')].map((e) => { const c = getComputedStyle(e); const td = c.transitionDuration.split(',').some((x) => parseFloat(x) > 0 && !/e-/.test(x) && x.trim() !== '1e-05s') ; const ad = c.animationDuration.split(',').some((x) => parseFloat(x) > 0 && x.trim() !== '1e-05s'); return (td || ad) ? { el: e.tagName + '.' + String(e.className).slice(0, 40), td: c.transitionDuration, ad: c.animationDuration } : null; }).filter(Boolean));
    out.reducedSample = await page.evaluate(() => { const l = document.querySelector('.product-media__zoom-label'); const b = document.querySelector('.product-media__zoom'); return { label: getComputedStyle(l).transitionDuration, btn: getComputedStyle(b).transitionDuration, btnAnim: getComputedStyle(b).animationDuration }; });
    await browser.close();
    ({ browser, page } = await openPreview({ path: IMG, viewport: { width: 1440, height: 900 } })); await clean(page);
    out.noRmZoomLabelTransition = await page.evaluate(() => { const l = document.querySelector('.product-media__zoom-label'); return getComputedStyle(l).transitionDuration; });
    await browser.close();
  }
  fs.writeFileSync(`${dir}/result.json`, JSON.stringify(out, null, 1));
  console.log('done');
})().catch((e) => { console.error(e); try { fs.writeFileSync(`${dir}/result-partial.json`, JSON.stringify(out, null, 1)); } catch (_) {} process.exit(1); });
