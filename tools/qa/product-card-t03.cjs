/**
 * product-card-t03.cjs — PRD-08 Task.03: quick add qua assets/product-card.js.
 *  n1: bam Add -> 1 POST /cart/add.js 200, 1 cart:refresh, dialog[open] co dong moi, 0 dieu huong, console sach (bam 2 lan).
 *  n2: go <cart-drawer> khoi DOM -> submit thuong toi /cart; dem <script src*=product-card>; dem request add.
 * Chay tu tools/: export STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1; node qa/product-card-t03.cjs <n1|n2> [chromium|firefox] [path]
 */
const { openPreview } = require('./preview.cjs');
const mode = process.argv[2] || 'n1';
const engine = process.argv[3] || 'chromium';
const PATH = process.argv[4] || '/?view=qa-product-card';
(async () => {
  const out = { mode, engine, addReq: [], addRes: [], nav: [], console: [], failed: [] };
  const { browser, context, page } = await openPreview({ path: PATH, browserName: engine, viewport: { width: 1440, height: 900 } });
  try {
    const origin = new URL(page.url()).origin;
    await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
    await page.evaluate(() => { window.__refresh = 0; document.addEventListener('cart:refresh', () => window.__refresh++); });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('request', (r) => { if (r.method() === 'POST' && /\/cart\/add/.test(r.url())) out.addReq.push(r.url()); });
    page.on('response', (r) => { if (/\/cart\/add/.test(r.url())) out.addRes.push(r.status() + ' ' + r.url()); if (r.status() >= 400) out.failed.push(r.status() + ' ' + r.url()); });
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) out.nav.push(f.url()); });
    out.scripts = await page.locator('script[src*="product-card"]').count();
    out.forms = await page.locator('form[data-product-card-form]').count();
    out.hasDrawer = await page.locator('cart-drawer').count();
    await context.request.post(origin + '/cart/clear.js');
    const btn = page.locator('form[data-product-card-form] button[type=submit]').first();
    const card = page.locator('.product-card:has(form[data-product-card-form])').first();
    const hoverClick = async () => { await card.scrollIntoViewIfNeeded(); await card.hover(); await btn.click(); };
    out.variantInput = await page.locator('form[data-product-card-form]').first().evaluate((f) => ({ action: f.action, id: (f.querySelector('[name=id]') || {}).value }));
    if (mode === 'n1') {
      await hoverClick();
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 5000 });
      await page.waitForFunction(() => document.querySelectorAll('cart-drawer [data-key]').length > 0, null, { timeout: 5000 });
      out.afterClick1 = await page.evaluate(() => ({ refresh: window.__refresh, open: !!document.querySelector('cart-drawer dialog[open]'), lines: document.querySelectorAll('cart-drawer [data-key]').length, url: location.pathname + location.search }));
      out.reqAfter1 = out.addReq.length;
      out.cart1 = (await (await context.request.get(origin + '/cart.js')).json()).item_count;
      await page.keyboard.press('Escape');
      await page.locator('cart-drawer dialog[open]').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
      await hoverClick();
      await page.waitForFunction(() => window.__refresh >= 2, null, { timeout: 5000 });
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 5000 });
      out.afterClick2 = await page.evaluate(() => ({ refresh: window.__refresh, qtyField: [...document.querySelectorAll('cart-drawer [data-quantity-field]')].map((i) => i.value) }));
      out.cart2 = (await (await context.request.get(origin + '/cart.js')).json()).item_count;
    } else {
      await page.evaluate(() => document.querySelector('cart-drawer').remove());
      await Promise.all([page.waitForURL(/\/cart/, { timeout: 10000 }), hoverClick()]);
      out.finalUrl = page.url();
      const c = await (await context.request.get(origin + '/cart.js')).json();
      out.cartLines = c.items.length; out.cartCount = c.item_count;
    }
  } catch (e) { out.error = String(e).slice(0, 400); }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
