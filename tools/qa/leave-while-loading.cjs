/* Rời trang trong lúc theme đang tải ngầm: đường lui location.replace()/reload() không được đè cú bấm của khách.
 * Vì sao: Firefox (và có thể WebKit) hủy fetch ngay khi điều hướng bắt đầu; `catch` tưởng là lỗi mạng rồi tải lại trang cũ.
 * Cách chạy (từ tools/, cần STORE_PASSWORD, QA_BASE, QA_NO_POPUP=1):
 *   node qa/leave-while-loading.cjs [--browser chromium|firefox|webkit] [--path /collections/all] [--sectionDelay 4000] [--pageDelay 2000]
 * Kịch bản: tick một ô lọc (phản hồi section bị giữ), đóng bảng, bấm vào một sản phẩm (trang sản phẩm về chậm).
 * Thoát 0 PASS (tới trang sản phẩm), 1 FAIL (bị kéo về collection), 2 không đo được. */
const qa = require('./preview.cjs');

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const browserName = arg('browser', 'chromium');
const path = arg('path', '/collections/all');
const sectionDelay = Number(arg('sectionDelay', 4000));
const pageDelay = Number(arg('pageDelay', 2000));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const { browser, page } = await qa.openPreview({ path, browserName, viewport: { width: 1440, height: 900 } });
  try {
    const seen = { held: 0, product: 0, collectionAgain: 0 };
    await page.waitForFunction(() => !!customElements.get('collection-facets'), null, { timeout: 15000 });
    await page.locator('[aria-controls^="FacetDrawer-"], [commandfor^="FacetDrawer-"]').first().click();
    await page.waitForFunction(() => !!document.querySelector('collection-facets').api, null, { timeout: 15000 });

    await page.route((url) => url.searchParams.has('section_id'), async (route) => {
      seen.held += 1;
      await wait(sectionDelay);
      await route.continue().catch(() => {});
    });
    await page.route((url) => /\/products\/[^/]+$/.test(url.pathname), async (route) => {
      if (route.request().resourceType() === 'document') {
        seen.product += 1;
        await wait(pageDelay);
      }
      await route.continue().catch(() => {});
    });
    page.on('request', (r) => {
      if (r.isNavigationRequest() && r.frame() === page.mainFrame() && new URL(r.url()).pathname === path.split('?')[0]) seen.collectionAgain += 1;
    });

    await page.evaluate(() => {
      const box = [...document.querySelectorAll('[data-facets-form] input[type="checkbox"]')]
        .find((i) => !i.checked && !i.disabled && !/availability/.test(i.name));
      box.click();
    });
    await wait(400);
    await page.evaluate(() => document.querySelector('dialog[open]')?.close());
    await wait(400);
    const href = await page.evaluate(() => {
      const link = document.querySelector('[data-facets-results] a.product-card__title');
      const to = link.getAttribute('href');
      link.click();
      return to;
    });
    await wait(sectionDelay + pageDelay + 3000);
    const at = new URL(page.url());
    // Firefox cancels the click before the product request is even sent: a collection load then proves the failure
    if (!seen.held || (!seen.product && !seen.collectionAgain)) {
      console.log('ERR không đo được', JSON.stringify({ browserName, ...seen, at: at.pathname + at.search }));
      process.exitCode = 2;
      return;
    }
    const isThere = at.pathname.includes('/products/');
    console.log(isThere ? 'PASS' : 'FAIL', 'leave-while-loading', browserName, JSON.stringify({ href, at: at.pathname + at.search, ...seen }));
    process.exitCode = isThere ? 0 : 1;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error('ERR', e.message);
  process.exitCode = 2;
});
