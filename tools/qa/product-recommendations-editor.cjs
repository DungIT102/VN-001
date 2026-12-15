/**
 * product-recommendations-editor.cjs — PRD-17d T03-04 AC-N4 (MÔ PHỎNG vòng đời theme editor).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-recommendations-editor.cjs <outDir> [early]
 * Mặc định: instance đầu (rec_a) nạp lại 3 lần (unload -> GET ?section_id= -> thay outerHTML -> load; lần 1 đổi limit-1 và heading),
 *   rồi cuộn 1 lần: đếm request /recommendations/ theo section_id, hiện/heading/số thẻ, quick add 1 lần (/cart.js item_count trước/sau).
 * early: chỉ unload trước khi load window/cuộn xảy ra -> 0 request của instance cũ.
 * (FIX-01: chờ thành công = có .product-recommendations__grid trong mỗi gốc, không dựa vào !hidden)
 * Kết quả: <outDir>/result.json + ảnh. Editor thật vẫn cần người kiểm.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const FIXTURE = '/products/qa-three-options?view=qa-product-recommendations';
const ROOT = '[data-product-recommendations]';
const [outDir = '.', mode = 'main'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

const state = (page) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((r) => ({
  id: r.id, hidden: r.hidden, url: r.dataset.url,
  items: r.querySelectorAll('.product-recommendations__grid li').length,
  headings: [...r.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.textContent.trim()).filter(Boolean),
})), ROOT);

// Mô phỏng một lần editor nạp lại section; edit = { limit, heading } áp lên HTML mới trước khi dispatch load.
function reloadSection(page, sectionIndex, edit) {
  return page.evaluate(async ({ sel, i, edit, fixture }) => {
    const wrapper = document.querySelectorAll(sel)[i].closest('.shopify-section');
    const sid = wrapper.id.replace('shopify-section-', '');
    wrapper.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true, detail: { sectionId: sid } }));
    const res = await fetch(`${location.pathname}?section_id=${encodeURIComponent(sid)}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const fresh = doc.getElementById(wrapper.id);
    const root = fresh.querySelector('[data-product-recommendations]');
    if (edit.limit) { const u = new URL(root.dataset.url, location.origin); u.searchParams.set('limit', edit.limit); root.dataset.url = u.pathname + u.search; }
    if (edit.heading) { const h = fresh.querySelector('h1,h2,h3,h4,h5,h6'); if (h) h.textContent = edit.heading; }
    wrapper.replaceWith(fresh);
    fresh.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true, detail: { sectionId: sid } }));
    return { sid, status: res.status, newUrl: root.dataset.url };
  }, { sel: ROOT, i: sectionIndex, edit, fixture: FIXTURE });
}

async function scrollBottom(page) {
  await page.mouse.move(200, 300);
  for (let i = 0; i < 60; i++) {
    if (await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2)) break;
    const y = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 600);
    await page.waitForFunction((v) => scrollY > v, y, { timeout: 2000 }).catch(() => {});
  }
}

(async () => {
  const out = { mode, simulated: true };
  const log = { console: [], pageerror: [], rec: [], failed: [], cart: [] };
  const vp = { width: 1440, height: 900 };
  const { browser, page } = await openPreview({ path: '/', viewport: vp });
  const t0 = Date.now();
  page.on('console', (m) => log.console.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => log.pageerror.push(String(e)));
  page.on('request', (r) => { if (r.url().includes('/recommendations/')) log.rec.push({ ms: Date.now() - t0, section_id: new URL(r.url()).searchParams.get('section_id'), limit: new URL(r.url()).searchParams.get('limit') }); });
  page.on('response', (r) => { if (/\/cart\/add|\/cart\.js/.test(r.url())) r.text().then((b) => log.cart.push({ url: r.url().replace(STORE, ''), status: r.status(), body: b.slice(0, 300) })).catch(() => {}); });
  page.on('requestfailed', (r) => { if (r.url().includes('/recommendations/')) log.failed.push({ section_id: new URL(r.url()).searchParams.get('section_id'), err: r.failure() && r.failure().errorText }); });
  // heading text comes from the server answer: simulate the saved setting by rewriting it in the response of rec_a
  await page.route('**/recommendations/products**', async (route) => { const res = await route.fetch(); let body = await res.text(); if (route.request().url().includes('__rec_a')) body = body.replace('Related products', 'EDITED HEADING'); await route.fulfill({ response: res, body }); });
  try {
    if (mode === 'early') {
      await page.addInitScript(() => { const orig = window.addEventListener; window.__earlyUnloads = 0; window.addEventListener = function (type, ...rest) { const r = orig.call(this, type, ...rest); if (type === 'load' && document.querySelector('[data-product-recommendations]') && !window.__earlyUnloads) { window.__earlyUnloads = 1; document.querySelectorAll('[data-product-recommendations]').forEach((el) => el.closest('.shopify-section').dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }))); window.__earlyUnloads = 2; } return r; }; });
      await safeGoto(page, STORE + FIXTURE, { waitUntil: 'commit' });
      await page.waitForSelector(ROOT, { state: 'attached' });
      // unload ngay khi DOM có, trước load window và trước cuộn
      const early = await page.evaluate(() => {
        const roots = [...document.querySelectorAll('[data-product-recommendations]')];
        
        return { readyState: document.readyState, n: roots.length, earlyUnloadsAfterModuleRegistered: window.__earlyUnloads };
      });
      await page.waitForLoadState('load');
      out.earlyUnloadFlag = await page.evaluate(() => window.__earlyUnloads);
      await scrollBottom(page);
      await settle(page);
      out.early = { at: early, state: await state(page), rec: log.rec };
    } else {
      await safeGoto(page, STORE + FIXTURE, { waitUntil: 'load' });
      if (process.env.SPACER) await page.evaluate(() => { const w = document.querySelector('[data-product-recommendations]').closest('.shopify-section'); const d = document.createElement('div'); d.style.height = '6000px'; w.before(d); });
      out.recAtLoad = log.rec.length;
      out.initial = await state(page);
      const initialLimit = Number(new URL(out.initial[0].url, STORE).searchParams.get('limit'));
      out.recBeforeReload = log.rec.length;
      out.reloads = [];
      for (let n = 1; n <= 3; n++) {
        out.reloads.push(await reloadSection(page, 0, { limit: Math.max(1, initialLimit - 1), heading: 'EDITED HEADING' }));
      }
      out.recAfterReloadsBeforeScroll = log.rec.length;
      out.stateBeforeScroll = await state(page);
      await scrollBottom(page);
      await page.waitForFunction((sel) => [...document.querySelectorAll(sel)].every((r) => r.querySelector(".product-recommendations__grid")), ROOT, { timeout: 10000 }).catch(() => {});
      await settle(page);
      out.stateAfterScroll = await state(page);
      out.initialLimit = initialLimit;
      out.rec = log.rec;
      await page.locator(ROOT).first().scrollIntoViewIfNeeded();
      await settle(page);
      await page.locator(ROOT).first().screenshot({ path: path.join(outDir, 'editor-rec_a-after-3-reloads.png') }).catch(() => {});
      // quick add 1 lần trên instance đầu
      const cart = () => page.evaluate(async () => (await (await fetch('/cart.js?t=' + Date.now(), { cache: 'no-store' })).json()).item_count);
      out.cartBefore = await cart();
      const btn = page.locator(`${ROOT} .product-card__icon--add`).first();
      out.quickAddButtons = await page.locator(`${ROOT} .product-card__icon--add`).count();
      await btn.scrollIntoViewIfNeeded();
      await settle(page);
      const box = await btn.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const addResp = page.waitForResponse((r) => r.url().includes('/cart/add'), { timeout: 10000 }).catch(() => null);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      const ar = await addResp;
      out.addResponse = ar ? { status: ar.status(), body: (await ar.text()).slice(0, 300) } : null;
      await page.waitForFunction(async (b) => (await (await fetch('/cart.js?t=' + Date.now(), { cache: 'no-store' })).json()).item_count > b, out.cartBefore, { timeout: 8000, polling: 500 }).catch(() => {});
      await settle(page);
      out.cartAfter = await cart();
      await page.screenshot({ path: path.join(outDir, 'editor-after-quick-add.png') });
    }
  } finally {
    out.requestsFailed = log.failed; out.cartLog = log.cart;
    out.pageerror = log.pageerror;
    out.console = log.console;
    out.rec = log.rec;
    fs.writeFileSync(path.join(outDir, `result-${mode}.json`), JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out, null, 1));
    await browser.close();
  }
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
