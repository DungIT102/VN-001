// PRD-08b T04 AC-N1: trang thai da chon (S4 carousel an, anh mau 1/2 opacity theo hover/focus-within; 375 hover:none anh 1) + phu: cao the, S3, 8 o 375.
// Chay (tu tools/): export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 && node qa/product-card-swatch-t04-fid.cjs <outDir>
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
const CS = '[data-qa-swatch-cases] [data-qa-case="';
const read = (page, id) => page.evaluate((id) => {
  const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="' + id + '"]');
  const g = (e, p) => (e ? getComputedStyle(e)[p] : null);
  const card = li.querySelector('[data-product-card]');
  const car = li.querySelector('.product-card__carousel');
  const sw = [...li.querySelectorAll('img.product-card__image--swatch')];
  const prim = li.querySelector('.product-card__image--swatch.product-card__image--primary');
  const sec = li.querySelector('.product-card__image--swatch.product-card__image--secondary');
  const orig = [...li.querySelectorAll('.product-card__media img:not(.product-card__image--swatch)')];
  return {
    selected: card.hasAttribute('data-swatch-selected'),
    carouselDisplay: g(car, 'display'), nSwatchImg: sw.length,
    primOpacity: g(prim, 'opacity'), secOpacity: g(sec, 'display') === 'none' ? '0' : g(sec, 'opacity'), // PRD-19d T06a: touch hides image 2 with display none
    origDisplays: orig.map(e => g(e, 'display') + '/' + g(e, 'opacity')),
    cardH: card.getBoundingClientRect().height, mediaH: li.querySelector('.product-card__media').getBoundingClientRect().height,
    hoverNone: matchMedia('(hover: none)').matches,
  };
}, id);
async function run(out, vw, touch) {
  const res = { vw, touch };
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: vw, height: touch ? 800 : 900 }, contextOptions: touch ? { hasTouch: true, isMobile: true } : {} });
  await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner,[id*=newsletter],[class*=newsletter]').forEach(e => e.remove())).catch(() => {});
  const li = page.locator(CS + 's4"]').first();
  await li.scrollIntoViewIfNeeded();
  res.s4Before = await read(page, 's4');
  await li.screenshot({ path: path.join(out, vw + '-s4-before.png') });
  const radios = li.locator('input[data-swatch-url]');
  let pick = 0; const n = await radios.count(); res.radios = n;
  pick = n - 1;
  const id = await radios.nth(pick).getAttribute('id');
  const lab = li.locator('label[for="' + id + '"]').first();
  if (touch) await lab.tap(); else await lab.click();
  await page.waitForFunction(i => document.getElementById(i).checked, id);
  // dua chuot ra khoi the de do trang thai nghi
  await page.mouse.move(2, 2);
  if (!touch) await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await settle(page, CS + 's4"]');
  res.s4AfterRest = await read(page, 's4');
  await li.screenshot({ path: path.join(out, vw + '-s4-after.png') });
  if (!touch) {
    const b = await li.locator('.product-card__media').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await settle(page, CS + 's4"]');
    res.s4Hover = await read(page, 's4');
    await li.screenshot({ path: path.join(out, vw + '-s4-hover.png') });
    await page.mouse.move(2, 2); await settle(page, CS + 's4"]');
    // Tab vao the: focus-within
    await page.evaluate((sel) => { const c = document.querySelector(sel); const prev = c.previousElementSibling; }, CS + 's4"]');
    await radios.nth(pick).focus();
    await page.keyboard.press('Tab'); // sang phan tu ke tiep trong the (focus-within van dung)
    await settle(page, CS + 's4"]');
    res.s4Focus = await read(page, 's4');
    res.s4FocusActive = await page.evaluate(() => { const a = document.activeElement; return a && (a.className || a.tagName); });
    res.s4FocusWithin = await li.evaluate(e => e.matches(':focus-within'));
    await li.screenshot({ path: path.join(out, vw + '-s4-focus.png') });
    await page.keyboard.press('Shift+Tab'); await settle(page, CS + 's4"]');
    res.s4FocusRadio = await read(page, 's4');
  }
  // phu: S3 sau chon mau
  const l3 = page.locator(CS + 's3"]').first();
  if (await l3.count()) {
    await l3.scrollIntoViewIfNeeded();
    res.s3Before = await read(page, 's3');
    const r3 = l3.locator('input[data-swatch-url]'); const n3 = await r3.count(); let p3 = 0;
    p3 = n3 - 1;
    if (n3) {
      const id3 = await r3.nth(p3).getAttribute('id'); const lb = l3.locator('label[for="' + id3 + '"]').first();
      if (touch) await lb.tap(); else await lb.click();
      await page.mouse.move(2, 2); await settle(page, CS + 's3"]');
      res.s3After = await read(page, 's3');
      await l3.screenshot({ path: path.join(out, vw + '-s3-after.png') });
    }
  }
  if (touch) {
    // mo phong 8 o (LUU Y 5)
    res.sim8 = await page.evaluate(() => {
      const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="s1"]');
      const f = li.querySelector('.product-card__swatches'); if (!f) return null;
      const lbls = [...f.querySelectorAll('.product-card__swatch')];
      while (f.querySelectorAll('.product-card__swatch').length < 8) f.appendChild(lbls[0].cloneNode(true));
      const cs = getComputedStyle(f);
      const rs = [...f.querySelectorAll('.product-card__swatch')].map(e => e.getBoundingClientRect());
      const fr = f.getBoundingClientRect();
      const rows = {}; rs.forEach(r => { (rows[Math.round(r.y)] = rows[Math.round(r.y)] || []).push(r); });
      return { cls: f.className, justify: cs.justifyContent, flexWrap: cs.flexWrap, fieldsetRight: fr.right, rows: Object.values(rows).map(a => ({ n: a.length, left: Math.min(...a.map(r => r.x)), right: Math.max(...a.map(r => r.right)) })) };
    });
  }
  await browser.close();
  return res;
}
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const all = [];
  all.push(await run(out, 1440, false));
  all.push(await run(out, 375, true));
  fs.writeFileSync(path.join(out, 't04-fid.json'), JSON.stringify(all, null, 1));
  console.log(JSON.stringify(all, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
