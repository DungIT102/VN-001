/**
 * cart-drawer-t05-a11y.cjs — PRD-07 AC-T05-A1 (+ render N1): chuoi keo dai 1,5x (thay textContent/aria-label) o 320x640:
 * scrollWidth root + dialog panel/body/footer, anh, AX snapshot ten -/+/xoa/dong/Checkout/icon gio, tieu de drawer n=0/1/2 + data-live-updated + chu an bubble.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t05-a11y.cjs <outDir>
 * Chi chromium.
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = process.argv[2] || '.'; fs.mkdirSync(OUT, { recursive: true });
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)); };

const stretch = () => {
  const grow = (s) => s + ' ' + s.slice(0, Math.ceil(s.length / 2)); // 1,5x
  const done = [];
  const t = (el, tag) => {
    if (!el) return;
    const tn = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (tn.length) { tn.forEach((n) => (n.textContent = grow(n.textContent))); done.push(tag); }
  };
  const d = document.querySelector('dialog[open]');
  t(d.querySelector('[id$=-title]'), 'title');
  const sel = { name: '.cart-line-item__name', variant: '.cart-line-item__variant', price: '.cart-line-item__price', error: '.cart-line-item__error', emptyMsg: '.cart-drawer__empty-message', note: '#CartDrawer-Note-Summary', totalLabel: '.sn-cart-summary__row.body-md span:first-child', totalPrice: '[data-cart-total]', taxes: '.sn-cart-summary__taxes' };
  for (const [k, s] of Object.entries(sel)) d.querySelectorAll(s).forEach((e) => t(e, k));
  d.querySelectorAll('.cart-drawer__checkout, .cart-drawer__empty a').forEach((e) => { const inner = [e, ...e.querySelectorAll('*')].find((x) => [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())); t(inner, e.matches('a') ? 'emptyBtn' : 'checkout'); });
  d.querySelectorAll('[aria-label]').forEach((e) => { e.setAttribute('aria-label', grow(e.getAttribute('aria-label'))); done.push('aria:' + (e.getAttribute('data-quantity-action') || String(e.className).slice(0, 30))); });
  return done;
};
const measure = () => {
  const d = document.querySelector('dialog[open]');
  const de = document.documentElement; const rows = [{ el: 'documentElement', sw: de.scrollWidth, cw: de.clientWidth, over: de.scrollWidth > 320, body: document.body.scrollWidth }];
  [d, ...d.querySelectorAll('[class*="overlay-dialog__"], .cart-drawer__content, .cart-drawer__footer, .cart-drawer__items, form')].forEach((e) => rows.push({ el: e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0], sw: e.scrollWidth, cw: e.clientWidth, over: e.scrollWidth > e.clientWidth }));
  const out = [...d.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > 320.5 || r.left < -0.5) && !e.closest('.visually-hidden'); }).slice(0, 8).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' L' + Math.round(e.getBoundingClientRect().left) + ' R' + Math.round(e.getBoundingClientRect().right));
  return { rows, outsideViewport: out };
};
const dlgSnap = (page) => page.locator('dialog[open]').ariaSnapshot();

(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: 320, height: 640 } });
  const open = async () => { await page.locator('[data-cart-drawer-trigger]').first().focus(); await page.keyboard.press('Enter'); await sleep(1500); };
  const pass = async (label) => {
    const done = await page.evaluate(stretch); await sleep(300);
    const m = await page.evaluate(measure); await page.screenshot({ path: path.join(OUT, label + '.png') });
    log(label, { stretched: done, outsideViewport: m.outsideViewport, over: m.rows.filter((r) => r.over), rows: m.rows.map((r) => r.el + ' ' + r.sw + '/' + r.cw) });
    return dlgSnap(page);
  };
  try {
    await seedCart(page, { lines: 3, qty: 1 }); await page.reload({ waitUntil: 'load' }); await sleep(800);
    log('header-cart-ax', await page.locator('[data-cart-drawer-trigger]').first().ariaSnapshot());
    await open();
    log('ax-before-stretch', await dlgSnap(page));
    log('ax-after-stretch-normal', await pass('t05-normal-3lines'));
    // 422 that
    await page.reload({ waitUntil: 'load' }); await sleep(800); await open();
    await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').focus()); await page.keyboard.press('Control+A'); await page.keyboard.type('99999'); await page.keyboard.press('Enter'); await sleep(2400);
    log('422-text', await page.evaluate(() => [...document.querySelectorAll('cart-drawer .cart-line-item__error')].map((e) => e.textContent).filter(Boolean)));
    await pass('t05-422');
    // loi mang
    await page.reload({ waitUntil: 'load' }); await sleep(800); await open();
    await page.route('**/cart/change.js', (r) => r.abort());
    await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-action=increase]').focus()); await page.keyboard.press('Space'); await sleep(2000);
    log('net-text', await page.evaluate(() => [...document.querySelectorAll('cart-drawer .cart-line-item__error')].map((e) => e.textContent).filter(Boolean)));
    await pass('t05-network'); await page.unroute('**/cart/change.js');
    // ghi chu mo
    await page.reload({ waitUntil: 'load' }); await sleep(800); await open();
    log('note-present', await page.evaluate(() => { const d = document.querySelector('[data-cart-tool="note"]'); if (d) d.open = true; return !!d; }));
    await pass('t05-note-open');
    // rong
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); await page.reload({ waitUntil: 'load' }); await sleep(800); await open();
    log('empty-ax-before', await dlgSnap(page));
    log('ax-after-stretch-empty', await pass('t05-empty'));
    // tieu de n = 0,1,2
    const titles = [];
    for (const n of [0, 1, 2]) {
      if (n === 0) await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); else await seedCart(page, { lines: n, qty: 1 });
      await page.reload({ waitUntil: 'load' }); await sleep(800);
      const r = await page.evaluate(() => ({ title: document.querySelector('#CartDrawer-Dialog-title').textContent.trim(), liveUpdated: document.querySelector('#CartDrawer-Content').dataset.liveUpdated, liveRemoved: document.querySelector('#CartDrawer-Content').dataset.liveRemoved, bubbleHidden: [...document.querySelectorAll('.site-header__cart .visually-hidden')].map((e) => e.textContent.trim()) }));
      r.n = n; r.cartJsCount = await page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count); titles.push(r);
    }
    log('titles', titles);
  } catch (e) { R.error = String(e); console.error(e); }
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1));
  await browser.close();
})();
