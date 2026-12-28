/**
 * search-facets.cjs — PRD-35: lọc và sắp xếp ở trang /search (docs/tasks/search-facets.md, mục 4).
 * Chạy (từ gốc dự án), một lượt = một chế độ; tách bằng --case/--width/--browser để mỗi lệnh dưới ~90 giây:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node tools/qa/search-facets.cjs <chế độ> [tham số]
 * WebKit: nền `H2=1 node tools/qa/gzip-proxy.mjs 9242` rồi QA_BASE=https://127.0.0.1:9242.
 * Chế độ và ca: in ra khi gọi không tham số (bảng USAGE).
 * Env: QA_K1..QA_K4 (từ khóa; mặc định đọc <state>/keywords.json do probe ghi, K1="qa", K4="title:zzzzqx"),
 *      QA_KEYWORDS (ứng viên cho probe, cách nhau dấu phẩy), QA_FEW="filter.x=y" (bộ lọc còn <= QA_FEW_MAX=2 thẻ, cho cls),
 *      QA_NO_FILTERS=1 (K1 không có search.filters), QA_SF_STATE (thư mục kết quả, mặc định tools/qa/.state/search-facets).
 * Dòng in: "PASS|FAIL|ERR|INFO <ca> <rộng> <trình duyệt> {số}". Dòng cuối: "done failed=N toolErrors=N".
 * Thoát 0 sạch; 1 có FAIL; 2 có lỗi đo (ca chặn/làm chậm 0 request khớp, thiếu dữ liệu, sai cách gọi).
 * Quy tắc so của diff (chỉ đúng những gì T01a-N1 và Lưu ý 5 T01b, T01b-N4 cho phép):
 *   số trong template--N__ · ?v= của URL asset · độ dài (không phải sự có mặt) của khoảng trắng
 *   · riêng /search: tham số _pos, _sid, _ss · riêng ngăn tìm kiếm: _pos, _psid, _psq, _sid, _ss.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const STATE = process.env.QA_SF_STATE || path.join(__dirname, '.state', 'search-facets');
const KEYWORD_FILE = path.join(STATE, 'keywords.json');
const NO_PRICE = '999999999';
const SEARCH_FILTER_EXTRA = 'filter.v.price.gte=' + NO_PRICE;

const USAGE = [
  'Cách dùng: node tools/qa/search-facets.cjs <chế độ> [--width 375|768|1440] [--browser chromium|firefox|webkit] [--case a,b]',
  '  probe             T00-N1: U1–U7, K1–K5 (cần fixture ?view=qa-probe). Ca: keys,u',
  '  snap <tên>        T00-R1, T01a-N1/N2, T01b-N4: chụp mốc. Ca: html,drawer,computed (computed chạy theo --width)',
  '  diff <a> <b>      so hai mốc. Ca: html,drawer,computed',
  '  states            T01b-N1. Ca: k1,k2,k3,k4,k5,none',
  '  p1                T01b-P1 (HTML máy chủ: ảnh eager/high của kết quả, script). Ca: k1,k2,page2,k3,k4',
  '  nojs              T01b-N2 (tắt JS). Ca: all,type',
  '  live              T03-N1 (main), T03-N5 (zero), T03-N6 phần khác tên miền (cross)',
  '  history           T03-N2 (main)',
  '  race              T03-N3 (order,held), T03-N6 phần thay HTML (remount)',
  '  fail              T03-N4. Ca: 500,offline,hang,blocked,product',
  '  cls               T03-P1 (chỉ chromium). Ca: main'
].join('\n');

/* ---------- report ---------- */

let failed = 0;
let toolErrors = 0;
let verdicts = 0;
let opts = null;

class ToolError extends Error {}

function line(status, name, data) {
  console.log([status, name, opts.width, opts.browser, JSON.stringify(data || {})].join(' '));
}
const info = (name, data) => line('INFO', name, data);
function toolError(name, data) {
  toolErrors += 1;
  line('ERR', name, data);
}
function verdict(name, checks, data = {}) {
  const bad = Object.keys(checks).filter((key) => !checks[key]);
  verdicts += 1;
  if (bad.length) failed += 1;
  line(bad.length ? 'FAIL' : 'PASS', name, bad.length ? { failed: bad, ...data } : data);
}
// V3: a blocked or delayed case that matched nothing proves nothing
function needHits(hits, what, min = 1) {
  if (hits.count < min) throw new ToolError(what + ': ' + hits.count + ' request khớp (cần >= ' + min + ')');
}

/* ---------- arguments, keywords ---------- */

function parseArgs(argv) {
  const out = { mode: argv[0], args: [], width: 1440, browser: 'chromium', cases: null };
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) { out.args.push(arg); continue; }
    const key = arg.slice(2);
    const value = argv[++i];
    if (!value) throw new ToolError('thiếu giá trị cho ' + arg);
    if (key === 'width') out.width = Number(value);
    else if (key === 'browser') out.browser = value;
    else if (key === 'case') out.cases = value.split(',');
    else throw new ToolError('tham số lạ: ' + arg);
  }
  return out;
}

function savedKeywords() {
  try { return JSON.parse(fs.readFileSync(KEYWORD_FILE, 'utf8')); } catch (e) { return {}; }
}
function keyword(name) {
  const value = process.env['QA_' + name] || savedKeywords()[name] || { K1: 'qa', K4: 'title:zzzzqx' }[name];
  if (!value) throw new ToolError('chưa có ' + name + ': chạy probe --case keys, hoặc đặt QA_' + name);
  return value;
}
const searchPath = (q, extra = '') => '/search?q=' + encodeURIComponent(q) + '&options%5Bprefix%5D=last' + (extra ? '&' + extra : '');
const k1Path = (extra) => searchPath(keyword('K1'), extra);
const casePath = (name) => ({
  k1: () => k1Path(),
  k2: () => searchPath(keyword('K2')),
  k3: () => searchPath(keyword('K3')),
  k4: () => searchPath(keyword('K4')),
  k5: () => k1Path(SEARCH_FILTER_EXTRA),
  none: () => '/search'
}[name])();

/* ---------- browser helpers ---------- */

let qa; // preview.cjs, loaded only for modes that need a server

async function open(target, { js = true, height, init } = {}) {
  const small = opts.width < 768;
  const session = await qa.openPreview({
    path: target,
    browserName: opts.browser,
    viewport: { width: opts.width, height: height || (small ? 812 : 900) },
    contextOptions: {
      javaScriptEnabled: js,
      ...(small ? { hasTouch: true, ...(opts.browser === 'firefox' ? {} : { isMobile: true }) } : {})
    }
  });
  session.js = js;
  session.errors = [];
  session.page.on('pageerror', (e) => session.errors.push(e.message.slice(0, 160)));
  if (init) {
    await session.context.addInitScript(init);
    await visit(session.page, target);
  }
  return session;
}

async function withPage(target, options, run) {
  const session = await open(target, options);
  try {
    await run(session.page, session);
  } finally {
    await session.browser.close();
  }
}

async function visit(page, target) {
  const res = await qa.safeGoto(page, qa.STORE + target, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new ToolError('bị đẩy về /password khi mở ' + target);
  if (res && res.status() >= 400) throw new ToolError('HTTP ' + res.status() + ' ở ' + target);
}

async function fetchHtml(context, target) {
  const url = /^https?:/.test(target) ? target : qa.STORE + target;
  const res = await qa.safeRequest(context.request, 'get', url);
  if (!res.ok() || res.url().includes('/password')) throw new ToolError('không lấy được ' + target + ' (HTTP ' + res.status() + ')');
  return res.text();
}

const relative = (href) => {
  const url = new URL(href, 'http://x');
  return url.pathname + url.search;
};
const paramsOf = (href) => new URL(href, 'http://x').searchParams;
// prices compared as numbers: the sort links print 300000.0, the form sends 300000
const filterPairs = (href) => [...paramsOf(href)].filter(([k, v]) => k.startsWith('filter.') && v !== '')
  .map(([k, v]) => k + '=' + (k.startsWith('filter.v.price.') ? Number(v) : v)).sort();
const keepsBase = (href) => paramsOf(href).get('q') === keyword('K1') && paramsOf(href).get('options[prefix]') === 'last';

const isSectionRequest = (url) => url.pathname === '/search' && url.searchParams.has('section_id');
const isModule = (url) => url.pathname.endsWith('/collection-facets-update.js');
const isFont = (url) => /\.(woff2?|ttf|otf)$/.test(url.pathname);

// every interception counts what it matched
async function intercept(page, matcher, handler) {
  const hits = { count: 0 };
  await page.route(matcher, async (route) => {
    hits.count += 1;
    // a superseded request is aborted by the page: answering it then throws
    try { await handler(route, hits.count); } catch (e) { if (!/closed|handled|abort|canceled|Invalid InterceptionId/i.test(e.message)) hits.error = e.message; }
  });
  return hits;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// waitForLoadState answers at once for the document being left: mark it, then wait for an unmarked, loaded one
const markDocument = (page) => page.evaluate(() => { window.qaOldDocument = true; });
const newDocument = (page) => page.waitForFunction(() => !window.qaOldDocument && document.readyState === 'complete', null, { timeout: 15000 });

function watch(page) {
  const net = { documents: [], section: 0, inflight: new Set() };
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) net.documents.push(relative(r.url()));
    else if (isSectionRequest(new URL(r.url()))) { net.section += 1; net.inflight.add(r); }
  });
  page.on('requestfinished', (r) => net.inflight.delete(r));
  page.on('requestfailed', (r) => net.inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) qa.check429(429, r.url()); });
  return net;
}

// waits until no section request is running and the results are not busy, for "quiet" ms
async function idle(page, net, { quiet = 900, timeout = 12000 } = {}) {
  const start = Date.now();
  let since = Date.now();
  while (Date.now() - start < timeout) {
    const busy = net.inflight.size || (await page.locator('[aria-busy="true"]').count().catch(() => 1));
    if (busy) since = Date.now();
    else if (Date.now() - since >= quiet) return true;
    await delay(100);
  }
  return false;
}

const urlChanged = (page, before) => page.waitForURL((u) => u.href !== before, { timeout: 10000, waitUntil: 'commit' }).catch(() => {});

// runs inside the page: state of the live document, or of an HTML string from the server
function snapshotInPage(html) {
  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : document;
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const all = (selector, root) => [...(root || doc).querySelectorAll(selector)];
  const clean = (href) => {
    const url = new URL(href, 'http://x');
    ['_pos', '_sid', '_ss', '_psq', 'section_id'].forEach((k) => url.searchParams.delete(k));
    url.searchParams.sort();
    return url.pathname + url.search;
  };
  const root = doc.querySelector('.main-search') || doc.querySelector('[id^="MainSearch-"]') || doc.body;
  const host = root.querySelector('collection-facets');
  const results = root.querySelector('[data-facets-results]') || root;
  const form = root.querySelector('form[data-facets-form]');
  const inDialogWith = (inner, el) => {
    const id = el.getAttribute('commandfor');
    const dialog = id && doc.getElementById(id);
    return Boolean(dialog && dialog.querySelector(inner));
  };
  const openers = all('[command="show-modal"]', root);
  const count = root.querySelector('[data-facets-count]') || root.querySelector('.main-search__count');
  const items = all('li', results).filter((li) => !li.closest('nav')).map((li) => li.querySelector(':scope > a[href]')).filter(Boolean);
  const sortDialog = openers.find((el) => inDialogWith('[data-facets-sort]', el));
  return {
    hasHost: Boolean(host),
    filterButton: openers.some((el) => inDialogWith('form[data-facets-form]', el)),
    sortButton: Boolean(sortDialog),
    items: items.map((a) => clean(a.getAttribute('href'))),
    products: items.filter((a) => a.getAttribute('href').includes('/products/')).length,
    count: text(count),
    countRole: count ? count.getAttribute('role') || '' : '',
    boxes: all('input[type="checkbox"]', form || doc.createElement('div')).map((i) => i.name + '=' + i.value + (i.checked ? ':on' : ':off')),
    prices: all('input[type="number"]', form || doc.createElement('div')).map((i) => i.name + '=' + i.value),
    chips: all('[data-facets-chip]', root).map((a) => text(a) + ' ' + clean(a.getAttribute('href'))),
    pageLinks: all('a[href*="page="]', root).filter((a) => !a.getAttribute('href').includes('/products/')).map((a) => clean(a.getAttribute('href'))),
    pageNavInResults: all('a[href*="page="]', root).filter((a) => !a.getAttribute('href').includes('/products/')).every((a) => Boolean(a.closest('[data-facets-results]'))),
    clearInResults: Boolean(results !== root && results.querySelector('[data-facets-clear]')),
    resultsText: text(results),
    rootText: text(root),
    facetScripts: all('script[src*="collection-facets.js"]').length,
    sectionIdLinks: all('a[href*="section_id="]', root).length
  };
}
const snapshot = (page, html) => page.evaluate(snapshotInPage, html || null);
const serverSnapshot = async (page, session, href) => snapshot(page, await fetchHtml(session.context, href));
const SAME_KEYS = ['items', 'count', 'boxes', 'prices', 'chips', 'pageLinks'];
// Shopify swaps equally relevant articles between two loads of one URL (seen in 3 of 20 loads of ?q=qa): products are compared one by one
// and by position, any other result only by being one
const comparable = (state, key) => JSON.stringify(key === 'items' ? state.items.map((href) => (href.includes('/products/') ? href : 'not a product')) : state[key]);
const differences = (a, b) => SAME_KEYS.filter((k) => comparable(a, k) !== comparable(b, k));

// id of the dialog holding "inner", and its opener
const dialogId = (page, inner) => page.evaluate((selector) => {
  const found = [...document.querySelectorAll('.main-search dialog')].find((d) => d.querySelector(selector));
  return found ? found.id : '';
}, inner);

async function openDialog(page, inner) {
  const id = await dialogId(page, inner);
  if (!id) throw new ToolError('không có hộp thoại chứa ' + inner);
  const dialog = page.locator('[id="' + id + '"]');
  if (await dialog.evaluate((el) => el.open)) return dialog;
  await page.locator('[commandfor="' + id + '"][command="show-modal"]').first().click();
  const opened = await dialog.and(page.locator('[open]')).waitFor({ timeout: 2000 }).then(() => true, () => false);
  if (!opened) await dialog.evaluate((el) => el.showModal());
  await page.waitForTimeout(400); // entry transition; settle() needs page timers, absent without JS
  return dialog;
}
const openFilters = (page) => openDialog(page, 'form[data-facets-form]');
const openSort = (page) => openDialog(page, '[data-facets-sort]');

async function closeDialogs(page) {
  const open = page.locator('.main-search dialog[open]');
  if (!(await open.count())) return;
  const button = open.first().locator('[command="close"], [command="request-close"], form[method="dialog"] button').first();
  if (await button.isVisible().catch(() => false)) await button.click();
  else await page.keyboard.press('Escape');
  await open.first().waitFor({ state: 'detached', timeout: 1500 }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('.main-search dialog[open]').forEach((d) => d.close()));
}

// the n-th free list value of the filter form (availability excluded)
async function freeBox(page, n = 0) {
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.main-search form[data-facets-form] input[type="checkbox"]')]
    .filter((i) => !i.checked && !i.disabled && !/availability/.test(i.name)).map((i) => ({ id: i.id, name: i.name, value: i.value })));
  if (boxes.length <= n) throw new ToolError('K1 chỉ có ' + boxes.length + ' giá trị lọc còn chọn được, cần ' + (n + 1));
  return boxes[n];
}

async function tick(page, box) {
  const input = page.locator('.main-search input[id="' + box.id + '"]');
  const group = input.locator('xpath=ancestor::details[1]');
  if ((await group.count()) && !(await group.evaluate((el) => el.open))) await group.locator('summary').first().click();
  await input.click();
}

async function typePrice(page, side, value) {
  const input = page.locator('.main-search input[type="number"][name="filter.v.price.' + side + '"]');
  if (!(await input.count())) throw new ToolError('bảng lọc không có ô giá');
  const group = input.locator('xpath=ancestor::details[1]');
  if ((await group.count()) && !(await group.evaluate((el) => el.open))) await group.locator('summary').first().click();
  await input.fill(String(value));
}

const highestPrice = (page) => page.evaluate(() => Number(document.querySelector('.main-search input[name="filter.v.price.lte"]')?.max || 0));

// a sort link that is not the current one
async function otherSort(page) {
  await openSort(page);
  const link = page.locator('.main-search [data-facets-sort] a:not([aria-current="true"])').first();
  if (!(await link.count())) throw new ToolError('menu sắp xếp không có lựa chọn khác');
  return link;
}

/* ---------- probe ---------- */

const probeData = (page, html) => page.evaluate((source) => {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  const root = doc.querySelector('[data-qa-probe]');
  if (!root) return null;
  const get = (k) => { const el = root.querySelector('[data-k="' + k + '"]'); return el ? el.textContent : null; };
  const value = (el) => ({ ...el.dataset });
  return {
    sectionId: root.getAttribute('data-section'),
    performed: get('performed'), terms: get('terms'), termsSize: get('terms_size'), types: get('types'),
    count: Number(get('results_count')), pages: Number(get('pages')), sortBy: get('sort_by'), defaultSortBy: get('default_sort_by'),
    sortOptions: [...root.querySelectorAll('[data-sort-option]')].map((el) => el.getAttribute('data-value')),
    objects: [...root.querySelectorAll('[data-object]')].map((el) => el.getAttribute('data-object')),
    filters: [...root.querySelectorAll('[data-filter]')].map((el) => ({
      ...value(el),
      values: [...el.querySelectorAll('[data-value-row]')].map(value),
      active: [...el.querySelectorAll('[data-active-row]')].map(value)
    })),
    pageUrls: [...root.querySelectorAll('[data-page-url]')].map((el) => el.getAttribute('data-page-url'))
  };
}, html);

async function probeFetch(page, session, q, extra = '') {
  const data = await probeData(page, await fetchHtml(session.context, searchPath(q, (extra ? extra + '&' : '') + 'view=qa-probe')));
  if (!data) throw new ToolError('trang không có [data-qa-probe]: chưa chép fixture qa-search-probe lên theme');
  return data;
}

const activeFilters = (data) => data.filters.filter((f) => f.active.length || f.min || f.max)
  .map((f) => ({ param: f.param, active: f.active.map((a) => a.value), min: f.min || '', max: f.max || '' }));

async function modeProbe() {
  await withPage(searchPath('qa', 'view=qa-probe'), {}, async (page, session) => {
    if (want('keys')) {
      const candidates = (process.env.QA_KEYWORDS || 'qa,dress,shirt,bag,about,contact,news,guide').split(',');
      const rows = [];
      const found = {};
      for (const q of [...candidates, 'title:zzzzqx']) {
        const total = await probeFetch(page, session, q);
        const row = { q, total: total.count, pages: total.pages };
        if (total.count) {
          for (const type of ['product', 'article', 'page']) row[type] = (await probeFetch(page, session, q, 'type=' + type)).count;
        }
        rows.push(row);
        info('U-keys', row);
        const others = (row.article || 0) + (row.page || 0);
        if (!found.K1 && row.product && others && row.total > 12) found.K1 = q;
        if (!found.K2 && row.product && !others) found.K2 = q;
        if (!found.K3 && !row.product && others) found.K3 = q;
        if (!row.total) found.K4 = found.K4 || q;
        if (found.K1 && found.K2 && found.K3 && q === 'title:zzzzqx') break;
      }
      fs.mkdirSync(STATE, { recursive: true });
      fs.writeFileSync(KEYWORD_FILE, JSON.stringify({ ...savedKeywords(), ...found }, null, 2));
      verdict('N1-keywords', { K1_two_pages: Boolean(found.K1), K2: Boolean(found.K2), K3: Boolean(found.K3), K4_zero: Boolean(found.K4) },
        { ...found, K5: found.K1 ? found.K1 + ' + ' + SEARCH_FILTER_EXTRA : null, file: KEYWORD_FILE });
    }
    if (!want('u')) return;
    const k1 = keyword('K1');
    const base = await probeFetch(page, session, k1);
    info('U1', { q: k1, total: base.count, pages: base.pages, sort_by: base.sortBy, default_sort_by: base.defaultSortBy,
      sort_options: base.sortOptions, filters: base.filters.map((f) => ({ param: f.param, type: f.type, values: f.values.length, rangeMax: f.rangeMax })) });

    const list = base.filters.find((f) => f.type !== 'price_range' && !/availability/.test(f.param) && f.values.some((v) => Number(v.count) > 0));
    let filtered = null;
    let listQuery = '';
    if (list) {
      const pick = list.values.find((v) => Number(v.count) > 0);
      listQuery = encodeURIComponent(pick.param) + '=' + encodeURIComponent(pick.value);
      filtered = await probeFetch(page, session, k1, listQuery);
      const objects = new Set(filtered.objects);
      for (let p = 2; p <= Math.min(filtered.pages, 4); p += 1) (await probeFetch(page, session, k1, listQuery + '&page=' + p)).objects.forEach((o) => objects.add(o));
      info('U2', { added: listQuery, total_before: base.count, total_after: filtered.count, object_types: [...objects] });
    } else toolError('U2', { reason: 'K1 không có bộ lọc dạng danh sách' });

    const k5 = await probeFetch(page, session, k1, SEARCH_FILTER_EXTRA);
    const kept = activeFilters(k5);
    verdict('U3', { k5_zero: k5.count === 0, active_filter_still_listed: kept.some((f) => f.param.includes('price') && f.min !== '') },
      { total: k5.count, filters: k5.filters.length, active: kept, note: kept.length ? '' : 'DỪNG, HỎI LEAD' });

    // U4: url_to_remove of a price chip and of a list chip, with hostile terms and a type
    const hostile = k1 + ' "x" <b> &y';
    const removeUrls = [];
    const weird = await probeFetch(page, session, hostile, 'type=product&' + SEARCH_FILTER_EXTRA);
    weird.filters.filter((f) => f.urlToRemove && (f.min || f.max)).forEach((f) => removeUrls.push({ from: 'price', q: hostile, type: 'product', url: f.urlToRemove }));
    if (filtered) filtered.filters.flatMap((f) => f.active).forEach((a) => removeUrls.push({ from: 'list', q: k1, type: null, url: a.remove }));
    removeUrls.forEach((r) => {
      const got = paramsOf(r.url);
      info('U4', { from: r.from, raw: r.url, q_kept: got.get('q') === r.q, prefix_kept: got.get('options[prefix]') === 'last',
        type_kept: r.type ? got.get('type') === r.type : 'không thử', raw_chars: ['"', '<', ' '].filter((c) => r.url.includes(c)),
        has_section_id: got.has('section_id') });
    });
    if (kept.length && (!removeUrls.some((r) => r.from === 'price') || !removeUrls.some((r) => r.from === 'list'))) toolError('U4', { reason: 'thiếu url_to_remove của chip giá hoặc chip danh sách', got: removeUrls.length });

    if (listQuery) {
      const target = searchPath(k1, listQuery + '&view=qa-probe&section_id=' + encodeURIComponent(base.sectionId));
      const body = await fetchHtml(session.context, target);
      const section = await probeData(page, body);
      const links = (body.match(/section_id=/g) || []).length;
      verdict('U5', { section_returned: Boolean(section), filtered_like_full_page: Boolean(section) && section.count === filtered.count && activeFilters(section).length > 0 },
        { section_id: base.sectionId, full: filtered.count, section: section && section.count, section_id_occurrences: links,
          urls_with_section_id: section ? [...section.pageUrls, ...section.filters.flatMap((f) => f.active.map((a) => a.remove))].filter((u) => u.includes('section_id=')) : [],
          note: section ? '' : 'DỪNG, HỎI LEAD' });
    } else toolError('U5', { reason: 'không có bộ lọc để thử' });

    const typed = 'A&B <3 "quoted" Đặng';
    const echo = await probeFetch(page, session, typed);
    info('U6', { typed, terms: echo.terms, terms_size: echo.termsSize, equals_typed: echo.terms === typed, types_default: base.types,
      types_product: (await probeFetch(page, session, k1, 'type=product')).types });

    const k3 = await probeFetch(page, session, keyword('K3'));
    info('U7', { q: keyword('K3'), total: k3.count, filters: k3.filters.length, params: k3.filters.map((f) => f.param) });
  });
}

/* ---------- snap, diff ---------- */

// tag scanner that skips comments and raw text, to cut a section out of server HTML as sent
function tokenize(html) {
  const pattern = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:"[^"]*"|'[^']*'|[^>"'])*>|<(\/?)([a-zA-Z][^\s\/>]*)(?:"[^"]*"|'[^']*'|[^>"'])*>/gi;
  const tokens = [];
  for (let match = pattern.exec(html); match; match = pattern.exec(html)) {
    const [raw, rawElement, slash, name] = match;
    const comment = raw.startsWith('<!--');
    tokens.push({ raw, start: match.index, kind: comment ? 'comment' : slash ? 'close' : 'open', name: (rawElement || name || '').toLowerCase() });
    if (!rawElement) continue;
    const end = html.slice(pattern.lastIndex).search(new RegExp('</' + rawElement, 'i'));
    pattern.lastIndex = end < 0 ? html.length : pattern.lastIndex + end;
  }
  return tokens;
}
function elementAt(html, tokens, index) {
  let depth = 0;
  const first = tokens[index];
  for (let i = index; i < tokens.length; i += 1) {
    if (tokens[i].name === first.name) depth += { open: 1, close: -1 }[tokens[i].kind] || 0;
    if (depth === 0) return html.slice(first.start, tokens[i].start + tokens[i].raw.length);
  }
  throw new ToolError('không tìm thấy thẻ đóng của ' + first.raw.slice(0, 80));
}
function cut(html, isWanted, what) {
  const tokens = tokenize(html);
  const found = tokens.map((t, i) => (t.kind === 'open' && isWanted(t.raw) ? elementAt(html, tokens, i) : null)).filter(Boolean);
  if (!found.length) throw new ToolError('HTML không có ' + what);
  return found;
}
const mainSection = (html, marker) => {
  const sections = cut(html, (raw) => /\sid="shopify-section-template--\d+__/.test(raw), 'section của template')
    .filter((s) => s.includes(marker));
  if (!sections.length) throw new ToolError('không section nào chứa ' + marker);
  return sections.join('\n');
};

const DROP = { col: [], search: ['_pos', '_sid', '_ss'], drawer: ['_pos', '_psid', '_psq', '_sid', '_ss'] };
function normalize(html, kind) {
  let out = html
    .replace(/template--\d+__/g, 'template--N__')
    .replace(/[^\s"'<>]*assets\/[^\s"'<>]*/g, (url) => url.replace(/([?&](?:amp;)?v=)\d+/g, '$1V'))
    .replace(/\s+/g, ' ');
  if (DROP[kind].length) {
    out = out.replace(/(href|action|data-url)="([^"]*)"/g, (all, attr, url) => {
      const at = url.indexOf('?');
      if (at < 0) return all;
      const hash = url.indexOf('#', at);
      const query = url.slice(at + 1, hash < 0 ? url.length : hash);
      const parts = query.split(/&amp;|&/);
      const keep = parts.filter((p) => !DROP[kind].includes(p.split('=')[0]));
      if (keep.length === parts.length) return all;
      const joiner = query.includes('&amp;') ? '&amp;' : '&';
      return attr + '="' + url.slice(0, at) + (keep.length ? '?' + keep.join(joiner) : '') + (hash < 0 ? '' : url.slice(hash)) + '"';
    });
  }
  return out.replace(/></g, '>\n<');
}

const COLLECTIONS = {
  F1: '/collections/all',
  F2: '/collections/all-dresses?view=qa-main-collection',
  F3: '/collections/all?' + SEARCH_FILTER_EXTRA,
  F4: '/collections/all?view=qa-facets-off',
  F5: '/collections/qa-empty'
};

// F1 with two list filters, a price and a sort: chosen once, then every snapshot uses the same URL
async function filteredCollection(page, session) {
  const file = path.join(STATE, 'f1f.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const html = await fetchHtml(session.context, COLLECTIONS.F1);
  const pairs = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    return [...doc.querySelectorAll('form[data-facets-form] input[type="checkbox"]:not([disabled])')]
      .filter((i) => !/availability/.test(i.name)).slice(0, 2).map((i) => [i.name, i.value]);
  }, html);
  if (pairs.length < 2) throw new ToolError('F1 không đủ 2 giá trị lọc');
  const query = new URLSearchParams([...pairs, ['filter.v.price.gte', '1'], ['sort_by', 'price-ascending']]);
  const url = '/collections/all?' + query;
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(url));
  return url;
}

function computedInPage() {
  const root = document.querySelector('collection-facets');
  if (!root) return null;
  const pathOf = (el) => {
    const parts = [];
    for (let node = el; node && node !== root; node = node.parentElement) {
      parts.unshift(node.tagName.toLowerCase() + ':' + [...node.parentElement.children].indexOf(node));
    }
    return parts.join('>') || 'root';
  };
  const out = {};
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (/^(script|style|template)$/i.test(el.tagName) || el.closest('template')) continue;
    for (const pseudo of ['', '::before', '::after']) {
      const style = getComputedStyle(el, pseudo || null);
      if (pseudo && style.content === 'none') continue;
      const values = {};
      for (const name of style) values[name] = style.getPropertyValue(name);
      out[pathOf(el) + pseudo] = values;
    }
  }
  return out;
}

async function modeSnap() {
  const name = opts.args[0];
  if (!name || /[\\/]/.test(name)) throw new ToolError('snap cần một tên mốc (không có dấu gạch chéo)');
  const dir = path.join(STATE, name);
  fs.mkdirSync(dir, { recursive: true });
  const save = (file, data) => fs.writeFileSync(path.join(dir, file), data);
  let saved = 0;
  const attempt = async (label, run) => {
    try { await run(); saved += 1; info('snap', { saved: label }); } catch (e) { toolError('snap', { label, error: e.message.slice(0, 200) }); }
  };
  await withPage('/', {}, async (page, session) => {
    if (want('html')) {
      const filtered = await filteredCollection(page, session).catch((e) => e);
      for (const [key, target] of Object.entries({ ...COLLECTIONS, F1F: filtered })) {
        await attempt(key, async () => {
          if (target instanceof Error) throw target;
          save('col--' + key + '.html', mainSection(await fetchHtml(session.context, target), 'main-collection'));
        });
      }
      for (const key of ['k1', 'k2', 'k3', 'k4', 'k5', 'none']) {
        await attempt(key, async () => save('search--' + key + '.html', mainSection(await fetchHtml(session.context, casePath(key)), 'main-search')));
      }
    }
    if (want('drawer')) {
      await attempt('drawer', async () => save('drawer--home.html', cut(await fetchHtml(session.context, '/'), (raw) => /^<search-drawer\b/.test(raw), '<search-drawer>')[0]));
      const suggest = '/search/suggest?q=' + encodeURIComponent(keyword('K1')) + '&section_id=predictive-search&resources%5Btype%5D=product,collection,page';
      await attempt('predictive', async () => save('drawer--predictive.html', await fetchHtml(session.context, suggest)));
    }
  });
  if (want('computed')) {
    let filtered = null;
    for (const key of ['F1', 'F1F', 'F2']) {
      await attempt('computed-' + key, async () => {
        await withPage(COLLECTIONS.F1, {}, async (page, session) => {
          if (key === 'F1F') filtered = await filteredCollection(page, session);
          await visit(page, key === 'F1F' ? filtered : COLLECTIONS[key]);
          await page.evaluate(() => document.fonts.ready);
          for (const state of ['closed', 'drawer', 'menu']) {
            if (state !== 'closed') {
              const inner = state === 'drawer' ? 'form[data-facets-form]' : '[data-facets-sort]';
              const opened = await page.evaluate((selector) => {
                document.querySelectorAll('collection-facets dialog[open]').forEach((d) => d.close());
                const dialog = [...document.querySelectorAll('collection-facets dialog')].find((d) => d.querySelector(selector));
                if (dialog) dialog.showModal();
                return Boolean(dialog);
              }, inner);
              if (!opened) throw new ToolError('không mở được trạng thái ' + state);
            }
            await qa.settle(page);
            const styles = await page.evaluate(computedInPage);
            if (!styles) throw new ToolError('trang không có collection-facets');
            save('computed--' + key + '-' + opts.width + '-' + state + '.json', JSON.stringify(styles));
          }
        });
      });
    }
  }
  verdict('snap-' + name, { saved_something: saved > 0 }, { dir, saved });
}

function modeDiff() {
  const [a, b] = opts.args;
  if (!a || !b) throw new ToolError('diff cần hai tên mốc');
  const kinds = { html: /^(col|search)--/, drawer: /^drawer--/, computed: /^computed--/ };
  const list = (name) => {
    const dir = path.join(STATE, name);
    if (!fs.existsSync(dir)) throw new ToolError('không có mốc ' + dir);
    return fs.readdirSync(dir).filter((f) => Object.entries(kinds).some(([k, re]) => want(k) && re.test(f)));
  };
  const files = [...new Set([...list(a), ...list(b)])].sort();
  if (!files.length) throw new ToolError('hai mốc không có file nào để so');
  const read = (name, file) => fs.readFileSync(path.join(STATE, name, file), 'utf8');
  for (const file of files) {
    if (!fs.existsSync(path.join(STATE, a, file)) || !fs.existsSync(path.join(STATE, b, file))) {
      verdict('diff-' + file, { in_both: false });
      continue;
    }
    if (file.startsWith('computed--')) {
      const one = JSON.parse(read(a, file));
      const two = JSON.parse(read(b, file));
      const changes = [];
      for (const key of new Set([...Object.keys(one), ...Object.keys(two)])) {
        if (!one[key] || !two[key]) { changes.push(key + ' chỉ có ở một bên'); continue; }
        for (const prop of new Set([...Object.keys(one[key]), ...Object.keys(two[key])])) {
          if (one[key][prop] !== two[key][prop]) changes.push(key + ' ' + prop + ': ' + one[key][prop] + ' -> ' + two[key][prop]);
        }
      }
      verdict('diff-' + file, { same: !changes.length }, changes.length ? { total: changes.length, first: changes.slice(0, 8) } : { elements: Object.keys(one).length });
      continue;
    }
    const kind = file.split('--')[0];
    const one = normalize(read(a, file), kind).split('\n');
    const two = normalize(read(b, file), kind).split('\n');
    const same = one.join('\n') === two.join('\n');
    let data = { lines: one.length };
    if (!same) {
      let i = 0;
      while (one[i] === two[i]) i += 1;
      data = { line: i + 1, a: (one[i] || '').slice(0, 200), b: (two[i] || '').slice(0, 200),
        only_whitespace_presence: one.join('').replace(/\s/g, '') === two.join('').replace(/\s/g, '') };
    }
    verdict('diff-' + file, { same }, data);
  }
}

/* ---------- states ---------- */

function locale() {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales/en.default.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
  return { emptyFiltered: all.main_collection.empty_filtered, noResults: all.search.no_results, suggestions: all.search.suggestions_heading };
}

async function modeStates() {
  const words = locale();
  const hasFilters = process.env.QA_NO_FILTERS !== '1';
  const noToolbar = (s) => ({ no_filter_button: !s.filterButton, no_sort_button: !s.sortButton, no_facets_script: s.facetScripts === 0 });
  const withProducts = (s) => ({
    filter_button: s.filterButton === hasFilters,
    sort_button: s.sortButton,
    facets_script_once: s.facetScripts === 1,
    has_products: s.products > 0,
    count_not_live: s.countRole !== 'status' && s.count !== '',
    pagination_inside_results: s.pageNavInResults
  });
  const expectations = {
    k1: (s) => ({ ...withProducts(s), has_next_page: s.pageLinks.length > 0 }),
    k2: withProducts,
    k3: (s) => ({ ...noToolbar(s), links_listed: s.items.length > 0 && s.products === 0, count_live: s.countRole === 'status' }),
    k4: (s) => ({ ...noToolbar(s), no_results_sentence: s.count === words.noResults.replace('{{ terms }}', keyword('K4')), count_live: s.countRole === 'status' }),
    k5: (s) => ({
      filter_button: s.filterButton === hasFilters,
      sort_button: s.sortButton,
      count_says_zero: /(^|\D)0(\D|$)/.test(s.count),
      empty_filtered_text: s.resultsText.includes(words.emptyFiltered),
      clear_all_in_results: s.clearInResults,
      no_suggestions: !s.rootText.includes(words.suggestions),
      no_cards: s.items.length === 0
    }),
    none: (s) => ({ ...noToolbar(s), no_count: s.count === '', no_items: s.items.length === 0 })
  };
  for (const [name, check] of Object.entries(expectations)) {
    if (!want(name)) continue;
    await guard(name, () => withPage(casePath(name), {}, async (page, session) => {
      const s = await snapshot(page);
      const server = await serverSnapshot(page, session, casePath(name));
      verdict('states-' + name, { ...check(s), no_page_error: !session.errors.length },
        { items: s.items.length, products: s.products, count: s.count, filter: s.filterButton, sort: s.sortButton, script: server.facetScripts, errors: session.errors });
    }));
  }
}

/* ---------- p1 ---------- */

// runs inside the page: image priorities of the results, from an HTML string from the server
function priorityInPage(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.querySelector('.main-search');
  const results = root.querySelector('[data-facets-results]') || root;
  const cards = [...results.querySelectorAll('li')].filter((li) => li.querySelector('a[href*="/products/"]'));
  const images = [...results.querySelectorAll('li img')].filter((img) => !img.closest('template'));
  const eager = images.filter((img) => img.getAttribute('loading') === 'eager');
  const high = images.filter((img) => img.getAttribute('fetchpriority') === 'high');
  const eagerLink = eager.length ? eager[0].closest('li').querySelector('a[href*="/products/"]') : null;
  const scripts = [...doc.querySelectorAll('script[src*="collection-facets.js"]')];
  return {
    items: results.querySelectorAll('li').length,
    products: cards.length,
    images: images.length,
    eager: eager.length,
    high: high.length,
    lazy: images.filter((img) => img.getAttribute('loading') === 'lazy').length,
    imagelessBefore: cards.findIndex((li) => li.querySelector('img')),
    eagerCard: eager.length ? cards.indexOf(eager[0].closest('li')) : -1,
    eagerIsHigh: eager.length === 1 && high.length === 1 && eager[0] === high[0],
    eagerProduct: eagerLink ? eagerLink.getAttribute('href').split('?')[0] : '',
    scripts: scripts.length,
    deferred: scripts.every((s) => s.hasAttribute('defer'))
  };
}

async function modeP1() {
  const oneHigh = (d) => ({ has_product_image: d.images > 0, one_eager: d.eager === 1, one_high: d.high === 1, same_image: d.eagerIsHigh,
    on_first_product_with_image: d.eagerCard === d.imagelessBefore, others_lazy: d.lazy === d.images - 1 });
  const expectations = {
    k1: (d) => ({ ...oneHigh(d), script_once: d.scripts === 1, script_defer: d.deferred }),
    k2: oneHigh,
    page2: oneHigh,
    k3: (d) => ({ no_script: d.scripts === 0 }),
    // the suggestion row, when the store has one, holds at most one eager image
    k4: (d) => ({ no_script: d.scripts === 0, at_most_one_eager: d.eager <= 1, at_most_one_high: d.high <= 1 })
  };
  await guard('p1', () => withPage('/', {}, async (page, session) => {
    for (const [name, check] of Object.entries(expectations)) {
      if (!want(name)) continue;
      await guard('p1-' + name, async () => {
        const target = name === 'page2' ? k1Path('page=2') : casePath(name);
        const data = await page.evaluate(priorityInPage, await fetchHtml(session.context, target));
        verdict('p1-' + name, check(data), { url: target, ...data });
      });
    }
  }));
}

/* ---------- nojs ---------- */

async function submitForm(page) {
  await Promise.all([page.waitForNavigation(), page.locator('.main-search [data-facets-apply]').first().click()]);
}
async function followLink(page, locator) {
  await Promise.all([page.waitForNavigation(), locator.click()]);
}

async function modeNojs() {
  for (const name of ['all', 'type']) {
    if (!want(name)) continue;
    const extra = name === 'type' ? 'type=product' : '';
    const base = (href) => keepsBase(href) && (name !== 'type' || paramsOf(href).get('type') === 'product');
    await guard(name, () => withPage(k1Path(extra), { js: false }, async (page) => {
      const id = 'nojs-' + name;
      const step = (label, checks) => verdict(id + '-' + label, { keeps_q_prefix_type: base(page.url()), ...checks }, { url: relative(page.url()) });

      await openFilters(page);
      const first = await freeBox(page);
      await tick(page, first);
      const highest = await highestPrice(page);
      if (!highest) throw new ToolError('không đọc được giá cao nhất');
      await typePrice(page, 'lte', highest);
      await submitForm(page);
      step('filter', { filter_sent: paramsOf(page.url()).getAll(first.name).includes(first.value), price_sent: paramsOf(page.url()).has('filter.v.price.lte'), page_reset: !paramsOf(page.url()).has('page') });

      let before = filterPairs(page.url());
      let link = await otherSort(page);
      const sort = paramsOf(await link.getAttribute('href')).get('sort_by');
      await followLink(page, link);
      step('sort', { sorted: paramsOf(page.url()).get('sort_by') === sort, filters_kept: JSON.stringify(filterPairs(page.url())) === JSON.stringify(before) });

      await openFilters(page);
      const chip = page.locator('.main-search [data-facets-chip]').first();
      if (!(await chip.count())) throw new ToolError('không có chip để bỏ');
      before = filterPairs(page.url());
      const target = filterPairs(await chip.getAttribute('href'));
      const dropped = before.filter((p) => !target.includes(p));
      await followLink(page, chip);
      const after = filterPairs(page.url());
      const removed = before.filter((p) => !after.includes(p));
      step('chip', { removed_one_filter: new Set(removed.map((p) => p.split('=')[0].replace(/\.[gl]te$/, ''))).size === 1,
        removed_is_the_chips: JSON.stringify(removed) === JSON.stringify(dropped), others_kept: after.length === before.length - removed.length && after.length > 0,
        sort_kept: paramsOf(page.url()).get('sort_by') === sort, page_reset: !paramsOf(page.url()).has('page') });

      await openFilters(page);
      await followLink(page, page.locator('.main-search dialog [data-facets-clear]').first());
      step('clear-all', { no_filter: filterPairs(page.url()).length === 0, sort_kept: paramsOf(page.url()).get('sort_by') === sort });

      const next = page.locator('.main-search a[href*="page=2"]:not([href*="/products/"])').first();
      if (!(await next.count())) {
        if (name === 'all') throw new ToolError('K1 không có trang 2');
        info(id + '-page-2', { skipped: 'type=product không đủ 2 trang' });
        return;
      }
      await followLink(page, next);
      step('page-2', { on_page_2: paramsOf(page.url()).get('page') === '2', sort_kept: paramsOf(page.url()).get('sort_by') === sort });
      await openFilters(page);
      await tick(page, await freeBox(page));
      await submitForm(page);
      step('filter-from-page-2', { page_reset: !paramsOf(page.url()).has('page'), filtered: filterPairs(page.url()).length > 0, sort_kept: paramsOf(page.url()).get('sort_by') === sort });
    }));
  }
}

/* ---------- live ---------- */

const DRAFT = 'draft words';
const searchInput = (page) => page.locator('.main-search input[name="q"][type="search"]').first();

// one action must change the URL, stay in the document and leave the page equal to a server render of that URL
async function liveStep(page, session, net, label, act) {
  const before = page.url();
  const docs = net.documents.length;
  await act();
  await urlChanged(page, before);
  const settled = await idle(page, net);
  const state = await snapshot(page);
  const server = await serverSnapshot(page, session, page.url());
  const diff = differences(state, server);
  verdict(label, {
    settled,
    url_changed: page.url() !== before,
    no_document_load: net.documents.length === docs,
    keeps_q_prefix: keepsBase(page.url()),
    no_section_id: !paramsOf(page.url()).has('section_id') && state.sectionIdLinks === 0,
    equals_server: !diff.length,
    draft_kept: (await searchInput(page).inputValue()) === DRAFT
  }, { url: relative(page.url()), items: state.items.length, count: state.count, diff, documents: net.documents.length - docs });
  return state;
}

async function serveCross(page) {
  const hits = { count: 0 };
  const host = 'https://cdn.qa-cross.test';
  await page.route((url) => url.pathname === '/search' && !url.searchParams.has('section_id') && url.host !== 'cdn.qa-cross.test', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/(src|data-update-src)="([^"]*\/collection-facets(?:-update)?\.js[^"]*)"/g, (all, attr, src) => {
      const real = new URL(src.replace(/&amp;/g, '&'), qa.STORE).href;
      return attr + '="' + host + '/' + new URL(real).pathname.split('/').pop() + '?u=' + encodeURIComponent(real) + '"';
    });
    await route.fulfill({ response, body });
  });
  await page.route(host + '/**', async (route) => {
    hits.count += 1;
    const response = await route.fetch({ url: new URL(route.request().url()).searchParams.get('u') });
    await route.fulfill({ response, headers: { ...response.headers(), 'access-control-allow-origin': '*' } });
  });
  return hits;
}

async function modeLive() {
  if (want('main')) {
    await guard('main', () => withPage(k1Path(), {}, async (page, session) => {
      const net = watch(page);
      await searchInput(page).fill(DRAFT);
      const step = (label, act) => liveStep(page, session, net, 'live-' + label, act);
      await step('tick-1', async () => { await openFilters(page); await tick(page, await freeBox(page)); });
      await step('tick-2', async () => { await openFilters(page); await tick(page, await freeBox(page)); });
      await step('price', async () => {
        await openFilters(page);
        await typePrice(page, 'lte', await highestPrice(page));
        await page.keyboard.press('Enter');
      });
      await closeDialogs(page);
      await step('sort', async () => (await otherSort(page)).click());
      await step('chip', async () => { await openFilters(page); await page.locator('.main-search [data-facets-chip]').first().click(); });
      await step('clear-all', async () => { await openFilters(page); await page.locator('.main-search dialog [data-facets-clear]').first().click(); });
    }));
  }
  if (want('zero')) {
    await guard('zero', () => withPage(k1Path(), {}, async (page, session) => {
      const net = watch(page);
      const words = locale();
      await searchInput(page).fill(DRAFT);
      const start = await snapshot(page);
      const zero = await liveStep(page, session, net, 'live-zero-filter', async () => {
        await openFilters(page);
        await typePrice(page, 'lte', '1'); // the server answers 0.01 with lte=0
        await page.keyboard.press('Enter');
      });
      verdict('live-zero-state', {
        filter_button: zero.filterButton, sort_button: zero.sortButton, count_says_zero: /(^|\D)0(\D|$)/.test(zero.count),
        empty_filtered_text: zero.resultsText.includes(words.emptyFiltered), clear_all_in_results: zero.clearInResults,
        no_suggestions: !zero.rootText.includes(words.suggestions), no_cards: zero.items.length === 0
      }, { count: zero.count });
      await closeDialogs(page);
      const back = await liveStep(page, session, net, 'live-zero-clear', () => page.locator('.main-search [data-facets-results] [data-facets-clear]').first().click());
      // Shopify orders equally relevant articles differently from load to load (3 of 20 loads of ?q=qa): products must match one by one, articles by number
      const products = (state) => state.items.filter((href) => href.includes('/products/'));
      const isSame = JSON.stringify(products(back)) === JSON.stringify(products(start));
      verdict('live-zero-restored', { same_products: products(start).length > 0 && isSame, same_length: back.items.length === start.items.length, same_count: back.count === start.count },
        { before: start.count, after: back.count, non_products_on_page: back.items.length - back.products, ...(isSame ? {} : { items_before: start.items, items_after: back.items }) });
    }));
  }
  if (want('cross')) {
    await guard('cross', () => withPage(k1Path(), {}, async (page, session) => {
      const hits = await serveCross(page);
      await visit(page, k1Path());
      const net = watch(page);
      await searchInput(page).fill(DRAFT);
      await liveStep(page, session, net, 'live-cross', async () => { await openFilters(page); await tick(page, await freeBox(page)); });
      needHits(hits, 'asset tên miền khác (loader + module)', 2);
      verdict('live-cross-loaded', { both_from_other_origin: hits.count >= 2 }, { hits: hits.count });
    }));
  }
}

/* ---------- history ---------- */

async function modeHistory() {
  if (!want('main')) return;
  await guard('main', () => withPage(k1Path(), {}, async (page, session) => {
    const net = watch(page);
    const states = [{ url: relative(page.url()) }];
    const record = async (act) => {
      const before = page.url();
      await act();
      await urlChanged(page, before);
      await idle(page, net);
      states.push({ url: relative(page.url()) });
    };
    await record(async () => { await openFilters(page); await tick(page, await freeBox(page)); });
    await closeDialogs(page);
    await record(async () => (await otherSort(page)).click());
    await record(async () => { await openFilters(page); await tick(page, await freeBox(page)); });
    await closeDialogs(page);
    if (new Set(states.map((s) => s.url)).size !== 4) throw new ToolError('3 thao tác không tạo 3 URL mới: ' + states.map((s) => s.url).join(' '));

    const check = async (label, url, target = page) => {
      const state = await snapshot(target);
      const diff = differences(state, await serverSnapshot(target, session, url));
      verdict('history-' + label, {
        url_matches: relative(target.url()) === url,
        no_section_id: !paramsOf(target.url()).has('section_id') && state.sectionIdLinks === 0,
        page_matches_url: !diff.length
      }, { want: url, got: relative(target.url()), diff, items: state.items.length });
    };
    const move = async (label, go, url) => {
      await go();
      await idle(page, net);
      await check(label, url);
    };
    await move('back-1', () => page.goBack({ waitUntil: 'commit' }), states[2].url);
    await move('back-2', () => page.goBack({ waitUntil: 'commit' }), states[1].url);
    await move('back-3', () => page.goBack({ waitUntil: 'commit' }), states[0].url);
    await move('forward', () => page.goForward({ waitUntil: 'commit' }), states[1].url);
    await move('reload', () => page.reload({ waitUntil: 'load' }), states[1].url);

    const context = await session.browser.newContext({ viewport: page.viewportSize(), ...(qa.STORE.startsWith('https://127.0.0.1') ? { ignoreHTTPSErrors: true } : {}), storageState: await session.context.storageState() });
    const fresh = await context.newPage();
    await visit(fresh, states[3].url);
    await check('new-context', states[3].url, fresh);
    await context.close();

    await visit(page, states[0].url);
    await openFilters(page);
    await tick(page, await freeBox(page));
    await idle(page, net);
    await closeDialogs(page);
    const filtered = relative(page.url());
    await followLink(page, page.locator('.main-search [data-facets-results] a[href*="/products/"]').first());
    await page.waitForLoadState('load');
    await markDocument(page);
    await page.goBack({ waitUntil: 'commit' });
    await newDocument(page);
    await page.waitForTimeout(500); // the module redraws a BFCache page in a task of its own
    await idle(page, net);
    const restored = await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.type);
    info('history-bfcache-kind', { navigation_type: restored, note: 'navigate = trang lấy lại từ BFCache; back_forward = tải lại' });
    await check('product-back', filtered);
  }));
}

/* ---------- race ---------- */

async function ready(page) {
  await page.locator('.main-search form[data-facets-form]').first().dispatchEvent('pointerover');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((e) => e.name.includes('collection-facets-update.js')), null, { timeout: 8000 })
    .catch(() => { throw new ToolError('module không được nạp sau pointerover'); });
  await page.waitForTimeout(300);
}

// programmatic ticks at an exact spacing; returns the name=value pairs ticked
const tickFast = (page, howMany, gap) => page.evaluate(async ({ howMany, gap }) => {
  const picked = [...document.querySelectorAll('.main-search form[data-facets-form] input[type="checkbox"]')]
    .filter((i) => !i.checked && !i.disabled && !/availability/.test(i.name)).slice(0, howMany);
  const out = [];
  for (const input of picked) {
    out.push(input.name + '=' + input.value);
    input.click();
    await new Promise((r) => setTimeout(r, gap));
  }
  return out;
}, { howMany, gap });

async function raceCheck(page, session, net, label, ticked, howMany) {
  await idle(page, net, { quiet: 1500, timeout: 15000 });
  const state = await snapshot(page);
  const diff = differences(state, await serverSnapshot(page, session, page.url()));
  const pairs = filterPairs(page.url());
  verdict(label, {
    enough_ticks: ticked.length === howMany,
    url_has_every_tick: ticked.every((t) => pairs.includes(t)),
    equals_server: !diff.length,
    no_document_load: net.documents.length === 0
  }, { ticked, url: relative(page.url()), diff, documents: net.documents.length, requests: net.section });
}

async function modeRace() {
  if (want('order')) {
    await guard('order', () => withPage(k1Path(), {}, async (page, session) => {
      const hits = await intercept(page, isSectionRequest, async (route, n) => {
        await delay([2500, 1400, 300][n - 1] || 100);
        await route.continue();
      });
      await openFilters(page);
      await ready(page);
      const net = watch(page);
      const ticked = await tickFast(page, 3, 50);
      await delay(3000); // the slowest answer has come back
      needHits(hits, 'request section bị làm chậm', 2);
      await raceCheck(page, session, net, 'race-order', ticked, 3);
    }));
  }
  if (want('held')) {
    await guard('held', () => withPage(k1Path(), {}, async (page, session) => {
      const hits = await intercept(page, isModule, async (route) => { await delay(4000); await route.continue(); });
      const net = watch(page);
      await openFilters(page);
      const ticked = await tickFast(page, 2, 50);
      await delay(5000);
      needHits(hits, 'module bị giữ 4 giây');
      await raceCheck(page, session, net, 'race-held', ticked, 2);
    }));
  }
  if (want('remount')) {
    await guard('remount', () => withPage(k1Path(), {}, async (page, session) => {
      const net = watch(page);
      const html = await fetchHtml(session.context, k1Path());
      const url = page.url();
      await openFilters(page);
      await ready(page);
      for (let round = 1; round <= 3; round += 1) {
        const replaced = await page.evaluate(({ html, url }) => {
          const current = document.querySelector('.main-search collection-facets')?.closest('.shopify-section');
          const source = current && new DOMParser().parseFromString(html, 'text/html').getElementById(current.id);
          if (!source) return false;
          history.replaceState(null, '', url);
          current.innerHTML = source.innerHTML;
          return true;
        }, { html, url });
        if (!replaced) throw new ToolError('không thay được HTML section');
        const before = net.section;
        await openFilters(page);
        const was = page.url();
        await tick(page, await freeBox(page));
        await urlChanged(page, was);
        await idle(page, net, { quiet: 1200 });
        const state = await snapshot(page);
        const diff = differences(state, await serverSnapshot(page, session, page.url()));
        verdict('race-remount-' + round, { one_request_per_tick: net.section - before === 1, equals_server: !diff.length, no_document_load: net.documents.length === 0 },
          { requests: net.section - before, diff, errors: session.errors });
      }
    }));
  }
}

/* ---------- fail ---------- */

async function modeFail() {
  const broken = {
    500: [isSectionRequest, (route) => route.fulfill({ status: 500, contentType: 'text/html', body: 'broken' })],
    offline: [isSectionRequest, (route) => route.abort('internetdisconnected')],
    hang: [isSectionRequest, () => {}],
    blocked: [isModule, (route) => route.abort('blockedbyclient')]
  };
  for (const [name, [matcher, handler]] of Object.entries(broken)) {
    if (!want(name)) continue;
    await guard(name, () => withPage(k1Path(), {}, async (page, session) => {
      const hits = await intercept(page, matcher, handler);
      const net = watch(page);
      await openFilters(page);
      const box = await freeBox(page);
      await markDocument(page);
      const started = Date.now();
      await tick(page, box);
      while (!net.documents.length && Date.now() - started < 16000) await delay(200);
      const took = Date.now() - started;
      needHits(hits, 'request bị làm hỏng (' + name + ')');
      let state = null;
      let diff = ['không có lượt tải'];
      if (net.documents.length) {
        await newDocument(page);
        state = await snapshot(page);
        diff = differences(state, await serverSnapshot(page, session, page.url()));
      }
      verdict('fail-' + name, {
        full_load_happened: net.documents.length >= 1,
        url_is_filtered: paramsOf(page.url()).getAll(box.name).includes(box.value),
        keeps_q_prefix: keepsBase(page.url()),
        no_section_id: !paramsOf(page.url()).has('section_id'),
        page_matches_url: !diff.length
      }, { url: relative(page.url()), ms_to_load: net.documents.length ? took : null, hits: hits.count, diff });
    }));
  }
  if (want('product')) {
    await guard('product', () => withPage(k1Path(), {}, async (page) => {
      const hits = await intercept(page, isSectionRequest, async (route) => { await delay(3000); await route.continue(); });
      const net = watch(page);
      await openFilters(page);
      await ready(page);
      await tick(page, await freeBox(page));
      await page.waitForTimeout(200);
      await page.evaluate(() => document.querySelectorAll('.main-search dialog[open]').forEach((d) => d.close()));
      const link = page.locator('.main-search [data-facets-results] a[href*="/products/"]').first();
      const href = await link.getAttribute('href');
      const inFlight = net.inflight.size;
      await link.click();
      await page.waitForURL((u) => u.pathname.includes('/products/'), { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(5000);
      needHits(hits, 'request section bị làm chậm');
      if (!inFlight) throw new ToolError('không còn request đang chạy lúc bấm sản phẩm');
      verdict('fail-product', { on_the_product: new URL(page.url()).pathname === new URL(href, qa.STORE).pathname }, { clicked: relative(new URL(href, qa.STORE).href), now: relative(page.url()), documents: net.documents });
    }));
  }
}

/* ---------- cls ---------- */

function shiftRecorder() {
  window.qaShifts = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      window.qaShifts.push({ value: e.value, input: e.hadRecentInput,
        sources: e.sources.map((s) => s.node && (s.node.nodeName + '.' + String(s.node.className || '').split(' ')[0])).filter(Boolean) });
    }
  }).observe({ type: 'layout-shift', buffered: true });
}

const footerBox = (page) => page.evaluate(() => {
  const footer = document.querySelector('.shopify-section-group-footer-group') || [...document.querySelectorAll('footer')].pop();
  return footer ? { top: Math.round(footer.getBoundingClientRect().top), height: innerHeight, page: document.documentElement.scrollHeight } : null;
});

async function modeCls() {
  if (opts.browser !== 'chromium') throw new ToolError('cls chỉ đo được ở chromium (layout-shift)');
  if (!want('main')) return;
  await guard('main', async () => {
    // first pass only measures the page, so that the second one shows the footer in every state
    let height = 0;
    await withPage(k1Path(), {}, async (page) => {
      const box = await footerBox(page);
      if (!box) throw new ToolError('trang không có footer');
      height = box.page + 100;
    });
    await withPage(k1Path(), { height }, async (page) => {
      await page.context().addInitScript(shiftRecorder);
      const fonts = await intercept(page, isFont, (route) => route.abort());
      const hits = await intercept(page, isSectionRequest, async (route) => { await delay(1000); await route.continue(); });
      await visit(page, k1Path());
      const net = watch(page);
      needHits(fonts, 'font bị chặn');
      await openFilters(page);
      await ready(page);
      await closeDialogs(page);
      const start = await snapshot(page);
      let total = 0;
      const steps = [];
      const step = async (label, act) => {
        await qa.settle(page);
        const before = await footerBox(page);
        await page.evaluate(() => { window.qaShifts.length = 0; });
        const was = page.url();
        await act();
        await urlChanged(page, was);
        await idle(page, net);
        await closeDialogs(page);
        await page.waitForTimeout(800);
        const after = await footerBox(page);
        const shifts = await page.evaluate(() => window.qaShifts);
        const counted = shifts.filter((s) => !s.input);
        const value = counted.reduce((sum, s) => sum + s.value, 0);
        total += value;
        const state = await snapshot(page);
        steps.push({ label, cls: Number(value.toFixed(4)), cards: state.items.length, footerBefore: before.top, footerAfter: after.top, sources: [...new Set(counted.flatMap((s) => s.sources))].slice(0, 6) });
        if (before.top >= before.height) throw new ToolError(label + ': chân trang nằm ngoài màn hình trước thao tác (' + before.top + ' / ' + before.height + ')');
        return state;
      };
      const few = await step('few', async () => {
        await openFilters(page);
        const wanted = process.env.QA_FEW;
        const box = wanted
          ? await page.evaluate((pair) => [...document.querySelectorAll('.main-search form[data-facets-form] input[type="checkbox"]')]
            .filter((i) => i.name + '=' + i.value === pair).map((i) => ({ id: i.id }))[0], wanted)
          : await page.evaluate(() => [...document.querySelectorAll('.main-search form[data-facets-form] input[type="checkbox"]')]
            .filter((i) => !i.checked && !i.disabled && !/availability/.test(i.name))
            .map((i) => ({ id: i.id, n: Number((/\((\d+)\)/.exec(document.querySelector('label[for="' + i.id + '"]')?.textContent || '') || [0, 1e9])[1]) }))
            .sort((a, b) => a.n - b.n)[0]);
        if (!box) throw new ToolError('không có giá trị lọc cho bước ít thẻ');
        await tick(page, box);
      });
      const max = Number(process.env.QA_FEW_MAX || 2);
      if (!(few.items.length > 0 && few.items.length <= max && few.items.length < start.items.length)) {
        throw new ToolError('bước ít thẻ còn ' + few.items.length + ' thẻ (cần 1..' + max + '): đặt QA_FEW="filter.x=y"');
      }
      const zero = await step('zero', async () => {
        await openFilters(page);
        await typePrice(page, 'lte', '0.01');
        await page.keyboard.press('Enter');
      });
      if (zero.items.length) throw new ToolError('bước 0 thẻ còn ' + zero.items.length + ' thẻ');
      await step('clear-all', () => page.locator('.main-search [data-facets-results] [data-facets-clear]').first().click());
      needHits(hits, 'request section bị làm chậm', 3);
      verdict('cls', { section_cls_at_most_001: total <= 0.01 }, { total: Number(total.toFixed(4)), start_cards: start.items.length, viewport_height: height, fonts_blocked: fonts.count, steps });
    });
  });
}

/* ---------- main ---------- */

const want = (name) => !opts.cases || opts.cases.includes(name);

async function guard(name, run) {
  try {
    await run();
  } catch (e) {
    if (/^BLOCKED_429/.test(e.message)) throw e;
    toolError(opts.mode + '-' + name, { error: e.message.split('\n')[0].slice(0, 300) });
  }
}

const MODES = {
  probe: { run: modeProbe, cases: ['keys', 'u'] },
  snap: { run: modeSnap, cases: ['html', 'drawer', 'computed'] },
  diff: { run: modeDiff, cases: ['html', 'drawer', 'computed'] },
  states: { run: modeStates, cases: ['k1', 'k2', 'k3', 'k4', 'k5', 'none'] },
  p1: { run: modeP1, cases: ['k1', 'k2', 'page2', 'k3', 'k4'] },
  nojs: { run: modeNojs, cases: ['all', 'type'] },
  live: { run: modeLive, cases: ['main', 'zero', 'cross'] },
  history: { run: modeHistory, cases: ['main'] },
  race: { run: modeRace, cases: ['order', 'held', 'remount'] },
  fail: { run: modeFail, cases: ['500', 'offline', 'hang', 'blocked', 'product'] },
  cls: { run: modeCls, cases: ['main'] }
};

async function main() {
  const argv = process.argv.slice(2);
  if (!argv.length) {
    console.log(USAGE);
    process.exitCode = 2;
    return;
  }
  opts = { width: '-', browser: '-' };
  try {
    opts = parseArgs(argv);
    const mode = MODES[opts.mode];
    if (!mode) throw new ToolError('chế độ lạ: ' + opts.mode + '\n' + USAGE);
    const unknown = (opts.cases || []).filter((c) => !mode.cases.includes(c));
    if (unknown.length) throw new ToolError('ca lạ: ' + unknown.join(',') + ' (có: ' + mode.cases.join(',') + ')');
    if (opts.mode !== 'diff') qa = require('./preview.cjs');
    await mode.run();
    if (!verdicts && !toolErrors) throw new ToolError('không ca nào được chấm');
  } catch (e) {
    toolError(opts.mode || argv[0], { error: e.message.slice(0, 600) });
  }
  console.log('done failed=' + failed + ' toolErrors=' + toolErrors);
  process.exitCode = toolErrors ? 2 : failed ? 1 : 0;
}

main();
