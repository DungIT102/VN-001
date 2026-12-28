/**
 * cart-quick-add.cjs — PRD-20a T03: thêm nhanh và đồng bộ trang giỏ.
 * Từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/cart-quick-add.cjs <mode> [chromium|webkit] [widths=1440,375]
 *   empty      /cart trống, thêm nhanh bằng chuột và Enter: không mở ngăn giỏ, không tải trang, 1 dòng, cart:updated = 1, focus [data-cart-items] (FIX-45)
 *   collection /collections/all: ngăn giỏ mở, Esc -> focus về nút, đếm request ?sections= (N2)
 *   fail       như empty nhưng chặn cart-drawer-update.js: thêm được hàng, trang tự tải lại đúng 1 lần, nút không kẹt (J2)
 *   twice      /cart trống: thêm, xóa dòng, thêm lại: mỗi lần đúng 1 POST và 1 cart:updated (J3)
 *   late       /cart trống: bấm Esc TRƯỚC khi trang giỏ làm mới xong (làm chậm 2 s): focus vẫn về [data-cart-items]
 * WebKit cần QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242). Thoát 0 PASS, 1 FAIL, 2 lỗi công cụ. Dọn giỏ khi xong.
 */
const { openPreview, check429 } = require('./preview.cjs');

const [mode = 'empty', browserName = 'chromium', widths = '1440,375'] = process.argv.slice(2);
const ADD = 'form[data-product-card-form] button[type="submit"]:not([disabled])';
let failed = 0;

const report = (label, ok, data) => {
  if (!ok) failed += 1;
  console.log((ok ? 'PASS ' : 'FAIL ') + label + ' ' + JSON.stringify(data));
};

const cart = async (page, path, method = 'GET') => {
  const out = await page.evaluate(async ({ path, method }) => {
    const res = await fetch('/' + path, { method, headers: { Accept: 'application/json' } });
    return { status: res.status, data: res.ok ? await res.json() : null };
  }, { path, method });
  check429(out.status, page.url());
  return out.data;
};

const state = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return {
    events: window.__events.slice(),
    lines: document.querySelectorAll('cart-page [data-cart-items] [data-key]').length,
    drawer: !!document.querySelector('cart-drawer dialog[open]'),
    focus: !a || a === document.body ? 'body' : a.matches('cart-page [data-cart-items]') ? 'items' : a === window.__opener ? 'opener' : a.tagName + '.' + a.className,
    stuck: document.querySelectorAll('form[data-product-card-form] [data-loading]').length,
  };
});

const press = async (page, scope, how) => {
  const button = page.locator(scope + ' ' + ADD).filter({ visible: true }).first();
  await button.evaluate((el) => { window.__opener = el; });
  if (how === 'enter') {
    await button.focus();
    await page.keyboard.press('Enter');
  } else {
    await button.scrollIntoViewIfNeeded();
    // the size cells are revealed by hovering the card image, not the cell itself
    await button.locator('xpath=ancestor::*[@data-product-card]').hover({ position: { x: 20, y: 20 } });
    await button.click();
  }
};

const waitDrawer = (page) => page.waitForSelector('cart-drawer dialog[open]', { timeout: 8000 }).then(() => true, () => false);

const fresh = async (page, traffic) => {
  await cart(page, 'cart/clear.js', 'POST');
  await page.reload({ waitUntil: 'load' });
  traffic.sections = 0;
  traffic.add = 0;
};

const closeByEsc = async (page) => {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
};

const cases = {
  // FIX-45: on /cart the drawer never opens; the page redraws itself (store setting "Action after added" = drawer)
  async empty(page, traffic, width) {
    let navigations = 0;
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) navigations += 1; });
    for (const how of ['mouse', 'enter']) {
      await fresh(page, traffic);
      navigations = 0;
      await press(page, 'cart-page', how);
      await page.waitForTimeout(3500);
      const s = await state(page);
      const count = (await cart(page, 'cart.js')).item_count;
      report(`${width} ${how}`, !s.drawer && !navigations && traffic.add === 1 && count === 1 && s.lines === 1 && s.events.join() === 'product-card' && s.focus === 'items' && !s.stuck,
        { drawer: s.drawer, navigations, count, lines: s.lines, events: s.events, focus: s.focus, ...traffic });
    }
    report(`${width} quick-view links on empty cart`, true, { count: await page.locator('cart-page a[data-quick-view]').count() });
  },

  async collection(page, traffic, width) {
    for (const how of ['mouse', 'enter']) {
      await fresh(page, traffic);
      await press(page, 'main', how);
      const opened = await waitDrawer(page);
      await page.waitForTimeout(2500);
      await closeByEsc(page);
      const closed = await state(page);
      report(`${width} ${how}`, opened && traffic.add === 1 && closed.focus === 'opener' && !closed.stuck,
        { opened, focusAfterEsc: closed.focus, events: closed.events, ...traffic });
    }
  },

  async fail(page, traffic, width) {
    await page.route('**/cart-drawer-update.js*', (route) => route.abort());
    await fresh(page, traffic);
    // cart-page.js cannot redraw without the module: it reloads the page, once, so the new line still shows
    let reloads = 0;
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) reloads += 1; });
    await press(page, 'cart-page', 'mouse');
    await page.waitForTimeout(6000);
    const s = await state(page);
    const count = (await cart(page, 'cart.js')).item_count;
    report(`${width} import blocked`, !s.drawer && reloads === 1 && traffic.add === 1 && count === 1 && s.lines === 1 && !s.stuck, { reloads, count, ...s, ...traffic });
  },

  async twice(page, traffic, width) {
    await fresh(page, traffic);
    const rounds = [];
    for (let round = 0; round < 2; round += 1) {
      const before = { ...traffic };
      await press(page, 'cart-page', 'mouse');
      await waitDrawer(page);
      await page.waitForTimeout(2500);
      await closeByEsc(page);
      const s = await state(page);
      rounds.push({ lines: s.lines, focus: s.focus, add: traffic.add - before.add, sections: traffic.sections - before.sections,
        events: s.events.filter((source) => source === 'product-card').length });
      await page.locator('cart-page [data-cart-items] .cart-line-item__remove').first().click();
      await page.waitForTimeout(2500);
    }
    report(`${width} add, remove, add`, rounds.every((r, i) => r.lines === 1 && r.focus === 'items' && r.add === 1 && r.events === i + 1) && rounds[0].sections === rounds[1].sections, rounds);
  },

  async late(page, traffic, width) {
    let hold = false;
    await page.route(/[?&]sections=main/, async (route) => {
      if (hold) await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await page.route(/\?sections=[^&]*__/, async (route) => {
      if (hold && /main/.test(route.request().url())) await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.fallback();
    });
    await fresh(page, traffic);
    hold = true;
    await press(page, 'cart-page', 'enter');
    await page.waitForResponse((res) => /\/cart\/add/.test(res.url()), { timeout: 8000 });
    await closeByEsc(page);
    const early = await state(page);
    await page.waitForTimeout(5000);
    const s = await state(page);
    report(`${width} Escape before page refresh`, !early.drawer && early.lines === 0 && !s.drawer && s.lines === 1 && s.focus === 'items', { early: early.focus, earlyLines: early.lines, ...s });
  },
};

(async () => {
  for (const width of widths.split(',').map(Number)) {
    const path = mode === 'collection' ? '/collections/all' : '/cart';
    const { browser, context, page } = await openPreview({ path, browserName, viewport: { width, height: 900 } });
    const traffic = { sections: 0, add: 0 };
    page.on('request', (req) => {
      if (/[?&]sections=/.test(req.url())) traffic.sections += 1;
      if (/\/cart\/add/.test(req.url())) traffic.add += 1;
    });
    await context.addInitScript(() => {
      window.__events = [];
      document.addEventListener('cart:updated', (event) => window.__events.push(event.detail?.source));
    });
    try {
      await cases[mode](page, traffic, `${browserName} ${width}`);
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      await cart(page, 'cart/clear.js', 'POST');
      await browser.close();
    }
  }
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
