/**
 * main-cart-states.cjs — PRD-18 Task.04 (T04-N1): ep 4 trang thai tren /cart (F1 = gio 2 dong): busy, 422, mang, xoa het.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-states.cjs [out.json] [chromium|firefox] [all|422,empty,...]
 * Mac dinh out = qa/.state/main-cart-t04-n1.json; trang thai: busy,422,network,empty (phay). Anh: qa/.state/main-cart-t04-<engine>-<w>.png
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outFile = process.argv[2] || path.join(__dirname, '.state', 'main-cart-t04-n1.json');
const engine = process.argv[3] || 'chromium';
const only = (process.argv[4] || 'all').split(',');
const want = (n) => only.includes('all') || only.includes(n);
const PATH = '/cart';

(async () => {
  const out = { engine, cases: {}, console: [], failedReq: [] };
  const { browser, context, page } = await openPreview({ path: PATH, browserName: engine, viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  let navs = 0;
  try {
    page.on('console', (m) => { if (m.type() === 'error' && !/web-pixels|origin_trials|_shopify_test|cdn.shopify.com|Shopify|status of (4|5)\d\d|Failed to load resource|net::ERR/.test(m.text())) out.console.push('error: ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('response', (r) => { if (r.status() >= 400) out.failedReq.push(r.status() + ' ' + new URL(r.url()).pathname); });
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs++; });
    const cartJs = async () => (await context.request.get(origin + '/cart.js')).json();
    const fresh = async () => {
      await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(origin + '/', { waitUntil: 'load' });
      await seedCart(page, { lines: 2, qty: 1 });
      await page.goto(origin + PATH, { waitUntil: 'load' });
      await page.locator('.main-cart [data-key]').first().waitFor();
      await sleep(400);
    };
    const line = (i) => page.locator('.main-cart [data-key]').nth(i);
    const plus = () => line(0).locator('[data-quantity-action="increase"]');

    if (want('busy')) {
      await fresh();
      let release; const gate = new Promise((r) => { release = r; });
      await page.route('**/cart/change.js*', async (route) => { await gate; await route.continue(); });
      await plus().click();
      const content = page.locator('[data-cart-content]');
      await page.waitForFunction(() => document.querySelector('[data-cart-content]').getAttribute('aria-busy') === 'true', null, { timeout: 4000 }).catch(() => {});
      await settle(page, '.main-cart');
      const busy = await page.evaluate(() => {
        const l = document.querySelector('.main-cart [data-key]');
        return { busy: document.querySelector('[data-cart-content]').getAttribute('aria-busy'), media: getComputedStyle(l.querySelector('.cart-line-item__media')).opacity, name: getComputedStyle(l.querySelector('.cart-line-item__name') || l.querySelector('a')).opacity };
      });
      release();
      await page.waitForFunction(() => !document.querySelector('[data-cart-content]').hasAttribute('aria-busy'), null, { timeout: 8000 }).catch(() => {});
      const after = await content.getAttribute('aria-busy');
      out.cases.busy = { ...busy, busyAfterRelease: after, pass: busy.busy === 'true' && Math.abs(parseFloat(busy.media) - 0.6) < 0.05 && parseFloat(busy.name) === 1 && after === null };
    }

    if (want('422')) {
      for (const w of [1440, 375, 320]) {
        await fresh();
        await page.setViewportSize({ width: w, height: 812 });
        await sleep(300);
        const f = line(0).locator('[data-quantity-field]');
        await f.fill('9999'); await f.press('Enter');
        const key = await line(0).getAttribute('data-key');
        const err = page.locator('#' + (await page.evaluate((k) => CSS.escape('CartPage-Error-' + k), key)));
        await page.waitForFunction((k) => { const e = document.getElementById('CartPage-Error-' + k); return e && e.textContent.trim().length > 0; }, key, { timeout: 8000 }).catch(() => {});
        await settle(page, '.main-cart');
        const m = await page.evaluate((k) => {
          const e = document.getElementById('CartPage-Error-' + k); const l = document.querySelector('.main-cart [data-key]');
          const lines = [...document.querySelectorAll('.main-cart [data-key]')];
          const e2 = lines[1] && lines[1].querySelector('[id^="CartPage-Error-"]');
          if (!e) return { found: false };
          const er = e.getBoundingClientRect(); const lr = l.getBoundingClientRect();
          const bottoms = [...l.querySelectorAll('.cart-line-item__media, [data-quantity-field], .cart-line-item__quantity, quantity-stepper')].filter((x) => !e.contains(x)).map((x) => x.getBoundingClientRect().bottom);
          return { found: true, text: e.textContent.trim().slice(0, 100), inside: l.contains(e), errTop: er.top, mediaStepperBottom: Math.max(...bottoms), errW: er.width, lineW: lr.width, errLeft: er.left, lineLeft: lr.left, err2Text: e2 ? e2.textContent.trim() : '(none)', scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth };
        }, key);
        const shot = path.join(__dirname, '.state', `main-cart-t04-${engine}-${w}.png`);
        await line(0).screenshot({ path: shot }).catch(() => {});
        m.pass = m.found && m.text.length > 0 && m.inside && m.errTop >= m.mediaStepperBottom - 0.5 && Math.abs(m.errW - m.lineW) <= 2 && m.err2Text === '' && m.scrollW <= m.clientW;
        m.shot = shot;
        out.cases['422@' + w] = m;
        void err;
      }
    }

    if (want('network')) {
      await fresh();
      await page.route('**/cart/change.js*', (r) => r.abort());
      const errs0 = out.console.length;
      await plus().click();
      await page.waitForFunction(() => {
        const net = document.querySelector('cart-page').dataset.errorNetwork;
        const live = document.querySelector('[data-cart-live]');
        const le = document.querySelector('.main-cart [id^="CartPage-Error-"]');
        return (live && live.textContent.includes(net)) || (le && le.textContent.includes(net));
      }, null, { timeout: 8000 }).catch(() => {});
      await settle(page, '.main-cart');
      const n = await page.evaluate(() => {
        const net = document.querySelector('cart-page').dataset.errorNetwork;
        const errs = [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].map((e) => e.textContent.trim());
        return { net, lineErrors: errs, live: document.querySelector('[data-cart-live]').textContent.trim(), busy: document.querySelector('[data-cart-content]').getAttribute('aria-busy') };
      });
      n.shown = n.lineErrors.some((t) => t.includes(n.net)) || n.live.includes(n.net);
      n.pageErrors = out.console.slice(errs0).filter((c) => c.startsWith('pageerror'));
      n.pass = !!n.net && n.shown && n.busy === null && n.pageErrors.length === 0;
      out.cases.network = n;
    }

    if (want('empty')) {
      await fresh();
      navs = 0;
      await page.evaluate(() => { window.__marker = 'same-doc'; });
      for (let i = 0; i < 2; i++) {
        await line(0).locator('.cart-line-item__remove').click();
        const n = 1 - i;
        await page.waitForFunction((c) => document.querySelectorAll('.main-cart [data-key]').length === c, n, { timeout: 8000 }).catch(() => {});
        await sleep(500);
      }
      await page.locator('.main-cart__empty-message').waitFor({ timeout: 8000 }).catch(() => {});
      await settle(page, '.main-cart');
      const e = await page.evaluate(() => {
        const a = document.activeElement; const msg = document.querySelector('.main-cart__empty-message');
        const act = document.querySelector('.main-cart__empty a, .main-cart__empty button');
        return { message: msg ? msg.textContent.trim() : null, cta: act ? { tag: act.tagName, text: act.textContent.trim(), href: act.getAttribute('href') } : null, asides: document.querySelectorAll('.main-cart aside').length, active: a ? a.tagName + '.' + String(a.className).slice(0, 60) : null, activeIsMsg: a === msg, url: location.pathname, marker: window.__marker };
      });
      const c = await cartJs();
      e.itemCount = c.item_count; e.navigations = navs;
      e.pass = !!e.message && !!e.cta && e.asides === 0 && e.activeIsMsg && e.url === '/cart' && e.marker === 'same-doc' && navs === 0 && c.item_count === 0;
      out.cases.empty = e;
    }
    out.allPass = Object.values(out.cases).every((c) => c.pass) && out.console.filter((c) => c.startsWith('pageerror')).length === 0;
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
