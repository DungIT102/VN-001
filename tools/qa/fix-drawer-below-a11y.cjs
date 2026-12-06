/**
 * fix-drawer-below-a11y.cjs — FIX-06 AC-T02-04-A1: Below mở, 1440/375: axe dialog (cấp 1 + panel cấp 2), tên AX (CDP) nút Menu/mục cấp 1,
 * tương phản chữ mục + ring focus, forced-colors (ảnh + computed X/backdrop), bấm backdrop 375. Gỡ #NewsletterPopup.
 * Chạy qua wrapper: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2-both.cjs <outDir> fix-drawer-below-a11y.cjs
 * (script con nhận <outDir> <tag>; chạy cho cả sidebar để so sánh forced-colors). Ghi <outDir>/<tag>-a1.json
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [outDir, tag] = process.argv.slice(2);
const D = 'dialog[id^="MenuDrawer-"]';
const FN = () => {
  const parse = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const bg = (el) => { const st = []; let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (base.a < 1) base = over(base, { r: 255, g: 255, b: 255, a: 1 }); while (st.length) base = over(st.pop(), base); return base; };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
  window.__q = { parse, over, bg, ratio };
};
async function axeRun(page) {
  const r = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return { n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.map((n) => n.target.join(' ')).slice(0, 3) })) };
}
async function axNames(page, filter) {
  const cdp = await page.context().newCDPSession(page); await cdp.send('Accessibility.enable');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.filter((n) => !n.ignored && filter.includes(n.role && n.role.value) && n.name && n.name.value).map((n) => `${n.role.value}: "${n.name.value}"`);
}
(async () => {
  const res = { tag };
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500; const r = res['w' + w] = {};
    const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const p = o.page;
    await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],#preview-bar-iframe,#NewsletterPopup,newsletter-popup').forEach((e) => e.remove())).catch(() => {});
    await p.evaluate(FN);
    const btn = p.locator('.site-header__menu').first();
    r.style = await p.evaluate(() => document.querySelector('menu-drawer')?.dataset.style);
    r.ttVar = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--stf-tt-menu'));
    r.btnTT = await p.evaluate(() => getComputedStyle(document.querySelector('.site-header__menu')).textTransform);
    r.btnAX = await axNames(p, ['button']).then((a) => a.filter((s) => /menu/i.test(s)));
    r.btnText = await p.evaluate(() => document.querySelector('.site-header__menu').textContent.trim().replace(/\s+/g, ' '));
    await btn.click(); await p.waitForFunction((s) => document.querySelector(s).open, D); await p.waitForTimeout(800);
    r.axeL1 = await axeRun(p);
    r.axL1 = await axNames(p, ['link', 'button', 'heading']);
    r.itemsTT = await p.evaluate(() => [...document.querySelectorAll('dialog[open] .menu-drawer__link, dialog[open] .menu-drawer__summary, dialog[open] .menu-drawer__open')].filter((e) => e.getClientRects().length).slice(0, 4).map((e) => ({ t: e.textContent.trim().replace(/\s+/g, ' '), tt: getComputedStyle(e).textTransform })));
    r.panelRect = await p.evaluate((s) => { const d = document.querySelector(s); const pn = d.firstElementChild.getBoundingClientRect(); const b = d.getBoundingClientRect(); const bd = d.querySelector('.overlay-dialog__body')?.getBoundingClientRect(); return { dialog: [b.x, b.y, b.width, b.height], panel: [pn.x, pn.y, pn.width, pn.height], body: bd && [bd.x, bd.y, bd.width, bd.height], innerWidth, innerHeight }; }, D);
    r.contrast = await p.evaluate(() => {
      const q = window.__q; const d = document.querySelector('dialog[open]');
      const vis = [...d.querySelectorAll('.menu-drawer__link, .menu-drawer__summary, .menu-drawer__open')].filter((e) => e.getClientRects().length);
      const t = (label, el) => { if (!el) return { label, missing: 1 }; const cs = getComputedStyle(el); const b = q.bg(el); let fg = q.parse(cs.color); fg = fg.a < 1 ? q.over(fg, b) : fg; return { label, color: cs.color, bg: `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`, ratio: q.ratio(fg, b), tt: cs.textTransform }; };
      const x = d.querySelector('.overlay-dialog__close'); const xb = q.bg(x); const xc = q.parse(getComputedStyle(x).color);
      return [t('item1', vis[0]), t('item-last', vis[vis.length - 1]), t('panel-title', d.querySelector('.menu-drawer__panel-title') || d.querySelector('.overlay-dialog__title, h2')), { label: 'X glyph', ratio: q.ratio(xc.a < 1 ? q.over(xc, xb) : xc, xb) }];
    });
    // focus ring
    const first = p.locator(`${D} .menu-drawer__link, ${D} .menu-drawer__open`).filter({ visible: true }).first();
    await p.keyboard.press('Shift+Tab'); await first.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(150);
    r.focus = await p.evaluate(() => { const q = window.__q; const el = document.activeElement; const s = getComputedStyle(el); const b = q.bg(el.closest('.overlay-dialog__body') || el); const oc = q.parse(s.outlineColor); return { el: el.tagName + '.' + String(el.className).slice(0, 40), fv: el.matches(':focus-visible'), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} off ${s.outlineOffset}`, bg: `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`, ratio: s.outlineStyle === 'none' ? null : q.ratio(oc.a < 1 ? q.over(oc, b) : oc, b) }; });
    await p.screenshot({ path: `${outDir}/${tag}-w${w}-open.png` });
    // level 2
    const opener = p.locator(`${D} .menu-drawer__open`).filter({ visible: true }).first();
    if (await opener.count()) {
      r.openerText = (await opener.textContent()).trim().replace(/\s+/g, ' ');
      await opener.click(); await p.waitForTimeout(900);
      r.axeL2 = await axeRun(p);
      r.axL2 = await axNames(p, ['link', 'button', 'heading']);
      r.contrastL2 = await p.evaluate(() => { const q = window.__q; const d = document.querySelector('dialog[open]'); const vis = [...d.querySelectorAll('.menu-drawer__panel a, .menu-drawer__panel .menu-drawer__link')].filter((e) => e.getClientRects().length && !e.closest('[hidden]')); return vis.slice(0, 2).map((el) => { const cs = getComputedStyle(el); const b = q.bg(el); let fg = q.parse(cs.color); fg = fg.a < 1 ? q.over(fg, b) : fg; return { t: el.textContent.trim().slice(0, 30), ratio: q.ratio(fg, b), tt: cs.textTransform }; }); });
      await p.screenshot({ path: `${outDir}/${tag}-w${w}-l2.png` });
      await p.locator(`${D} .menu-drawer__back`).filter({ visible: true }).first().click().catch(() => {}); await p.waitForTimeout(600);
    }
    // forced colors
    await p.emulateMedia({ forcedColors: 'active' }); await p.waitForTimeout(300);
    r.forced = await p.evaluate((s) => { const d = document.querySelector(s); const x = d.querySelector('.overlay-dialog__close'); const xs = getComputedStyle(x); const bs = getComputedStyle(d, '::backdrop'); const ds = getComputedStyle(d); return { x: { border: `${xs.borderTopWidth} ${xs.borderTopStyle} ${xs.borderTopColor}`, color: xs.color, bg: xs.backgroundColor, outline: xs.outlineStyle }, backdrop: { bg: bs.backgroundColor, filter: bs.backdropFilter }, dialog: { border: `${ds.borderTopWidth} ${ds.borderTopStyle} ${ds.borderTopColor}`, bg: ds.backgroundColor } }; }, D);
    await p.screenshot({ path: `${outDir}/${tag}-w${w}-forced.png` });
    await p.emulateMedia({ forcedColors: 'none' });
    // backdrop click (375 only meaningful, do at both)
    if (mobile) {
      const pts = [[w - 8, h / 2], [8, h / 2], [w / 2, h - 8], [w / 2, h / 2]];
      r.backdrop = await p.evaluate(({ pts, s }) => { const d = document.querySelector(s); const pn = d.getBoundingClientRect(); return { dialogRect: [pn.x, pn.y, pn.width, pn.height], innerWidth, innerHeight, hits: pts.map(([x, y]) => { const e = document.elementFromPoint(x, y); return { x, y, el: e === d ? 'dialog' : e ? e.tagName : null, inside: !!e && d.contains(e) && e !== d }; }) }; }, { pts, s: D });
      const pt = r.backdrop.hits.find((hh) => hh.el === 'dialog' || !hh.inside);
      r.backdrop.clicked = pt || null;
      if (pt) { await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(800); }
      r.backdrop.after = await p.evaluate((s) => ({ open: document.querySelector(s).open, focusOnMenu: !!document.activeElement.closest('.site-header__menu'), active: document.activeElement.tagName + '.' + String(document.activeElement.className).slice(0, 40) }), D);
    }
    await o.browser.close();
  }
  fs.writeFileSync(`${outDir}/${tag}-a1.json`, JSON.stringify(res, null, 1)); console.log('ok');
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
