/**
 * localization-search-perf.cjs — PRD-06b T03-04 P1/P2: request của localization-search.js, CLS khi tải và mở/đóng, hộp không nhảy khi lọc.
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-search-perf.cjs
 * Chromium, chặn font (swap font gây CLS riêng, FR-21). Cộng CẢ layout-shift có hadRecentInput.
 * Khi lọc chỉ so rect của hộp và ô tìm; các dòng danh sách dời chỗ là đúng thiết kế nên không tính vào CLS.
 */
const { openPreview, settle } = require('./preview.cjs');
const PATH = '/?view=qa-localization';
const BOX = 'dialog[id^=Localization-][open]';
const CASES = [
  { name: '1440-header', w: 1440, h: 900, where: 'header' },
  { name: '1440-footer', w: 1440, h: 900, where: 'footer' },
  { name: '375-menu', w: 375, h: 812, where: 'drawer', touch: true },
];
const click = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
const takeShift = (page) => page.evaluate(() => { const v = window.__cls; window.__cls = 0; return +v.toFixed(4); });
const rects = (page) => page.evaluate((s) => {
  const d = document.querySelector(s), b = d.getBoundingClientRect(), i = d.querySelector('input[type=search]').getBoundingClientRect();
  return [b.top, b.bottom, i.top];
}, BOX);

(async () => {
  let failed = false;
  for (const c of CASES) {
    const { browser, page } = await openPreview({ path: PATH, noPopup: true, viewport: { width: c.w, height: c.h }, contextOptions: c.touch ? { isMobile: true, hasTouch: true } : {} });
    try {
      await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (r) => r.abort());
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      const reqs = [];
      page.on('response', (r) => { if (r.url().includes('localization-search.js')) reqs.push(r.status()); });
      await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000);
      await page.evaluate(() => document.querySelector('newsletter-popup')?.remove());
      const out = { case: c.name, requests: reqs, load: await takeShift(page) };
      out.blocking = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.includes('localization-search.js')).map((r) => r.renderBlockingStatus));
      if (c.where === 'footer') { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(800); await takeShift(page); }
      if (c.where === 'drawer') { await click(page, '.site-header__menu'); await page.waitForTimeout(900); out.menuOpen = await takeShift(page); }
      const toggle = `.localization-form__trigger--${c.where} button`;
      for (let i = 0; i < 3; i++) {
        await click(page, toggle); await page.waitForSelector(BOX); await settle(page); await page.waitForTimeout(400);
        await click(page, `${BOX} .overlay-dialog__close`); await page.waitForSelector(BOX, { state: 'detached' }); await page.waitForTimeout(600);
      }
      out.openClose = await takeShift(page);
      await click(page, toggle); await page.waitForSelector(BOX); await settle(page); await page.waitForTimeout(400);
      const base = await rects(page); out.jump = 0;
      for (const q of ['viet', 'zzzz', 'eur', '']) {
        await page.locator(`${BOX} input[type=search]`).fill(q); await page.waitForTimeout(200);
        out.jump = Math.max(out.jump, ...(await rects(page)).map((v, i) => Math.abs(v - base[i])));
      }
      out.ok = reqs.length === 1 && out.blocking[0] === 'non-blocking' && out.load === 0 && !out.menuOpen && out.openClose === 0 && out.jump <= 1;
      failed ||= !out.ok;
      console.log(JSON.stringify(out));
    } finally { await browser.close(); }
  }
  process.exitCode = failed ? 1 : 0;
})();
