/**
 * product-card-swatch-t04-cls.cjs — PRD-08b AC-T04-P1: CLS the = 0 khi chon/doi mau (chon cuoi -> dau -> cuoi) va hover, chan font,
 * 1440 (chuot) va 375 (isMobile+hasTouch, tap); transition chi opacity/transform; settle() sau moi thao tac.
 * Chay tu tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1; node qa/product-card-swatch-t04-cls.cjs <out.json> [case=s4]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const outFile = process.argv[2] || 'product-card-swatch-t04-cls.json';
const CASE = process.argv[3] || 's4';
const VPS = [[1440, 900, false], [375, 812, true]];
(async () => {
  const result = {};
  for (const [w, h, mobile] of VPS) {
    const { browser, context, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: w, height: h }, contextOptions: mobile ? { hasTouch: true, isMobile: true } : {} });
    const R = { steps: [], trans: {}, errors: [] };
    try {
      page.on('pageerror', (e) => R.errors.push(String(e).slice(0, 200)));
      await context.route(/\.(woff2?|ttf)(\?|$)/, (r) => r.abort());
      await page.addInitScript(() => {
        window.__phase = 'load'; window.__ls = [];
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ phase: window.__phase, t: Math.round(e.startTime), value: e.value, hadRecentInput: e.hadRecentInput, sources: e.sources.map((s) => { const n = s.node; const c = n && n.closest ? n.closest('[data-product-card]') : null; return { node: ((n && (n.className || n.nodeName)) + '').slice(0, 60), inCard: !!c, cardCase: c && c.closest('[data-qa-case]') ? c.closest('[data-qa-case]').getAttribute('data-qa-case') : null }; }) }); }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.reload({ waitUntil: 'load' });
      await page.evaluate(() => document.querySelectorAll('#NewsletterPopup, newsletter-popup, #shopify-pc__banner').forEach((n) => n.remove()));
      await page.waitForTimeout(1500);
      const phase = (n) => page.evaluate((n) => { window.__phase = n; }, n);
      const li = page.locator('[data-qa-swatch-cases] [data-qa-case="' + CASE + '"]').first();
      const card = li.locator('[data-product-card]').first();
      const radios = card.locator('input[data-swatch-url]');
      const n = await radios.count(); R.radios = n;
      await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      const scope = '[data-qa-case="' + CASE + '"]';
      const order = n >= 3 ? [n - 1, 0, n - 1] : [n - 1, 0, n - 1];
      let i = 0;
      for (const ri of order) {
        const id = await radios.nth(ri).getAttribute('id');
        await phase('select' + (++i));
        const lab = card.locator('label[for="' + id + '"]').first();
        if (mobile) await lab.tap(); else await lab.click();
        await page.waitForFunction((x) => document.getElementById(x).checked, id, { timeout: 4000 });
        await settle(page, scope); await page.waitForTimeout(400);
        R.steps.push({ id, sel: await card.evaluate((e) => e.hasAttribute('data-swatch-selected')), imgs: await card.locator('img.product-card__image--swatch').count() });
        // transition scan khi o trang thai nay
        const tr = await card.evaluate((e) => { const o = {}; for (const el of [e, ...e.querySelectorAll('*')]) { const cs = getComputedStyle(el); const d = cs.transitionDuration.split(',').map((x) => parseFloat(x)); if (d.some((x) => x > 0)) { const k = (el.className && el.className.baseVal === undefined ? el.className : el.nodeName).toString().slice(0, 60); o[k] = { prop: cs.transitionProperty, dur: cs.transitionDuration }; } } return o; });
        Object.assign(R.trans, tr);
      }
      await phase('hover');
      if (mobile) { await card.locator('.product-card__media').first().tap().catch(() => {}); }
      else { const b = await card.locator('.product-card__media').first().boundingBox(); R.hoverBox = b; await page.mouse.move(b.x + b.width / 2, b.y + b.height / 3, { steps: 5 }); R.hoverSecondaryOpacity = await card.locator('.product-card__image--secondary').first().evaluate((e) => getComputedStyle(e).opacity).catch(() => null); }
      await settle(page, scope); await page.waitForTimeout(500);
      Object.assign(R.trans, await card.evaluate((e) => { const o = {}; for (const el of [e, ...e.querySelectorAll('*')]) { const cs = getComputedStyle(el); const d = cs.transitionDuration.split(',').map((x) => parseFloat(x)); if (d.some((x) => x > 0)) o[(el.className || el.nodeName).toString().slice(0, 60)] = { prop: cs.transitionProperty, dur: cs.transitionDuration }; } return o; }));
      await phase('leave');
      if (!mobile) await page.mouse.move(5, 5);
      await settle(page, scope); await page.waitForTimeout(500);
      R.entries = await page.evaluate(() => window.__ls);
      const inCard = (e) => e.sources.some((s) => s.inCard && (s.cardCase === CASE || s.cardCase === null));
      const anyCard = (e) => e.sources.some((s) => s.inCard);
      const sum = (a) => +a.reduce((x, e) => x + e.value, 0).toFixed(6);
      R.cardCls = sum(R.entries.filter((e) => anyCard(e) && !e.hadRecentInput));
      R.cardClsHadInput = sum(R.entries.filter((e) => anyCard(e) && e.hadRecentInput));
      R.pageCls = sum(R.entries.filter((e) => !e.hadRecentInput));
      R.pageClsHadInput = sum(R.entries.filter((e) => e.hadRecentInput));
      R.byPhase = {}; for (const e of R.entries) { const p = (R.byPhase[e.phase] = R.byPhase[e.phase] || { card: 0, cardInput: 0, page: 0, n: 0 }); p.n++; if (e.hadRecentInput) { if (anyCard(e)) p.cardInput += e.value; } else { p.page += e.value; if (anyCard(e)) p.card += e.value; } }
      R.nonCardShifts = R.entries.filter((e) => !anyCard(e));
    } catch (e) { R.fatal = String(e).slice(0, 400); }
    result[w] = R;
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { radios: v.radios, steps: v.steps, cardCls: v.cardCls, cardClsHadInput: v.cardClsHadInput, pageCls: v.pageCls, pageClsHadInput: v.pageClsHadInput, byPhase: v.byPhase, trans: v.trans, errors: v.errors, fatal: v.fatal }])), null, 1));
})();
