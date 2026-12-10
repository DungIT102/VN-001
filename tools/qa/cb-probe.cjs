// node qa/cb-probe.cjs "<path>" <width> "<css to inject>"  -> banner width/scrollWidth before/after injecting css
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p, w = '320', css = ''] = process.argv;
  const { browser, page } = await openPreview({ path: p, viewport: { width: +w, height: 900 } });
  await page.waitForTimeout(600);
  const m = () => page.evaluate(() => { const b = document.querySelector('.collection-banner'); const r = b.getBoundingClientRect(); return [r.width, r.height, document.documentElement.scrollWidth, document.documentElement.clientWidth]; });
  if (process.env.TITLE) await page.evaluate((t) => { document.querySelector('.collection-banner h1').textContent = t; }, process.env.TITLE);
  console.log('before', await m());
  await page.addStyleTag({ content: css });
  console.log('after', await m());
  await browser.close();
})();
