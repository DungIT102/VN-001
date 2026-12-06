// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=... MSYS_NO_PATHCONV=1 node <this> <out.json> [runs=5] [cpu=4]
const fs = require('fs');
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const { seedCart } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, runsArg = '5', cpu = '4', vpW = '1440', vpH = '900'] = process.argv;
(async () => {
  const { browser, context, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: +vpW, height: +vpH } });
  const out = { cpu: +cpu, runs: [] };
  try {
    await seedCart(page, { lines: 20, variantIds: process.env.CART_VARIANT_IDS.split(',') });
    await page.reload({ waitUntil: 'load' }); await sleep(1500);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
    const trace = async (fn) => {
      const ev = []; const h = (d) => ev.push(...d.value);
      cdp.on('Tracing.dataCollected', h);
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
      await fn();
      const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
      await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', h); return ev;
    };
    const variants = {
      A: '',
      B1: '.overlay-dialog__body{contain:content}',
      B2: '.cart-line-item{content-visibility:auto;contain-intrinsic-size:auto __H__px}',
      B3: '.overlay-dialog__body{contain:content}.cart-line-item{content-visibility:auto;contain-intrinsic-size:auto __H__px}',
    };
    const sum = (ev, names) => +(ev.filter((e) => names.includes(e.name) && e.dur).reduce((a, e) => a + e.dur, 0) / 1000).toFixed(1);
    for (let r = 0; r < +runsArg; r++) {
      for (const [k, css] of Object.entries(variants)) {
        await page.reload({ waitUntil: 'load' }); await sleep(1200);
        await page.evaluate(() => { document.querySelector('cart-drawer')?.querySelector('dialog'); });
        // chieu cao dong: do khi mo lan dau (cache vao out)
        if (!out.lineH) {
          await page.click('[data-cart-drawer-trigger]'); await sleep(600);
          out.lineH = await page.evaluate(() => { const li = document.querySelector('.cart-line-item'); const b = li.getBoundingClientRect(); return { h: b.height, n: document.querySelectorAll('.cart-line-item').length, body: !!document.querySelector('.overlay-dialog__body') }; });
          await page.keyboard.press('Escape'); await sleep(500);
          await page.reload({ waitUntil: 'load' }); await sleep(1200);
        }
        if (css) await page.addStyleTag({ content: css.replace(/__H__/g, Math.round(out.lineH.h)) });
        await sleep(300);
        const ev = await trace(async () => { await page.click('[data-cart-drawer-trigger]'); await sleep(900); });
        const tasks = ev.filter((e) => e.name === 'RunTask' && e.dur).map((e) => e.dur / 1000);
        out.runs.push({ run: r + 1, v: k, maxTaskMs: +Math.max(...tasks).toFixed(1), over50: tasks.filter((t) => t > 50).length,
          styleMs: sum(ev, ['UpdateLayoutTree', 'RecalculateStyles']), layoutMs: sum(ev, ['Layout']), paintMs: sum(ev, ['Paint', 'PrePaint', 'Layerize', 'Commit']), rasterMs: sum(ev, ['RasterTask']) });
        await page.keyboard.press('Escape'); await sleep(500);
      }
    }
    // Phu: CLS khi cuon + focus + chieu cao scroll, cho A va B3 (CPU 1)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    out.side = {};
    for (const k of ['A', 'B1', 'B2', 'B3']) {
      await page.reload({ waitUntil: 'load' }); await sleep(1200);
      if (variants[k]) await page.addStyleTag({ content: variants[k].replace(/__H__/g, Math.round(out.lineH.h)) });
      await page.evaluate(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: false }); });
      await page.click('[data-cart-drawer-trigger]'); await sleep(700);
      const info = await page.evaluate(async () => {
        const sc = (() => { let el = document.querySelector('.cart-line-item'); while (el && el.scrollHeight <= el.clientHeight + 1) el = el.parentElement; return el; })();
        const res = { scroller: sc && (sc.className || sc.tagName), scrollH0: sc && sc.scrollHeight };
        if (sc) { for (let y = 0; y <= sc.scrollHeight; y += 150) { sc.scrollTop = y; await new Promise((r) => setTimeout(r, 40)); } res.scrollH1 = sc.scrollHeight; sc.scrollTop = 0; }
        return res;
      });
      // focus: ban phim toi nut xoa dong cuoi
      await page.focus('.cart-line-item:last-child .cart-line-item__remove');
      const focusInfo = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { cls: a.className, inView: r.top >= 0 && r.bottom <= innerHeight, top: Math.round(r.top) }; });
      // find-in-page gan dung: window.find ten dong cuoi
      const lastName = await page.evaluate(() => document.querySelector('.cart-line-item:last-child .cart-line-item__name').textContent.trim());
      const found = await page.evaluate((t) => { window.getSelection().removeAllRanges(); return window.find(t, false, false, false, false, true); }, lastName);
      const cls = await page.evaluate(() => window.__cls);
      out.side[k] = { ...info, cls, focusInfo, windowFindLast: found };
      await page.keyboard.press('Escape'); await sleep(400);
    }
  } finally { const s = JSON.stringify(out, null, 1); if (outFile) fs.writeFileSync(outFile, s); console.log(s); await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
