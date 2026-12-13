/**
 * product-form-core-t06-longtask.cjs - PRD-17r AC-T06-P2: long task (>50 ms) khi mo quick view, doi bien the x3, Add. 1440x900 (env VW/VH doi viewport, vd VW=375 VH=812), CPU x4 (CDP), Chromium. TRACE=1: them res.addTrace = phan bo long task lon nhat pha add (script/style/layout/paint, self-time).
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

// Phan bo self-time theo nhom cho cac task >50 ms sau mark qa-add-start (pha add).
const GROUP = (n) => /^(FunctionCall|EvaluateScript|v8\.compile|v8\.run|RunMicrotasks|EventDispatch|TimerFire|FireAnimationFrame|ParseHTML|HitTest|XHR|ResourceFinish|ProfileChunk|v8\.callFunction|MinorGC|MajorGC|V8\.GC.*)$/.test(n) ? 'script' : /^(UpdateLayoutTree|RecalculateStyles|ScheduleStyleRecalculation|InvalidateLayout)$/.test(n) ? 'style' : /^Layout$/.test(n) ? 'layout' : /^(Paint|PrePaint|Layerize|Commit|UpdateLayer|UpdateLayerTree|CompositeLayers|RasterTask|Decode Image|Decode LazyPixelRef|ImageDecodeTask|Draw LazyPixelRef)$/.test(n) ? 'paint' : 'other';
function addBreakdown(ev) {
  const mk = ev.find((e) => e.name === 'qa-add-start'); if (!mk) return { error: 'no mark' };
  const mainTid = (ev.find((e) => e.name === 'UpdateLayoutTree') || {}).tid;
  const tasks = ev.filter((e) => e.name === 'RunTask' && e.ph === 'X' && e.tid === mainTid && e.dur > 50000 && e.ts >= mk.ts - 1000).sort((a, b) => a.ts - b.ts);
  return tasks.map((t) => {
    const inn = ev.filter((e) => e.ph === 'X' && e.tid === t.tid && e.pid === t.pid && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t && e.name !== 'RunTask').sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    const self = new Map(inn.map((e) => [e, e.dur])); const st = [];
    for (const e of inn) { while (st.length && st[st.length - 1].ts + st[st.length - 1].dur <= e.ts) st.pop(); if (st.length) self.set(st[st.length - 1], self.get(st[st.length - 1]) - e.dur); st.push(e); }
    const g = { script: 0, style: 0, layout: 0, paint: 0, other: 0 }; const by = {};
    for (const e of inn) { const sv = Math.max(0, self.get(e)); g[GROUP(e.name)] += sv; const d = e.args && e.args.data; const k = e.name + (d && d.url ? ' ' + d.url.split('/').pop().split('?')[0] + ':' + d.lineNumber + ' ' + (d.functionName || '') : ''); by[k] = (by[k] || 0) + sv; }
    const tot = Object.values(g).reduce((a, b) => a + b, 0); g.other += Math.max(0, t.dur - tot);
    const detail = inn.filter((e) => /^(UpdateLayoutTree|Layout|Paint|ParseHTML|Decode Image)$/.test(e.name) && e.dur > 3000).map((e) => { const a = e.args || {}; return e.name + ' ' + Math.round(e.dur / 1000) + 'ms ' + JSON.stringify(a.elementCount !== undefined ? { elementCount: a.elementCount } : a.beginData ? { dirty: a.beginData.dirtyObjects, total: a.beginData.totalObjects } : a.data || {}).slice(0, 120); });
    const lbl = (e) => { const d = e.args && e.args.data; return e.name + (d && d.url ? ' ' + d.url.split('/').pop().split('?')[0] + ':' + d.lineNumber + ' ' + (d.functionName || '') : ''); };
    const stk = (e) => { const a = e.args || {}; const sf = (a.beginData && a.beginData.stackTrace) || (a.data && a.data.stackTrace) || a.stackTrace || []; return sf.slice(0, 4).map((f) => (f.functionName || '') + '@' + String(f.url || '').split('/').pop().split('?')[0] + ':' + f.lineNumber); };
    const big = inn.filter((e) => e.dur > 20000).map((e) => ({ ev: lbl(e) + ' ' + Math.round(e.dur / 1000) + 'ms', atMs: +((e.ts - t.ts) / 1000).toFixed(1), parents: inn.filter((q) => q !== e && q.ts <= e.ts && q.ts + q.dur >= e.ts + e.dur).map((q) => lbl(q) + ' ' + Math.round(q.dur / 1000) + 'ms'), stack: stk(e), args: JSON.stringify(e.args || {}).slice(0, 300) }));
    // INVAL=1: nguyen nhan tinh lai style = StyleRecalcInvalidationTracking / ScheduleStyleRecalculation (nut, ly do, stack JS) trong task.
    const invs = ev.filter((e) => e.tid === t.tid && e.ts >= t.ts && e.ts <= t.ts + t.dur && /^(StyleRecalcInvalidationTracking|ScheduleStyleRecalculation|StyleInvalidatorInvalidationTracking)$/.test(e.name));
    const invAgg = {}; for (const e of invs) { const d = (e.args && e.args.data) || {}; const sf = (d.stackTrace || []).slice(0, 3).map((f) => (f.functionName || '') + '@' + String(f.url || '').split('/').pop().split('?')[0] + ':' + f.lineNumber).join(' < '); const k = e.name + ' ' + (d.reason || '') + ' ' + (d.invalidationSet ? '' : '') + (d.nodeName || '') + ' ' + (d.selectorPart || d.invalidatedSelectorId || '') + ' | ' + sf + ' | @' + Math.round((e.ts - t.ts) / 1000) + 'ms'; invAgg[k] = (invAgg[k] || 0) + 1; }
    const inval = Object.entries(invAgg).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v + 'x ' + k);
    const seq = inn.filter((e) => e.dur > 2000).map((e) => '@' + Math.round((e.ts - t.ts) / 1000) + ' ' + lbl(e) + ' ' + (e.dur / 1000).toFixed(1) + 'ms').slice(0, 40);
    return { big, seq, inval, ms: +(t.dur / 1000).toFixed(1), startAfterMarkMs: +((t.ts - mk.ts) / 1000).toFixed(1), groupsMs: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, +(v / 1000).toFixed(1)])), topSelf: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => k + ' ' + (v / 1000).toFixed(1) + 'ms'), detail: detail.slice(0, 12) };
  });
}
(async () => {
  const outFile = process.argv[2] || '';
  const cpu = +(process.argv[3] || 4);
  const { browser, context, page } = await openPreview({ path: PATH, viewport: { width: +(process.env.VW || 1440), height: +(process.env.VH || 900) } });
  const res = { cpu, vw: +(process.env.VW || 1440), phases: [], longtasks: [], errors: [] };
  try {
    const cdp = await context.newCDPSession(page);
    const TRACE = !!process.env.TRACE; const tev = [];
    if (TRACE) { cdp.on('Tracing.dataCollected', (d) => tev.push(...d.value)); await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['devtools.timeline', 'v8.execute', 'disabled-by-default-devtools.timeline', 'blink.user_timing'].concat(process.env.INVAL ? ['disabled-by-default-devtools.timeline.stack', 'disabled-by-default-devtools.timeline.invalidationTracking'] : []) } }); }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
    await page.evaluate(() => {
      window.__lt = []; window.__phase = 'pre';
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ phase: window.__phase, start: Math.round(e.startTime), dur: Math.round(e.duration), attr: (e.attribution || []).map((a) => a.containerType + ':' + (a.containerSrc || a.name)) }); }).observe({ type: 'longtask', buffered: true });
    });
    // DROPRULE=<chuoi>: doi chung (khong sua theme) xoa khoi CSSOM moi luat co selectorText chua chuoi do; ghi so luat da xoa vao res.droppedRules.
    if (process.env.DROPRULE) res.droppedRules = await page.evaluate((needle) => { let n = 0, blocked = 0; const walk = (box) => { const rules = box.cssRules; for (let i = rules.length - 1; i >= 0; i--) { const r = rules[i]; if (r.cssRules && !r.selectorText) walk(r); else if (r.selectorText && r.selectorText.includes(needle)) { box.deleteRule(i); n++; } } }; for (const sh of document.styleSheets) { try { walk(sh); } catch (e) { blocked++; } } return { removed: n, blockedSheets: blocked }; }, process.env.DROPRULE);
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
    await mark('add'); await page.evaluate(() => performance.mark('qa-add-start'));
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
    if (TRACE) { const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done; res.trace = summarize(tev, res.longtasks); res.addTrace = addBreakdown(tev); }
  } catch (e) { res.errors.push(String(e).slice(0, 400)); }
  try {
    res.clear = await page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); const c = await (await fetch('/cart.js')).json(); return c.item_count; });
  } catch (e) { res.errors.push('clear: ' + String(e).slice(0, 200)); }
  await browser.close();
  const s = JSON.stringify(res, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
