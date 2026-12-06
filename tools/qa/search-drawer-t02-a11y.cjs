/**
 * search-drawer-t02-a11y.cjs - PRD-09 AC-T02-A1/A2: contrast scheme 1-7 (computed), focus ring, target size, reflow 320/search, forced-colors, axe.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t02-a11y.cjs <outDir>
 */
const fs = require('fs');
const { openPreview, STORE, safeRequest } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const OUT = process.argv[2] || '.'; fs.mkdirSync(OUT, { recursive: true });
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v).slice(0, 2500)); fs.writeFileSync(OUT + '/result.json', JSON.stringify(R, null, 1)); };
const MEASURE = () => {
  const cv = document.createElement('canvas').getContext('2d');
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const bgOf = (el) => { let e = el; while (e) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0.99) return { c, raw: getComputedStyle(e).backgroundColor }; e = e.parentElement; } return { c: [255, 255, 255, 1], raw: 'white' }; };
  const dlg = document.querySelector('#SearchDrawer-Dialog');
  const out = {};
  const item = (name, el, color, bgEl, min) => { if (!el) { out[name] = null; return; } const bg = bgOf(bgEl || el); out[name] = { fg: color, bg: bg.raw, ratio: cr(rgba(color), bg.c), min }; };
  const q = (s) => dlg.querySelector(s);
  const inp = q('#SearchDrawer-Input'); const panel = q('.overlay-dialog__panel') || dlg;
  item('text', panel, getComputedStyle(panel).color, panel, 4.5);
  item('input', inp, getComputedStyle(inp).color, inp, 4.5);
  item('placeholder', inp, getComputedStyle(inp, '::placeholder').color, inp, 4.5);
  const h = q('.search-drawer__heading'); if (h && h.offsetParent) item('emptyHeading', h, getComputedStyle(h).color, h, 4.5);
  const sel = q('.predictive-search__tab[aria-selected=true]'); const un = q('.predictive-search__tab[aria-selected=false]');
  if (sel) { item('tabSelectedText', sel, getComputedStyle(sel).color, sel, 4.5); item('tabUnderline(1.4.11)', sel, getComputedStyle(sel).textDecorationColor, sel, 3); }
  if (un) item('tabUnselected', un, getComputedStyle(un).color, un, 4.5);
  const t = q('.search-result-card__title'); const p = q('.search-result-card__price'); const body = q('.search-result-card__body');
  if (t && body) item('cardTitle', t, getComputedStyle(t).color, body, 4.5);
  if (p && body) item('cardPrice', p, getComputedStyle(p).color, body, 4.5);
  const msg = q('.predictive-search__link'); if (msg) item('link', msg, getComputedStyle(msg).color, msg, 4.5);
  return out;
};
const FOCUS = () => {
  const i = document.querySelector('#SearchDrawer-Input'); const s = getComputedStyle(i);
  return { active: document.activeElement === i, fv: i.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, offset: s.outlineOffset, boxShadow: s.boxShadow, border: s.borderTopWidth };
};
(async () => {
  const o = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  const { page, context, browser } = o; await page.waitForTimeout(800);
  const html = await (await safeRequest(context.request, 'get', STORE + '/search/suggest?q=a&section_id=predictive-search&resources%5Btype%5D=product,collection,page&resources%5Blimit%5D=8&resources%5Blimit_scope%5D=each')).text();
  const insert = (h) => page.evaluate((h) => { const d = document.createElement('div'); d.innerHTML = h; const sec = d.querySelector('#shopify-section-predictive-search') || d; document.querySelector('#SearchDrawer-Results').innerHTML = sec.innerHTML; }, h);
  await page.evaluate(() => document.querySelector('#SearchDrawer-Dialog').showModal()); await page.waitForTimeout(500);
  log('schemeClasses', await page.evaluate(() => { const d = document.querySelector('#SearchDrawer-Dialog'); return { dlg: d.className, panel: (d.querySelector('.overlay-dialog__panel') || {}).className }; }));
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  for (let k = 0; k < 6; k++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement && document.activeElement.id === 'SearchDrawer-Input')) break; }
  log('focus:input', await page.evaluate(FOCUS));
  await page.screenshot({ path: OUT + '/focus-input.png' });
  const emptyAll = {}; const resAll = {};
  const apply = (n) => page.evaluate((n) => { const d = document.querySelector('#SearchDrawer-Dialog'); const set = [d, ...d.querySelectorAll('[class*="color-scheme-"]')]; set.forEach((e) => { e.className = e.className.replace(/color-scheme-\d+/g, 'color-scheme-' + n); }); }, n);
  const focusRing = {};
  for (let n = 1; n <= 7; n++) {
    await apply(n); await page.evaluate(() => { document.querySelector('#SearchDrawer-Results').innerHTML = ''; });
    emptyAll[n] = await page.evaluate(MEASURE);
    await insert(html); await page.waitForTimeout(150);
    resAll[n] = await page.evaluate(MEASURE);
    await page.evaluate(() => document.querySelector('#SearchDrawer-Input').focus());
    focusRing[n] = await page.evaluate(() => { const i = document.querySelector('#SearchDrawer-Input'); const s = getComputedStyle(i); let bg = null, e = i; while (e) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { bg = c; break; } e = e.parentElement; } return { outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, bg }; });
  }
  const flat = {}; for (let n = 1; n <= 7; n++) { flat[n] = Object.assign({}, emptyAll[n], resAll[n]); }
  const rows = {}; Object.keys(flat[1]).forEach((k) => { rows[k] = [1, 2, 3, 4, 5, 6, 7].map((n) => (flat[n][k] ? flat[n][k].ratio : 'na')); });
  log('A1:ratios(scheme1..7)', rows);
  log('A1:fails', Object.entries(flat).flatMap(([n, m]) => Object.entries(m).filter(([, v]) => v && v.ratio < v.min).map(([k, v]) => 's' + n + ' ' + k + ' ' + v.ratio + '<' + v.min + ' fg=' + v.fg + ' bg=' + v.bg)));
  log('A1:focusRing', focusRing);
  fs.writeFileSync(OUT + '/a1-full.json', JSON.stringify({ emptyAll, resAll }, null, 1));
  await apply(1);
  log('A2:targets', await page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Dialog button, #SearchDrawer-Dialog [role=tab], #SearchDrawer-Dialog a, #SearchDrawer-Dialog input')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return (e.className || e.tagName).toString().slice(0, 40) + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1); })));
  log('axe:dialog+results', (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('#SearchDrawer-Dialog').analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ')) })));
  await page.emulateMedia({ forcedColors: 'active' });
  log('forced', await page.evaluate(() => [...document.querySelectorAll('.predictive-search__tab')].map((t) => { const s = getComputedStyle(t); return t.getAttribute('aria-selected') + ' deco=' + s.textDecorationLine + ' ' + s.textDecorationColor + ' color=' + s.color; })));
  await page.screenshot({ path: OUT + '/forced.png' });
  await page.evaluate(() => document.querySelector('#SearchDrawer-Input').focus());
  log('forced:focus', await page.evaluate(() => { const s = getComputedStyle(document.querySelector('#SearchDrawer-Input')); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor; }));
  await page.emulateMedia({ forcedColors: 'none' });
  const ov = () => page.evaluate(() => ({ iw: innerWidth, doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, dlg: (() => { const d = document.querySelector('#SearchDrawer-Dialog'); return d.scrollWidth + '/' + d.clientWidth; })(), res: (() => { const d = document.querySelector('#SearchDrawer-Results'); return d.scrollWidth + '/' + d.clientWidth; })(), wide: [...document.querySelectorAll('#SearchDrawer-Dialog *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).slice(0, 5).map((e) => e.className) }));
  await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(300);
  log('reflow:drawer:320', await ov());
  await page.screenshot({ path: OUT + '/drawer-320.png' });
  await page.evaluate(() => document.querySelector('#SearchDrawer-Dialog').close());
  await page.goto(STORE + '/search?q=a', { waitUntil: 'load' }); await page.waitForTimeout(900);
  log('reflow:/search:320', await page.evaluate(() => ({ iw: innerWidth, doc: document.documentElement.scrollWidth, body: document.body.scrollWidth })));
  await page.screenshot({ path: OUT + '/search-320.png' });
  log('search:focus', await page.evaluate(() => { const i = document.querySelector('main input[type=search], main input[name=q]'); if (!i) return 'no input'; i.focus(); const s = getComputedStyle(i); return { outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, border: s.borderTopWidth + ' ' + s.borderTopColor }; }));
  await page.setViewportSize({ width: 1280, height: 800 });
  log('axe:/search', (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('#preview-bar-iframe').analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ')) })));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
