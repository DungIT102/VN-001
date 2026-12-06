/**
 * menu-drawer-t01.cjs — PRD-05 Task.01: N2 (mở/đóng, focus) + đếm render cho N1.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t01.cjs <chromium|firefox|webkit> [path] [mode=behavior|count]
 * mode=count chỉ in số dialog/nút Menu/nav (thứ tự aria-label).
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [engine = 'chromium', path = '/?view=qa-menu-drawer', mode = 'behavior'] = process.argv.slice(2);
  const { browser, page } = await openPreview({ path, browserName: engine, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner, #shopify-pc__prefs, [id^="shopify-pc"]').forEach((e) => e.remove()));

  const counts = await page.evaluate(() => ({
    dialogs: document.querySelectorAll('dialog[id^="MenuDrawer-"]').length,
    menuBtns: document.querySelectorAll('.site-header__menu').length,
    navs: [...document.querySelectorAll('dialog[id^="MenuDrawer-"] nav')].map((n) => n.className + '|' + n.getAttribute('aria-label')),
    firstLinks: [...document.querySelectorAll('dialog[id^="MenuDrawer-"] nav:first-of-type .menu-drawer__list > li > :is(a,details > summary)')].map((a) => a.textContent.trim()).slice(0, 8),
  }));
  const out = { engine, counts };
  if (mode === 'count') { console.log(JSON.stringify(out)); await browser.close(); return; }

  out.nativeCommand = await page.evaluate(() => 'command' in HTMLButtonElement.prototype);
  const btn = page.locator('.site-header__menu').first();
  const dlg = page.locator('dialog[id^="MenuDrawer-"]').first();
  const closeBtn = dlg.locator('.overlay-dialog__close');
  const st = () => page.evaluate(() => {
    const d = document.querySelector('dialog[id^="MenuDrawer-"]');
    const a = document.activeElement;
    return { open: d.open, modal: d.matches(':modal'), focusInClose: !!a.closest('.overlay-dialog__close'), focusOnMenu: !!a.closest('.site-header__menu') };
  });
  const res = [];
  async function check(label, fn, closeFn) {
    await fn();
    await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
    const o = await st();
    await closeFn();
    await page.waitForFunction(() => !document.querySelector('dialog[id^="MenuDrawer-"]').open);
    const c = await page.evaluate(() => 0).then(async () => {
      await page.waitForFunction(() => !!document.activeElement.closest('.site-header__menu'), null, { timeout: 2000 }).catch(() => {});
      return st();
    });
    res.push({ label, opened: o.open && o.modal, focusClose: o.focusInClose, closed: !c.open, focusBackOnMenu: c.focusOnMenu });
  }
  await check('click+Esc', () => btn.click(), () => page.keyboard.press('Escape'));
  await check('click+X', () => btn.click(), () => closeBtn.click());
  await check('click+backdrop', () => btn.click(), () => page.mouse.click(1400, 450));
  await check('Enter+Esc', async () => { await btn.focus(); await page.keyboard.press('Enter'); }, () => page.keyboard.press('Escape'));
  await check('Space+X(Enter)', async () => { await btn.focus(); await page.keyboard.press('Space'); }, async () => { await closeBtn.focus(); await page.keyboard.press('Enter'); });
  for (let i = 0; i < 3; i++) await check('loop' + i, () => btn.click(), () => page.keyboard.press('Escape'));
  out.res = res;
  out.errors = errors;
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
