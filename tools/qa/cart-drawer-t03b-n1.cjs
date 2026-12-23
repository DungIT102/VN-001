/**
 * cart-drawer-t03b-n1.cjs — PRD-07 Task.03b: N1 (+, -, field+Enter, xoa, ghi chu, xoa dong cuoi), N2 (5 click nhanh, cart:refresh), P1-request,
 * block (chan module), s422 (vuot kho). So DOM voi /cart.js sau moi buoc; dem request Cart API.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03b-n1.cjs <out.json> [chromium|firefox] [main|block|s422] [variantId422]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';
const mode = process.argv[4] || 'main';
const PATH = '/?view=qa-cart-drawer';
(async () => {
  const out = { engine, mode, steps: [], console: [], failedReq: [], p1: {} };
  const { browser, context, page } = await openPreview({ path: PATH, browserName: engine, viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  let log = [];
  const tag = (u) => { const p = new URL(u).pathname + new URL(u).search; return p; };
  try {
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('request', (r) => { const t = tag(r.url()); if (/cart-drawer-update|\/cart\/|\/cart\.js|sections=|section_id=/.test(t)) log.push(r.method() + ' ' + t.slice(0, 90)); });
    page.on('response', (r) => { if (r.status() >= 400) out.failedReq.push(r.status() + ' ' + tag(r.url()).slice(0, 90)); });
    if (mode === 'block') await page.route(/cart-drawer-update/, (r) => r.abort());
    const cartJs = async () => (await (await context.request.get(origin + '/cart.js')).json());
    const dom = () => page.evaluate(() => {
      const el = document.querySelector('cart-drawer'); const d = el.querySelector('dialog');
      const lines = [...el.querySelectorAll('[data-key]')].map((l) => ({ key: l.dataset.key, q: l.querySelector('[data-quantity-field]') && l.querySelector('[data-quantity-field]').value }));
      const f = el.querySelector('.overlay-dialog__footer');
      const c = document.querySelector('[data-cart-count]');
      return { open: d.open, lines, title: (el.querySelector('#CartDrawer-Dialog-title') || {}).textContent, count: c ? c.textContent.trim() : null, footer: f ? f.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : null, empty: !!el.querySelector('.cart-drawer__empty-message'), busy: !!el.querySelector('#CartDrawer-Content[aria-busy]'), url: location.pathname + location.search, note: (el.querySelector('#CartDrawer-Note') || {}).value };
    });
    const idle = () => page.waitForFunction(() => !document.querySelector('#CartDrawer-Content[aria-busy]'), null, { timeout: 8000 }).catch(() => {});
    const step = async (name, fn, expectReq) => {
      log = []; await fn(); await sleep(150); await idle(); await sleep(300);
      const c = await cartJs(); const d = await dom();
      const cl = c.items.map((i) => ({ key: i.key, q: String(i.quantity) }));
      const match = JSON.stringify(cl) === JSON.stringify(d.lines.map((l) => ({ key: l.key, q: l.q })));
      const countOk = d.count === null ? null : ((d.count.match(/\d+/) || [''])[0]) === String(c.item_count) || (c.item_count === 0);
      const s = { name, req: log.slice(), nReq: log.length, cart: { item_count: c.item_count, total: c.total_price, lines: cl }, dom: d, linesMatch: match, countOk, dialogOpen: d.open, urlOk: d.url === PATH };
      out.steps.push(s); return s;
    };
    const openDrawer = async () => { await page.locator('[data-cart-drawer-trigger]').first().click(); await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 4000 }); await sleep(600); };
    const line = (i) => page.locator('cart-drawer [data-key]').nth(i);

    if (mode === 'main') {
      await seedCart(page, { lines: 3 }); await page.reload({ waitUntil: 'load' }); await sleep(1000);
      out.p1.beforeOpenModuleReq = log.filter((l) => /cart-drawer-update/.test(l)).length;
      log = [];
      await openDrawer(); await idle(); await sleep(500);
      out.p1.firstOpenModuleReq = log.filter((l) => /cart-drawer-update/.test(l)).length; out.p1.firstOpenLog = log.slice();
      await page.keyboard.press('Escape'); await sleep(300); log = [];
      await openDrawer(); await sleep(500);
      out.p1.secondOpenModuleReq = log.filter((l) => /cart-drawer-update/.test(l)).length; out.p1.secondOpenLog = log.slice();
      await step('plus line0', () => line(0).locator('[data-quantity-action="increase"]').click());
      await step('minus line0', () => line(0).locator('[data-quantity-action="decrease"]').click());
      await step('field 4 + Enter line1', async () => { const f = line(1).locator('[data-quantity-field]'); await f.fill('4'); await f.press('Enter'); });
      await step('field 2 + blur(change) line1', async () => { const f = line(1).locator('[data-quantity-field]'); await f.fill('2'); await f.blur(); });
      await step('note', async () => { const n = page.locator('#CartDrawer-Note'); const dt = page.locator('[data-cart-tool="note"]'); if (await dt.count()) await dt.locator('summary').click().catch(() => {}); await n.fill('qa note 123'); await n.blur(); await sleep(500); });
      out.noteCart = (await cartJs()).note;
      await step('remove line2', () => line(2).locator('.cart-line-item__remove').click());
      await step('remove line1', () => line(1).locator('.cart-line-item__remove').click());
      await step('remove last line0', () => line(0).locator('.cart-line-item__remove').click());
      out.p1.opsReqCounts = out.steps.map((s) => s.name + ': ' + s.nReq + ' [' + s.req.join(' | ') + ']');
      // N2
      await page.keyboard.press('Escape');
      await seedCart(page, { lines: 1 }); await page.reload({ waitUntil: 'load' }); await sleep(1000);
      await openDrawer(); await idle();
      const before = (await cartJs()).items[0].quantity;
      log = []; const plus = page.locator('cart-drawer [data-key]').first().locator('[data-quantity-action="increase"]');
      for (let i = 0; i < 5; i++) await plus.click({ noWaitAfter: true }).catch((e) => out.console.push('click-err ' + String(e).slice(0, 80)));
      await idle(); await sleep(800); await idle();
      const c = await cartJs(); const d = await dom();
      out.n2fast = { before, after: c.items[0].quantity, max: await page.locator('cart-drawer [data-quantity-field]').first().getAttribute('max'), domQ: d.lines[0].q, count: d.count, item_count: c.item_count, req: log.slice() };
      await page.keyboard.press('Escape'); await sleep(300);
      // cart:refresh
      const r = await page.evaluate(async () => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; const j = await (await fetch(root + 'cart.js')).json(); return j.items.map((i) => i.variant_id); });
      const other = (process.env.CART_VARIANT_IDS || '').split(',').map(Number).filter((x) => x && !r.includes(x))[0];
      await page.evaluate(async (id) => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; await fetch(root + 'cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, quantity: 1 }) }); document.dispatchEvent(new CustomEvent('cart:refresh')); }, other);
      await sleep(1500); log = [];
      await openDrawer(); await idle(); await sleep(500);
      const c2 = await cartJs(); const d2 = await dom();
      out.n2refresh = { cartLines: c2.items.length, item_count: c2.item_count, domLines: d2.lines.length, count: d2.count, match: JSON.stringify(c2.items.map((i) => [i.key, String(i.quantity)])) === JSON.stringify(d2.lines.map((l) => [l.key, l.q])), reqOnOpen: log.slice() };
    } else if (mode === 'block') {
      await seedCart(page, { lines: 2 }); await page.reload({ waitUntil: 'load' }); await sleep(1000);
      const res = [];
      for (let i = 0; i < 2; i++) { await openDrawer(); const o = (await dom()).open; await page.locator('cart-drawer dialog[open] .overlay-dialog__close').click(); await sleep(300); res.push({ opened: o, closed: !(await dom()).open }); }
      await openDrawer(); await page.locator('cart-drawer [data-quantity-action="increase"]').first().click(); await sleep(800);
      out.block = { cycles: res, plusClickDidNothingToServer: (await cartJs()).item_count, dom: await dom(), reqs: log.slice() };
      await page.keyboard.press('Escape');
      // refresh event
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('cart:refresh'))); await sleep(500);
    } else if (mode === 's422') {
      const vid = Number(process.argv[5]);
      await page.evaluate(async () => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; await fetch(root + 'cart/clear.js', { method: 'POST' }); });
      const v = await page.evaluate(async (id) => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; const r = await fetch(root + 'cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, quantity: 1 }) }); return r.status; }, vid);
      out.addStatus = v;
      await page.reload({ waitUntil: 'load' }); await sleep(1000); await openDrawer(); await idle();
      const f = line(0).locator('[data-quantity-field]');
      out.fieldMax = await f.getAttribute('max');
      await step('422 field=9999 Enter', async () => { await f.fill('9999'); await f.press('Enter'); });
      out.err = await page.evaluate(() => [...document.querySelectorAll('[id^="CartLine-Error-"]')].map((e) => e.id + '=' + e.textContent.trim()));
    }
    out.finalUrl = page.url();
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'cart-drawer-t03b.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
