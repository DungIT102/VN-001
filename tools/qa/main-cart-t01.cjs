// PRD-18 main-cart Task.01b: N1 (thu tu block, gio trong), A1 (h1, ten aside, id trung khi drawer mo, axe .main-cart), P1 (so node) - Chromium 1440x900.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... [CART_VARIANT_IDS=a,b,c] MSYS_NO_PATHCONV=1 node qa/main-cart-t01.cjs [out.json]
// F1 = /cart (gio 2 dong, template cart.json), F2 = /cart?view=qa-main-cart (thu tu dao, gio 1 dong), gio 0 dong = /cart sau cart/clear.js.
// Khong tinh #CartDrawer (tru phep dem id trung), header, footer. Thoat 0 PASS, 1 FAIL, 3 loi chay (429 -> BLOCKED_429).
const fs = require('fs');
const { openPreview, settle, safeGoto } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const OUT = process.argv[2];
const CLS = ['cart-totals', 'cart-note', 'cart-checkout', 'cart-payment'];
const NAMES = { 'cart-totals': 'Totals', 'cart-note': 'Note', 'cart-checkout': 'Checkout', 'cart-payment': 'Payment' };

const summaryOrder = (page) => page.evaluate(({ CLS, NAMES }) => {
  const asides = document.querySelectorAll('.main-cart aside');
  const aside = document.querySelector('.main-cart aside.main-cart__summary');
  const order = aside ? [...aside.children].map((el) => CLS.find((c) => el.classList.contains(c) || el.querySelector(':scope > .' + c))).filter(Boolean).map((c) => NAMES[c]) : [];
  return { asideCount: asides.length, order };
}, { CLS, NAMES });

const clearCart = (page) => page.evaluate(async () => {
  const r = await fetch((window.Shopify?.routes?.root || '/') + 'cart/clear.js', { method: 'POST' });
  return r.status;
});

(async () => {
  const { browser, context, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 } });
  const res = { date: new Date().toISOString(), viewport: '1440x900', base: process.env.QA_BASE };
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) { /* iframe sandbox */ } });

    // F1: 2 dong
    const cart2 = await seedCart(page, { lines: 2 });
    res.f1Cart = { lines: cart2.items.length };
    await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
    res.f1 = await summaryOrder(page);
    res.f1.expected = ['Totals', 'Note', 'Checkout', 'Payment'];
    res.f1.pass = JSON.stringify(res.f1.order) === JSON.stringify(res.f1.expected) && res.f1.asideCount === 1;

    // P1 tham khao (node)
    res.nodes = await page.evaluate(() => ({
      aside: document.querySelector('.main-cart aside')?.querySelectorAll('*').length,
      line1: document.querySelector('[data-cart-items] > li')?.querySelectorAll('*').length,
      line2: document.querySelectorAll('[data-cart-items] > li')[1]?.querySelectorAll('*').length,
    }));

    // A1: h1, ten aside
    res.a1 = await page.evaluate(() => {
      const aside = document.querySelector('.main-cart aside');
      const lb = aside?.getAttribute('aria-labelledby');
      const name = lb ? (document.getElementById(lb)?.textContent || '').trim() : (aside?.getAttribute('aria-label') || '').trim();
      return { h1InMainCart: document.querySelectorAll('.main-cart h1').length, h1InDocument: document.querySelectorAll('h1').length, asideNameSource: lb || 'aria-label', asideName: name };
    });
    // axe .main-cart (drawer dong), sau settle
    await settle(page, '.main-cart');
    const axe = await new AxeBuilder({ page }).include('.main-cart').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    res.a1.axe = { violations: axe.violations.length, detail: axe.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')) })) };

    // Mo drawer bang nut gio o header (scrollY = 0 nen header hien; click theo toa do), roi dem id trung toan tai lieu
    const box = await page.locator('[data-cart-drawer-trigger]').first().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 5000 });
    await settle(page, 'cart-drawer');
    res.a1.duplicateIds = await page.evaluate(() => {
      const count = {};
      document.querySelectorAll('[id]').forEach((el) => { count[el.id] = (count[el.id] || 0) + 1; });
      return {
        drawerOpen: !!document.querySelector('cart-drawer dialog')?.open,
        totalIds: Object.keys(count).length,
        svgPiIds: [...document.querySelectorAll('svg[id^="pi-"], svg [id^="pi-"]')].length,
        duplicates: Object.entries(count).filter(([, n]) => n > 1).map(([id, n]) => ({ id, n })),
      };
    });
    await page.keyboard.press('Escape');

    // F2: 1 dong, thu tu dao
    await seedCart(page, { lines: 1 });
    await safeGoto(page, new URL('/cart?view=qa-main-cart', page.url()).href, { waitUntil: 'load' });
    res.f2 = await summaryOrder(page);
    res.f2.expected = ['Payment', 'Checkout', 'Note', 'Totals'];
    res.f2.pass = JSON.stringify(res.f2.order) === JSON.stringify(res.f2.expected) && res.f2.asideCount === 1;

    // Gio 0 dong
    res.clearStatus = await clearCart(page);
    await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
    res.empty = await page.evaluate(() => {
      const root = document.querySelector('.main-cart');
      const btn = root?.querySelector('.main-cart__empty a, .main-cart__empty button');
      return {
        asideCount: root?.querySelectorAll('aside').length ?? -1,
        message: root?.querySelector('.main-cart__empty-message')?.textContent.trim() || '',
        buttonText: btn?.textContent.trim() || '', buttonHref: btn?.getAttribute('href') || '',
        h1: root?.querySelectorAll('h1').length ?? -1,
      };
    });
    res.empty.pass = res.empty.asideCount === 0 && !!res.empty.message && !!res.empty.buttonText;
    res.pageErrors = errors;

    res.AC = {
      'T01b-N1': res.f1.pass && res.f2.pass && res.empty.pass,
      'T01b-A1': res.a1.h1InMainCart === 1 && !!res.a1.asideName && res.a1.duplicateIds.duplicates.length === 0 && res.a1.axe.violations === 0 && res.a1.duplicateIds.drawerOpen,
    };
    console.log(JSON.stringify(res, null, 2));
    if (OUT) fs.writeFileSync(OUT, JSON.stringify(res, null, 2));
    process.exitCode = Object.values(res.AC).every(Boolean) ? 0 : 1;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(3); });
