/**
 * cart-drawer-t03b-n2.cjs — PRD-07 Task.03b vong 2: tuan tu hoa request.
 * Mode: fast5 (5 click + nhanh, do chong cheo change.js) | multikey (+ dong0 roi + dong1) | neterr (abort change.js thu 2) | ctrl (Ctrl+click xoa)
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03b-n2.cjs <out.json> <chromium|firefox> <mode>
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';
const mode = process.argv[4] || 'fast5';
const PATH = '/?view=qa-cart-drawer';
(async () => {
  const out = { engine, mode, console: [], failedReq: [] };
  const { browser, context, page } = await openPreview({ path: PATH, browserName: engine, viewport: { width: 1440, height: 900 } });
  const origin = new URL(page.url()).origin;
  try {
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('response', (r) => { if (r.status() >= 400) out.failedReq.push(r.status() + ' ' + new URL(r.url()).pathname); });
    const t0 = Date.now(); const ch = []; const all = [];
    const m = new Map();
    page.on('request', (r) => { const u = new URL(r.url()).pathname + new URL(r.url()).search; if (/\/cart\/|\/cart\.js|sections=/.test(u)) { const e = { u: u.slice(0, 60), s: Date.now() - t0, e: null, st: null }; m.set(r, e); all.push(e); if (/change\.js/.test(u)) ch.push(e); } });
    page.on('requestfinished', (r) => { const e = m.get(r); if (e) e.e = Date.now() - t0; });
    page.on('requestfailed', (r) => { const e = m.get(r); if (e) { e.e = Date.now() - t0; e.st = 'FAILED'; } });
    const cartJs = async () => (await (await context.request.get(origin + '/cart.js')).json());
    const dom = () => page.evaluate(() => {
      const el = document.querySelector('cart-drawer');
      const c = document.querySelector('[data-cart-count]');
      return { open: el.querySelector('dialog').open, lines: [...el.querySelectorAll('[data-key]')].map((l) => [l.dataset.key, l.querySelector('[data-quantity-field]').value]), count: c ? c.textContent.trim() : null, busy: !!el.querySelector('#CartDrawer-Content[aria-busy]'), url: location.pathname + location.search };
    });
    const idle = () => page.waitForFunction(() => !document.querySelector('#CartDrawer-Content[aria-busy]'), null, { timeout: 10000 }).catch(() => {});
    const openDrawer = async () => { await page.locator('[data-cart-drawer-trigger]').first().click(); await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 4000 }); await sleep(600); };
    const line = (i) => page.locator('cart-drawer [data-key]').nth(i);
    const overlap = () => { let n = 0; const s = ch.filter((x) => x.e !== null).sort((a, b) => a.s - b.s); for (let i = 1; i < s.length; i++) if (s[i].s < s[i - 1].e) n++; return n + (ch.some((x) => x.e === null) ? 1000 : 0); };
    const final = async (extra) => {
      await sleep(500); await idle(); await sleep(800); await idle();
      const c = await cartJs(); const d = await dom();
      const cl = JSON.stringify(c.items.map((i) => [i.key, String(i.quantity)]));
      out.res = Object.assign({ cart: c.items.map((i) => [i.quantity]), itemCount: c.item_count, domLines: d.lines, count: d.count, open: d.open, urlOk: d.url === PATH, domEqServer: cl === JSON.stringify(d.lines), countOk: d.count === null || ((d.count.match(/\d+/) || [''])[0]) === String(c.item_count) || c.item_count === 0, changeReqs: ch.map((x) => [x.s, x.e, x.st]), nChange: ch.length, overlaps: overlap(), allReq: all.map((x) => x.u.slice(0, 40) + '@' + x.s + '-' + x.e) }, extra || {});
    };
    await seedCart(page, { lines: mode === 'multikey' || mode === 'neterr' || mode === 'ctrl' ? 3 : 1 }); await page.reload({ waitUntil: 'load' }); await sleep(1000);
    await openDrawer(); await idle();
    if (mode === 'fast5') {
      const before = (await cartJs()).items[0].quantity;
      const plus = line(0).locator('[data-quantity-action="increase"]');
      ch.length = 0;
      for (let i = 0; i < 5; i++) await plus.click({ noWaitAfter: true }).catch((e) => out.console.push('click-err ' + String(e).slice(0, 80)));
      await final({ before, max: await line(0).locator('[data-quantity-field]').getAttribute('max') });
    } else if (mode === 'dedupe') {
      const plus = line(0).locator('[data-quantity-action="increase"]'); const minus = line(0).locator('[data-quantity-action="decrease"]');
      ch.length = 0;
      await plus.click({ noWaitAfter: true }); await minus.click({ noWaitAfter: true });
      await final({});
    } else if (mode === 'multikey') {
      const before = (await cartJs()).items.map((i) => i.quantity);
      await line(0).locator('[data-quantity-action="increase"]').click({ noWaitAfter: true });
      await line(1).locator('[data-quantity-action="increase"]').click({ noWaitAfter: true });
      await final({ before });
    } else if (mode === 'neterr') {
      let n = 0;
      await page.route(/\/cart\/change\.js/, (r) => { n++; if (n === 2) return r.abort(); return r.continue(); });
      const before = (await cartJs()).items.map((i) => i.quantity);
      const plus = line(0).locator('[data-quantity-action="increase"]');
      for (let i = 0; i < 4; i++) await plus.click({ noWaitAfter: true }).catch(() => {});
      await final({ before, changeSeen: n });
    } else if (mode === 'ctrl') {
      const before = JSON.stringify((await cartJs()).items.map((i) => i.quantity));
      ch.length = 0;
      const pages = []; context.on('page', (p) => pages.push(p));
      for (const mod of ['Control', 'Shift', 'Alt']) await line(0).locator('.cart-line-item__remove').click({ modifiers: [mod], noWaitAfter: true }).catch((e) => out.console.push('ctrlclick-err ' + String(e).slice(0, 80)));
      await line(0).locator('.cart-line-item__remove').click({ button: 'middle', noWaitAfter: true }).catch((e) => out.console.push('mid-err ' + String(e).slice(0, 80)));
      await sleep(1500);
      const after = JSON.stringify((await cartJs()).items.map((i) => i.quantity));
      out.newPages = pages.length; for (const p of pages) await p.close().catch(() => {});
      await final({ before, afterQ: after, sameCart: before === after });
    }
  } catch (e) { out.error = String(e); }
  fs.writeFileSync(process.argv[2] || 'n2.json', JSON.stringify(out));
  console.log(JSON.stringify(out));
  await browser.close();
})();
