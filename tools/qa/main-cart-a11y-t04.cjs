/**
 * main-cart-a11y-t04.cjs — PRD-18 T04-A1: live region 1 lan (4.1.3) + axe 0 o busy/422/mang/rong tren /cart (F1, gio 2 dong).
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-a11y-t04.cjs [out.json] [chromium|firefox]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outFile = process.argv[2] || path.join(__dirname, '.state', 'main-cart-t04-a1.json');
const engine = process.argv[3] || 'chromium';

(async () => {
  const out = { engine, live: {}, axe: {}, empty: {}, console: [] };
  const { browser, page } = await openPreview({ path: '/cart', browserName: engine, viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
  const fresh = async () => {
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await page.goto(origin + '/', { waitUntil: 'load' });
    await seedCart(page, { lines: 2, qty: 1 });
    await page.goto(origin + '/cart', { waitUntil: 'load' });
    await page.locator('.main-cart [data-key]').first().waitFor();
    await sleep(400);
  };
  const observe = () => page.evaluate(() => {
    window.__log = []; if (window.__mo) window.__mo.disconnect();
    const snap = () => {
      const m = { live: (document.querySelector('[data-cart-live]') || {}).textContent };
      document.querySelectorAll('.main-cart [role="alert"]').forEach((a, i) => { m['alert:' + (a.id || i)] = a.textContent; });
      return m;
    };
    let last = snap();
    window.__mo = new MutationObserver(() => {
      const now = snap();
      for (const k of new Set([...Object.keys(last), ...Object.keys(now)])) {
        const a = (last[k] || '').trim(), b = (now[k] || '').trim();
        if (a !== b) window.__log.push({ src: k.startsWith('alert') ? 'alert' : 'live', id: k, from: a, to: b });
      }
      last = now;
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  const getLog = async () => { await sleep(1500); return page.evaluate(() => window.__log); };
  const line = (i) => page.locator('.main-cart [data-key]').nth(i);
  const doAxe = async (label) => {
    await settle(page, '.main-cart');
    const run = () => new AxeBuilder({ page }).include('.main-cart').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    let r = await run();
    let v = r.violations.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.map((n) => n.target.join(' ')) }));
    out.axe[label] = { violations: v, passes: r.passes.length };
  };
  try {
    // 1a updated
    await fresh(); await observe();
    await line(0).locator('[data-quantity-action="increase"]').click();
    let log = await getLog();
    out.live.updated = { log, liveNonEmpty: log.filter((l) => l.src === 'live' && l.to), liveFinal: await page.evaluate(() => document.querySelector('[data-cart-live]').textContent.trim()) };
    // 1b removed
    await observe();
    await line(1).locator('.cart-line-item__remove').click();
    await page.waitForFunction(() => document.querySelectorAll('.main-cart [data-key]').length === 1, null, { timeout: 8000 }).catch(() => {});
    log = await getLog();
    out.live.removed = { log, liveNonEmpty: log.filter((l) => l.src === 'live' && l.to), liveFinal: await page.evaluate(() => document.querySelector('[data-cart-live]').textContent.trim()) };
    // 1c 422
    await fresh(); await observe();
    const f = line(0).locator('[data-quantity-field]');
    await f.fill('9999'); await f.press('Enter');
    await page.waitForFunction(() => [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].some((e) => e.textContent.trim()), null, { timeout: 8000 }).catch(() => {});
    log = await getLog();
    out.live.e422 = { log, alertSets: log.filter((l) => l.src === 'alert' && l.to), liveNonEmpty: log.filter((l) => l.src === 'live' && l.to), liveFinal: await page.evaluate(() => document.querySelector('[data-cart-live]').textContent.trim()) };
    await doAxe('422');
    // 1d network
    await fresh(); await observe();
    await page.route('**/cart/change.js*', (r) => r.abort());
    await line(0).locator('[data-quantity-action="increase"]').click();
    await page.waitForFunction(() => { const n = document.querySelector('cart-page').dataset.errorNetwork; return document.querySelector('[data-cart-live]').textContent.includes(n) || [...document.querySelectorAll('.main-cart [id^="CartPage-Error-"]')].some((e) => e.textContent.includes(n)); }, null, { timeout: 8000 }).catch(() => {});
    log = await getLog();
    out.live.network = { log, alertSets: log.filter((l) => l.src === 'alert' && l.to), liveNonEmpty: log.filter((l) => l.src === 'live' && l.to), liveFinal: await page.evaluate(() => document.querySelector('[data-cart-live]').textContent.trim()) };
    await doAxe('network');
    // busy
    await fresh();
    let release; const gate = new Promise((r) => { release = r; });
    await page.route('**/cart/change.js*', async (route) => { await gate; await route.continue(); });
    await line(0).locator('[data-quantity-action="increase"]').click();
    await page.waitForFunction(() => document.querySelector('[data-cart-content]').getAttribute('aria-busy') === 'true', null, { timeout: 4000 }).catch(() => {});
    out.axe.busyAttr = await page.evaluate(() => document.querySelector('[data-cart-content]').getAttribute('aria-busy'));
    await doAxe('busy');
    release();
    await sleep(1000);
    // empty
    await fresh();
    for (let i = 0; i < 2; i++) {
      await line(0).locator('.cart-line-item__remove').click();
      const n = 1 - i;
      await page.waitForFunction((c) => document.querySelectorAll('.main-cart [data-key]').length === c, n, { timeout: 8000 }).catch(() => {});
      await sleep(500);
    }
    await page.locator('.main-cart__empty-message').waitFor({ timeout: 8000 }).catch(() => {});
    await settle(page, '.main-cart');
    out.empty = await page.evaluate(() => {
      const a = document.activeElement, msg = document.querySelector('.main-cart__empty-message');
      const cs = a ? getComputedStyle(a) : null;
      return { activeIsMsg: a === msg, active: a ? a.tagName + '.' + String(a.className).slice(0, 50) : null, tabindex: a && a.getAttribute('tabindex'), matchesFocusVisible: a ? a.matches(':focus-visible') : null, outline: cs && { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor, offset: cs.outlineOffset }, boxShadow: cs && cs.boxShadow };
    });
    await doAxe('empty');
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
