/**
 * cart-drawer-t04-cls.cjs — PRD-07 AC-T04-P1: CLS (loai hadRecentInput) theo kich ban, chan font, 1440x900 + 375x812, chi Chromium.
 * Kich ban: (a) mo/dong x3, (b) +,-,xoa x3 (gio 3 dong), (c) 422 (variant 68219698938152 nhap 9999 + Enter),
 * (d) loi mang (abort change.js roi bam +), (e) xoa het -> rong, roi add.js + cart:refresh -> co hang.
 * Moi shift ghi: value, t, hadRecentInput, ms ke tu input gan nhat (click/keydown/pointerdown/change), node nguon.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t04-cls.cjs <out.json> [variantId422=68219698938152]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PATH = '/?view=qa-cart-drawer';
const V422 = Number(process.argv[3] || 68219698938152);
const OBS = () => {
  window.__ls = []; window.__inp = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).join('.') : '') : null);
  for (const t of ['pointerdown', 'click', 'keydown', 'change', 'input']) addEventListener(t, () => window.__inp.push(performance.now()), true);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const prior = window.__inp.filter((x) => x <= e.startTime); const last = prior.length ? prior[prior.length - 1] : null;
    window.__ls.push({ t: +e.startTime.toFixed(0), v: +e.value.toFixed(5), input: e.hadRecentInput, afterInputMs: last === null ? null : +(e.startTime - last).toFixed(0), src: (e.sources || []).map((s) => d(s.node)) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const outFile = process.argv[2] || '';
  const out = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, context, page } = await openPreview({ path: PATH, viewport });
    const res = { vw: viewport.width, scenarios: {}, errors: [] };
    try {
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
      let prev = 0;
      const arm = async () => { await page.evaluate(OBS); await page.evaluate(() => document.querySelectorAll('[class*=cookie],[id*=cookie],#shopify-pc__banner,[id*=pc__banner]').forEach((e) => e.remove())); prev = 0; };
      const end = async (name, extra = {}) => {
        const all = await page.evaluate(() => window.__ls); const s = all.slice(prev); prev = all.length;
        const ni = s.filter((e) => !e.input);
        res.scenarios[name] = { cls: +ni.reduce((a, e) => a + e.v, 0).toFixed(5), clsAll: +s.reduce((a, e) => a + e.v, 0).toFixed(5), n: s.length, shiftsNoInput: ni, shiftsWithInput: s.filter((e) => e.input).map((e) => ({ v: e.v, src: e.src })), ...extra };
      };
      const fresh = async (lines) => { await seedCart(page, { lines }); await page.reload({ waitUntil: 'load' }); await arm(); await sleep(1500); prev = 0; await page.evaluate(() => { window.__ls.length = 0; }); };
      const trig = () => page.locator('[data-cart-drawer-trigger]:visible').first();
      const open = async () => { await trig().click(); await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 4000 }); await sleep(700); };
      const idle = () => page.waitForFunction(() => !document.querySelector('#CartDrawer-Content[aria-busy]'), null, { timeout: 8000 }).catch(() => {});
      const line = (i) => page.locator('cart-drawer [data-key]').nth(i);

      // (a)
      await fresh(3);
      const oc = [];
      for (let i = 0; i < 3; i++) { await open(); oc.push(await page.evaluate(() => !!document.querySelector('cart-drawer dialog[open]'))); await page.keyboard.press('Escape'); await sleep(700); oc.push(await page.evaluate(() => !document.querySelector('cart-drawer dialog[open]'))); }
      await end('a_open_close_x3', { ok: oc });
      // (b)
      await open(); await sleep(300); prev = (await page.evaluate(() => window.__ls)).length;
      for (let i = 0; i < 3; i++) { await line(0).locator('[data-quantity-action="increase"]').click(); await idle(); await sleep(900); }
      for (let i = 0; i < 3; i++) { await line(0).locator('[data-quantity-action="decrease"]').click(); await idle(); await sleep(900); }
      const lines0 = await page.locator('cart-drawer [data-key]').count();
      for (let i = 0; i < 3; i++) { if (await page.locator('cart-drawer [data-key]').count() > 1) { await line(0).locator('.cart-line-item__remove').click(); await idle(); await sleep(900); } }
      await end('b_plus_minus_remove_x3', { linesBefore: lines0, linesAfter: await page.locator('cart-drawer [data-key]').count() });
      await page.keyboard.press('Escape'); await sleep(500);
      // (c) 422
      await page.evaluate(async () => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; await fetch(root + 'cart/clear.js', { method: 'POST' }); });
      await page.evaluate(async (id) => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; await fetch(root + 'cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, quantity: 1 }) }); }, V422);
      await page.reload({ waitUntil: 'load' }); await arm(); await sleep(1200); await open(); await idle(); await sleep(500); prev = (await page.evaluate(() => window.__ls)).length;
      const f = line(0).locator('[data-quantity-field]'); await f.fill('9999'); await f.press('Enter'); await idle(); await sleep(2500);
      const err = await page.evaluate(() => [...document.querySelectorAll('[id^="CartLine-Error-"]')].map((e) => e.textContent.trim()));
      await end('c_422', { errorText: err });
      await page.keyboard.press('Escape'); await sleep(400);
      // (d) network error
      await fresh(3); await open(); await idle(); await sleep(300); prev = (await page.evaluate(() => window.__ls)).length;
      await page.route(/\/cart\/change(\.js)?/, (r) => r.abort());
      await line(0).locator('[data-quantity-action="increase"]').click(); await idle(); await sleep(2500);
      const err2 = await page.evaluate(() => [...document.querySelectorAll('[id^="CartLine-Error-"]')].map((e) => e.textContent.trim()));
      await page.unroute(/\/cart\/change(\.js)?/);
      await end('d_network_error', { errorText: err2 });
      await page.keyboard.press('Escape'); await sleep(400);
      // (e) empty <-> filled
      await fresh(3); await open(); await idle(); await sleep(300); prev = (await page.evaluate(() => window.__ls)).length;
      for (let i = 0; i < 3; i++) { await line(0).locator('.cart-line-item__remove').click(); await idle(); await sleep(1000); }
      const emptyOk = await page.evaluate(() => !!document.querySelector('cart-drawer .cart-drawer__empty-message'));
      await page.evaluate(async (id) => { const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; await fetch(root + 'cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, quantity: 1 }) }); document.dispatchEvent(new CustomEvent('cart:refresh')); }, Number((process.env.CART_VARIANT_IDS || '').split(',')[0]));
      await sleep(2500); await idle(); await sleep(500);
      const filledOk = await page.evaluate(() => document.querySelectorAll('cart-drawer [data-key]').length);
      await end('e_empty_to_filled', { emptyOk, linesAfterRefresh: filledOk });
    } catch (e) { res.errors.push(String(e).slice(0, 300)); }
    out.push(res);
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
