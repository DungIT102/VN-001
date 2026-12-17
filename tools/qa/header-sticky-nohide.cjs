// header-sticky-nohide.cjs — sticky bật, "Hide on scroll" bật/tắt: header còn trong khung khi cuộn xuống và lên không.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/header-sticky-nohide.cjs
// Không đổi cài đặt cửa hàng: gỡ data-hide-on-scroll khỏi HTML trả về để giả lập setting tắt.
const { openPreview, settle } = require('./preview.cjs');

(async () => {
  for (const hideSetting of [true, false]) for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { page, browser } = await openPreview({ path: '/', browserName: 'chromium', noPopup: true, viewport });
    if (!hideSetting) {
      await page.route((url) => url.pathname === '/', async (route) => {
        if (route.request().resourceType() !== 'document') return route.abort(); // kết nối hot-reload cùng đường dẫn
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()).replace(/ data-hide-on-scroll(?=[ >])/g, '') });
      });
      await page.reload({ waitUntil: 'load' });
    }
    const hasAttribute = await page.evaluate(() => document.querySelector('site-header').hasAttribute('data-hide-on-scroll'));
    const steps = [];
    for (const delta of [0, 300, 300, 600, -200, 300]) {
      await page.mouse.move(viewport.width / 2, 500);
      await page.mouse.wheel(0, delta);
      await page.waitForTimeout(700);
      await settle(page, 'site-header');
      steps.push(await page.evaluate(() => {
        const header = document.querySelector('site-header');
        const box = header.getBoundingClientRect();
        return `y${Math.round(scrollY)} top${Math.round(box.top)} ${box.bottom > 0 ? 'HIỆN' : 'ẩn'}${header.hasAttribute('data-stuck') ? ' đặc' : ''}`;
      }));
    }
    console.log(JSON.stringify({ hideSetting, hasAttribute, width: viewport.width, steps }));
    await browser.close();
  }
})();
