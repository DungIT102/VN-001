/**
 * collection-facets-contrast.cjs — PRD-22 AC-T02-A1: thanh cong cu, menu sap xep, bang loc, chip (section main-collection).
 * Chay tu tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/collection-facets-contrast.cjs <part>
 * <part>: contrast (scheme 1,2: chu >= 4.5, non-text >= 3; hover, checked, focus-visible qua Tab) |
 *         extra (switch tat, o disabled; chi ghi so) | layout (chieu cao link sap xep/chip 1440+375; cuon ngang 320) |
 *         forced (forced-colors sang/toi, anh) | behaviour (autofocus menu sap xep; tat loc o 375)
 * QA_BREAK=1: tiem CSS loi (doi chung am), contrast va layout phai ma thoat 1; ghi ra thu muc con break/.
 * Ra: tools/qa/.state/prd-22/a11y/<part>.json + anh. Ma thoat 1 = co ve truot (contrast, layout), 2 = khong khop phan tu nao.
 * Fixture: /collections/all (bang loc), ?view=qa-facets-off. Scheme doi bang class tren section va 2 dialog.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, QA_BASE, STORE } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const OUT = path.join(__dirname, '.state', 'prd-22', 'a11y', process.env.QA_BREAK ? 'break' : '.');
const BASE = '/collections/all';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const ROOT = 'collection-facets';
const DRAWER = 'dialog[id^="FacetDrawer-"]';
const SORT = 'dialog[id^="FacetSort-"]';

// doi chung am (QA_BREAK=1): tiem loi de thay ca kiem FAIL (contrast, layout)
const BREAK = 'collection-facets *{--stf-input-border:#dddddd !important}.main-collection__chip{min-height:30px !important}.facet-filters__price-hint{color:#aaaaaa !important}.main-collection__selection{min-width:400px !important}.sn-facet-sort__link:focus-visible{outline:none !important}';

const LIB = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const P = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  const L = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const O = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const BG = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const c = P(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } } let base = { r: 255, g: 255, b: 255, a: 1 }; while (st.length) base = O(st.pop(), base); return base; };
  const R = (fg, bg) => { const f = fg.a < 1 ? O(fg, bg) : fg; const x = L(f), y = L(bg); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') + (c.a < 1 ? '/' + c.a.toFixed(2) : '');
  const name = (e) => e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ')[0] + (e.type ? '[' + e.type + ']' : '');
  const shown = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !e.closest('.visually-hidden') && !(e.closest('details:not([open])') && !e.closest('summary')); };
  window.__q = { P, O, BG, R, hex, name, shown };
};

// moi nut chu hien ra trong scope: ti le chu/nen, gop theo (class, mau, nen)
const TEXT = (scope) => {
  const q = window.__q; const root = document.querySelector(scope); const rows = {};
  for (const el of [root, ...root.querySelectorAll('*')]) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const ph = el.matches('input[placeholder]') && !el.value;
    if ((!own && !ph) || !q.shown(el)) continue;
    const s = getComputedStyle(el, ph ? '::placeholder' : null);
    const bg = q.BG(el); const fg = q.P(s.color);
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    fg.a *= op * (ph ? +s.opacity : 1);
    const dis = el.matches(':disabled') || !!(el.previousElementSibling && el.previousElementSibling.matches('input:disabled'));
    const key = [q.name(el), q.hex(fg), q.hex(bg), ph, dis].join('|');
    if (!rows[key]) rows[key] = { el: q.name(el) + (ph ? '::placeholder' : ''), text: (ph ? el.placeholder : el.textContent).trim().replace(/\s+/g, ' ').slice(0, 30), fg: q.hex(fg), bg: q.hex(bg), ratio: q.R(fg, bg), size: s.fontSize, weight: s.fontWeight, disabled: dis, n: 0 };
    rows[key].n++;
  }
  return Object.values(rows);
};

// non-text: moi muc {label, sel, prop, pseudo, against: 'parent'|'self'}
const NONTEXT = (items) => {
  const q = window.__q; const rows = [];
  for (const it of items) {
    const el = [...document.querySelectorAll(it.sel)].find((e) => q.shown(e) || it.hidden);
    if (!el) { rows.push({ label: it.label, missing: true }); continue; }
    const s = getComputedStyle(el, it.pseudo || null);
    const raw = it.prop.startsWith('--') ? s.getPropertyValue(it.prop).trim() : s[it.prop];
    const bg = it.against === 'self' ? q.BG(el) : q.BG(el.parentElement);
    const fg = q.P(raw);
    rows.push({ label: it.label, color: q.hex(fg), bg: q.hex(bg), ratio: q.R(fg, bg), extra: it.extra ? s[it.extra] : undefined });
  }
  return rows;
};

const FOCUS = () => {
  const q = window.__q; const e = document.activeElement;
  if (!e || e === document.body) return null;
  const s = getComputedStyle(e); const off = parseFloat(s.outlineOffset);
  const bg = off < 0 ? q.BG(e) : q.BG(e.parentElement);
  const r = e.getBoundingClientRect();
  return { el: q.name(e), text: (e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 24), id: e.id, inScope: !!e.closest('collection-facets'), fv: e.matches(':focus-visible'), style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset, color: q.hex(q.P(s.outlineColor)), bg: q.hex(bg), ratio: q.R(q.P(s.outlineColor), bg), h: +r.height.toFixed(1) };
};

async function open(viewport, extra = {}, url = BASE) {
  const o = await openPreview({ path: url, viewport, contextOptions: extra });
  await o.page.evaluate(LIB); await settle(o.page);
  return o;
}
async function go(page, url) { await safeGoto(page, (QA_BASE || STORE) + url, { waitUntil: 'load' }); if (process.env.QA_BREAK) await page.addStyleTag({ content: BREAK }); await page.evaluate(LIB); await settle(page); }

// URL co bo loc dang bat: lay tu chinh cac o cua form (1 o option, availability, gia)
async function activeUrl(page) {
  return page.evaluate((base) => {
    const boxes = [...document.querySelectorAll('.facet-filters__input:not([disabled])')];
    const pick = [boxes.find((b) => b.name.includes('availability')), boxes.find((b) => !b.name.includes('availability'))].filter(Boolean);
    const p = new URLSearchParams(); pick.forEach((b) => p.append(b.name, b.value)); p.set('filter.v.price.gte', '1');
    return base + '?' + p.toString();
  }, BASE);
}
const openGroups = (page) => page.evaluate(() => document.querySelectorAll('.facet-filters__group').forEach((d) => (d.open = true)));
async function openDialog(page, kind) {
  await page.locator(kind === 'sort' ? '.main-collection__sort-button' : '.main-collection__filter-button').click();
  await settle(page);
}
async function closeDialog(page) { await page.keyboard.press('Escape'); await settle(page); }
const setScheme = async (page, n) => {
  const c = await page.evaluate((n) => [...document.querySelectorAll('collection-facets, dialog[id^="Facet"]')].map((e) => { const before = (e.className.match(/color-scheme-\S+/) || [''])[0]; e.className = e.className.replace(/color-scheme-\S+/, 'color-scheme-' + n); return e.tagName + ' ' + before; }), n);
  await page.waitForTimeout(450); await settle(page); return c;
};
const axe = async (page, include) => (await new AxeBuilder({ page }).withTags(TAGS).include(include).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 6) }));
async function tabs(page, max) {
  const seen = []; const keys = new Set();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab'); await settle(page);
    const f = await page.evaluate(FOCUS); if (!f) continue;
    const k = f.el + f.id + f.text; if (keys.has(k)) { if (seen.length > 2 && f.inScope) break; continue; }
    keys.add(k); seen.push(f);
  }
  return seen;
}
// gop focus theo loai phan tu + mau
const group = (list) => Object.values(list.reduce((m, f) => { const k = [f.el, f.color, f.bg, f.style, f.offset, f.fv].join(); (m[k] = m[k] || { ...f, n: 0 }).n++; return m; }, {}));

async function contrast() {
  const { browser, page } = await open({ width: 1440, height: 900 });
  const out = { natural: null, schemes: {} };
  const url = await activeUrl(page); out.url = url; await go(page, url);
  for (const n of [1, 2]) {
    const r = (out.schemes[n] = { text: {}, nontext: {}, focus: {}, axe: {} });
    await go(page, url);
    const before = await setScheme(page, n); out.natural = out.natural || before;
    await page.mouse.move(1, 1);
    // toolbar
    r.text.toolbar = await page.evaluate(TEXT, '.main-collection__toolbar');
    r.nontext.toolbar = await page.evaluate(NONTEXT, [
      { label: 'filter icon', sel: '.main-collection__filter-icon', prop: 'color' },
      { label: 'sort chevron', sel: '.main-collection__sort-icon', prop: 'color' },
      { label: 'size icon unchecked', sel: '.main-collection__size-option:not(:has(:checked))', prop: 'color' },
      { label: 'size icon checked', sel: '.main-collection__size-option:has(:checked)', prop: 'color' },
      { label: 'badge fill', sel: '.main-collection__filter-selected', prop: 'backgroundColor' },
      { label: 'control divider (decor)', sel: '.main-collection__size', prop: 'borderInlineStartColor' },
    ]);
    r.axe.toolbar = await axe(page, '.main-collection__toolbar');
    for (const s of ['.main-collection__filter-button', '.main-collection__sort-button']) {
      await page.locator(s).hover(); await settle(page);
      r.text['hover ' + s] = await page.evaluate(TEXT, s);
    }
    await page.mouse.move(1, 1);
    await page.locator('.main-collection__size-option:not(:has(:checked))').hover(); await settle(page);
    r.nontext.sizeHover = await page.evaluate(NONTEXT, [{ label: 'size icon hover', sel: '.main-collection__size-option:hover', prop: 'color' }]);
    await page.mouse.move(1, 1);
    // focus toolbar
    await page.evaluate(() => { const t = document.querySelector('.main-collection__toolbar'); t.scrollIntoView({ block: 'center' }); const s = document.createElement('span'); s.tabIndex = -1; s.id = 'qa-anchor'; t.before(s); s.focus({ preventScroll: true }); });
    const tf = [];
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); await settle(page); const f = await page.evaluate(FOCUS); if (f) tf.push(f); if (i === 1) await page.screenshot({ path: `${OUT}/s${n}-toolbar-focus.png`, clip: await clipOf(page, '.main-collection__toolbar') }); }
    r.focus.toolbar = tf;
    // drawer
    await openDialog(page, 'filter'); await openGroups(page); await page.mouse.move(1, 1); await settle(page);
    r.text.drawer = await page.evaluate(TEXT, DRAWER);
    const box = [
      { label: 'checkbox unchecked border vs drawer bg', sel: '.facet-filters__input[type=checkbox]:not(:checked):not(:disabled):not(.facet-filters__input--switch)', prop: 'borderTopColor' },
      { label: 'checkbox unchecked border vs own fill', sel: '.facet-filters__input:not(:checked):not(:disabled):not(.facet-filters__input--switch)', prop: 'borderTopColor', against: 'self' },
      { label: 'checkbox checked fill vs drawer bg', sel: '.facet-filters__input:checked:not(.facet-filters__input--switch)', prop: 'backgroundColor' },
      { label: 'tick vs checked fill', sel: '.facet-filters__input:checked:not(.facet-filters__input--switch)', prop: 'backgroundColor', pseudo: '::before', against: 'self', extra: 'transform' },
      { label: 'switch off border', sel: '.facet-filters__input--switch:not(:checked)', prop: 'borderTopColor', hidden: false },
      { label: 'switch off knob', sel: '.facet-filters__input--switch:not(:checked)', prop: 'backgroundColor', pseudo: '::before', against: 'self' },
      { label: 'switch on fill', sel: '.facet-filters__input--switch:checked', prop: 'backgroundColor' },
      { label: 'switch on knob vs fill', sel: '.facet-filters__input--switch:checked', prop: 'backgroundColor', pseudo: '::before', against: 'self' },
      { label: 'disabled checkbox border (ghi so)', sel: '.facet-filters__input:disabled', prop: 'borderTopColor' },
      { label: 'swatch border', sel: '.facet-filters__swatch', prop: 'borderTopColor' },
      { label: 'price input border vs drawer bg', sel: '.facet-filters__price-input', prop: 'borderTopColor' },
      { label: 'price input border vs own fill', sel: '.facet-filters__price-input', prop: 'borderTopColor', against: 'self' },
      { label: 'summary +/- mark', sel: '.facet-filters__summary', prop: 'backgroundColor', pseudo: '::after' },
      { label: 'range fill (--stf-scheme-text)', sel: '.facet-filters__range-input', prop: '--stf-scheme-text' },
      { label: 'range track (--stf-input-border)', sel: '.facet-filters__range-input', prop: '--stf-input-border' },
      { label: 'apply button fill vs footer', sel: '.main-collection__apply', prop: 'backgroundColor' },
      { label: 'close icon vs circle', sel: DRAWER + ' .overlay-dialog__close', prop: 'color', against: 'self' },
    ];
    r.nontext.drawer = await page.evaluate(NONTEXT, box);
    r.axe.drawer = await axe(page, DRAWER);
    await page.screenshot({ path: `${OUT}/s${n}-drawer.png` });
    for (const [k, s] of Object.entries({ chip: '.main-collection__chip', clear: '.main-collection__active-clear', summary: '.facet-filters__summary', label: '.facet-filters__label', apply: '.main-collection__apply', box: '.facet-filters__input:not(:checked):not(:disabled)', boxChecked: '.facet-filters__input:checked', close: DRAWER + ' .overlay-dialog__close' })) {
      const l = page.locator(s).first(); if (!(await l.count())) { r.text['hover ' + k] = 'MISSING'; continue; }
      await l.scrollIntoViewIfNeeded(); await l.hover(); await settle(page);
      if (['chip', 'clear', 'summary', 'label', 'apply'].includes(k)) r.text['hover ' + k] = await page.evaluate(TEXT, s);
      if (k === 'chip') r.nontext.chipHover = await page.evaluate(NONTEXT, [{ label: 'chip hover border', sel: '.main-collection__chip:hover', prop: 'borderTopColor' }]);
      if (k === 'box') r.nontext.boxHover = await page.evaluate(NONTEXT, [{ label: 'checkbox hover border', sel: '.facet-filters__input:hover', prop: 'borderTopColor' }]);
      if (k === 'boxChecked') r.nontext.checkedHover = await page.evaluate(NONTEXT, [{ label: 'checked hover fill', sel: '.facet-filters__input:hover', prop: 'backgroundColor' }]);
      if (k === 'close') r.nontext.closeHover = await page.evaluate(NONTEXT, [{ label: 'close hover icon vs circle', sel: DRAWER + ' .overlay-dialog__close:hover', prop: 'color', against: 'self' }]);
    }
    await page.mouse.move(1, 1);
    const df = await tabs(page, 70); r.focus.drawer = group(df); r.focus.drawerStops = df.length;
    for (const [k, s] of [['box', '.facet-filters__input:checked'], ['range', '.facet-filters__range-input'], ['chip', '.main-collection__chip']]) {
      const l = page.locator(s).first(); if (!(await l.count())) continue;
      await l.evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.focus({ focusVisible: true }); });
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page);
      await page.screenshot({ path: `${OUT}/s${n}-focus-${k}.png` });
    }
    await closeDialog(page);
    // sort
    await page.locator('.main-collection__sort-button').focus(); await page.keyboard.press('Enter'); await settle(page); await page.mouse.move(1, 1);
    r.text.sort = await page.evaluate(TEXT, SORT);
    r.nontext.sort = await page.evaluate(NONTEXT, [
      { label: 'current check icon', sel: '.sn-facet-sort__link[aria-current=true] .sn-facet-sort__icon', prop: 'color' },
      { label: 'menu border (decor)', sel: SORT, prop: 'borderTopColor', against: 'self' },
    ]);
    r.axe.sort = await axe(page, SORT);
    r.focus.sortInitial = await page.evaluate(FOCUS);
    await page.screenshot({ path: `${OUT}/s${n}-sort-focus.png` });
    r.focus.sort = group(await tabs(page, 14));
    for (const [k, s] of [['link', '.sn-facet-sort__link:not([aria-current])'], ['current', '.sn-facet-sort__link[aria-current]']]) {
      await page.locator(s).first().hover(); await settle(page);
      r.text['hover sort ' + k] = await page.evaluate(TEXT, s);
      if (k === 'current') r.nontext.sortHover = await page.evaluate(NONTEXT, [{ label: 'current check icon on hover', sel: '.sn-facet-sort__link[aria-current=true]:hover .sn-facet-sort__icon', prop: 'color' }]);
    }
    await closeDialog(page);
  }
  await browser.close();
  // tong hop truot
  const fails = [];
  for (const [n, r] of Object.entries(out.schemes)) {
    for (const [k, v] of Object.entries(r.text)) if (Array.isArray(v)) v.filter((x) => !x.disabled && x.ratio < 4.5).forEach((x) => fails.push({ s: n, kind: 'text ' + k, ...x }));
    for (const v of Object.values(r.nontext)) v.filter((x) => x.ratio < 3 && !/decor|ghi so/.test(x.label)).forEach((x) => fails.push({ s: n, kind: 'nontext', ...x }));
    for (const [k, v] of Object.entries(r.focus)) if (Array.isArray(v)) v.filter((x) => x.inScope && (x.style === 'none' || x.ratio < 3)).forEach((x) => fails.push({ s: n, kind: 'focus ' + k, ...x }));
  }
  out.fails = fails;
  return out;
}
async function clipOf(page, sel) {
  const b = await page.locator(sel).boundingBox(); const v = page.viewportSize();
  return { x: 0, y: Math.max(0, b.y - 6), width: v.width, height: Math.min(b.height + 12, v.height - Math.max(0, b.y - 6)) };
}

// switch o trang thai tat (khong loc) va o disabled (gia vo nghiem: moi count 0)
async function extra() {
  const { browser, page } = await open({ width: 1440, height: 900 });
  const out = {};
  for (const n of [1, 2]) {
    const r = (out['s' + n] = {});
    for (const [tag, url] of [['off', BASE], ['zero', BASE + '?filter.v.price.gte=999999999']]) {
      await go(page, url); await setScheme(page, n); await openDialog(page, 'filter'); await openGroups(page); await page.mouse.move(1, 1); await settle(page);
      r[tag] = await page.evaluate(NONTEXT, tag === 'off' ? [
        { label: 'switch off border', sel: '.facet-filters__input--switch:not(:checked)', prop: 'borderTopColor' },
        { label: 'switch off knob vs fill', sel: '.facet-filters__input--switch:not(:checked)', prop: 'backgroundColor', pseudo: '::before', against: 'self' },
        { label: 'checkbox unchecked border', sel: '.facet-filters__input:not(:checked):not(.facet-filters__input--switch)', prop: 'borderTopColor' },
      ] : [{ label: 'disabled border (ghi so)', sel: '.facet-filters__input:disabled', prop: 'borderTopColor' }]);
      r[tag + 'Disabled'] = (await page.evaluate(TEXT, DRAWER)).filter((x) => x.disabled);
      if (tag === 'off') {
        const sw = page.locator('.facet-filters__input--switch').first();
        if (await sw.count()) { await sw.evaluate((e) => e.scrollIntoView({ block: 'center' })); await sw.hover(); await settle(page); r.switchHover = await page.evaluate(NONTEXT, [{ label: 'switch off hover border', sel: '.facet-filters__input--switch:hover', prop: 'borderTopColor' }]); await page.screenshot({ path: `${OUT}/s${n}-switch-off.png` }); }
      } else await page.screenshot({ path: `${OUT}/s${n}-zero.png` });
    }
  }
  await browser.close();
  return out;
}

async function layout() {
  const out = { heights: {}, reflow: {}, fails: [] };
  const rects = (page) => page.evaluate(() => {
    const h = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).filter((r) => r.height).map((r) => [+r.width.toFixed(1), +r.height.toFixed(1)]);
    const o = {}; for (const [k, s] of Object.entries({ sortLink: '.sn-facet-sort__link', chip: '.main-collection__chip', clear: '.main-collection__active-clear', filterBtn: '.main-collection__filter-button', sortBtn: '.main-collection__sort-button', sizeOpt: '.main-collection__size-option', summary: '.facet-filters__summary', box: '.facet-filters__input', label: '.facet-filters__label', close: 'dialog[open] .overlay-dialog__close', apply: '.main-collection__apply' })) { const a = h(s); o[k] = a.length ? { n: a.length, minW: Math.min(...a.map((x) => x[0])), minH: Math.min(...a.map((x) => x[1])), maxH: Math.max(...a.map((x) => x[1])) } : null; }
    return o;
  });
  const width = (page) => page.evaluate(() => {
    const de = document.documentElement; const d = document.querySelector('dialog[open]');
    const before = window.scrollX; window.scrollTo(1000, window.scrollY); const moved = window.scrollX; window.scrollTo(before, window.scrollY);
    const inner = d ? [d, ...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && /auto|scroll|hidden/.test(getComputedStyle(e).overflowX) && !e.closest('.visually-hidden') && !e.matches('.visually-hidden, .overlay-dialog__title, input')).map((e) => e.className + ' ' + e.scrollWidth + '/' + e.clientWidth) : [];
    const over = [...document.querySelectorAll((d ? 'dialog[open] *' : 'collection-facets *'))].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && !e.closest('.visually-hidden') && !e.closest('dialog:not([open])') && (r.right > 320.5 || r.left < -0.5); }).map((e) => e.className + ' ' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right)).slice(0, 6);
    return { innerWidth, docSW: de.scrollWidth, scrolledX: moved, dialog: d ? d.id + ' ' + d.scrollWidth + '/' + d.clientWidth : null, inner, over };
  });
  let url;
  for (const [w, h, mob] of [[1440, 900, false], [375, 812, true], [320, 568, true]]) {
    const { browser, page } = await open({ width: w, height: h }, mob ? { isMobile: true, hasTouch: true } : {});
    url = url || (await activeUrl(page)); await go(page, url);
    const r = (out.reflow[w] = {}); const hs = (out.heights[w] = {});
    r.closed = await width(page); await page.screenshot({ path: `${OUT}/l-${w}-closed.png` });
    await openDialog(page, 'filter'); await openGroups(page); await settle(page);
    hs.drawer = await rects(page); r.drawer = await width(page); await page.screenshot({ path: `${OUT}/l-${w}-drawer.png` });
    if (w === 320) {
      await page.locator('.facet-filters__price-input').first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page);
      r.drawerPrice = await width(page); await page.screenshot({ path: `${OUT}/l-320-drawer-price.png` });
      await page.evaluate(() => { const s = document.querySelector('.main-collection__chip span'); if (s) s.textContent = 'Extraordinarilylongunbrokenfiltervaluename_abcdefghijklmnopqrstuvwxyz0123456789'; });
      r.longChip = await width(page);
    }
    await closeDialog(page);
    await openDialog(page, 'sort'); hs.sort = await rects(page); r.sort = await width(page); await page.screenshot({ path: `${OUT}/l-${w}-sort.png` });
    for (const k of ['sortLink', 'chip']) for (const src of [hs.drawer, hs.sort]) if (src[k] && src[k].minH < 44) out.fails.push({ w, k, minH: src[k].minH });
    if (!hs.sort.sortLink || !hs.drawer.chip) out.missing = true;
    if (w === 320) for (const [k, v] of Object.entries(r)) if (v.docSW > 320 || v.innerWidth > 320 || v.scrolledX > 0 || v.inner.length) out.fails.push({ w, state: k, ...v });
    await browser.close();
  }
  out.url = url; return out;
}

async function forced() {
  const out = {}; let url;
  for (const scheme of ['light', 'dark']) {
    const { browser, page } = await open({ width: 1440, height: 900 }, { forcedColors: 'active', colorScheme: scheme });
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme });
    url = url || (await activeUrl(page)); await go(page, url);
    const r = (out[scheme] = { fc: await page.evaluate(() => matchMedia('(forced-colors: active)').matches) });
    await page.screenshot({ path: `${OUT}/fc-${scheme}-toolbar.png` });
    await openDialog(page, 'filter'); await openGroups(page); await page.mouse.move(1, 1); await settle(page);
    r.drawer = await page.evaluate(() => [...document.querySelectorAll('.facet-filters__input, .main-collection__chip, .facet-filters__swatch')].map((e) => { const s = getComputedStyle(e); const b = getComputedStyle(e, '::before'); return [e.className.split(' ').join('.'), e.checked, e.disabled, s.backgroundColor, s.borderTopColor, s.borderTopWidth, e.type === 'checkbox' ? b.backgroundColor + ' ' + b.transform : ''].join(' | '); }).reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {}));
    await page.screenshot({ path: `${OUT}/fc-${scheme}-drawer.png` });
    const sw = page.locator('.facet-filters__swatch').first();
    if (await sw.count()) { await sw.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page); await page.screenshot({ path: `${OUT}/fc-${scheme}-swatch.png` }); }
    await closeDialog(page);
    await page.locator('.main-collection__sort-button').focus(); await page.keyboard.press('Enter'); await settle(page); await page.keyboard.press('Tab'); await settle(page);
    r.sort = await page.evaluate(() => [...document.querySelectorAll('.sn-facet-sort__link')].map((a) => [a.textContent.trim(), a.getAttribute('aria-current'), getComputedStyle(a.querySelector('svg')).visibility, a === document.activeElement, getComputedStyle(a).outlineStyle]));
    await page.screenshot({ path: `${OUT}/fc-${scheme}-sort.png` });
    await browser.close();
  }
  out.url = url; return out;
}

async function behaviour() {
  const out = {};
  const state = (page) => page.evaluate(() => { const e = document.activeElement; const s = e && getComputedStyle(e); return { scrollY, active: e ? e.tagName + '.' + e.className + ' "' + (e === document.body ? '' : e.textContent.trim().slice(0, 30)) + '"' : null, current: e && e.getAttribute('aria-current'), fv: !!e && e.matches(':focus-visible'), outline: s ? s.outlineStyle + ' ' + s.outlineWidth : null, open: [...document.querySelectorAll('dialog[open]')].map((d) => d.id) }; });
  for (const [w, mob] of [[1440, false], [375, true]]) {
    const { browser, page } = await open({ width: w, height: 800 }, mob ? { isMobile: true, hasTouch: true } : {});
    const r = (out[w] = {});
    for (const [tag, url] of [['load', BASE], ['loadSorted', BASE + '?sort_by=price-descending']]) { await go(page, url); await page.waitForTimeout(600); r[tag] = await state(page); }
    const btn = page.locator('.main-collection__sort-button');
    await btn.focus(); r.focused = await state(page); await page.keyboard.press('Enter'); await settle(page); r.enter = await state(page);
    await page.screenshot({ path: `${OUT}/b-${w}-enter.png` });
    await page.keyboard.press('Escape'); await settle(page); r.esc = await state(page);
    await go(page, BASE + '?sort_by=price-descending');
    if (mob) await btn.tap(); else await btn.click();
    await settle(page); r.pointer = await state(page);
    await page.screenshot({ path: `${OUT}/b-${w}-pointer.png` });
    await browser.close();
  }
  const { browser, page } = await open({ width: 375, height: 800 }, { isMobile: true, hasTouch: true }, BASE + '?view=qa-facets-off');
  out.off = await page.evaluate(() => { const c = document.querySelector('.main-collection__count'); return { filterButton: !!document.querySelector('.main-collection__filter-button'), count: c && { text: c.textContent.trim(), display: getComputedStyle(c).display }, visibleCounts: (document.querySelector('main').innerText.match(/\d+\s+products?/gi) || []) }; });
  out.off.aria = (await page.locator(ROOT).ariaSnapshot()).split('\n').slice(0, 14);
  await page.screenshot({ path: `${OUT}/b-375-facets-off.png` });
  await browser.close();
  return out;
}

(async () => {
  const part = process.argv[2];
  const fn = { contrast, extra, layout, forced, behaviour }[part];
  if (!fn) throw new Error('part: contrast | extra | layout | forced | behaviour');
  fs.mkdirSync(OUT, { recursive: true });
  const out = await fn();
  fs.writeFileSync(`${OUT}/${part}.json`, JSON.stringify(out, null, 1));
  if (part === 'contrast') {
    const s = JSON.stringify;
    console.log('natural', s(out.natural), out.url);
    for (const [n, r] of Object.entries(out.schemes)) {
      console.log('=== scheme', n);
      for (const [k, v] of Object.entries(r.text)) console.log('T', k, Array.isArray(v) ? v.map((x) => `${x.el} ${x.fg}/${x.bg}=${x.ratio}${x.disabled ? '(dis)' : ''}`).join('; ') : v);
      for (const v of Object.values(r.nontext)) for (const x of v) console.log('N', x.label, x.missing ? 'MISSING' : `${x.color}/${x.bg}=${x.ratio}`, x.extra || '');
      for (const [k, v] of Object.entries(r.focus)) console.log('F', k, Array.isArray(v) ? v.map((x) => `${x.el} ${x.style} ${x.width} off${x.offset} ${x.color}/${x.bg}=${x.ratio} fv=${x.fv}`).join('; ') : s(v));
      console.log('axe', s(r.axe));
    }
    console.log('FAILS', s(out.fails, null, 0));
  } else console.log(JSON.stringify(out));
  process.exit(out.missing ? 2 : out.fails && out.fails.length ? 1 : 0);
})().catch((e) => { console.error(e.stack); process.exit(3); });
