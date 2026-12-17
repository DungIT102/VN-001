/**
 * header-tab-scroll.cjs — FIX-24 AC-A2: Tab qua các điều khiển của header dính không được cuộn trang.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/header-tab-scroll.cjs [chromium|firefox]
 * Mã thoát 1 khi scrollY đổi.
 */
const { openPreview } = require('./preview.cjs');
(async () => {
  let failed = false;
  for (const width of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-header', noPopup: true, browserName: process.argv[2] || 'chromium', viewport: { width, height: 900 } });
    try {
      await page.waitForTimeout(800);
      for (const y of [136, 1500]) {
        // Scroll past and back up so the header is shown
        for (const top of [y + 60, y]) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), top); await page.waitForTimeout(500); }
        await page.evaluate(() => document.querySelector('.site-header__menu').focus({ preventScroll: true }));
        const stops = [];
        for (let i = 0; i < 10; i++) {
          await page.waitForTimeout(400);
          const stop = await page.evaluate(() => ({ inside: !!document.activeElement.closest('site-header'), y: Math.round(scrollY) }));
          if (!stop.inside) break;
          stops.push(stop.y);
          await page.keyboard.press('Tab');
        }
        const ok = stops.length > 3 && stops.every((v) => v === y);
        failed ||= !ok;
        console.log(ok ? 'PASS' : 'FAIL', width, 'từ', y, stops.join(' '));
      }
    } finally { await browser.close(); }
  }
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log('ERR', e.message.slice(0, 300)); process.exitCode = 1; });
