/**
 * main-cart-cls-empty-all.cjs — PRD-18 C1: moi layout-shift TOAN TRANG cua ca "xoa het gio" (F1 2 dong, xoa dong 2 roi dong 1 bang page.mouse.click theo toa do).
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/main-cart-cls-empty-all.cjs [runs=2] [out.json] [widths=1440,375]
 * Chan font, noPopup. Moi shift: value, hri, sinceInput (ms ke tu input cuoi), sinceChange (ms ke tu change.js tra ve gan nhat truoc shift; null neu chua co), sources (node + prev/cur rect).
 * CLS tinh duoc = cua so phien (gap < 1 s, <= 5 s) lon nhat tren shift hri=false. Tham khao: tong hri=false o > 500 ms sau input.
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
  const desc = (n) => { if (!n) return null; const el = n.nodeType === 1 ? n : n.parentElement; if (!el) return '?'; const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '') + (el.closest && el.closest('.main-cart') ? ' [in .main-cart]' : ''); };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__c.push({ t: e.startTime, v: e.value, hri: e.hadRecentInput, src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) }); }).observe({ type: 'layout-shift', buffered: true });
};
const r5 = (n) => +n.toFixed(5);
const sum = (a) => a.reduce((x, e) => x + e.v, 0);
const maxSession = (a) => { let best = 0, cur = 0, start = 0, last = -1e9; for (const e of a) { if (e.t - last >= 1000 || e.t - start > 5000) { cur = 0; start = e.t; } cur += e.v; last = e.t; best = Math.max(best, cur); } return best; };

(async () => {
  const [, , runsArg = '2', outArg = '', widthsArg = '1440,375'] = process.argv;
  const outFile = outArg || path.join(__dirname, '.state', 'main-cart-c1-empty-all.json');
  const runs = +runsArg;
  const out = { note: 'C1 empty-all; fonts blocked; Chromium; page.mouse.click', rows: [] };
  for (const w of widthsArg.split(',').map(Number)) {
    const viewport = w === 1440 ? { width: 1440, height: 900 } : { width: 375, height: 812 };
    const { browser, context, page } = await openPreview({ path: '/', viewport, contextOptions: w < 500 ? { isMobile: true } : {}, noPopup: true });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await page.addInitScript(INIT);
    const origin = new URL(page.url()).origin;
    const line = (i) => page.locator('.main-cart [data-key]').nth(i);
    for (let run = 1; run <= runs; run++) {
      const row = { vw: w, run };
      try {
        await page.goto(origin + '/', { waitUntil: 'load' });
        await seedCart(page, { lines: 2, qty: 1 });
        await page.goto(origin + '/cart?pb=0', { waitUntil: 'load' });
        await line(0).waitFor();
        await sleep(1500); await settle(page, 'body');
        const t0 = await page.evaluate(() => performance.now());
        for (let i = 0; i < 2; i++) {
          const btn = line(1 - i === 1 ? 1 : 0).locator('.cart-line-item__remove');
          // xoa dong 2 truoc (i=0), roi dong 1 (con lai 1 dong, index 0)
          const target = i === 0 ? line(1).locator('.cart-line-item__remove') : line(0).locator('.cart-line-item__remove');
          void btn;
          await target.scrollIntoViewIfNeeded();
          const b = await target.boundingBox();
          await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
          await page.waitForFunction((c) => document.querySelectorAll('.main-cart [data-key]').length === c, 1 - i, { timeout: 8000 }).catch(() => {});
          await sleep(500);
        }
        await page.locator('.main-cart__empty-message').waitFor({ timeout: 8000 }).catch(() => {});
        await sleep(1500); await settle(page, 'body');
        row.emptied = await page.locator('.main-cart__empty-message').isVisible();
        const { c, ins, chg } = await page.evaluate(() => ({ c: window.__c, ins: window.__in,
          chg: performance.getEntriesByType('resource').filter((r) => /\/cart\/change/.test(r.name)).map((r) => r.responseEnd) }));
        const all = c.filter((e) => e.t >= t0);
        const shifts = all.map((e) => {
          const si = ins.filter((t) => t <= e.t).map((t) => e.t - t);
          const sc = chg.filter((t) => t <= e.t).map((t) => e.t - t);
          return { t: Math.round(e.t - t0), v: r5(e.v), hri: e.hri, sinceInput: si.length ? Math.round(Math.min(...si)) : null, sinceChange: sc.length ? Math.round(Math.min(...sc)) : null, src: e.src };
        });
        const counted = all.filter((e) => !e.hri);
        const late = counted.filter((e) => { const si = ins.filter((t) => t <= e.t).map((t) => e.t - t); return !si.length || Math.min(...si) > 500; });
        Object.assign(row, { pageRaw: r5(sum(all)), clsSession: r5(maxSession(counted)), sumNoHri: r5(sum(counted)), sumNoHriAfter500: r5(sum(late)), nChange: chg.length, shifts });
      } catch (e) { row.error = String(e).slice(0, 200); }
      out.rows.push(row);
      console.log([w, run, row.error ? 'ERR ' + row.error : `raw ${row.pageRaw} session ${row.clsSession} >500ms ${row.sumNoHriAfter500} shifts ${row.shifts.length}`].join(' '));
    }
    await browser.close();
  }
  const ok = out.rows.filter((r) => !r.error);
  out.maxSession = Math.max(...ok.map((r) => r.clsSession)); out.errors = out.rows.length - ok.length;
  out.notEmptied = ok.filter((r) => !r.emptied || r.nChange !== 2).length; // kich ban khong xay ra thi khong duoc tinh la dat
  out.pass = out.errors === 0 && out.notEmptied === 0 && out.maxSession <= 0.1;
  process.exitCode = out.pass ? 0 : 1;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log('maxSession', out.maxSession, 'errors', out.errors, 'notEmptied', out.notEmptied, 'pass', out.pass);
})().catch((e) => { console.error(e.message); process.exit(1); });
