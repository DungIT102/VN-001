// PRD-08b T01 AC-N3: JS tat, 1440. Chay tu tools/: STORE_PASSWORD=.. QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t01-func.cjs <outDir>
const { openPreview } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: 1440, height: 900 }, contextOptions: { javaScriptEnabled: false } });
  const res = { errors: [], pageerrors: [] };
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) res.errors.push(m.text()); });
  page.on('pageerror', e => res.pageerrors.push(String(e)));
  res.url0 = page.url();
  res.cards = await page.$$eval('li[data-qa-case]', els => els.map(e => ({ c: e.dataset.qaCase, fs: !!e.querySelector('fieldset[data-product-card-swatches]'), href: e.querySelector('.product-card__title') ? e.querySelector('.product-card__title').getAttribute('href') : null })));
  for (const c of ['S1', 'S4']) {
    const li = page.locator('li[data-qa-case="' + c.toLowerCase() + '"]').first();
    const fsl = li.locator('fieldset.product-card__swatches').first();
    await fsl.scrollIntoViewIfNeeded();
    res[c] = { box: await fsl.boundingBox(), n: await li.locator('.product-card__swatch-input').count() };
    await li.screenshot({ path: path.join(out, c + '.png') });
  }
  const li = page.locator('li[data-qa-case="s1"]').first();
  const label = li.locator('.product-card__swatches label').nth(1);
  const inp = li.locator('.product-card__swatch-input').nth(1);
  const lb = await label.boundingBox();
  const id = await inp.getAttribute('id');
  res.hit = await page.evaluate(([x, y, id]) => { const e = document.elementFromPoint(x, y); return { tag: e.tagName, cls: String(e.className), isLabel: !!e.closest('label[for="' + id + '"]') }; }, [lb.x + lb.width / 2, lb.y + lb.height / 2, id]);
  try { await label.click({ timeout: 5000 }); res.clickMode = 'label.click ok'; } catch (e) { res.clickMode = 'label.click fail: ' + e.message.split('\n')[0]; }
  res.checked = await inp.isChecked(); res.urlAfter = page.url();
  await li.screenshot({ path: path.join(out, 'S1-after.png') });
  const [resp] = await Promise.all([page.waitForNavigation(), li.locator('a.product-card__title').click()]);
  res.nav = { url: page.url(), status: resp && resp.status() };
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2));
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
