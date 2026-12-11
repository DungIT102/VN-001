/**
 * pch-t04-cls.cjs — PRD-08c T04 AC-T04-P1: CLS theo pha + rect thẻ 17 (delta = 0), chặn font; AC-T04-P2-obs: long task pha thêm giỏ.
 * Pha: load -> hover6 (thẻ 0,3,8,12,17,20) -> add1..3 (ô size thẻ 17, add.js trễ 2 s, Esc đóng drawer) -> error (422 giả).
 * Cấu hình: 1440 chuột; 375 chuột (có hover); 375 isMobile+hasTouch (hover:none, cột luôn hiện).
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t04-cls.cjs <out.json>
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const outFile = process.argv[2] || 'pch-t04-cls.json';
const CONFIGS = [
  { name: '1440-mouse', w: 1440, h: 900, touch: false },
  { name: '375-mouse', w: 375, h: 812, touch: false },
  { name: '375-touch', w: 375, h: 812, touch: true },
];
const HOVER_IDX = [0, 3, 8, 12, 17, 20];
const SEL = { media: '.product-card__media', info: '.product-card__info', icons: '.product-card__icons', action: '.product-card__action', quick: 'a[data-quick-view]' };

(async () => {
  const result = {};
  for (const cfg of CONFIGS) {
    const { browser, context, page } = await openPreview({ path: '/collections/all', viewport: { width: cfg.w, height: cfg.h }, contextOptions: cfg.touch ? { hasTouch: true, isMobile: true } : {} });
    const R = { phases: {}, rects: {}, entries: [], longTasks: [], errors: [] };
    try {
      await context.route(/\.(woff2?|ttf)(\?|$)/, (r) => r.abort());
      await page.addInitScript(() => {
        window.__phase = 'load'; window.__ls = []; window.__lt = [];
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ phase: window.__phase, t: Math.round(e.startTime), value: e.value, hadRecentInput: e.hadRecentInput, sources: e.sources.map((s) => String((s.node && (s.node.className || s.node.nodeName)) || '').slice(0, 70)) }); }).observe({ type: 'layout-shift', buffered: true });
        try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ phase: window.__phase, dur: Math.round(e.duration) }); }).observe({ type: 'longtask' }); } catch (_) {}
      });
      page.on('pageerror', (e) => R.errors.push(String(e).slice(0, 200)));
      await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
      await page.reload({ waitUntil: 'load' });
      await page.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {});
      await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
      await page.waitForTimeout(1500);
      const phase = (n) => page.evaluate((n) => { window.__phase = n; }, n);
      const rect = (idx) => page.evaluate(([idx, SEL]) => {
        const c = document.querySelectorAll('[data-product-card]')[idx];
        const out = { scrollY };
        for (const [k, s] of Object.entries(SEL)) { const el = c.querySelector(s); if (!el) { out[k] = null; continue; } const r = el.getBoundingClientRect(); out[k] = { x: +(r.x + scrollX).toFixed(2), y: +(r.y + scrollY).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; }
        const r = c.getBoundingClientRect(); out.card = { x: +(r.x + scrollX).toFixed(2), y: +(r.y + scrollY).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) };
        return out;
      }, [idx, SEL]);
      const hoverCard = async (i) => {
        await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), i);
        await settle(page);
        if (cfg.touch) return;
        const m = await page.locator('[data-product-card]').nth(i).locator('.product-card__media').first().boundingBox();
        await page.mouse.move(m.x + m.width / 2, m.y + m.height / 2);
        await page.waitForTimeout(500); await settle(page, '[data-product-card]');
      };
      const IDX = 17; let idx = IDX;
      await phase('default');
      await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), IDX);
      await settle(page);
      R.rects.default = await rect(IDX);
      await phase('hover6');
      for (const i of HOVER_IDX) { await hoverCard(i); R['hover_' + i] = await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].querySelectorAll('.product-card__zone-image').length, i); }
      await hoverCard(IDX); R.rects.hovered = await rect(IDX);
      // thêm ×3 (add.js thật, trễ 2 s)
      let hits = 0;
      await page.route('**/cart/add.js', async (route) => { hits++; await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
      const cellBox = async () => { const c = page.locator('[data-product-card]').nth(IDX).locator('.product-card__size:not(:disabled)').first(); return { c, b: await c.boundingBox() }; };
      const clickCell = async () => { const { c, b } = await cellBox(); if (cfg.touch) await c.tap(); else { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); } };
      for (let n = 1; n <= 3; n++) {
        await hoverCard(IDX);
        await phase('add' + n);
        await clickCell();
        await page.waitForTimeout(700); R.rects['adding' + n] = await rect(IDX);
        await page.locator('dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => R.errors.push('add' + n + ': drawer không mở'));
        await page.waitForTimeout(600);
        await page.keyboard.press('Escape'); await settle(page); await page.waitForTimeout(500);
        await phase('add' + n + '-after'); R.rects['afterAdd' + n] = await rect(IDX);
      }
      R.addHits = hits;
      await page.unroute('**/cart/add.js');
      // lỗi 422
      await page.route('**/cart/add.js', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA: khong du ton kho' }) }));
      await hoverCard(IDX);
      await phase('error');
      await clickCell();
      await page.locator('.product-card__action[data-error]').first().waitFor({ timeout: 5000 }).catch(() => R.errors.push('không thấy data-error'));
      await settle(page, '[data-product-card]'); await page.waitForTimeout(500);
      R.rects.error = await rect(IDX);
      await phase('final'); await page.waitForTimeout(800);
      R.rects.final = await rect(IDX);
      R.entries = await page.evaluate(() => window.__ls);
      R.longTasks = await page.evaluate(() => window.__lt);
      for (const e of R.entries) { const p = (R.phases[e.phase] = R.phases[e.phase] || { clsAll: 0, clsNoRecentInput: 0, n: 0 }); p.n++; p.clsAll += e.value; if (!e.hadRecentInput) p.clsNoRecentInput += e.value; }
      R.totalClsAll = R.entries.reduce((a, e) => a + e.value, 0);
      R.totalClsNoRecentInput = R.entries.filter((e) => !e.hadRecentInput).reduce((a, e) => a + e.value, 0);
      const d = {};
      for (const base of ['default', 'hovered']) for (const k of Object.keys(R.rects)) { if (k === base) continue; d[k + ' vs ' + base] = {}; for (const el of Object.keys(SEL).concat('card')) { const a = R.rects[base][el], b = R.rects[k][el]; if (a && b && a.w + a.h > 0 && b.w + b.h > 0) { const dd = ['x', 'y', 'w', 'h'].map((q) => +(b[q] - a[q]).toFixed(2)); if (dd.some((v) => v !== 0)) d[k + ' vs ' + base][el] = dd; } } }
      R.deltas = d; // chỉ liệt kê phần tử có delta != 0
      R.longTasksAdd = R.longTasks.filter((t) => /^add/.test(t.phase));
    } catch (e) { R.fatal = String(e).slice(0, 400); }
    result[cfg.name] = R;
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { totalClsAll: v.totalClsAll, totalClsNoRecentInput: v.totalClsNoRecentInput, phases: v.phases, addHits: v.addHits, longTasksAdd: v.longTasksAdd, longTasksAll: v.longTasks && v.longTasks.length, errors: v.errors, fatal: v.fatal, deltas: v.deltas }])), null, 1));
})();
