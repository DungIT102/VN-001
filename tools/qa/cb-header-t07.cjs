// PRD-15 collection-banner T07 AC-A3 (rev. after FIX: ready only for light-text schemes). Run (from tools/):
//   STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/cb-header-t07.cjs <outDir> [width=1440] [schemes=1,2,3,4]
// For each scheme: rewrites color_scheme in templates/collection.qa-collection-banner.json, waits for class color-scheme-N in HTML,
// reads ready flag, header data-transparent, computed header colours/bg, overlay bg/opacity; ratio on effective bg
// (transparent: overlay*alpha + image(#FFF|#000)*(1-alpha); solid: header text on header bg). Restores scheme-2 at the end.
const fs = require('fs'); const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const outDir = process.argv[2]; const W = +(process.argv[3] || 1440); const SCH = (process.argv[4] || '1,2,3,4').split(',').map(Number);
const FIX = path.resolve(__dirname, '../../templates/collection.qa-collection-banner.json');
const BASE = process.env.QA_BASE; const P = '/collections/all-dresses?view=qa-collection-banner';
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
const rgba = (s) => (s.match(/[\d.]+/g) || []).map(Number);
const mix = (o, a, i) => o.map((c, k) => c * a + i[k] * (1 - a));
const hex = (a) => '#' + a.slice(0, 3).map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
const setScheme = (n) => { const j = JSON.parse(fs.readFileSync(FIX, 'utf8')); j.sections.banner.settings.color_scheme = 'scheme-' + n; fs.writeFileSync(FIX, JSON.stringify(j, null, 2) + '\n'); };
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const rows = [];
  try {
    for (const n of SCH) {
      setScheme(n);
      const { browser, page } = await openPreview({ path: P, viewport: { width: W, height: 900 } });
      let ok = false;
      for (let t = 0; t < 12 && !ok; t++) {
        const html = await page.evaluate(() => document.querySelector('.collection-banner') && document.querySelector('.collection-banner').className);
        ok = !!html && html.includes('color-scheme-' + n);
        if (!ok) { await page.waitForTimeout(2500); await page.reload(); }
      }
      await page.waitForTimeout(800);
      await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
      await settle(page, 'body');
      const d = await page.evaluate(() => {
        const h = document.querySelector('site-header'); const bar = document.querySelector('.site-header'); const cs = (e) => getComputedStyle(e);
        const b = document.querySelector('.collection-banner'); const ov = b.querySelector('.collection-banner__overlay');
        const items = {};
        for (const [k, sel] of [['menuLabel', '.site-header__menu-label'], ['navLink', '.site-header__nav a'], ['icon', '.site-header__icon'], ['iconSvg', '.site-header__icon svg'], ['logo', '.site-header__logo a, .site-header__logo']]) {
          const e = document.querySelector(sel); if (e && e.getClientRects().length) { const c = cs(e); items[k] = { color: c.color, stroke: c.stroke }; }
        }
        return { cls: b.className.match(/color-scheme-\d+/)[0], ready: !!document.querySelector('[data-transparent-header-ready]'), transparent: (!h.hasAttribute('data-stuck') && !!document.querySelector('[data-transparent-header-ready]')), barBg: cs(bar).backgroundColor, barBgImg: cs(document.querySelector('.site-header__bar') || bar).backgroundImage, items, h1: cs(b.querySelector('h1')).color, ovBg: ov ? cs(ov).backgroundColor : null, ovOp: ov ? cs(ov).opacity : null, scrim: cs(bar).getPropertyValue('--stf-sh-overlay').trim() };
      });
      await page.screenshot({ path: path.join(outDir, `a3-${W}-scheme${n}.png`), clip: { x: 0, y: 0, width: W, height: 300 } });
      const r = { scheme: n, cls: d.cls, ready: d.ready, transparent: d.transparent, barBg: d.barBg, h1: d.h1, ov: d.ovBg + '@' + d.ovOp, items: {} };
      const cols = Object.entries(d.items).map(([k, v]) => [k, rgba(k === 'iconSvg' && v.stroke.startsWith('rgb') ? v.stroke : v.color)]);
      if (d.transparent) {
        const o = rgba(d.ovBg), a = +d.ovOp;
        for (const [nm, im] of [['#FFF', [255, 255, 255]], ['#000', [0, 0, 0]]]) { const eff = mix(o, a, im); r.items[nm] = { effBg: hex(eff) }; for (const [k, c] of cols) r.items[nm][k] = hex(c) + ' ' + ratio(c, eff); }
      } else {
        const bg = rgba(d.barBg); r.items.solid = { effBg: hex(bg) }; for (const [k, c] of cols) r.items.solid[k] = hex(c) + ' ' + ratio(c, bg);
      }
      rows.push(r);
      await browser.close();
    }
  } finally { setScheme(2); }
  fs.writeFileSync(path.join(outDir, `a3-${W}.json`), JSON.stringify(rows, null, 1));
  console.log(JSON.stringify(rows, null, 1));
})();
