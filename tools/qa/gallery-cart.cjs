/**
 * gallery-cart.cjs: PRD-37 Task.10 (10-N4): thêm một sản phẩm trong HỘP XEM BỘ của shoppable-gallery (look-view.js,
 * cột sản phẩm lấy từ section quick-view) trên section .s-shoppable-gallery đầu tiên. Kiểm /cart.js đúng biến thể và
 * số lượng, ngăn giỏ mở, số trên icon giỏ, hộp đóng, focus về ảnh đã bấm.
 *
 * Chạy (từ gốc repo):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node tools/qa/gallery-cart.cjs <chromium|firefox|webkit> <375|1440> <ca,ca,... | n2 | n3>
 *   WebKit: QA_BASE=https://127.0.0.1:9242. 375 = isMobile + chạm (Firefox: chỉ bề rộng, bấm chuột).
 *   Trang: QA_PATH (mặc định /?view=qa-home-h3-gallery; bản demo: QA_PATH=/ và PREVIEW_THEME_ID, bỏ QA_BASE).
 * Ca n2: add (ngăn giỏ, chuột/chạm; chọn ảnh nhỏ thứ hai và biến thể khác) · addkey (chỉ bàn phím) · none (kiểu none)
 *        · err (500 giả lập) · ids (0 id trùng trước và sau khi mở)
 * Ca n3: nojs (tắt JS: link của từng bộ tới đúng trang) · nomodule (chặn look-view.js: bấm ảnh tới trang sản phẩm)
 * Env: OUT=<thư mục> ảnh chụp.
 * Thoát: 0 PASS hết, 1 có FAIL, 2 lỗi môi trường. Tự dọn giỏ trước mỗi ca và khi xong. Không đi tới thanh toán.
 */
const { openPreview, settle, safeGoto, safeRequest, check429 } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '1440', caseArg = 'n2'] = process.argv.slice(2);
const width = Number(widthArg);
const GROUPS = { n2: 'add,addkey,none,err,ids', n3: 'nojs,nomodule' };
const names = caseArg.split(',').flatMap((c) => (GROUPS[c] || c).split(','));
const PATH = process.env.QA_PATH || '/?view=qa-home-h3-gallery';
const DELAY_MS = 1500;
const isTouch = width < 768 && engine !== 'firefox';
const contextOptions = { viewport: { width, height: width < 768 ? 812 : 900 }, ...(isTouch ? { isMobile: true, hasTouch: true } : {}) };

let page;
let home = '';
let failures = 0;
const net = { delay: 0, fail: false, hits: 0, posts: 0, blocked: 0, pageErrors: [], consoleErrors: [], bad: [] };
const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${width} ${name} ${JSON.stringify(data)}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const press = (locator) => (isTouch ? locator.tap() : locator.click());
const shot = (name) => process.env.OUT && page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${width}.png` });

async function call(url, method = 'get') {
  const res = await safeRequest(page.context().request, method, new URL(url, home).href);
  if (res.status() !== 200) throw new Error(`HTTP ${method} ${url} -> ${res.status()}`);
  return res.json();
}
const cart = async () => (await call('/cart.js')).items.map((i) => `${i.variant_id}x${i.quantity}`).sort();
const iconCount = () => page.evaluate(() => Number((document.querySelector('[data-cart-count] [aria-hidden]') || document.querySelector('[data-cart-count]'))?.textContent.replace(/\D/g, '') || 0)); // chỉ đọc số nhìn thấy, bỏ câu ẩn "3 items"

const gallery = () => page.locator('.s-shoppable-gallery').first();
const openers = () => gallery().locator('[data-look-open]');
const dialog = () => gallery().locator('dialog').first();
const content = () => dialog().locator('[data-look-product-content]');
const addButton = () => content().locator('[name="add"]').first();
const status = async () => (await dialog().locator('[data-look-status]').textContent()).trim();
const isOpen = () => dialog().evaluate((d) => d.open);
const drawerOpen = () => page.evaluate(() => !!document.querySelector('cart-drawer dialog')?.open);
const variantId = () => content().locator('[name="id"]:not([disabled])').first().inputValue();
const waitProduct = async () => {
  await addButton().waitFor({ timeout: 15000 });
  await settle(page);
};

async function fresh(afterAdd = 'drawer', { needsScript = true } = {}) {
  Object.assign(net, { delay: 0, fail: false });
  await call('/cart/clear.js', 'post');
  await safeGoto(page, home, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('PASSWORD ' + page.url());
  if ((await cart()).length) throw new Error('cart not empty');
  if (needsScript) {
    await page.waitForFunction(() => document.querySelector('.s-shoppable-gallery [data-look-open][role="button"]'), null, { timeout: 15000 });
    await page.evaluate((v) => { const d = document.querySelector('cart-drawer'); if (d) d.dataset.afterAdd = v; }, afterAdd);
  }
  Object.assign(net, { hits: 0, posts: 0 });
  await settle(page);
}

/** Bộ có nhiều sản phẩm nhất (để đổi ảnh nhỏ). */
const richest = () => openers().evaluateAll((links) => {
  const counts = links.map((a) => Number(a.querySelector('.b-gallery-image__count')?.textContent) || 0);
  return counts.indexOf(Math.max(...counts));
});

/** Mở bộ, chọn ảnh nhỏ thứ hai (nếu có) và một biến thể khác (nếu có). */
async function openAndChoose(isKeyboard = false) {
  const opener = openers().nth(await richest());
  await opener.scrollIntoViewIfNeeded();
  if (isKeyboard) {
    await opener.focus();
    await page.keyboard.press('Enter');
  } else await press(opener);
  await page.waitForFunction((d) => d.open, await dialog().elementHandle(), { timeout: 8000 });
  await waitProduct();
  const thumbs = dialog().locator('[data-look-product]');
  let product = 'duy nhất';
  if ((await thumbs.count()) > 1) {
    const before = await variantId();
    if (isKeyboard) {
      await thumbs.nth(1).focus();
      await page.keyboard.press('Enter');
    } else await press(thumbs.nth(1));
    await page.waitForFunction((old) => {
      const field = document.querySelector('.s-shoppable-gallery dialog [data-look-product-content] [name="add"]')?.form?.elements.id;
      return field && field.value !== old;
    }, before, { timeout: 15000 });
    await settle(page);
    product = await thumbs.nth(1).getAttribute('aria-label');
  }
  const first = await variantId();
  const picked = await content().evaluate((box) => {
    const radio = [...box.querySelectorAll('input[type="radio"]:not(:checked):not(:disabled)')].find((r) => r.labels.length && !r.classList.contains('is-unavailable'));
    if (radio) return { label: radio.id };
    const select = box.querySelector('select');
    const option = select && [...select.options].find((o) => !o.disabled && o.value !== select.value);
    return option ? { value: option.value } : null;
  });
  if (picked?.label) await press(content().locator(`label[for="${picked.label}"]`));
  else if (picked) await content().locator('select').first().selectOption(picked.value);
  if (picked) {
    await page.waitForFunction((old) => document.querySelector('.s-shoppable-gallery dialog [data-look-product-content] [name="add"]')?.form?.elements.id.value !== old, first, { timeout: 8000 }).catch(() => {});
    await waitProduct();
  }
  const id = await variantId();
  return { opener, product, variant: id, changedVariant: id !== first };
}

async function drawerCase(name, isKeyboard = false) {
  await fresh('drawer');
  const { opener, ...choice } = await openAndChoose(isKeyboard);
  const expected = [`${choice.variant}x1`];
  if (isKeyboard) {
    await addButton().focus();
    await page.keyboard.press('Enter');
  } else await press(addButton());
  await page.waitForFunction(() => document.querySelector('cart-drawer dialog').open, null, { timeout: 15000 });
  await settle(page);
  const lookOpen = await isOpen();
  await shot(name);
  const [got, count] = [await cart(), await iconCount()];
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('cart-drawer dialog').open);
  await settle(page);
  const isBack = await opener.evaluate((e) => e === document.activeElement);
  const focus = await page.evaluate(() => document.activeElement.tagName);
  const isKnown = engine === 'webkit' && !isKeyboard && focus === 'MAIN';
  report(same(got, expected) && !lookOpen && net.posts === 1 && count === 1 && (isBack || isKnown), name,
    { ...choice, got, expected, lookOpen, posts: net.posts, iconCount: count, focusBackOnLook: isBack, focus, ...(isKnown ? { KNOWN: 'cart-drawer.js' } : {}) });
}

const CASES = {
  add: () => drawerCase('add'),
  addkey: () => drawerCase('addkey', true),

  async none() {
    await fresh('none');
    const { variant } = await openAndChoose();
    await press(addButton());
    await page.waitForFunction(async () => (await (await fetch('/cart.js')).json()).item_count > 0, null, { timeout: 15000, polling: 500 });
    await settle(page);
    const [got, count, said, lookOpen, opened] = [await cart(), await iconCount(), await status(), await isOpen(), await drawerOpen()];
    await shot('none');
    report(same(got, [`${variant}x1`]) && !opened && count === 1 && net.posts === 1, 'none', { got, expected: `${variant}x1`, drawerOpen: opened, lookOpen, status: said, iconCount: count, posts: net.posts });
  },

  async err() {
    await fresh('drawer');
    await openAndChoose();
    Object.assign(net, { delay: DELAY_MS, fail: true });
    await press(addButton());
    await page.waitForFunction(() => document.querySelector('.s-shoppable-gallery dialog [name="add"][data-loading]'), null, { timeout: 5000 });
    await page.waitForFunction(() => !document.querySelector('.s-shoppable-gallery dialog [name="add"][data-loading]'), null, { timeout: 15000 });
    await settle(page);
    const [got, said, lookOpen, opened] = [await cart(), await status(), await isOpen(), await drawerOpen()];
    await shot('err');
    report(net.hits === 1 && !got.length && lookOpen && !opened && said !== '', 'err', { routeHits: net.hits, status: said, lookOpen, drawerOpen: opened, cart: got });
  },

  async ids() {
    await fresh();
    const duplicates = () => page.evaluate(() => {
      const count = {};
      document.querySelectorAll('[id]').forEach((e) => { const id = e.getAttribute('id'); count[id] = (count[id] || 0) + 1; });
      return Object.keys(count).filter((id) => count[id] > 1);
    });
    const before = await duplicates();
    await openAndChoose();
    const open = await duplicates();
    report(!before.length && !open.length, 'ids', { before, open });
  },

  async nojs() {
    await fresh('drawer', { needsScript: false });
    const links = await gallery().locator('[data-look-open], .b-gallery-image__product').evaluateAll((as) => [...new Set(as.filter((a) => a.getClientRects().length).map((a) => new URL(a.href).pathname))]);
    await shot('nojs');
    const arrived = [];
    for (const href of links) {
      await safeGoto(page, home, { waitUntil: 'load' });
      await press(gallery().locator(`a[href$="${href}"]:visible`).first());
      await page.waitForURL((u) => u.pathname === href, { timeout: 15000, waitUntil: 'commit' }).catch(() => {});
      arrived.push({ href, ok: new URL(page.url()).pathname === href });
    }
    report(links.length > 0 && arrived.every((a) => a.ok), 'nojs', { arrived });
  },

  async nomodule() {
    await fresh();
    const opener = openers().first();
    const href = new URL(await opener.getAttribute('href'), home).pathname;
    await press(opener);
    await page.waitForURL((u) => u.pathname === href, { timeout: 25000 }).catch(() => {});
    report(net.blocked > 0 && new URL(page.url()).pathname === href, 'nomodule', { blockedRequests: net.blocked, expected: href, landed: new URL(page.url()).pathname });
  },
};

function watch(name) {
  page.on('pageerror', (e) => net.pageErrors.push(`${name}: ${e.message.slice(0, 160)}`));
  page.on('console', (m) => { if (m.type() === 'error') net.consoleErrors.push(`${name}: ${m.text().slice(0, 160)}`); });
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/cart/add')) net.posts += 1; });
  page.on('response', (r) => {
    if (r.status() < 400) return;
    net.bad.push(`${name}: ${r.status()} ${r.url().slice(0, 110)}`);
    try { check429(r.status(), r.url()); } catch (e) { console.error(e.message); }
  });
}

async function setRoutes(name) {
  await page.route(/\/cart\/add(\.js)?(\?|$)/, async (route) => {
    net.hits += 1;
    const { delay, fail } = net;
    if (delay) await new Promise((r) => setTimeout(r, delay));
    await (fail ? route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }) : route.continue());
  });
  if (name === 'nomodule') await page.route(/\/look-view\.js/, (route) => { net.blocked += 1; return route.abort(); });
}

(async () => {
  const unknown = names.filter((n) => !CASES[n]);
  if (unknown.length) throw new Error('ca không có: ' + unknown.join());
  const first = await openPreview({ path: PATH, browserName: engine, contextOptions });
  home = first.page.url();
  const storageState = await first.context.storageState();
  try {
    for (const name of names) {
      const own = await first.browser.newContext({ ...contextOptions, storageState, ignoreHTTPSErrors: true, javaScriptEnabled: name !== 'nojs' });
      await own.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('newsletter-popup').forEach((n) => n.remove())));
      page = await own.newPage();
      page.setDefaultTimeout(15000);
      net.blocked = 0;
      watch(name);
      await setRoutes(name);
      try { await CASES[name](); } catch (e) {
        if (/429|PASSWORD|net::|not empty|HTTP /.test(e.message)) throw e;
        report(false, name, { error: e.message.slice(0, 300) });
        await shot(`${name}-fail`);
      }
      await call('/cart/clear.js', 'post');
      console.log(`INFO cart sau dọn: ${(await cart()).length} dòng`);
      await own.close();
    }
  } finally {
    console.log('pageerror', JSON.stringify(net.pageErrors), 'console', JSON.stringify([...new Set(net.consoleErrors)]), 'http>=400', JSON.stringify([...new Set(net.bad)]));
    await first.browser.close();
  }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message.slice(0, 400)); process.exit(2); });
