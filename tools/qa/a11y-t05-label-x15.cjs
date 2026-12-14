// PRD-17a T05 AC-T05-A1: nhãn x1,5 ở 320px, 0 cuộn ngang; axe nghỉ.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=… node <wrap.cjs> qa/a11y-t05-label-x15.cjs <thư-mục-ra>
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const dir = process.argv[2] || '.';
fs.mkdirSync(dir, { recursive: true });
const PATHS = { img: '/products/short-sequinned-strappy-dress?view=qa-main-product', vid: '/products/qa-video?view=qa-main-product' };
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const out = {};
const clean = (p) => p.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog,#shopify-pc__banner,.shopify-pc__banner__btns,newsletter-popup,.newsletter-popup').forEach((e) => e.remove()));
const measure = (p) => p.evaluate(() => {
  const mp = document.querySelector('.main-product'); const d = document.querySelector('dialog[open]');
  const pan = d && d.querySelector('.overlay-dialog__panel');
  const wide = [...document.querySelectorAll('.main-product *, dialog[open] *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > 320.5 && getComputedStyle(e).visibility !== 'hidden'; }).slice(0, 5).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' r=' + Math.round(e.getBoundingClientRect().right));
  return { docSW: document.documentElement.scrollWidth, bodySW: document.body.scrollWidth, mpSW: mp && mp.scrollWidth, mpCW: mp && mp.clientWidth, dlgSW: d && d.scrollWidth, dlgCW: d && d.clientWidth, panSW: pan && pan.scrollWidth, panCW: pan && pan.clientWidth, over320: wide };
});
const stretch = (p) => p.evaluate(() => {
  const n = []; const roots = [document.querySelector('.main-product'), ...document.querySelectorAll('dialog')];
  for (const r of roots) {
    if (!r) continue;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) { const s = t.nodeValue.trim(); if (s && !t.parentElement.closest('script,style,template,noscript') && !t.__s) { t.nodeValue = t.nodeValue + ' ' + s.slice(0, Math.ceil(s.length / 2)); t.__s = 1; n.push(s.slice(0, 30)); } }
    r.querySelectorAll('[aria-label]').forEach((e) => { if (e.__s) return; e.__s = 1; const a = e.getAttribute('aria-label'); e.setAttribute('aria-label', a + ' ' + a.slice(0, Math.ceil(a.length / 2))); });
  }
  return n;
});
async function axe(page) { await settle(page); const r = await new AxeBuilder({ page }).include('.main-product').exclude('iframe').withTags(TAGS).analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ') + ' :: ' + x.html.slice(0, 120)) })); }
(async () => {
  for (const k of Object.keys(PATHS)) {
    const o = (out[k] = {});
    const { browser, page } = await openPreview({ path: PATHS[k], viewport: { width: 320, height: 640 } }); await clean(page);
    await page.addStyleTag({ content: '.shopify-pc__banner__btns{display:none!important}' });
    await settle(page);
    o.base = await measure(page); o.axeRest = await axe(page);
    const Z = 'button.product-media__zoom';
    o.zoomExists = await page.locator(Z).count();
    o.texts = await stretch(page); await settle(page);
    o.stretchedClosed = await measure(page);
    if (o.zoomExists) {
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), Z); await settle(page);
      const vis = await page.evaluate((s) => getComputedStyle(document.querySelector(s)).visibility, Z); o.zoomVisibility = vis;
      if (vis === 'visible') {
        await page.hover(Z); await settle(page); o.hoverLabel = await page.evaluate(() => { const l = document.querySelector('.product-media__zoom-label'); const r = l.getBoundingClientRect(); return { op: getComputedStyle(l).opacity, w: Math.round(r.width), right: Math.round(r.right), left: Math.round(r.left) }; });
        o.stretchedHover = await measure(page); await page.screenshot({ path: dir + '/' + k + '-hover.png' });
        await page.mouse.move(0, 0);
        await page.focus(Z); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page);
        o.focusLabel = await page.evaluate(() => { const l = document.querySelector('.product-media__zoom-label'); const r = l.getBoundingClientRect(); return { op: getComputedStyle(l).opacity, fv: document.activeElement.matches(':focus-visible'), left: Math.round(r.left), right: Math.round(r.right) }; });
        o.stretchedFocus = await measure(page); await page.screenshot({ path: dir + '/' + k + '-focus.png' });
        await page.mouse.move(0, 0);
        const b = await page.locator(Z).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await settle(page);
        await page.waitForSelector('dialog[open]', { timeout: 4000 }).catch(() => {});
        o.dialogOpen = await page.evaluate(() => !!document.querySelector('dialog[open]'));
        if (o.dialogOpen) {
          o.dlgTexts = await stretch(page); await settle(page);
          o.stretchedDialog = await measure(page); await page.screenshot({ path: dir + '/' + k + '-dialog.png' });
          await page.keyboard.press('Escape'); await settle(page);
          o.afterClose = await measure(page);
        }
      }
    }
    await browser.close();
  }
  fs.writeFileSync(dir + '/result.json', JSON.stringify(out, null, 1)); console.log('done');
})().catch((e) => { console.error(e); try { fs.writeFileSync(dir + '/partial.json', JSON.stringify(out, null, 1)); } catch (_) {} process.exit(1); });
