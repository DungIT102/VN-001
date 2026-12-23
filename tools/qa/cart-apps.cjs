/**
 * cart-apps.cjs — PRD-21a: vùng ứng dụng [data-cart-apps] ở ngăn giỏ (FD, "/") và trang giỏ (FP, "/cart?view=qa-cart-apps"),
 * trang chủ thử (FH, "/?view=qa-apps").
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 CART_VARIANT_IDS=id1,id2 MSYS_NO_PATHCONV=1 \
 *   node qa/cart-apps.cjs <chế độ> [--place FD|FP|all] [--width 1440,375] [--browser chromium|webkit] [--force] [--case a,b]
 * WebKit: chạy nền `H2=1 node qa/gzip-proxy.mjs 9242` rồi QA_BASE=https://127.0.0.1:9242.
 *
 * Chế độ:
 *   before   chụp mốc TRƯỚC (chạy trên code chưa đổi): HTML section cart-drawer + main-cart (giỏ 0 và 2 dòng), CLS /cart
 *            1440/375 (main-cart-cls.cjs), css-size home/main-cart/cart-drawer -> qa/.state/prd-21a/before/ (--force để ghi đè)
 *   same     AC-T01-02-P2: HTML và CLS hiện tại so mốc before. Loại trừ đúng 3 thứ, xem NORMALIZE bên dưới.
 *   survive  AC-T01-02-N1: node vùng ứng dụng sống qua +, áp mã QA-ORDER, xóa dòng 2, xóa dòng cuối
 *   print    AC-T01-02-N2: FH, /cart (cart.json), ngăn giỏ thật ở "/" và trang sản phẩm /products/qa-six-sizes?view=qa-apps
 *   layout   AC-T01-02-N3 (--width mặc định 1440,375,320), ảnh ở qa/.state/prd-21a/shots/
 *   form     AC-T03-N1: form GET của ứng dụng (bấm nút, Enter; FD thêm ca update.js bị abort)
 *   enter    AC-T03-N2: Enter ở ô số lượng / mã giảm giá không gửi trang; nút Checkout gửi đúng 1 POST (chỉ FD)
 *            FIX-43: module giỏ bị giữ 3 s (Enter được phát lại, đúng 1 cart/change) hoặc bị chặn (nút Checkout vẫn gửi
 *            số vừa gõ). Route không khớp module nào thì ca đó ERR.
 *   steps    FIX-44: +/- và Enter khi module giỏ đang tải hoặc bị chặn (N1, N2), khi đã tải (N3), và focus sau khi
 *            cart/change trả về muộn (A1; FD và /cart). Lọc ca: --case n1a,a1-away-click (tên ở STEP_CASES). Mỗi lượt
 *            giữ dưới ~90 s bằng cách tách: --place FD --case n1a,n1b,n1c,n1d,n1e; --case n1f,n1g,n1h,n1i,n2,n3; --case <a1-…>.
 *            In số lần giữ / chặn / làm trễ khớp của từng ca; ca cần mà bằng 0 thì ERR và thoát 2.
 *
 * Fixture (chép sau khi đã có block): qa/.state/prd-21a/fixtures/cart.qa-cart-apps.json -> templates/,
 * index.qa-apps.json -> templates/, product.qa-apps.json ở templates/. Mọi chế độ trừ before/same trước hết đòi FP in ra [data-cart-apps]; thiếu -> FAIL.
 * FD: page.route chèn vùng ứng dụng lấy từ response FP vào tài liệu "/" (không chứng minh server in đúng chỗ).
 * Giả định tên class cho layout/print: .b-custom-liquid, .s-apps, .s-apps--full, .shopify-app-block.
 * Dùng lại trong script khác: const { openDrawerWithApps } = require('./qa/cart-apps.cjs');
 *
 * Mỗi ca in "PASS|FAIL|ERR <AC> <nơi> <rộng> <ca> {số đo}". Thoát 0 PASS, 1 có FAIL, 2 không đo được (429, ERR, thiếu env).
 * Tự dọn giỏ và mã giảm giá cuối lượt.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const { openPreview, settle, STORE, QA_BASE, safeGoto, safeRequest, check429 } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const FP_PATH = '/cart?view=qa-cart-apps';
const FH_PATH = '/?view=qa-apps';
// product page case of AC-T01-02-N2: fixture templates/product.qa-apps.json
const PDP_PATH = '/products/qa-six-sizes?view=qa-apps';
const STATE = path.join(__dirname, '.state', 'prd-21a');
const BEFORE = path.join(STATE, 'before');
const CODE = 'QA-ORDER';
const PLACES = {
  FD: { path: '/', host: 'cart-drawer' },
  FP: { path: FP_PATH, host: 'main' }
};
const MODES = {
  before: { ac: 'W1' },
  same: { ac: 'AC-T01-02-P2' },
  survive: { ac: 'AC-T01-02-N1', widths: '1440,375' },
  print: { ac: 'AC-T01-02-N2', widths: '1440' },
  layout: { ac: 'AC-T01-02-N3', widths: '1440,375,320' },
  form: { ac: 'AC-T03-N1', widths: '1440' },
  enter: { ac: 'AC-T03-N2', widths: '1440' },
  steps: { ac: 'FIX44', widths: '1440' }
};
// The only three differences AC-T01-02-P2 ignores
const NORMALIZE = [
  ['space-between-tags', />\s+</g, '><'],
  ['file-version', /([?&;])v=\d+/g, '$1v=_'],
  ['line-key', /\d{8,}(:|%3A)[0-9a-f]{32}/gi, 'KEY']
];
const CART_TRAFFIC = /\/cart(\/[a-z]+)?\.js|[?&]sections=|cart-discount\.js|cart-drawer-update\.js/;
const UPDATE_MODULE = /cart-drawer-update\.js/;

const tally = { PASS: 0, FAIL: 0, ERR: 0 };
let unmatched = 0; // steps cases whose hold / block / delay matched nothing: the run exits 2
const report = (status, ac, place, width, name, data) => {
  tally[status] += 1;
  console.log([status, ac, place, width, name, JSON.stringify(data)].join(' '));
};
const verdict = (ctx, name, checks, data = {}) => {
  const failed = Object.keys(checks).filter((key) => !checks[key]);
  report(failed.length ? 'FAIL' : 'PASS', ctx.ac, ctx.place || '-', ctx.width, name, failed.length ? { failed, ...data } : data);
};

/* ---------- HTML helpers and the FD opener ---------- */

// end index (exclusive) of the <div> whose opening tag starts at `start`
function divEnd(html, start) {
  const re = /<\/?div\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = re.exec(html))) {
    depth += match[0][1] === '/' ? -1 : 1;
    if (!depth) return re.lastIndex;
  }
  throw new Error('không tìm được thẻ đóng </div>');
}

function findRegion(html) {
  const match = /<div\b[^>]*\sdata-cart-apps\b[^>]*>/.exec(html);
  return match ? { start: match.index, end: divEnd(html, match.index) } : null;
}

async function fetchRegion(page, appsPath = FP_PATH) {
  const res = await safeRequest(page.context().request, 'get', STORE + appsPath);
  const html = await res.text();
  const found = findRegion(html);
  if (!found) throw new Error('NO_APP_AREA: ' + appsPath + ' không in [data-cart-apps] (thiếu block hoặc fixture), HTTP ' + res.status());
  return html.slice(found.start, found.end).replace(/\sb-cart-apps--page(?=[\s"])/, '');
}

function insertRegion(html, region) {
  let out = html;
  const old = findRegion(out); // a region the server already printed in the drawer is replaced, never doubled
  if (old) out = out.slice(0, old.start) + out.slice(old.end);
  const content = /<div\b[^>]*\sid="CartDrawer-Content"[^>]*>/.exec(out);
  if (!content) throw new Error('NO_APP_AREA: không thấy #CartDrawer-Content trong tài liệu');
  const end = divEnd(out, content.index);
  return out.slice(0, end) + region + out.slice(end);
}

async function openDrawer(page) {
  await page.click('[data-cart-drawer-trigger]');
  await page.locator('cart-drawer dialog[open]').waitFor();
  await settle(page);
}

/**
 * openDrawerWithApps(page, { path = '/', appsPath = FP_PATH, open = true })
 * Loads `path` with the app area of `appsPath` inserted right after #CartDrawer-Content before any script runs, then
 * opens the drawer. The page must already be logged in (openPreview); the route stays until page.unrouteAll().
 */
async function openDrawerWithApps(page, { path: target = '/', appsPath = FP_PATH, open = true } = {}) {
  const region = await fetchRegion(page, appsPath);
  const pathname = new URL(STORE + target).pathname;
  await page.route((url) => url.pathname === pathname, async (route) => {
    if (route.request().resourceType() !== 'document' || route.request().method() !== 'GET') return route.fallback();
    const res = await route.fetch();
    check429(res.status(), route.request().url());
    await route.fulfill({ response: res, body: insertRegion(await res.text(), region) });
  });
  await safeGoto(page, STORE + target, { waitUntil: 'load' });
  if (!(await page.locator('cart-drawer [data-cart-apps]').count())) throw new Error('NO_APP_AREA: chèn vào ngăn giỏ không thành');
  if (open) await openDrawer(page);
}

/* ---------- cart and network helpers ---------- */

function watch(page) {
  const net = { inflight: new Set(), navigations: [], errors: [], blocked: null };
  page.on('request', (r) => {
    if (CART_TRAFFIC.test(r.url())) net.inflight.add(r);
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) {
      net.navigations.push({ method: r.method(), url: r.url().replace(STORE, ''), body: r.postData() || '' });
    }
  });
  page.on('requestfinished', (r) => net.inflight.delete(r));
  page.on('requestfailed', (r) => net.inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) net.blocked = r.url(); });
  page.on('pageerror', (e) => net.errors.push(e.message.slice(0, 160)));
  return net;
}

// waits until no cart request has been in flight for `quiet` ms
async function idle(page, net, { quiet = 1000, timeout = 20000 } = {}) {
  const start = Date.now();
  let since = Date.now();
  while (Date.now() - since < quiet) {
    if (net.blocked) check429(429, net.blocked);
    if (net.inflight.size) since = Date.now();
    if (Date.now() - start >= timeout) throw new Error('mạng không yên sau ' + timeout + ' ms');
    await page.waitForTimeout(100);
  }
  await settle(page);
}

const api = async (page, url, body) => {
  const out = await page.evaluate(async ({ url, body }) => {
    const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers: { Accept: 'application/json' } });
    return { status: res.status, data: res.status === 429 ? null : await res.json() };
  }, { url, body });
  check429(out.status, STORE + url);
  return out.data;
};
const emptyCart = async (page) => {
  await api(page, '/cart/update.js', { discount: '', note: '' });
  await api(page, '/cart/clear.js', {});
};
const freshCart = async (page, lines = 2) => {
  await emptyCart(page);
  if (lines) await seedCart(page, { lines });
};

async function openPlace(page, net, place, { block = null } = {}) {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  if (block) await page.route(block, (route) => route.abort('failed'));
  if (place === 'FD') await openDrawerWithApps(page);
  else await safeGoto(page, STORE + FP_PATH, { waitUntil: 'load' });
  await idle(page, net);
}

async function openDiscount(page, net, host) {
  const details = host + ' [data-cart-tool="discount"]';
  if (!(await page.locator(details).count())) throw new Error('không có công cụ mã giảm giá (bật setting cart_discounts / fixture _cart-discount)');
  if (!(await page.locator(details).evaluate((d) => d.open))) await page.click(details + ' > summary');
  await idle(page, net);
}

/* ---------- before / same ---------- */

async function sectionHtml(page, id) {
  const out = await page.evaluate(async (id) => {
    const res = await fetch('/cart?section_id=' + encodeURIComponent(id));
    return { status: res.status, html: await res.text() };
  }, id);
  check429(out.status, STORE + '/cart?section_id=' + id);
  if (out.status !== 200) throw new Error('section_id=' + id + ' trả ' + out.status);
  return out.html;
}

async function captureSections() {
  const { browser, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 } });
  const out = {};
  try {
    const ids = {};
    for (const [name, host] of [['cart-drawer', 'cart-drawer'], ['main-cart', 'cart-page']]) {
      ids[name] = await page.evaluate((host) => {
        const el = document.querySelector(host);
        const section = el && el.closest('.shopify-section');
        return section ? section.id.replace('shopify-section-', '') : null;
      }, host);
      if (!ids[name]) throw new Error('không thấy section ' + name + ' trên /cart');
    }
    for (const lines of [0, 2]) {
      await freshCart(page, lines);
      const cart = await api(page, '/cart.js');
      if (cart.items.length !== lines) throw new Error('giỏ có ' + cart.items.length + ' dòng, cần ' + lines);
      for (const name of Object.keys(ids)) out[name + '-' + lines] = await sectionHtml(page, ids[name]);
    }
    await emptyCart(page);
  } finally {
    await browser.close();
  }
  return out;
}

function measureCls(outFile) {
  fs.rmSync(outFile, { force: true });
  const run = spawnSync(process.execPath, [path.join(__dirname, 'main-cart-cls.cjs'), '2', outFile], { encoding: 'utf8', env: process.env });
  if (run.status !== 0 || !fs.existsSync(outFile)) throw new Error('main-cart-cls.cjs lỗi: ' + (run.stderr || run.stdout || '').slice(0, 300));
  const { rows } = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  const max = {};
  for (const row of rows) {
    const at = (max[row.vw] = max[row.vw] || { main: 0, page: 0 });
    if (!row.present.main) throw new Error('main-cart-cls: không thấy .main-cart ở ' + row.vw);
    at.main = Math.max(at.main, row.clsMain);
    at.page = Math.max(at.page, row.clsPage);
  }
  return max;
}

function measureCss() {
  const files = ['home', 'main-cart', 'cart-drawer'].map((n) => path.join(__dirname, '..', '..', 'sections', n + '.liquid'));
  const text = execFileSync(process.execPath, [path.join(__dirname, 'css-size.cjs'), ...files], { encoding: 'utf8', cwd: path.join(__dirname, '..') });
  return text.trim().split('\n').map((line) => JSON.parse(line));
}

async function before(force) {
  const marker = path.join(BEFORE, 'summary.json');
  if (fs.existsSync(marker) && !force) throw new Error('mốc before đã có (' + marker + '); chỉ ghi đè bằng --force');
  fs.mkdirSync(BEFORE, { recursive: true });
  const html = await captureSections();
  const dirty = Object.keys(html).filter((key) => /data-cart-apps/.test(html[key]));
  if (dirty.length) throw new Error('mốc before không sạch: đã có data-cart-apps ở ' + dirty.join(', '));
  for (const [key, value] of Object.entries(html)) fs.writeFileSync(path.join(BEFORE, key + '.html'), value);
  const summary = {
    at: new Date().toISOString(),
    head: execFileSync('git', ['-C', path.join(__dirname, '..', '..'), 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
    htmlBytes: Object.fromEntries(Object.entries(html).map(([k, v]) => [k, Buffer.byteLength(v)])),
    cls: measureCls(path.join(BEFORE, 'cls.json')),
    css: measureCss()
  };
  fs.writeFileSync(marker, JSON.stringify(summary, null, 1));
  report('PASS', 'W1', '-', '1440,375', 'before-saved', summary);
}

function normalize(html, counts) {
  return NORMALIZE.reduce((text, [name, re, to]) => {
    counts[name] = (counts[name] || 0) + (text.match(re) || []).length;
    return text.replace(re, to);
  }, html).trim();
}

async function same() {
  const marker = path.join(BEFORE, 'summary.json');
  if (!fs.existsSync(marker)) return report('FAIL', MODES.same.ac, '-', '-', 'no-before', { missing: marker });
  const summary = JSON.parse(fs.readFileSync(marker, 'utf8'));
  const html = await captureSections();
  for (const key of Object.keys(summary.htmlBytes)) {
    const counts = {};
    const a = normalize(fs.readFileSync(path.join(BEFORE, key + '.html'), 'utf8'), counts);
    const b = normalize(html[key], {});
    let at = 0;
    while (at < a.length && a[at] === b[at]) at += 1;
    const equal = a === b;
    if (!equal) fs.writeFileSync(path.join(STATE, 'now-' + key + '.html'), html[key]);
    report(equal ? 'PASS' : 'FAIL', MODES.same.ac, '-', '-', 'html-' + key, {
      chars: [a.length, b.length], excluded: counts,
      ...(equal ? {} : { firstDiffAt: at, before: a.slice(Math.max(0, at - 60), at + 80), now: b.slice(Math.max(0, at - 60), at + 80) })
    });
  }
  const now = measureCls(path.join(STATE, 'cls-now.json'));
  for (const width of Object.keys(summary.cls)) {
    const ok = Boolean(now[width]) && ['main', 'page'].every((k) => now[width][k] <= summary.cls[width][k] + 0.01);
    report(ok ? 'PASS' : 'FAIL', MODES.same.ac, 'cart', width, 'cls', { before: summary.cls[width], now: now[width] });
  }
}

/* ---------- survive ---------- */

async function survive(page, net, ctx) {
  const p = PLACES[ctx.place];
  await freshCart(page);
  await openPlace(page, net, ctx.place);
  const region = p.host + ' [data-cart-apps]';
  const found = await page.locator(region).count();
  if (found !== 1) return verdict(ctx, 'app-area', { oneArea: false }, { found });
  await page.evaluate((s) => { window.__qaApps = document.querySelector(s); }, region);
  for (let i = 0; i < 3; i += 1) await page.click(region + ' [data-qa-count]');
  await page.fill(region + ' [data-qa-text]', 'abc');

  const line = (n) => p.host + ' [data-line="' + n + '"] ';
  const steps = [
    ['plus', () => page.click(line(1) + '[data-quantity-action="increase"]'), (c) => c.items[0].quantity === 2],
    ['discount', async () => {
      await openDiscount(page, net, p.host);
      await page.fill(p.host + ' [data-discount-code]', CODE);
      await page.press(p.host + ' [data-discount-code]', 'Enter');
    }, (c) => (c.discount_codes || []).some((d) => d.code === CODE && d.applicable)],
    ['remove-line-2', () => page.click(line(2) + '.cart-line-item__remove'), (c) => c.items.length === 1],
    ['remove-last', () => page.click(line(1) + '.cart-line-item__remove'), (c) => c.items.length === 0]
  ];
  for (const [name, act, happened] of steps) {
    await act();
    await idle(page, net);
    const dom = await page.evaluate((s) => {
      const node = document.querySelector(s);
      const count = node && node.querySelector('[data-qa-count]');
      const text = node && node.querySelector('[data-qa-text]');
      return {
        areas: document.querySelectorAll(s).length,
        same: node === window.__qaApps && window.__qaApps.isConnected,
        count: count && count.textContent,
        text: text && text.value
      };
    }, region);
    const cart = await api(page, '/cart.js');
    verdict(ctx, name, { step: happened(cart), sameNode: dom.same, count: dom.count === '3', text: dom.text === 'abc', oneArea: dom.areas === 1 },
      { ...dom, lines: cart.items.map((i) => i.quantity) });
  }
}

/* ---------- print ---------- */

async function print(page, net, ctx) {
  await safeGoto(page, STORE + FH_PATH, { waitUntil: 'load' });
  await settle(page);
  const found = await page.evaluate(() => {
    const kids = (el) => Array.from(el.children).filter((c) => !/^(STYLE|SCRIPT|LINK)$/.test(c.tagName)).length;
    const read = (key) => {
      const s = document.querySelector('.shopify-section[id$="__' + key + '"]');
      if (!s) return null;
      const wrapper = s.querySelector('.home__wrapper');
      return {
        children: kids(s), height: s.getBoundingClientRect().height, text: s.innerText.replace(/\s+/g, ' ').trim(),
        bold: s.querySelectorAll('b').length, wrapperChildren: wrapper ? kids(wrapper) : null,
        blocks: s.querySelectorAll('.b-custom-liquid').length
      };
    };
    return Object.fromEntries(['qa-home', 'qa-cl-full', 'qa-cl-empty', 'qa-apps-empty', 'qa-home-bare'].map((k) => [k, read(k)]));
  });
  const missing = Object.keys(found).filter((k) => !found[k]);
  if (missing.length) return verdict(ctx, 'fixture-FH', { fixture: false }, { missing, path: FH_PATH });
  const full = found['qa-cl-full'];
  verdict(ctx, 'section-filled', { text: full.text === 'QA ok', oneB: full.bold === 1 }, full);
  for (const key of ['qa-cl-empty', 'qa-apps-empty']) {
    verdict(ctx, key, { noChild: found[key].children === 0, zeroHeight: found[key].height === 0 }, found[key]);
  }
  const home = found['qa-home'];
  verdict(ctx, 'home-blocks', { text: home.text === 'QA ok', oneB: home.bold === 1, emptyBlockPrintsNothing: home.wrapperChildren === 1 && home.blocks === 1 }, home);
  await safeGoto(page, STORE + '/cart', { waitUntil: 'load' });
  const cart = await page.evaluate(() => ({ cartPage: document.querySelectorAll('cart-page').length, areas: document.querySelectorAll('main [data-cart-apps]').length }));
  verdict(ctx, 'cart-json', { rendered: cart.cartPage === 1, noArea: cart.areas === 0 }, cart);
  await safeGoto(page, STORE + '/', { waitUntil: 'load' });
  const drawer = await page.evaluate(() => ({ drawer: document.querySelectorAll('cart-drawer').length, areas: document.querySelectorAll('cart-drawer [data-cart-apps]').length }));
  verdict(ctx, 'drawer-real', { rendered: drawer.drawer === 1, noArea: drawer.areas === 0 }, drawer);
  await printProduct(page, ctx);
}

async function printProduct(page, ctx) {
  await safeGoto(page, STORE + PDP_PATH, { waitUntil: 'load' });
  await settle(page);
  const m = await page.evaluate(() => {
    const accordions = document.querySelectorAll('main .product-accordion');
    const blocks = document.querySelectorAll('main .b-custom-liquid');
    if (accordions.length !== 2 || !blocks.length) return { accordions: accordions.length, blocks: blocks.length };
    const [first, second] = accordions;
    const block = blocks[0];
    const between = [];
    for (let el = first.nextElementSibling; el && el !== second; el = el.nextElementSibling) {
      if (!/^(STYLE|SCRIPT|LINK)$/.test(el.tagName)) between.push(el.className);
    }
    const rect = block.getBoundingClientRect();
    return {
      accordions: 2, blocks: blocks.length, between, text: block.innerText.trim(),
      width: +rect.width.toFixed(2), accordionWidths: [first, second].map((a) => +a.getBoundingClientRect().width.toFixed(2)),
      gapAbove: +(rect.top - first.getBoundingClientRect().bottom).toFixed(2), marginTop: getComputedStyle(block).marginTop
    };
  });
  verdict({ ...ctx, place: 'PDP' }, 'product-page', {
    twoAccordions: m.accordions === 2, oneBlock: m.blocks === 1, text: m.text === 'QA code',
    between: Boolean(m.between) && m.between.length === 1 && /(^|\s)b-custom-liquid(\s|$)/.test(m.between[0]),
    sameWidth: Boolean(m.accordionWidths) && m.accordionWidths.every((w) => w > 0 && Math.abs(w - m.width) <= 1),
    gap24: Math.abs(m.gapAbove - 24) <= 1
  }, m);
}

/* ---------- layout ---------- */

const overflow = (page) => page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
const shot = async (page, ctx, name) => {
  fs.mkdirSync(path.join(STATE, 'shots'), { recursive: true });
  await page.screenshot({ path: path.join(STATE, 'shots', name + '-' + ctx.width + '.png') });
};
// adds the 320 px reflow check of AC-T01-02-N3
async function withReflow(page, ctx, checks, data) {
  if (ctx.width !== 320) return;
  Object.assign(data, await overflow(page));
  checks.noHorizontalScroll = data.scroll <= data.viewport;
}

async function layoutDrawer(page, net, ctx) {
  for (const lines of [2, 0]) {
    await freshCart(page, lines);
    await openPlace(page, net, 'FD');
    const m = await page.evaluate(() => {
      const drawer = document.querySelector('cart-drawer');
      const content = drawer.querySelector('#CartDrawer-Content');
      const area = drawer.querySelector('[data-cart-apps]');
      const body = drawer.querySelector('.overlay-dialog__body');
      body.scrollTop = 0;
      const inside = (s) => {
        const el = drawer.querySelector(s);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const b = body.getBoundingClientRect();
        return r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 && r.left >= b.left - 0.5 && r.right <= b.right + 0.5;
      };
      return {
        minHeight: getComputedStyle(content).minHeight,
        gap: +(area.getBoundingClientRect().top - content.getBoundingClientRect().bottom).toFixed(2),
        message: inside('.cart-drawer__empty-message'), button: inside('.cart-drawer__empty .button')
      };
    });
    const checks = { minHeight0: m.minHeight === '0px', gap24: Math.abs(m.gap - 24) <= 1 };
    if (!lines) Object.assign(checks, { messageInside: m.message === true, buttonInside: m.button === true });
    await withReflow(page, ctx, checks, m);
    await shot(page, ctx, 'FD-' + lines);
    verdict({ ...ctx, place: 'FD' }, 'lines-' + lines, checks, m);
  }
}

async function layoutPage(page, net, ctx) {
  await freshCart(page);
  await openPlace(page, net, 'FP');
  const m = await page.evaluate(() => {
    const area = document.querySelector('main [data-cart-apps]').getBoundingClientRect();
    const cart = document.querySelector('.main-cart').getBoundingClientRect();
    return { left: +(area.left - cart.left).toFixed(2), right: +(area.right - cart.right).toFixed(2), width: area.width };
  });
  const checks = { left: Math.abs(m.left) <= 1, right: Math.abs(m.right) <= 1 };
  await withReflow(page, ctx, checks, m);
  await shot(page, ctx, 'FP');
  verdict({ ...ctx, place: 'FP' }, 'edges', checks, m);
}

async function layoutHome(page, net, ctx) {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await safeGoto(page, STORE + FH_PATH, { waitUntil: 'load' });
  await settle(page);
  const m = await page.evaluate(() => {
    const apps = document.querySelector('.shopify-section[id$="__qa-apps-empty"]');
    const home = document.querySelector('.shopify-section[id$="__qa-home"] .home__wrapper');
    const block = home && home.querySelector('.b-custom-liquid');
    if (!apps || !block) return null;
    apps.insertAdjacentHTML('beforeend', '<div class="s-apps"><div class="shopify-block shopify-app-block">QA</div></div>');
    const frame = apps.querySelector('.s-apps');
    const probe = document.createElement('div');
    probe.style.paddingLeft = 'var(--stf-layout-padding)';
    frame.appendChild(probe);
    const expected = parseFloat(getComputedStyle(probe).paddingLeft);
    probe.remove();
    home.insertAdjacentHTML('beforeend', '<div class="shopify-block shopify-app-block">QA</div>');
    const style = getComputedStyle(frame);
    const rect = frame.querySelector('.shopify-app-block').getBoundingClientRect();
    return {
      expected, paddingLeft: parseFloat(style.paddingLeft), paddingRight: parseFloat(style.paddingRight),
      appLeft: +rect.left.toFixed(2), appRight: +(document.documentElement.clientWidth - rect.right).toFixed(2),
      full: apps.querySelectorAll('.s-apps--full').length,
      homeApp: home.querySelector(':scope > .shopify-app-block').getBoundingClientRect().width,
      homeLiquid: block.getBoundingClientRect().width
    };
  });
  if (!m) return verdict({ ...ctx, place: 'FH' }, 'fixture-FH', { fixture: false }, { path: FH_PATH });
  const checks = {
    paddingLeft: m.expected > 0 && Math.abs(m.paddingLeft - m.expected) <= 0.5,
    paddingRight: Math.abs(m.paddingRight - m.expected) <= 0.5,
    notFull: m.full === 0,
    sameWidth: m.homeApp > 0 && Math.abs(m.homeApp - m.homeLiquid) <= 1
  };
  await withReflow(page, ctx, checks, m);
  await shot(page, ctx, 'FH');
  verdict({ ...ctx, place: 'FH' }, 'margins', checks, m);
}

async function layout(page, net, ctx) {
  if (ctx.places.includes('FD')) await layoutDrawer(page, net, ctx);
  if (ctx.places.includes('FP')) await layoutPage(page, net, ctx);
  await layoutHome(page, net, ctx);
}

/* ---------- form (T03-N1) and enter (T03-N2) ---------- */

// every full-page send is answered 204, so the page stays and the request is only counted
const stopDocuments = (page) => page.route((url) => /^\/(pages\/qa-app-form|checkout|cart)$/.test(url.pathname), (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const isFixtureView = request.method() === 'GET' && url.searchParams.has('view');
  return request.isNavigationRequest() && !isFixtureView ? route.fulfill({ status: 204 }) : route.fallback();
});

async function form(page, net, ctx) {
  const p = PLACES[ctx.place];
  const variants = ctx.place === 'FD' ? [['', null], ['-no-module', UPDATE_MODULE]] : [['', null]];
  await freshCart(page);
  for (const [suffix, block] of variants) {
    for (const action of ['button', 'enter']) {
      await openPlace(page, net, ctx.place, { block });
      await stopDocuments(page);
      const region = p.host + ' [data-cart-apps]';
      const field = region + ' input[name="qa"]';
      if (!(await page.locator(field).count())) return verdict(ctx, 'app-area', { form: false });
      await page.fill(field, 'x');
      net.navigations.length = 0;
      if (action === 'button') await page.click(region + ' form button');
      else await page.press(field, 'Enter');
      await page.waitForTimeout(1500); // nothing to wait for when the send is (wrongly or rightly) stopped
      const requests = net.navigations.map((n) => n.method + ' ' + n.url);
      verdict(ctx, action + suffix, { oneRequest: requests.length === 1 && requests[0] === 'GET /pages/qa-app-form?qa=x' }, { requests });
    }
  }
}

// [case, what happens to the request of cart-drawer-update.js: null = normal, 'abort', 'hold' (MODULE_HOLD ms)]
const ENTER_CASES = [['qty', null], ['qty-slow-module', 'hold'], ['discount', null], ['discount-no-module', 'abort'], ['qty-no-module', 'abort'], ['checkout', null]];
const MODULE_HOLD = 3000;
const CHANGE_URL = /\/cart\/change(\.js)?(\?|$)/;

// opens the drawer on "/" with the module blocked or delayed; `module.hits` proves the route matched something
async function openEnter(page, net, fate) {
  const module = { hits: 0, released: false };
  if (fate !== 'hold') {
    await openPlace(page, net, 'FD', { block: fate ? UPDATE_MODULE : null });
    return module;
  }
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route(UPDATE_MODULE, async (route) => {
    module.hits += 1;
    await new Promise((resolve) => setTimeout(resolve, MODULE_HOLD));
    module.released = true;
    await route.fallback();
  });
  await openDrawerWithApps(page); // no idle() here: Enter must be pressed while the module is still held
  return module;
}

// qty-no-module, second half: Checkout still sends the form, with the number just typed
async function checkoutAfterEnter(page, net) {
  net.navigations.length = 0;
  await page.click('cart-drawer .cart-drawer__checkout');
  await page.waitForTimeout(1500);
  const [sent] = net.navigations;
  const body = new URLSearchParams(sent ? sent.body : '');
  return {
    requests: net.navigations.map((n) => n.method + ' ' + n.url),
    hasCheckout: body.has('checkout'),
    typed: body.getAll('updates[]')[0]
  };
}

async function sendFrom(page, name) {
  const field = 'cart-drawer [data-line="1"] [data-quantity-field]';
  const code = 'cart-drawer [data-discount-code]';
  if (name.startsWith('qty')) {
    await page.fill(field, '2');
    await page.press(field, 'Enter');
  } else if (name.startsWith('discount')) {
    await page.fill(code, CODE);
    await page.press(code, 'Enter');
  } else {
    await page.click('cart-drawer .cart-drawer__checkout');
  }
}

async function enter(page, net, ctx) {
  if (ctx.place !== 'FD') return;
  for (const [name, fate] of ENTER_CASES) {
    await freshCart(page);
    let blocked = 0;
    const countBlocked = (r) => { if (UPDATE_MODULE.test(r.url())) blocked += 1; };
    if (fate === 'abort') page.on('requestfailed', countBlocked);
    const module = await openEnter(page, net, fate);
    await stopDocuments(page);
    if (name.startsWith('discount')) await openDiscount(page, net, 'cart-drawer');
    net.navigations.length = 0;
    let changes = 0;
    const countChange = (r) => { if (CHANGE_URL.test(r.url())) changes += 1; };
    page.on('request', countChange);
    await sendFrom(page, name);
    const pressedWhileHeld = !module.released;
    await page.waitForTimeout(500);
    await idle(page, net);
    page.off('request', countChange);
    page.off('requestfailed', countBlocked);
    if (fate && !(module.hits + blocked)) throw new Error(name + ': route không khớp module nào, ca không đo được gì');
    if (fate === 'hold' && !pressedWhileHeld) throw new Error(name + ': module đã nhả trước khi nhấn Enter');
    const requests = net.navigations.map((n) => n.method + ' ' + n.url);
    if (name === 'checkout') {
      const [sent] = net.navigations;
      verdict(ctx, name, { onePost: requests.length === 1 && requests[0] === 'POST /cart', checkout: Boolean(sent) && /(^|&)checkout/.test(sent.body) }, { requests });
      continue;
    }
    const open = await page.evaluate(() => document.querySelector('cart-drawer dialog').open);
    const cart = await api(page, '/cart.js');
    const data = { requests, open, quantity: cart.items[0] && cart.items[0].quantity, codes: cart.discount_codes };
    const checks = { noDocument: requests.length === 0, dialogOpen: open };
    if (name === 'qty' || name === 'qty-slow-module') {
      Object.assign(checks, { quantity2: data.quantity === 2, oneChange: changes === 1 });
      Object.assign(data, await page.evaluate(() => ({
        focusOnField: document.activeElement.matches('cart-drawer [data-quantity-field]'),
        live: document.querySelector('#CartDrawer-Live').textContent.trim()
      })), { changes, moduleHits: module.hits });
    }
    if (name === 'qty-no-module') {
      const after = await checkoutAfterEnter(page, net);
      checks.checkoutPost = after.requests.length === 1 && after.requests[0] === 'POST /cart' && after.hasCheckout;
      checks.typedSent = after.typed === '2';
      Object.assign(data, { blocked, checkout: after });
    }
    if (name === 'discount') checks.applied = (cart.discount_codes || []).some((d) => d.code === CODE && d.applicable);
    verdict(ctx, name, checks, data);
  }
}

/* ---------- steps (FIX-44) ---------- */

const CHANGE_DELAY = 1500;
const DRAWER_CLOSE = 'cart-drawer .overlay-dialog__close';
const DRAWER_CHECKOUT = 'cart-drawer #CartDrawer-Checkout';
const PAGE_CHECKOUT = 'main [data-cart-content] [id^="MainCart-Checkout-"]';
const HEADER_LINK = '.site-header a[href]:visible';
const LIVE = { FD: '#CartDrawer-Live', FP: 'main [data-cart-live]' };
const LIST = { FD: '#CartDrawer-Items', FP: 'main [data-cart-items]' };

const lineOf = (ctx, n) => PLACES[ctx.place].host + ' [data-line="' + n + '"] ';
const stepOf = (ctx, n, kind) => lineOf(ctx, n) + '[data-quantity-action="' + kind + '"]';
const fieldOf = (ctx, n) => lineOf(ctx, n) + '[data-quantity-field]';

const quantities = async (page) => (await api(page, '/cart.js')).items.map((item) => item.quantity);
const isAttached = (page) => page.evaluate(() => Boolean(document.querySelector('cart-drawer').api));

function countChanges(page) {
  const probe = { count: 0 };
  page.on('request', (r) => { if (CHANGE_URL.test(r.url())) probe.count += 1; });
  return probe;
}

// opens the drawer while the update module is held (MODULE_HOLD) or blocked; returns the probes that prove it matched
async function openStepModule(page, net, fate) {
  const probe = { blocked: 0 };
  page.on('requestfailed', (r) => { if (UPDATE_MODULE.test(r.url())) probe.blocked += 1; });
  const module = await openEnter(page, net, fate);
  await stopDocuments(page);
  net.navigations.length = 0;
  return { module, probe };
}

// after the actions: the module lands, gets the held fields and the cart settles
async function settleHeld(page, net, held) {
  const wasHeld = !held.module.released;
  await page.waitForTimeout(500);
  await idle(page, net);
  if (!wasHeld) throw new Error('module đã nhả trước khi thao tác xong');
  return held.module.hits;
}

const describeFocus = (page) => page.evaluate(() => {
  const node = document.activeElement;
  if (!node) return 'none';
  const line = node.closest('[data-line]');
  const name = node.dataset.quantityAction || (node.matches('[data-quantity-field]') ? 'field' : node.id || node.className || '');
  return node.tagName.toLowerCase() + (name ? ':' + name : '') + (line ? '@' + line.dataset.line : '');
});

async function heldSteps(page, net, ctx, { clicks, shown, quantity, changes }) {
  const held = await openStepModule(page, net, 'hold');
  const sent = countChanges(page);
  const seen = []; // the number shown after each click
  for (const kind of clicks) {
    await page.click(stepOf(ctx, 1, kind));
    seen.push(await page.inputValue(fieldOf(ctx, 1)));
  }
  const before = { shown: String(seen), attached: await isAttached(page) };
  const hits = await settleHeld(page, net, held);
  const after = await quantities(page);
  return {
    hits: { held: hits },
    checks: {
      shownBeforeAttach: before.shown === shown && !before.attached,
      quantities: String(after) === quantity,
      changes: sent.count === changes,
      attached: await isAttached(page),
      noDocument: net.navigations.length === 0
    },
    data: { before, after, changes: sent.count }
  };
}

async function twoLines(page, net, ctx) {
  const held = await openStepModule(page, net, 'hold');
  const sent = countChanges(page);
  await page.click(stepOf(ctx, 1, 'increase'));
  await page.fill(fieldOf(ctx, 2), '3');
  await page.press(fieldOf(ctx, 2), 'Enter');
  const hits = await settleHeld(page, net, held);
  const after = await quantities(page);
  return {
    hits: { held: hits },
    checks: { quantities: String(after) === '2,3', changes: sent.count === 2, noDocument: net.navigations.length === 0 },
    data: { after, changes: sent.count }
  };
}

// an emptied field then "+": a number is shown, nothing wrong is sent, no page error
async function emptyField(page, net, ctx) {
  const errorsBefore = net.errors.length;
  const held = await openStepModule(page, net, 'hold');
  const sent = countChanges(page);
  await page.fill(fieldOf(ctx, 1), '');
  await page.click(stepOf(ctx, 1, 'increase'));
  const shown = await page.inputValue(fieldOf(ctx, 1));
  const hits = await settleHeld(page, net, held);
  const after = await quantities(page);
  return {
    hits: { held: hits },
    checks: { shown: shown === '1', unchanged: String(after) === '1,1', noChange: sent.count === 0, noError: net.errors.length === errorsBefore },
    data: { shown, after, changes: sent.count }
  };
}

// a number typed and left with Tab (no Enter) while the module is held is sent; an emptied field is not
async function typedThenTab(page, net, ctx) {
  const errorsBefore = net.errors.length;
  const held = await openStepModule(page, net, 'hold');
  const sent = countChanges(page);
  await page.fill(fieldOf(ctx, 2), '');
  await page.press(fieldOf(ctx, 2), 'Tab');
  await page.fill(fieldOf(ctx, 1), '3');
  await page.press(fieldOf(ctx, 1), 'Tab');
  const focusOnLeaving = await describeFocus(page);
  const attachedOnLeaving = await isAttached(page);
  const hits = await settleHeld(page, net, held);
  const after = await quantities(page);
  return {
    hits: { held: hits },
    checks: {
      leftBeforeAttach: !attachedOnLeaving, quantities: String(after) === '3,1', changes: sent.count === 1,
      noDocument: net.navigations.length === 0, noError: net.errors.length === errorsBefore
    },
    data: { after, changes: sent.count, focusOnLeaving, focusAfter: await describeFocus(page) }
  };
}

// typing then pressing "+" on the same field: change fires first, the click wins, one request
async function typedThenStep(page, net, ctx) {
  const held = await openStepModule(page, net, 'hold');
  const sent = countChanges(page);
  await page.fill(fieldOf(ctx, 1), '5');
  await page.click(stepOf(ctx, 1, 'increase'));
  const shown = await page.inputValue(fieldOf(ctx, 1));
  const hits = await settleHeld(page, net, held);
  const after = await quantities(page);
  return {
    hits: { held: hits },
    checks: { shown: shown === '6', quantities: String(after) === '6,1', changes: sent.count === 1, noDocument: net.navigations.length === 0 },
    data: { shown, after, changes: sent.count }
  };
}

// a stepper inside the app area belongs to the app: the loader must not touch it
async function appStepper(page, net) {
  const held = await openStepModule(page, net, 'hold');
  await page.locator('cart-drawer [data-cart-apps]').evaluate((area) => area.insertAdjacentHTML('beforeend',
    '<div data-quantity-input><button type="button" data-quantity-action="increase" data-qa-app-step>+</button><input type="number" value="1" data-quantity-field data-qa-app-field></div>'));
  await page.click('cart-drawer [data-qa-app-step]');
  const value = await page.inputValue('cart-drawer [data-qa-app-field]');
  const hits = await settleHeld(page, net, held);
  return { hits: { held: hits }, checks: { untouched: value === '1' }, data: { value } };
}

async function blockedModule(page, net, ctx) {
  const held = await openStepModule(page, net, 'abort');
  for (let i = 0; i < 2; i += 1) await page.click(stepOf(ctx, 1, 'increase'));
  await page.waitForTimeout(500);
  const shown = await page.inputValue(fieldOf(ctx, 1));
  const documents = net.navigations.length;
  const sent = await checkoutAfterEnter(page, net);
  return {
    hits: { blocked: held.probe.blocked },
    checks: {
      shown: shown === '3',
      noDocument: documents === 0,
      checkoutPost: sent.requests.length === 1 && sent.requests[0] === 'POST /cart' && sent.hasCheckout,
      typedSent: sent.typed === '3'
    },
    data: { shown, documents, checkout: sent }
  };
}

async function loadedModule(page, net, ctx) {
  await openPlace(page, net, ctx.place);
  await stopDocuments(page);
  net.navigations.length = 0;
  const sent = countChanges(page);
  const actions = [
    ['plus', () => page.click(stepOf(ctx, 1, 'increase')), 2],
    ['minus', () => page.click(stepOf(ctx, 1, 'decrease')), 1],
    ['enter', async () => { await page.fill(fieldOf(ctx, 1), '2'); await page.press(fieldOf(ctx, 1), 'Enter'); }, 2]
  ];
  const checks = { attached: await isAttached(page) };
  const data = {};
  for (const [name, act, want] of actions) {
    const start = sent.count;
    await act();
    await idle(page, net);
    const after = await quantities(page);
    data[name] = { changes: sent.count - start, after };
    checks[name] = sent.count - start === 1 && after[0] === want;
  }
  checks.noDocument = net.navigations.length === 0;
  return { hits: {}, checks, data };
}

// cart/change answers CHANGE_DELAY late
async function delayChange(page) {
  const probe = { hits: 0, released: false };
  await page.route(CHANGE_URL, async (route) => {
    probe.hits += 1;
    await new Promise((resolve) => setTimeout(resolve, CHANGE_DELAY));
    probe.released = true;
    await route.fallback();
  });
  return probe;
}

const ACTS = {
  click: (page, ctx) => page.click(stepOf(ctx, 1, 'increase')),
  enter: async (page, ctx) => { await page.fill(fieldOf(ctx, 1), '2'); await page.press(fieldOf(ctx, 1), 'Enter'); },
  remove: (page, ctx) => page.click(lineOf(ctx, 1) + '.cart-line-item__remove'),
  // types and leaves with Tab, which lands on the "+" of the same line
  tab: async (page, ctx) => { await page.fill(fieldOf(ctx, 1), '2'); await page.press(fieldOf(ctx, 1), 'Tab'); }
};

/**
 * One A1 case. move: 'outside' (Close in the drawer, a header link on /cart) | 'blur' (focus nowhere, as after a WebKit
 * mouse click) | undefined. onto(ctx): a control inside a redrawn region the customer moves to; focus must end on its
 * new copy. isHeld: Enter while the module is held.
 */
async function focusCase(page, net, ctx, { act, move, onto, expected, isHeld = false }) {
  let held = null;
  if (isHeld) held = await openStepModule(page, net, 'hold');
  else {
    await openPlace(page, net, ctx.place);
    await stopDocuments(page);
    if (ctx.place === 'FP') await page.hover(lineOf(ctx, 1)); // first intent loads the module of /cart
    await idle(page, net);
  }
  // without the id the redraw cannot give focus back: that is missing markup, not a result
  if (onto && !(await page.locator(onto(ctx)).count())) throw new Error('CHƯA KIỂM: không thấy ' + onto(ctx));
  const delayed = await delayChange(page);
  await ACTS[act](page, ctx);
  const outside = onto ? onto(ctx) : ctx.place === 'FD' ? DRAWER_CLOSE : HEADER_LINK;
  if (!isHeld) await page.waitForFunction(() => document.querySelector('[aria-busy="true"]'), null, { timeout: 5000 });
  if (move === 'blur') await page.evaluate(() => document.activeElement.blur());
  else if (move || onto) await page.locator(outside).first().focus();
  if (onto) await page.locator(outside).evaluate((node) => { node.qaBeforeRedraw = true; });
  const movedInTime = isHeld ? !held.module.released : !delayed.released;
  await page.waitForTimeout(isHeld ? MODULE_HOLD : CHANGE_DELAY);
  await idle(page, net);
  if (!movedInTime) throw new Error('focus được chuyển sau khi giỏ đã trả lời');
  const focus = await describeFocus(page);
  const live = (await page.locator(LIVE[ctx.place]).textContent()).trim();
  const checks = { live: live !== '' };
  if (move === 'outside') checks.focusStays = await page.locator(outside).first().evaluate((node) => node === document.activeElement);
  else if (onto) {
    Object.assign(checks, await page.locator(outside).evaluate((node) => ({ redrawn: !node.qaBeforeRedraw, onControl: node === document.activeElement })));
  }
  else checks.focusBack = await page.locator(expected(ctx)).first().evaluate((node) => node === document.activeElement);
  const hits = { delayed: delayed.hits };
  if (held) hits.held = held.module.hits;
  return { hits, checks, data: { focus, live } };
}

const onPlus = (ctx) => stepOf(ctx, 1, 'increase');
const focusSteps = (options) => (page, net, ctx) => focusCase(page, net, ctx, options);
const stepCase = (options) => (page, net, ctx) => heldSteps(page, net, ctx, options);
const drawerOnly = ['FD'];
const bothPlaces = ['FD', 'FP'];
const STEP_CASES = {
  n1a: ['N1', drawerOnly, stepCase({ clicks: ['increase'], shown: '2', quantity: '2,1', changes: 1 })],
  n1b: ['N1', drawerOnly, stepCase({ clicks: ['increase', 'increase', 'increase'], shown: '2,3,4', quantity: '4,1', changes: 1 })],
  n1c: ['N1', drawerOnly, stepCase({ clicks: ['increase', 'decrease'], shown: '2,1', quantity: '1,1', changes: 0 })],
  n1d: ['N1', drawerOnly, twoLines],
  n1e: ['N1', drawerOnly, stepCase({ clicks: ['decrease'], shown: '0', quantity: '1', changes: 1 })],
  n1f: ['N1', drawerOnly, emptyField],
  n1g: ['N1', drawerOnly, appStepper],
  n1h: ['N1', drawerOnly, typedThenTab],
  n1i: ['N1', drawerOnly, typedThenStep],
  n2: ['N2', drawerOnly, blockedModule],
  n3: ['N3', drawerOnly, loadedModule],
  'a1-away-click': ['A1', bothPlaces, focusSteps({ act: 'click', move: 'outside' })],
  'a1-away-enter': ['A1', bothPlaces, focusSteps({ act: 'enter', move: 'outside' })],
  'a1-away-held': ['A1', drawerOnly, focusSteps({ act: 'enter', move: 'outside', isHeld: true })],
  'a1-footer': ['A1', drawerOnly, focusSteps({ act: 'click', onto: () => DRAWER_CHECKOUT })],
  'a1-tab-step': ['A1', bothPlaces, focusSteps({ act: 'tab', onto: onPlus })],
  'a1-other-line': ['A1', bothPlaces, focusSteps({ act: 'click', onto: (ctx) => stepOf(ctx, 2, 'increase') })],
  'a1-checkout': ['A1', ['FP'], focusSteps({ act: 'click', onto: () => PAGE_CHECKOUT })],
  'a1-stay-click': ['A1', bothPlaces, focusSteps({ act: 'click', expected: onPlus })],
  'a1-stay-enter': ['A1', bothPlaces, focusSteps({ act: 'enter', expected: (ctx) => fieldOf(ctx, 1) })],
  'a1-stay-lost': ['A1', bothPlaces, focusSteps({ act: 'click', move: 'blur', expected: onPlus })],
  'a1-stay-remove': ['A1', bothPlaces, focusSteps({ act: 'remove', expected: (ctx) => LIST[ctx.place] })]
};

async function steps(page, net, ctx) {
  for (const [name, [ac, places, run]] of Object.entries(STEP_CASES)) {
    if (!places.includes(ctx.place) || (ctx.cases && !ctx.cases.includes(name))) continue;
    const caseCtx = { ...ctx, ac: 'FIX44-' + ac };
    try {
      await freshCart(page);
      const { hits, checks, data } = await run(page, net, caseCtx);
      console.log('INFO khớp ' + name + ' ' + ctx.place + ' ' + JSON.stringify(hits));
      if (Object.values(hits).some((n) => !n)) throw new Error('NO_MATCH: giữ / chặn / làm trễ không khớp request nào');
      verdict(caseCtx, name, checks, data);
    } catch (error) {
      if (/BLOCKED_429|NO_APP_AREA/.test(error.message)) throw error;
      if (/NO_MATCH|route không khớp/.test(error.message)) unmatched += 1;
      report('ERR', caseCtx.ac, ctx.place, ctx.width, name, { error: error.message.split('\n').slice(0, 4).join(' | ').slice(0, 400) });
    }
  }
}

/* ---------- command line ---------- */

const RUN = { survive, print, layout, form, enter, steps };
const WHOLE_PAGE = ['print', 'layout']; // run once per width, not once per place

function parseArgs(argv) {
  const option = (name, fallback) => {
    const i = argv.indexOf('--' + name);
    return i < 0 ? fallback : argv.splice(i, 2)[1];
  };
  const place = option('place', 'all');
  const widths = option('width', null);
  const browserName = option('browser', 'chromium');
  const cases = option('case', null);
  const force = argv.includes('--force');
  const [mode] = argv.filter((a) => a !== '--force');
  const places = place === 'all' ? Object.keys(PLACES) : place.split(',');
  return { mode, places, widths, browserName, force, cases: cases && cases.split(',') };
}

async function runWidth({ mode, places, browserName, cases }, width) {
  const height = width === 320 ? 640 : width < 768 ? 812 : 900;
  const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height } });
  const net = watch(page);
  const ac = MODES[mode].ac;
  try {
    try {
      await fetchRegion(page); // positive control: without it, "no app area" results would mean nothing
    } catch (error) {
      if (!/NO_APP_AREA/.test(error.message)) throw error;
      report('FAIL', ac, 'FP', width, 'preflight', { error: error.message });
      return false;
    }
    for (const place of WHOLE_PAGE.includes(mode) ? [null] : places) {
      try {
        await RUN[mode](page, net, { ac, place, places, width, cases });
      } catch (error) {
        if (/BLOCKED_429/.test(error.message)) throw error;
        const status = /NO_APP_AREA/.test(error.message) ? 'FAIL' : 'ERR';
        report(status, ac, place || '-', width, mode, { error: error.message.split('\n').slice(0, 4).join(' | ').slice(0, 400) });
      }
    }
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await safeGoto(page, STORE + '/cart', { waitUntil: 'load' });
    await emptyCart(page);
    return true;
  } finally {
    if (net.errors.length) console.log('INFO pageerror ' + width + ' ' + JSON.stringify(net.errors));
    await browser.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const unknown = (args.cases || []).filter((name) => !STEP_CASES[name]);
  if (!MODES[args.mode] || args.places.some((p) => !PLACES[p]) || unknown.length) {
    console.log('Dùng: node qa/cart-apps.cjs <' + Object.keys(MODES).join('|') + '> [--place FD|FP|all] [--width 1440,375] [--browser chromium|webkit] [--force] [--case a,b]');
    console.log('Env: QA_BASE (WebKit: https://127.0.0.1:9242), STORE_PASSWORD, CART_VARIANT_IDS=id1,id2, QA_NO_POPUP=1, MSYS_NO_PATHCONV=1');
    return 2;
  }
  if (!QA_BASE || !process.env.CART_VARIANT_IDS || (args.browserName === 'webkit' && !QA_BASE.startsWith('https:'))) {
    console.error('Không đo được: cần QA_BASE (WebKit: https://127.0.0.1:9242) và CART_VARIANT_IDS.');
    return 2;
  }
  if (args.mode === 'before') await before(args.force);
  else if (args.mode === 'same') await same();
  else {
    for (const width of (args.widths || MODES[args.mode].widths).split(',').map(Number)) {
      if (!(await runWidth(args, width))) break;
    }
  }
  console.log('TỔNG ' + args.mode + ' ' + args.browserName + ' ' + JSON.stringify(tally));
  if (unmatched) return 2;
  return tally.FAIL ? 1 : tally.ERR || !tally.PASS ? 2 : 0;
}

module.exports = { openDrawerWithApps, fetchRegion, insertRegion, FP_PATH };

if (require.main === module) {
  main().then((code) => process.exit(code)).catch((error) => {
    console.error('Không đo được: ' + error.message.slice(0, 400));
    process.exit(2);
  });
}
