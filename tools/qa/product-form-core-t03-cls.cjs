/**
 * product-form-core-t03-cls.cjs - PRD-17r AC-T03-P2: CLS (tach hadRecentInput) theo pha + log mang quick-view.js/product-form.js.
 * Pha: load, intent (hover), open1, close1, open/close x3, variant x3, add (drawer), close. 1440x900 + 375x812, chan font, Chromium.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-form-core-t03-cls.cjs <out.json>
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const BANNER = () => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],[id*=pc__banner],[class*=pc__banner]').forEach((e) => e.remove());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = 'short-sequinned-strappy-dress';
const PATH = '/collections/all?view=qa-quick-view&page=3';
const DLG = '[data-quick-view-root] dialog[open]';
const SCOPE = '[data-quick-view-content]';
const FILES = /\/(quick-view|product-form)\.js/;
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
    const res = { vw: viewport.width, phases: {}, net: {}, errors: [] };
    try {
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
      const reqs = [];
      const t0 = Date.now();
      page.on('request', (r) => { if (FILES.test(r.url())) reqs.push({ ms: Date.now() - t0, request: r.url().split('?')[0].split('/').pop() }); });
      page.on('response', (r) => { if (FILES.test(r.url())) reqs.push({ ms: Date.now() - t0, response: r.url().split('?')[0].split('/').pop(), status: r.status() }); });
      await page.reload({ waitUntil: 'load' });
      await page.evaluate(OBS);
      await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
      let prev = 0;
      const end = async (name, extra = {}) => {
        const all = await page.evaluate(() => window.__ls); const s = all.slice(prev); prev = all.length;
        const ni = s.filter((e) => !e.input);
        res.phases[name] = { cls: +ni.reduce((a, e) => a + e.v, 0).toFixed(5), clsWithInput: +s.filter((e) => e.input).reduce((a, e) => a + e.v, 0).toFixed(5), shiftsNoInput: ni, shiftsWithInput: s.filter((e) => e.input).map((e) => ({ v: e.v, src: e.src })), ...extra };
      };
      await sleep(2500); // observation window: no intent, expect 0 request
      res.net.beforeIntent = reqs.slice();
      await end('load');
      const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
      await page.evaluate(BANNER); await icon.scrollIntoViewIfNeeded(); await sleep(400);
      res.net.afterScrollNoIntent = reqs.slice();
      await end('scroll_to_card');
      reqs.length = 0;
      await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover(); await sleep(300); await icon.hover({ force: true });
      await page.waitForResponse((r) => /quick-view\.js/.test(r.url()), { timeout: 8000 }).catch(() => {});
      await sleep(1500); await settle(page, 'body');
      res.net.afterHover = reqs.slice();
      await end('intent_hover');
      const open = async () => { await page.evaluate(BANNER); await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {}); await icon.click({ force: true }); await page.locator(DLG).waitFor({ state: 'visible', timeout: 15000 }); await page.locator(SCOPE + ' input[type=radio]').first().waitFor({ timeout: 10000 }); await settle(page, '[data-quick-view-root]'); await sleep(500); };
      const close = async () => { await page.keyboard.press('Escape'); await page.locator(DLG).waitFor({ state: 'detached', timeout: 5000 }).catch(() => {}); await settle(page, '[data-quick-view-root]'); await sleep(500); };
      const idle = async () => { await page.locator(SCOPE + '[aria-busy="true"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {}); await settle(page, '[data-quick-view-root]'); await sleep(700); };
      await open(); await end('open_first'); await close(); await end('close_first');
      for (let i = 0; i < 3; i++) { await open(); await close(); }
      await end('open_close_x3');
      await open(); await end('open_before_variants');
      const sizes = page.locator(SCOPE + ' fieldset').nth(1).locator('input[type=radio]:not([disabled])');
      const ids = await sizes.evaluateAll((e) => e.map((x) => x.id));
      const flow = [];
      for (let i = 0; i < 3; i++) {
        const cur = await page.locator(SCOPE + ' fieldset').nth(1).locator('input:checked').getAttribute('id');
        const target = ids.find((x) => x !== cur) || ids[0];
        await page.locator(SCOPE + ' label[for="' + target + '"]').click(); await idle();
        flow.push(await page.locator(SCOPE + ' [name=id]').first().inputValue());
        if (i === 2) { const c = page.locator(SCOPE + ' fieldset').nth(0).locator('input[type=radio]:not([disabled]):not(:checked)').first(); const cid = await c.getAttribute('id'); await page.locator(SCOPE + ' label[for="' + cid + '"]').click(); await idle(); flow.push(await page.locator(SCOPE + ' [name=id]').first().inputValue()); }
      }
      await end('variant_x3', { sizeCount: ids.length, variantIds: flow });
      const add = page.locator(SCOPE + ' form[data-product-form] [type=submit]:not([name=return_to])').first();
      const post = page.waitForResponse((r) => /cart\/add/.test(r.url()), { timeout: 10000 }).catch(() => null);
      await add.click();
      const pr = await post; await sleep(2500); await settle(page, 'body');
      await end('add_to_drawer', { addStatus: pr && pr.status(), drawerOpen: await page.evaluate(() => !!document.querySelector('cart-drawer dialog[open]')), qvOpen: await page.locator(DLG).count() });
      await page.keyboard.press('Escape'); await sleep(800); await settle(page, 'body');
      await end('close_after_add');
      res.net.afterIntentAll = reqs.slice();
      res.net.perfTransfer = await page.evaluate((re) => performance.getEntriesByType('resource').filter((e) => new RegExp(re).test(e.name)).map((e) => ({ f: e.name.split('?')[0].split('/').pop(), transfer: e.transferSize, encodedBody: e.encodedBodySize, decodedBody: e.decodedBodySize, start: Math.round(e.startTime), end: Math.round(e.responseEnd) })), FILES.source);
      res.total = +Object.values(res.phases).reduce((a, p) => a + p.cls, 0).toFixed(5);
    } catch (e) { res.errors.push(String(e).slice(0, 400)); }
    out.push(res);
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
