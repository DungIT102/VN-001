/**
 * main-cart-cls-states.cjs — AC-T04-P1 (main-cart): CLS trong .main-cart khi doi trang thai (busy roi tha, 422, mang, xoa het), F1 = /cart gio 2 dong.
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-cls-states.cjs [runs=2] [out.json] [widths=1440,375]
 * Chan font. Chi tinh layout-shift co source trong .main-cart, xay ra SAU thoi diem bat dau thao tac (t0).
 *  - clsAC   : bo shift hadRecentInput va shift trong 500 ms sau input cuoi (cach hieu 1, dung AC)
 *  - clsAfter: chi bo hadRecentInput; tinh ca shift <500 ms sau input (cach hieu 2: nghiem hon, vd request treo roi tha)
 *  - clsRaw  : tong tho (tham khao). Nguong: max clsAC <= 0.1 (va bao clsAfter).
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const INIT = () => {
  window.__c = []; window.__in = [];
  ['pointerdown', 'keydown', 'input', 'change', 'click'].forEach((t) => addEventListener(t, () => window.__in.push(performance.now()), true));
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  const desc = (n) => { if (!n) return null; const el = n.nodeType === 1 ? n : n.parentElement; const c = el && typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return (el ? el.tagName.toLowerCase() : '?') + (c ? '.' + c : ''); };
  const inMain = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest && el.closest('.main-cart')); };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__c.push({ t: e.startTime, v: e.value, hri: e.hadRecentInput, main: (e.sources || []).some((s) => inMain(s.node)), src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) }); }).observe({ type: 'layout-shift', buffered: true });
};
const r5 = (n) => +n.toFixed(5);
const sum = (a) => a.reduce((x, e) => x + e.v, 0);

(async () => {
  const [, , runsArg = '2', outArg = '', widthsArg = '1440,375'] = process.argv;
  const outFile = outArg || path.join(__dirname, '.state', 'main-cart-t04-p1.json');
  const runs = +runsArg;
  const out = { note: 'AC-T04-P1; fonts blocked; Chromium', rows: [] };
  for (const w of widthsArg.split(',').map(Number)) {
    const viewport = w === 1440 ? { width: 1440, height: 900 } : { width: 375, height: 812 };
    const { browser, context, page } = await openPreview({ path: '/', viewport, contextOptions: w < 500 ? { isMobile: true } : {}, noPopup: true });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await page.addInitScript(INIT);
    const origin = new URL(page.url()).origin;
    const line = (i) => page.locator('.main-cart [data-key]').nth(i);
    const fresh = async () => {
      await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
      await page.goto(origin + '/', { waitUntil: 'load' });
      await seedCart(page, { lines: 2, qty: 1 });
      await page.goto(origin + '/cart?pb=0', { waitUntil: 'load' });
      await line(0).waitFor();
      await sleep(1500); await settle(page, 'body');
      return page.evaluate(() => performance.now());
    };
    const states = {
      busy: async () => {
        let release; const gate = new Promise((r) => { release = r; });
        await page.route('**/cart/change.js*', async (rt) => { await gate; await rt.continue(); });
        await line(0).locator('[data-quantity-action="increase"]').click();
        await sleep(1500); // giu busy > 500 ms de thay shift luc tha nam ngoai cua so 500 ms
        release();
        await page.waitForFunction(() => !document.querySelector('[data-cart-content]').hasAttribute('aria-busy'), null, { timeout: 8000 }).catch(() => {});
      },
      422: async () => {
        const f = line(0).locator('[data-quantity-field]');
        await f.fill('9999'); await f.press('Enter');
        await page.waitForFunction(() => [...document.querySelectorAll('[id^="CartPage-Error-"]')].some((e) => e.textContent.trim()), null, { timeout: 8000 }).catch(() => {});
      },
      network: async () => {
        await page.route('**/cart/change.js*', (rt) => rt.abort());
        await line(0).locator('[data-quantity-action="increase"]').click();
        await sleep(1500);
      },
      empty: async () => {
        for (let i = 0; i < 2; i++) {
          await line(0).locator('.cart-line-item__remove').click();
          await page.waitForFunction((c) => document.querySelectorAll('.main-cart [data-key]').length === c, 1 - i, { timeout: 8000 }).catch(() => {});
          await sleep(500);
        }
        await page.locator('.main-cart__empty-message').waitFor({ timeout: 8000 }).catch(() => {});
      },
    };
    for (const [name, act] of Object.entries(states)) {
      for (let run = 1; run <= runs; run++) {
        const row = { vw: w, state: name, run };
        try {
          const t0 = await fresh();
          await act();
          await sleep(1500); await settle(page, 'body');
          const { c, ins } = await page.evaluate(() => ({ c: window.__c, ins: window.__in }));
          const main = c.filter((e) => e.main && e.t >= t0);
          const ac = main.filter((e) => !e.hri && !ins.some((t) => e.t >= t && e.t - t < 500));
          const after = main.filter((e) => !e.hri);
          Object.assign(row, { clsAC: r5(sum(ac)), clsAfter: r5(sum(after)), clsRaw: r5(sum(main)), pageRaw: r5(sum(c.filter((e) => e.t >= t0))),
            shifts: main.map((e) => ({ t: Math.round(e.t - t0), v: r5(e.v), hri: e.hri, sinceInput: Math.round(Math.min(...ins.filter((t) => t <= e.t).map((t) => e.t - t), 1e9)), src: e.src })) });
        } catch (e) { row.error = String(e).slice(0, 200); }
        out.rows.push(row);
        console.log([w, name, run, row.error ? 'ERR ' + row.error : `AC ${row.clsAC} after ${row.clsAfter} raw ${row.clsRaw}`].join(' '));
      }
    }
    await browser.close();
  }
  const ok = out.rows.filter((r) => !r.error);
  out.maxAC = Math.max(...ok.map((r) => r.clsAC)); out.maxAfter = Math.max(...ok.map((r) => r.clsAfter));
  out.errors = out.rows.length - ok.length;
  out.passAC = out.errors === 0 && out.maxAC <= 0.1; out.passAfter = out.errors === 0 && out.maxAfter <= 0.1;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log('maxAC', out.maxAC, 'maxAfter', out.maxAfter, 'errors', out.errors, 'passAC', out.passAC, 'passAfter', out.passAfter);
})().catch((e) => { console.error(e.message); process.exit(1); });
