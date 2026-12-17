/**
 * localization-search-a11y.cjs — PRD-06b T03-04 AC-A1..A3: a11y o tim kiem quoc gia trong hop localization.
 * Chay tu tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-search-a11y.cjs <outDir>
 * Chromium. A1: ten, role=status, axe 3 trang thai, tuong phan scheme 1-4 (1440 header, 375 tu menu).
 * A2: focus khi mo, Tab/Shift+Tab sau "eur", Esc. A3: 320x640 va 320x256 tu menu (reflow, dong cuoi, chieu cao o tim). Them: forced-colors.
 * Ghi <outDir>/localization-search-a11y.json; in JSON ra stdout.
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PATH = '/?view=qa-localization';
const HDR = '.localization-form__trigger--header .localization-form__toggle';
const DRW = '.localization-form__trigger--drawer .localization-form__toggle';
const OPEN = 'dialog[id^=Localization-][open]';
const INPUT = 'dialog[id^=Localization-][open] [data-localization-search-input]';
const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });
const out = {};
const TOUCH = { isMobile: true, hasTouch: true };

const clickEl = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
const closed = (page) => page.waitForSelector(OPEN, { state: 'detached', timeout: 3000 }).then(() => page.waitForTimeout(300)).then(() => true, () => false);
async function openDialog(page, fromMenu) {
  if (fromMenu) {
    await clickEl(page, '.site-header__menu'); await page.waitForSelector('dialog.menu-drawer[open]'); await settle(page); await page.waitForTimeout(400);
    await clickEl(page, DRW);
  } else {
    const b = await page.locator(HDR).first().boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  }
  await page.waitForSelector(OPEN); await settle(page, 'dialog[id^=Localization-][open]'); await page.waitForTimeout(350);
}
const axe = async (page) => (await new AxeBuilder({ page }).withTags(TAGS).include('dialog[id^=Localization-][open]').analyze()).violations
  .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 100)) }));
const setQuery = async (page, q) => { await page.evaluate((v) => { const i = document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, q); await page.waitForTimeout(150); };
const status = (page) => page.evaluate(() => { const p = document.querySelector('dialog[id^=Localization-][open] [role=status]'); return p ? p.textContent.trim() : null; });

const CONTRAST = async () => {
  const P = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
  const L = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const O = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const BG = (el) => { const st = []; let e = el; while (e) { const c = P(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (base.a < 1) base = O(base, { r: 255, g: 255, b: 255, a: 1 }); while (st.length) base = O(st.pop(), base); return base; };
  const R = (a, b) => { const x = L(a), y = L(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const root = document.querySelector('dialog[id^=Localization-][open]'); const orig = root.className; const rows = [];
  const input = root.querySelector('[data-localization-search-input]'); const origVal = input.value;
  const status = root.querySelector('[role=status]'); const origTxt = status.textContent; status.textContent = 'Showing 3 results';
  for (const n of [1, 2, 3, 4]) {
    root.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const field = input.parentElement; const fbg = BG(field); const ibg = BG(input);
    const bc = getComputedStyle(input).borderTopColor; const bcol = P(bc);
    rows.push({ scheme: n, label: 'input border vs surround', color: bc, ratio: R(bcol.a < 1 ? O(bcol, fbg) : bcol, fbg), need: 3 });
    rows.push({ scheme: n, label: 'input border vs input bg', ratio: R(bcol.a < 1 ? O(bcol, ibg) : bcol, ibg), need: 3 });
    const sc = P(getComputedStyle(status).color); rows.push({ scheme: n, label: 'status text', color: getComputedStyle(status).color, ratio: R(sc.a < 1 ? O(sc, BG(status)) : sc, BG(status)), need: 4.5 });
    const pc = P(getComputedStyle(input, '::placeholder').color); rows.push({ scheme: n, label: 'placeholder', color: getComputedStyle(input, '::placeholder').color, ratio: R(pc.a < 1 ? O(pc, ibg) : pc, ibg), need: 4.5 });
    const tc = P(getComputedStyle(input).color); rows.push({ scheme: n, label: 'input typed text', ratio: R(tc.a < 1 ? O(tc, ibg) : tc, ibg), need: 4.5 });
  }
  root.className = orig; status.textContent = origTxt; input.value = origVal;
  return rows.map((r) => ({ ...r, ok: r.ratio >= r.need }));
};

async function a1(page, key, fromMenu) {
  const o = out[key] = {};
  await openDialog(page, fromMenu);
  o.focusAtOpen = await page.evaluate(() => { const e = document.activeElement; return (e.getAttribute('data-localization-search-input') !== null ? 'search-input' : e.className) + ' | ' + (e.getAttribute('aria-label') || e.id || ''); });
  const cdp = await page.context().newCDPSession(page);
  const ax = (await cdp.send('Accessibility.getFullAXTree')).nodes;
  o.axSearch = ax.filter((n) => !n.ignored && n.role && /searchbox|textbox/.test(n.role.value) && n.name).map((n) => ({ role: n.role.value, name: n.name.value }));
  o.axStatus = ax.filter((n) => !n.ignored && n.role && n.role.value === 'status').length;
  await cdp.detach();
  o.statusInDialog = await page.evaluate(() => !!document.querySelector('dialog[id^=Localization-][open] [role=status]'));
  o.inputH = await page.evaluate(() => document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]').getBoundingClientRect().height);
  o.states = {};
  for (const [name, q] of [['full', ''], ['viet', 'viet'], ['zzzz', 'zzzz']]) {
    await setQuery(page, q); await settle(page, 'dialog[id^=Localization-][open]');
    o.states[name] = { status: await status(page), axe: await axe(page), rows: await page.evaluate(() => document.querySelectorAll('dialog[id^=Localization-][open] [data-localization-search-item]:not([hidden])').length) };
  }
  await setQuery(page, '');
  o.statusChanges = new Set(Object.values(o.states).map((s) => s.status)).size === 3 || Object.values(o.states).map((s) => s.status);
  o.contrast = await page.evaluate(CONTRAST);
  await page.screenshot({ path: `${outDir}/${key}-a1.png` });
  await page.keyboard.press('Escape'); await closed(page);
}

const DESCRIBE = () => {
  const e = document.activeElement; const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
  const body = document.querySelector('dialog[id^=Localization-][open] .overlay-dialog__body').getBoundingClientRect();
  const sr = document.querySelector('dialog[id^=Localization-][open] .localization-form__search').getBoundingClientRect();
  const hiddenAnc = !!e.closest('[hidden]');
  const isRow = e.classList.contains('localization-form__option');
  const ow = parseFloat(cs.outlineWidth) || 0;
  return { txt: (e.textContent || e.getAttribute('aria-label') || e.className).trim().replace(/\s+/g, ' ').slice(0, 24), isRow, hiddenAnc, inDialog: !!e.closest('dialog[id^=Localization-][open]'),
    ring: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, ringOk: cs.outlineStyle !== 'none' && ow > 0,
    obscured: isRow && r.top < sr.bottom - 0.5, clippedSides: { t: r.top < body.top - 0.5, b: r.bottom > body.bottom + 0.5, l: r.left < body.left - 0.5, r: r.right > body.right + 0.5 } };
};

async function a2(page, key, fromMenu) {
  const o = out[key] = {};
  await openDialog(page, fromMenu);
  o.focusAtOpen = await page.evaluate(() => { const e = document.activeElement; return e.getAttribute('data-localization-search-input') !== null ? 'search-input' : (e.getAttribute('aria-label') || e.className); });
  await page.evaluate(() => document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]').focus());
  await page.keyboard.type('eur'); await page.waitForTimeout(200); await settle(page, 'dialog[id^=Localization-][open]');
  const visible = await page.evaluate(() => document.querySelectorAll('dialog[id^=Localization-][open] .localization-form__option:not([hidden] *)').length);
  o.visibleRows = visible; o.status = await status(page);
  const seq = [];
  for (let i = 0; i < visible + 2; i++) { await page.keyboard.press('Tab'); await settle(page, 'dialog[id^=Localization-][open]'); seq.push(await page.evaluate(DESCRIBE)); }
  o.tab = seq.map((s) => `${s.isRow ? 'row' : 'other'}:${s.txt} hid=${s.hiddenAnc} in=${s.inDialog} ring=${s.ringOk} obs=${s.obscured} clip=${JSON.stringify(s.clippedSides).replace(/"/g, '')}`);
  o.tabNoHidden = seq.every((s) => !s.hiddenAnc && s.inDialog);
  o.tabRowsRingOk = seq.filter((s) => s.isRow).every((s) => s.ringOk);
  o.tabRowsRing = (seq.find((s) => s.isRow) || {}).ring;
  o.tabRowsObscured = seq.filter((s) => s.obscured).length;
  o.tabRowsClipped = seq.filter((s) => s.isRow && Object.values(s.clippedSides).some(Boolean)).length;
  o.rowsVisited = seq.filter((s) => s.isRow).length;
  const back = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift+Tab'); await settle(page, 'dialog[id^=Localization-][open]'); back.push(await page.evaluate(DESCRIBE)); }
  o.shiftTab = back.map((s) => `${s.isRow ? 'row' : 'other'}:${s.txt} hid=${s.hiddenAnc} in=${s.inDialog} obs=${s.obscured}`);
  await page.screenshot({ path: `${outDir}/${key}-focus.png` });
  o.rowToSearchBackObscured = back.some((s) => s.obscured);
  let n = 0; while (n < 3 && await page.$(OPEN)) { await page.keyboard.press('Escape'); n++; await page.waitForTimeout(400); }
  await page.waitForTimeout(400);
  const opener = fromMenu ? DRW : HDR;
  o.esc = { presses: n, closed: !(await page.$(OPEN)), focusBack: await page.evaluate((s) => document.activeElement === document.querySelector(s), opener) };
}

async function a3(page, key) {
  const o = out[key] = {};
  await openDialog(page, true);
  o.reflow = await page.evaluate(() => { const d = document.querySelector('dialog[id^=Localization-][open]'); const b = d.querySelector('.overlay-dialog__body'); return { docScroll: document.documentElement.scrollWidth, docClient: document.documentElement.clientWidth, dlgScroll: d.scrollWidth, dlgClient: d.clientWidth, bodyScroll: b.scrollWidth, bodyClient: b.clientWidth, vw: innerWidth, vh: innerHeight }; });
  o.inputH = await page.evaluate(() => document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]').getBoundingClientRect().height);
  o.lastRow = await page.evaluate(async () => {
    const rows = [...document.querySelectorAll('dialog[id^=Localization-][open] .localization-form__option')]; const last = rows[rows.length - 1];
    last.scrollIntoView({ block: 'end' }); await new Promise((r) => setTimeout(r, 250));
    const r = last.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y); const sr = document.querySelector('dialog[id^=Localization-][open] .localization-form__search').getBoundingClientRect();
    return { rowTop: r.top, rowBottom: r.bottom, vh: innerHeight, hitIsRow: !!hit && (hit === last || last.contains(hit)), notUnderSearch: r.top >= sr.bottom - 0.5, inViewport: r.bottom <= innerHeight + 0.5, name: last.textContent.trim().replace(/\s+/g, ' ').slice(0, 20) };
  });
  o.axe = await axe(page);
  if (o.axe.length) { o.axeBefore = o.axe; await page.evaluate(() => { const r = [...document.querySelectorAll('dialog[id^=Localization-][open] .localization-form__option')]; r[Math.floor(r.length/2)].scrollIntoView({ block: 'center' }); }); await settle(page, 'dialog[id^=Localization-][open]'); o.axe = await axe(page); o.axeRelated = 'see axeBefore'; }
  await page.screenshot({ path: `${outDir}/${key}.png` });
  await page.keyboard.press('Escape'); await closed(page);
}

async function forced(page) {
  const o = out.forced = {};
  await page.emulateMedia({ forcedColors: 'active' });
  await openDialog(page, false);
  await page.evaluate(() => document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]').focus());
  await page.keyboard.type('eur'); await page.keyboard.press('Tab'); await settle(page, 'dialog[id^=Localization-][open]');
  o.input = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]')); return { border: cs.borderTopStyle + ' ' + cs.borderTopWidth + ' ' + cs.borderTopColor, bg: cs.backgroundColor, color: cs.color }; });
  o.rowFocus = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { cls: e.className, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor }; });
  await page.evaluate(() => document.querySelector('dialog[id^=Localization-][open] [data-localization-search-input]').focus());
  o.inputFocus = await page.evaluate(() => { const cs = getComputedStyle(document.activeElement); return { outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, border: cs.borderTopColor }; });
  await page.screenshot({ path: `${outDir}/forced-colors.png` });
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await closed(page);
  await page.emulateMedia({ forcedColors: 'none' });
}

(async () => {
  let cur = '';
  const run = async (name, opts, fn) => {
    cur = name; const { browser, page } = await openPreview({ path: PATH, noPopup: true, browserName: 'chromium', ...opts });
    try { await fn(page); } catch (e) { out[name + '_error'] = e.message.slice(0, 300); } finally { await browser.close(); }
  };
  await run('a1_1440', { viewport: { width: 1440, height: 900 } }, (p) => a1(p, 'a1_1440', false));
  await run('a1_375', { viewport: { width: 375, height: 800 }, contextOptions: TOUCH }, (p) => a1(p, 'a1_375', true));
  await run('a2_1440', { viewport: { width: 1440, height: 900 } }, (p) => a2(p, 'a2_1440', false));
  await run('a2_375', { viewport: { width: 375, height: 800 }, contextOptions: TOUCH }, (p) => a2(p, 'a2_375', true));
  await run('a3_320x640', { viewport: { width: 320, height: 640 }, contextOptions: TOUCH }, (p) => a3(p, 'a3_320x640'));
  await run('a3_320x256', { viewport: { width: 320, height: 256 }, contextOptions: TOUCH }, (p) => a3(p, 'a3_320x256'));
  await run('forced', { viewport: { width: 1440, height: 900 } }, forced);
  fs.writeFileSync(`${outDir}/localization-search-a11y.json`, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e.stack); process.exit(1); });
