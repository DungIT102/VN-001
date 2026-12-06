/**
 * localization-t02-extra.cjs — PRD-06 AC-T02-A1 bo sung: chevron (path computed) + vach ngan (nen cha) x scheme 1-4 (header, drawer),
 * header trong suot tren hero (lay mau pixel duoi nut), axe dialog 320.
 * Chay tu tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-t02-extra.cjs <outDir> [path=/?view=qa-localization]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const MEASURE = async ({ toggleSel, dividerSel, rootClosestSel }) => {
  const P = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = ({ r, g, b }) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  const O = (a, b) => ({ r: a.r * a.a + b.r * (1 - a.a), g: a.g * a.a + b.g * (1 - a.a), b: a.b * a.a + b.b * (1 - a.a), a: 1 });
  const BG = (el) => { const st = []; let e = el; while (e) { const c = P(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; while (st.length) base = O(st.pop(), base); return base; };
  const R = (a, b) => { const x = L(a), y = L(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const tg = document.querySelector(toggleSel); const root = tg.closest(rootClosestSel); const orig = root.className; const rows = [];
  for (const n of [1, 2, 3, 4]) {
    root.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const svg = tg.querySelector('.localization-form__chevron'); const shapes = [...svg.querySelectorAll('*')].map((e) => { const c = getComputedStyle(e); return e.tagName + ' stroke=' + c.stroke + ' fill=' + c.fill + ' sw=' + c.strokeWidth; }); const svgCs = getComputedStyle(svg);
    const shape = svg.querySelector('path,polyline,line,circle'); const sc = shape ? getComputedStyle(shape) : svgCs;
    const col = sc.stroke !== 'none' ? sc.stroke : (sc.fill !== 'none' ? sc.fill : sc.color);
    const bg = BG(tg); let fg = P(col); fg = fg.a < 1 ? O(fg, bg) : fg;
    const row = { scheme: n, svgColor: svgCs.color, shapes: shapes.slice(0, 3), chevronColor: col, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`, chevronRatio: R(fg, bg), need: 3 };
    if (dividerSel) { const dv = document.querySelector(dividerSel); const dbg = BG(dv.parentElement); let dc = P(getComputedStyle(dv).backgroundColor); dc = dc.a < 1 ? O(dc, dbg) : dc; row.divider = { color: getComputedStyle(dv).backgroundColor, ratio: R(dc, dbg) }; }
    const txt = getComputedStyle(tg.querySelector('.localization-form__currency, .localization-form__language-name')); let tc = P(txt.color); tc = tc.a < 1 ? O(tc, bg) : tc; row.textRatio = R(tc, bg);
    rows.push(row);
  }
  root.className = orig;
  return rows;
};

(async () => {
  const outDir = process.argv[2]; const url = process.argv[3] || '/?view=qa-localization';
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  const clean = (p) => p.evaluate(() => document.querySelectorAll('[id*=cookie],[class*=cookie],#shopify-pc__banner,#preview-bar-iframe').forEach((e) => e.remove())).catch(() => {});

  { // header + hero
    const { browser, page } = await openPreview({ path: url, viewport: { width: 1440, height: 900 } });
    await clean(page);
    out.header = await page.evaluate(MEASURE, { toggleSel: 'site-header .localization-form__toggle', dividerSel: 'site-header .localization-form__divider', rootClosestSel: '[class*="color-scheme-"]' });
    await browser.close();
  }
  { // drawer
    const { browser, page } = await openPreview({ path: url, viewport: { width: 375, height: 812 } });
    await clean(page);
    await page.locator('.site-header__menu').first().click(); await page.waitForTimeout(800);
    out.drawer = await page.evaluate(MEASURE, { toggleSel: 'menu-drawer .localization-form__toggle', dividerSel: null, rootClosestSel: 'dialog' });
    await browser.close();
  }
  { // hero transparent
    const { browser, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
    await clean(page); await page.waitForTimeout(1500);
    const info = await page.evaluate(() => { const sh = document.querySelector('site-header'); const t = document.querySelector('site-header .localization-form__toggle'); const b = t && t.getBoundingClientRect(); return { attrs: [...sh.attributes].map((a) => a.name + '=' + a.value), hasToggle: !!t, rect: b && { x: b.left, y: b.top, w: b.width, h: b.height }, color: t && getComputedStyle(document.querySelector('site-header .localization-form__trigger')).color, readyHero: !!document.querySelector('[data-transparent-header-ready]'), scrollY: window.scrollY }; });
    out.hero = info;
    if (info.rect) {
      await page.evaluate(() => { document.querySelector('site-header .localization-form__toggle').style.visibility = 'hidden'; });
      const r = info.rect; const buf = await page.screenshot({ clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
      await page.evaluate(() => { document.querySelector('site-header .localization-form__toggle').style.visibility = ''; });
      await page.screenshot({ path: outDir + '/hero-1440.png', clip: { x: 0, y: 0, width: 1440, height: 200 } });
      out.hero.pix = await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; let mn = 9, mx = -1; for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]); mn = Math.min(mn, l); mx = Math.max(mx, l); } return { lumMin: mn, lumMax: mx }; }, buf.toString('base64'));
      const cc = info.color.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const lt = 0.2126 * f(cc[0]) + 0.7152 * f(cc[1]) + 0.0722 * f(cc[2]);
      const ra = (a, b) => +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2);
      out.hero.ratios = [ra(lt, out.hero.pix.lumMin), ra(lt, out.hero.pix.lumMax)];
    }
    await browser.close();
  }
  { // axe dialog 320
    const { browser, page } = await openPreview({ path: url, viewport: { width: 320, height: 568 } });
    await clean(page);
    await page.locator('.site-header__menu').first().click(); await page.waitForTimeout(700);
    await page.locator('menu-drawer .localization-form__toggle').first().click(); await page.waitForTimeout(700);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).include('dialog.localization-dialog[open]').analyze();
    out.axe320 = r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length }));
    await browser.close();
  }
  fs.writeFileSync(outDir + '/localization-t02-extra.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e.stack); process.exit(1); });
