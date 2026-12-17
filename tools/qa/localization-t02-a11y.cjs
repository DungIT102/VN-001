/**
 * localization-t02-a11y.cjs — PRD-06 AC-T02-A1/A2: tuong phan nut (header/drawer/dialog) x scheme 1-4 (doi class trong DOM),
 * chevron, vach ngan, vung cham, reflow 320 & 320x256 (+ ten nuoc dai thay DOM), gach chan muc dang chon, axe cum + dialog.
 * Chay tu tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-t02-a11y.cjs <outDir> [path=/?view=qa-localization]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];

const FN = () => {
  const P = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
  const L = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const O = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const BG = (el) => { const st = []; let e = el; while (e) { const c = P(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (base.a < 1) base = O(base, { r: 255, g: 255, b: 255, a: 1 }); while (st.length) base = O(st.pop(), base); return base; };
  const R = (a, b) => { const x = L(a), y = L(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const rgb = (b) => `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`;
  window.__q = { P, O, BG, R, rgb };
};

async function axeRun(page, include) {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include); else for (const e of EXC) b = b.exclude(e);
  const r = await b.analyze();
  return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) }));
}

// do mot nhom phan tu duoi mot root; moi scheme 1-4
const CONTRAST = (args) => {
  const { rootSel, items } = args;
  const q = window.__q; const rows = [];
  const first = document.querySelector(items[0].sel);
  const root = (rootSel && document.querySelector(rootSel)) || first.closest('[class*="color-scheme-"]') || first;
  const orig = root.className;
  const hadScheme = /color-scheme-\d+/.test(orig);
  return (async () => {
    for (const n of [1, 2, 3, 4]) {
      root.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const it of items) {
        const el = document.querySelector(it.sel); if (!el) { rows.push({ scheme: n, label: it.label, missing: true }); continue; }
        const cs = getComputedStyle(el); const b = q.BG(el);
        let fgStr = cs.color; if (it.kind === 'icon') { const s = cs.stroke !== 'none' ? cs.stroke : (cs.fill !== 'none' ? cs.fill : cs.color); fgStr = s.startsWith('rgb') ? s : cs.color; }
        if (it.kind === 'bgcolor') fgStr = cs.backgroundColor;
        if (it.kind === 'borderBottom') fgStr = cs.borderBottomColor;
        if (it.kind === 'borderTop') fgStr = cs.borderTopColor;
        let fg = q.P(fgStr); fg = fg.a < 1 ? q.O(fg, b) : fg;
        rows.push({ scheme: n, label: it.label, color: fgStr, bg: q.rgb(b), ratio: q.R(fg, b), need: it.need });
      }
    }
    root.className = orig;
    return { rootClass: orig, hadScheme, rootTag: root.tagName + '#' + root.id, rows };
  })();
};

(async () => {
  const outDir = process.argv[2]; const url = process.argv[3] || '/?view=qa-localization';
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  const clean = p => p.evaluate(() => document.querySelectorAll('[id*=cookie],[class*=cookie],#shopify-pc__banner,#preview-bar-iframe').forEach(e => e.remove())).catch(() => {});

  // ===== Desktop 1440
  {
    const { browser, page, status } = await openPreview({ path: url, viewport: { width: 1440, height: 900 } });
    await clean(page); await page.evaluate(FN); await page.waitForTimeout(600);
    out.status = status;
    out.headerInfo = await page.evaluate(() => { const h = document.querySelector('site-header'); const t = document.querySelector('site-header .localization-form__toggle'); const anc = []; let e = t; while (e && e !== document.documentElement) { if (/color-scheme|site-header|header/.test(e.className + e.tagName)) anc.push(e.tagName + '.' + String(e.className).slice(0, 80) + ' data=' + [...e.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join(',')); e = e.parentElement; } return { anc, hasToggle: !!t, dialogs: [...document.querySelectorAll('dialog')].map(d => d.id + ':' + d.className) }; });
    out.contrastHeader = await page.evaluate(CONTRAST, { rootSel: null, items: [
      { sel: 'site-header .localization-form__currency', label: 'header currency text', need: 4.5 },
      { sel: 'site-header .localization-form__country-name', label: 'header country name', need: 4.5 },
      { sel: 'site-header .localization-form__chevron', label: 'header chevron', kind: 'icon', need: 3 },
      { sel: 'site-header .localization-form__divider', label: 'header divider (decor)', kind: 'bgcolor', need: 3 },
    ] });
    out.rectHeader = await page.evaluate(() => { const r = (e) => { const b = e.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; }; const t = document.querySelector('site-header .localization-form__toggle'); const nb = [...document.querySelectorAll('site-header a, site-header button')].filter(e => e !== t && e.getBoundingClientRect().width).map(e => { const b = e.getBoundingClientRect(); return { cls: String(e.className).split(' ')[0], l: b.left, r: b.right }; }); return { toggle: r(t), neighbours: nb, transparent: document.querySelector('site-header')?.getAttribute('data-transparent'), solid: document.querySelector('site-header')?.getAttribute('data-stuck') }; });
    await page.screenshot({ path: outDir + '/hdr-1440.png', clip: { x: 0, y: 0, width: 1440, height: 160 } });
    out.axeCluster = await axeRun(page, '.site-header__icons');

    // transparent header: tinh tren nen anh (neu co)
    out.transparentInfo = await page.evaluate(() => { const sh = document.querySelector('site-header'); const cs = getComputedStyle(document.querySelector('site-header .localization-form__trigger')); const root = sh.closest('.shopify-section'); return { attrs: [...sh.attributes].map(a => a.name + '=' + a.value), triggerColor: cs.color, sectionBg: getComputedStyle(sh).backgroundColor, hero: !!document.querySelector('[data-transparent-header-ready]') }; });

    // dialog open
    await page.locator('site-header .localization-form__toggle').first().click();
    await page.waitForTimeout(700);
    out.dialogInfo = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const anc = []; let e = d; while (e && e !== document.documentElement) { anc.push(e.tagName + '.' + String(e.className).slice(0, 80)); e = e.parentElement; } return { id: d.id, cls: d.className, anc, options: d.querySelectorAll('.localization-form__option').length, headings: d.querySelectorAll('.localization-form__heading').length, bodyCls: d.querySelector('.localization-form')?.parentElement?.className }; });
    const dialogItems = [
      { sel: 'dialog[open] .localization-form__option-name', label: 'dialog option name', need: 4.5 },
      { sel: 'dialog[open] .localization-form__option-currency', label: 'dialog option currency (secondary)', need: 4.5 },
      { sel: 'dialog[open] .localization-form__heading', label: 'dialog heading (secondary)', need: 4.5 },
      { sel: 'dialog[open] .localization-form__item', label: 'dialog item divider border (decor)', kind: 'borderBottom', need: 3 },
    ];
    out.contrastDialog = await page.evaluate(CONTRAST, { rootSel: 'dialog[open]', items: dialogItems });
    out.dialogRects = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const o = [...d.querySelectorAll('.localization-form__option')].map(e => { const b = e.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; }); const mins = { w: Math.min(...o.map(x => x.w)), h: Math.min(...o.map(x => x.h)) }; return { count: o.length, min: mins, sample: o.slice(0, 3) }; });
    out.current = await page.evaluate(() => [...document.querySelectorAll('dialog[open] .localization-form__option[aria-current="true"]')].map(b => { const n = b.querySelector('.localization-form__option-name'); const cs = getComputedStyle(n); const other = getComputedStyle(document.querySelector('dialog[open] .localization-form__option:not([aria-current]) .localization-form__option-name')); return { text: n.textContent.trim(), deco: cs.textDecorationLine, otherDeco: other.textDecorationLine, color: cs.color, otherColor: other.color }; }));
    out.axeDialogDesktop = await axeRun(page, 'dialog[open]');
    await page.screenshot({ path: outDir + '/dialog-1440.png' });
    await browser.close();
  }

  // ===== Drawer 375: chan drawer + dialog long list
  {
    const { browser, page } = await openPreview({ path: url, viewport: { width: 375, height: 812 } });
    await clean(page); await page.evaluate(FN);
    await page.locator('.site-header__menu').first().click();
    await page.waitForTimeout(800);
    out.drawerInfo = await page.evaluate(() => { const t = document.querySelector('menu-drawer .localization-form__toggle'); const anc = []; let e = t; while (e && e !== document.documentElement) { anc.push(e.tagName + '.' + String(e.className).slice(0, 70)); e = e.parentElement; } return anc.slice(0, 8); });
    out.contrastDrawer = await page.evaluate(CONTRAST, { rootSel: null, items: [
      { sel: 'menu-drawer .localization-form__currency', label: 'drawer currency text', need: 4.5 },
      { sel: 'menu-drawer .localization-form__country-name', label: 'drawer country name', need: 4.5 },
      { sel: 'menu-drawer .localization-form__language-name', label: 'drawer language name', need: 4.5 },
      { sel: 'menu-drawer .localization-form__chevron', label: 'drawer chevron', kind: 'icon', need: 3 },
      { sel: 'menu-drawer .localization-form__trigger--drawer', label: 'drawer footer top rule (decor)', kind: 'borderTop', need: 3 },
    ] });
    out.rectDrawer = await page.evaluate(() => { const b = document.querySelector('menu-drawer .localization-form__toggle').getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; });
    await page.screenshot({ path: outDir + '/drawer-375.png' });
    await browser.close();
  }

  // ===== Reflow 320x568 va 320x256
  out.reflow = {};
  for (const [w, h] of [[320, 568], [320, 256]]) {
    const { browser, page } = await openPreview({ path: url, viewport: { width: w, height: h } });
    await clean(page);
    await page.locator('.site-header__menu').first().click(); await page.waitForTimeout(700);
    const tg = page.locator('menu-drawer .localization-form__toggle').first();
    await tg.scrollIntoViewIfNeeded().catch(() => {});
    await tg.click(); await page.waitForTimeout(700);
    const measure = () => page.evaluate(() => {
      const d = document.querySelector('dialog.localization-dialog[open]');
      const over = [...d.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > window.innerWidth + 0.5 && e.getBoundingClientRect().width).map(e => String(e.className).slice(0, 40) + ' r=' + Math.round(e.getBoundingClientRect().right));
      const scrollers = [d, ...d.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' || e.scrollWidth > e.clientWidth + 1 && e === d).map(e => (e.tagName + '.' + String(e.className).slice(0, 40)) + ' sw=' + e.scrollWidth + ' cw=' + e.clientWidth);
      const b = d.getBoundingClientRect();
      return { dialogRect: { l: b.left, r: b.right, w: b.width }, docSW: document.documentElement.scrollWidth, innerW: window.innerWidth, dialogSW: d.scrollWidth, dialogCW: d.clientWidth, overflowRight: over.slice(0, 6), scrollers: scrollers.slice(0, 6) };
    });
    const R = { normal: await measure() };
    await page.screenshot({ path: `${outDir}/reflow-${w}x${h}.png` });
    // ten nuoc dai (thay DOM)
    const LONG = 'The Democratic Republic of the Extraordinarily Long Country Name and Associated Territories Islands';
    const lg = await page.evaluate((LONG) => {
      const d = document.querySelector('dialog.localization-dialog[open]');
      const opts = [...d.querySelectorAll('.localization-form__option')]; const o = opts[0]; const n = o.querySelector('.localization-form__option-name');
      n.textContent = LONG; const cur = o.querySelector('.localization-form__option-currency');
      const nb = n.getBoundingClientRect(); const ob = o.getBoundingClientRect();
      const cs = getComputedStyle(n);
      return { optH: +ob.height.toFixed(1), optW: +ob.width.toFixed(1), nameW: +nb.width.toFixed(1), nameH: +nb.height.toFixed(1), whiteSpace: cs.whiteSpace, overflow: cs.overflow, textOverflow: cs.textOverflow, nameScrollW: n.scrollWidth, nameClientW: n.clientWidth, currRight: cur ? Math.round(cur.getBoundingClientRect().right) : null, innerW: window.innerWidth, accessibleTextFull: o.textContent.replace(/\s+/g, ' ').trim().includes(LONG), docSW: document.documentElement.scrollWidth };
    }, LONG);
    R.longName = lg; R.longMeasure = await measure();
    await page.screenshot({ path: `${outDir}/reflow-long-${w}x${h}.png` });
    out.reflow[`${w}x${h}`] = R;
    await browser.close();
  }

  fs.writeFileSync(outDir + '/localization-t02.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e.stack); process.exit(1); });
