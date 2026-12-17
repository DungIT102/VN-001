// shopify-account.cjs — hành vi nút <shopify-account> trong header (PRD-04b, nạp khi bấm qua <account-loader>): request lúc tải, chuột, bàn phím, focus, CLS, chặn script, tắt JS, trình duyệt cũ.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/shopify-account.cjs [chromium|firefox]
// Mã thoát 1 khi có FAIL. Không tính: lỗi 400/403 và cảnh báo menu trong console của store dev.
const { openPreview, settle } = require('./preview.cjs');
const browserName = process.argv[2] || 'chromium';
const PAGES = { T: '/?view=qa-site-header', S: '/?view=qa-site-header-solid' };
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
let failed = 0;
const report = (ok, name, detail) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(detail)}`); };

// Duyệt shadow DOM: dialog đang mở, phần tử đang focus thật.
const readState = (page) => page.evaluate(() => {
  const host = document.querySelector('shopify-account');
  const all = (root) => [...root.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
  const nodes = host?.shadowRoot ? all(host.shadowRoot) : [];
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return {
    open: nodes.some((el) => el.localName === 'dialog' && el.open),
    email: nodes.some((el) => el.localName === 'input' && el.type === 'email'),
    hostFocused: Boolean(document.activeElement) && (document.activeElement === host || document.activeElement === document.querySelector('account-loader a')),
    active: active?.getAttribute('aria-label') || active?.localName,
  };
});
const waitOpen = async (page, wanted) => {
  for (let i = 0; i < 40; i++) { if ((await readState(page)).open === wanted) return true; await page.waitForTimeout(100); }
  return false;
};
const hostBox = (page) => page.evaluate(() => {
  const r = (document.querySelector('account-loader a') || document.querySelector('shopify-account')).getBoundingClientRect();
  return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10);
});

(async () => {
  for (const [label, path] of Object.entries(PAGES)) for (const viewport of VIEWPORTS) {
    const tag = `${browserName} ${label} ${viewport.width}`;
    const mobile = viewport.width < 768 && browserName !== 'firefox';
    const { page, browser } = await openPreview({ path, browserName, noPopup: true, viewport, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const heavy = [];
    page.on('request', (request) => { if (/login-form|account-dialog|shop-login/.test(request.url())) heavy.push(request.url()); });
    await page.mouse.move(5, 500);
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => customElements.get('shopify-account'), null, { timeout: 15000 });
    await page.waitForTimeout(3000);
    report(heavy.length === 0, `${tag} lúc tải không nạp form đăng nhập`, heavy);
    await settle(page, 'site-header');
    const box = await hostBox(page);
    report(box[2] === 44 && box[3] === 44, `${tag} hộp 44×44`, box);

    await page.mouse.click(box[0] + 22, box[1] + 22);
    const opened = await waitOpen(page, true);
    await page.waitForTimeout(800);
    const byMouse = await readState(page);
    report(opened && byMouse.email, `${tag} chuột mở bảng có ô email`, byMouse);
    await page.keyboard.press('Escape');
    const closed = await waitOpen(page, false);
    await page.waitForTimeout(400);
    const afterEsc = await readState(page);
    report(closed && afterEsc.hostFocused, `${tag} Esc đóng, focus về nút`, afterEsc);

    for (const key of ['Enter', 'Space']) {
      await page.evaluate(() => document.activeElement?.blur());
      await page.evaluate(() => { const links = [...document.querySelectorAll('.site-header__logo, .site-header__icons button, .site-header__icons a')].filter((el) => el.offsetParent); const host = document.querySelector('account-loader a') || document.querySelector('shopify-account'); links.filter((el) => el !== host).filter((el) => el.compareDocumentPosition(host) & 4).pop().focus(); });
      for (let i = 0; i < 4 && !(await readState(page)).hostFocused; i++) await page.keyboard.press('Tab');
      const focused = (await readState(page)).hostFocused;
      await page.keyboard.press(key);
      const keyOpened = await waitOpen(page, true);
      report(focused && keyOpened, `${tag} Tab tới nút, ${key} mở`, { focused, keyOpened });
      await page.waitForTimeout(500);
      await page.keyboard.press('Escape');
      await waitOpen(page, false);
      await page.waitForTimeout(400);
    }
    await browser.close();
  }

  for (const viewport of VIEWPORTS) {
    const { page, browser } = await openPreview({ path: PAGES.T, browserName, noPopup: true, viewport });
    await page.route(/shopifycloud\/storefront|storefront\/web-components|account\.js/, (route) => route.abort());
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const isDefined = await page.evaluate(() => Boolean(customElements.get('shopify-account')));
    const box = await hostBox(page);
    report(!isDefined && box[2] === 44 && box[3] === 44, `${browserName} ${viewport.width} chặn script: vẫn giữ chỗ 44×44`, { isDefined, box });
    await browser.close();
  }

  {
    const { page, browser } = await openPreview({ path: PAGES.S, browserName, noPopup: true, viewport: VIEWPORTS[0] });
    await page.addInitScript(() => { delete AbortSignal.any; });
    await page.reload({ waitUntil: 'load' });
    const hasAny = await page.evaluate(() => typeof AbortSignal.any === 'function');
    const box = await hostBox(page);
    await page.mouse.click(box[0] + 22, box[1] + 22);
    report(!hasAny && await waitOpen(page, true), `${browserName} không có AbortSignal.any (Safari < 17.4) vẫn mở`, { hasAny });
    await browser.close();
  }

  if (browserName === 'chromium') for (const viewport of VIEWPORTS) {
    const { page, browser } = await openPreview({ path: PAGES.S, browserName, noPopup: true, viewport });
    const shifts = [];
    for (let i = 0; i < 3; i++) {
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(3000);
      shifts.push(await page.evaluate(() => new Promise((done) => {
        new PerformanceObserver((list) => done(list.getEntries().filter((e) => e.sources.some((s) => s.node?.parentElement?.closest?.('site-header') || s.node?.closest?.('site-header'))).reduce((sum, e) => sum + e.value, 0))).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => done(0), 500);
      })));
    }
    report(shifts.every((v) => v === 0), `${viewport.width} CLS trong header`, shifts);
    const cookies = await page.context().cookies();
    const offContext = await browser.newContext({ viewport, javaScriptEnabled: false });
    await offContext.addCookies(cookies);
    const off = await offContext.newPage();
    await off.goto(page.url());
    const link = off.getByRole('link', { name: 'Account', exact: true }).first();
    const box = await link.boundingBox().catch(() => null);
    const hostVisible = await off.locator('shopify-account').isVisible();
    report(box && box.width >= 44 && box.height >= 44 && !hostVisible, `${viewport.width} tắt JS: link Account`, { href: await link.getAttribute('href').catch(() => null), box, hostVisible });
    await browser.close();
  }
  console.log(failed ? `${failed} FAIL` : 'Tất cả ĐẠT');
  process.exit(failed ? 1 : 0);
})();
