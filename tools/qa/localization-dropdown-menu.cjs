/**
 * localization-dropdown-menu.cjs — PRD-06b: bộ chọn quốc gia mở TỪ MENU trên desktop + nút Menu chỉ còn icon trên mobile (T02b).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-dropdown-menu.cjs [--browser=chromium|firefox|webkit]
 * Desktop 1440: hộp neo vào nút trong menu (cách 0-12 px, rộng 360, trong viewport), Esc chỉ đóng hộp, focus về nút trong menu,
 * đóng menu rồi mở từ header thì hộp lại nằm dưới nút header.
 * Nút Menu 375/767/768/1440: chữ ẩn/hiện, vùng chạm, bấm mở menu; chiều cao header; tên truy cập; axe trong site-header (chỉ Chromium).
 * 375/767 đo với isMobile + hasTouch (Firefox không hỗ trợ isMobile: chỉ hasTouch).
 */
const { openPreview, settle } = require('./preview.cjs');
const browserName = (process.argv.find((a) => a.startsWith('--browser=')) || '=chromium').split('=')[1];
const PATH = '/?view=qa-localization';
const HDR = '.localization-form__trigger--header .localization-form__toggle';
const DRW = '.localization-form__trigger--drawer .localization-form__toggle';
const BOX = 'dialog[id^=Localization-][open]';
const MENU = '.site-header__menu';
const FOCUS_WAIT = 300; // overlay-dialog trả focus ở tác vụ kế tiếp sau 'close'

const press = async (page, sel) => {
  const b = await page.locator(sel).first().boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};
const rect = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width }; }, sel);
const inView = (r, w, h) => r.l >= 0 && r.t >= 0 && r.r <= w && r.b <= h;

async function desktop(out) {
  const { browser, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: { width: 1440, height: 900 } });
  try {
    await press(page, MENU); await page.waitForSelector('dialog.menu-drawer[open]'); await settle(page); await page.waitForTimeout(400);
    await press(page, DRW); await page.waitForSelector(BOX); await settle(page);
    let box = await rect(page, BOX), btn = await rect(page, DRW);
    let gap = box.b <= btn.t ? btn.t - box.b : box.t - btn.b;
    out.menuBox = { ok: gap >= 0 && gap <= 12 && Math.abs(box.w - 360) <= 1 && inView(box, 1440, 900), gap, w: box.w, left: box.l - btn.l };
    await page.keyboard.press('Escape'); await page.waitForSelector(BOX, { state: 'detached' }); await page.waitForTimeout(FOCUS_WAIT);
    const s = await page.evaluate((d) => ({ menuOpen: !!document.querySelector('dialog.menu-drawer[open]'), focusBack: document.activeElement === document.querySelector(d) }), DRW);
    out.menuEsc = { ok: s.menuOpen && s.focusBack, ...s };
    await page.keyboard.press('Escape'); await page.waitForSelector('dialog.menu-drawer[open]', { state: 'detached' }); await page.waitForTimeout(500);
    await press(page, HDR); await page.waitForSelector(BOX); await settle(page);
    box = await rect(page, BOX); btn = await rect(page, HDR); gap = box.t - btn.b;
    out.headerAfterMenu = { ok: gap >= 0 && gap <= 12 && Math.abs(box.r - btn.r) <= 1, gap, right: box.r - btn.r };
  } finally { await browser.close(); }
}

async function menuButton(out, width) {
  const touch = width < 768;
  const contextOptions = touch ? { hasTouch: true, ...(browserName === 'firefox' ? {} : { isMobile: true }) } : {};
  const { browser, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: { width, height: 800 }, contextOptions });
  try {
    const m = await page.evaluate(() => {
      const b = document.querySelector('.site-header__menu'), r = b.getBoundingClientRect();
      return { text: b.querySelector('.site-header__menu-label').getClientRects().length, icon: b.querySelector('svg').getClientRects().length, w: r.width, h: r.height,
        bar: document.querySelector('.site-header__bar').getBoundingClientRect().height };
    });
    m.named = await page.getByRole('button', { name: 'Menu', exact: true }).count();
    if (browserName === 'chromium') {
      const { AxeBuilder } = require('@axe-core/playwright');
      m.axe = (await new AxeBuilder({ page }).include('site-header').analyze()).violations.map((v) => v.id);
    }
    await press(page, MENU); m.opens = await page.waitForSelector('dialog.menu-drawer[open]', { timeout: 4000 }).then(() => true, () => false);
    out[`btn${width}`] = { ok: (touch ? m.text === 0 : m.text === 1) && m.icon === 1 && m.w >= 44 && m.h >= 44 && m.named === 1 && m.opens && !(m.axe || []).length, ...m };
  } finally { await browser.close(); }
}

(async () => {
  const out = { browser: browserName };
  try {
    await desktop(out);
    for (const w of [375, 767, 768, 1440]) await menuButton(out, w);
  } catch (e) { out.error = e.message.slice(0, 300); }
  for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v));
  process.exitCode = out.error || Object.values(out).some((v) => v && v.ok === false) ? 1 : 0;
})();
