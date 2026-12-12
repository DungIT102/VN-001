/**
 * product-form-core-t06-longtask.cjs - PRD-17r AC-T06-P2: long task (>50 ms) khi mo quick view, doi bien the x3, Add. 1440x900, CPU x4 (CDP), Chromium.
 * Observer longtask (buffered) gan TRUOC khi mo; moi long task ghi pha (open/variant1-3/add) + attribution. Don gio sau do (cart/clear.js, item_count).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-form-core-t06-longtask.cjs <out.json> [cpu=4]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = 'short-sequinned-strappy-dress';
const PATH = '/collections/all?view=qa-quick-view&page=3';
const DLG = '[data-quick-view-root] dialog[open]';
const SCOPE = '[data-quick-view-content]';
// TRACE=1: them res.trace = tong ket cac task >50 ms theo con (ten su kien, url script, ms) tu trace devtools.timeline.
function summarize(ev, lts) {
  const tasks = ev.filter((e) => e.name === 'RunTask' && e.ph === 'X' && e.dur > 50000);
  return tasks.map((t) => { const kids = ev.filter((e) => e.ph === 'X' && e.tid === t.tid && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.name !== 'RunTask' && e.dur > 8000).sort((a, b) => b.dur - a.dur).slice(0, 8); return { ms: Math.round(t.dur / 1000), kids: kids.map((k) => k.name + ' ' + Math.round(k.dur / 1000) + 'ms ' + ((k.args && k.args.data && (k.args.data.url || k.args.data.functionName)) || '').split('/').pop().slice(0, 60)) }; });
}
(async () => {
  const outFile = process.argv[2] || '';
  const cpu = +(process.argv[3] || 4);
  const { browser, context, page } = await openPreview({ path: PATH, viewport: { width: 1440, height: 900 } });
  const res = { cpu, vw: 1440, phases: [], longtasks: [], errors: [] };
  try {
    const cdp = await context.newCDPSession(page);
    const TRACE = !!process.env.TRACE; const tev = [];
    if (TRACE) { cdp.on('Tracing.dataCollected', (d) => tev.push(...d.value)); await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['devtools.timeline', 'v8.execute', 'disabled-by-default-devtools.timeline'] } }); }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
    await page.evaluate(() => {
      window.__lt = []; window.__phase = 'pre';
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ phase: window.__phase, start: Math.round(e.startTime), dur: Math.round(e.duration), attr: (e.attribution || []).map((a) => a.containerType + ':' + (a.containerSrc || a.name)) }); }).observe({ type: 'longtask', buffered: true });
    });
    const mark = (p) => page.evaluate((x) => { window.__phase = x; }, p);
    const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
    await icon.scrollIntoViewIfNeeded(); await sleep(500);
    await mark('open');
    await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {});
    await icon.click({ force: true });
    await page.locator(DLG).waitFor({ state: 'visible', timeout: 20000 });
    await page.locator(SCOPE + ' input[type=radio]').first().waitFor({ timeout: 15000 });
    await settle(page, '[data-quick-view-root]'); await sleep(800);
    const sizes = page.locator(SCOPE + ' fieldset').nth(1).locator('input[type=radio]:not([disabled])');
    const ids = await sizes.evaluateAll((e) => e.map((x) => x.id));
    res.sizeCount = ids.length; res.variantIds = [];
    for (let i = 0; i < 3; i++) {
      const cur = await page.locator(SCOPE + ' fieldset').nth(1).locator('input:checked').getAttribute('id');
      const target = ids.find((x) => x !== cur) || ids[0];
      await mark('variant' + (i + 1));
      await page.locator(SCOPE + ' label[for="' + target + '"]').click();
      await page.locator(SCOPE + '[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
      await settle(page, '[data-quick-view-root]'); await sleep(800);
      res.variantIds.push(await page.locator(SCOPE + ' [name=id]').first().inputValue());
    }
    await mark('add');
    const post = page.waitForResponse((r) => /cart\/add/.test(r.url()), { timeout: 15000 }).catch(() => null);
    await page.locator(SCOPE + ' form[data-product-form] [type=submit]:not([name=return_to])').first().click();
    const pr = await post;
    res.addStatus = pr && pr.status();
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    await settle(page, 'body'); await sleep(2000);
    res.drawerOpen = await page.evaluate(() => !!document.querySelector('cart-drawer dialog[open]'));
    res.longtasks = await page.evaluate(() => window.__lt);
    res.maxMs = res.longtasks.reduce((a, e) => Math.max(a, e.dur), 0);
    res.countOver50 = res.longtasks.filter((e) => e.dur > 50).length;
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (TRACE) { const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done; res.trace = summarize(tev, res.longtasks); }
  } catch (e) { res.errors.push(String(e).slice(0, 400)); }
  try {
    res.clear = await page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); const c = await (await fetch('/cart.js')).json(); return c.item_count; });
  } catch (e) { res.errors.push('clear: ' + String(e).slice(0, 200)); }
  await browser.close();
  const s = JSON.stringify(res, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
