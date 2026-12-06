/**
 * menu-drawer-styles-a11y.cjs — PRD-05b AC-T02-A1/A2: tương phản (scheme 1/2/3 bằng đổi class dialog), vùng chạm, ring focus, reflow, axe, cho kiểu hiện có (header-group.json).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-styles-a11y.cjs <outDir> <tag> [path=/?view=qa-menu-drawer]
 * Ghi <outDir>/<tag>.json và ảnh <tag>-focus-{open,x,back}.png, <tag>-w320-*.png.
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');

const FN = () => {
  window.__q = {
    parse: (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; },
    lum: ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); },
    over: (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 }),
    bg: (el) => { const stack = []; let e = el; while (e) { const c = window.__q.parse(getComputedStyle(e).backgroundColor); if (c.a > 0) { stack.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = stack.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (base.a < 1) base = window.__q.over(base, { r: 255, g: 255, b: 255, a: 1 }); while (stack.length) base = window.__q.over(stack.pop(), base); return base; },
    ratio: (a, b) => { const l1 = window.__q.lum(a), l2 = window.__q.lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); },
  };
};

(async () => {
  const [outDir, tag, path = '/?view=qa-menu-drawer'] = process.argv.slice(2);
  const out = { tag };
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove()));
  await page.evaluate(FN);
  const dlgSel = 'dialog[id^="MenuDrawer-"]';
  const open = async () => { await page.locator('.site-header__menu').first().click(); await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open); await page.waitForTimeout(600); };
  await open();
  out.style = await page.evaluate(() => document.querySelector('menu-drawer').dataset.style);
  out.dialogClass = await page.evaluate(() => document.querySelector('dialog[id^="MenuDrawer-"]').className);

  // ---- A1 contrast per scheme, level 1 then level 2 ----
  const contrast = () => page.evaluate(async () => {
    const q = window.__q; const d = document.querySelector('dialog[id^="MenuDrawer-"]');
    const vis = (s) => [...d.querySelectorAll(s)].filter((e) => !e.closest('[hidden]') && e.getClientRects().length);
    const rows = [];
    const orig = d.className;
    for (const n of [1, 2, 3]) {
      d.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const panelBg = q.bg(d.querySelector('.overlay-dialog__body'));
      const text = (label, el, onBg) => { if (!el) { rows.push({ scheme: n, label, missing: true }); return; } const cs = getComputedStyle(el); let fg = q.parse(cs.color); const b = onBg || q.bg(el); fg = fg.a < 1 ? q.over(fg, b) : fg; rows.push({ scheme: n, label, color: cs.color, bg: `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`, ratio: q.ratio(fg, b), need: 4.5 }); };
      text('item', vis('.menu-drawer__link, .menu-drawer__summary, .menu-drawer__open')[0]);
      text('secondary-link', vis('.menu-drawer__secondary a')[0]);
      const back = vis('.menu-drawer__back')[0];
      if (back) {
        text('back (text on back bg)', back);
        const par = back.querySelector('.menu-drawer__back-parent');
        if (par && getComputedStyle(par).position !== 'absolute') text('back-parent (on back bg)', par);
        else if (par) text('back-parent (sr-only in sidebar; on panel bg)', par, panelBg);
        const bb = q.bg(back); rows.push({ scheme: n, label: 'back pill bg vs panel bg (non-text, not sole indicator)', ratio: q.ratio(bb, panelBg), need: 3, info: true });
      }
      text('panel-title', vis('.menu-drawer__panel-title')[0]);
      const x = d.querySelector('.overlay-dialog__close'); const xs = getComputedStyle(x);
      const xbg = q.bg(x); const xfg = q.parse(xs.color);
      rows.push({ scheme: n, label: 'X glyph vs its bg', color: xs.color, bg: `rgb(${Math.round(xbg.r)},${Math.round(xbg.g)},${Math.round(xbg.b)})`, ratio: q.ratio(xfg.a < 1 ? q.over(xfg, xbg) : xfg, xbg), need: 3 });
      rows.push({ scheme: n, label: 'X circle bg vs panel bg', xBgComputed: xs.backgroundColor, ratio: q.ratio(xbg, panelBg), need: 3, info: true });
    }
    d.className = orig; return rows;
  });
  out.contrastL1 = await contrast();

  // ---- A2: rects + focus ring (level 1 and level 2) ----
  const rectInfo = () => page.evaluate(() => {
    const d = document.querySelector('dialog[id^="MenuDrawer-"]');
    const vis = (s) => [...d.querySelectorAll(s)].filter((e) => !e.closest('[hidden]') && e.getClientRects().length);
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1), x: +b.x.toFixed(1), y: +b.y.toFixed(1), outline: s.outlineWidth + ' ' + s.outlineStyle + ' off ' + s.outlineOffset, ocolor: s.outlineColor }; };
    return { x: r(d.querySelector('.overlay-dialog__close')), open: r(vis('.menu-drawer__open')[0]), back: r(vis('.menu-drawer__back')[0]), dialog: r(d), body: r(d.querySelector('.overlay-dialog__body')), header: r(d.querySelector('.overlay-dialog__header')) };
  });
  out.rectsL1 = await rectInfo();

  const focusProbe = async (name, selector, shot) => {
    const loc = page.locator(`${dlgSel} ${selector}`).filter({ visible: true }).first();
    if (!(await loc.count())) return { name, missing: true };
    await page.keyboard.press('Shift+Tab'); // ensure keyboard modality
    await loc.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
    await page.waitForTimeout(150);
    const info = await page.evaluate(({ selector }) => {
      const d = document.querySelector('dialog[id^="MenuDrawer-"]');
      const el = document.activeElement; const s = getComputedStyle(el); const b = el.getBoundingClientRect();
      const ow = parseFloat(s.outlineWidth) || 0, off = parseFloat(s.outlineOffset) || 0; const ext = s.outlineStyle === 'none' ? 0 : ow + Math.max(off, 0);
      const ringOut = { l: b.left - ext + Math.min(off, 0) * 0, t: b.top - ext, r: b.right + ext, bt: b.bottom + ext };
      // clipping ancestors: dialog (overflow hidden) and any ancestor with overflow != visible
      const clips = []; let a = el.parentElement;
      while (a && a !== document.documentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const cb = a.getBoundingClientRect(); clips.push({ cls: (a.className || a.tagName).toString().slice(0, 40), ox: cs.overflowX, oy: cs.overflowY, cut: { l: +(cb.left - ringOut.l).toFixed(1), t: +(cb.top - ringOut.t).toFixed(1), r: +(ringOut.r - cb.right).toFixed(1), b: +(ringOut.bt - cb.bottom).toFixed(1) } }); } a = a.parentElement; }
      return { tag: el.tagName + '.' + (el.className || '').toString().slice(0, 40), matchesFV: el.matches(':focus-visible'), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} off ${s.outlineOffset}`, boxShadow: s.boxShadow, rect: [b.x, b.y, b.width, b.height].map((v) => +v.toFixed(1)), clips, ext };
    }, { selector });
    const b = info.rect; const pad = 24;
    await page.screenshot({ path: `${outDir}/${tag}-focus-${shot}.png`, clip: { x: Math.max(0, b[0] - pad), y: Math.max(0, b[1] - pad), width: b[2] + 2 * pad, height: b[3] + 2 * pad } });
    return { name, ...info, shot: `${outDir}/${tag}-focus-${shot}.png` };
  };
  out.focusL1 = [await focusProbe('X', '.overlay-dialog__close', 'x'), await focusProbe('open', '.menu-drawer__open', 'open')];

  // level 2
  const opener = page.locator(`${dlgSel} .menu-drawer__open`).filter({ visible: true }).first();
  if (await opener.count()) {
    await opener.click(); await page.waitForTimeout(800);
    out.contrastL2 = await contrast();
    out.rectsL2 = await rectInfo();
    out.focusL2 = [await focusProbe('back', '.menu-drawer__back', 'back'), await focusProbe('X(L2)', '.overlay-dialog__close', 'x-l2')];
    out.axeL2 = await axeRun(page);
    await page.screenshot({ path: `${outDir}/${tag}-l2-full.png` });
    await page.locator(`${dlgSel} .menu-drawer__back`).filter({ visible: true }).first().click(); await page.waitForTimeout(600);
  }
  out.axeL1 = await axeRun(page);

  // ---- reflow ----
  out.reflow = [];
  for (const [w, h, label] of [[320, 568, '320x568'], [320, 225, '1280@400% (320x225)']]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500);
    const m = await page.evaluate(() => { const d = document.querySelector('dialog[id^="MenuDrawer-"]'); const b = d.querySelector('.overlay-dialog__body'); return { open: d.open, doc: [document.documentElement.scrollWidth, document.documentElement.clientWidth], dialog: [d.scrollWidth, d.clientWidth], body: [b.scrollWidth, b.clientWidth], dialogRect: (({ x, width }) => [x, width])(d.getBoundingClientRect()) }; });
    await page.screenshot({ path: `${outDir}/${tag}-w${w}x${h}-open.png` });
    const closed = await page.evaluate(() => { document.querySelector('dialog[id^="MenuDrawer-"]').close(); return [document.documentElement.scrollWidth, document.documentElement.clientWidth]; });
    await page.waitForTimeout(300);
    // rects of open btn at this width
    const btn = await page.evaluate(() => { const b = document.querySelector('.site-header__menu').getBoundingClientRect(); return [b.width, b.height].map((v) => +v.toFixed(1)); });
    await open().catch(() => {});
    const x = await page.evaluate(() => { const b = document.querySelector('dialog[open] .overlay-dialog__close'); const r = b && b.getBoundingClientRect(); return r && [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(1)); });
    out.reflow.push({ label, ...m, closedDoc: closed, headerMenuBtn: btn, xRect: x });
    await page.evaluate(() => { const d = document.querySelector('dialog[open]'); d && d.close(); });
  }
  fs.writeFileSync(`${outDir}/${tag}.json`, JSON.stringify(out, null, 1)); console.log('ok', `${outDir}/${tag}.json`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });

async function axeRun(page) {
  const r = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return { n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 3) })) };
}
