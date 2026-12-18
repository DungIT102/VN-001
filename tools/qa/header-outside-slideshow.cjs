/**
 * header-outside-slideshow.cjs (FIX-30 N2) — computed --stf-parent-align / text-align của block header NGOÀI slideshow trên trang sản phẩm.
 * Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/header-outside-slideshow.cjs [productPath]
 * Mặc định lấy sản phẩm đầu của /collections/all. In JSON; so với blocks/header.liquid (--align-left/center/right -> start/center/end).
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  let target = process.argv[2];
  if (!target) target = await page.$eval('a[href*="/products/"]', (a) => new URL(a.href).pathname);
  await page.goto(new URL(target, page.url()).href);
  await page.locator('product-recommendations').first().scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForSelector('.header', { timeout: 8000 }).catch(() => {});
  const res = await page.evaluate(() =>
    [...document.querySelectorAll('.header')].map((h) => {
      const cs = getComputedStyle(h);
      const t = h.querySelector('[class*="header-text"],[class*="header-button"]');
      return {
        cls: h.className,
        inSlideshow: !!h.closest('.slideshow'),
        parentAlign: cs.getPropertyValue('--stf-parent-align').trim(),
        textAlign: cs.textAlign,
        child: t && { cls: t.className, headerAlign: getComputedStyle(t).getPropertyValue('--stf-header-align').trim(), textAlign: getComputedStyle(t).textAlign },
      };
    })
  );
  console.log(target, JSON.stringify(res, null, 1));
  await browser.close();
})();
