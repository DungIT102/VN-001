/**
 * cart-drawer-t03b-enter.cjs — PRD-07 Task.03b P1-request: ô số + Enter / blur -> dem change.js + GET sections, kem thu tu su kien keydown/change/focus.
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03b-enter.cjs <out.json> [chromium|firefox] [enter|blur|s422 <variantId>] [giaTri]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';
const mode = process.argv[4] || 'enter';
(async () => {
  const out = { engine, mode, evs: [], req: [], console: [], failedReq: [] };
  const { browser, context, page } = await openPreview({ path: '/?view=qa-cart-drawer', browserName: engine, viewport: { width: 1440, height: 900 } });
  const origin = new URL(page.url()).origin;
  try {
    const t0 = Date.now();
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 160)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 160)));
    page.on('response', (r) => { if (r.status() >= 400) out.failedReq.push(r.status() + ' ' + new URL(r.url()).pathname); });
    page.on('request', (r) => { const u = new URL(r.url()); const t = u.pathname + u.search; if (/\/cart\/|\/cart\.js|sections=/.test(t)) out.req.push(Date.now() - t0 + ' ' + r.method() + ' ' + t.slice(0, 60)); });
    if (mode === 's422') {
      await page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); });
      const st = await page.evaluate(async (id) => (await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, quantity: 1 }) })).status, Number(process.argv[5]));
      out.addStatus = st;
    } else await seedCart(page, { lines: 3 });
    await page.reload({ waitUntil: 'load' }); await sleep(1000);
    await page.locator('[data-cart-drawer-trigger]').first().click(); await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 4000 }); await sleep(800);
    await page.evaluate((t0abs) => { for (const n of ['keydown', 'change', 'blur', 'focusout']) document.addEventListener(n, (e) => { if (e.target.matches && e.target.matches('[data-quantity-field]')) (window.__ev = window.__ev || []).push(n + '@' + (Date.now() - t0abs) + ' v=' + e.target.value); }, true); }, t0);
    out.req.length = 0;
    const f = page.locator('cart-drawer [data-key]').nth(mode === 's422' ? 0 : 1).locator('[data-quantity-field]');
    const val = process.argv[mode === 's422' ? 6 : 5] || (mode === 'blur' ? '2' : '4');
    const key = await f.evaluate((e) => e.closest('[data-key]').dataset.key);
    await f.fill(val);
    if (mode === 'blur') await f.blur(); else await f.press('Enter');
    await page.waitForFunction(() => !document.querySelector('#CartDrawer-Content[aria-busy]'), null, { timeout: 8000 }).catch(() => {});
    await sleep(1500);
    out.evs = await page.evaluate(() => window.__ev || []);
    out.change = out.req.filter((x) => /change\.js/.test(x)).length;
    out.sections = out.req.filter((x) => /sections=/.test(x)).length;
    out.err = await page.evaluate(() => [...document.querySelectorAll('[id^="CartLine-Error-"]')].map((e) => e.textContent.trim()).filter(Boolean));
    const c = await (await context.request.get(origin + '/cart.js')).json();
    out.server = c.items.map((i) => i.quantity); out.dom = await page.evaluate(() => [...document.querySelectorAll('cart-drawer [data-quantity-field]')].map((e) => e.value));
    out.key = key; out.open = await page.evaluate(() => document.querySelector('cart-drawer dialog').open);
  } catch (e) { out.error = String(e); }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
  await browser.close();
})();
