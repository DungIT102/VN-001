/**
 * cross-origin-import.cjs — FIX-42: module nạp lười vẫn chạy khi asset JS của theme nằm khác tên miền trang
 * (theme editor nạp từ cdn.shopify.com; import('//…') trong script thường khác tên miền có URL gốc about:blank).
 *
 * Chạy (từ tools/):
 *   STORE_PASSWORD=… QA_NO_POPUP=1 node qa/cross-origin-import.cjs [cross|same]
 *
 * Tham số:
 *   cross (mặc định)  đổi URL mọi asset JS theme trong tài liệu HTML sang //cdn.shopify.com/s/files/qa-cross/assets/,
 *                     trả nội dung file assets/ trên máy kèm Access-Control-Allow-Origin: * (thẻ không có crossorigin).
 *   same              không đổi gì (asset do theme dev phục vụ, cùng tên miền).
 * Env: QA_BASE (mặc định http://127.0.0.1:9239), CART_VARIANT_ID (mặc định 68913452089640).
 *
 * Bốn ca ở 1440: a) /cart bấm +; b) ngăn giỏ ở "/" bấm +; c) ngăn tìm kiếm gõ "bag"; d) xem nhanh ở /collections/all.
 * In "PASS|FAIL <ca> {số đo}"; "lazy" là các file JS được xin sau tương tác. Thoát 0 PASS hết, 1 có FAIL, 2 CHƯA KIỂM:
 * lỗi môi trường (429, /password, trang không mở được) hoặc phép giả lập không khớp gì (rewritten / servedFromDisk = 0).
 * Ở cross, ca chỉ PASS khi module lười của ca (lazyModule) được xin từ địa chỉ giả lập.
 * Seed giỏ một lần bằng cart/add.js, dọn giỏ khi xong.
 */
process.env.QA_BASE = process.env.QA_BASE || 'http://127.0.0.1:9239';
const fs = require('fs');
const path = require('path');
const { openPreview, settle, STORE, safeGoto, safeRequest, check429 } = require('./preview.cjs');

const MODE = process.argv[2] || 'cross';
const VARIANT_ID = process.env.CART_VARIANT_ID || '68913452089640';
const ASSETS = path.join(__dirname, '..', '..', 'assets');
const FAKE_BASE = '//cdn.shopify.com/s/files/qa-cross/assets/';
const THEME_JS = /(?:https?:)?(?:\/\/[^"'\s/]+)?\/cdn\/shop\/t\/\d+\/assets\/([a-z0-9._-]+\.js)/g;
const WAIT_MS = 8000;
const INTENT_MS = 1500; // lets the lazy module load (or fail) after the first intent

/** Không đo được (môi trường hoặc phép giả lập hỏng): không phải kết quả của theme. */
class NotMeasured extends Error {}

const firstLine = (error) => error.message.split('\n')[0];

async function serveCrossOrigin(context, stats) {
  await context.route(`${STORE}/**`, async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    let response;
    try {
      response = await route.fetch();
    } catch (error) {
      stats.envErrors.push('không lấy được tài liệu: ' + firstLine(error));
      return route.abort();
    }
    // route.fetch follows redirects, so page.url() alone would not show a bounce to /password
    if (new URL(response.url()).pathname.startsWith('/password')) stats.envErrors.push('bị đẩy về /password');
    const body = (await response.text()).replace(THEME_JS, (match, name) => {
      stats.rewritten += 1;
      return FAKE_BASE + name;
    });
    return route.fulfill({ response, body });
  });
  await context.route('**/s/files/qa-cross/assets/**', (route) => {
    const name = path.basename(new URL(route.request().url()).pathname);
    stats.served += 1;
    return route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*', 'content-type': 'application/javascript; charset=utf-8' },
      body: fs.readFileSync(path.join(ASSETS, name))
    });
  });
}

// presses the first + inside `scope` and waits for the change request and the new quantity
async function increaseQuantity(page, scope) {
  const field = page.locator(`${scope} [data-quantity-field]`).first();
  const button = page.locator(`${scope} [data-quantity-action="increase"]`).first();
  const before = Number(await field.inputValue());
  await button.hover();
  await page.waitForTimeout(INTENT_MS);
  const change = page
    .waitForResponse((res) => res.request().method() === 'POST' && /\/cart\/change(\.js)?/.test(res.url()), { timeout: WAIT_MS })
    .then((res) => res.status())
    .catch(() => 0);
  await button.click();
  const status = await change;
  await page.waitForTimeout(INTENT_MS);
  const after = Number(await field.inputValue());
  return { ok: status === 200 && after === before + 1, before, after, changeStatus: status };
}

const CASES = {
  'a-cart-page': { path: '/cart', lazyModule: 'cart-drawer-update.js', run: (page) => increaseQuantity(page, 'cart-page') },
  'b-cart-drawer': {
    path: '/',
    lazyModule: 'cart-drawer-update.js',
    run: async (page) => {
      await page.locator('[data-cart-drawer-trigger]:visible').first().click({ timeout: WAIT_MS });
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: WAIT_MS });
      await settle(page);
      return increaseQuantity(page, 'cart-drawer dialog');
    }
  },
  'c-search-drawer': {
    path: '/',
    lazyModule: 'search-drawer-results.js',
    run: async (page) => {
      await page.locator('[data-search-drawer-trigger]:visible').first().click({ timeout: WAIT_MS });
      await page.locator('search-drawer dialog[open]').waitFor({ timeout: WAIT_MS });
      await page.waitForTimeout(INTENT_MS);
      await page.locator('search-drawer input[type="search"]').pressSequentially('bag', { delay: 100 });
      const links = page.locator('search-drawer [data-results-count] a[href*="/products/"]');
      await links.first().waitFor({ state: 'attached', timeout: WAIT_MS }).catch(() => {});
      const results = await links.count();
      return { ok: results > 0, productLinks: results };
    }
  },
  'd-quick-view': {
    path: '/collections/all',
    lazyModule: 'quick-view.js',
    run: async (page) => {
      const link = page.locator('a[data-quick-view].product-card__icon--quick-view').first();
      const startUrl = page.url();
      await link.scrollIntoViewIfNeeded();
      await link.hover({ force: true });
      await page.waitForTimeout(INTENT_MS);
      await link.click();
      const dialog = page.locator('[data-quick-view-root] dialog[open]');
      await dialog.first().waitFor({ timeout: WAIT_MS }).catch(() => {});
      await page.waitForTimeout(INTENT_MS);
      const isOpen = (await dialog.count()) > 0;
      const isSameUrl = page.url() === startUrl;
      return { ok: isOpen && isSameUrl, dialogOpen: isOpen, urlPath: new URL(page.url()).pathname };
    }
  }
};

function assertEnvironment(page, stats) {
  if (page.url().includes('/password')) throw new NotMeasured('bị đẩy về /password');
  if (stats.envErrors.length) throw new NotMeasured(stats.envErrors[0]);
}

async function openCase(page, path, stats) {
  const rewrittenBefore = stats.rewritten;
  const response = await safeGoto(page, STORE + path, { waitUntil: 'load' }).catch((error) => {
    throw new NotMeasured('không mở được trang: ' + firstLine(error));
  });
  assertEnvironment(page, stats);
  if (response && response.status() >= 400) throw new NotMeasured('trang trả HTTP ' + response.status());
  if (MODE === 'cross' && stats.rewritten === rewrittenBefore) {
    throw new NotMeasured('phép giả lập không khớp asset nào trong tài liệu (rewritten=0)');
  }
}

/** Ghi lại 429 của mọi request storefront và tên các module được xin từ địa chỉ giả lập. */
function watchRequests(page, stats, fromFake) {
  page.on('request', (req) => {
    if (req.url().includes(FAKE_BASE)) fromFake.add(path.basename(new URL(req.url()).pathname));
  });
  page.on('response', (res) => {
    if (res.status() !== 429 || !res.url().startsWith(STORE)) return;
    try {
      check429(res.status(), res.url()); // records the block and throws
    } catch (error) {
      stats.envErrors.push(error.message);
    }
  });
}

async function runCase(context, name, stats) {
  const { path: pagePath, lazyModule, run } = CASES[name];
  const page = await context.newPage();
  const lazy = new Set();
  const fromFake = new Set();
  stats.envErrors = [];
  try {
    watchRequests(page, stats, fromFake);
    await openCase(page, pagePath, stats);
    await page.waitForTimeout(INTENT_MS);
    page.on('request', (req) => {
      const file = /\/assets\/([a-z0-9._-]+\.js)/.exec(req.url());
      if (file) lazy.add(file[1]);
    });
    // an environment error during the interaction outranks whatever the case saw
    const outcome = await run(page).catch((error) => ({ error }));
    assertEnvironment(page, stats);
    if (outcome.error) throw outcome.error;
    const { ok, ...data } = outcome;
    const isFromFake = MODE !== 'cross' || fromFake.has(lazyModule);
    if (MODE === 'cross') data.lazyFromFake = isFromFake ? lazyModule : null;
    console.log(ok && isFromFake ? 'PASS' : 'FAIL', name, JSON.stringify({ ...data, lazy: [...lazy] }));
    return ok && isFromFake;
  } finally {
    await page.close();
  }
}

(async () => {
  if (MODE !== 'cross' && MODE !== 'same') throw new Error('chế độ phải là cross hoặc same');
  const { browser, context, page } = await openPreview({ path: '/cart.js', viewport: { width: 1440, height: 900 }, noPopup: true });
  await page.close();
  const post = (url, data) => safeRequest(context.request, 'post', STORE + url, data ? { data } : {});
  const stats = { rewritten: 0, served: 0, envErrors: [] };
  let failed = 0;
  try {
    await post('/cart/clear.js');
    const added = await post('/cart/add.js', { items: [{ id: Number(VARIANT_ID), quantity: 1 }] });
    if (!added.ok()) throw new Error('seed giỏ lỗi HTTP ' + added.status());
    if (MODE === 'cross') await serveCrossOrigin(context, stats);
    for (const name of Object.keys(CASES)) {
      const ok = await runCase(context, name, stats).catch((error) => {
        if (error instanceof NotMeasured) throw new NotMeasured(`${name}: ${error.message}`);
        console.log('FAIL', name, JSON.stringify({ error: firstLine(error) }));
        return false;
      });
      if (!ok) failed += 1;
    }
  } finally {
    await post('/cart/clear.js').catch((error) => console.log('dọn giỏ lỗi: ' + error.message));
    await browser.close();
  }
  if (MODE === 'cross' && (!stats.rewritten || !stats.served)) {
    throw new NotMeasured(`phép giả lập không khớp gì (rewritten=${stats.rewritten} servedFromDisk=${stats.served})`);
  }
  console.log(`mode=${MODE} pass=${4 - failed}/4 rewritten=${stats.rewritten} servedFromDisk=${stats.served}`);
  process.exitCode = failed ? 1 : 0;
})().catch((error) => {
  console.error('CHƯA KIỂM: ' + error.message);
  process.exit(2);
});
