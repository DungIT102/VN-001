/**
 * product-form-core-t05-longstr.cjs - PRD-17r AC-T05-A1: chuoi dai 1,5x (DOM tam) trong dialog quick view o 320x640, do scrollWidth/clientWidth.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-form-core-t05-longstr.cjs <outDir> [path] [handle]
 */
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const outDir = process.argv[2];
  const PATH = process.argv[3] || '/collections/all?view=qa-quick-view&page=3';
  const H = process.argv[4] || 'short-sequinned-strappy-dress';
  const { browser, page } = await openPreview({ path: PATH, viewport: { width: 320, height: 640 } });
  const res = {};
  try {
    await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
    const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
    await icon.click({ force: true });
    await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 10000 });
    await settle(page, '[data-quick-view-root]'); await sleep(600);
    const measure = () => page.evaluate(() => {
      const dlg = document.querySelector('[data-quick-view-root] dialog[open]');
      const r = (e) => e ? { sw: e.scrollWidth, cw: e.clientWidth, ok: e.scrollWidth <= e.clientWidth } : null;
      const scrollers = [...dlg.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
      const dr = dlg.getBoundingClientRect().right;
      const over = [...dlg.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > dr + 1 && e.getClientRects().length).slice(0, 8).map((e) => e.tagName + '.' + String(e.className).slice(0, 50) + ' r=' + Math.round(e.getBoundingClientRect().right));
      return { dialog: r(dlg), html: r(document.documentElement), content: r(dlg.querySelector('[data-quick-view-content]')), scrollers: scrollers.map((e) => ({ c: String(e.className).slice(0, 40), ...r(e) })), overflowing: over, dlgRight: Math.round(dr), vw: innerWidth };
    });
    res.before = await measure();
    await page.screenshot({ path: outDir + '/before-320.png' });
    res.replaced = await page.evaluate(() => {
      const dlg = document.querySelector('[data-quick-view-root] dialog[open]');
      const sel = (q) => [...dlg.querySelectorAll(q)];
      const log = {};
      const inc = (k) => { log[k] = (log[k] || 0) + 1; };
      sel('.variant-options__legend').forEach((e) => { const t = e.textContent.trim(); e.textContent = t + ' ' + t + ' ' + t.slice(0, Math.ceil(t.length / 2)) + ' Colour-selection-label'; inc('legend'); });
      sel('.variant-options label .visually-hidden, .variant-options__radio ~ * .visually-hidden').forEach((e) => { e.textContent = e.textContent + ' extra-long-value-name'; inc('radio-vis'); });
      sel('.product-form__submit').forEach((e) => { e.textContent = 'Add this item to your shopping cart right now please'; inc('submit'); });
      sel('.product-form__buy').forEach((e) => { e.textContent = 'Buy it now and go straight to secure checkout'; inc('buy'); });
      sel('.product-price .visually-hidden, [class*=price] .visually-hidden').forEach((e) => { e.textContent = 'Longer text longer text longer ' + e.textContent + ' xx'; inc('price-hidden'); });
      return log;
    });
    await settle(page, '[data-quick-view-root]'); await sleep(400);
    res.after = await measure();
    await page.screenshot({ path: outDir + '/after-320.png' });
    res.cartCount = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()).then((c) => c.item_count));
  } catch (e) { res.error = String((e && e.message) || e); }
  finally { await browser.close(); }
  console.log(JSON.stringify(res, null, 1));
})();
