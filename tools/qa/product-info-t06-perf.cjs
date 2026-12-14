/**
 * product-info-t06-perf.cjs - PRD-17b AC-T06-P1/P2 (product page, main-product).
 * P1: JS cua theme nap luc tai (khong cache, tai + 2 s) va sau y dinh dau tien (pointerdown/focus vao picker): ten file, phase, byte gzip sau minify
 *     (cung cach js-size.cjs, doc tu assets/ tren dia). Script nen tang Shopify / CDN ngoai theme bi loai (chi lay file ten trong assets/).
 * P2: Chromium 1440, CPU x4: click 3 radio khac nhau; moi lan: ms tu click den khi DOM xong (variantId doi + het aria-busy), longtask lon nhat,
 *     event timing (INP proxy), byte gzip/giai nen phan hoi Section Rendering API (section_id=...). Lan dau co nap lui ghi rieng (first).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-info-t06-perf.cjs <out.json> [cpu=4]
 */
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const esbuild = require('esbuild');
const { openPreview, settle } = require('./preview.cjs');
const ASSETS = path.join(__dirname, '..', '..', 'assets');
const PICKER = '[data-product-region="picker"]';
const PAGES = [
  ['P-ten', '/products/qa-ten-sizes?view=qa-product-info'],
  ['P-multi', '/products/short-sequinned-strappy-dress?view=qa-product-info'],
  ['P-single', '/products/qa-one-image?view=qa-product-info']
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const gzMin = (file) => {
  const f = path.join(ASSETS, file);
  if (!fs.existsSync(f)) return null;
  const src = fs.readFileSync(f, 'utf8');
  const isModule = /^\s*(import|export)\b/m.test(src);
  const out = esbuild.transformSync(src, { minify: true, loader: 'js', ...(isModule ? { format: 'esm' } : {}) }).code;
  return { min: Buffer.byteLength(out), gzip: zlib.gzipSync(out, { level: 9 }).length };
};

(async () => {
  const outFile = process.argv[2]; const cpu = +(process.argv[3] || 4);
  const out = { date: new Date().toISOString(), cpu, pages: {} };
  for (const [name, p] of PAGES) {
    const rec = { path: p, js: [], changes: [], errors: [] };
    const { browser, context, page } = await openPreview({ path: '/robots.txt', viewport: { width: 1440, height: 900 } });
    try {
      await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      let phase = 'load'; const seen = [];
      page.on('response', (r) => { const u = new URL(r.url()); if (/\.js$/.test(u.pathname) && u.hostname === new URL(page.url() === 'about:blank' ? r.url() : page.url()).hostname) seen.push({ file: u.pathname.split('/').pop(), phase, status: r.status() }); });
      const sra = [];
      page.on('response', async (r) => { if (/section_id=|sections=/.test(r.url())) { try { const b = await r.body(); sra.push({ status: r.status(), raw: b.length, gzip: zlib.gzipSync(b, { level: 9 }).length, enc: r.headers()['content-encoding'] || null, url: r.url().replace(/^[^?]*/, '').slice(0, 80) }); } catch (e) { sra.push({ err: String(e).slice(0, 80) }); } } });
      await page.goto(new URL(p, page.url()).href, { waitUntil: 'load' });
      await sleep(2000);
      rec.hasOptionInput = await page.evaluate(() => !!document.querySelector('[data-option-input]'));
      rec.pickerPresent = await page.evaluate((s) => !!document.querySelector(s), PICKER);
      rec.loaderTag = await page.evaluate(() => !!document.querySelector('script[src*="main-product-loader"]'));
      // intent dau tien (chi khi co picker)
      if (rec.pickerPresent && rec.hasOptionInput) {
        await page.evaluate(() => { window.__lt = []; window.__ev = []; window.__t = 0;
          new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ start: e.startTime, dur: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true });
          new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ev.push({ name: e.name, start: e.startTime, dur: e.duration, proc: e.processingEnd - e.processingStart }); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
        const fieldset = page.locator(PICKER + ' fieldset').last();
        const radios = fieldset.locator('input[type=radio]:not([disabled])');
        const ids = await radios.evaluateAll((e) => e.map((x) => x.id));
        rec.radioCount = ids.length;
        for (let i = 0; i < 3; i++) {
          const cur = await fieldset.locator('input:checked').getAttribute('id');
          const target = ids.find((x) => x !== cur) || ids[0];
          if (i === 0) phase = 'intent';
          sra.length = 0;
          const before = await page.evaluate(() => ({ v: document.querySelector('[data-product-region="picker"]').dataset.variantId, lt: window.__lt.length, ev: window.__ev.length, now: performance.now() }));
          await page.evaluate(() => { window.__done = null; const p0 = document.querySelector('[data-product-region="picker"]'); window.__v0 = p0.dataset.variantId; window.__t0 = performance.now();
            const chk = () => { const p = document.querySelector('[data-product-region="picker"]'); if (p && p.dataset.variantId !== window.__v0 && !document.querySelector('[aria-busy="true"]')) { window.__done = performance.now(); return; } requestAnimationFrame(chk); }; requestAnimationFrame(chk); });
          await fieldset.locator('label[for="' + target + '"]').click();
          await page.waitForFunction(() => window.__done !== null, null, { timeout: 20000 }).catch(() => {});
          await settle(page, '.main-product'); await sleep(600);
          const after = await page.evaluate(() => ({ done: window.__done, t0: window.__t0, lt: window.__lt, ev: window.__ev, v: document.querySelector('[data-product-region="picker"]').dataset.variantId }));
          const lts = after.lt.slice(before.lt); const evs = after.ev.slice(before.ev);
          rec.changes.push({ n: i + 1, first: i === 0, clickToDomMs: after.done ? Math.round(after.done - after.t0) : null, variantChanged: after.v !== before.v,
            longTaskMaxMs: lts.reduce((a, e) => Math.max(a, e.dur), 0), longTasksOver50: lts.filter((e) => e.dur > 50).length,
            eventMaxMs: Math.round(evs.reduce((a, e) => Math.max(a, e.dur), 0)), eventProcMaxMs: Math.round(evs.reduce((a, e) => Math.max(a, e.proc), 0)),
            sra: sra.slice() });
        }
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      } else { rec.note = 'khong co picker nhieu bien the; khong thuc hien intent'; }
      const byFile = {};
      for (const s of seen) { if (!byFile[s.file]) byFile[s.file] = s; }
      rec.js = Object.values(byFile).map((s) => ({ ...s, ...(gzMin(s.file) || { note: 'khong co trong assets/ (ngoai theme?)' }) }));
      const lazyPhaseFiles = new Set(['main-product.js', 'product-form.js']);
      rec.loadGzipTotal = rec.js.filter((j) => j.phase === 'load' && j.gzip).reduce((a, j) => a + j.gzip, 0);
      rec.intentGzipTotal = rec.js.filter((j) => j.phase === 'intent' && j.gzip).reduce((a, j) => a + j.gzip, 0);
      rec.mainProductLoaded = rec.js.some((j) => j.file === 'main-product.js');
    } catch (e) { rec.errors.push(String(e).slice(0, 400)); }
    out.pages[name] = rec;
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e.message); process.exit(1); });
