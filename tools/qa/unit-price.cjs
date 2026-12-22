/**
 * unit-price.cjs — FIX-37: dòng giá theo đơn vị (.unit-price), docs/tasks/unit-price.md AC N1-N4. Chromium 1440x900.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/unit-price.cjs <ca> [thư mục ảnh]
 *   places  = N1: qa-unit-price 500 ml, đúng 1 dòng ở 7 nơi (giỏ 2 cái, seed một add.js, dọn sau khi đo); kiểm luôn N3 (giá + dòng của thẻ)
 *   control = N4: qa-action, 0 dòng ở 7 nơi (đếm trong khối sản phẩm)
 *   switch  = N2: 1 L -> Sample -> 500 ml ở trang + thanh dính + quick view, ghi lỗi console
 *   card    = N3: chỉ đọc thẻ ở /collections/qa-test
 * Mã thoát 0 = mọi dòng PASS. Nơi template mặc định không có (quick view, thanh dính) thì tự chuyển sang view QA và in ra URL đã dùng.
 */
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');

const [mode = 'places', shots = '.'] = process.argv.slice(2);
const IS_CONTROL = mode === 'control';
const HANDLE = IS_CONTROL ? 'qa-action' : 'qa-unit-price';
const VARIANT_500 = 68913452056872;
const EXPECTED = '24.000₫/100ml';
const DLG = '[data-quick-view-root] dialog';
const LINK = `a[href*="/products/${HANDLE}"]`;
let failed = 0;
const errors = [];

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const url = (p) => STORE + p;

/** Đếm .unit-price trong khối (locator) và lấy chuỗi nhìn thấy (bỏ nhãn visually-hidden). */
async function read(block) {
  const blocks = await block.count();
  if (!blocks) return { blocks, n: 0, text: [] };
  const rows = await block.first().evaluate((el) => Array.from(el.querySelectorAll('.unit-price'), (u) => {
    const c = u.cloneNode(true);
    c.querySelectorAll('.visually-hidden').forEach((h) => h.remove());
    return { text: c.textContent.replace(/\s+/g, ''), shown: u.getClientRects().length > 0 };
  }));
  return { blocks, n: rows.length, text: rows.map((r) => r.text + (r.shown ? '' : ' (ẩn)')) };
}

function report(place, r, expected) {
  const ok = r.blocks > 0 && (expected === null ? r.n === 0 : r.n === 1 && r.text[0] === expected);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${place} | khối=${r.blocks} dòng=${r.n} ${JSON.stringify(r.text)}`);
}

const shot = (locator, name) => locator.first().screenshot({ path: `${shots}/up-${mode}-${name}.png` }).catch((e) => console.log('ảnh lỗi ' + name + ': ' + e.message.split('\n')[0]));

const go = async (page, path) => {
  await safeGoto(page, url(path), { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password: ' + path);
};

/** Chọn giá trị option trong phạm vi rồi chờ vùng thay xong. */
async function choose(page, scope, value) {
  // value của radio là id của option value nên chọn theo chữ trên label
  const label = page.locator(scope + ' label[for]').filter({ hasText: new RegExp('^\\s*' + value + '\\b') }).first();
  await label.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const done = page.waitForResponse((r) => /option_values=|[?&]variant=|section_id=/.test(r.url()), { timeout: 8000 }).catch(() => null);
  await label.click();
  await done;
  await page.waitForFunction((s) => {
    const root = document.querySelector(s);
    return root && !root.querySelector('[aria-busy="true"]') && !root.closest('[aria-busy="true"]');
  }, scope, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  await settle(page, scope);
}

async function openCollection(page) {
  await go(page, '/collections/qa-test');
  let path = '/collections/qa-test';
  if (!(await page.locator(`.product-card:has(${LINK})`).count())) {
    path = '/collections/all';
    await go(page, path);
  }
  return path;
}

async function openQuickView(page) {
  let path = await openCollection(page);
  let button = page.locator(`.product-card:has(${LINK}) [data-quick-view]`);
  if (!(await button.count())) {
    path += '?view=qa-quick-view';
    await go(page, path);
    button = page.locator(`.product-card:has(${LINK}) [data-quick-view]`);
  }
  await button.first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await button.first().focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector(`${DLG}[open] [data-product-region], ${DLG}[open] .product-price`, { timeout: 10000 });
  await settle(page, DLG);
  console.log('  quick view mở từ ' + path);
}

async function openProduct(page, query) {
  let path = `/products/${HANDLE}${query}`;
  await go(page, path);
  if (!(await page.locator('sticky-buy').count())) {
    console.log('  template mặc định không có sticky-buy; khối giá mặc định đo trước, thanh dính đo ở ?view=qa-action');
    return { path, sticky: false };
  }
  return { path, sticky: true };
}

async function showSticky(page) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await page.mouse.wheel(0, 200);
  await page.waitForSelector('sticky-buy[data-visible]', { timeout: 8000 }).catch(() => console.log('  sticky-buy không có data-visible'));
  await settle(page, 'sticky-buy');
}

const card = (page) => page.locator(`main .product-card:has(${LINK})`);
const infoBlock = (page) => page.locator('main [data-product-region="info"]:has(.product-price)');

async function checkCard(page, expected) {
  const path = await openCollection(page);
  const r = await read(card(page));
  report(`(iv) thẻ ${path}`, r, expected);
  if (r.blocks) {
    const price = await card(page).first().locator('.product-card__price').innerText().catch(() => '(không có .product-card__price)');
    console.log('  giá + dòng trên thẻ: ' + clean(price));
    await card(page).first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    await shot(card(page), 'card');
  }
}

async function runPlaces(page, context) {
  const expected = IS_CONTROL ? null : EXPECTED;
  const product = await (await safeRequest(context.request, 'get', url(`/products/${HANDLE}.js`))).json();
  const variant = IS_CONTROL ? product.variants.find((v) => v.available).id : VARIANT_500;
  console.log(`sản phẩm ${HANDLE}, variant ${variant}`);

  const opened = await openProduct(page, `?variant=${variant}`);
  report(`(i) trang ${opened.path}`, await read(infoBlock(page)), expected);
  await shot(page.locator('main'), 'page');
  if (!opened.sticky) await go(page, `/products/${HANDLE}?view=qa-action&variant=${variant}`);
  await showSticky(page);
  report(`(iii) thanh dính ${opened.sticky ? opened.path : '?view=qa-action'}`, await read(page.locator('sticky-buy')), expected);
  await shot(page.locator('sticky-buy .sticky-buy__bar'), 'sticky');

  await openQuickView(page);
  if (!IS_CONTROL) await choose(page, DLG, '500 ml');
  report('(ii) quick view', await read(page.locator(DLG)), expected);
  await shot(page.locator(DLG), 'quickview');

  await checkCard(page, expected);

  await go(page, '/');
  await page.locator('[data-search-drawer-trigger]:visible').first().click();
  await page.locator('#SearchDrawer-Input').click();
  await page.keyboard.type(IS_CONTROL ? 'qa action' : 'unit price');
  const drawerCard = page.locator(`#SearchDrawer-Results li:has(${LINK})`);
  await drawerCard.first().waitFor({ timeout: 10000 }).catch(() => {});
  await settle(page);
  report('(v-a) search drawer', await read(drawerCard), expected);
  await shot(page.locator('search-drawer dialog'), 'searchdrawer');

  await go(page, `/search?q=${HANDLE}`);
  const results = page.locator(`main :is(.product-card, .search-result-card):has(${LINK})`);
  report(`(v-b) /search?q=${HANDLE}`, await read(results), expected);

  try {
    await safeRequest(context.request, 'post', url('/cart/clear.js'));
    const add = await safeRequest(context.request, 'post', url('/cart/add.js'), { data: { items: [{ id: variant, quantity: 2 }] } });
    console.log('  add.js ' + add.status());
    await go(page, '/');
    await page.locator('[data-cart-drawer-trigger]:visible').first().click();
    await page.waitForSelector('cart-drawer dialog[open], dialog[open] .cart-line-item', { timeout: 10000 });
    await settle(page);
    const line = (root) => page.locator(`${root} .cart-line-item:has(${LINK})`);
    report('(vi) cart drawer', await read(line('cart-drawer')), expected);
    await shot(page.locator('cart-drawer dialog'), 'cartdrawer');
    await go(page, '/cart');
    report('(vii) /cart', await read(page.locator(`main li:has(${LINK}), main tr:has(${LINK})`)), expected);
    await shot(page.locator('main'), 'cart');
  } finally {
    const cleared = await safeRequest(context.request, 'post', url('/cart/clear.js'));
    console.log('  dọn giỏ clear.js ' + cleared.status());
  }
}

async function runSwitch(page) {
  const steps = [['1 L', '200.000₫/L'], ['Sample', null], ['500 ml', EXPECTED]];
  const opened = await openProduct(page, `?variant=${VARIANT_500}`);
  for (const [value, expected] of steps) {
    await choose(page, 'main', value);
    report(`trang ${value}`, await read(infoBlock(page)), expected);
  }
  if (!opened.sticky) await go(page, `/products/${HANDLE}?view=qa-action&variant=${VARIANT_500}`);
  for (const [value, expected] of steps) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await choose(page, 'main', value);
    await showSticky(page);
    report(`thanh dính ${value}`, await read(page.locator('sticky-buy')), expected);
  }
  await openQuickView(page);
  for (const [value, expected] of steps) {
    await choose(page, DLG, value);
    report(`quick view ${value}`, await read(page.locator(DLG)), expected);
  }
}

(async () => {
  const { browser, context, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message + ' @ ' + page.url()));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console ${m.text().slice(0, 160)} @ ${m.location().url}`); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url().slice(0, 160)}`); });
  try {
    if (mode === 'switch') await runSwitch(page);
    else if (mode === 'card') await checkCard(page, EXPECTED);
    else await runPlaces(page, context);
  } catch (e) {
    failed++;
    console.log('LỖI SCRIPT: ' + e.message.split('\n').slice(0, 3).join(' | ') + ' @ ' + page.url());
  }
  console.log('console/mạng: ' + (errors.length ? '\n  ' + [...new Set(errors)].join('\n  ') : 'không lỗi'));
  console.log(`KẾT QUẢ ${mode}: ${failed ? 'FAIL (' + failed + ')' : 'PASS'}`);
  await browser.close();
  process.exitCode = failed ? 1 : 0;
})();
