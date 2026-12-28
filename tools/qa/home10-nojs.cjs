/**
 * home10-nojs.cjs: PRD-37 10-N3. Trang chủ khi TẮT JS: icon tìm mở /search, mua cả bộ gửi form, video có bộ nút gốc, link từng bộ.
 * Chạy (gốc repo): MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node tools/qa/home10-nojs.cjs <chromium|webkit> [đường dẫn] [ca,ca]
 *   WebKit: QA_BASE=https://127.0.0.1:9242. Không dùng Firefox: evaluate treo khi tắt JS (docs/progress.md, Lỗi lặp).
 * Ca: crash (trang mở và cuộn hết được, ở mọi cách mở) · search · outfit · video · looks. Mỗi ca một tab riêng.
 * Thoát: 0 mọi ca PASS, 1 có FAIL, 2 lỗi môi trường. Ca outfit thêm hàng vào giỏ của phiên thử, xóa ngay sau đó.
 */
process.env.QA_NO_POPUP = '1';
const { openPreview } = require('./preview.cjs');

const [engine = 'chromium', target = '/', wanted = 'crash,search,outfit,video,looks'] = process.argv.slice(2);
const HOME = new URL(target, process.env.QA_BASE || 'http://127.0.0.1:9239').href;
let failures = 0;
const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} nojs ${name} ${JSON.stringify(data)}`);
};

(async () => {
  // Phiên có JS trước, để đăng nhập; sau đó mọi ca dùng cookie của nó trong context tắt JS
  const { browser, context } = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 }, contextOptions: { ignoreHTTPSErrors: true } });
  const storageState = await context.storageState();
  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 }, storageState, ignoreHTTPSErrors: true });
  const open = async () => {
    const page = await plain.newPage();
    page.on('crash', () => console.log(`INFO ${engine} nojs TAB SẬP`));
    const response = await page.goto(HOME, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (new URL(page.url()).pathname === '/password') throw new Error('bị đẩy về /password');
    return { page, status: response.status() };
  };
  const cases = {
    async crash() {
      const { page, status } = await open();
      for (let i = 0; i < 12; i += 1) { await page.mouse.wheel(0, 900); await page.waitForTimeout(250); }
      const footer = await page.locator('footer').last().isVisible();
      report(status === 200 && footer, 'crash', { status, footer });
      await page.close();
    },
    async search() {
      const { page } = await open();
      const link = page.locator('header a[href*="/search"]:visible').first(); // hai icon theo bề rộng, một cái ẩn
      await link.click();
      await page.waitForURL('**/search**', { timeout: 20000 });
      report(await page.locator('input[name="q"]').first().isVisible(), 'search', { landed: new URL(page.url()).pathname });
      await page.close();
    },
    async outfit() {
      const { page } = await open();
      const set = page.locator('outfit-set').first();
      const cards = await set.locator('[data-set-item]').count();
      let visible = 0;
      for (let i = 0; i < cards; i += 1) if (await set.locator('[data-set-item]').nth(i).isVisible()) visible += 1;
      const tabs = await set.locator('[data-outfit-tabs]').isVisible();
      await set.locator('button[type="submit"], button[name="add"]').first().click();
      await page.waitForURL('**/cart**', { timeout: 20000 });
      const lines = await page.locator('main input[name="updates[]"]').count(); // ngăn giỏ cũng in ba ô này
      report(visible === cards && !tabs && lines === cards, 'outfit', { cards, visible, tabsShown: tabs, landed: new URL(page.url()).pathname, lines });
      await page.goto(new URL('/cart/clear', HOME).href);
      await page.close();
    },
    async video() {
      const { page } = await open();
      const player = page.locator('.s-video video-player').first();
      const video = player.locator('video');
      const controls = await video.getAttribute('controls');
      const button = await player.locator('[data-video-toggle]').isVisible();
      report(controls !== null && !button && await video.isVisible(), 'video', { nativeControls: controls !== null, customButtonShown: button });
      await page.close();
    },
    async looks() {
      const { page } = await open();
      const looks = page.locator('[data-look]');
      const seen = [];
      for (let i = 0; i < await looks.count(); i += 1) {
        const hrefs = [await looks.nth(i).locator('[data-look-open]').getAttribute('href')];
        for (const link of await looks.nth(i).locator('noscript a, a:not([data-look-open])').all()) if (await link.isVisible()) hrefs.push(await link.getAttribute('href'));
        seen.push(hrefs.length);
      }
      await looks.first().locator('[data-look-open]').click();
      await page.waitForURL('**/products/**', { timeout: 20000 });
      report(seen.length > 0, 'looks', { linksPerLook: seen, landed: new URL(page.url()).pathname });
      await page.close();
    },
  };
  for (const name of wanted.split(',')) {
    try { await cases[name](); } catch (error) { report(false, name, { error: error.message.split('\n')[0] }); }
  }
  await browser.close();
  process.exit(failures ? 1 : 0);
})().catch((error) => { console.error(error.message); process.exit(2); });
