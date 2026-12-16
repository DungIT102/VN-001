/**
 * main-cart-a11y-t05.cjs — PRD-18 T05-A1 + L1: chuoi 1,5x o 320/375 khong tran, nut khong cat, axe .main-cart 0 (F1 gio 2 dong + gio rong).
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-a11y-t05.cjs [out.json]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const outFile = process.argv[2] || path.join(__dirname, '.state', 'main-cart-t05-a1.json');

const stretch = () => {
  const w = document.createTreeWalker(document.querySelector('.main-cart'), NodeFilter.SHOW_TEXT);
  const nodes = []; let n;
  while ((n = w.nextNode())) nodes.push(n);
  let c = 0;
  for (const t of nodes) {
    const p = t.parentElement;
    if (!p || /^(SCRIPT|STYLE|TEMPLATE)$/.test(p.tagName)) continue;
    const s = t.textContent.trim();
    if (!/[A-Za-zÀ-ỹ]{2}/.test(s)) continue;
    const words = s.split(/\s+/);
    const extra = words.length > 1 ? words.slice(0, Math.ceil(words.length / 2)).join(' ') : s.slice(0, Math.ceil(s.length / 2));
    t.textContent = t.textContent.replace(s, s + (words.length > 1 ? ' ' : '') + extra); c++;
  }
  return c;
};
const measure = () => {
  const root = document.documentElement;
  const res = { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, clipped: [], small: [], count: 0 };
  document.querySelectorAll('.main-cart a, .main-cart button, .main-cart input:not([type=hidden])').forEach((e) => {
    const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
    res.count++;
    const cs = getComputedStyle(e), id = e.tagName + '.' + String(e.className).slice(0, 50) + ' "' + (e.textContent || e.value || '').trim().slice(0, 30) + '"';
    const hiddenOv = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    if (e.scrollWidth > e.clientWidth + 1 && e.tagName !== 'INPUT' || (hiddenOv && e.scrollHeight > e.clientHeight + 1)) res.clipped.push({ id, sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, ov: cs.overflow });
    if (r.width < 24 || r.height < 24) res.small.push({ id, w: Math.round(r.width), h: Math.round(r.height) });
    if (r.right > root.clientWidth + 1 || r.left < -1) res.clipped.push({ id: id + ' OFFSCREEN', right: Math.round(r.right), left: Math.round(r.left) });
  });
  document.querySelectorAll('.main-cart *').forEach((e) => { if (e.getBoundingClientRect().right > root.clientWidth + 1 && !e.closest('a,button')) { (res.overflowEls = res.overflowEls || []).length < 8 && res.overflowEls.push(e.tagName + '.' + String(e.className).slice(0, 50)); } });
  return res;
};

(async () => {
  const out = { runs: {}, console: [] };
  const { browser, page } = await openPreview({ path: '/cart', viewport: { width: 320, height: 800 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  page.on('pageerror', (e) => out.console.push(String(e).slice(0, 200)));
  const run = async (label, w, empty) => {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto(origin + '/', { waitUntil: 'load' });
    if (empty) await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); else await seedCart(page, { lines: 2, qty: 1 });
    await page.goto(origin + '/cart', { waitUntil: 'load' });
    await page.locator(empty ? '.main-cart__empty-message' : '.main-cart [data-key]').first().waitFor();
    await settle(page, '.main-cart');
    const before = await page.evaluate(measure);
    const stretched = await page.evaluate(stretch);
    await settle(page, '.main-cart');
    const after = await page.evaluate(measure);
    const r = await new AxeBuilder({ page }).include('.main-cart').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    const axe = r.violations.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.map((n) => n.target.join(' ')) }));
    out.runs[label] = { width: w, stretched, before, after, axe };
    if (w === 320 && !empty) await page.screenshot({ path: path.join(__dirname, '.state', 'main-cart-t05-a1-320.png'), fullPage: true });
    if (w === 320 && empty) await page.screenshot({ path: path.join(__dirname, '.state', 'main-cart-t05-a1-320-empty.png'), fullPage: true });
  };
  try {
    await run('f1-320', 320, false);
    await run('f1-375', 375, false);
    await run('empty-320', 320, true);
    await run('empty-375', 375, true);
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
