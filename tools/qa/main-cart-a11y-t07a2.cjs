/**
 * main-cart-a11y-t07a2.cjs — PRD-18 T07-A2: (a) ban phim tron luong 1440, (b) 320 (=400%) gio F1 + rong, (c) forced-colors 1440/375, (d) 1,5x khi JS tat 320/375 (+ 2.5.8 link ten SP).
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-a11y-t07a2.cjs <outDir> [a,b,c,d]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const OUT = process.argv[2] || path.join(__dirname, '.state');
const parts = (process.argv[3] || 'a,b,c,d').split(',');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INTERACTIVE = '.main-cart a[href], .main-cart button, .main-cart input:not([type=hidden]), .main-cart textarea, .main-cart select';

const describe = () => {
  const a = document.activeElement; if (!a || a === document.body) return { kind: 'BODY', inMain: false };
  const ln = a.closest('[data-key]'); const keys = [...document.querySelectorAll('.main-cart [data-key]')].map((l) => l.dataset.key);
  const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
  const kind = a.matches('[data-quantity-action]') ? 'btn:' + a.dataset.quantityAction : a.matches('[data-quantity-field]') ? 'field' : a.matches('.cart-line-item__remove') ? 'remove' : a.tagName.toLowerCase() + (a.name ? '[' + a.name + ']' : '') + (a.hasAttribute('data-cart-items') ? '[data-cart-items]' : '') + (a.className && typeof a.className === 'string' ? '.' + a.className.split(' ')[0] : '');
  return { kind, line: ln ? keys.indexOf(ln.dataset.key) : null, inMain: !!a.closest('.main-cart'), text: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30), rect: [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)], outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, boxShadow: cs.boxShadow.slice(0, 70), focusVisible: a.matches(':focus-visible') };
};
const ringOk = (s) => (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');

(async () => {
  const out = { parts, console: [] };
  const { browser, context, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  page.on('pageerror', (e) => out.console.push(String(e).slice(0, 200)));
  const act = () => page.evaluate(describe);
  const fresh = async (qty = 1, empty = false) => {
    await page.goto(origin + '/', { waitUntil: 'load' });
    if (empty) await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); else await seedCart(page, { lines: 2, qty });
    await page.goto(origin + '/cart', { waitUntil: 'load' });
    await page.locator(empty ? '.main-cart__empty-message' : '.main-cart [data-key]').first().waitFor();
    await sleep(400); await page.evaluate(() => document.activeElement && document.activeElement.blur());
  };
  const cartJs = async () => (await context.request.get(origin + '/cart.js')).json();
  const tabTo = async (pred, max = 60) => {
    for (const dir of ['Tab', 'Shift+Tab']) for (let i = 0; i < max; i++) { const a = await act(); if (pred(a)) return a; await page.keyboard.press(dir); }
    return null;
  };
  try {
    if (parts.includes('a')) {
      const A = { steps: [], stops: [] };
      await fresh(1);
      A.tabindexPositive = await page.evaluate(() => [...document.querySelectorAll('.main-cart [tabindex]')].filter((e) => e.tabIndex > 0 && +e.getAttribute('tabindex') > 0).length);
      A.expectedInteractive = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.disabled; }).length, INTERACTIVE);
      // Tab tu dau trang
      let entered = false, left = false;
      for (let i = 0; i < 90 && !left; i++) {
        await page.keyboard.press('Tab'); const d = await act();
        if (d.inMain) { entered = true; A.stops.push(d); if (A.stops.length === 2 || /note|textarea/.test(d.kind)) await page.screenshot({ path: path.join(OUT, 'a-focus-' + A.stops.length + '.png') }); } else if (entered) left = true;
      }
      A.enteredMain = entered; A.leftMain = left; A.tabStopsInMain = A.stops.length;
      const key = (s) => s.rect[1] * 10000 + s.rect[0];
      // thu tu doc: hang (y) tang dan; cung hang thi x tang; cho phep sai so 8px tren y
      let orderOk = true; const viol = [];
      for (let i = 1; i < A.stops.length; i++) { const p = A.stops[i - 1].rect, c = A.stops[i].rect; const sameRow = Math.abs(c[1] - p[1]) < 24; if (!(c[1] > p[1] + 8 || (sameRow && c[0] >= p[0] - 1))) { orderOk = false; viol.push([A.stops[i - 1].kind + '@' + p, A.stops[i].kind + '@' + c]); } }
      A.visualOrderOk = orderOk; A.visualOrderViolations = viol;
      A.ringAll = A.stops.every(ringOk); A.ringMissing = A.stops.filter((s) => !ringOk(s)).map((s) => s.kind);
      // luong thao tac
      const wait = async (pred) => { const t0 = Date.now(); let c; do { c = await cartJs(); if (pred(c)) return c; await sleep(250); } while (Date.now() - t0 < 6000); return c; };
      const step = async (name, pred, keyAct, cartPred) => {
        const t = await tabTo(pred); if (!t) { A.steps.push({ name, pass: false, note: 'cannot Tab to target' }); return; }
        const before = t; await keyAct(); const c = cartPred ? await wait(cartPred) : null; await sleep(500); await settle(page, '.main-cart');
        const after = await act(); A.steps.push({ name, pass: cartPred ? cartPred(c) : true, qty: c && c.items.map((i) => i.quantity), before: before.kind + '@line' + before.line, after: after.kind + '@line' + after.line + ' inMain=' + after.inMain, ring: ringOk(after) });
      };
      await step('plus Enter', (d) => d.kind === 'btn:increase' && d.line === 0, () => page.keyboard.press('Enter'), (c) => c.items[0].quantity === 2);
      await step('minus Space', (d) => d.kind === 'btn:decrease' && d.line === 0, () => page.keyboard.press('Space'), (c) => c.items[0].quantity === 1);
      await step('field 3 + Enter', (d) => d.kind === 'field' && d.line === 0, async () => { await page.keyboard.press('Control+A'); await page.keyboard.type('3'); await page.keyboard.press('Enter'); }, (c) => c.items[0].quantity === 3);
      await step('remove line2 Enter', (d) => d.kind === 'remove' && d.line === 1, () => page.keyboard.press('Enter'), (c) => c.items.length === 1);
      const afterRemove = await act(); A.afterRemoveFocus = { kind: afterRemove.kind, inMain: afterRemove.inMain, notBody: afterRemove.kind !== 'BODY' };
      await step('note typing', (d) => /textarea/.test(d.kind), async () => { await page.keyboard.type('ghi chu a11y'); }, null);
      A.noteValue = await page.locator('.main-cart textarea[name=note]').inputValue().catch(() => null);
      const co = await tabTo((d) => /cart-checkout__button|checkout/i.test(d.kind + d.text));
      A.checkoutFocus = co && { kind: co.kind, text: co.text, ring: ringOk(co) };
      await page.screenshot({ path: path.join(OUT, 'a-focus-checkout.png') });
      A.pass = entered && left && A.tabindexPositive === 0 && A.visualOrderOk && A.ringAll && A.steps.every((s) => s.pass && s.ring !== false) && A.afterRemoveFocus.inMain && A.noteValue === 'ghi chu a11y' && !!co && co.ring;
      A.stopsSummary = A.stops.map((s) => s.kind + (s.line != null ? '@' + s.line : '') + ' ' + s.rect.join(','));
      out.a = A;
    }
    if (parts.includes('b')) {
      out.b = {};
      for (const empty of [false, true]) {
        await page.setViewportSize({ width: 320, height: 800 }); await fresh(1, empty); await settle(page, '.main-cart');
        const m = await page.evaluate((sel) => {
          const root = document.documentElement; const res = { scrollWidth: root.scrollWidth, cut: [] }; let n = 0;
          document.querySelectorAll(sel).forEach((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); if (!r.width && !r.height || s.visibility === 'hidden') return; n++; if (r.right > root.clientWidth + 1 || r.left < -1) res.cut.push(e.tagName + '.' + String(e.className).slice(0, 40) + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); });
          res.controls = n; return res;
        }, INTERACTIVE);
        const visible = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }).length, INTERACTIVE);
        let reached = 0; let entered = false, left = false; const seen = new Set();
        for (let i = 0; i < 90 && !left; i++) { await page.keyboard.press('Tab'); const d = await act(); if (d.inMain) { entered = true; const k = d.kind + d.line + d.text + d.rect.join(); if (!seen.has(k)) { seen.add(k); reached++; } } else if (entered) left = true; }
        await settle(page, '.main-cart');
        const ax = await new AxeBuilder({ page }).include('.main-cart').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        await page.screenshot({ path: path.join(OUT, 'b-320-' + (empty ? 'empty' : 'f1') + '.png'), fullPage: true });
        const r = { ...m, visibleControls: visible, tabReached: reached, axe: ax.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')) })) };
        r.pass = m.scrollWidth <= 320 && !m.cut.length && reached >= visible && !r.axe.length;
        out.b[empty ? 'empty' : 'f1'] = r;
      }
    }
    if (parts.includes('c')) {
      out.c = {};
      await page.emulateMedia({ forcedColors: 'active' });
      for (const w of [1440, 375]) {
        await page.setViewportSize({ width: w, height: 900 }); await fresh(1); await settle(page, '.main-cart');
        const sels = { minus: '.main-cart [data-quantity-action=decrease]', plus: '.main-cart [data-quantity-action=increase]', qtyField: '.main-cart [data-quantity-field]', qtyBox: '.main-cart .quantity-input', note: '.main-cart textarea[name=note]', checkout: '.main-cart .cart-checkout__button', remove: '.main-cart .cart-line-item__remove' };
        const props = await page.evaluate((sels) => Object.fromEntries(Object.entries(sels).map(([k, s]) => { const e = document.querySelector(s); if (!e) return [k, { found: false }]; const c = getComputedStyle(e), r = e.getBoundingClientRect(); const side = (x) => c['border' + x + 'Style'] + ' ' + c['border' + x + 'Width'] + ' ' + c['border' + x + 'Color']; return [k, { found: true, visible: r.width > 0 && r.height > 0, rect: [Math.round(r.width), Math.round(r.height)], color: c.color, bg: c.backgroundColor, borderTop: side('Top'), borderBottom: side('Bottom'), borderLeft: side('Left'), outline: c.outlineStyle, textDecoration: c.textDecorationLine, hasBoundary: ['Top', 'Right', 'Bottom', 'Left'].some((x) => c['border' + x + 'Style'] !== 'none' && parseFloat(c['border' + x + 'Width']) > 0) }]; })), sels);
        const focus = {};
        for (const k of ['minus', 'plus', 'qtyField', 'note', 'checkout', 'remove']) {
          await page.evaluate(() => document.activeElement && document.activeElement.blur());
          const t = await tabTo((d) => d.inMain && (({ minus: d.kind === 'btn:decrease', plus: d.kind === 'btn:increase', qtyField: d.kind === 'field', note: /textarea/.test(d.kind), checkout: /checkout/.test(d.kind), remove: d.kind === 'remove' })[k]));
          if (t) { await settle(page, '.main-cart'); const d = await act(); focus[k] = { outline: d.outlineStyle + ' ' + d.outlineWidth + ' ' + d.outlineColor, boxShadow: d.boxShadow, ring: ringOk(d) }; if (k === 'plus' || k === 'checkout') await page.screenshot({ path: path.join(OUT, 'c-' + w + '-focus-' + k + '.png') }); } else focus[k] = { reached: false };
        }
        await page.screenshot({ path: path.join(OUT, 'c-' + w + '.png'), fullPage: true });
        out.c[w] = { props, focus };
      }
      await page.emulateMedia({ forcedColors: 'none' });
    }
    if (parts.includes('d')) {
      out.d = {};
      await page.setViewportSize({ width: 375, height: 900 }); await fresh(1);
      const st = await context.storageState();
      const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: st.cookies, origins: [] } });
      const np = await ctx.newPage();
      for (const w of [320, 375]) {
        await np.setViewportSize({ width: w, height: 800 });
        const resp = await np.goto(origin + '/cart', { waitUntil: 'load' });
        const stretch = () => {
          const wk = document.createTreeWalker(document.querySelector('.main-cart'), NodeFilter.SHOW_TEXT); const nodes = []; let n; while ((n = wk.nextNode())) nodes.push(n);
          let c = 0; for (const t of nodes) { const p = t.parentElement; if (!p || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(p.tagName)) continue; const s = t.textContent.trim(); if (!/[A-Za-zÀ-ỹ]{2}/.test(s)) continue; const words = s.split(/\s+/); const extra = words.length > 1 ? words.slice(0, Math.ceil(words.length / 2)).join(' ') : s.slice(0, Math.ceil(s.length / 2)); t.textContent = t.textContent.replace(s, s + (words.length > 1 ? ' ' : '') + extra); c++; } return c;
        };
        const measure = () => {
          const root = document.documentElement; const res = { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, update: null, clipped: [], small: [], offscreen: [] };
          document.querySelectorAll('.main-cart a[href], .main-cart button, .main-cart input:not([type=hidden]), .main-cart textarea').forEach((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); if ((!r.width && !r.height) || cs.display === 'none' || cs.visibility === 'hidden') return; const id = e.tagName + '.' + String(e.className).slice(0, 40) + ' "' + (e.textContent || '').trim().slice(0, 25) + '"';
            if (e.matches('.main-cart__update')) res.update = { sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, w: Math.round(r.width), h: Math.round(r.height), overflow: cs.overflow, textClipped: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 };
            if (e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA' && (e.scrollWidth > e.clientWidth + 1)) res.clipped.push(id + ' ' + e.scrollWidth + '>' + e.clientWidth);
            if (r.width < 24 || r.height < 24) res.small.push({ id, w: Math.round(r.width), h: Math.round(r.height) });
            if (r.right > root.clientWidth + 1 || r.left < -1) res.offscreen.push(id); });
          return res;
        };
        const before = await np.evaluate(measure); const n = await np.evaluate(stretch); const after = await np.evaluate(measure);
        await np.screenshot({ path: path.join(OUT, 'd-nojs-' + w + '.png'), fullPage: true });
        out.d[w] = { status: resp && resp.status(), stretched: n, before: { scrollWidth: before.scrollWidth, update: before.update }, after, pass: after.scrollWidth <= w && !!after.update && !after.update.textClipped && !after.small.length && !after.offscreen.length };
      }
      await ctx.close();
    }
    if (parts.includes('e')) {
      await page.setViewportSize({ width: 375, height: 900 }); await fresh(1); await settle(page, '.main-cart');
      out.e = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.main-cart a[href], .main-cart button, .main-cart input:not([type=hidden]), .main-cart textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
        const rects = all.map((e) => ({ e, r: e.getBoundingClientRect() }));
        return rects.filter(({ r }) => r.height < 24 || r.width < 24).map(({ e, r }) => { const cx = r.x + r.width / 2, cy = r.y + r.height / 2; const hits = rects.filter((o) => o.e !== e).filter((o) => { const nx = Math.max(o.r.left, Math.min(cx, o.r.right)), ny = Math.max(o.r.top, Math.min(cy, o.r.bottom)); return Math.hypot(cx - nx, cy - ny) < 12; }).map((o) => o.e.tagName + '.' + String(o.e.className).slice(0, 30)); return { el: e.tagName + '.' + String(e.className).slice(0, 40) + ' "' + e.textContent.trim().slice(0, 30) + '"', w: Math.round(r.width), h: Math.round(r.height), circle24Overlaps: hits, pass: !hits.length }; });
      });
    }
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(path.join(OUT, 'main-cart-t07a2.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
