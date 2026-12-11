/**
 * quick-view-t03b-n3.cjs — PRD-14 AC-T03b-N3: Buy it now -> /checkout (1 form POST /cart/add, 0 add.js); no cart-drawer -> Add goes to /cart.
 * Checkout / external hosts are fulfilled with an empty 200 (never reach the online store); redirect chain is logged.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t03b-n3.cjs <out.json> [chromium] [width=1440]
 */
const fs = require('fs');
const { openPreview, settle, safeRequest } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, engine = 'chromium', width = '1440'] = process.argv;
const DLG = '[data-quick-view-root] dialog';
const ADD = DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to])';
const BUY = DLG + ' [data-quick-view-form] button[name=return_to]';
const strip = (u) => u.replace(/^https?:\/\/[^/]+/, '');
(async () => {
  const out = { engine, width, at: new Date().toString() };
  const { browser, context, page } = await openPreview({ path: '/collections/all?view=qa-quick-view&page=2', browserName: engine, viewport: { width: +width, height: 900 } });
  const consoleErrs = []; let log = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleErrs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consoleErrs.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('request', (r) => {
    if (/\/cart\/add|\/checkout/.test(r.url()) || !/127\.0\.0\.1/.test(new URL(r.url()).host)) {
      log.push({ m: r.method(), url: r.url(), from: r.redirectedFrom() ? r.redirectedFrom().url() : null, nav: r.isNavigationRequest(), body: (r.postData() || '').replace(/\r?\n/g, ' ').slice(0, 400) });
    }
  });
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname !== '127.0.0.1' || /\/checkouts?(\/|$|\?)/.test(u.pathname)) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>blocked-by-qa</body></html>' });
    }
    return route.continue();
  });
  const clearCart = async () => { await safeRequest(context.request, 'post', new URL('/cart/clear.js', page.url()).href); };
  try {
    await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
    await sleep(1500);
    const cards = await page.$$eval('.product-card__button--options[data-quick-view]', (bs) => bs.map((b) => b.getAttribute('href')));
    let pick = null;
    for (let i = 0; i < Math.min(cards.length, 14) && !pick; i++) {
      const h = cards[i].split('?')[0];
      const j = await page.evaluate((u) => fetch(u + '.js').then((r) => r.json()), h);
      const base = j.variants.find((v) => v.available);
      if (base) pick = { i, h, base };
    }
    if (!pick) throw new Error('no available product');
    out.product = { href: pick.h, variant: pick.base.id };
    const open = async () => {
      const btn = page.locator('.product-card__button--options[data-quick-view]').nth(pick.i);
      await btn.scrollIntoViewIfNeeded(); await btn.focus(); await page.keyboard.press('Enter');
      await page.waitForSelector(DLG + '[open]', { timeout: 8000 }); await settle(page, DLG); await sleep(500);
    };
    const dlgId = () => page.evaluate((s) => document.querySelector(s + ' [name=id]').value, DLG);

    // (1) Buy it now
    await clearCart(); await page.reload(); await sleep(1500);
    await open(); out.n1_variantInDialog = await dlgId(); log = [];
    await page.locator(BUY).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page, DLG);
    await page.locator(BUY).first().click({ noWaitAfter: true });
    await sleep(2500);
    out.n1_final = page.url();
    out.n1_log = log.map((l) => ({ ...l, url: l.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, '') }));
    const addPosts = log.filter((l) => l.m === 'POST' && /\/cart\/add/.test(l.url));
    out.n1_posts = addPosts.map((l) => l.url);
    out.n1_hasAddJs = log.some((l) => /\/cart\/add\.js/.test(l.url));
    out.n1_bodyOptionKeys = addPosts.some((l) => /quick-view-option/.test(l.body) || /quick-view-option/.test(decodeURIComponent(l.body)));
    out.n1_reachedCheckout = log.some((l) => /\/checkout/.test(l.url));
    await clearCart();

    // (2) no cart-drawer
    await page.goto(new URL('/collections/all?view=qa-quick-view&page=2', page.url()).href); await sleep(1500);
    out.n2_drawerRemoved = await page.evaluate(() => { const d = document.querySelectorAll('cart-drawer'); d.forEach((e) => e.remove()); return { removed: d.length, left: document.querySelectorAll('cart-drawer').length }; });
    await open(); out.n2_variantInDialog = await dlgId(); log = [];
    await page.locator(ADD).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page, DLG);
    await page.locator(ADD).first().click({ noWaitAfter: true });
    await page.waitForURL(/\/cart(\?|$|#)/, { timeout: 10000 }).catch(() => {});
    await sleep(1000);
    out.n2_final = page.url();
    out.n2_log = log.map((l) => ({ ...l, url: l.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, '') }));
    out.n2_hasAddJs = log.some((l) => /\/cart\/add\.js/.test(l.url));
    out.n2_posts = log.filter((l) => l.m === 'POST' && /\/cart\/add/.test(l.url)).map((l) => l.url);
    const cart = await (await safeRequest(context.request, 'get', new URL('/cart.js', page.url()).href)).json();
    out.n2_cart = cart.items.map((i) => ({ variant: i.variant_id, qty: i.quantity }));
    await clearCart();
  } catch (e) { out.error = String(e); console.error(e); }
  out.console = consoleErrs;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
