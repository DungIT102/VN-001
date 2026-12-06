/**
 * cart-drawer-t04-a11y.cjs — PRD-07 AC-T04-A1/A2: #CartDrawer-Live (MutationObserver) theo thao tac, loi mang (abort change.js),
 * 422 lap x3 (alert ghi lai?), busy (aria-busy/opacity/cursor khi tre response + axe luc busy), tuong phan chu loi theo scheme 1-4
 * (doi class dialog; ca khi opacity .7), forced-colors (anh dong hang + ring), axe dialog (thuong/busy/422/mang/rong), hoi quy /cart (axe + Tab ring).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t04-a11y.cjs <outDir>
 * Chi chromium.
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const OUT = process.argv[2] || '.'; fs.mkdirSync(OUT, { recursive: true });
const axe = async (page, inc) => { let b = new AxeBuilder({ page }).withTags(TAGS); if (inc) b = b.include(inc); else EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
const axeDlg = (page) => axe(page, 'cart-drawer dialog');
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)); };
const Q = () => {
  window.__q = {
    parse: (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; },
    lum: ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); },
    over: (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 }),
    bg: (el) => { const st = []; let e = el; while (e) { const c = window.__q.parse(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let b = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (b.a < 1) b = window.__q.over(b, { r: 255, g: 255, b: 255, a: 1 }); while (st.length) b = window.__q.over(st.pop(), b); return b; },
    ratio: (a, b) => { const l1 = window.__q.lum(a), l2 = window.__q.lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); },
  };
};
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: 1440, height: 900 } });
  const observe = () => page.evaluate(() => { window.__live = []; window.__t0 = performance.now(); const l = document.querySelector('#CartDrawer-Live'); new MutationObserver(() => window.__live.push({ t: Math.round(performance.now() - window.__t0), v: l.textContent })).observe(l, { childList: true, characterData: true, subtree: true }); });
  const takeLive = () => page.evaluate(() => window.__live.splice(0));
  const prep = async (lines, qty) => { await seedCart(page, { lines, qty }); await page.reload({ waitUntil: 'load' }); await sleep(800); await observe();
    await page.locator('[data-cart-drawer-trigger]').first().focus(); await page.keyboard.press('Enter'); await sleep(1500); await takeLive(); };
  const state = () => page.evaluate(() => ({ title: (document.querySelector('#CartDrawer-Dialog-title') || {}).textContent, live: document.querySelector('#CartDrawer-Live').textContent, busy: document.querySelector('#CartDrawer-Content') && document.querySelector('#CartDrawer-Content').getAttribute('aria-busy'),
    errs: [...document.querySelectorAll('cart-drawer .cart-line-item__error')].map((e) => ({ id: e.id, role: e.getAttribute('role'), text: e.textContent })).filter((e) => e.text), lines: document.querySelectorAll('cart-drawer [data-key]').length }));
  const focusSel = (sel, i = 0) => page.evaluate(([s, n]) => document.querySelectorAll(s)[n].focus(), [sel, i]);
  const op = async (name, fn, wait = 1600) => { await fn(); await sleep(wait); const l = await takeLive(); const s = await state();
    const nonEmpty = l.filter((x) => x.v); log('op:' + name, { writes: l.length, clears: l.filter((x) => !x.v).length, nonEmptyCount: nonEmpty.length, sequence: l, finalLive: s.live, finalIsTitle: s.live === s.title, title: s.title, errs: s.errs, busyAfter: s.busy }); };
  try {
    // ---------- A2: thao tac ----------
    await prep(3, 1);
    await focusSel('cart-drawer [data-quantity-action=increase]'); await op('plus', () => page.keyboard.press('Space'));
    await focusSel('cart-drawer [data-quantity-action=decrease]'); await op('minus', () => page.keyboard.press('Space'));
    await focusSel('cart-drawer [data-quantity-field]', 1); await page.keyboard.press('Control+A'); await page.keyboard.type('3'); await op('field-Enter', () => page.keyboard.press('Enter'));
    await focusSel('cart-drawer .cart-line-item__remove'); await op('remove-1 (Enter)', () => page.keyboard.press('Enter'));
    await focusSel('cart-drawer [data-quantity-action=increase]'); await op('plus-x5-fast', async () => { for (let i = 0; i < 5; i++) await page.keyboard.press('Space'); }, 3500);
    await focusSel('cart-drawer .cart-line-item__remove'); await op('remove-2 (Enter, consecutive)', () => page.keyboard.press('Enter'));
    await focusSel('cart-drawer .cart-line-item__remove'); await op('remove-last-line (Enter)', () => page.keyboard.press('Enter'), 2000);
    log('axe-empty', await axeDlg(page));

    // ---------- loi mang + 422 ----------
    await prep(1, 3);
    log('axe-normal', await axeDlg(page));
    await page.route('**/cart/change.js', (r) => r.abort());
    await focusSel('cart-drawer [data-quantity-action=increase]'); await op('network-error #1', () => page.keyboard.press('Space'), 2000);
    await focusSel('cart-drawer [data-quantity-action=increase]'); await op('network-error #2 (lap)', () => page.keyboard.press('Space'), 2000);
    log('network-error-axe', await axeDlg(page)); await page.screenshot({ path: path.join(OUT, 'network-error.png') });
    await page.unroute('**/cart/change.js');
    await page.reload({ waitUntil: 'load' }); await sleep(800); await observe(); await page.locator('[data-cart-drawer-trigger]').first().focus(); await page.keyboard.press('Enter'); await sleep(1500); await takeLive();
    await page.evaluate(() => { window.__errlog = []; const c = document.querySelector('#CartDrawer-Content'); new MutationObserver(() => { const e = document.querySelector('cart-drawer .cart-line-item__error'); if (!e) return; if (!e.__m) e.__m = 'n' + Math.random().toString(36).slice(2, 6); window.__errlog.push({ node: e.__m, text: e.textContent, role: e.getAttribute('role') }); }).observe(c, { childList: true, characterData: true, subtree: true }); });
    for (let i = 1; i <= 3; i++) {
      await focusSel('cart-drawer [data-quantity-field]'); await page.keyboard.press('Control+A'); await page.keyboard.type('99999');
      await op('422 #' + i, () => page.keyboard.press('Enter'), 2400);
      log('422-errlog-after-' + i, await page.evaluate(() => window.__errlog.splice(0)));
    }
    log('422-axe', await axeDlg(page)); await page.screenshot({ path: path.join(OUT, 'err422.png') });

    // ---------- A1: tuong phan chu loi theo scheme ----------
    await page.evaluate(Q);
    const contrast = await page.evaluate(async () => {
      const q = window.__q; const d = document.querySelector('dialog[open]'); const orig = d.className; const rows = [];
      const err = d.querySelector('.cart-line-item__error'); const prev = err.textContent; if (!prev) err.textContent = 'Sample error';
      for (const n of [1, 2, 3, 4]) {
        d.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const cs = getComputedStyle(err); const bg = q.bg(err); const fg = q.parse(cs.color);
        const row = { scheme: n, color: cs.color, bg: [bg.r, bg.g, bg.b].map(Math.round).join(','), fs: cs.fontSize, fw: cs.fontWeight, ratio: q.ratio(fg, bg), need: 4.5 };
        const blend = (f) => ({ r: f.r * 0.7 + bg.r * 0.3, g: f.g * 0.7 + bg.g * 0.3, b: f.b * 0.7 + bg.b * 0.3, a: 1 });
        row.ratioBusy07 = q.ratio(blend(fg), bg);
        const nm = d.querySelector('.cart-line-item__name'); if (nm) { const c = q.parse(getComputedStyle(nm).color); row.nameRatio = q.ratio(c, bg); row.nameRatioBusy07 = q.ratio(blend(c), bg); }
        const pr = d.querySelector('.cart-line-item__price'); if (pr) { const c = q.parse(getComputedStyle(pr).color); row.priceRatio = q.ratio(c, bg); row.priceRatioBusy07 = q.ratio(blend(c), bg); }
        rows.push(row);
      }
      d.className = orig; err.textContent = prev; return rows;
    });
    log('contrast-error-by-scheme', contrast);

    // ---------- A1: forced-colors ----------
    await page.emulateMedia({ forcedColors: 'active' }); await sleep(300);
    await page.keyboard.press('Tab'); await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-action=decrease]').focus()); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
    const fcInfo = async (label) => { const info = await page.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); const qi = document.querySelector('cart-drawer .quantity-input'); const qs = getComputedStyle(qi); const f = document.querySelector('cart-drawer .quantity-input__field'); const fs = getComputedStyle(f);
      const e = document.querySelector('cart-drawer .cart-line-item__error'); const es = getComputedStyle(e);
      return { active: a.getAttribute('aria-label') || a.className, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, qtyBorder: qs.borderTopStyle + ' ' + qs.borderTopWidth + ' ' + qs.borderTopColor, fieldBorder: fs.borderTopStyle + ' ' + fs.borderTopWidth, errColor: es.color, errText: e.textContent }; }); const li = page.locator('cart-drawer .cart-line-item').first(); await li.screenshot({ path: path.join(OUT, 'forced-' + label + '.png') }); return info; };
    log('forced-focus-plus', { ...(await page.evaluate(() => { document.querySelector('cart-drawer [data-quantity-action=increase]').focus(); return {}; })), ...(await fcInfo('plus')) });
    await page.evaluate(() => document.querySelector('cart-drawer .cart-line-item__remove').focus()); log('forced-focus-remove', await fcInfo('remove'));
    await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').focus()); log('forced-focus-field', await fcInfo('field'));
    await page.screenshot({ path: path.join(OUT, 'forced-dialog.png') });
    await page.emulateMedia({ forcedColors: 'none' });

    // ---------- A1: busy (tre response) ----------
    await page.route('**/cart/change.js', async (r) => { await sleep(5000); r.continue(); });
    await focusSel('cart-drawer [data-quantity-field]'); await page.keyboard.press('Control+A'); await page.keyboard.type('2');
    await page.evaluate(() => { window.__busy = []; const c = document.querySelector('#CartDrawer-Content'); new MutationObserver(() => window.__busy.push({ t: Math.round(performance.now()), busy: c.getAttribute('aria-busy') })).observe(c, { attributes: true, attributeFilter: ['aria-busy'] }); });
    await page.keyboard.press('Enter'); await sleep(700);
    const busyNow = await page.evaluate(() => { const c = document.querySelector('#CartDrawer-Content'); const cs = getComputedStyle(c); return { ariaBusy: c.getAttribute('aria-busy'), opacity: cs.opacity, cursor: cs.cursor, transitionDur: cs.transitionDuration, pointerEvents: cs.pointerEvents }; });
    log('busy-during-request', busyNow); await page.screenshot({ path: path.join(OUT, 'busy.png') });
    log('busy-axe', await axeDlg(page));
    await sleep(5500);
    log('busy-after', await page.evaluate(() => { const c = document.querySelector('#CartDrawer-Content'); return { ariaBusy: c.getAttribute('aria-busy'), opacity: getComputedStyle(c).opacity, mutations: window.__busy }; }));
    await page.unroute('**/cart/change.js');
    // reduced motion + busy
    await page.emulateMedia({ reducedMotion: 'reduce' });
    log('busy-reduced-motion-transition', await page.evaluate(() => getComputedStyle(document.querySelector('#CartDrawer-Content')).transitionDuration));
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // ---------- hoi quy /cart ----------
    await page.keyboard.press('Escape'); await sleep(300);
    await page.goto(new URL('/cart', page.url()).href, { waitUntil: 'load' }); await sleep(1000);
    log('cart-page-axe', await axe(page));
    const ring = [];
    for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const a = document.activeElement; if (!a || !a.closest || !a.closest('.cart-line-item, [data-key]')) return null; const cs = getComputedStyle(a); const m = a.matches(':focus-visible'); return { el: a.tagName + '.' + String(a.className).slice(0, 40), name: a.getAttribute('aria-label') || (a.textContent || '').trim().slice(0, 30), fv: m, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, shadow: cs.boxShadow.slice(0, 60) }; }); if (r) ring.push(r); }
    log('cart-page-tab-ring', ring);
    await page.screenshot({ path: path.join(OUT, 'cart-page-last-focus.png') });
  } catch (e) { R.error = String(e); console.error(e); }
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1));
  await browser.close();
})();
