/**
 * product-card-t04.cjs — PRD-08 Task.04: trang thai quick add (dang them / loi).
 *  n1: route tre 2s; click + click + Enter -> 1 request add.js; nut aria-disabled+data-loading luc cho, bo sau khi xong; drawer mo.
 *  n2: 422 (description) va abort (loi mang): status text, [data-error], 0 dialog[open], bam lai -> request moi; anh vao outDir.
 * Chay tu tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1; node qa/product-card-t04.cjs <n1|n2> <outDir>
 */
const { openPreview } = require('./preview.cjs');
const mode = process.argv[2] || 'n1';
const outDir = process.argv[3] || '.';
(async () => {
  const out = { mode, console: [], addReq: 0, steps: {} };
  const { browser, context, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  try {
    const origin = new URL(page.url()).origin;
    await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    const btn = page.locator('form[data-product-card-form] button[type=submit]').first();
    const card = page.locator('.product-card:has(form[data-product-card-form])').first();
    const action = card.locator('.product-card__action');
    const status = card.locator('.product-card__status');
    const snap = () => page.evaluate(() => {
      const b = document.querySelector('form[data-product-card-form] button[type=submit]');
      const a = b.closest('.product-card').querySelector('.product-card__action');
      const s = a.querySelector('.product-card__status');
      return { ariaDisabled: b.getAttribute('aria-disabled'), loading: b.hasAttribute('data-loading'), actionErr: a.hasAttribute('data-error'), status: s.textContent.trim(), role: s.getAttribute('role'), dataError: s.getAttribute('data-error'), dataAdding: s.getAttribute('data-adding'), dataAdded: s.getAttribute('data-added'), open: document.querySelectorAll('dialog[open]').length };
    });
    const hoverClick = async () => { await card.scrollIntoViewIfNeeded(); await card.hover(); await btn.click(); };
    await context.request.post(origin + '/cart/clear.js');
    if (mode === 'n1') {
      await page.route('**/cart/add.js', (r) => { out.addReq++; setTimeout(() => r.continue().catch(() => {}), 2000); });
      await hoverClick();
      out.steps.afterClick1 = await snap();
      await btn.click({ force: true }).catch((e) => out.steps.click2err = String(e).slice(0, 100));
      await btn.focus(); await page.keyboard.press('Enter');
      out.steps.afterClick3 = await snap();
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 8000 });
      await page.waitForFunction(() => !document.querySelector('form[data-product-card-form] button[type=submit]').hasAttribute('data-loading'), null, { timeout: 5000 });
      out.steps.done = await snap();
      out.cartCount = (await (await context.request.get(origin + '/cart.js')).json()).item_count;
    } else {
      const cases = [
        ['422', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA sample: all 3 items are in your cart.' }) })],
        ['abort', (r) => r.abort('failed')],
      ];
      for (const [name, h] of cases) {
        await page.unroute('**/cart/add.js').catch(() => {});
        out.addReq = 0;
        await page.route('**/cart/add.js', (r) => { out.addReq++; h(r); });
        await hoverClick();
        await page.waitForFunction(() => document.querySelector('.product-card__action[data-error]'), null, { timeout: 5000 });
        out.steps[name] = await snap();
        out.steps[name].reqs = out.addReq;
        await page.screenshot({ path: outDir + '/product-card-t04-' + name + '.png', clip: await card.boundingBox() });
        await hoverClick();
        await page.waitForFunction((n) => true, null);
        await page.waitForTimeout(300);
        out.steps[name].reqsAfterRetry = out.addReq;
        out.steps[name].afterRetry = await snap();
      }
    }
  } catch (e) { out.error = String(e).slice(0, 400); }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
