/* FR-AB-colors: nen thanh thong bao (home, carousel scheme-4 gia lap), kẻ modal. Chay tu tools/:
   STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/fr-ab-colors.cjs <outDir> */
const { openPreview } = require('./preview.cjs');
const out = process.argv[2];
(async () => {
  const r = {};
  let { browser, page, status } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  r.homeStatus = status;
  const bar = page.locator('.announcement-bar').first();
  r.home = await bar.evaluate(e => { const c = getComputedStyle(e); return { cls: e.className, bg: c.backgroundColor, color: c.color }; });
  r.headVars = await page.evaluate(() => { const t = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n'); return { s3: /color-scheme-3/.test(t), s4: /color-scheme-4/.test(t) }; });
  await bar.screenshot({ path: out + '/home-bar.png' });
  await page.screenshot({ path: out + '/home-top.png', clip: { x: 0, y: 0, width: 1440, height: 300 } });
  await browser.close();

  ({ browser, page } = await openPreview({ path: '/?view=qa-announcement-bar', viewport: { width: 1440, height: 900 } }));
  const bars = await page.evaluate(() => [...document.querySelectorAll('.announcement-bar')].map((e, i) => ({ i, cls: e.className, carousel: !!e.querySelector('.carousel__slide') || !!e.closest('carousel-slider') })));
  r.bars = bars;
  const idx = bars.findIndex(b => b.carousel);
  const cbar = page.locator('.announcement-bar').nth(idx < 0 ? 0 : idx);
  r.carouselBefore = await cbar.evaluate(e => ({ cls: e.className, bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color }));
  await cbar.evaluate(e => { e.className = e.className.replace(/color-scheme-\d+/g, 'color-scheme-4'); });
  r.carouselS4 = await cbar.evaluate(e => ({ cls: e.className, bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color }));
  await cbar.screenshot({ path: out + '/carousel-s4.png' });
  await cbar.locator('.announcement-bar__more').first().click();
  const dlg = page.locator('dialog[open]').first();
  await dlg.waitFor();
  await page.waitForTimeout(400);
  r.items = await dlg.locator('.announcement-bar__list-item').evaluateAll(els => els.map(e => { const c = getComputedStyle(e); return { bt: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, bb: c.borderBottomWidth + ' ' + c.borderBottomStyle + ' ' + c.borderBottomColor }; }));
  await dlg.screenshot({ path: out + '/modal.png' });
  console.log(JSON.stringify(r, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
