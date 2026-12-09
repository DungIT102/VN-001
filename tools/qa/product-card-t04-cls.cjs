/**
 * product-card-t04-cls.cjs — PRD-08 AC-T04-P1: CLS theo pha + rect nut/the (delta = 0), chan font, 1440 va 375 (isMobile+hasTouch => hover:none).
 * Pha: load -> default -> adding (add.js tre 2s) -> error (422) -> retry thanh cong (200 that) -> drawer mo -> Esc dong (= "mac dinh cuoi").
 * Chay tu tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1; node qa/product-card-t04-cls.cjs <out.json>
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const outFile = process.argv[2] || 'product-card-t04-cls.json';
const VPS = [[1440, 900, false], [375, 812, true]];
(async () => {
  const result = {};
  for (const [w, h, mobile] of VPS) {
    const { browser, context, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: w, height: h }, contextOptions: mobile ? { hasTouch: true, isMobile: true } : {} });
    const R = { phases: {}, rects: {}, entries: [], errors: [] };
    try {
      const origin = new URL(page.url()).origin;
      page.on('pageerror', (e) => R.errors.push(String(e).slice(0, 200)));
      await context.route(/\.(woff2?|ttf)(\?|$)/, (r) => r.abort());
      await context.request.post(origin + '/cart/clear.js');
      await page.addInitScript(() => {
        window.__phase = 'load'; window.__ls = [];
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ phase: window.__phase, t: Math.round(e.startTime), value: e.value, hadRecentInput: e.hadRecentInput, sources: e.sources.map((s) => (s.node && (s.node.className || s.node.nodeName)) + '').map((x) => String(x).slice(0, 60)) }); }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.reload({ waitUntil: 'load' });
      await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
      await page.waitForTimeout(1500);
      const btn = page.locator('form[data-product-card-form] button[type=submit]').first();
      const card = page.locator('.product-card:has(form[data-product-card-form])').first();
      const phase = (n) => page.evaluate((n) => { window.__phase = n; }, n);
      const rect = () => page.evaluate(() => {
        const b = document.querySelector('form[data-product-card-form] button[type=submit]');
        const c = b.closest('.product-card'); const a = c.querySelector('.product-card__action');
        const f = (el) => { const r = el.getBoundingClientRect(); return { x: +(r.x + scrollX).toFixed(2), y: +(r.y + scrollY).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
        return { button: f(b), card: f(c), action: f(a), scrollY, status: a.querySelector('.product-card__status').textContent.trim(), err: a.hasAttribute('data-error'), loading: b.hasAttribute('data-loading') };
      });
      await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
      await phase('default'); R.rects.default = await rect();
      if (!mobile) await card.hover();
      await page.waitForTimeout(500);
      R.rects.hover = await rect();
      // pha adding -> error
      await page.route('**/cart/add.js', (r) => { setTimeout(() => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA sample: all items are in your cart.' }) }).catch(() => {}), 2000); });
      await phase('adding');
      if (mobile) await btn.tap(); else await btn.click();
      await page.waitForTimeout(600); R.rects.adding = await rect();
      await page.waitForFunction(() => document.querySelector('.product-card__action[data-error]'), null, { timeout: 6000 });
      await phase('error'); await page.waitForTimeout(800); R.rects.error = await rect();
      // retry thanh cong that
      await page.unroute('**/cart/add.js');
      await phase('retry-adding');
      if (mobile) await btn.tap(); else await btn.click();
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 8000 }).catch((e) => R.errors.push('drawer: ' + String(e).slice(0, 100)));
      await phase('drawer-open'); await page.waitForTimeout(800);
      await phase('closing'); await page.keyboard.press('Escape'); await page.waitForTimeout(1000);
      await phase('default-final');
      if (!mobile) { await page.mouse.move(5, 5); }
      await page.waitForTimeout(800); R.rects.defaultFinal = await rect();
      R.entries = await page.evaluate(() => window.__ls);
      for (const e of R.entries) { const p = (R.phases[e.phase] = R.phases[e.phase] || { cls: 0, clsIgnoredInput: 0, n: 0 }); p.n++; if (e.hadRecentInput) p.clsIgnoredInput += e.value; else p.cls += e.value; }
      R.totalCls = R.entries.filter((e) => !e.hadRecentInput).reduce((a, e) => a + e.value, 0);
      R.totalInputShift = R.entries.filter((e) => e.hadRecentInput).reduce((a, e) => a + e.value, 0);
      const keys = ['default', 'hover', 'adding', 'error', 'defaultFinal']; const d = {};
      for (const k of keys) if (R.rects[k]) for (const el of ['button', 'card']) d[k + '.' + el] = ['x', 'y', 'w', 'h'].map((q) => +(R.rects[k][el][q] - R.rects.default[el][q]).toFixed(2));
      R.deltaVsDefault = d;
    } catch (e) { R.fatal = String(e).slice(0, 400); }
    result[w] = R;
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { totalCls: v.totalCls, totalInputShift: v.totalInputShift, phases: v.phases, deltaVsDefault: v.deltaVsDefault, errors: v.errors, fatal: v.fatal }])), null, 1));
})();
