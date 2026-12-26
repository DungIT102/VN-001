/**
 * main-cart-func.cjs — PRD-18 Task.03b: chuc nang trang /cart (F1 = /cart, gio 2 dong).
 * Che do main: moi thao tac (plus, minus, field+Enter, remove dong 2) chay tren trang VUA TAI (click dau, module chua nap),
 *   roi chay lai chuoi thao tac tren mot trang da nap module ("sau"). Moi buoc: DOM .main-cart + bong bong header vs /cart.js, dem dieu huong.
 * Che do blocked: chan cart-drawer-update.js (abort) -> field+Enter phai POST form goc (ghi Enter lan may), link xoa phai dieu huong.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-func.cjs <out.json> [chromium|firefox] [main|blocked]
 * Che do sync (T03b-N2): dong bo hai chieu trang <-> drawer, dem request change/update/?sections va cart:updated/cart:refresh moi thao tac, cho 2 s khong request them.
 * Che do listeners (T03b-R1, chi chromium): CDP DOMDebugger.getEventListeners(document) truoc/sau 10 lan thay <cart-page> bang cloneNode(true).
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';
const mode = process.argv[4] || 'main';
const PATH = '/cart';
const digits = (s) => String(s || '').replace(/\D/g, '');
const moneyOk = (text, cents) => {
  const d = digits(text); const c = String(cents);
  return d === c || d === (cents / 100).toFixed(2).replace(/\D/g, '') || d === String(Math.round(cents / 100));
};

(async () => {
  const out = { engine, mode, cases: [], console: [], failedReq: [] };
  const { browser, context, page } = await openPreview({ path: PATH, browserName: engine, viewport: { width: 1440, height: 900 }, noPopup: true });
  const origin = new URL(page.url()).origin;
  let navs = 0; let docPosts = []; let reqLog = [];
  try {
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/web-pixels|origin_trials|_shopify_test|cdn.shopify.com|Shopify/.test(m.text())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('response', (r) => { if (r.status() >= 400) out.failedReq.push(r.status() + ' ' + new URL(r.url()).pathname); });
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs++; });
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (r.isNavigationRequest() && r.method() === 'POST') docPosts.push(u.pathname);
      if (/cart-drawer-update|\/cart\//.test(u.pathname) || u.pathname === '/cart.js') reqLog.push(r.method() + ' ' + u.pathname + u.search.slice(0, 40));
    });
    const reqAll = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (/\/cart\/(change|update)\.js/.test(u.pathname) || /[?&](sections|section_id)=/.test(u.search) || /cart-(page|drawer-update)\.js/.test(u.pathname)) reqAll.push({ t: Date.now(), m: r.method(), p: u.pathname + u.search.slice(0, 50) }); });
    if (process.env.JS_FILE) await page.route(/\/cart-page\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.JS_FILE, 'utf8') })); // another version of cart-page.js
    if (mode === 'blocked') await page.route(/cart-drawer-update/, (r) => r.abort());

    const cartJs = async () => (await context.request.get(origin + '/cart.js')).json();
    const domState = () => page.evaluate(() => {
      const root = document.querySelector('.main-cart');
      const lines = [...root.querySelectorAll('[data-key]')].map((l) => ({
        key: l.dataset.key,
        q: (l.querySelector('[data-quantity-field]') || {}).value,
        total: ((l.querySelector('.cart-line-item__price-current') || l.querySelector('.cart-line-item__price') || {}).textContent || '').trim()
      }));
      const sub = root.querySelector('.sn-cart-summary__row:first-child .sn-cart-summary__amount, .sn-cart-summary__row:first-child span:last-child');
      const tot = root.querySelector('[data-cart-total]');
      const bubbles = [...document.querySelectorAll('[data-cart-count]')].filter((b) => !b.closest('cart-drawer'));
      const b = bubbles[0];
      return { lines, sub: sub ? sub.textContent.trim() : null, tot: tot ? tot.textContent.trim() : null, bubble: b ? b.textContent.trim() : null, bubbleHidden: b ? b.hidden : null, url: location.pathname };
    });
    const compare = (c, d) => {
      const issues = [];
      if (c.items.length !== d.lines.length) issues.push('lines ' + d.lines.length + ' vs ' + c.items.length);
      c.items.forEach((it, i) => {
        const l = d.lines[i]; if (!l) return;
        if (l.key !== it.key) issues.push('key' + i);
        if (String(l.q) !== String(it.quantity)) issues.push('qty' + i + ' ' + l.q + ' vs ' + it.quantity);
        if (!moneyOk(l.total, it.final_line_price)) issues.push('lineTotal' + i + ' ' + l.total + ' vs ' + it.final_line_price);
      });
      if (d.sub !== null && !moneyOk(d.sub, c.items_subtotal_price)) issues.push('subtotal ' + d.sub + ' vs ' + c.items_subtotal_price);
      if (d.tot !== null && !moneyOk(d.tot, c.total_price)) issues.push('total ' + d.tot + ' vs ' + c.total_price);
      const bub = d.bubble === null ? null : ((d.bubble.match(/\d+/) || [''])[0]);
      if (bub !== null && !(bub === String(c.item_count) || (c.item_count === 0 && (d.bubbleHidden || bub === '' || bub === '0')))) issues.push('bubble ' + d.bubble + ' vs ' + c.item_count);
      return issues;
    };
    // doi toi khi DOM khop /cart.js (toi da 6 s); tra ve ms da cho
    const settleMatch = async (reached) => {
      const t0 = Date.now(); let c; let d; let issues;
      for (;;) {
        c = await cartJs(); d = await domState(); issues = compare(c, d);
        if (reached && !reached(c)) issues.push('cart.js not yet at expected state');
        if (!issues.length || Date.now() - t0 > 6000) break;
        await sleep(250);
      }
      return { c, d, issues, waitedMs: Date.now() - t0 };
    };
    const fresh = async (qty) => {
      await page.goto(origin + '/', { waitUntil: 'load' });
      await seedCart(page, { lines: 2, qty });
      await page.goto(origin + PATH, { waitUntil: 'load' });
      await page.locator('.main-cart [data-key]').first().waitFor();
      await sleep(400);
    };
    const line = (i) => page.locator('.main-cart [data-key]').nth(i);
    const OPS = {
      plus: { qty: 1, run: () => line(0).locator('[data-quantity-action="increase"]').click() },
      minus: { qty: 2, run: () => line(0).locator('[data-quantity-action="decrease"]').click() },
      field: { qty: 1, run: async () => { const f = line(0).locator('[data-quantity-field]'); await f.fill('3'); await f.press('Enter'); } },
      remove: { qty: 1, run: () => line(1).locator('.cart-line-item__remove').click() }
    };
    const EXPECT = {
      plus: (b) => (c) => c.items[0].quantity === b.items[0].quantity + 1,
      minus: (b) => (c) => c.items[0].quantity === b.items[0].quantity - 1,
      field: () => (c) => c.items[0].quantity === 3,
      remove: (b) => (c) => c.items.length === b.items.length - 1
    };
    const measure = async (name, phase, fn, allowNav) => {
      navs = 0; docPosts = []; reqLog = [];
      const b = await cartJs();
      const reached = EXPECT[name](b);
      await fn();
      const r = await settleMatch(reached);
      const rec = { op: name, phase, navigations: navs, docPosts: docPosts.slice(), match: r.issues.length === 0, issues: r.issues, waitedMs: r.waitedMs, cart: { item_count: r.c.item_count, total: r.c.total_price, qty: r.c.items.map((i) => i.quantity) }, dom: { sub: r.d.sub, tot: r.d.tot, bubble: r.d.bubble, q: r.d.lines.map((l) => l.q) }, req: reqLog.slice(0, 8) };
      rec.pass = rec.match && (allowNav || (navs === 0 && docPosts.length === 0));
      out.cases.push(rec); return rec;
    };

    if (mode === 'main') {
      // click dau: moi thao tac tren trang vua tai
      for (const [name, op] of Object.entries(OPS)) {
        await fresh(op.qty);
        await measure(name, 'first', op.run, false);
      }
      // sau khi module da nap: chuoi thao tac tren cung mot trang
      await fresh(2);
      await line(0).hover(); await page.waitForResponse(/cart-drawer-update/, { timeout: 4000 }).catch(() => {}); await sleep(600);
      for (const name of ['plus', 'minus', 'field', 'remove']) await measure(name, 'after', OPS[name].run, false);
    } else if (mode === 'sync') {
      await context.addInitScript(() => { window.__ev = { updated: 0, refresh: 0 }; document.addEventListener('cart:updated', () => window.__ev.updated++); document.addEventListener('cart:refresh', () => window.__ev.refresh++); });
      const drawerState = () => page.evaluate(() => {
        const dr = document.querySelector('cart-drawer');
        if (!dr) return null;
        const lines = [...dr.querySelectorAll('[data-key]')].map((l) => ({ key: l.dataset.key, q: (l.querySelector('[data-quantity-field]') || {}).value }));
        const tot = dr.querySelector('[data-cart-total]');
        return { lines, total: tot ? tot.textContent.trim() : null, open: !!(dr.querySelector('dialog') || {}).open };
      });
      const drawerIssues = (c, d) => {
        const is = [];
        if (!d) return ['no cart-drawer element'];
        if (d.lines.length !== c.items.length) is.push('lines ' + d.lines.length + ' vs ' + c.items.length);
        c.items.forEach((it, i) => { const l = d.lines[i]; if (l && (l.key !== it.key || String(l.q) !== String(it.quantity))) is.push('line' + i + ' ' + (l && l.q) + ' vs ' + it.quantity); });
        if (d.total !== null && !moneyOk(d.total, c.total_price)) is.push('total ' + d.total + ' vs ' + c.total_price);
        return is;
      };
      const drawerSettle = async () => { const t0 = Date.now(); let c; let d; let is; for (;;) { c = await cartJs(); d = await drawerState(); is = drawerIssues(c, d); if (!is.length || Date.now() - t0 > 6000) break; await sleep(250); } return { c, d, is, ms: Date.now() - t0 }; };
      const summarize = (since) => {
        const l = reqAll.filter((r) => r.t >= since);
        return { change: l.filter((r) => /change\.js/.test(r.p)).length, update: l.filter((r) => /\/cart\/update\.js/.test(r.p)).length, sections: l.filter((r) => /[?&](sections|section_id)=/.test(r.p)).length, modules: l.filter((r) => !/\/cart\//.test(r.p) && /\.js/.test(r.p)).map((r) => r.p), all: l.map((r) => r.m + ' ' + r.p) };
      };
      const evs = () => page.evaluate(() => ({ ...window.__ev }));
      const resetEv = () => page.evaluate(() => { window.__ev.updated = 0; window.__ev.refresh = 0; });
      const openDrawer = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const before = page.url();
        await page.locator('[data-cart-drawer-trigger]').first().click();
        await sleep(600);
        const st = await drawerState();
        return { opened: !!(st && st.open), urlChanged: page.url() !== before, url: page.url() };
      };
      const step = async (label, dir, action) => {
        const t0 = Date.now(); await resetEv(); navs = 0;
        await action();
        const first = await settleMatch(null);
        const dd = await drawerSettle();
        const afterSettle = Date.now();
        await sleep(2000);
        const sFull = summarize(t0); const sLate = reqAll.filter((r) => r.t > afterSettle).length;
        const e = await evs();
        const rec = { label, dir, navigations: navs, page: { issues: first.issues, ms: first.waitedMs }, drawer: { issues: dd.is, ms: dd.ms, open: dd.d && dd.d.open }, requests: sFull, requestsAfterSettle2s: sLate, events: e, cart: { qty: dd.c.items.map((i) => i.quantity), total: dd.c.total_price } };
        rec.emitterRequests = sFull.change + sFull.update; rec.totalRequests = sFull.change + sFull.update + sFull.sections;
        rec.pass = navs === 0 && !first.issues.length && !dd.is.length && sFull.change === 1 && e.updated === 1 && sLate === 0;
        out.cases.push(rec); return rec;
      };
      // Chieu A: doi tren trang khi drawer DONG, roi mo drawer
      await fresh(1);
      out.drawerPresent = !!(await drawerState());
      await step('A1 page plus (drawer closed)', 'A', () => line(0).locator('[data-quantity-action="increase"]').click());
      const o1 = await openDrawer();
      const d1 = await drawerSettle();
      out.cases.push({ label: 'A2 open drawer after page change', open: o1, issues: d1.is, qty: d1.c.items.map((i) => i.quantity), drawerQty: d1.d && d1.d.lines.map((l) => l.q), pass: o1.opened && !o1.urlChanged && !d1.is.length });
      await page.keyboard.press('Escape'); await sleep(500);
      await step('A3 page plus again (drawer module loaded, drawer closed)', 'A', () => line(0).locator('[data-quantity-action="increase"]').click());
      // Bien the: drawer da mo truoc, thao tac tren trang
      const o2 = await openDrawer();
      const inert = await page.evaluate(() => { const b = document.querySelector('.main-cart [data-quantity-action="increase"]'); const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { covered: top !== b && !b.contains(top), topEl: top && (top.tagName + '.' + String(top.className).slice(0, 40)) }; });
      out.cases.push({ label: 'A4 variant: drawer open then page op', open: o2, blocked: inert, note: inert.covered ? 'modal dialog covers the page: user cannot click page "+" while drawer open; variant not runnable by a user' : 'page clickable', pass: null });
      // Chieu B: drawer dang mo, doi trong drawer
      await step('B1 drawer plus (drawer open)', 'B', () => page.locator('cart-drawer [data-key]').first().locator('[data-quantity-action="increase"]').click());
      await page.keyboard.press('Escape'); await sleep(500);
      const pb = await settleMatch(null);
      out.cases.push({ label: 'B2 after close drawer, .main-cart vs /cart.js', navigations: navs, issues: pb.issues, dom: { q: pb.d.lines.map((l) => l.q), sub: pb.d.sub, tot: pb.d.tot, bubble: pb.d.bubble }, cart: { qty: pb.c.items.map((i) => i.quantity), sub: pb.c.items_subtotal_price }, pass: !pb.issues.length && navs === 0 });
      await openDrawer();
      await step('B3 drawer minus (drawer open)', 'B', () => page.locator('cart-drawer [data-key]').first().locator('[data-quantity-action="decrease"]').click());
      await page.keyboard.press('Escape'); await sleep(500);
      const pb2 = await settleMatch(null);
      out.cases.push({ label: 'B4 after close drawer', issues: pb2.issues, pass: !pb2.issues.length });
    } else if (mode === 'listeners') {
      if (engine !== 'chromium') throw new Error('listeners mode needs chromium (CDP)');
      await context.addInitScript(() => { window.__ev = { updated: 0 }; document.addEventListener('cart:updated', () => window.__ev.updated++); });
      await fresh(1);
      const cdp = await context.newCDPSession(page);
      const scripts = {}; cdp.on('Debugger.scriptParsed', (e) => { scripts[e.scriptId] = e.url || ('(anon) ' + e.scriptId); }); await cdp.send('Debugger.enable');
      const count = async () => {
        const { result } = await cdp.send('Runtime.evaluate', { expression: 'document' });
        const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
        const by = {}; for (const l of listeners) by[l.type] = (by[l.type] || 0) + 1;
        const vis = listeners.filter((l) => l.type === 'visibilitychange').map((l) => (scripts[l.scriptId] || l.scriptId).split('/').pop().slice(0, 40) + ':' + l.lineNumber);
        await cdp.send('Runtime.releaseObject', { objectId: result.objectId }).catch(() => {});
        return { total: listeners.length, by, visibilitychangeSrc: vis };
      };
      const settleMod = async () => { await page.evaluate(() => document.querySelector('[data-cart-items]').dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))); await sleep(800); };
      const initial = await count();
      await settleMod();
      const baseline = await count();
      const series = [];
      for (let n = 1; n <= 10; n++) {
        await page.evaluate(() => { const el = document.querySelector('cart-page'); el.replaceWith(el.cloneNode(true)); });
        await settleMod();
        const c = await count(); series.push({ n, total: c.total, by: c.by, vis: c.visibilitychangeSrc });
      }
      const last = series[series.length - 1];
      const grown = Object.keys(last.by).filter((k) => (last.by[k] || 0) > (baseline.by[k] || 0));
      // visibilitychange: Shopify platform scripts (perf-kit, wpm) add one listener on the first replacement, not per replacement (sources in series[].vis)
      const themeGrown = grown.filter((k) => k !== 'visibilitychange');
      const maxTotal = Math.max(...series.map((x) => x.total));
      out.cases.push({ label: 'R1 document listeners', initial, baseline, series, finalTotal: last.total, maxTotal, typesGrown: grown, themeTypesGrown: themeGrown, cartUpdatedBaseline: baseline.by['cart:updated'] || 0, cartUpdatedFinal: last.by['cart:updated'] || 0, pass: themeGrown.length === 0 && maxTotal <= baseline.total + grown.length });
      await page.evaluate(() => { window.__ev.updated = 0; });
      const b = await cartJs(); navs = 0;
      await line(0).locator('[data-quantity-action="increase"]').click();
      const r = await settleMatch((c) => c.items[0].quantity === b.items[0].quantity + 1);
      await sleep(1500);
      const upd = await page.evaluate(() => window.__ev.updated);
      out.cases.push({ label: 'R1b plus after 10 replacements', issues: r.issues, updated: upd, navigations: navs, pass: !r.issues.length && upd === 1 && navs === 0 });
    } else {
      // module bi chan: field+Enter -> POST form goc
      await fresh(1);
      navs = 0; docPosts = [];
      const f = line(0).locator('[data-quantity-field]');
      await f.fill('3');
      const tries = [];
      for (let n = 1; n <= 3; n++) {
        await f.press('Enter').catch((e) => out.console.push('press-err ' + String(e).slice(0, 80)));
        await page.waitForLoadState('load').catch(() => {}); await sleep(800);
        const c = await cartJs();
        tries.push({ enter: n, qty: c.items.map((i) => i.quantity), navigations: navs, docPosts: docPosts.slice() });
        if (c.items[0] && c.items[0].quantity === 3) break;
        const f2 = line(0).locator('[data-quantity-field]'); await f2.fill('3');
      }
      out.cases.push({ op: 'field-blocked', tries, pass: tries[tries.length - 1].qty[0] === 3, enterThatWorked: tries.findIndex((t) => t.qty[0] === 3) + 1 });
      // link xoa: dieu huong va xoa duoc
      await fresh(1);
      navs = 0; const before = (await cartJs()).items.length;
      await Promise.all([page.waitForNavigation({ timeout: 8000 }).catch(() => null), line(1).locator('.cart-line-item__remove').click()]);
      await page.waitForLoadState('load').catch(() => {}); await sleep(500);
      const c = await cartJs(); const d = await domState();
      out.cases.push({ op: 'remove-blocked', navigations: navs, linesBefore: before, linesAfter: c.items.length, domLines: d.lines.length, issues: compare(c, d), pass: navs >= 1 && c.items.length === before - 1 && compare(c, d).length === 0 });
    }
    out.allPass = out.cases.every((c) => c.pass !== false);
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'main-cart-func.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
