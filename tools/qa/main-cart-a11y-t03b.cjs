/**
 * main-cart-a11y-t03b.cjs — PRD-18 Task.03b T03b-A1: ban phim that tren /cart (F1, gio 2 dong). Khong click, khong hover.
 * 2.1.1 Enter/Space chay (ca "lan dau" = module chua nap, va "sau"); 2.4.3 focus giu dieu khien / dong ke / [data-cart-items]; 2.1.2 Tab ra khoi .main-cart va Shift+Tab quay lai; axe .main-cart sau doi so.
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-a11y-t03b.cjs <out.json> [chromium|firefox]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';

(async () => {
  const out = { engine, cases: [], tabOrder: null, axe: [], console: [] };
  const { browser, context, page } = await openPreview({ path: '/cart', browserName: engine, viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  let navs = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs++; });
  page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
  const cartJs = async () => (await context.request.get(origin + '/cart.js')).json();
  const fresh = async (qty) => {
    await page.goto(origin + '/', { waitUntil: 'load' });
    await seedCart(page, { lines: 2, qty });
    await page.goto(origin + '/cart', { waitUntil: 'load' });
    await page.locator('.main-cart [data-key]').first().waitFor();
    await sleep(400);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    navs = 0;
  };
  // mo ta phan tu dang focus: loai + key dong
  const active = () => page.evaluate(() => {
    const a = document.activeElement; if (!a) return null;
    const ln = a.closest('[data-key]');
    const kind = a.matches('[data-quantity-action]') ? 'btn:' + a.dataset.quantityAction : a.matches('[data-quantity-field]') ? 'field' : a.matches('.cart-line-item__remove') ? 'remove' : (a.tagName.toLowerCase() + (a.name ? '[' + a.name + ']' : '') + (a.id ? '#' + a.id : '') + (a.hasAttribute('data-cart-items') ? '[data-cart-items]' : ''));
    const keys = [...document.querySelectorAll('.main-cart [data-key]')].map((l) => l.dataset.key);
    return { kind, key: ln ? ln.dataset.key : null, lineIdx: ln ? keys.indexOf(ln.dataset.key) : null, inMain: !!a.closest('.main-cart'), isItems: a.hasAttribute('data-cart-items'), text: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40) };
  });
  const same = (a, b) => a && b && a.kind === b.kind && a.key === b.key;
  const tabTo = async (kind, lineIdx, max = 40) => {
    const keys = await page.evaluate(() => [...document.querySelectorAll('.main-cart [data-key]')].map((l) => l.dataset.key));
    const want = keys[lineIdx];
    for (const dir of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < max; i++) {
        const a = await active();
        if (a && a.kind === kind && a.key === want) return a;
        await page.keyboard.press(dir);
      }
    }
    return null;
  };
  const waitCart = async (pred) => { const t0 = Date.now(); let c; do { c = await cartJs(); if (pred(c)) return c; await sleep(250); } while (Date.now() - t0 < 6000); return c; };
  const doAxe = async (label) => {
    await settle(page, '.main-cart');
    const r = await new AxeBuilder({ page }).include('.main-cart').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    out.axe.push({ label, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')) })) });
  };
  // mot thao tac: tab toi dieu khien, thao tac, so /cart.js, do focus
  const op = async (phase, name, kind, lineIdx, act, pred, expectFocus) => {
    navs = 0;
    const startedAt = await tabTo(kind, lineIdx);
    if (!startedAt) { out.cases.push({ phase, op: name, pass: false, note: 'cannot Tab to ' + kind + ' line ' + lineIdx }); return; }
    const before = await active();
    await act();
    const c = await waitCart(pred);
    await sleep(500); await settle(page, '.main-cart');
    const after = await active();
    const ok = pred(c);
    const focusOk = expectFocus ? expectFocus(after, before, c) : same(before, after);
    out.cases.push({ phase, op: name, key: 'Tab->' + kind + '/line' + lineIdx, cartQty: c.items.map((i) => i.quantity), operated: ok, navigations: navs, focusBefore: before, focusAfter: after, focusOk, pass: ok && navs === 0 && focusOk });
    return c;
  };
  try {
    // "lan dau": trang vua tai, module chua nap, chi Tab
    await fresh(1);
    await op('first', 'plus Enter', 'btn:increase', 0, () => page.keyboard.press('Enter'), (c) => c.items[0].quantity === 2);
    await doAxe('after first plus');
    await fresh(1);
    await op('first', 'field type 3 + Enter', 'field', 0, async () => { await page.keyboard.press('Control+A'); await page.keyboard.type('3'); await page.keyboard.press('Enter'); }, (c) => c.items[0].quantity === 3);
    await fresh(2);
    await op('first', 'minus Space', 'btn:decrease', 0, () => page.keyboard.press('Space'), (c) => c.items[0].quantity === 1);
    // "sau": chuoi tren trang da nap module
    await fresh(1);
    await op('after', 'plus Enter (loads module)', 'btn:increase', 0, () => page.keyboard.press('Enter'), (c) => c.items[0].quantity === 2);
    await op('after', 'plus Space', 'btn:increase', 0, () => page.keyboard.press('Space'), (c) => c.items[0].quantity === 3);
    await op('after', 'minus Space', 'btn:decrease', 0, () => page.keyboard.press('Space'), (c) => c.items[0].quantity === 2);
    await op('after', 'minus Enter', 'btn:decrease', 0, () => page.keyboard.press('Enter'), (c) => c.items[0].quantity === 1);
    await op('after', 'field type 4 + Enter', 'field', 0, async () => { await page.keyboard.press('Control+A'); await page.keyboard.type('4'); await page.keyboard.press('Enter'); }, (c) => c.items[0].quantity === 4);
    await doAxe('after field change');
    // xoa dong 2 (Enter tren link): focus -> dong ke
    const keysBefore = (await cartJs()).items.map((i) => i.key);
    await op('after', 'remove line2 Enter', 'remove', 1, () => page.keyboard.press('Enter'), (c) => c.items.length === 1,
      (a, b, c) => !!a && a.inMain && (a.isItems || a.key === c.items[0].key));
    await doAxe('after remove line2');
    await op('after', 'remove last line Enter', 'remove', 0, () => page.keyboard.press('Enter'), (c) => c.items.length === 0,
      () => true);
    out.cases[out.cases.length - 1].note = 'last line removed: empty state belongs to Task.04, focus recorded only';
    out.cases[out.cases.length - 1].pass = out.cases[out.cases.length - 1].operated && out.cases[out.cases.length - 1].navigations === 0;
    // remove "lan dau" voi dong 2
    await fresh(1);
    await op('first', 'remove line2 Enter', 'remove', 1, () => page.keyboard.press('Enter'), (c) => c.items.length === 1,
      (a, b, c) => !!a && a.inMain && (a.isItems || a.key === c.items[0].key));

    // 2.1.2: Tab het .main-cart roi ra ngoai, Shift+Tab quay lai
    await fresh(1);
    await page.keyboard.press('Tab');
    const fwd = []; let left = false; let guard = 0;
    // dua ve phan tu dau tien trong .main-cart
    await page.evaluate(() => { const f = document.querySelector('.main-cart a[href],.main-cart button,.main-cart input'); f.focus(); f.blur(); });
    for (let i = 0; i < 80 && !left; i++) {
      await page.keyboard.press('Tab'); const a = await active(); guard++;
      if (a && a.inMain) fwd.push(a.kind + (a.key ? '@' + a.lineIdx : '') + (a.text ? ' "' + a.text + '"' : '')); else if (fwd.length) left = true;
    }
    const outside = await active();
    const back = []; let reachedFirst = false;
    for (let i = 0; i < 80 && !reachedFirst; i++) {
      await page.keyboard.press('Shift+Tab'); const a = await active();
      if (a && a.inMain) { back.push(a.kind + (a.key ? '@' + a.lineIdx : '')); if (back.length >= fwd.length) reachedFirst = true; }
    }
    out.tabOrder = { forward: fwd, leftSection: left, firstOutside: outside && (outside.kind + ' ' + outside.text), backward: back, shiftTabReturned: reachedFirst, pass: left && reachedFirst };
    out.cases.push({ phase: 'trap', op: '2.1.2 Tab out + Shift+Tab back', pass: left && reachedFirst });
    out.allPass = out.cases.every((c) => c.pass !== false) && out.axe.every((a) => !a.violations.length);
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'main-cart-a11y-t03b.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
