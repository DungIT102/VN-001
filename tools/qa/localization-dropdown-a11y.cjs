/**
 * localization-dropdown-a11y.cjs — PRD-06b T01-02 AC-A1 (a)-(h): a11y hop chon quoc gia mo tu nut header (scrollY 0) va nut footer.
 * Chay tu tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-dropdown-a11y.cjs <outDir>
 * Chromium 1440x900, trang ?view=qa-localization. Ghi <outDir>/localization-dropdown-a11y.json + anh; in JSON ra stdout.
 * (a) axe pham vi dialog mo; (b) ten dialog/nut mo; (c) vung cham; (d) Enter/Space/Tab/Esc/focus ring; (e) tuong phan scheme 1-4 (doi class DOM);
 * (f) header trong suot gia lap; (g) forced-colors + reduced-motion; (h) p[role=status] trong cay AX; o tim kiem hidden khong nhan Tab.
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PATH = '/?view=qa-localization';
const HDR = '.localization-form__trigger--header .localization-form__toggle';
const FTR = '.localization-form__trigger--footer .localization-form__toggle';
const OPEN = 'dialog[id^=Localization-][open]';
const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });
const out = { header: {}, footer: {}, shared: {} };

const FN = () => {
  const P = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
  const L = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const O = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const BG = (el) => { const st = []; let e = el; while (e) { const c = P(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (base.a < 1) base = O(base, { r: 255, g: 255, b: 255, a: 1 }); while (st.length) base = O(st.pop(), base); return base; };
  const R = (a, b) => { const x = L(a), y = L(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  window.__q = { P, O, BG, R };
};

const ITEMS = [
  { sel: 'dialog[open] .overlay-dialog__title', label: 'title', need: 4.5 },
  { sel: 'dialog[open] .localization-form__option-name', label: 'country name', need: 4.5 },
  { sel: 'dialog[open] .localization-form__option-currency', label: 'currency code', need: 4.5 },
  { sel: 'dialog[open] .overlay-dialog__close svg', label: 'close icon', kind: 'icon', need: 3 },
];
const CONTRAST = async (items) => {
  const q = window.__q; const root = document.querySelector('dialog[open]'); const orig = root.className; const rows = [];
  for (const n of [1, 2, 3, 4]) {
    root.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (const it of items) {
      const el = document.querySelector(it.sel); if (!el) { rows.push({ scheme: n, label: it.label, missing: true }); continue; }
      const cs = getComputedStyle(el); const b = q.BG(el);
      let s = cs.color; if (it.kind === 'icon') { const c = cs.stroke !== 'none' && cs.stroke.startsWith('rgb') ? cs.stroke : (cs.fill.startsWith('rgb') ? cs.fill : cs.color); s = c; }
      let fg = q.P(s); fg = fg.a < 1 ? q.O(fg, b) : fg;
      const ratio = q.R(fg, b); rows.push({ scheme: n, label: it.label, color: s, ratio, need: it.need, ok: ratio >= it.need });
    }
  }
  root.className = orig; return { orig, rows };
};
const axe = async (page) => (await new AxeBuilder({ page }).withTags(TAGS).include('dialog[open]').analyze()).violations
  .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 120) + ' :: ' + (n.any[0] && n.any[0].message || '')) }));
const openBy = async (page, sel) => {
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  const b = await page.locator(sel).first().boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForSelector(OPEN); await settle(page, 'dialog[open]');
};
const closed = (page) => page.waitForSelector(OPEN, { state: 'detached', timeout: 3000 }).then(() => page.waitForTimeout(300)).then(() => true, () => false);
const focusOn = (page, sel) => page.evaluate((s) => document.activeElement === document.querySelector(s), sel);
const describe = () => { const e = document.activeElement; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); const d = document.querySelector('dialog[open]').getBoundingClientRect(); const ow = parseFloat(cs.outlineWidth) || 0; const off = parseFloat(cs.outlineOffset) || 0; const ext = cs.outlineStyle === 'none' ? 0 : ow + Math.max(off, 0); return { tag: e.tagName, cls: String(e.className).slice(0, 50), txt: (e.textContent || '').trim().slice(0, 20), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} off ${cs.outlineOffset}`, inDialog: !!e.closest('dialog[open]'), clipped: r.left - ext < d.left || r.right + ext > d.right || r.top - ext < d.top || r.bottom + ext > d.bottom, boxShadow: cs.boxShadow !== 'none' }; };

async function suite(page, sel, key) {
  const o = out[key];
  await openBy(page, sel);
  o.axe = await axe(page);
  // (b)
  o.names = await page.evaluate((s) => {
    const d = document.querySelector('dialog[open]'); const t = document.querySelector(s);
    const lab = d.getAttribute('aria-labelledby'); const title = lab ? document.getElementById(lab)?.textContent.trim() : null;
    return { dialogLabelledby: lab, title, ariaLabel: d.getAttribute('aria-label'), role: d.getAttribute('role'), hasHaspopup: t.getAttribute('aria-haspopup'), btnName: t.textContent.replace(/\s+/g, ' ').trim(), endsCode: /[A-Z]{3}$/.test(t.textContent.replace(/\s+/g, ' ').trim()), hiddenSpan: t.querySelector('.visually-hidden')?.textContent.trim() };
  }, sel);
  o.names.roleLookup = await page.getByRole('dialog', { name: o.names.title || '__x' }).count();
  o.btnRoleName = await page.locator(sel).first().evaluate(async (el) => el.querySelector('.visually-hidden').textContent.trim());
  // (c)
  o.rects = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const m = (e) => { const b = e.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; }; const opts = [...d.querySelectorAll('.localization-form__option')].map(m); return { close: m(d.querySelector('.overlay-dialog__close')), rows: opts.length, minRow: { w: Math.min(...opts.map((x) => x.w)), h: Math.min(...opts.map((x) => x.h)) } }; });
  // (h) + search
  o.status = await page.evaluate(() => { const p = document.querySelector('dialog[open] p[role=status]'); return p ? { display: getComputedStyle(p).display, visibility: getComputedStyle(p).visibility, hiddenAttr: p.hidden, inHiddenAncestor: !!p.closest('[hidden]') } : null; });
  const cdp = await page.context().newCDPSession(page);
  const ax = (await cdp.send('Accessibility.getFullAXTree')).nodes;
  o.axStatus = ax.filter((n) => n.role && n.role.value === 'status' && !n.ignored).length;
  o.axStatusAny = ax.filter((n) => n.role && n.role.value === 'status').map((n) => ({ ignored: !!n.ignored, name: n.name && n.name.value }));
  o.axSearch = ax.filter((n) => !n.ignored && n.role && /searchbox|textbox|search/.test(n.role.value)).length;
  o.axDialog = ax.filter((n) => n.role && n.role.value === 'dialog' && !n.ignored).map((n) => n.name && n.name.value);
  await cdp.detach();
  // (e) contrast
  o.contrast = await page.evaluate(CONTRAST, ITEMS);
  // (d) Tab / Shift+Tab
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const seq = []; const total = (o.rects.rows || 0) + 3;
  for (let i = 0; i < total; i++) { await page.keyboard.press('Tab'); await settle(page, 'dialog[open]'); seq.push(await page.evaluate(describe)); }
  o.tabSeq = seq.map((s, i) => i + ':' + s.tag + '.' + s.cls.split(' ')[0] + ' ' + s.txt.replace(/\s+/g, ' ').slice(0, 12) + ' in=' + s.inDialog + ' ol=' + s.outline + (s.clipped ? ' CLIP' : '')); o.tabAllInDialog = seq.every((s) => s.inDialog); o.tabAnyClipped = seq.some((s) => s.clipped); o.tabNoOutline = seq.filter((s) => s.outline.startsWith('none') && !s.boxShadow).length;
  o.tabFocusedSearch = seq.some((s) => /search/.test(s.cls));
  const back = []; for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift+Tab'); back.push(await page.evaluate(describe)); }
  o.shiftTab = back.map((s) => `${s.tag}.${s.cls} in=${s.inDialog}`);
  await page.screenshot({ path: `${outDir}/${key}-focus.png` });
  // Esc va focus ve
  await page.keyboard.press('Escape'); const c1 = await closed(page);
  o.esc = { closed: c1, focusBack: await focusOn(page, sel) };
  // Enter va Space
  await page.keyboard.press('Enter'); let e1 = await page.waitForSelector(OPEN, { timeout: 2000 }).then(() => true, () => false); await settle(page, 'dialog[open]');
  const fIn = await page.evaluate(() => !!document.activeElement.closest('dialog[open]'));
  await page.keyboard.press('Escape'); await closed(page);
  await page.keyboard.press('Space'); let e2 = await page.waitForSelector(OPEN, { timeout: 2000 }).then(() => true, () => false); await settle(page, 'dialog[open]');
  const fIn2 = await page.evaluate(() => !!document.activeElement.closest('dialog[open]'));
  await page.keyboard.press('Escape'); const c2 = await closed(page);
  o.enterSpace = { enterOpens: e1, enterFocusInside: fIn, spaceOpens: e2, spaceFocusInside: fIn2, escBackAfterSpace: c2 && await focusOn(page, sel) };
  await page.screenshot({ path: `${outDir}/${key}-closed.png` });
}

(async () => {
  const { browser, page } = await openPreview({ path: PATH, browserName: 'chromium', viewport: { width: 1440, height: 900 }, noPopup: true });
  await page.locator(HDR).first().waitFor({ state: 'attached' });
  await page.evaluate(FN);
  out.shared.scrollY0 = await page.evaluate(() => scrollY);
  await suite(page, HDR, 'header');
  await page.screenshot({ path: `${outDir}/header-state.png` });
  // (f) header trong suot gia lap
  await openBy(page, HDR);
  out.shared.transparent = await page.evaluate(async () => {
    const dlg = () => document.querySelector('dialog[open]');
    const snap = () => { const c = (s) => { const e = dlg().querySelector(s); return e ? getComputedStyle(e).color : null; }; return { title: c('.overlay-dialog__title'), name: c('.localization-form__option-name'), cur: c('.localization-form__option-currency'), bg: getComputedStyle(dlg()).backgroundColor }; };
    const toggle = document.querySelector('.localization-form__trigger--header');
    const before = snap(); const tBefore = getComputedStyle(toggle).color;
    const hdr = document.querySelector('site-header'); const holders = [hdr, hdr.closest('.shopify-section'), toggle].filter(Boolean);
    const olds = holders.map((h) => h.style.getPropertyValue('--stf-scheme-text'));
    holders.forEach((h) => h.style.setProperty('--stf-scheme-text', '#ffffff'));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const after = snap(); const tAfter = getComputedStyle(toggle).color;
    holders.forEach((h, i) => olds[i] ? h.style.setProperty('--stf-scheme-text', olds[i]) : h.style.removeProperty('--stf-scheme-text'));
    return { before, after, same: JSON.stringify(before) === JSON.stringify(after), toggleBefore: tBefore, toggleAfter: tAfter, simulationEffective: tBefore !== tAfter };
  });
  await page.keyboard.press('Escape'); await closed(page);
  // (g) forced-colors
  await page.emulateMedia({ forcedColors: 'active' });
  await openBy(page, HDR);
  out.shared.forced = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const cs = getComputedStyle(d); return { borderTop: `${cs.borderTopStyle} ${cs.borderTopWidth} ${cs.borderTopColor}`, bg: cs.backgroundColor, bgOfCanvas: getComputedStyle(document.body).backgroundColor, outlineStyle: cs.outlineStyle }; });
  await page.screenshot({ path: `${outDir}/forced-colors.png` });
  await page.keyboard.press('Escape'); await closed(page);
  await page.emulateMedia({ forcedColors: 'none' });
  // reduced motion
  for (const mode of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion: mode });
    await page.evaluate(() => { window.__anim = []; });
    const b = await page.locator(HDR).first().boundingBox();
    await page.evaluate(() => { const orig = HTMLDialogElement.prototype.showModal; if (!window.__patched) { window.__patched = true; HTMLDialogElement.prototype.showModal = function () { orig.call(this); window.__anim = this.getAnimations().map((a) => ({ kind: a.constructor.name, props: (a.effect && a.effect.getKeyframes ? a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p))) : []), dur: a.effect && a.effect.getComputedTiming().duration })); }; } });
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForSelector(OPEN); await page.waitForTimeout(50);
    const anim = await page.evaluate(() => [...window.__anim, ...document.querySelector('dialog[open]').getAnimations().map((a) => ({ live: true, props: a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p))) }))]);
    out.shared['motion_' + mode] = { anim, hasTranslate: JSON.stringify(anim).match(/transform|translate|inset|margin/) ? true : false };
    await settle(page, 'dialog[open]'); await page.keyboard.press('Escape'); await closed(page);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // footer (cuoi trang)
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(400);
  await suite(page, FTR, 'footer');
  fs.writeFileSync(`${outDir}/localization-dropdown-a11y.json`, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.stack); process.exit(1); });
