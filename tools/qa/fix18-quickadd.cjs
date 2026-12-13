/**
 * fix18-quickadd.cjs - FIX-18 do baseline/sau-sua: (a) quick add truc tiep tren the (khong mo quick view), (b) bam Add lap trong quick view.
 * Chromium, CPU x4 (CDP). Moi lan do tai lai trang; don gio (cart/clear.js) truoc va sau; in item_count that cuoi.
 * Chay tu tools/ (cung lenh truoc/sau sua):
 *   export STORE_PASSWORD=...; QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/fix18-quickadd.cjs quickadd <out.json> [vw=1440] [vh=900] [runs=3]
 *   export STORE_PASSWORD=...; QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/fix18-quickadd.cjs repeat   <out.json> [runs=2]
 * quickadd: long task lon nhat tu luc bam den luc cart-drawer dialog `open` + thoi diem open tu click (ms), trung vi.
 * error (AC-T03-N1): node qa/fix18-quickadd.cjs error <out.json> [vw=1440] [vh=900] [shotDir]: route /cart/add* tra 422 JSON roi abort; kiem quick view con open, cart-drawer khong open, text [data-quick-view-status], POST dem, item_count; chup anh.
 * repeat: trong quick view (short-sequinned-strappy-dress) dblclick + 3 click Add nhanh: dem showModal cua dialog cart-drawer, POST /cart/add*, item_count.
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PATH = '/collections/all?view=qa-quick-view&page=3';
const H = 'short-sequinned-strappy-dress';
const CPU = +(process.env.CPU || 4);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

const HOOK = () => {
  window.__q = { t0: null, open: null, lt: [], showModal: 0, modalOwners: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__q.lt.push({ start: e.startTime, dur: e.duration }); }).observe({ type: 'longtask' });
  const orig = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    if (this.closest('cart-drawer')) { window.__q.showModal++; if (window.__q.open === null) window.__q.open = performance.now(); }
    return orig.apply(this, arguments);
  };
  document.addEventListener('click', (e) => { if (window.__q.t0 === null && e.target.closest('[data-qa-target]')) window.__q.t0 = performance.now(); }, true);
  new MutationObserver((ms) => { for (const m of ms) if (m.target.matches && m.target.matches('cart-drawer dialog') && m.target.hasAttribute('open') && window.__q.open === null) window.__q.open = performance.now(); })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
};
const clearCart = (page) => page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); return (await (await fetch('/cart.js')).json()).item_count; });

async function fresh(vw, vh) {
  const o = await openPreview({ path: PATH, viewport: { width: vw, height: vh } });
  const cdp = await o.context.newCDPSession(o.page);
  await o.page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
  return { ...o, cdp };
}

async function quickadd(vw, vh, runs) {
  const out = { mode: 'quickadd', vw, vh, cpu: CPU, runs: [], errors: [] };
  const { browser, page, cdp } = await fresh(vw, vh);
  const posts = []; const consoleErrors = [];
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/cart\/add/.test(rq.url())) posts.push(rq.url()); });
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  try {
    out.startCount = await clearCart(page);
    for (let i = 0; i < runs; i++) {
      const r = { run: i + 1 }; posts.length = 0; consoleErrors.length = 0;
      try {
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
        // the co 1 bien the: form[data-product-card-form] khong nam trong .product-card__sizes (nut "+"), sau do thu nut size dau tien
        r.pick = await page.evaluate(() => {
          const forms = [...document.querySelectorAll('form[data-product-card-form]')];
          const lone = forms.find((f) => !f.closest('.product-card__sizes') && f.querySelector('[type=submit]') && !f.hidden);
          const f = lone || forms[0]; if (!f) return null;
          const btn = f.querySelector('[type=submit]'); btn.setAttribute('data-qa-target', '');
          const card = f.closest('[data-product-card]');
          return { lone: !!lone, title: (card.querySelector('.product-card__title')?.textContent || '').trim().slice(0, 60), formsTotal: forms.length, variantId: f.querySelector('[name=id]')?.value };
        });
        if (!r.pick) { r.error = 'khong co form[data-product-card-form]'; out.runs.push(r); break; }
        await page.evaluate(HOOK);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const btn = page.locator('[data-qa-target]');
        await btn.scrollIntoViewIfNeeded(); await sleep(300);
        await btn.locator("xpath=ancestor::*[@data-product-card][1]").hover().catch(() => {});
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        await sleep(1500); await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner,.shopify-pc__banner__dialog').forEach((e) => e.remove()));
        await settle(page, 'body');
        r.hit = await page.evaluate(() => { const b = document.querySelector('[data-qa-target]'); const rc = b.getBoundingClientRect(); const e = document.elementFromPoint(rc.x + rc.width / 2, rc.y + rc.height / 2); const d = (n) => n ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.className && n.className.toString ? '.' + n.className.toString().trim().split(/\s+/).slice(0, 2).join('.') : '') : null; return { at: d(e), isTarget: !!e && (e === b || b.contains(e)), target: d(b), rect: [Math.round(rc.x), Math.round(rc.y), Math.round(rc.width), Math.round(rc.height)] }; });
        await btn.click({ force: true });
        await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
        await settle(page, 'body'); await sleep(800);
        const q = await page.evaluate(() => window.__q);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const inWin = q.lt.filter((e) => e.start + e.dur >= q.t0 && e.start <= q.open + 5);
        r.openMs = q.open === null ? null : Math.round(q.open - q.t0);
        r.maxLongTaskMs = Math.round(inWin.reduce((a, e) => Math.max(a, e.dur), 0));
        r.longTasksInWindow = inWin.map((e) => Math.round(e.dur));
        r.showModal = q.showModal;
        r.valid = r.openMs !== null && q.t0 !== null;
      } catch (e) { r.error = String(e).slice(0, 300); }
      r.posts = posts.length; r.consoleErrors = [...consoleErrors];
      r.drawerState = await page.evaluate(() => { const c = document.querySelector('cart-drawer'); return { exists: !!c, hasDialog: !!(c && c.querySelector('dialog')), hasOpenMethod: !!(c && typeof c.open === 'function'), dialogOpen: !!document.querySelector('cart-drawer dialog[open]') }; }).catch(() => null);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
      r.cartAfterClear = await clearCart(page).catch(() => 'err');
      out.runs.push(r);
    }
  } catch (e) { out.errors.push(String(e).slice(0, 300)); }
  const ok = out.runs.filter((r) => r.valid);
  out.validRuns = ok.length; out.medianMaxLongTaskMs = med(ok.map((r) => r.maxLongTaskMs)); out.medianOpenMs = med(ok.map((r) => r.openMs));
  out.finalItemCount = await clearCart(page).catch(() => 'err');
  await browser.close();
  return out;
}


async function errorMode(vw, vh, shotDir) {
  const out = { mode: 'error', vw, vh, cases: [], errors: [] };
  const { browser, page } = await fresh(vw, vh);
  let kind = '422'; const posts = [];
  await page.route('**/cart/add*', (route) => {
    posts.push(route.request().url());
    if (kind === '422') return route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, description: 'Test error' }) });
    return route.abort();
  });
  try {
    out.startCount = await clearCart(page);
    for (const k of ['422', 'abort']) {
      kind = k; posts.length = 0; const c = { kind: k };
      try {
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
        const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
        await icon.scrollIntoViewIfNeeded(); await sleep(400);
        await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {});
        await sleep(1500); await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner,.shopify-pc__banner__dialog').forEach((e) => e.remove())); await icon.click({ force: true });
        if (!(await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 4000 }).then(() => true).catch(() => false))) await icon.click({ force: true });
        await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
        await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 15000 });
        await settle(page, '[data-quick-view-root]'); await sleep(800);
        const sub = page.locator('[data-quick-view-content] form[data-product-form] [type=submit]:not([name=return_to])').first();
        await sub.scrollIntoViewIfNeeded(); await sub.click();
        await page.locator('[data-quick-view-status]').filter({ hasText: /\S/ }).first().waitFor({ timeout: 8000 }).catch(() => {});
        await sleep(800); await settle(page, 'body');
        Object.assign(c, await page.evaluate(() => ({
          quickViewOpen: document.querySelectorAll('[data-quick-view-root] dialog[open]').length + '/' + document.querySelectorAll('[data-quick-view-root] dialog').length,
          drawerOpen: document.querySelectorAll('cart-drawer dialog[open]').length + '/' + document.querySelectorAll('cart-drawer dialog').length,
          statusText: (document.querySelector('[data-quick-view-status]') || {}).textContent,
          expectedFailed: (document.querySelector('[data-quick-view-status]') || { dataset: {} }).dataset.failed,
          submitBusy: !!document.querySelector('[data-quick-view-content] form [type=submit][aria-disabled=true]'),
        })));
        c.posts = posts.length; c.itemCount = await page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count);
        if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); await page.screenshot({ path: shotDir + '/n1-' + k + '-' + vw + '.png' }); }
        if (k === 'abort') { await page.unroute('**/cart/add*'); await sub.click(); await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 15000 }).then(() => { c.recoveredAdd = true; }).catch(() => { c.recoveredAdd = false; }); }
      } catch (e) { c.error = String(e).slice(0, 300); }
      c.cartAfterClear = await clearCart(page).catch(() => 'err');
      out.cases.push(c);
    }
  } catch (e) { out.errors.push(String(e).slice(0, 300)); }
  out.finalItemCount = await clearCart(page).catch(() => 'err');
  await browser.close();
  return out;
}

async function repeat(runs) {
  const out = { mode: 'repeat', vw: 1440, cpu: CPU, runs: [], errors: [] };
  const { browser, page, cdp } = await fresh(1440, 900);
  const posts = [];
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/cart\/add/.test(rq.url())) posts.push(rq.url()); });
  try {
    out.startCount = await clearCart(page);
    for (let i = 0; i < runs; i++) {
      const r = { run: i + 1 }; posts.length = 0;
      try {
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
        await page.evaluate(HOOK);
        const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
        await icon.scrollIntoViewIfNeeded(); await sleep(400);
        await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {});
        await icon.click({ force: true });
        await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
        await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 15000 });
        await settle(page, '[data-quick-view-root]'); await sleep(800);
        const sub = page.locator('[data-quick-view-content] form[data-product-form] [type=submit]:not([name=return_to])').first();
        await sub.scrollIntoViewIfNeeded();
        const bb = await sub.boundingBox(); const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        const t = Date.now();
        await page.mouse.dblclick(x, y);
        for (let k = 0; k < 3; k++) await page.mouse.click(x, y);
        r.burstMs = Date.now() - t;
        await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await settle(page, 'body'); await sleep(2500);
        const q = await page.evaluate(() => window.__q);
        r.showModalCalls = q.showModal; r.cartAddPosts = posts.length;
        r.quickViewStillOpen = await page.evaluate(() => !!document.querySelector('[data-quick-view-root] dialog[open]'));
        r.itemCount = await page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count);
      } catch (e) { r.error = String(e).slice(0, 300); }
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
      r.cartAfterClear = await clearCart(page).catch(() => 'err');
      out.runs.push(r);
    }
  } catch (e) { out.errors.push(String(e).slice(0, 300)); }
  out.finalItemCount = await clearCart(page).catch(() => 'err');
  await browser.close();
  return out;
}

(async () => {
  const [mode, outFile] = [process.argv[2], process.argv[3]];
  let res;
  if (mode === 'quickadd') res = await quickadd(+(process.argv[4] || 1440), +(process.argv[5] || 900), +(process.argv[6] || 3));
  else if (mode === 'error') res = await errorMode(+(process.argv[4] || 1440), +(process.argv[5] || 900), process.argv[6]);
  else if (mode === 'repeat') res = await repeat(+(process.argv[4] || 2));
  else { console.error('mode: quickadd|repeat|error'); process.exit(1); }
  const s = JSON.stringify(res, null, 1);
  if (outFile) fs.writeFileSync(outFile, s);
  console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
