/**
 * FIX-22 AC-T02-03-A1/A2: axe site-header (3 trạng thái x 2 viewport), focus, forced-colors. Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-shadow-a11y.cjs <outDir>
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const VPS = [[1440, 900], [375, 812]];
const state = (page) => page.evaluate(() => {
  const h = document.querySelector('site-header'); const b = h.querySelector('.site-header__bar'); const cs = getComputedStyle(b);
  let A = 0; const w = h.closest('.shopify-section');
  for (let s = w && w.previousElementSibling; s; s = s.previousElementSibling) if (s.classList.contains('shopify-section')) A += s.offsetHeight;
  return { y: Math.round(scrollY), A, stuck: h.hasAttribute('data-stuck'), hidden: h.hasAttribute('data-hidden'), bb: cs.borderBottomWidth, sh: cs.boxShadow.slice(0, 60) };
});
async function scrollTo(page, y) {
  await page.evaluate((t) => scrollTo({ top: t + 400, behavior: 'instant' }), y);
  await page.waitForTimeout(150);
  const cur = await page.evaluate(() => scrollY);
  if (cur > y) await page.mouse.wheel(0, -(cur - y));
  await page.waitForFunction((t) => Math.abs(scrollY - t) < 3, y, { timeout: 3000 }).catch(() => {});
  await settle(page, 'site-header');
}
const axe = async (page) => {
  const r = await new AxeBuilder({ page }).withTags(TAGS).include('site-header').analyze();
  const sl = (a) => a.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 100)) }));
  return { violations: sl(r.violations), incomplete: sl(r.incomplete).map((v) => ({ id: v.id, n: v.nodes.length })) };
};
const focusInfo = (page) => page.evaluate(() => {
  const e = document.activeElement; if (!e) return null; const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
  return { tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 40), name: (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 30), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, off: cs.outlineOffset, bs: cs.boxShadow.slice(0, 50), top: Math.round(r.top), inH: !!e.closest('site-header') };
});
async function tabs(page, n, tag, shot) {
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); });
  await page.evaluate(() => document.querySelectorAll('[id*="shopify-pc__banner"],[id*="privacy-banner"]').forEach((e) => e.remove()));
  const seq = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab'); await settle(page, 'site-header');
    const f = await focusInfo(page); seq.push(f);
    if (shot && f && f.inH && i === shot.i) await page.screenshot({ path: path.join(out, shot.name), clip: { x: 0, y: 0, width: page.viewportSize().width, height: 200 } });
  }
  return seq;
}
(async () => {
  const res = [];
  for (const [w, h] of VPS) {
    for (const [name, p, mode] of [['i-solid-top', '/collections/all', 'top'], ['ii-solid-scrolled', '/collections/all', 'scroll'], ['iii-hero-top', '/', 'top']]) {
      const { browser, page } = await openPreview({ path: p, viewport: { width: w, height: h }, noPopup: true });
      await page.waitForSelector('site-header .site-header__bar'); await settle(page);
      let st = await state(page);
      if (mode === 'scroll') { await scrollTo(page, st.A + 200); st = await state(page); }
      const ax = await axe(page);
      await page.screenshot({ path: path.join(out, `${name}-${w}.png`), clip: { x: 0, y: 0, width: w, height: 220 } });
      const seq = await tabs(page, w > 600 ? 12 : 6, name, { i: 1, name: `focus-${name}-${w}.png` });
      const ax2 = await axe(page); // sau Tab (focus còn trên phần tử)
      res.push({ tag: `${w}/${name}`, st, ax, axAfterTab: ax2.violations.map((v) => v.id), seq: seq.filter((s) => s && s.inH) });
      await browser.close();
    }
  }
  // A2 forced colors
  for (const [w, h] of VPS) {
    const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: w, height: h }, noPopup: true });
    await page.emulateMedia({ forcedColors: 'active' });
    await page.waitForSelector('site-header .site-header__bar'); await settle(page);
    let st = await state(page); await scrollTo(page, st.A + 200); st = await state(page);
    await page.screenshot({ path: path.join(out, `forced-scrolled-${w}.png`), clip: { x: 0, y: 0, width: w, height: 260 } });
    const seq = await tabs(page, w > 600 ? 12 : 6, 'forced', { i: 1, name: `forced-focus-${w}.png` });
    const bar = await page.evaluate(() => { const b = document.querySelector('.site-header__bar'); const cs = getComputedStyle(b); return { bb: cs.borderBottom, sh: cs.boxShadow, bg: cs.backgroundColor, fc: matchMedia('(forced-colors: active)').matches }; });
    res.push({ tag: `forced/${w}`, st, bar, seq: seq.filter((s) => s && s.inH) });
    await browser.close();
  }
  for (const r of res) console.log(JSON.stringify(r));
})().catch((e) => { console.error(e); process.exit(1); });
