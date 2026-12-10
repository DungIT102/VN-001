// PRD-08b T03 AC-N3: S3 chon mau -> media giu nguyen (so cung trang thai hover/focus), link doi; console 0 loi moi the; ca hon hop.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-swatch-t03-n3.cjs <outDir> [width=1440]
const { openPreview } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2]; const w = +(process.argv[3] || 1440);
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: w, height: 900 } });
  const con = [], perr = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) con.push({ type: m.type(), text: m.text(), url: m.location().url }); });
  page.on('pageerror', e => perr.push(String(e)));
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner,[id*=newsletter],[class*=newsletter]').forEach(e => e.remove())).catch(() => {});
  const R = { w, cases: {} };
  const state = (card) => card.evaluate(e => {
    const m = e.querySelector('.product-card__media');
    return { html: m ? m.outerHTML : null, imgs: m ? [...m.querySelectorAll('img')].map(i => (i.getAttribute('src') || '') + '|' + (i.getAttribute('srcset') || '')) : [], slides: e.querySelectorAll('.carousel__slide').length, sw: e.querySelectorAll('.product-card__image--swatch').length, flag: e.hasAttribute('data-swatch-selected'), t: e.querySelector('.product-card__title')?.getAttribute('href'), o: e.querySelector('.product-card__button--options')?.getAttribute('href') };
  });
  for (const cs of ['s1', 's2', 's3', 's4', 's6']) {
    const li = page.locator('[data-qa-swatch-cases] [data-qa-case="' + cs + '"]').first();
    if (!(await li.count())) { R.cases[cs] = { missing: true }; continue; }
    const card = li.locator('[data-product-card]').first();
    const radios = card.locator('input[data-swatch-url]');
    const n = await radios.count();
    const c = (R.cases[cs] = { radios: n, steps: [] });
    await card.scrollIntoViewIfNeeded();
    for (const mode of ['mouse', 'arrow']) {
      for (let ri = 0; ri < n; ri++) {
        const radio = radios.nth(ri); const id = await radio.getAttribute('id'); const url = await radio.getAttribute('data-swatch-url');
        const hasTpl = (await card.locator('template[data-swatch-images="' + id + '"]').count()) > 0;
        if (mode === 'mouse') { await card.hover(); await card.locator('label[for="' + id + '"]').first().hover(); }
        else { const cur = await card.locator('input[data-swatch-url]:checked').count() ? card.locator('input[data-swatch-url]:checked').first() : radios.first(); await cur.focus(); }
        const before = await state(card);
        if (mode === 'mouse') { if (await radio.isChecked()) { c.steps.push({ mode, id, skipped: 'checked' }); continue; } await card.locator('label[for="' + id + '"]').first().click(); }
        else {
          const cur = await card.evaluate(e => [...e.querySelectorAll('input[data-swatch-url]')].findIndex(x => x === document.activeElement));
          if (cur === ri) { c.steps.push({ mode, id, skipped: 'focused=target' }); continue; }
          let steps = (ri - cur + n) % n, key = 'ArrowRight'; if (steps > n / 2) { steps = n - steps; key = 'ArrowLeft'; }
          for (let s = 0; s < steps; s++) await page.keyboard.press(key);
        }
        await page.waitForFunction(i => document.getElementById(i)?.checked, id, { timeout: 4000 });
        const after = await state(card);
        c.steps.push({ mode, id, hasTpl, mediaEqual: before.html === after.html, imgsEqual: JSON.stringify(before.imgs) === JSON.stringify(after.imgs), slides: [before.slides, after.slides], sw: [before.sw, after.sw], flag: [before.flag, after.flag], hrefOk: after.t === url && (after.o === null || after.o === undefined || after.o === url), hasOpt: after.o != null });
      }
    }
  }
  // mixed: chon mau co template roi mau khong template (s1, s4)
  R.mixed = {};
  for (const cs of ['s1', 's4']) {
    const card = page.locator('[data-qa-swatch-cases] [data-qa-case="' + cs + '"] [data-product-card]').first();
    if (!(await card.count())) continue;
    const info = await card.locator('input[data-swatch-url]').evaluateAll((a, ) => a.map(x => ({ id: x.id, url: x.dataset.swatchUrl, tpl: !!x.closest('[data-product-card]').querySelector('template[data-swatch-images="' + x.id + '"]') })));
    const withT = info.find(x => x.tpl), without = info.find(x => !x.tpl);
    if (!withT || !without) { R.mixed[cs] = { note: 'no mix', info }; continue; }
    await card.scrollIntoViewIfNeeded();
    const pick = async (x) => { if (!(await page.locator('#' + x.id).isChecked())) await card.locator('label[for="' + x.id + '"]').first().click(); await page.waitForFunction(i => document.getElementById(i).checked, x.id); return state(card); };
    await pick(without); const a = await pick(withT); const b = await pick(without);
    R.mixed[cs] = { withTpl: withT.id, without: without.id, afterTpl: { sw: a.sw, flag: a.flag, t: a.t }, afterNoTpl: { sw: b.sw, flag: b.flag, hrefOk: b.t === without.url && b.o === without.url } };
  }
  R.console = { count: con.length, byType: con.reduce((m, x) => (m[x.type] = (m[x.type] || 0) + 1, m), {}), items: con, pageerrors: perr };
  fs.writeFileSync(path.join(out, 'n3-' + w + '.json'), JSON.stringify(R, null, 2));
  console.log(JSON.stringify({ console: R.console.byType, pageerrors: perr.length, mixed: R.mixed }, null, 1));
  for (const [k, c] of Object.entries(R.cases)) console.log(k, c.missing ? 'MISSING' : 'radios ' + c.radios, (c.steps || []).map(s => s.skipped ? 'skip' : s.mode[0] + s.id.slice(-6) + ':' + (s.hasTpl ? 'T' : 'n') + (s.mediaEqual ? '=' : '!') + (s.hrefOk ? '' : 'HREFBAD') + 'sw' + s.sw.join('>') + 'f' + (+s.flag[0]) + (+s.flag[1])).join(' '));
  await browser.close();
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
