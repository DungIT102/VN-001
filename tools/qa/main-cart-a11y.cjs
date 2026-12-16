/**
 * main-cart-a11y.cjs — PRD-18 T07-A1: axe moi muc tren /cart (F1, gio 2 dong), Chromium.
 * Trang thai: rest | tab (Tab toi nut + dong 1) | busy (change.js treo, aria-busy) | e422 (9999 + Enter) | network (abort change.js) | drawer (mo cart drawer tu nut gio header, axe CA trang).
 * Phan con lai axe .main-cart. Sau thao tac: settle truoc axe. Co vi pham: do lai MOT lan o vi tri nghi (cuon node bi bao vao giua viewport) -> ghi reMeasured.
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-a11y.cjs [out.json] [widths=1440,375,320] [states=rest,tab,busy,e422,network,drawer]
 * Thoat 0 PASS (0 vi pham sau do lai) / 1 FAIL / 3 loi chay.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outFile = process.argv[2] || path.join(__dirname, '.state', 'main-cart-a11y-t07.json');
const widths = (process.argv[3] || '1440,375,320').split(',').map(Number);
const states = (process.argv[4] || 'rest,tab,busy,e422,network,drawer').split(',');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const HEIGHT = { 1440: 900, 375: 812, 320: 700 };

(async () => {
  const out = { engine: 'chromium', cells: [], console: [] };
  const { browser, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
  const fresh = async (w) => {
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await page.setViewportSize({ width: w, height: HEIGHT[w] || 800 });
    await page.goto(origin + '/', { waitUntil: 'load' });
    await seedCart(page, { lines: 2, qty: 1 });
    await page.goto(origin + '/cart', { waitUntil: 'load' });
    await page.locator('.main-cart [data-key]').first().waitFor();
    await sleep(400);
  };
  const line = (i) => page.locator('.main-cart [data-key]').nth(i);
  const runAxe = async (scope) => {
    let b = new AxeBuilder({ page }).withTags(TAGS);
    if (scope) b = b.include(scope);
    const r = await b.analyze();
    return r.violations.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.map((n) => ({ target: n.target.join(' '), related: n.any.concat(n.all, n.none).flatMap((c) => (c.relatedNodes || []).map((q) => q.target.join(' '))).slice(0, 3) })) }));
  };
  const measure = async (scope) => {
    await settle(page, scope || 'body');
    const v = await runAxe(scope);
    let reMeasured = null;
    if (v.length) {
      for (const x of v) for (const n of x.nodes.slice(0, 5)) {
        await page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, n.target.split(' ').pop()).catch(() => {});
      }
      await settle(page, scope || 'body');
      reMeasured = await runAxe(scope);
    }
    return { violations: v, reMeasured, finalCount: (reMeasured || v).length };
  };
  const tabToPlus = async () => {
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const ok = await page.evaluate(() => { const a = document.activeElement; const l = document.querySelector('.main-cart [data-key]'); return !!a && a.matches('[data-quantity-action="increase"]') && l.contains(a); });
      if (ok) return true;
    }
    return false;
  };
  try {
    for (const w of widths) for (const st of states) {
      const cell = { state: st, width: w };
      try {
        await fresh(w);
        let scope = '.main-cart';
        if (st === 'tab') cell.reachedPlus = await tabToPlus();
        else if (st === 'busy') {
          let release; const gate = new Promise((r) => { release = r; });
          await page.route('**/cart/change.js*', async (route) => { await gate; await route.continue(); });
          await line(0).locator('[data-quantity-action="increase"]').click();
          await page.waitForFunction(() => document.querySelector('[data-cart-content]').getAttribute('aria-busy') === 'true', null, { timeout: 4000 }).catch(() => {});
          cell.ariaBusy = await page.evaluate(() => document.querySelector('[data-cart-content]').getAttribute('aria-busy'));
          cell.result = await measure(scope);
          release(); await sleep(800);
        } else if (st === 'e422') {
          const f = line(0).locator('[data-quantity-field]');
          await f.fill('9999'); await f.press('Enter');
          await page.waitForFunction(() => [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].some((e) => e.textContent.trim()), null, { timeout: 8000 }).catch(() => {});
          cell.errorShown = await page.evaluate(() => [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].some((e) => e.textContent.trim()));
        } else if (st === 'network') {
          await page.route('**/cart/change.js*', (r) => r.abort());
          await line(0).locator('[data-quantity-action="increase"]').click();
          await page.waitForFunction(() => { const n = document.querySelector('cart-page').dataset.errorNetwork; return document.querySelector('[data-cart-live]').textContent.includes(n) || [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].some((e) => e.textContent.includes(n)); }, null, { timeout: 8000 }).catch(() => {});
          cell.errorShown = await page.evaluate(() => { const n = document.querySelector('cart-page').dataset.errorNetwork; return [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].some((e) => e.textContent.includes(n)) || document.querySelector('[data-cart-live]').textContent.includes(n); });
        } else if (st === 'drawer') {
          scope = null;
          await page.evaluate(() => window.scrollTo(0, 0));
          const box = await page.locator('[data-cart-drawer-trigger]').first().boundingBox();
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 5000 });
          cell.drawerOpen = true;
          await settle(page, 'cart-drawer');
        }
        if (st !== 'busy') cell.result = await measure(scope);
        cell.scope = scope || 'document';
      } catch (e) { cell.error = String(e).slice(0, 300); if (/429/.test(cell.error)) { out.blocked = true; out.cells.push(cell); throw e; } }
      out.cells.push(cell);
    }
  } catch (e) { out.error = String(e); console.error(e); }
  out.pass = !out.error && out.cells.every((c) => !c.error && c.result && c.result.finalCount === 0);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out.cells.map((c) => ({ s: c.state, w: c.width, raw: c.result && c.result.violations.length, final: c.result && c.result.finalCount, err: c.error, extra: c.ariaBusy || c.errorShown || c.drawerOpen || c.reachedPlus }))));
  console.log('PASS=' + out.pass, 'file=' + outFile);
  await browser.close();
  process.exit(out.error ? 3 : out.pass ? 0 : 1);
})();
