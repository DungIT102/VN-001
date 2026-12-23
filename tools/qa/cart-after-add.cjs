/**
 * cart-after-add.cjs — PRD-20b Task.03b: hành vi sau khi thêm vào giỏ (data-after-add trên <cart-drawer>).
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/cart-after-add.cjs <n1|n2|n3|p1|n4…> [--width 1440,375] [--browser chromium|webkit]
 * WebKit: chạy nền `H2=1 node qa/gzip-proxy.mjs 9242` rồi QA_BASE=https://127.0.0.1:9242.
 *
 * Chế độ:
 *   n1   AC-T03b-N1  data-after-add="none" × thẻ (/collections/all), quick view (chỉ rộng >= 768), trang sản phẩm
 *   n2   AC-T03b-N2  page, checkout, custom, drawer × 3 nơi (12 ca ở 1440). Điều hướng tới link đích bị page.route
 *                    trả 204 (không mở checkout thật), ghi URL điều hướng đầu tiên. Chạy: n2 --width 1440
 *   n3   AC-T03b-N3  /cart trống, thêm từ thẻ gợi ý, "page" và "none"
 *   p1   AC-T03b-P1  (a) file .js theme tải lúc mở /, /collections/all, trang sản phẩm + 5 s (chỉ liệt kê cây đang
 *                    chạy, KHÔNG so với `dev`); (b) CLS khi hiện "Added to cart" (data-after-add="none"):
 *                    `cls` = bỏ shift có hadRecentInput (chấm ≤ 0,1), `all` = mọi shift
 *   stay = n1, leave = drawer = n2, cart = n3, cls = p1 (tên ghi trong bảng AC)
 *   n4   AC-T03b-N4  = error,back. error: 422 giả lập (page.route) × 5 giá trị × thẻ, trang sản phẩm, rồi bỏ chặn bấm lại.
 *                    back: ca GIẢ LẬP pageshow persisted=true, rồi Back THẬT (page.goBack, không route) với "page"; tối đa 2
 *                    cấu hình/trình duyệt để có BFCache; persisted=false thì SKIP (CHƯA KIỂM). Chạy: n4 --width 1440;
 *                    WebKit: back --width 1440 --browser webkit
 *
 * Giá trị setting đặt bằng page.evaluate lên <cart-drawer> (không đổi setting trên store).
 * "Added to cart" tính là thấy được khi: tích opacity của phần tử và tổ tiên > 0,99, visibility visible,
 * boundingBox > 1×1, nằm trong viewport (không cuộn thêm) và không bị phần tử khác che ở tâm; đo sau settle().
 * Mỗi ca in "PASS|FAIL|ERR|SKIP <AC> <rộng> <ca> {số đo}". Thoát 0 PASS, 1 có FAIL, 2 không đo được.
 * Env QA_SHOTS=<thư mục> để lưu ảnh mỗi ca. Giỏ được dọn trước mỗi ca và cuối lượt.
 */
const path = require('path');
const { openPreview, settle, STORE, QA_BASE, safeGoto, check429 } = require('./preview.cjs');

const BASE = QA_BASE || STORE;
const PDP = '/products/strappy-back-midi-dress';
const COLLECTION = '/collections/all';
const ADDED = 'Added to cart';
const SUBMIT = 'form[data-product-card-form] [type=submit]:not([disabled])';
const TARGETS = { page: '/cart', checkout: '/checkout', custom: '/pages/qa-after-add' };

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const widths = option('--width', '1440,375').split(',').map(Number);
const browserName = option('--browser', 'chromium');
const modes = args;

let failed = false;
let unmeasured = false;
const report = (verdict, ac, width, label, data) => {
  if (verdict === 'FAIL') failed = true;
  if (verdict === 'ERR') unmeasured = true;
  console.log(verdict, ac, width, label, JSON.stringify(data));
};

const cartFetch = async (page, url, method = 'GET') => {
  const result = await page.evaluate(async ({ url, method }) => {
    const res = await fetch(url, { method, headers: { Accept: 'application/json' } });
    return { status: res.status, body: res.ok ? await res.json() : null };
  }, { url, method });
  check429(result.status, BASE + url);
  if (!result.body) throw new Error(url + ' ' + result.status);
  return result.body;
};

const openPath = (page, url) => safeGoto(page, BASE + url, { waitUntil: 'load' });

const freshCart = async (page, url) => {
  await openPath(page, url);
  await cartFetch(page, '/cart/clear.js', 'POST');
  await openPath(page, url);
};

const configure = (page, value, url = value === 'page' ? '/cart' : null) =>
  page.evaluate(({ value, url }) => {
    const host = document.querySelector('cart-drawer');
    host.dataset.afterAdd = value;
    if (url) host.dataset.afterAddUrl = url;
    else host.removeAttribute('data-after-add-url');
  }, { value, url });

// counts add POSTs, main-frame navigations and failed responses from the moment it is called
const watch = (page) => {
  const seen = { posts: 0, navigations: [], bad: [], errors: [] };
  const onRequest = (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() === 'POST' && /\/cart\/add(\.js)?$/.test(pathname)) seen.posts += 1;
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) seen.navigations.push(pathname);
  };
  const onResponse = (response) => {
    if (response.status() >= 400) seen.bad.push(response.status() + ' ' + new URL(response.url()).pathname);
  };
  const onError = (error) => seen.errors.push(error.message);
  page.on('request', onRequest);
  page.on('response', onResponse);
  page.on('pageerror', onError);
  seen.stop = () => {
    page.off('request', onRequest);
    page.off('response', onResponse);
    page.off('pageerror', onError);
  };
  return seen;
};

const clickAndWait = async (page, button) => {
  const response = page.waitForResponse((r) => /\/cart\/add(\.js)?$/.test(new URL(r.url()).pathname), { timeout: 15000 });
  response.catch(() => {}); // a failed click must report its own error
  await button.click({ timeout: 10000 });
  const res = await response;
  check429(res.status(), res.url());
  await page.waitForFunction(() => !document.querySelector('button[data-loading]'), null, { timeout: 10000 }).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  await settle(page);
  return res.status();
};

const measureLine = async (locator) =>
  !(await locator.count())
    ? { missing: true, text: '', box: [0, 0, 0, 0] }
    : locator.evaluate((el) => {
    let opacity = 1;
    for (let node = el; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const previous = el.style.pointerEvents;
    el.style.pointerEvents = 'auto';
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    el.style.pointerEvents = previous;
    return {
      text: el.textContent.trim(),
      opacity: Math.round(opacity * 100) / 100,
      visibility: style.visibility,
      display: style.display,
      box: [box.x, box.y, box.width, box.height].map(Math.round),
      inViewport: box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth,
      onTop: !!hit && (el === hit || el.contains(hit)),
    };
  });

const isSeen = (line) =>
  line.text === ADDED && line.opacity > 0.99 && line.visibility === 'visible' &&
  line.box[2] > 1 && line.box[3] > 1 && line.inViewport && line.onTop;

const pageState = (page) =>
  page.evaluate(() => ({
    dialogs: [...document.querySelectorAll('dialog[open]')].map((d) =>
      d.closest('cart-drawer') ? 'drawer' : d.closest('[data-quick-view-root]') ? 'quickview' : 'other'),
    bubbles: [...document.querySelectorAll('[data-cart-count]')].map((el) =>
      el.hidden ? 0 : Number((el.textContent.match(/\d+/) || [NaN])[0])),
    loading: document.querySelectorAll('button[data-loading]').length,
    url: location.pathname + location.search,
  }));

const shot = async (page, name) => {
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, name + '.png') });
};

// first card with a displayed quick add button (narrow screens show only the lone "+"); the pointer ends on the card
const pickCard = async (page, selector) => {
  const submit = page.viewportSize().width < 768 ? page.locator(SUBMIT).filter({ visible: true }) : page.locator(SUBMIT);
  const card = page.locator(selector).filter({ has: submit }).first();
  await card.scrollIntoViewIfNeeded({ timeout: 10000 });
  await card.hover({ timeout: 10000 });
  await settle(page);
  const button = card.locator(SUBMIT);
  return { card, button: (page.viewportSize().width < 768 ? button.filter({ visible: true }) : button).first() };
};

const PLACES = {
  card: async (page) => {
    const { card, button } = await pickCard(page, '[data-product-card]');
    return { button, line: card.locator('.product-card__status'), opened: [] };
  },
  quickview: async (page) => {
    const { card } = await pickCard(page, '[data-product-card]:has(a[data-quick-view])');
    await card.locator('a[data-quick-view]').first().click();
    const dialog = page.locator('[data-quick-view-root] dialog[open]');
    const button = dialog.locator('[data-product-form] button[name=add]');
    await button.waitFor();
    await settle(page);
    // H7: in quick view the status region is the visible line (no [data-product-form-added] there)
    return { button, line: dialog.locator('[data-quick-view-status]'), opened: ['quickview'] };
  },
  pdp: async (page) => {
    const scope = page.locator('[data-main-product]').first();
    const button = scope.locator('[data-product-form] button[name=add]').first();
    await button.scrollIntoViewIfNeeded();
    return { button, line: scope.locator('[data-product-form-added]').first(), opened: [] };
  },
};

const n1 = async (page, width) => {
  for (const [place, prepare] of Object.entries(PLACES)) {
    if (place === 'quickview' && width < 768) {
      report('SKIP', 'AC-T03b-N1', width, place, { reason: 'không có quick view ở bề rộng này (theo AC)' });
      continue;
    }
    let seen;
    try {
      await freshCart(page, place === 'pdp' ? PDP : COLLECTION);
      await configure(page, 'none');
      const { button, line, opened } = await prepare(page);
      const before = await pageState(page);
      seen = watch(page);
      const status = await clickAndWait(page, button);
      const after = await pageState(page);
      const added = await measureLine(line);
      const items = (await cartFetch(page, '/cart.js')).item_count;
      const checks = {
        onePost: seen.posts === 1 && status === 200,
        noNewDialog: after.dialogs.join() === opened.join() && before.dialogs.join() === opened.join(),
        countMatches: items === 1 && after.bubbles.length > 0 && after.bubbles.every((n) => n === items),
        addedSeen: isSeen(added),
        noLoading: after.loading === 0,
        sameUrl: after.url === before.url && seen.navigations.length === 0,
        clean: seen.errors.length === 0 && seen.bad.length === 0,
      };
      await shot(page, `n1-${browserName}-${width}-${place}`);
      report(Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL', 'AC-T03b-N1', width, place, {
        failedChecks: Object.keys(checks).filter((k) => !checks[k]),
        posts: seen.posts, status, dialogs: after.dialogs, items, bubbles: after.bubbles, loading: after.loading,
        url: after.url, navigations: seen.navigations, added, bad: seen.bad, errors: seen.errors,
      });
    } catch (error) {
      if (/BLOCKED_429/.test(error.message)) throw error;
      report('ERR', 'AC-T03b-N1', width, place, { error: error.message.split('\n')[0] });
    } finally {
      seen?.stop();
    }
  }
};

// answers the navigation to `target` with 204: the URL is recorded and the browser stays on the page
const holdNavigation = async (page, target) => {
  const matches = (url) => url.pathname === target;
  const urls = [];
  let done;
  const first = new Promise((resolve) => (done = resolve));
  const handler = (route) => {
    const request = route.request();
    if (!request.isNavigationRequest() || request.frame() !== page.mainFrame()) return route.fallback();
    urls.push(request.url());
    done();
    return route.fulfill({ status: 204, body: '' });
  };
  await page.route(matches, handler);
  return { urls, first, stop: () => page.unroute(matches, handler) };
};

const leaveCase = async (page, width, place, value) => {
  const target = TARGETS[value];
  let seen;
  let held;
  try {
    await freshCart(page, place === 'pdp' ? PDP : COLLECTION);
    await configure(page, value, target);
    const { button } = await PLACES[place](page);
    held = await holdNavigation(page, target);
    const mainNavigations = [];
    const onRequest = (request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) mainNavigations.push(request.url());
    };
    page.on('request', onRequest);
    seen = watch(page);
    const response = page.waitForResponse((r) => /\/cart\/add(\.js)?$/.test(new URL(r.url()).pathname), { timeout: 15000 });
    response.catch(() => {});
    await button.click({ timeout: 10000 });
    const status = (await response).status();
    check429(status, BASE + '/cart/add.js');
    let timer;
    await Promise.race([held.first, new Promise((resolve) => (timer = setTimeout(resolve, 6000)))]);
    clearTimeout(timer);
    await page.waitForTimeout(1000); // window for a second POST or a drawer opening after the navigation
    const after = await pageState(page);
    page.off('request', onRequest);
    const items = (await cartFetch(page, '/cart.js')).item_count;
    const expected = new URL(target, page.url()).href;
    const checks = {
      onePost: seen.posts === 1 && status === 200 && items === 1,
      firstNavigation: mainNavigations[0] === expected,
      drawerClosed: !after.dialogs.includes('drawer'),
      clean: seen.errors.length === 0 && seen.bad.length === 0,
    };
    report(Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL', 'AC-T03b-N2', width, `${value}/${place}`, {
      failedChecks: Object.keys(checks).filter((k) => !checks[k]),
      posts: seen.posts, status, items, first: mainNavigations[0] || null, navigations: mainNavigations.length,
      dialogs: after.dialogs, loading: after.loading, bad: seen.bad, errors: seen.errors,
    });
  } catch (error) {
    if (/BLOCKED_429/.test(error.message)) throw error;
    report('ERR', 'AC-T03b-N2', width, `${value}/${place}`, { error: error.message.split('\n')[0] });
  } finally {
    seen?.stop();
    await held?.stop();
  }
};

const drawerCase = async (page, width, place) => {
  let seen;
  try {
    await freshCart(page, place === 'pdp' ? PDP : COLLECTION);
    await configure(page, 'drawer');
    const { button } = await PLACES[place](page);
    const before = await pageState(page);
    seen = watch(page);
    const status = await clickAndWait(page, button);
    await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 8000 }).catch(() => {});
    await settle(page);
    const after = await pageState(page);
    const view = await page.evaluate(() => ({
      lines: document.querySelectorAll('cart-drawer dialog[open] [data-key]').length,
      focusInDrawer: !!document.activeElement?.closest('cart-drawer dialog'),
    }));
    const items = (await cartFetch(page, '/cart.js')).item_count;
    const checks = {
      onePost: seen.posts === 1 && status === 200 && items === 1,
      drawerOpen: after.dialogs.join() === 'drawer' && view.lines > 0 && view.focusInDrawer,
      noNavigation: seen.navigations.length === 0 && after.url === before.url,
      countMatches: after.bubbles.length > 0 && after.bubbles.every((n) => n === items),
      noLoading: after.loading === 0,
      clean: seen.errors.length === 0 && seen.bad.length === 0,
    };
    await shot(page, `n2-${browserName}-${width}-drawer-${place}`);
    report(Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL', 'AC-T03b-N2', width, `drawer/${place}`, {
      failedChecks: Object.keys(checks).filter((k) => !checks[k]),
      posts: seen.posts, status, items, dialogs: after.dialogs, ...view, navigations: seen.navigations,
      bubbles: after.bubbles, loading: after.loading, bad: seen.bad, errors: seen.errors,
    });
  } catch (error) {
    if (/BLOCKED_429/.test(error.message)) throw error;
    report('ERR', 'AC-T03b-N2', width, `drawer/${place}`, { error: error.message.split('\n')[0] });
  } finally {
    seen?.stop();
  }
};

const n2 = async (page, width) => {
  for (const value of [...Object.keys(TARGETS), 'drawer']) {
    for (const place of Object.keys(PLACES)) {
      if (place === 'quickview' && width < 768) {
        report('SKIP', 'AC-T03b-N2', width, `${value}/${place}`, { reason: 'không có quick view ở bề rộng này' });
      } else if (value === 'drawer') await drawerCase(page, width, place);
      else await leaveCase(page, width, place, value);
    }
  }
};

const n3 = async (page, width) => {
  for (const value of ['page', 'none']) {
    let seen;
    try {
      await freshCart(page, '/cart');
      await configure(page, value);
      if (!(await page.locator(`cart-page [data-product-card] ${SUBMIT}`).count())) {
        unmeasured = true;
        report('SKIP', 'AC-T03b-N3', width, value, { reason: 'CHƯA KIỂM: /cart trống không có thẻ gợi ý có nút thêm nhanh' });
        continue;
      }
      const { button } = await pickCard(page, 'cart-page [data-product-card]');
      const before = await pageState(page);
      seen = watch(page);
      const status = await clickAndWait(page, button);
      await page.waitForFunction(() => document.activeElement?.hasAttribute('data-cart-items'), null, { timeout: 8000 }).catch(() => {});
      const after = await pageState(page);
      const view = await page.evaluate(() => {
        const list = document.querySelector('cart-page [data-cart-items]');
        const active = document.activeElement;
        return {
          lines: document.querySelectorAll('cart-page [data-cart-items] [data-key]').length,
          linesShown: !!list && list.getBoundingClientRect().height > 0,
          focusOnItems: !!active?.hasAttribute('data-cart-items'),
          focus: active ? active.tagName.toLowerCase() + '.' + active.className : null,
          live: document.querySelector('cart-page [data-cart-live]')?.textContent.trim(),
        };
      });
      const items = (await cartFetch(page, '/cart.js')).item_count;
      const checks = {
        onePost: seen.posts === 1 && status === 200,
        noNavigation: seen.navigations.length === 0 && after.url === before.url,
        oneLine: view.lines === 1 && view.linesShown && items === 1,
        focusOnItems: view.focusOnItems,
        clean: seen.errors.length === 0 && seen.bad.length === 0,
      };
      await shot(page, `n3-${browserName}-${width}-${value}`);
      report(Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL', 'AC-T03b-N3', width, value, {
        failedChecks: Object.keys(checks).filter((k) => !checks[k]),
        posts: seen.posts, status, navigations: seen.navigations, url: after.url, ...view, items,
        dialogs: after.dialogs, bubbles: after.bubbles, loading: after.loading, bad: seen.bad, errors: seen.errors,
      });
    } catch (error) {
      if (/BLOCKED_429/.test(error.message)) throw error;
      report('ERR', 'AC-T03b-N3', width, value, { error: error.message.split('\n')[0] });
    } finally {
      seen?.stop();
    }
  }
};

// theme .js files requested from the start of the load until 5 s after it (platform scripts are outside /t/<n>/)
const loadRequests = async (page, width, url) => {
  const tab = await page.context().newPage();
  try {
    await tab.setViewportSize(page.viewportSize());
    await tab.route('**/*', (route) => route.fallback()); // routing turns the HTTP cache off
    const files = [];
    tab.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (/\/t\/\d+\/(assets|compiled_assets)\/[^/]+\.js$/.test(pathname)) files.push(pathname.split('/').pop());
    });
    await openPath(tab, url);
    await tab.waitForTimeout(5000); // the window the AC names
    report(files.length ? 'SKIP' : 'ERR', 'AC-T03b-P1', width, 'requests ' + url, {
      count: files.length, files: files.sort(), compareWithDev: 'CHƯA KIỂM',
    });
  } finally {
    await tab.close();
  }
};

const clsCase = async (page, width, place) => {
  await freshCart(page, place === 'pdp' ? PDP : COLLECTION);
  await configure(page, 'none');
  await page.evaluate(() => document.fonts.ready);
  const { button, line } = await PLACES[place](page);
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  await settle(page);
  const buyTop = () =>
    page.evaluate(() => {
      const el = document.querySelector('[data-main-product] [data-product-form] [name=checkout], [data-main-product] shopify-accelerated-checkout');
      return el ? Math.round(el.getBoundingClientRect().top + scrollY) : null;
    });
  const buyBefore = place === 'pdp' ? await buyTop() : null;
  await page.evaluate(() => {
    window.qaShifts = [];
    const name = (node) => {
      const el = node?.nodeType === 1 ? node : node?.parentElement;
      return el ? el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] : null;
    };
    window.qaObserver = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        window.qaShifts.push({
          value: e.value, recent: e.hadRecentInput,
          sources: e.sources.map((s) => `${name(s.node)} dy=${Math.round(s.currentRect.y - s.previousRect.y)}`),
        });
      }
    });
    window.qaObserver.observe({ type: 'layout-shift' });
  });
  await clickAndWait(page, button);
  await page.waitForTimeout(1500); // observation window: late shifts after the line is shown
  const shifts = await page.evaluate(() => (window.qaObserver.disconnect(), window.qaShifts));
  const added = await measureLine(line);
  const sum = (list) => Math.round(list.reduce((total, s) => total + s.value, 0) * 10000) / 10000;
  const cls = sum(shifts.filter((s) => !s.recent));
  const verdict = added.text !== ADDED ? 'ERR' : cls <= 0.1 ? 'PASS' : 'FAIL';
  await shot(page, `p1-${browserName}-${width}-${place}`);
  report(verdict, 'AC-T03b-P1', width, 'cls ' + place, {
    cls, all: sum(shifts), shifts: shifts.length, addedText: added.text,
    ...(place === 'pdp' ? { buyNowMovedPx: buyBefore === null ? null : (await buyTop()) - buyBefore } : {}),
    sources: shifts.flatMap((s) => s.sources.map((source) => `${source} recent=${s.recent}`)).slice(0, 8),
  });
};

const p1 = async (page, width) => {
  for (const url of ['/', COLLECTION, PDP]) await loadRequests(page, width, url);
  for (const place of Object.keys(PLACES)) {
    if (place === 'quickview' && width < 768) continue;
    try {
      await clsCase(page, width, place);
    } catch (error) {
      if (/BLOCKED_429/.test(error.message)) throw error;
      report('ERR', 'AC-T03b-P1', width, 'cls ' + place, { error: error.message.split('\n')[0] });
    }
  }
};

// ---- AC-T03b-N4 ----
const ERROR_TEXT = 'QA-422 cannot add this item';
const ADD_PATH = (url) => /\/cart\/add(\.js)?$/.test(url.pathname);
const PLACE_PATH = { card: COLLECTION, pdp: PDP };

const statusText = (page, place, line) =>
  (place === 'pdp' ? page.locator('[data-main-product] [data-status]').first() : line)
    .evaluate((el) => ({ text: el.textContent.trim(), role: el.getAttribute('role') }));

const errorCase = async (page, width, place, value) => {
  const label = `422 ${value}/${place}`;
  const reject = (route) =>
    route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, description: ERROR_TEXT }) });
  let seen;
  let held;
  try {
    await freshCart(page, PLACE_PATH[place]);
    await configure(page, value, TARGETS[value] || null);
    const { button, line } = await PLACES[place](page);
    const before = await pageState(page);
    await page.route(ADD_PATH, reject);
    seen = watch(page);
    const status = await clickAndWait(page, button);
    await page.waitForTimeout(1500); // window for a late navigation or drawer
    const failedState = await pageState(page);
    const region = await statusText(page, place, line);
    const locked = await button.evaluate((el) => el.disabled || el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('data-loading'));
    const navigations = seen.navigations.length;
    const posts = seen.posts;
    const itemsAfterError = (await cartFetch(page, '/cart.js')).item_count;
    await page.unroute(ADD_PATH, reject);
    if (TARGETS[value]) held = await holdNavigation(page, TARGETS[value]);
    const response = page.waitForResponse((r) => ADD_PATH(new URL(r.url())), { timeout: 15000 });
    response.catch(() => {});
    await button.click({ timeout: 10000 });
    const retry = (await response).status();
    check429(retry, BASE + '/cart/add.js');
    await page.waitForTimeout(1500);
    const items = (await cartFetch(page, '/cart.js')).item_count;
    const checks = {
      posted422: status === 422 && posts === 1 && itemsAfterError === 0,
      noNavigation: navigations === 0 && failedState.url === before.url,
      noDialog: failedState.dialogs.length === 0,
      errorInStatus: region.text.includes(ERROR_TEXT) && region.role === 'status',
      unlocked: !locked && failedState.loading === 0,
      retryAdds: retry === 200 && items === 1,
      noPageError: seen.errors.length === 0,
    };
    report(Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL', 'AC-T03b-N4', width, label, {
      failedChecks: Object.keys(checks).filter((k) => !checks[k]),
      status, navigations, region: region.text, locked, retry, items,
      retryFirstNavigation: held?.urls[0] ? new URL(held.urls[0]).pathname : null, errors: seen.errors,
    });
  } catch (error) {
    if (/BLOCKED_429/.test(error.message)) throw error;
    report('ERR', 'AC-T03b-N4', width, label, { error: error.message.split('\n')[0] });
  } finally {
    seen?.stop();
    await held?.stop();
    await page.unroute(ADD_PATH, reject);
  }
};

const errorPart = async (page, width) => {
  for (const value of ['none', 'drawer', ...Object.keys(TARGETS)]) {
    for (const place of Object.keys(PLACE_PATH)) await errorCase(page, width, place, value);
  }
};

const bubblesMatch = (state, items) => state.bubbles.length > 0 && state.bubbles.every((n) => n === items);

// simulated restore: the navigation is held, so the button is still data-loading when pageshow persisted=true is dispatched
const simulatedShow = async (page, width, place) => {
  const label = `SIMULATED pageshow persisted=true page/${place}`;
  let held;
  try {
    await freshCart(page, PLACE_PATH[place]);
    await configure(page, 'page');
    const { button } = await PLACES[place](page);
    held = await holdNavigation(page, '/cart');
    const started = Date.now();
    await button.click({ timeout: 10000 });
    await held.first;
    await page.waitForTimeout(300);
    const loadingBefore = (await pageState(page)).loading;
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    const items = (await cartFetch(page, '/cart.js')).item_count;
    await page.waitForFunction((n) => [...document.querySelectorAll('[data-cart-count]')]
      .every((el) => !el.hidden && Number((el.textContent.match(/\d+/) || [NaN])[0]) === n), items, { timeout: 4000 }).catch(() => {});
    const after = await pageState(page);
    const elapsed = Date.now() - started;
    const ok = loadingBefore === 1 && after.loading === 0 && items === 1 && bubblesMatch(after, items) && elapsed < 8000;
    report(ok ? 'PASS' : 'FAIL', 'AC-T03b-N4', width, label, { loadingBefore, loadingAfter: after.loading, items, bubbles: after.bubbles, ms: elapsed });
  } catch (error) {
    if (/BLOCKED_429/.test(error.message)) throw error;
    report('ERR', 'AC-T03b-N4', width, label, { error: error.message.split('\n')[0] });
  } finally {
    await held?.stop();
  }
};

// Playwright disables BFCache in Chromium by default: both configs drop that switch
const KEEP = { ignoreDefaultArgs: ['--disable-back-forward-cache'] };
const BF_CONFIGS = { chromium: [KEEP, { ...KEEP, channel: 'chromium' }], webkit: [{}, { headless: false }] };

// real Back, no page.route on this browser; returns pageshow.persisted
const backCase = async (width, place, launchOptions) => {
  const label = `back ${browserName}/${place} ${JSON.stringify(launchOptions)}`;
  let browser;
  try {
    const opened = await openPreview({ path: '/', browserName, launchOptions, viewport: { width, height: 900 } });
    browser = opened.browser;
    const page = opened.page;
    await page.addInitScript(() => {
      window.qaShows = [];
      addEventListener('pageshow', (event) => window.qaShows.push(event.persisted));
    });
    await freshCart(page, PLACE_PATH[place]);
    await configure(page, 'page');
    const { button } = await PLACES[place](page);
    await button.click({ timeout: 10000 });
    await page.waitForURL((url) => url.pathname === '/cart', { timeout: 15000, waitUntil: 'load' });
    await page.goBack({ waitUntil: 'commit', timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => location.pathname !== '/cart' && document.readyState === 'complete' && window.qaShows?.length, null, { timeout: 15000 });
    await page.waitForTimeout(2000); // cart:refresh after a restore
    const shows = await page.evaluate(() => window.qaShows);
    const persisted = shows[shows.length - 1];
    const after = await pageState(page);
    const items = (await cartFetch(page, '/cart.js')).item_count;
    const notRestored = await page.evaluate(() => JSON.stringify(performance.getEntriesByType('navigation')[0]?.notRestoredReasons ?? null));
    const ok = after.loading === 0 && items === 1 && bubblesMatch(after, items);
    report(!ok ? 'FAIL' : persisted ? 'PASS' : 'SKIP', 'AC-T03b-N4', width, label, {
      persisted, shows, loading: after.loading, items, bubbles: after.bubbles, url: after.url,
      ...(persisted ? {} : { note: 'CHƯA KIỂM (persisted=false)', notRestored: notRestored.slice(0, 300) }),
    });
    await cartFetch(page, '/cart/clear.js', 'POST');
    return persisted;
  } catch (error) {
    if (/BLOCKED_429/.test(error.message)) throw error;
    report('ERR', 'AC-T03b-N4', width, label, { error: error.message.split('\n')[0] });
    return false;
  } finally {
    await browser?.close();
  }
};

const backPart = async (page, width) => {
  for (const place of Object.keys(PLACE_PATH)) await simulatedShow(page, width, place);
  for (const place of Object.keys(PLACE_PATH)) {
    let persisted = false;
    for (const config of BF_CONFIGS[browserName]) {
      if (!(persisted = await backCase(width, place, config))) continue;
      break;
    }
    if (!persisted) unmeasured = true;
  }
};

const n4 = async (page, width) => {
  await errorPart(page, width);
  await backPart(page, width);
};

// stay, leave, drawer, cart, cls: tên trong bảng AC
const MODES = { n1, n2, n3, p1, stay: n1, leave: n2, drawer: n2, cart: n3, cls: p1, n4, error: errorPart, back: backPart };

(async () => {
  if (!modes.length || modes.some((mode) => !MODES[mode])) {
    console.error('Chế độ chạy được: n1, n2, n3, n4 (error, back), p1');
    process.exit(2);
  }
  for (const width of widths) {
    const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height: width < 768 ? 812 : 900 } });
    try {
      // "leave,drawer" hoặc hai tên cùng trỏ một chế độ chỉ chạy một lần
      for (const run of new Set(modes.map((mode) => MODES[mode]))) await run(page, width);
    } finally {
      await cartFetch(page, '/cart/clear.js', 'POST').catch((error) => console.error('Không dọn được giỏ:', error.message));
      await browser.close();
    }
  }
  process.exit(failed ? 1 : unmeasured ? 2 : 0);
})().catch((error) => {
  console.error(error.message.split('\n')[0]);
  process.exit(2);
});
