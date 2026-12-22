/**
 * fix34-card.cjs — FIX-34 T03-N1/N2/N3 trên /collections/qa-test (thẻ sản phẩm dưới 48em).
 *
 * Chạy (từ tools/, theme dev bật):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/fix34-card.cjs <n1|n2|n3> [--capture]
 *   n1  quick view / lưới size: 0 phần tử hiện ở 375, 414, 767; 768, 1440 bằng mốc (qa/.state/fix34-card-base.json).
 *       --capture: ghi lại mốc 768/1440 (CHỈ trên code CHƯA sửa thẻ), điều kiện 768/1440 khi đó không được so.
 *       Rect so theo khung ảnh của thẻ (quyết định PASS/FAIL); độ lệch theo tọa độ trang in ở dòng INFO.
 *   n2  qa-one-image ở 375: góc nút giỏ 12px, chạm thêm giỏ + drawer, ép 422 -> dòng lỗi cách nút 8px. Xóa giỏ trước/sau.
 *   n3  "+N" của qa-over-250: 375 chạm/Enter sang trang sản phẩm; 1440 click/Enter mở quick view.
 * Env: ENGINE=chromium|firefox|webkit (mặc định chromium), SHOT_DIR (tùy chọn, ảnh n2/n1 375), STORE_PASSWORD khi phiên hết hạn.
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi công cụ (thiếu thẻ/phần tử fixture, thiếu mốc, 429, quá 100 s).
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, safeRequest } = require('./preview.cjs');

const ENGINE = process.env.ENGINE || 'chromium';
const SHOT_DIR = process.env.SHOT_DIR || '';
const PAGE_PATH = '/collections/qa-test';
const BASE_FILE = path.join(__dirname, '.state', 'fix34-card-base.json');
const MODE = process.argv[2];
const CAPTURE = process.argv.includes('--capture');
let browser = null;
let failures = 0;

const check = (ok, label, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} :: ${JSON.stringify(data)}`);
};
const info = (label, data) => console.log(`INFO ${label} :: ${JSON.stringify(data)}`);
const near = (value, target, tolerance) => Math.abs(value - target) <= tolerance;
const round = (n) => Math.round(n * 100) / 100;

async function open(width) {
  const isTouch = width < 768;
  const contextOptions = { hasTouch: isTouch };
  if (isTouch && ENGINE !== 'firefox') contextOptions.isMobile = true;
  const opened = await openPreview({ path: PAGE_PATH, browserName: ENGINE, viewport: { width, height: 850 }, contextOptions });
  browser = opened.browser;
  if (opened.status >= 400) throw new Error(`HTTP ${opened.status} ${opened.page.url()}`);
  await settle(opened.page);
  return opened;
}

async function close() {
  if (browser) await browser.close().catch(() => {});
  browser = null;
}

async function card(page, handle) {
  const link = `.product-card__title[href*="/products/${handle}"]`;
  const locator = page.locator('[data-product-card]').filter({ has: page.locator(link) }).first();
  await locator.waitFor({ state: 'attached', timeout: 10000 }).catch(async () => {
    const cards = await page.locator('[data-product-card]').count();
    throw new Error(`Không thấy thẻ ${handle}: url ${page.url()}, title "${await page.title()}", số thẻ ${cards}`);
  });
  // Sau khi đổi swatch href đổi nhưng vẫn chứa handle; gắn dấu để locator ổn định.
  await locator.evaluate((el, h) => el.setAttribute('data-qa-card', h), handle);
  return page.locator(`[data-qa-card="${handle}"]`);
}

async function chooseSecondColor(page, handle, isTouch) {
  const target = await card(page, handle);
  const radios = target.locator('.product-card__swatch-input');
  if ((await radios.count()) < 2) throw new Error(`${handle} có ít hơn 2 swatch`);
  const radio = radios.nth(1);
  const label = target.locator(`label[for="${await radio.getAttribute('id')}"]`);
  await label.scrollIntoViewIfNeeded();
  if (isTouch) await label.tap(); else await label.click();
  if (!(await radio.isChecked())) throw new Error(`${handle}: chọn màu 2 không thành công`);
  await settle(page);
  return { name: await radio.getAttribute('value'), url: await radio.getAttribute('data-swatch-url') };
}

/* ---------- n1 ---------- */
const readCards = (page) => page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((el) => {
  const media = el.querySelector('.product-card__media').getBoundingClientRect();
  const href = el.querySelector('.product-card__title').getAttribute('href');
  const rects = (selector) => [...el.querySelectorAll(selector)].map((node) => {
    const r = node.getBoundingClientRect();
    return {
      rel: [r.x - media.x, r.y - media.y, r.width, r.height],
      abs: [r.x + window.scrollX, r.y + window.scrollY, r.width, r.height],
    };
  });
  return {
    handle: href.split('/products/')[1].split('?')[0],
    quickView: rects('.product-card__icon--quick-view'),
    sizes: rects('.product-card__sizes'),
  };
}));

const visibleCount = (cards, key) => cards.reduce((sum, c) => sum + c[key].filter((r) => r.rel[2] > 0 && r.rel[3] > 0).length, 0);

function checkHidden(width, state, cards) {
  const count = { cards: cards.length, quickView: visibleCount(cards, 'quickView'), sizes: visibleCount(cards, 'sizes') };
  const where = cards.filter((c) => [...c.quickView, ...c.sizes].some((r) => r.rel[2] > 0 && r.rel[3] > 0)).map((c) => c.handle);
  check(cards.length > 0 && count.quickView === 0 && count.sizes === 0, `n1 ${width} ${state}: 0 quick view / lưới size hiện`, { ...count, where });
}

function compareBase(width, state, cards, base) {
  const diffs = [];
  let maxAbs = 0;
  if (cards.map((c) => c.handle).join() !== base.map((c) => c.handle).join()) diffs.push('danh sách thẻ khác mốc');
  cards.forEach((c, i) => {
    for (const key of ['quickView', 'sizes']) {
      const before = base[i]?.[key] || [];
      if (before.length !== c[key].length) { diffs.push(`${c.handle}.${key} số ${before.length}->${c[key].length}`); continue; }
      c[key].forEach((r, j) => r.rel.forEach((value, k) => {
        maxAbs = Math.max(maxAbs, Math.abs(r.abs[k] - before[j].abs[k]));
        if (!near(value, before[j].rel[k], 0.5)) diffs.push(`${c.handle}.${key}[${j}].${'xywh'[k]} ${round(before[j].rel[k])}->${round(value)}`);
      }));
    }
  });
  const count = {
    cards: cards.length,
    quickView: cards.reduce((s, c) => s + c.quickView.length, 0),
    sizes: cards.reduce((s, c) => s + c.sizes.length, 0),
    visibleQuickView: visibleCount(cards, 'quickView'),
    visibleSizes: visibleCount(cards, 'sizes'),
  };
  check(cards.length > 0 && !diffs.length, `n1 ${width} ${state}: bằng mốc (rect theo khung ảnh, ±0,5)`, { ...count, diffs: diffs.slice(0, 6), diffTotal: diffs.length });
  info(`n1 ${width} ${state}: lệch lớn nhất theo tọa độ trang (px)`, round(maxAbs));
}

async function n1() {
  let base = {};
  if (!CAPTURE) {
    if (!fs.existsSync(BASE_FILE)) throw new Error(`Thiếu mốc ${BASE_FILE} (chạy n1 --capture trên code chưa sửa)`);
    base = JSON.parse(fs.readFileSync(BASE_FILE, 'utf8'));
  }
  const captured = { capturedAt: new Date().toISOString(), engine: ENGINE, path: PAGE_PATH };
  for (const width of [375, 414, 767, 768, 1440]) {
    const { page } = await open(width);
    const isMobile = width < 768;
    for (const state of ['đầu', 'màu2']) {
      if (state === 'màu2') await chooseSecondColor(page, 'qa-ten-sizes', isMobile);
      // Đưa chuột ra ngoài lưới để :hover không làm dịch icon.
      if (!isMobile) await page.mouse.move(0, 0);
      await settle(page);
      const cards = await readCards(page);
      const key = `${width}-${state}`;
      if (isMobile) checkHidden(width, state, cards);
      else if (CAPTURE) {
        captured[key] = cards;
        info(`n1 ${key} ghi mốc`, { cards: cards.length, visibleQuickView: visibleCount(cards, 'quickView'), visibleSizes: visibleCount(cards, 'sizes') });
      } else {
        if (!base[key]) throw new Error(`Mốc thiếu khóa ${key}`);
        compareBase(width, state, cards, base[key]);
      }
      if (SHOT_DIR && width === 375) await page.screenshot({ path: path.join(SHOT_DIR, `fix34-card-n1-375-${state === 'đầu' ? 'start' : 'color2'}.png`), fullPage: true });
    }
    await close();
  }
  if (CAPTURE) {
    fs.mkdirSync(path.dirname(BASE_FILE), { recursive: true });
    fs.writeFileSync(BASE_FILE, JSON.stringify(captured, null, 1));
    info('n1 đã ghi mốc', BASE_FILE);
  }
}

/* ---------- n2 ---------- */
async function n2() {
  const { page, context } = await open(375);
  const origin = new URL(page.url()).origin;
  const clearCart = () => safeRequest(context.request, 'post', `${origin}/cart/clear.js`);
  const itemCount = async () => (await (await safeRequest(context.request, 'get', `${origin}/cart.js`)).json()).item_count;
  const load = async () => {
    await safeGoto(page, origin + PAGE_PATH, { waitUntil: 'load' });
    const target = await card(page, 'qa-one-image');
    const button = target.locator('.product-card__icon--add');
    if ((await button.count()) !== 1) throw new Error('qa-one-image không có nút .product-card__icon--add');
    await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    return { target, button };
  };

  try {
    await clearCart();
    let { target, button } = await load();
    const media = await target.locator('.product-card__media').boundingBox();
    const box = await button.boundingBox();
    if (!media || !box) throw new Error('Nút giỏ hoặc khung ảnh không có box');
    const right = round(media.x + media.width - (box.x + box.width));
    const bottom = round(media.y + media.height - (box.y + box.height));
    info('n2 375 nút giỏ', { size: [box.width, box.height], iconsOpacity: await target.locator('.product-card__icons').evaluate((el) => getComputedStyle(el).opacity) });
    check(near(right, 12, 0.5), 'n2 375 mép phải nút cách mép phải ảnh 12±0,5', { right });
    check(near(bottom, 12, 0.5), 'n2 375 mép dưới nút cách mép dưới ảnh 12±0,5', { bottom });

    const before = await itemCount();
    await button.tap();
    await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 10000 }).catch(() => {});
    const drawerOpen = (await page.locator('cart-drawer dialog[open]').count()) === 1;
    const after = await itemCount();
    check(after === before + 1, 'n2 375 chạm nút: item_count +1', { before, after });
    check(drawerOpen, 'n2 375 chạm nút: drawer mở', { drawerOpen });

    await clearCart();
    ({ target, button } = await load());
    let forced = 0;
    await page.route('**/cart/add.js', (route) => {
      forced += 1;
      return route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA forced 422 error' }) });
    });
    await button.tap();
    const status = target.locator('.product-card__action[data-error] .product-card__status');
    await status.waitFor({ timeout: 10000 }).catch(() => {});
    await settle(page);
    const shown = (await status.count()) === 1 ? await status.boundingBox() : null;
    const text = shown ? (await status.textContent()).trim() : '';
    check(forced === 1 && !!shown && shown.height > 1 && text === 'QA forced 422 error', 'n2 375 ép 422: dòng lỗi hiện', { forced, text, box: shown && [round(shown.width), round(shown.height)] });
    if (shown) {
      const now = await button.boundingBox();
      const gap = round(now.y - (shown.y + shown.height));
      check(near(gap, 8, 1), 'n2 375 dòng lỗi cách nút giỏ 8±1', { gap });
    } else {
      check(false, 'n2 375 dòng lỗi cách nút giỏ 8±1', 'không có dòng lỗi để đo');
    }
    if (SHOT_DIR) await target.screenshot({ path: path.join(SHOT_DIR, 'fix34-card-n2-error.png') });
  } finally {
    await clearCart();
    info('n2 dọn giỏ, item_count', await itemCount());
  }
}

/* ---------- n3 ---------- */
const HANDLE = 'qa-over-250';

async function n3Flow(opened, { width, action, pickColor, requests }) {
  const { page } = opened;
  const origin = new URL(page.url()).origin;
  const label = `n3 ${width} ${action}${pickColor ? ' màu2' : ''}`;
  requests.hits = [];
  requests.left = false;
  await safeGoto(page, origin + PAGE_PATH, { waitUntil: 'load' });
  await settle(page);
  if (!(await page.locator('[data-quick-view-root][data-quick-view-src]').count())) throw new Error('Trang không có [data-quick-view-root]');
  const color = pickColor ? await chooseSecondColor(page, HANDLE, width < 768) : null;
  const link = (await card(page, HANDLE)).locator('a.product-card__swatch-more');
  if ((await link.count()) !== 1) throw new Error(`${HANDLE} không có link "+N"`);
  await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await settle(page);
  const startUrl = page.url();

  if (action === 'Enter') {
    await link.focus();
    await page.waitForLoadState('networkidle');
    await page.keyboard.press('Enter');
  } else if (action === 'chạm') await link.tap();
  else await link.click();

  await Promise.race([
    page.waitForURL((u) => u.pathname.includes('/products/'), { timeout: 10000 }),
    page.locator('dialog[open]').first().waitFor({ timeout: 10000 }),
  ]).catch(() => {});
  await page.waitForLoadState('load');
  await settle(page);

  const url = new URL(page.url());
  const dialogs = await page.locator('dialog[open]').count();
  if (width < 768) {
    const variant = color ? new URL(color.url, origin).searchParams.get('variant') : null;
    if (color && !variant) throw new Error(`Màu 2 (${color.name}) không có variant= trong data-swatch-url`);
    check(url.pathname === `/products/${HANDLE}`, `${label}: URL /products/${HANDLE}`, { url: url.pathname + url.search });
    if (color) check(url.searchParams.get('variant') === variant, `${label}: variant= của màu 2`, { color: color.name, want: variant, got: url.searchParams.get('variant') });
    check(dialogs === 0, `${label}: 0 dialog[open]`, { dialogs });
    check(requests.hits.length === 0, `${label}: 0 request quick-view.js`, { requests: requests.hits.length });
  } else {
    check(dialogs === 1, `${label}: 1 dialog[open]`, { dialogs });
    check(page.url() === startUrl, `${label}: URL không đổi`, { before: new URL(startUrl).pathname, after: url.pathname + url.search });
    info(`${label}: request quick-view.js`, requests.hits.length);
  }
}

async function n3() {
  for (const width of [375, 1440]) {
    const opened = await open(width);
    const requests = { hits: [], left: false };
    opened.context.on('request', (r) => {
      const { pathname } = new URL(r.url());
      if (r.isNavigationRequest() && pathname.includes('/products/')) requests.left = true;
      if (!requests.left && pathname.endsWith('/quick-view.js')) requests.hits.push(pathname);
    });
    const actions = width < 768 ? ['chạm', 'Enter'] : ['click', 'Enter'];
    for (const action of actions) {
      for (const pickColor of width < 768 ? [false, true] : [false]) {
        await n3Flow(opened, { width, action, pickColor, requests });
      }
    }
    await close();
  }
}

const watchdog = setTimeout(async () => {
  console.error('TOOL-ERROR quá 100 s');
  await close();
  process.exit(2);
}, 100000);

(async () => {
  try {
    const run = { n1, n2, n3 }[MODE];
    if (!run) throw new Error('Cách chạy: node qa/fix34-card.cjs <n1|n2|n3> [--capture]');
    await run();
    console.log(`RESULT ${failures ? 'FAIL' : 'PASS'} ${MODE} (${ENGINE}), số điều kiện trượt: ${failures}`);
    process.exitCode = failures ? 1 : 0;
  } catch (e) {
    console.error(`TOOL-ERROR ${e.message.split('\n')[0]}`);
    process.exitCode = 2;
  } finally {
    clearTimeout(watchdog);
    await close();
  }
})();
