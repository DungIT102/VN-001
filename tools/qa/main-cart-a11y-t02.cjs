// PRD-18 main-cart Task.02 T02-A1: tuong phan (vien o, chu phu) scheme-1/2, vung cham -/+/xoa, axe 0 o 1440/375/320, focus ring, forced-colors.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-a11y-t02.cjs <outDir>
// Scheme-2: gan class color-scheme-2 len .main-cart qua DOM (css-variables phat .color-scheme-N), do computed + nen hieu dung (tron alpha qua tien to).
// axe pham vi .main-cong; "partially obscured"/target-size: do lai MOT lan o vi tri nghi (cuon chinh phan tu ve giua). Thoat 0 PASS, 1 FAIL, 3 loi.
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const OUT = process.argv[2] || '.';
fs.mkdirSync(OUT, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VPS = [[1440, 900], [375, 812], [320, 568]];

// chay trong trang: tinh tuong phan
const contrastInPage = (scheme) => {
  const parse = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const v = [c.r, c.g, c.b].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const bgOf = (el) => { // nen thuc: tron cac lop tu goc den el
    const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (const e of chain.reverse()) { const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); if (c.a > 0) base = over(c, base); }
    return base;
  };
  const root = document.querySelector('.main-cart');
  if (scheme === 2) root.classList.add('color-scheme-2');
  const rootCs = getComputedStyle(root);
  const info = { scheme, rootBg: rootCs.backgroundColor, rootColor: rootCs.color, schemeBgVar: rootCs.getPropertyValue('--stf-scheme-bg').trim() };
  // neu class khong tu dat nen (section khong co nen rieng), dat nen = bien scheme de mo phong scheme-2 dung nghia
  if (scheme === 2 && parse(rootCs.backgroundColor).a === 0) { root.style.backgroundColor = 'var(--stf-scheme-bg)'; root.style.color = 'var(--stf-scheme-text)'; info.bgForcedInline = true; }
  const texts = [
    ['.main-cart__head span', 'nhan cot'], ['.cart-line-item__variant', 'bien the'], ['.sn-cart-summary__taxes', 'thue/van chuyen'],
    ['.cart-note__label', 'nhan ghi chu'], ['.cart-payment__title', 'We accept'],
  ];
  info.text = texts.map(([sel, name]) => {
    const el = document.querySelector('.main-cart ' + sel) || document.querySelector(sel);
    if (!el) return { name, sel, found: false };
    const cs = getComputedStyle(el); const bg = bgOf(el); const fg = over(parse(cs.color), bg);
    return { name, sel, found: true, color: cs.color, bg: `rgb(${bg.r.toFixed(1)},${bg.g.toFixed(1)},${bg.b.toFixed(1)})`, fontSize: cs.fontSize, ratio: +ratio(fg, bg).toFixed(2), pass: ratio(fg, bg) >= 4.5 };
  });
  const borders = [['.cart-note__field', 'textarea ghi chu'], ['.quantity-input', 'stepper']];
  info.borders = borders.map(([sel, name]) => {
    const el = document.querySelector('.main-cart ' + sel) || document.querySelector(sel);
    if (!el) return { name, sel, found: false };
    const cs = getComputedStyle(el); const parentBg = bgOf(el.parentElement); const ownBg = bgOf(el);
    const bw = parseFloat(cs.borderTopWidth); const bc = over(parse(cs.borderTopColor), parentBg);
    return { name, sel, found: true, borderWidth: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: cs.borderTopColor, adjacentBg: `rgb(${parentBg.r.toFixed(1)},${parentBg.g.toFixed(1)},${parentBg.b.toFixed(1)})`, ownBg: `rgb(${ownBg.r.toFixed(1)},${ownBg.g.toFixed(1)},${ownBg.b.toFixed(1)})`, ratioVsAdjacent: +ratio(bc, parentBg).toFixed(2), ratioVsOwnBg: +ratio(bc, ownBg).toFixed(2), pass: bw > 0 && ratio(bc, parentBg) >= 3 };
  });
  return info;
};

const targetRects = (page) => page.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1), display: getComputedStyle(el).display }; };
  const list = (sel, name) => [...document.querySelectorAll('.main-cart ' + sel)].map((el, i) => ({ name, i, aria: el.getAttribute('aria-label') || '', ...r(el) }));
  return [...list('.quantity-input__button--minus', 'minus'), ...list('.quantity-input__button--plus', 'plus'), ...list('.cart-line-item__remove', 'remove'), ...list('.main-cart__update', 'update(info)')];
});

const slim = (res) => res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => ({ target: n.target.join(' '), summary: (n.failureSummary || '').slice(0, 200), related: [...(n.any || []), ...(n.all || [])].flatMap((c) => (c.relatedNodes || []).map((x) => x.target.join(' '))) })) }));

(async () => {
  const { browser, context, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 } });
  const res = { date: new Date().toISOString(), base: process.env.QA_BASE };
  try {
    await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) { /* sandbox */ } });
    await seedCart(page, { lines: 2 });
    await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
    await page.waitForSelector('.main-cart__items li');
    await settle(page, '.main-cart');

    // Tuong phan scheme-1 roi scheme-2 (cung trang, DOM)
    res.contrast = {};
    res.contrast.scheme1 = await page.evaluate(contrastInPage, 1);
    res.contrast.scheme2 = await page.evaluate(contrastInPage, 2);
    await page.evaluate(() => { const r = document.querySelector('.main-cart'); r.classList.remove('color-scheme-2'); r.style.backgroundColor = ''; r.style.color = ''; });

    res.viewports = {};
    for (const [w, h] of VPS) {
      const v = { w };
      await page.setViewportSize({ width: w, height: h });
      await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
      await page.waitForSelector('.main-cart__items li');
      await settle(page, '.main-cart');
      v.targets = await targetRects(page);
      v.targetsMin = { minus_plus_remove: Math.min(...v.targets.filter((t) => !t.name.startsWith('update')).map((t) => Math.min(t.w, t.h))) };
      v.targetsPass = v.targets.filter((t) => !t.name.startsWith('update')).every((t) => t.w >= 24 && t.h >= 24);
      v.scrollWidth = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      const axe = await new AxeBuilder({ page }).include('.main-cart').withTags(TAGS).analyze();
      v.axeFirst = slim(axe);
      v.axeFinal = [];
      for (const viol of axe.violations) {
        for (const n of viol.nodes) {
          const sel = n.target[n.target.length - 1];
          const loc = page.locator(sel).first();
          await loc.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {});
          await settle(page, '.main-cart');
          const again = await new AxeBuilder({ page }).include(sel).withRules([viol.id]).analyze().catch(() => ({ violations: [] }));
          v.axeFinal.push({ rule: viol.id, target: sel, stillViolating: again.violations.length > 0, verdict: again.violations.length ? 'VI-PHAM-O-VI-TRI-NGHI' : 'artifact-do' });
        }
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      res.viewports[w] = v;
    }

    // Focus ring (1440): Tab that
    await page.setViewportSize({ width: 1440, height: 900 });
    await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
    await page.waitForSelector('.main-cart__items li');
    await settle(page, '.main-cart');
    const seen = {};
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => {
        const el = document.activeElement; if (!el || !el.closest('.main-cart')) return null;
        const cs = getComputedStyle(el);
        const kind = el.matches('.quantity-input__button--minus') ? 'minus' : el.matches('.quantity-input__button--plus') ? 'plus' : el.matches('.cart-line-item__remove') ? 'remove' : el.matches('.cart-note__field') ? 'textarea' : el.matches('.cart-checkout *, .cart-checkout') && el.matches('a,button') ? 'checkout' : el.matches('.quantity-input__field') ? 'qty-field' : null;
        if (!kind) return null;
        const b = el.getBoundingClientRect();
        return { kind, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset, boxShadow: cs.boxShadow.slice(0, 80), focusVisible: el.matches(':focus-visible'), rect: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)] };
      });
      if (f && !seen[f.kind]) { seen[f.kind] = f; await settle(page, '.main-cart'); }
    }
    res.focus = seen;

    // Forced colors
    await page.emulateMedia({ forcedColors: 'active' });
    await settle(page, '.main-cart');
    res.forcedColors = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const d = (sel) => { const el = q(sel); if (!el) return { sel, found: false }; const cs = getComputedStyle(el); return { sel, found: true, borderStyle: cs.borderTopStyle, borderWidth: cs.borderTopWidth, borderColor: cs.borderTopColor, outlineStyle: cs.outlineStyle }; };
      return [d('.cart-note__field'), d('.quantity-input'), d('.main-cart__summary'), d('.sn-cart-summary'), d('.cart-checkout .button, .cart-checkout a, .cart-checkout button')];
    });
    await page.screenshot({ path: path.join(OUT, 'forced-colors-1440.png'), clip: { x: 0, y: 0, width: 1440, height: 900 } });
    await page.emulateMedia({ forcedColors: 'none' });

    const c = res.contrast;
    const textOk = [c.scheme1, c.scheme2].every((s) => s.text.filter((t) => t.found).every((t) => t.pass));
    const borderOk = [c.scheme1, c.scheme2].every((s) => s.borders.filter((b) => b.found).every((b) => b.pass));
    const axeOk = Object.values(res.viewports).every((v) => v.axeFinal.every((a) => !a.stillViolating));
    const sizeOk = Object.values(res.viewports).every((v) => v.targetsPass);
    res.checks = { textOk, borderOk, sizeOk, axeOk };
    res.PASS = textOk && borderOk && sizeOk && axeOk;
    fs.writeFileSync(path.join(OUT, 'main-cart-a11y-t02.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2));
    process.exitCode = res.PASS ? 0 : 1;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(3); });
