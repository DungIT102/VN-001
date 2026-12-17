// header-below-solid.cjs — FIX-28: trang chủ y=0, header trong suốt; mở menu kiểu Below → header có nền, đóng → trong suốt lại; Sidebar không đổi.
// Kiểu Below được ép bằng cách đổi HTML qua page.route, KHÔNG sửa header-group.json của người dùng.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/header-below-solid.cjs [chromium|firefox|webkit (webkit: QA_BASE https)] [thư mục ảnh]
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default;
const engine = process.argv[2] || 'chromium';
const outDir = process.argv[3];
let failures = 0;
const report = (ok, name, info) => { if (!ok) failures++; console.log(ok ? 'PASS' : 'FAIL', engine, name, JSON.stringify(info)); };
const toBelow = (html) => html.replaceAll('menu-drawer--sidebar', 'menu-drawer--below').replaceAll('data-style="sidebar"', 'data-style="below"');
const toSidebar = (html) => html.replaceAll('menu-drawer--below', 'menu-drawer--sidebar').replaceAll('data-style="below"', 'data-style="sidebar"');

(async () => {
  for (const width of [1440, 375]) for (const style of ['below', 'sidebar']) {
    const mobile = width < 768 && engine !== 'firefox';
    const { page, browser } = await openPreview({ path: '/', browserName: engine, noPopup: true, viewport: { width, height: 850 }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    await page.route((url) => url.pathname === '/', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, body: (style === 'below' ? toBelow : toSidebar)(await response.text()) });
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(800);
    const state = () => page.evaluate(() => {
      const header = document.querySelector('site-header');
      const alpha = (color) => { const p = color.match(/[\d.]+/g).map(Number); return p.length > 3 ? p[3] : 1; };
      return { alpha: alpha(getComputedStyle(header).backgroundColor), text: getComputedStyle(header.querySelector('.site-header__logo')).color, icon: getComputedStyle(header.querySelector('[data-search-drawer-trigger]')).color, height: header.offsetHeight, mainTop: Math.round(document.querySelector('main').getBoundingClientRect().top), open: !!document.querySelector('.menu-drawer[open]') };
    });
    await page.evaluate(() => { window.shifts = 0; new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.shifts += e.value; })).observe({ type: 'layout-shift' }); }).catch(() => {});
    const closed = await state();
    const tag = `${width} ${style}`;
    report(closed.alpha === 0, `${tag} đóng: trong suốt`, closed);
    for (const how of ['Esc', 'X', 'bấm ngoài']) {
      await page.locator('.site-header__menu').click();
      await page.waitForSelector('.menu-drawer[open]');
      await page.waitForTimeout(800);
      const opened = await state();
      const solid = opened.alpha === 1 && opened.text !== closed.text && opened.icon === opened.text;
      report(opened.height === closed.height && opened.mainTop === closed.mainTop && (style === 'below' ? solid : opened.alpha === 0 && opened.text === closed.text), `${tag} mở (${how})`, opened);
      if (how === 'Esc') {
        await settle(page, '.menu-drawer');
        if (outDir) await page.screenshot({ path: `${outDir}/below-${engine}-${width}-${style}.png` });
        const axe = await new AxeBuilder({ page }).include('.site-header').include('.menu-drawer').analyze();
        report(axe.violations.length === 0, `${tag} axe khi mở`, axe.violations.map((v) => v.id));
        await page.keyboard.press('Escape');
      } else if (how === 'X' || width < 768) await page.locator('.menu-drawer .overlay-dialog__close').first().click();
      else await page.mouse.click(width - 100, 600);
      await page.waitForSelector('.menu-drawer[open]', { state: 'detached', timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(700);
      const after = await state();
      report(!after.open && after.alpha === 0 && after.text === closed.text, `${tag} đóng bằng ${how}: trong suốt lại`, after);
    }
    const shifts = await page.evaluate(() => window.shifts);
    report(!shifts, `${tag} CLS`, shifts);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await browser.close();
  }
  console.log(failures ? `${failures} mục trượt` : 'Tất cả ĐẠT');
  process.exit(failures ? 1 : 0);
})();
