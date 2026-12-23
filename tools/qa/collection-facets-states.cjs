/**
 * collection-facets-states.cjs — PRD-22 Task.04: aria-busy, vùng live, focus sau khi gỡ chip, CLS khi giữ chiều cao.
 * Chạy (từ tools/), một lượt = một chế độ x một bề rộng x một trình duyệt, < 100 s:
 *   timeout 110 env QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/collection-facets-states.cjs <chế độ> [--width 1440|375] [--browser chromium|webkit] [--case a,b]
 *     [--draft <thư mục nháp>] [--path P] [--paged P] [--scroll top|end]
 *
 * Chế độ (AC): busy (T04-N1; ca delay,ticks,http500,hang,zero,back,bfcache,pagelink — tách 2 lệnh) ·
 *   live (T04-A1; ca tick,sort,chip,clear-outside,back,close-fast) · chips (T04-A2; ca chips,clear-all,clear-outside,
 *   card-gone,card-gone-zero,quickview) · cls (T04-P1, chỉ chromium; ca le2,zero,clear,close,sort,early-close,early-close-zero).
 * --draft: phục vụ collection-facets-update.js từ thư mục nháp và chèn các luật `__results` của main-collection.liquid
 *   nháp (đo code chưa đưa vào theme; KHÔNG dùng để chấm chính thức). --path: mặc định /collections/all.
 * --paged: trang có phân trang cho ca pagelink. --scroll (cls): top = đầu trang; end = chân trang nằm trong viewport.
 * In "PASS|FAIL|ERR|SKIP|INFO <AC> <ca> <rộng> <trình duyệt> {số}". Thoát 0 PASS; 1 có FAIL; 2 không đo được.
 * Ca chặn/làm chậm request mà 0 lần khớp = ERR.
 */
const fs = require('fs');
const path = require('path');
const qa = require('./preview.cjs');

const MODES = {
  busy: { ac: 'T04-N1', cases: ['delay', 'ticks', 'http500', 'hang', 'zero', 'back', 'bfcache', 'pagelink'] },
  live: { ac: 'T04-A1', cases: ['tick', 'sort', 'chip', 'clear-outside', 'back', 'close-fast'] },
  chips: { ac: 'T04-A2', cases: ['chips', 'clear-all', 'clear-outside', 'card-gone', 'card-gone-zero', 'quickview'] },
  cls: { ac: 'T04-P1', cases: ['le2', 'zero', 'clear', 'close', 'sort', 'early-close', 'early-close-zero'] }
};
const GTE = 'filter.v.price.gte';
const LTE = 'filter.v.price.lte';
const CLS_LIMIT = 0.1;
const UPDATE_GLOB = '**/collection-facets-update.js*';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- arguments and report ---------- */

const argv = process.argv.slice(2);
const opts = { mode: argv[0], width: 1440, browser: 'chromium', path: '/collections/all', paged: '/collections/all-dresses?view=qa-main-collection', scroll: 'top' };
const tally = { PASS: 0, FAIL: 0, ERR: 0, SKIP: 0, INFO: 0 };

function parseArgs() {
  for (let i = 1; i < argv.length; i += 2) {
    const key = String(argv[i]).replace(/^--/, '');
    if (!['width', 'browser', 'case', 'path', 'paged', 'draft', 'scroll'].includes(key) || argv[i + 1] === undefined) throw new Error('tham số lạ hoặc thiếu giá trị: ' + argv[i]);
    opts[key] = argv[i + 1];
  }
  opts.width = Number(opts.width);
  opts.cases = opts.case ? opts.case.split(',') : MODES[opts.mode].cases;
  const unknown = opts.cases.filter((c) => !MODES[opts.mode].cases.includes(c));
  if (unknown.length) throw new Error('ca không có: ' + unknown.join(','));
  if (opts.mode === 'cls' && opts.browser !== 'chromium') throw new Error('cls chỉ đo được ở chromium (layout-shift)');
}

function report(status, name, data) {
  tally[status] += 1;
  console.log([status, MODES[opts.mode].ac, name, opts.width, opts.browser, opts.draft ? 'draft' : 'live', JSON.stringify(data)].join(' '));
}
function verdict(name, checks, data = {}) {
  const failed = Object.keys(checks).filter((key) => !checks[key]);
  report(failed.length ? 'FAIL' : 'PASS', name, failed.length ? { failed, ...data } : data);
}
const need = (condition, message) => {
  if (!condition) throw new Error('KHÔNG ĐO ĐƯỢC: ' + message);
};
const clean = (e) => {
  const secret = process.env.STORE_PASSWORD;
  const message = e.message.split('\n')[0];
  return secret ? message.split(secret).join('…') : message;
};

/* ---------- session, routes, page probes ---------- */

let session;
let page;
let net;
let log = []; // {type:'busy'|'swap', on, t} from every document of the page
let plan = null; // what to do with the next section requests: (index) => {delay, status, hang}
let planHits = 0;
let draftHits = 0;
let throttled = false;

const relative = (href) => {
  const url = new URL(href, qa.STORE);
  return url.pathname + url.search;
};
const withParams = (target, list) => {
  const url = new URL(target, qa.STORE);
  list.forEach(([key, value]) => url.searchParams.append(key, value));
  return url.pathname + url.search;
};
const pairs = (href) => JSON.stringify([...new URL(href, qa.STORE).searchParams].filter(([, v]) => v !== '')
  .map(([k, v]) => `${k}=${k.startsWith('filter.v.price.') ? Number(v) : v}`).sort());
const sameUrl = (a, b) => new URL(a, qa.STORE).pathname === new URL(b, qa.STORE).pathname && pairs(a) === pairs(b);

// runs in every document: aria-busy and result swaps go to Node, live-region writes and layout shifts stay in the page
function probes(css) {
  const post = (entry) => window.qaPost && window.qaPost({ ...entry, t: Date.now() });
  const LIVE = '[aria-live], [role="status"], [role="alert"], output';
  window.qaLive = [];
  window.qaShifts = [];
  window.qaKey = 0;
  addEventListener('keydown', () => { window.qaKey = performance.now(); }, true);
  new MutationObserver((records) => {
    const regions = new Set();
    for (const record of records) {
      const el = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!el) continue;
      if (record.type === 'attributes') {
        if (el.matches('[data-facets-results]')) post({ type: 'busy', on: el.getAttribute('aria-busy') === 'true' });
        continue;
      }
      if (el.matches('[data-facets-results]') && record.addedNodes.length) post({ type: 'swap' });
      const region = el.closest(LIVE);
      if (region) regions.add(region);
    }
    regions.forEach((region) => window.qaLive.push({
      region: region.dataset.facetsStatus || region.id || region.className || region.tagName,
      text: region.textContent.replace(/\s+/g, ' ').trim(),
      t: Date.now()
    }));
  }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-busy'] });
  const name = (node) => !node ? '?' : node.nodeType !== 1 ? '#text' : node.tagName.toLowerCase() + (node.classList[0] ? '.' + node.classList[0] : '');
  try {
    new PerformanceObserver((list) => list.getEntries().forEach((e) => window.qaShifts.push({
      value: e.value, input: e.hadRecentInput, at: window.qaKey ? Math.round(e.startTime - window.qaKey) : null,
      moved: e.sources.map((s) => `${name(s.node)} ${Math.round(s.previousRect.y)}->${Math.round(s.currentRect.y)}`)
    }))).observe({ type: 'layout-shift' });
  } catch (e) { /* no layout-shift outside chromium */ }
  if (css) document.addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: css })));
}

function draftCss() {
  const liquid = fs.readFileSync(path.join(opts.draft, 'sections', 'main-collection.liquid'), 'utf8');
  const sheet = (/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet/.exec(liquid) || [])[1] || '';
  const rules = sheet.match(/[^{}\n]*\.main-collection__results[^{}]*\{[^{}]*\}/g) || [];
  need(rules.length, 'file nháp không có luật .main-collection__results');
  console.log(`# nháp: ${rules.length} luật CSS __results`);
  return rules.join('\n');
}

async function open() {
  const small = opts.width < 768;
  session = await qa.openPreview({
    path: opts.path,
    browserName: opts.browser,
    viewport: { width: opts.width, height: small ? 812 : 900 },
    contextOptions: small ? { hasTouch: true } : {}
  });
  page = session.page;
  net = { documents: [], inflight: new Set(), errors: [] };
  const section = (url) => url.pathname.startsWith('/collections/') && url.searchParams.has('section_id');
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame() && !r.redirectedFrom()) net.documents.push({ url: relative(r.url()), t: Date.now() });
    if (section(new URL(r.url()))) net.inflight.add(r);
  });
  page.on('requestfinished', (r) => net.inflight.delete(r));
  page.on('requestfailed', (r) => net.inflight.delete(r));
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) net.inflight.forEach((r) => { if (r.frame() !== f) net.inflight.delete(r); }); });
  page.on('response', (r) => { if (r.status() === 429) throttled = true; });
  page.on('pageerror', (e) => net.errors.push(e.message.slice(0, 160)));
  await page.exposeFunction('qaPost', (entry) => log.push(entry));
  await page.addInitScript(probes, opts.draft ? draftCss() : '');
  await page.route(section, async (route) => {
    const step = plan && plan(planHits);
    if (!step) return route.continue().catch(() => {});
    planHits += 1;
    if (step.hang) return undefined; // never answered: the theme's own deadline has to act
    await sleep(step.delay || 0);
    if (step.status) return route.fulfill({ status: step.status, body: 'qa' }).catch(() => {});
    return route.continue().catch(() => {});
  });
  if (opts.draft) {
    const body = fs.readFileSync(path.join(opts.draft, 'assets', 'collection-facets-update.js'), 'utf8');
    await page.route(UPDATE_GLOB, (route) => {
      draftHits += 1;
      return route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' }, body });
    });
  }
  if (opts.mode === 'cls') await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort());
}

async function visit(target) {
  plan = null;
  const res = await qa.safeGoto(page, qa.STORE + target, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password khi mở ' + target);
  if (res && res.status() >= 400) throw new Error('HTTP ' + res.status() + ' ở ' + target);
  const ok = await page.waitForFunction(() => customElements.get('collection-facets') && document.querySelector('collection-facets'), null, { timeout: 8000 }).then(() => true, () => false);
  need(ok, 'trang không có collection-facets: ' + target);
  await qa.settle(page);
}

const drawer = () => page.locator('dialog[id^="FacetDrawer-"]').first();

// loads the module first, or a delayed request would be measured from the wrong moment
async function ready() {
  await page.evaluate(() => document.querySelector('collection-facets').load());
  const ok = await page.waitForFunction(() => !!document.querySelector('collection-facets').api, null, { timeout: 10000 }).then(() => true, () => false);
  need(ok, 'module chưa gắn');
  if (opts.draft) need(draftHits > 0, 'module nháp không được phục vụ (0 lần khớp)');
}

async function openDrawer() {
  if (await drawer().evaluate((el) => el.open)) return;
  await drawer().evaluate((el) => el.showModal()); // programmatic: does not scroll the page to the button
  await qa.settle(page);
}
const closeDrawer = async () => {
  await drawer().evaluate((el) => el.open && el.close());
  await qa.settle(page);
};

// no section request for `quiet` ms, then animations and the live-region delay are over
async function idle(quiet = 700) {
  const begun = Date.now();
  let since = Date.now();
  while (Date.now() - begun < 15000 && Date.now() - since < quiet) {
    if (net.inflight.size) since = Date.now();
    await sleep(100);
  }
  await page.waitForLoadState('load').catch(() => {});
  await qa.settle(page).catch(() => {});
}

// state of the live document, or of an HTML string
function viewInPage(html) {
  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : document;
  const root = doc.querySelector('collection-facets') || doc.body;
  const results = root.querySelector('[data-facets-results]') || root;
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  return {
    handles: [...results.querySelectorAll('li a[href*="/products/"]')]
      .map((a) => (/\/products\/([^?#/]+)/.exec(a.getAttribute('href')) || [])[1]).filter((h, i, list) => h !== list[i - 1]),
    count: text(root.querySelector('[data-facets-count]')),
    emptyText: text(results.querySelector('p')),
    boxes: [...root.querySelectorAll('input[type="checkbox"][name^="filter."]')]
      .map((i) => ({ name: i.name, value: i.value, checked: i.checked, disabled: i.disabled })),
    highest: Number(root.querySelector('[data-facets-range]')?.dataset.highestPrice || 0)
  };
}
const view = () => page.evaluate(viewInPage, null);
const truths = new Map();
async function truth(target) {
  const key = relative(target);
  if (!truths.has(key)) {
    const res = await qa.safeRequest(session.context.request, 'get', qa.STORE + key);
    if (!res.ok() || res.url().includes('/password')) throw new Error('không lấy được ' + key);
    truths.set(key, await page.evaluate(viewInPage, await res.text()));
  }
  return truths.get(key);
}
const matches = async (target) => {
  const [now, server] = [await view(), await truth(target)];
  return sameUrl(page.url(), target) && now.count === server.count && now.handles.join() === server.handles.join();
};

// enabled unchecked values, preferring one list filter (OR-ed, so none disables another)
async function freeBoxes(count) {
  const free = (await view()).boxes.filter((b) => !b.checked && !b.disabled && !/availability/.test(b.name));
  const groups = {};
  free.forEach((b) => (groups[b.name] = groups[b.name] || []).push(b));
  const chosen = (Object.values(groups).find((list) => list.length >= count) || free).slice(0, count);
  need(chosen.length === count, `cần ${count} ô lọc bật được, có ${chosen.length}`);
  return chosen;
}
const boxSelector = (box) => `input[name="${box.name}"][value="${box.value.replace(/["\\]/g, '\\$&')}"]`;
// the input is clicked from the page: the label may sit in a closed group
const tickBox = (box) => drawer().locator(boxSelector(box)).evaluate((input) => input.click());

async function typePrice(name, value) {
  await openDrawer();
  const input = drawer().locator(`input[name="${name}"]`);
  await input.evaluate((el) => { const d = el.closest('details'); if (d) d.open = true; });
  await qa.settle(page);
  await input.fill(String(value));
  const sentAt = Date.now();
  await input.press('Enter');
  return sentAt;
}

// a "from" price that leaves 1 or 2 cards, checked against the server
let fewPrice;
async function findFewPrice() {
  if (fewPrice) return fewPrice;
  const highest = (await view()).highest;
  need(highest > 0, 'không đọc được giá cao nhất');
  for (const factor of [1, 0.95, 0.85, 0.7, 0.5]) {
    const price = Math.floor(highest * factor);
    const count = (await truth(withParams(opts.path, [[GTE, price]]))).handles.length;
    if (count >= 1 && count <= 2) {
      fewPrice = price;
      return price;
    }
  }
  throw new Error('KHÔNG ĐO ĐƯỢC: không tìm được giá "từ" cho 1–2 thẻ');
}
const zeroUrl = () => withParams(opts.path, [[LTE, 1]]);

async function sortOther() {
  const value = await page.evaluate(() => [...document.querySelectorAll('[data-facets-sort] a')]
    .filter((a) => a.getAttribute('aria-current') !== 'true').map((a) => new URL(a.href).searchParams.get('sort_by'))
    .sort((a) => (a === 'price-ascending' ? -1 : 0))[0]);
  need(value, 'không có kiểu sắp xếp khác');
  await page.locator('.main-collection__sort-button').first().click();
  await qa.settle(page);
  await page.locator(`[data-facets-sort] a[href*="sort_by=${value}"]`).first().click();
  return value;
}

/* ---------- busy (T04-N1) ---------- */

const busyState = () => page.evaluate(() => {
  const el = document.querySelector('[data-facets-results]');
  return { busy: el.getAttribute('aria-busy'), opacity: Number(getComputedStyle(el).opacity) };
});
const busyEvents = (from) => log.filter((e) => e.t >= from).map((e) => (e.type === 'swap' ? 'swap' : e.on ? 'on' : 'off') + '@' + (e.t - from));

// busy from the send until after the swap, then gone, never dropped in between
function busyShape(from) {
  const events = log.filter((e) => e.t >= from);
  const on = events.findIndex((e) => e.type === 'busy' && e.on);
  const off = events.findIndex((e) => e.type === 'busy' && !e.on);
  const swaps = events.map((e, i) => (e.type === 'swap' ? i : -1)).filter((i) => i >= 0);
  return {
    setAtSend: on >= 0 && events[on].t - from < 500,
    removedOnce: events.filter((e) => e.type === 'busy' && !e.on).length === 1,
    removedAfterSwap: off >= 0 && swaps.length > 0 && off > swaps.at(-1)
  };
}

async function delayedTick(delay = 1500) {
  await visit(opts.path);
  await ready();
  const [box] = await freeBoxes(1);
  const to = withParams(opts.path, [[box.name, box.value]]);
  planHits = 0;
  plan = () => ({ delay });
  await openDrawer();
  log = [];
  const from = Date.now();
  await tickBox(box);
  return { box, to, from };
}

const BUSY = {
  async delay() {
    const { to, from } = await delayedTick();
    await sleep(1000);
    const mid = await busyState();
    await idle();
    const end = await busyState();
    need(planHits >= 1, 'request không bị làm trễ');
    verdict('delay-1500', { busyAtMid: mid.busy === 'true', ...busyShape(from), goneAtEnd: end.busy === null && end.opacity === 1, matches: await matches(to) },
      { mid, end, events: busyEvents(from) });
  },
  async ticks() {
    await visit(opts.path);
    await ready();
    const boxes = await freeBoxes(3);
    const to = withParams(opts.path, boxes.map((b) => [b.name, b.value]));
    planHits = 0;
    plan = (i) => ({ delay: [1500, 800, 200][i] ?? 0 });
    await openDrawer();
    log = [];
    const from = Date.now();
    for (const box of boxes) {
      await tickBox(box);
      await sleep(100);
    }
    await idle(2000);
    const end = await busyState();
    need(planHits === 3, 'cần 3 request, khớp ' + planHits);
    verdict('three-overlapping', { ...busyShape(from), goneAtEnd: end.busy === null, matches: await matches(to) }, { end, events: busyEvents(from) });
  },
  async http500() {
    await visit(opts.path);
    await ready();
    const [box] = await freeBoxes(1);
    const to = withParams(opts.path, [[box.name, box.value]]);
    planHits = 0;
    plan = () => ({ delay: 800, status: 500 });
    await openDrawer();
    log = [];
    net.documents = [];
    const from = Date.now();
    await tickBox(box);
    await sleep(500);
    const mid = await busyState();
    await sleep(2000);
    await idle();
    const end = await busyState();
    need(planHits >= 1, 'không request nào nhận 500');
    verdict('http-500', { busyWhileWaiting: mid.busy === 'true', oneLoad: net.documents.length === 1, goneAtEnd: end.busy === null, matches: await matches(to) },
      { documents: net.documents.length, requests: planHits, events: busyEvents(from) });
  },
  async hang() {
    await visit(opts.path);
    await ready();
    const [box] = await freeBoxes(1);
    const to = withParams(opts.path, [[box.name, box.value]]);
    planHits = 0;
    plan = () => ({ hang: true });
    await openDrawer();
    log = [];
    net.documents = [];
    const from = Date.now();
    await tickBox(box);
    await sleep(8000);
    const mid = await busyState();
    await sleep(4200);
    plan = null;
    await idle();
    const end = await busyState();
    need(planHits >= 1, 'không request nào bị treo');
    const after = net.documents[0] ? net.documents[0].t - from : null;
    verdict('hang-12s', { busyAt8s: mid.busy === 'true', oneLoad: net.documents.length === 1, loadedNear10s: after > 9000 && after < 11500, goneAtEnd: end.busy === null, matches: await matches(to) },
      { documents: net.documents.length, loadAfterMs: after, requests: planHits });
  },
  async zero() {
    await visit(opts.path);
    await ready();
    planHits = 0;
    plan = () => ({ delay: 1500 });
    log = [];
    const from = await typePrice(LTE, 1);
    await sleep(800);
    const mid = await busyState();
    await idle();
    const now = await view();
    const end = await busyState();
    const shown = await page.locator('[data-facets-results] p').first().isVisible().catch(() => false);
    need(planHits >= 1, 'request không bị làm trễ');
    verdict('filter-to-zero', { busyAtMid: mid.busy === 'true', ...busyShape(from), noCards: now.handles.length === 0, emptyLine: shown && !!now.emptyText, goneAtEnd: end.busy === null },
      { emptyText: now.emptyText, count: now.count });
  },
  async back() {
    const { to, from } = await delayedTick(4000);
    await sleep(500);
    const before = await busyState();
    plan = null;
    // a real link click, like a customer. page.goto is a typed address: on WebKit the fallback load overrides it (known limit)
    await page.locator('[data-facets-results] a.product-card__title').first().evaluate((el) => el.click());
    await page.waitForURL(/\/products\//, { waitUntil: 'load' });
    await page.evaluate(() => window.stop());
    await page.goBack({ waitUntil: 'load' });
    await sleep(1500);
    await idle();
    const end = await busyState();
    const persisted = await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.type);
    verdict('leave-midway-back', { wasBusy: before.busy === 'true', notStuck: end.busy === null && end.opacity === 1, matches: await matches(to) },
      { end, navigationType: persisted, at: relative(page.url()), events: busyEvents(from).slice(0, 6) });
  },
  // Playwright keeps no BFCache: the two events a real restore fires are dispatched by hand
  async bfcache() {
    const { to } = await delayedTick(3000);
    await sleep(400);
    const before = await busyState();
    plan = null;
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await sleep(100);
    const hidden = await busyState();
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await sleep(3500);
    await idle();
    const end = await busyState();
    verdict('pagehide-pageshow-simulated', { wasBusy: before.busy === 'true', clearedOnHide: hidden.busy === null, notStuck: end.busy === null, matches: await matches(to) },
      { before, hidden, end });
  },
  async pagelink() {
    await visit(opts.paged);
    await ready();
    const link = page.locator('[data-facets-results] nav a[href*="page=2"]').first();
    need(await link.count(), 'trang không có link trang 2: ' + opts.paged);
    const node = await link.elementHandle();
    const [box] = await freeBoxes(1);
    const want = withParams(opts.paged, [[box.name, box.value]]);
    planHits = 0;
    plan = () => ({ delay: 5000 });
    await openDrawer();
    await tickBox(box);
    await sleep(300);
    await drawer().evaluate((el) => el.close());
    await sleep(500);
    need(await node.evaluate((el) => el.isConnected), 'kết quả đã vẽ trước khi bấm link trang');
    const href = await node.getAttribute('href');
    net.documents = [];
    await node.click();
    await page.waitForLoadState('load');
    await sleep(1000);
    plan = null;
    need(planHits >= 1, 'request lọc không bị làm trễ');
    verdict('page-link-while-pending', { page1OfNewFilter: sameUrl(page.url(), want) }, { clickedHref: href, at: relative(page.url()), want });
  }
};

/* ---------- live (T04-A1) ---------- */

const resetLive = () => page.evaluate(() => { window.qaLive = []; });
async function judgeLive(name, expected, extra = {}) {
  await sleep(600);
  const writes = await page.evaluate(() => window.qaLive);
  const filled = writes.filter((w) => w.text);
  const count = (await view()).count;
  const digits = (s) => (s.match(/\d+/g) || []).join();
  verdict(name, {
    oneNonEmptyWrite: filled.length === 1,
    inExpectedRegion: filled.length > 0 && filled.every((w) => w.region === expected),
    textIsCount: filled.length > 0 && filled.at(-1).text === count && !!digits(count)
  }, { expected, writes: writes.map((w) => `${w.region}:"${w.text}"`), count, ...extra });
}
async function liveStart(target = opts.path) {
  await visit(target);
  await ready();
  planHits = 0;
  plan = () => ({ delay: 300 });
}

const LIVE = {
  async tick() {
    await liveStart();
    const boxes = await freeBoxes(2);
    await openDrawer();
    await resetLive();
    await tickBox(boxes[0]);
    await idle();
    await judgeLive('tick-panel-open', 'drawer');
    await resetLive();
    await tickBox(boxes[1]);
    await idle();
    await judgeLive('second-tick', 'drawer');
  },
  async sort() {
    await liveStart();
    await resetLive();
    await sortOther();
    await idle();
    await judgeLive('sort', 'page');
    await resetLive();
    await sortOther();
    await idle();
    await judgeLive('sort-same-count-again', 'page');
  },
  // chips exist only inside the filter panel
  async chip() {
    const start = await boxUrl(2);
    await liveStart(start);
    await openDrawer();
    await resetLive();
    await drawer().locator('[data-facets-chip]').first().click();
    await idle();
    await judgeLive('chip-removed-in-panel', 'drawer', { reading: 'chip chỉ có trong bảng nên vùng trong bảng' });
  },
  async 'clear-outside'() {
    await liveStart(zeroUrl());
    await resetLive();
    await page.locator('[data-facets-results] [data-facets-clear]').click();
    await idle();
    await judgeLive('clear-all-outside-panel', 'page');
  },
  async back() {
    await liveStart();
    const [box] = await freeBoxes(1);
    await openDrawer();
    await tickBox(box);
    await idle();
    await closeDrawer();
    await resetLive();
    await page.goBack({ waitUntil: 'commit' });
    await idle();
    await judgeLive('back-panel-closed', 'page');
  },
  async 'close-fast'() {
    await liveStart();
    const [box] = await freeBoxes(1);
    await openDrawer();
    await page.evaluate(() => {
      window.qaClose = null;
      const results = document.querySelector('[data-facets-results]');
      new MutationObserver((_, observer) => {
        observer.disconnect();
        const painted = performance.now();
        window.qaClose = Math.round(performance.now() - painted);
        document.querySelector('dialog[id^="FacetDrawer-"]').close();
      }).observe(results, { childList: true });
    });
    await resetLive();
    await tickBox(box);
    await idle();
    const closedAfter = await page.evaluate(() => window.qaClose);
    need(closedAfter !== null && closedAfter <= 50, 'không đóng được bảng trong 50 ms: ' + closedAfter);
    await judgeLive('close-within-50ms', 'page', { closedAfterMs: closedAfter });
  }
};

// URL with n values ticked, built from the unfiltered page
async function boxUrl(n) {
  await visit(opts.path);
  const boxes = await freeBoxes(n);
  return withParams(opts.path, boxes.map((b) => [b.name, b.value]));
}

/* ---------- chips (T04-A2) ---------- */

const focusInPage = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return { where: 'BODY' };
  const chips = [...document.querySelectorAll('[data-facets-chip]')];
  const rect = el.getBoundingClientRect();
  return {
    where: el.matches('[data-facets-chip]') ? `chip ${chips.indexOf(el) + 1}/${chips.length}` : el.matches('[data-facets-active]') ? 'data-facets-active'
      : el.tagName.toLowerCase() + (el.classList[0] ? '.' + el.classList[0] : ''),
    name: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50),
    inResults: !!el.closest('[data-facets-results]'),
    inPanel: !!el.closest('dialog[id^="FacetDrawer-"]'),
    onScreen: rect.bottom > 0 && rect.top < innerHeight
  };
};
const focus = () => page.evaluate(focusInPage);
// every animation frame until stop: a focus that falls to body and stays for a frame is seen
const sampleBody = () => page.evaluate(() => {
  window.qaBody = 0;
  const tick = () => {
    if (!document.activeElement || document.activeElement === document.body) window.qaBody += 1;
    window.qaRaf = requestAnimationFrame(tick);
  };
  cancelAnimationFrame(window.qaRaf);
  tick();
});
const bodyFrames = () => page.evaluate(() => { cancelAnimationFrame(window.qaRaf); return window.qaBody; });

async function pressAndSettle(locator) {
  await locator.focus();
  need((await focus()).where !== 'BODY', 'không focus được phần tử trước khi bấm');
  await sampleBody();
  await page.keyboard.press('Enter');
  await sleep(200);
  await idle();
  return { ...(await focus()), bodyFrames: await bodyFrames() };
}

// goes A -> B (same document), back to A; the caller focuses a card and calls goForward
async function cardGone(makeB) {
  await visit(opts.path);
  await ready();
  const a = await view();
  await makeB();
  await idle();
  await closeDrawer();
  const bUrl = relative(page.url());
  const b = await view();
  await page.goBack({ waitUntil: 'commit' });
  await idle();
  const gone = a.handles.find((h) => !b.handles.includes(h));
  need(gone, 'không thẻ nào biến mất giữa hai trạng thái');
  const card = page.locator(`[data-facets-results] li a[href*="/products/${gone}"]:not([tabindex="-1"]):visible`).first();
  await card.focus();
  need((await focus()).inResults, 'không focus được thẻ sản phẩm');
  await sampleBody();
  await page.goForward({ waitUntil: 'commit' });
  await sleep(200);
  await idle();
  const after = await focus();
  return { bUrl, gone, after: { ...after, bodyFrames: await bodyFrames() }, cards: b.handles.length };
}

const CHIPS = {
  async chips() {
    const start = await boxUrl(3);
    await visit(start);
    await ready();
    await openDrawer();
    const chips = drawer().locator('[data-facets-chip]');
    need((await chips.count()) === 3, 'cần 3 chip, có ' + (await chips.count()));
    const names = await chips.evaluateAll((list) => list.map((a) => a.getAttribute('aria-label')));
    const first = await pressAndSettle(chips.nth(1));
    const second = await pressAndSettle(chips.nth(1));
    const third = await pressAndSettle(chips.nth(0));
    verdict('middle-goes-next', { next: first.where === 'chip 2/2' && first.name.startsWith(names[2].slice(0, 50)), notBody: first.bodyFrames === 0 }, { pressed: 'chip 2/3', focus: first });
    verdict('last-goes-previous', { previous: second.where === 'chip 1/1' && second.name.startsWith(names[0].slice(0, 50)), notBody: second.bodyFrames === 0 }, { pressed: 'chip 2/2', focus: second });
    verdict('only-goes-region', { region: third.where === 'data-facets-active', notBody: third.bodyFrames === 0 }, { pressed: 'chip 1/1', focus: third });
  },
  async 'clear-all'() {
    await visit(await boxUrl(3));
    await ready();
    await openDrawer();
    const after = await pressAndSettle(drawer().locator('[data-facets-clear]').first());
    verdict('clear-all-panel', { notBody: after.where !== 'BODY' && after.bodyFrames === 0, inPanel: after.inPanel === true }, { focus: after });
  },
  async 'clear-outside'() {
    await visit(zeroUrl());
    await ready();
    const after = await pressAndSettle(page.locator('[data-facets-results] [data-facets-clear]'));
    verdict('clear-all-in-empty-results', { notBody: after.where !== 'BODY' && after.bodyFrames === 0 }, { focus: after });
  },
  async 'card-gone'() {
    const got = await cardGone(async () => {
      const [box] = await freeBoxes(1);
      await openDrawer();
      await tickBox(box);
    });
    verdict('focused-card-gone', { notBody: got.after.where !== 'BODY' && got.after.bodyFrames === 0 }, got);
  },
  async 'card-gone-zero'() {
    const got = await cardGone(() => typePrice(LTE, 1));
    verdict('focused-card-gone-to-zero', { notBody: got.after.where !== 'BODY' && got.after.bodyFrames === 0 }, got);
  },
  async quickview() {
    if (opts.width < 768) return report('SKIP', 'quickview', { reason: 'xem nhanh ẩn dưới 48em' });
    await visit(opts.path);
    await ready();
    const before = await view();
    const price = await findFewPrice();
    const kept = (await truth(withParams(opts.path, [[GTE, price]]))).handles;
    const gone = before.handles.find((h) => !kept.includes(h));
    need(gone, 'không có thẻ nào sẽ biến mất');
    planHits = 0;
    plan = () => ({ delay: 4000 });
    await typePrice(GTE, price);
    await drawer().evaluate((el) => el.close());
    await sleep(300);
    const card = page.locator('[data-facets-results] [data-product-card]').filter({ has: page.locator(`a[href*="/products/${gone}"]`) }).first();
    await card.hover();
    const opener = card.locator('a[data-quick-view]').first();
    need(await opener.count(), 'thẻ không có nút xem nhanh');
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('#quick-view-dialog');
    need(await dialog.and(page.locator('[open]')).waitFor({ timeout: 3000 }).then(() => true, () => false), 'xem nhanh không mở');
    const openFocus = await focus();
    await sleep(4000);
    await idle();
    need(!(await view()).handles.includes(gone), 'lưới chưa bị thay khi xem nhanh đang mở');
    const replaced = await focus();
    const stillOpen = await dialog.evaluate((el) => el.open);
    await page.keyboard.press('Escape');
    await sleep(600);
    await qa.settle(page);
    const closed = await focus();
    verdict('quick-view-while-pending', { stillOpen, notBodyOpen: openFocus.where !== 'BODY' && replaced.where !== 'BODY', notBodyClosed: closed.where !== 'BODY' },
      { opened: openFocus, gridReplaced: replaced, closed });
  }
};

/* ---------- cls (T04-P1) ---------- */

async function scrollForCase() {
  if (opts.scroll !== 'end') return;
  await page.evaluate(() => {
    const footer = document.querySelector('[data-facets-results]').getBoundingClientRect().bottom + scrollY;
    scrollTo({ top: footer - innerHeight / 2, behavior: 'instant' });
  });
  await qa.settle(page);
}

// runs the action and sums the shifts it caused
async function measure(name, act, extra = {}) {
  await sleep(700);
  await page.evaluate(() => { window.qaShifts = []; });
  const scrollBefore = await page.evaluate(() => Math.round(scrollY));
  await act();
  await sleep(300);
  await idle(1000);
  await sleep(600);
  const got = await page.evaluate(() => {
    const results = document.querySelector('[data-facets-results]');
    const last = results.lastElementChild;
    return {
      shifts: window.qaShifts,
      blankBelow: last ? Math.round(results.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom) : null,
      minHeight: getComputedStyle(results).minHeight,
      scroll: Math.round(scrollY),
      cards: results.querySelectorAll('[data-product-card]').length
    };
  });
  const sum = (list) => Math.round(list.reduce((total, s) => total + s.value, 0) * 10000) / 10000;
  const counted = got.shifts.filter((s) => !s.input);
  verdict(name, { cls: sum(counted) <= CLS_LIMIT }, {
    cls: sum(counted), clsInclInput: sum(got.shifts), scrollPos: opts.scroll, scroll: [scrollBefore, got.scroll], cards: got.cards,
    blankBelowPx: got.blankBelow, minHeight: got.minHeight, moved: counted.slice(0, 3).map((s) => ({ v: Math.round(s.value * 1000) / 1000, msAfterKey: s.at, el: s.moved.slice(0, 3) })), ...extra
  });
}

async function clsStart(target = opts.path) {
  await visit(target);
  await ready();
  planHits = 0;
  plan = () => ({ delay: 1500 });
}
const delayed = () => need(planHits >= 1, 'request không bị làm trễ');

async function priceCase(name, field, value, after) {
  await clsStart();
  await scrollForCase();
  await openDrawer();
  await measure(name, async () => {
    await typePrice(field, value);
    if (after) await after();
  });
  delayed();
}

const CLS = {
  async le2() {
    await clsStart();
    await priceCase('filter-to-le2', GTE, await findFewPrice());
  },
  async zero() { await priceCase('filter-to-0', LTE, 1); },
  async clear() {
    await clsStart(zeroUrl());
    await measure('clear-all-from-empty', () => page.locator('[data-facets-results] [data-facets-clear]').click());
    delayed();
    await clsStart(zeroUrl());
    await openDrawer();
    await measure('clear-all-in-panel', () => drawer().locator('[data-facets-clear]').first().click());
    delayed();
  },
  async close() {
    await clsStart();
    const price = await findFewPrice();
    await scrollForCase();
    await typePrice(GTE, price);
    await idle();
    delayed();
    await measure('close-panel-after-le2', () => page.keyboard.press('Escape'));
  },
  async sort() {
    await clsStart();
    await measure('sort', sortOther);
    delayed();
  },
  async 'early-close'() {
    await clsStart();
    const price = await findFewPrice();
    await priceCase('close-before-le2-arrives', GTE, price, async () => {
      await sleep(150);
      await page.keyboard.press('Escape');
    });
  },
  async 'early-close-zero'() {
    await priceCase('close-before-0-arrives', LTE, 1, async () => {
      await sleep(150);
      await page.keyboard.press('Escape');
    });
  }
};

/* ---------- main ---------- */

const RUNNERS = { busy: BUSY, live: LIVE, chips: CHIPS, cls: CLS };

async function main() {
  if (!MODES[opts.mode]) {
    console.log('Cách dùng: node qa/collection-facets-states.cjs <busy|live|chips|cls> [--width 1440|375] [--browser chromium|webkit] [--case a,b] [--draft dir] [--path P] [--paged P] [--scroll top|end]');
    return 2;
  }
  parseArgs();
  console.log(`# ${opts.mode} AC: ${MODES[opts.mode].ac} | ca: ${opts.cases.join(',')} | ${opts.draft ? 'code nháp (không chấm chính thức)' : 'code trên theme'}`);
  await open();
  for (const name of opts.cases) {
    const started = Date.now();
    try {
      await RUNNERS[opts.mode][name]();
    } catch (e) {
      report('ERR', name, { error: clean(e) });
    }
    plan = null;
    if (throttled) {
      report('ERR', name, { error: 'storefront trả 429: dừng, không thăm dò' });
      break;
    }
    console.log(`#   ${name}: ${Math.round((Date.now() - started) / 1000)} s`);
  }
  if (net.errors.length) report('INFO', 'pageerror', { errors: net.errors.slice(0, 5) });
  await session.browser.close();
  console.log(`# PASS=${tally.PASS} FAIL=${tally.FAIL} ERR=${tally.ERR} SKIP=${tally.SKIP} INFO=${tally.INFO}` + (opts.draft ? ` | module nháp phục vụ ${draftHits} lần` : ''));
  if (tally.ERR) return 2;
  if (tally.FAIL) return 1;
  return tally.SKIP && !tally.PASS ? 2 : tally.PASS ? 0 : 2;
}

main().then((code) => process.exit(code), async (e) => {
  console.error(clean(e));
  if (session) await session.browser.close().catch(() => {});
  process.exit(2);
});
