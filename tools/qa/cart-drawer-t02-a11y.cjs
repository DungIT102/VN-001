/**
 * cart-drawer-t02-a11y.cjs — PRD-07 AC-T02-A1/A2: tuong phan (scheme mac dinh + scheme 2, doi class dialog), vung cham -/+/xoa/ten,
 * ::after cua ten co chong len phan tu tuong tac khac khong (elementFromPoint + giao rect), reflow 320x256 (=1280@400%), ring focus bi overflow cat khong (Tab that), axe (drawer 2 dong, rong, /cart).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/cart-drawer-t02-a11y.cjs <outDir>
 * Chi chromium. Mo dialog bang showModal().
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QA = '/?view=qa-cart-drawer';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const axe = async (page, inc) => { let b = new AxeBuilder({ page }).withTags(TAGS); if (inc) b = b.include(inc); else EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
const Q = () => {
  window.__q = {
    parse: (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; },
    lum: ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); },
    over: (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 }),
    bg: (el) => { const st = []; let e = el; while (e) { const c = window.__q.parse(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let b = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (b.a < 1) b = window.__q.over(b, { r: 255, g: 255, b: 255, a: 1 }); while (st.length) b = window.__q.over(st.pop(), b); return b; },
    ratio: (a, b) => { const l1 = window.__q.lum(a), l2 = window.__q.lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); },
  };
};
const contrast = (page) => page.evaluate(async () => {
  const q = window.__q; const d = document.querySelector('dialog[open]'); const rows = []; const orig = d.className;
  for (const n of ['default', 2]) {
    d.className = n === 'default' ? orig : orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const panelBg = q.bg(d.querySelector('.overlay-dialog__body'));
    const rgb = (b) => 'rgb(' + Math.round(b.r) + ',' + Math.round(b.g) + ',' + Math.round(b.b) + ')';
    const txt = (label, el, need) => { if (!el) { rows.push({ scheme: n, label, missing: true }); return; } const cs = getComputedStyle(el); let fg = q.parse(cs.color); const b = q.bg(el); if (fg.a < 1) fg = q.over(fg, b); rows.push({ scheme: n, label, color: cs.color, bg: rgb(b), ratio: q.ratio(fg, b), need: need || 4.5, fs: cs.fontSize }); };
    const nonTxt = (label, color, el, need) => { const b = q.bg(el); let fg = q.parse(color); if (fg.a < 1) fg = q.over(fg, b); rows.push({ scheme: n, label, color, bg: rgb(b), ratio: q.ratio(fg, b), need }); };
    const li = d.querySelector('.cart-line-item'); const g = (s, r = d) => r.querySelector(s);
    txt('title h2', g('h2'));
    if (li) {
      txt('name', g('.cart-line-item__name', li)); txt('variant (secondary)', g('.cart-line-item__variant', li)); txt('price', g('.cart-line-item__price', li));
      txt('qty input text', g('.quantity-input__field', li));
      for (const [lab, s] of [['minus glyph', '.quantity-input__button:first-of-type'], ['plus glyph', '.quantity-input__button:last-of-type'], ['remove glyph', '.cart-line-item__remove']]) {
        const b = g(s, li); if (!b) { rows.push({ scheme: n, label: lab, missing: true }); continue; }
        const svg = b.querySelector('svg'); const cs = getComputedStyle(svg || b); const col = cs.stroke && cs.stroke.startsWith('rgb') ? cs.stroke : (cs.fill && cs.fill.startsWith('rgb') ? cs.fill : getComputedStyle(b).color);
        nonTxt(lab + ' [svg=' + !!svg + ' stroke=' + cs.stroke + ' fill=' + cs.fill + ' btnColor=' + getComputedStyle(b).color + ']', col, b, 3);
      }
      const qi = g('.quantity-input', li); nonTxt('qty border (--stf-input-border) vs bg', getComputedStyle(qi).borderTopColor, qi.parentElement, 3);
    }
    txt('total', g('.sn-cart-summary__row.body-md')); txt('taxes (secondary)', g('.sn-cart-summary__taxes')); txt('note summary', g('.cart-drawer__note-summary'));
    const btn = g('.cart-drawer__checkout') || g('.cart-drawer__empty .button'); if (btn) txt('button text', btn);
    const em = g('.cart-drawer__empty-message'); if (em) txt('empty message', em);
    const nf = g('.cart-drawer__note-field'); if (nf) nonTxt('note field border vs bg', getComputedStyle(nf).borderTopColor, nf.parentElement, 3);
    if (btn) { rows.push({ scheme: n, label: 'button bg vs panel bg (info)', ratio: q.ratio(q.bg(btn), panelBg), need: 3, info: true }); }
  }
  d.className = orig; return rows;
});
const targets = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog[open]'); const out = { sizes: [], overlap: [] };
  const R = (e) => { const b = e.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  d.querySelectorAll('.cart-line-item').forEach((li, i) => {
    for (const [lab, s] of [['name', '.cart-line-item__name'], ['minus', '.quantity-input__button:first-of-type'], ['plus', '.quantity-input__button:last-of-type'], ['qty input', '.quantity-input__field'], ['remove', '.cart-line-item__remove']]) { const e = li.querySelector(s); if (e) out.sizes.push(Object.assign({ line: i, lab }, R(e))); }
    const nm = li.querySelector('.cart-line-item__name'); const nr = nm.getBoundingClientRect();
    const top = nr.y - 4, bot = nr.bottom + 4; const pts = [];
    for (let fy = 0; fy <= 1.001; fy += 0.1) for (let fx = 0.02; fx < 1; fx += 0.16) pts.push([nr.x + fx * nr.width, top + fy * (bot - top)]);
    const hits = {}; pts.forEach(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return; const inName = nm.contains(e); const inter = e.closest('a,button,input,summary,select,textarea'); const cls = (typeof e.className === 'string' ? e.className : e.tagName); const key = (inName ? 'NAME ' : '') + e.tagName + '.' + cls + (inter && !inName ? ' [INTERACTIVE]' : ''); hits[key] = (hits[key] || 0) + 1; });
    const inters = [...li.querySelectorAll('a,button,input,summary')].filter((e) => e !== nm).map((e) => { const b = e.getBoundingClientRect(); const ox = Math.min(b.right, nr.right) - Math.max(b.x, nr.x), oy = Math.min(b.bottom, bot) - Math.max(b.y, top); return { el: e.className || e.tagName, overlapArea: ox > 0 && oy > 0 ? +(ox * oy).toFixed(1) : 0 }; });
    const nonInt = ['.cart-line-item__price', '.cart-line-item__variant'].map((s) => { const e = li.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const ox = Math.min(b.right, nr.right) - Math.max(b.x, nr.x), oy = Math.min(b.bottom, bot) - Math.max(b.y, top); return { s, overlapW: +ox.toFixed(1), overlapH: +oy.toFixed(1) }; });
    out.overlap.push({ line: i, nameRect: R(nm), zoneH: +(bot - top).toFixed(1), hits, interactiveOverlaps: inters, nonInteractive: nonInt });
  });
  return out;
});
const reflow = (page) => page.evaluate(() => { const d = document.querySelector('dialog[open]'); const o = { vw: innerWidth, doc: [document.documentElement.scrollWidth, document.documentElement.clientWidth] }; for (const s of ['.overlay-dialog__panel', '.overlay-dialog__body', '.overlay-dialog__footer', '.overlay-dialog__header', '.cart-drawer__content', '.cart-drawer__items']) { const e = d.querySelector(s); if (e) o[s] = { sw: e.scrollWidth, cw: e.clientWidth, w: +e.getBoundingClientRect().width.toFixed(1) }; } o.dialogSW = [d.scrollWidth, d.clientWidth]; const p = d.getBoundingClientRect(); o.overflowChildren = [...d.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > p.right + 0.5 || b.x < p.x - 0.5) && !e.closest('.visually-hidden'); }).map((e) => (typeof e.className === 'string' ? e.className : e.tagName)).slice(0, 8); return o; });
const tabRing = async (page, tag, outDir, max) => {
  const rows = [];
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); });
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab'); await sleep(120);
    const info = await page.evaluate(() => {
      const e = document.activeElement; const d = document.querySelector('dialog[open]'); if (!e || !d || !d.contains(e)) return { outside: true, tag: e && e.tagName };
      const cs = getComputedStyle(e); const w = parseFloat(cs.outlineWidth) || 0, off = parseFloat(cs.outlineOffset) || 0; const vis = cs.outlineStyle !== 'none' && w > 0;
      const b = e.getBoundingClientRect(); const ext = vis ? w + off : 0; const ring = { l: b.left - ext, t: b.top - ext, r: b.right + ext, b: b.bottom + ext };
      const cuts = []; let a = e.parentElement; while (a && a !== document.documentElement) { const s = getComputedStyle(a); if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || s.contain.includes('paint') || s.clipPath !== 'none') { const r = a.getBoundingClientRect(); const bl = parseFloat(s.borderLeftWidth) || 0, bt = parseFloat(s.borderTopWidth) || 0; const clip = { l: r.left + bl, t: r.top + bt, r: r.left + bl + a.clientWidth, b: r.top + bt + a.clientHeight }; const sides = []; if (s.overflowX !== 'visible') { if (ring.l < clip.l - 0.5) sides.push('left ' + (clip.l - ring.l).toFixed(1)); if (ring.r > clip.r + 0.5) sides.push('right ' + (ring.r - clip.r).toFixed(1)); } if (s.overflowY !== 'visible') { if (ring.t < clip.t - 0.5) sides.push('top ' + (clip.t - ring.t).toFixed(1)); if (ring.b > clip.b + 0.5) sides.push('bottom ' + (ring.b - clip.b).toFixed(1)); } cuts.push({ anc: (typeof a.className === 'string' ? a.className : a.tagName).slice(0, 40), ovf: s.overflowX + '/' + s.overflowY, sides }); } a = a.parentElement; }
      return { el: (typeof e.className === 'string' ? e.className : e.tagName).slice(0, 50) + (e.getAttribute('aria-label') ? ' [' + e.getAttribute('aria-label') + ']' : '') + (e.tagName === 'SUMMARY' ? ' [summary]' : ''), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, vis, y: +b.top.toFixed(1), bt: +b.bottom.toFixed(1), clippedBy: cuts.filter((c) => c.sides.length), scrollers: cuts.filter((c) => /auto|scroll/.test(c.ovf)).map((c) => c.anc) };
    });
    rows.push(info);
    if (outDir && i < 12) await page.screenshot({ path: path.join(outDir, tag + '-tab' + String(i).padStart(2, '0') + '.png') });
    if (info.outside) break;
    if (rows.length > 2 && rows[rows.length - 1].el === rows[0].el && rows[rows.length - 1].y === rows[0].y) break;
  }
  return rows;
};
const openDlg = async (page) => { await page.evaluate(() => { const d = document.querySelector('dialog#CartDrawer-Dialog') || document.querySelector('cart-drawer dialog'); if (!d.open) d.showModal(); }); await sleep(700); };
const reload = async (page, p) => { await page.goto(page.url().split('/').slice(0, 3).join('/') + p, { waitUntil: 'load' }); await sleep(1500); await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove())); await page.evaluate(Q); };

(async () => {
  const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true }); const R = {};
  const { browser, page, status } = await openPreview({ path: QA, browserName: 'chromium', viewport: { width: 1280, height: 900 } });
  R.status = status;
  R.cart2 = (await seedCart(page, { lines: 2 })).items.map((i) => i.product_title + '/' + i.variant_title + ' x' + i.quantity);
  await sleep(1500); await reload(page, QA); await openDlg(page);
  R.dialogClass = await page.evaluate(() => document.querySelector('dialog[open]').className);
  R.contrast2 = await contrast(page);
  R.targets1280 = await targets(page);
  R.axeDrawer2 = await axe(page, 'dialog[open]'); R.axePage2 = await axe(page);
  R.tab1280 = await tabRing(page, 'tab1280', outDir, 16);
  await page.evaluate(() => document.querySelector('dialog[open]').close());
  for (const [w, h] of [[320, 256], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h }); await sleep(500); await openDlg(page);
    R['reflow' + w + 'x' + h] = await reflow(page);
    if (h === 256) {
      R.targets320 = await targets(page);
      await page.evaluate(() => { const b = document.querySelector('dialog[open] .overlay-dialog__body'); b.scrollTop = 0; });
      R.tab320x256 = await tabRing(page, 'tab320', outDir, 16);
      R.bodyScroll320 = await page.evaluate(() => { const b = document.querySelector('dialog[open] .overlay-dialog__body'); return { sh: b.scrollHeight, ch: b.clientHeight, tabindex: b.getAttribute('tabindex') }; });
      await page.screenshot({ path: path.join(outDir, 'drawer-320x256.png') });
    } else await page.screenshot({ path: path.join(outDir, 'drawer-320x568.png') });
    await page.evaluate(() => document.querySelector('dialog[open]').close());
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await reload(page, '/cart'); R.axeCart = await axe(page);
  R.cartTargets = await page.evaluate(() => [...document.querySelectorAll('main .cart-line-item')].slice(0, 1).map((li) => { const r = (s) => { const e = li.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [+b.width.toFixed(1), +b.height.toFixed(1)]; }; return { name: r('.cart-line-item__name'), minus: r('.quantity-input__button:first-of-type'), plus: r('.quantity-input__button:last-of-type'), remove: r('.cart-line-item__remove') }; }));
  await page.setViewportSize({ width: 320, height: 256 }); await sleep(400);
  R.cartReflow320 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); await sleep(1500);
  await reload(page, QA); await openDlg(page);
  R.contrastEmpty = await contrast(page); R.axeDrawerEmpty = await axe(page, 'dialog[open]'); R.axePageEmpty = await axe(page);
  R.tabEmpty = await tabRing(page, 'tabempty', outDir, 6);
  await page.setViewportSize({ width: 320, height: 256 }); await sleep(400); R.reflowEmpty320 = await reflow(page);
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(R, null, 1)); console.log('ok', outDir); await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
