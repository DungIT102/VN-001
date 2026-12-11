/** PRD-08c T02a part b: Tab reaches icon (opacity of the card owning activeElement), find 1-image card. Run: STORE_PASSWORD=.. QA_BASE=.. node qa/pch-t02a-b.cjs <outDir> [path=/?view=qa-product-card-hover] */
const { openPreview, settle } = require('./preview.cjs');
const outDir = process.argv[2];
const path = process.argv[3] || '/?view=qa-product-card-hover';
(async () => {
  const out = {};
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  await page.addStyleTag({ content: 'newsletter-popup{display:none!important}' }).catch(() => {});
  out.cards = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, z: c.querySelectorAll('.product-card__zone').length })));
  const one = out.cards.find((c) => c.z === 0);
  out.oneFound = !!one;
  if (one) {
    const loc = page.locator('[data-product-card]').nth(one.i);
    await loc.scrollIntoViewIfNeeded();
    const m = await loc.locator('.product-card__media').boundingBox();
    await page.mouse.move(m.x + m.width / 2, m.y + m.height / 2); await settle(page, '[data-product-card]');
    out.one = await loc.evaluate((c) => ({ zones: c.querySelectorAll('.product-card__zone').length, zonesBox: c.querySelectorAll('.product-card__zones').length, iconOp: getComputedStyle(c.querySelector('.product-card__icons')).opacity }));
    await page.screenshot({ path: outDir + '/1440-hover-1img.png', clip: await loc.boundingBox() });
  }
  const loc0 = page.locator('[data-product-card]').nth(0);
  await loc0.scrollIntoViewIfNeeded(); await page.mouse.move(2, 2);
  await page.evaluate(() => { const e = document.querySelector('[data-product-card]'); e.scrollIntoView({ block: 'center' }); });
  await page.locator('[data-product-card]').nth(0).locator('.product-card__title').focus();
  await page.keyboard.press('Tab');
  out.tab = [];
  for (let k = 0; k < 8; k++) {
    await settle(page, '[data-product-card]');
    out.tab.push(await page.evaluate(() => {
      const a = document.activeElement; const c = a.closest('[data-product-card]');
      return { act: a.className.slice(0, 45), card: c ? [...document.querySelectorAll('[data-product-card]')].indexOf(c) : null, op: c ? getComputedStyle(c.querySelector('.product-card__icons') || c).opacity : null, tr: c && c.querySelector('.product-card__icons') ? getComputedStyle(c.querySelector('.product-card__icons')).transform : null };
    }));
    await page.keyboard.press('Tab');
  }
  require('fs').writeFileSync(outDir + '/result-b.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
