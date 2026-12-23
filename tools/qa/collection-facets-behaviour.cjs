/**
 * collection-facets-behaviour.cjs — PRD-22 Task.03a: lịch sử, đua request, đường lui, 0 kết quả, focus.
 * Chạy (từ tools/), một lượt = một chế độ x một bề rộng x một trình duyệt, < 90 s:
 *   timeout 110 env QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/collection-facets-behaviour.cjs <chế độ> [--width 1440|375] [--browser chromium|webkit] [--case a,b] [--path P] [--paged P]
 *
 * Chế độ (AC): history (T03a-N3; ca base,reload,product,hash,page2) · race (T03a-N4) ·
 *   fallback (T03a-N5; ca a,b,c,d,e,f) · zero (T03a-N6) · focus (T03a-A1; ca stay,zero).
 * --path: trang chính (mặc định F1 /collections/all). --paged: trang có phân trang cho history/page2 (mặc định F2).
 * `node qa/collection-facets-behaviour.cjs --self-test` thử phần so sánh thuần, không cần mạng.
 *
 * "Khớp URL" = so trang với HTML máy chủ render ở đúng URL đó (lưới, số, ô tick, chip, kiểu sắp xếp).
 * URL so theo cặp tham số, bỏ tham số rỗng. In "PASS|FAIL|ERR|SKIP|INFO <AC> <ca> <rộng> <trình duyệt> {số}".
 * Ca chặn/làm chậm/đổi request in số lần khớp; 0 lần = ERR. 429 trong trang: chạy lại ca một lần rồi mới bật cầu dao.
 * Chứng minh bắt được lỗi (2026-12-24): mỗi chế độ đã chạy trên trang giả lập với bản JS cố ý làm hỏng và ra FAIL.
 * Thoát 0 PASS; 1 có FAIL; 2 không đo được (ERR, SKIP, chưa có loader, sai cách gọi).
 */

const F1 = '/collections/all';
const F2 = '/collections/all-dresses?view=qa-main-collection';
const PRICE_GTE = 'filter.v.price.gte';
const ZERO_PRICE = '999999999';
const FAKE_HOST = 'qa-assets.test';
const FACETS_SRC = /(["'])(?:https?:)?(?:\/\/[^"'\s/]+)?(\/(?:[^"'\s]*\/)?collection-facets(?:-update)?\.js(?:\?[^"'\s]*)?)\1/g;

const MODES = {
  history: { ac: 'T03a-N3', cases: ['base', 'reload', 'product', 'hash', 'page2'] },
  race: { ac: 'T03a-N4', cases: ['race'] },
  fallback: { ac: 'T03a-N5', cases: ['a', 'b', 'c', 'd', 'e', 'f'] },
  zero: { ac: 'T03a-N6', cases: ['zero'] },
  focus: { ac: 'T03a-A1', cases: ['stay', 'zero'] }
};

/* ---------- pure helpers (covered by --self-test) ---------- */

const pairs = (href) => [...new URL(href, 'http://x').searchParams]
  .filter(([, value]) => value !== '')
  // the server prints a price as "500.0", the customer's URL may say "500"
  .map(([key, value]) => `${key}=${key.startsWith('filter.v.price.') ? Number(value) : value}`)
  .sort();
const samePairs = (a, b) => JSON.stringify(pairs(a)) === JSON.stringify(pairs(b));
const sameUrl = (a, b) => new URL(a, 'http://x').pathname === new URL(b, 'http://x').pathname && samePairs(a, b);
const relative = (href) => {
  const url = new URL(href, 'http://x');
  return url.pathname + url.search;
};
const withParams = (target, list) => {
  const url = new URL(target, 'http://x');
  list.forEach(([key, value]) => url.searchParams.append(key, value));
  return url.pathname + url.search;
};

const VIEW_PARTS = ['handles', 'count', 'selected', 'boxes', 'chips', 'sortLabel', 'sortCurrent'];
// names of the parts that differ; the disabled state of a focused input is not compared (it is deferred on purpose)
function diffViews(a, b, focused = '') {
  const norm = (view, part) => JSON.stringify(part === 'boxes'
    ? view.boxes.map((box) => [box.key, box.checked, box.key === focused ? '-' : box.disabled, box.label])
    : view[part]);
  return VIEW_PARTS.filter((part) => norm(a, part) !== norm(b, part));
}

// renders of an older result that happened after the newest result was on screen
function staleAfter(sequence, final) {
  const first = sequence.indexOf(final);
  return first < 0 ? null : sequence.slice(first).filter((entry) => entry !== final).length;
}

const kept = (before, after) => ({
  sameNode: after.same,
  focused: after.focused,
  still: Math.abs(after.top - before.top) <= 1,
  groups: JSON.stringify(after.open) === JSON.stringify(before.open)
});

const exitCode = (t) => {
  if (t.ERR) return 2;
  if (t.FAIL) return 1;
  return t.SKIP || !t.PASS ? 2 : 0;
};

function selfTest() {
  const view = { handles: ['a', 'b'], count: '2', selected: '1', boxes: [{ key: 'k=1', checked: true, disabled: false, label: 'x (2)' }], chips: ['k=1'], sortLabel: 's', sortCurrent: ['m'] };
  const other = (patch) => ({ ...view, ...patch });
  const disabled = other({ boxes: [{ ...view.boxes[0], disabled: true }] });
  const at = { same: true, focused: true, top: 100, open: [true, false] };
  const allTrue = (o) => Object.values(o).every(Boolean);
  const cases = [
    ['pairs order', samePairs('/c?a=1&b=2', '/c?b=2&a=1'), true],
    ['pairs empty price ignored', samePairs('/c?a=1&filter.v.price.gte=&filter.v.price.lte=', '/c?a=1'), true],
    ['pairs price format', samePairs('/c?filter.v.price.gte=500', '/c?filter.v.price.gte=500.00'), true],
    ['pairs price value', samePairs('/c?filter.v.price.gte=500', '/c?filter.v.price.gte=501'), false],
    ['pairs missing', samePairs('/c?a=1', '/c?a=1&b=2'), false],
    ['pairs repeated', samePairs('/c?a=1&a=2', '/c?a=1'), false],
    ['url path differs', sameUrl('/c?a=1', '/d?a=1'), false],
    ['view equal', diffViews(view, other({})).length === 0, true],
    ['view grid order', diffViews(view, other({ handles: ['b', 'a'] })).join() === 'handles', true],
    ['view chip stays', diffViews(view, other({ chips: [] })).length === 0, false],
    ['focused disabled skipped', diffViews(view, disabled, 'k=1').length === 0, true],
    ['disabled counted', diffViews(view, disabled).length === 0, false],
    ['no stale render', staleAfter(['0', '3', '3'], '3') === 0, true],
    ['stale after final', staleAfter(['0', '3', '1'], '3') === 0, false],
    ['final never shown', staleAfter(['0', '1'], '3') === null, true],
    ['focus kept', allTrue(kept(at, { ...at, top: 101 })), true],
    ['focus moved 2px', allTrue(kept(at, { ...at, top: 102 })), false],
    ['node replaced', allTrue(kept(at, { ...at, same: false })), false],
    ['group toggled', allTrue(kept(at, { ...at, open: [true, true] })), false],
    ['exit pass', exitCode({ PASS: 1, FAIL: 0, ERR: 0, SKIP: 0 }) === 0, true],
    ['exit fail', exitCode({ PASS: 1, FAIL: 1, ERR: 0, SKIP: 0 }) === 1, true],
    ['exit err wins', exitCode({ PASS: 1, FAIL: 1, ERR: 1, SKIP: 0 }) === 2, true],
    ['nothing measured', exitCode({ PASS: 0, FAIL: 0, ERR: 0, SKIP: 0 }) === 0, false],
    ['src rewrite', '<script src="//s.test/cdn/shop/t/1/assets/collection-facets.js?v=1"> data-update-src="/assets/collection-facets-update.js"'.match(FACETS_SRC).length === 2, true]
  ];
  const bad = cases.filter(([, got, want]) => got !== want);
  bad.forEach(([name, got]) => console.log('FAIL self-test', name, '-> got', got));
  console.log(`self-test: ${cases.length - bad.length}/${cases.length} đúng`);
  return bad.length ? 1 : 0;
}

/* ---------- arguments and report ---------- */

function parseArgs(argv) {
  const opts = { mode: argv[0] };
  for (let i = 1; i < argv.length; i += 2) {
    const key = String(argv[i]).replace(/^--/, '');
    if (!['width', 'browser', 'case', 'path', 'paged'].includes(key) || argv[i + 1] === undefined) throw new Error('tham số lạ hoặc thiếu giá trị: ' + argv[i]);
    opts[key] = argv[i + 1];
  }
  opts.width = Number(opts.width || 1440);
  opts.browser = opts.browser || 'chromium';
  opts.main = opts.path || F1;
  opts.paged = opts.paged || F2;
  opts.cases = opts.case ? opts.case.split(',') : MODES[opts.mode].cases;
  const unknown = opts.cases.filter((c) => !MODES[opts.mode].cases.includes(c));
  if (unknown.length) throw new Error('ca không có: ' + unknown.join(','));
  return opts;
}

const tally = { PASS: 0, FAIL: 0, ERR: 0, SKIP: 0, INFO: 0 };
let run = null;
let currentCase = '';
let qa; // preview.cjs, loaded only when a browser is needed

function reproLine() {
  const base = process.env.QA_BASE || 'http://127.0.0.1:9239';
  const extra = ['path', 'paged'].filter((k) => process.argv.includes('--' + k)).map((k) => ` --${k} "${run[k]}"`).join('');
  return `cd tools && timeout 110 env QA_BASE=${base} STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/collection-facets-behaviour.cjs ${run.mode} --case ${currentCase} --width ${run.width} --browser ${run.browser}${extra}`;
}

function report(status, name, data) {
  tally[status] += 1;
  console.log([status, MODES[run.mode].ac, name, run.width, run.browser, JSON.stringify(data)].join(' '));
  if (status === 'FAIL') console.log('  repro: ' + reproLine());
}

function verdict(name, checks, data = {}) {
  const failed = Object.keys(checks).filter((key) => !checks[key]);
  report(failed.length ? 'FAIL' : 'PASS', name, failed.length ? { failed, ...data } : data);
}

// the case could not be produced (nothing matched, data missing): never a pass, never a theme failure
const need = (condition, message) => {
  if (!condition) throw new Error('KHÔNG ĐO ĐƯỢC: ' + message);
};

// the theme did not do what the step needs before it can be judged further: a FAIL, not a measuring problem
class Broken extends Error {}
const must = (condition, message) => {
  if (!condition) throw new Broken(message);
};

/* ---------- browser helpers ---------- */

let session = null;
let throttled = 0;

function watch(page) {
  const net = { documents: [], sections: [], inflight: new Set(), scripts: [], errors: [] };
  page.on('request', (r) => {
    const url = r.url();
    if (r.isNavigationRequest() && r.frame() === page.mainFrame() && !r.redirectedFrom()) net.documents.push(relative(url));
    if (/[?&]section_id=/.test(url) && url.includes('/collections/')) {
      net.sections.push(relative(url));
      net.inflight.add(r);
    }
    if (r.resourceType() === 'script') net.scripts.push(url);
  });
  page.on('requestfinished', (r) => net.inflight.delete(r));
  page.on('requestfailed', (r) => net.inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) throttled += 1; });
  page.on('pageerror', (e) => net.errors.push(e.message.slice(0, 160)));
  return net;
}

async function start(target) {
  const small = run.width < 768;
  const opened = await qa.openPreview({
    path: target,
    browserName: run.browser,
    viewport: { width: run.width, height: small ? 812 : 900 },
    contextOptions: small ? { hasTouch: true } : {}
  });
  session = { ...opened, net: watch(opened.page) };
  await assertUpgraded(session.page);
  return session;
}

async function assertUpgraded(page) {
  const ok = await page.waitForFunction(() => customElements.get('collection-facets') && document.querySelector('collection-facets'), null, { timeout: 8000 })
    .then(() => true, () => false);
  need(ok, 'trang chưa có loader (collection-facets chưa nâng cấp) ở ' + relative(page.url()));
}

async function visit(page, target, waitUntil = 'load') {
  const res = await qa.safeGoto(page, qa.STORE + target, { waitUntil });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password khi mở ' + target);
  if (res && res.status() >= 400) throw new Error('HTTP ' + res.status() + ' ở ' + target);
}

// no section request for `quiet` ms, then animations done
async function idle(page, net, quiet = 700) {
  const begun = Date.now();
  let since = Date.now();
  while (Date.now() - begun < 15000 && Date.now() - since < quiet) {
    if (net.inflight.size) since = Date.now();
    await page.waitForTimeout(100);
  }
  await page.waitForLoadState('load').catch(() => {});
  await qa.settle(page).catch(() => {});
}

const reaches = (page, expected, timeout = 12000) => page
  .waitForURL((url) => samePairs(url.href, expected), { timeout, waitUntil: 'commit' })
  .then(() => true, () => false);

// Runs inside the page: state of the live document, or of an HTML string
function viewInPage(html) {
  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : document;
  const root = doc.querySelector('collection-facets') || doc.body;
  const all = (selector, from = root) => [...from.querySelectorAll(selector)];
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const query = (a) => [...new URL(a.getAttribute('href'), 'http://x').searchParams]
    .filter(([key, value]) => value !== '' && key !== 'section_id').map(([key, value]) => `${key}=${value}`).sort().join('&');
  const results = root.querySelector('[data-facets-results]') || root;
  return {
    handles: all('li', results).filter((li) => !li.parentElement.closest('li'))
      .map((li) => li.querySelector('a[href*="/products/"]')).filter(Boolean)
      .map((a) => (/\/products\/([^?#/]+)/.exec(a.getAttribute('href')) || [])[1]),
    count: text(root.querySelector('[data-facets-count]')),
    selected: text(root.querySelector('[data-facets-selected]')),
    boxes: all('input[type="checkbox"][name^="filter."]').map((input) => ({
      key: `${input.name}=${input.value}`,
      name: input.name,
      value: input.value,
      filter: input.closest('[data-filter]')?.dataset.filter || input.name,
      checked: input.checked,
      disabled: input.disabled,
      label: text(input.id ? root.querySelector(`label[for="${CSS.escape(input.id)}"]`) : input.closest('label'))
    })),
    chips: all('[data-facets-chip]').map(query),
    sortLabel: text(root.querySelector('[data-facets-sort-label]')),
    sortCurrent: all('[data-facets-sort] a[aria-current="true"]').map((a) => new URL(a.getAttribute('href'), 'http://x').searchParams.get('sort_by'))
  };
}

const view = (page) => page.evaluate(viewInPage, null);

const truths = new Map();
// what the server renders for a URL: the reference every state is compared with
async function truth(target) {
  const key = relative(target);
  if (!truths.has(key)) {
    const res = await qa.safeRequest(session.context.request, 'get', qa.STORE + key);
    if (!res.ok() || res.url().includes('/password')) throw new Error('không lấy được ' + key + ' (HTTP ' + res.status() + ')');
    const state = await session.page.evaluate(viewInPage, await res.text());
    truths.set(key, state);
  }
  return truths.get(key);
}

async function matches(expectedUrl, focused = '') {
  const { page } = session;
  const diff = diffViews(await view(page), await truth(expectedUrl), focused);
  return { url: sameUrl(page.url(), expectedUrl), diff };
}

const filterButton = (page) => page.locator('[commandfor^="FacetDrawer-"][command="show-modal"]').first();
const drawer = (page) => page.locator('dialog[id^="FacetDrawer-"]').first();

async function openDialog(page, button, dialog) {
  if (await dialog.evaluate((el) => el.open)) return;
  await button.click();
  const opened = await dialog.and(page.locator('[open]')).waitFor({ timeout: 2000 }).then(() => true, () => false);
  if (!opened) await dialog.evaluate((el) => el.showModal());
  await qa.settle(page);
}
const openDrawer = (page) => openDialog(page, filterButton(page), drawer(page));
const closeDialogs = async (page) => {
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await qa.settle(page);
};

const byValue = (name, value) => `input[name="${name}"][value="${String(value).replace(/["\\]/g, '\\$&')}"]`;

async function tick(page, box) {
  await openDrawer(page);
  const input = drawer(page).locator(byValue(box.name, box.value));
  const group = input.locator('xpath=ancestor::details[1]');
  if ((await group.count()) && !(await group.evaluate((el) => el.open))) await group.locator('summary').first().click();
  const id = await input.getAttribute('id');
  if (id) await page.locator(`label[for="${id}"]`).click();
  else await input.click();
}

// picks a sort value other than the current one; returns it
async function sortOther(page, prefer = 'price-ascending') {
  const info = await page.evaluate(() => {
    const links = [...document.querySelectorAll('[data-facets-sort] a')];
    const value = (a) => new URL(a.href).searchParams.get('sort_by');
    return { dialog: links[0]?.closest('dialog')?.id || '', values: links.filter((a) => a.getAttribute('aria-current') !== 'true').map(value) };
  });
  need(info.values.length, 'không có link sắp xếp nào khác kiểu hiện tại');
  const value = info.values.includes(prefer) ? prefer : info.values[0];
  if (info.dialog) await openDialog(page, page.locator(`[commandfor="${info.dialog}"][command^="show"]`).first(), page.locator(`[id="${info.dialog}"]`));
  await page.locator(`[data-facets-sort] a[href*="sort_by=${value}"]`).first().click();
  return value;
}

// enabled, unchecked values, preferring one list filter (its values are OR-ed, so none gets disabled by another)
async function freeBoxes(page, count) {
  const free = (await view(page)).boxes.filter((b) => !b.checked && !b.disabled && !/availability/.test(b.name));
  const groups = {};
  free.forEach((b) => (groups[b.name] = groups[b.name] || []).push(b));
  const big = Object.values(groups).find((list) => list.length >= count);
  const chosen = (big || free).slice(0, count);
  need(chosen.length === count, `cần ${count} ô lọc bật được, có ${chosen.length}`);
  return chosen;
}

/* ---------- history (T03a-N3) ---------- */

// A -> filter B -> sort C -> remove chip D; returns the four URLs
async function walk() {
  const { page, net } = session;
  const urls = { A: relative(page.url()) };
  const [box] = await freeBoxes(page, 1);
  await tick(page, box);
  urls.B = withParams(urls.A, [[box.name, box.value]]);
  must(await reaches(page, urls.B), 'tick không đưa tới URL ' + urls.B);
  await idle(page, net);
  await closeDialogs(page);
  const value = await sortOther(page);
  urls.C = withParams(urls.B, [['sort_by', value]]);
  must(await reaches(page, urls.C), 'sắp xếp không đưa tới URL ' + urls.C);
  await idle(page, net);
  await closeDialogs(page);
  await openDrawer(page);
  await drawer(page).locator('[data-facets-chip]').first().click();
  urls.D = withParams(urls.A, [['sort_by', value]]);
  must(await reaches(page, urls.D), 'gỡ chip không đưa tới URL ' + urls.D);
  await idle(page, net);
  await closeDialogs(page);
  return urls;
}

async function step(direction, expected) {
  const { page, net } = session;
  await (direction === 'back' ? page.goBack({ waitUntil: 'commit' }) : page.goForward({ waitUntil: 'commit' }));
  await reaches(page, expected, 6000);
  await idle(page, net);
  return matches(expected);
}

async function walkSteps(name, plan) {
  const bad = [];
  for (const [index, [direction, key, expected]] of plan.entries()) {
    const got = await step(direction, expected);
    if (!got.url || got.diff.length) bad.push({ step: `${index + 1}:${direction}->${key}`, urlOk: got.url, diff: got.diff, at: relative(session.page.url()) });
  }
  verdict(name, { everyStepMatches: !bad.length }, { steps: plan.length, bad, documents: session.net.documents.length, fetches: session.net.sections.length, pageErrors: session.net.errors });
}

// the states must differ, or a step that does nothing would still "match"
async function assertDistinct(urls, keys) {
  for (let i = 1; i < keys.length; i += 1) {
    need(diffViews(await truth(urls[keys[i - 1]]), await truth(urls[keys[i]])).length, `trạng thái ${keys[i - 1]} và ${keys[i]} không phân biệt được`);
  }
}

const HISTORY = {
  async base() {
    await start(run.main);
    const u = await walk();
    await assertDistinct(u, ['A', 'B', 'C', 'D']);
    await walkSteps('back3-forward3', [['back', 'C', u.C], ['back', 'B', u.B], ['back', 'A', u.A], ['forward', 'B', u.B], ['forward', 'C', u.C], ['forward', 'D', u.D]]);
  },
  async reload() {
    await start(run.main);
    const u = await walk();
    await step('back', u.C);
    await qa.guardRequest(session.page.url());
    await session.page.reload({ waitUntil: 'load' });
    await assertUpgraded(session.page);
    session.net.documents.length = 0;
    await walkSteps('reload-at-C', [['back', 'B', u.B], ['back', 'A', u.A]]);
  },
  async product() {
    await start(run.main);
    const u = await walk();
    await step('back', u.C);
    const { page } = session;
    const href = await page.locator('[data-facets-results] li a[href*="/products/"]').first().getAttribute('href');
    await visit(page, relative(href));
    await walkSteps('product-page-back', [['back', 'C', u.C], ['back', 'B', u.B]]);
  },
  async hash() {
    await start(run.main);
    const { page, net } = session;
    const [box] = await freeBoxes(page, 1);
    const from = relative(page.url());
    await tick(page, box);
    const to = withParams(from, [[box.name, box.value]]);
    must(await reaches(page, to), 'tick không đưa tới URL ' + to);
    await idle(page, net);
    await closeDialogs(page);
    await page.evaluate(() => {
      window.qaPops = 0;
      addEventListener('popstate', () => { window.qaPops += 1; });
      const link = Object.assign(document.createElement('a'), { href: '#', textContent: 'qa hash', id: 'qa-hash' });
      link.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647';
      document.body.append(link);
    });
    const before = { fetches: net.sections.length, documents: net.documents.length };
    await page.locator('#qa-hash').click();
    await page.waitForTimeout(1500);
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForTimeout(1500);
    const pops = await page.evaluate(() => window.qaPops);
    need(pops > 0, 'link # không bắn popstate');
    await page.locator('#qa-hash').evaluate((el) => el.remove());
    const extra = { fetches: net.sections.length - before.fetches, documents: net.documents.length - before.documents };
    const got = await matches(to);
    verdict('hash-link', { noRequest: !extra.fetches && !extra.documents, stateKept: got.url && !got.diff.length }, { popstate: pops, ...extra, diff: got.diff });
  },
  async page2() {
    const first = withParams(run.paged, [['page', '2']]);
    await start(first);
    const { page, net } = session;
    need((await view(page)).handles.length && (await truth(run.paged)).handles.join() !== (await truth(first)).handles.join(), 'trang không có trang 2 khác trang 1: ' + first);
    const from = relative(page.url());
    const [box] = await freeBoxes(page, 1);
    await tick(page, box);
    const to = withParams(run.paged, [[box.name, box.value]]);
    must(await reaches(page, to), 'lọc từ trang 2 không tới URL bỏ page: ' + to + ' (đang ở ' + relative(page.url()) + ')');
    await idle(page, net);
    await closeDialogs(page);
    const filtered = await matches(to);
    verdict('page2-filter', { matches: filtered.url && !filtered.diff.length }, { diff: filtered.diff });
    await walkSteps('page2-back', [['back', 'page2', from]]);
  }
};

/* ---------- race (T03a-N4) ---------- */

// three values of one group whose cumulated results differ at each step, or a stale render could not be told from the last
async function distinctBoxes(page) {
  const free = (await view(page)).boxes.filter((b) => !b.checked && !b.disabled && !/availability/.test(b.name));
  const from = relative(page.url());
  for (const name of new Set(free.map((b) => b.name))) {
    const list = free.filter((b) => b.name === name).slice(0, 3);
    if (list.length < 3) continue;
    const grids = [];
    for (let i = 1; i <= 3; i += 1) grids.push(gridSignature(await truth(withParams(from, list.slice(0, i).map((b) => [b.name, b.value])))));
    if (new Set(grids).size === 3) return list;
  }
  return freeBoxes(page, 3);
}

const DELAYS = [1500, 800, 200];
const gridSignature = (state) => `${state.count}|${state.handles.join()}`;

async function race() {
  await start(run.main);
  const { page, net } = session;
  const boxes = await distinctBoxes(page);
  const from = relative(page.url());
  const steps = boxes.map((_, i) => withParams(from, boxes.slice(0, i + 1).map((b) => [b.name, b.value])));
  await openDrawer(page);
  // without the module the three ticks would be replayed as one request
  need(await page.waitForFunction(() => !!document.querySelector('collection-facets').api, null, { timeout: 10000 }).then(() => true, () => false), 'module chưa gắn');
  const hits = [];
  await page.route((url) => url.searchParams.has('section_id'), async (route) => {
    const delay = DELAYS[hits.length] ?? 0;
    hits.push(delay);
    await new Promise((r) => setTimeout(r, delay));
    await route.continue().catch(() => {}); // the page may have aborted it
  });
  await page.evaluate(() => {
    const host = document.querySelector('collection-facets');
    const results = host.querySelector('[data-facets-results]');
    const sign = () => [...results.querySelectorAll('li a[href*="/products/"]')].map((a) => (/\/products\/([^?#/]+)/.exec(a.getAttribute('href')) || [])[1]);
    window.qaRenders = [];
    new MutationObserver(() => {
      const handles = sign().filter((h, i, list) => h !== list[i - 1]);
      window.qaRenders.push(`${host.querySelector('[data-facets-count]').textContent.replace(/\s+/g, ' ').trim()}|${handles.join()}`);
    }).observe(results, { childList: true, subtree: true });
  });
  await page.evaluate((selectors) => Promise.all(selectors.map((selector, i) => new Promise((done) => setTimeout(() => {
    document.querySelector('dialog[id^="FacetDrawer-"] ' + selector).click();
    done();
  }, i * 100)))), boxes.map((b) => byValue(b.name, b.value)));
  await page.waitForTimeout(Math.max(...DELAYS) + 800);
  await idle(page, net, 1000);
  need(hits.length === 3, `cần đúng 3 request bị làm trễ, khớp ${hits.length}`);
  const renders = await page.evaluate(() => window.qaRenders);
  const state = await view(page);
  const expected = await truth(steps[2]);
  const distinct = [await truth(steps[0]), await truth(steps[1])].every((older) => gridSignature(older) !== gridSignature(expected));
  need(distinct, 'kết quả của 1 hoặc 2 ô giống kết quả 3 ô: không phân biệt được lần vẽ cũ');
  const shown = renders.map((r) => (r === gridSignature(expected) ? 'final' : r === gridSignature(state) ? 'screen' : 'other'));
  const checked = state.boxes.filter((b) => b.checked).map((b) => b.key);
  verdict('delays-1500-800-200', {
    threeTicked: boxes.every((b) => checked.includes(b.key)),
    url: sameUrl(page.url(), steps[2]),
    matchesServer: !diffViews(state, expected, `${boxes[2].name}=${boxes[2].value}`).length,
    noStaleAfterNewest: staleAfter(renders, gridSignature(expected)) === 0
  }, { delayed: hits.length, delays: hits, renders: shown, documents: net.documents.length, diff: diffViews(state, expected), pageErrors: net.errors });
}

/* ---------- fallback (T03a-N5) ---------- */

async function reopen(setup) {
  await start(run.main);
  const hits = { count: 0 };
  await setup(session.page, hits);
  await visit(session.page, run.main);
  await assertUpgraded(session.page);
  return hits;
}

// the URL changes before the fallback document arrives: wait (up to 8 s) for the page itself, and report how long it took
async function settledMatch(target) {
  const started = Date.now();
  let got = await matches(target).catch(() => null);
  while ((!got || got.diff.length) && Date.now() - started < 8000) {
    await session.page.waitForTimeout(250);
    got = await matches(target).catch(() => null);
  }
  return { ...(got || { url: false, diff: ['trang chưa đọc được'] }), waitedMs: Date.now() - started };
}

// tick then sort, each expected to end at its URL with exactly one document load
async function brokenPath(name, setup) {
  const hits = await reopen(setup);
  const { page, net } = session;
  const from = relative(page.url());
  const [box] = await freeBoxes(page, 1);
  const filtered = withParams(from, [[box.name, box.value]]);
  net.documents.length = 0;
  await tick(page, box);
  const tickArrived = await reaches(page, filtered);
  await page.waitForTimeout(1500); // a second load would show up here
  await idle(page, net);
  const tickDocs = net.documents.length;
  const tickView = await settledMatch(filtered);
  await closeDialogs(page);
  net.documents.length = 0;
  const value = await sortOther(page);
  const sorted = withParams(filtered, [['sort_by', value]]);
  const sortArrived = await reaches(page, sorted);
  await page.waitForTimeout(1500);
  await idle(page, net);
  const sortDocs = net.documents.length;
  const sortView = await settledMatch(sorted);
  need(hits.count >= 1, 'phép giả lập không khớp lần nào');
  verdict(name, {
    tickUrl: tickArrived && tickView.url && !tickView.diff.length,
    tickOneLoad: tickDocs === 1,
    sortUrl: sortArrived && sortView.url && !sortView.diff.length,
    sortOneLoad: sortDocs === 1
  }, { matched: hits.count, waitedMs: [tickView.waitedMs, sortView.waitedMs], tickDocs, sortDocs, tickDiff: tickView.diff, sortDiff: sortView.diff, at: relative(page.url()), pageErrors: net.errors });
}

const isSection = (url) => url.searchParams.has('section_id');
const UPDATE_GLOB = '**/collection-facets-update.js*';
const LOADER_GLOB = '**/collection-facets.js*';

async function heldLoader(variant, prepare, navigate) {
  await start(run.main);
  const { page, net } = session;
  const [box] = await freeBoxes(page, 1);
  const from = relative(page.url());
  const to = withParams(from, [[box.name, box.value]]);
  await prepare(page);
  const hits = { count: 0 };
  let release;
  const gate = new Promise((r) => { release = r; });
  await page.route(LOADER_GLOB, async (route) => {
    hits.count += 1;
    await gate;
    await route.continue().catch(() => {});
  });
  await qa.guardRequest(page.url());
  await navigate(page);
  await drawer(page).locator(byValue(box.name, box.value)).waitFor({ state: 'attached', timeout: 10000 });
  const persisted = hits.count === 0;
  if (!persisted) await tick(page, box);
  const upgradedEarly = await page.evaluate(() => !!customElements.get('collection-facets'));
  net.documents.length = 0;
  net.sections.length = 0;
  release();
  need(hits.count >= 1, `${variant}: loader không bị giữ lần nào (trang lấy từ BFCache)`);
  need(!upgradedEarly, `${variant}: loader đã chạy trước khi tick`);
  await assertUpgraded(page);
  const arrived = await reaches(page, to);
  await page.waitForTimeout(1500);
  await idle(page, net);
  const isStillTicked = await drawer(page).locator(byValue(box.name, box.value)).isChecked();
  const got = await matches(to);
  verdict(variant, { stillTicked: isStillTicked, oneSend: net.sections.length + net.documents.length === 1, url: arrived && got.url && !got.diff.length },
    { held: hits.count, fetches: net.sections.length, documents: net.documents.length, diff: got.diff, at: relative(page.url()), pageErrors: net.errors });
}

const FALLBACK = {
  a: () => brokenPath('a-module-blocked', (page, hits) => page.route(UPDATE_GLOB, (route) => {
    hits.count += 1;
    return route.abort();
  })),
  b: () => brokenPath('b-fetch-500', (page, hits) => page.route(isSection, (route) => {
    hits.count += 1;
    return route.fulfill({ status: 500, body: 'qa' });
  })),
  c: () => brokenPath('c-html-missing-region', (page, hits) => page.route(isSection, async (route) => {
    const response = await route.fetch().catch(() => null);
    if (!response) return route.abort().catch(() => {});
    const body = (await response.text()).replace(/data-facets-results/g, () => {
      hits.count += 1;
      return 'data-qa-removed';
    });
    return route.fulfill({ response, body }).catch(() => {});
  })),
  async d() {
    let requestedAt = 0;
    let servedAt = 0;
    const hits = await reopen((page, seen) => page.route(UPDATE_GLOB, async (route) => {
      seen.count += 1;
      requestedAt = requestedAt || Date.now();
      await new Promise((r) => setTimeout(r, 3000));
      servedAt = Date.now();
      await route.continue().catch(() => {});
    }));
    const { page, net } = session;
    const from = relative(page.url());
    const [box] = await freeBoxes(page, 1);
    net.documents.length = 0;
    await tick(page, box);
    await closeDialogs(page);
    const value = await sortOther(page);
    const actedAt = Date.now();
    const to = withParams(from, [[box.name, box.value], ['sort_by', value]]);
    const arrived = await reaches(page, to);
    await idle(page, net, 1000);
    need(hits.count >= 1, 'module không bị làm trễ lần nào');
    need(requestedAt && (!servedAt || actedAt < servedAt), 'thao tác xong sau khi module đã tới');
    const got = await matches(to);
    verdict('d-module-3s', { url: arrived && got.url, matchesServer: !got.diff.length, noPageLoad: !net.documents.length },
      { matched: hits.count, msBeforeModule: servedAt - actedAt, fetches: net.sections.length, documents: net.documents.length, diff: got.diff, pageErrors: net.errors });
  },
  async e() {
    const seen = { rewritten: 0, served: [] };
    await reopen(async (page) => {
      await page.route((url) => url.host !== FAKE_HOST && url.pathname.startsWith('/collections/'), async (route) => {
        if (route.request().resourceType() !== 'document') return route.fallback();
        const response = await route.fetch();
        const body = (await response.text()).replace(FACETS_SRC, (match, quote, src) => {
          seen.rewritten += 1;
          return `${quote}//${FAKE_HOST}${src}${quote}`;
        });
        return route.fulfill({ response, body });
      });
      await page.route((url) => url.host === FAKE_HOST, async (route) => {
        const url = new URL(route.request().url());
        const response = await qa.safeRequest(session.context.request, 'get', qa.STORE + url.pathname + url.search);
        seen.served.push(url.pathname.split('/').pop());
        return route.fulfill({ status: response.status(), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/javascript; charset=utf-8' }, body: await response.body() });
      });
    });
    const { page, net } = session;
    const from = relative(page.url());
    const [box] = await freeBoxes(page, 1);
    const filtered = withParams(from, [[box.name, box.value]]);
    net.documents.length = 0;
    await tick(page, box);
    const tickArrived = await reaches(page, filtered);
    await idle(page, net);
    await closeDialogs(page);
    const value = await sortOther(page);
    const sorted = withParams(filtered, [['sort_by', value]]);
    const sortArrived = await reaches(page, sorted);
    await idle(page, net);
    need(seen.rewritten >= 2 && seen.served.includes('collection-facets.js'), `giả lập khác tên miền không khớp: rewritten=${seen.rewritten}`);
    const got = await matches(sorted);
    verdict('e-cross-origin', {
      moduleFromOtherOrigin: seen.served.includes('collection-facets-update.js'),
      url: tickArrived && sortArrived && got.url && !got.diff.length,
      noPageLoad: !net.documents.length
    }, { rewritten: seen.rewritten, served: seen.served, documents: net.documents.length, diff: got.diff, pageErrors: net.errors });
  },
  async f() {
    const variants = [
      ['f-normal', async () => {}, (page) => page.goto(qa.STORE + run.main, { waitUntil: 'commit' })],
      ['f-reload', async () => {}, (page) => page.reload({ waitUntil: 'commit' })],
      ['f-back', async (page) => visit(page, relative(await page.locator('[data-facets-results] li a[href*="/products/"]').first().getAttribute('href'))), (page) => page.goBack({ waitUntil: 'commit' })]
    ];
    for (const [variant, prepare, navigate] of variants) {
      try {
        await heldLoader(variant, prepare, navigate);
      } catch (e) {
        report('ERR', variant, { error: clean(e) });
      } finally {
        await finish();
      }
    }
  }
};

/* ---------- zero (T03a-N6) ---------- */

async function zero() {
  const target = withParams(run.main, [[PRICE_GTE, ZERO_PRICE]]);
  await start(target);
  const { page, net } = session;
  const cards = () => page.locator('[data-facets-results] [data-product-card]').count();
  const cardScripts = () => net.scripts.filter((url) => /\/product-card\.js(\?|$)/.test(url)).length;
  // the listener is attached after the first load: open the page again to count its requests
  net.scripts.length = 0;
  await visit(page, target);
  await assertUpgraded(page);
  need((await cards()) === 0, 'trang không ở 0 kết quả');
  const atLoad = cardScripts();
  net.documents.length = 0;
  const clear = page.locator('[data-facets-results] [data-facets-clear]').first();
  need(await clear.count(), 'không có "Clear all" trong vùng kết quả');
  await clear.click();
  await page.locator('[data-facets-results] [data-product-card]').first().waitFor({ timeout: 10000 }).catch(() => {});
  await idle(page, net);
  await page.waitForLoadState('networkidle');
  verdict('clear-all', { hasCards: (await cards()) > 0, noPageLoad: !net.documents.length }, { cards: await cards(), documents: net.documents.length });
  if (run.width < 768) report('INFO', 'quick-view', { note: 'xem nhanh bị ẩn dưới 48em' });
  else await quickViewAndSwatch(page);
  verdict('product-card-js-once', { once: cardScripts() === 1 }, { atLoad, total: cardScripts(), pageErrors: net.errors });
}

async function quickViewAndSwatch(page) {
  const card = page.locator('[data-facets-results] [data-product-card]').filter({ has: page.locator('a[data-quick-view]') }).first();
  need(await card.count(), 'không thẻ nào có nút xem nhanh (card_quick_view_show tắt?)');
  await card.hover();
  await card.locator('a[data-quick-view]').first().click();
  const isOpen = await page.locator('#quick-view-dialog[open]').waitFor({ timeout: 10000 }).then(() => true, () => false);
  const filled = isOpen && await page.waitForFunction(() => document.querySelector('[data-quick-view-content]')?.querySelector('img'), null, { timeout: 10000 }).then(() => true, () => false);
  verdict('quick-view', { opens: isOpen, hasContent: filled }, { at: relative(page.url()) });
  if (isOpen) {
    await dialogSwatch(page);
    await closeDialogs(page);
  } else if (!page.url().includes('/collections/')) return;
  // a colour without its own images keeps the card's images by design, so only a radio with an images template counts
  const id = await page.evaluate(() => [...document.querySelectorAll('[data-facets-results] input[data-swatch-url]:not(:checked)')]
    .find((radio) => radio.closest('[data-product-card]').querySelector('template[data-swatch-images="' + radio.id + '"]'))?.id);
  if (!id) return report('SKIP', 'card-swatch', { reason: 'không thẻ nào có swatch chưa chọn kèm ảnh riêng' });
  const swatched = page.locator('[data-facets-results] [data-product-card]').filter({ has: page.locator('[id="' + id + '"]') });
  const images = () => swatched.evaluate((el) => [...el.querySelectorAll('.product-card__media img')]
    .filter((img) => img.checkVisibility()).map((img) => img.getAttribute('srcset') || img.src).join(' '));
  const before = await images();
  await page.locator(`label[for="${id}"]`).click();
  await qa.settle(page);
  const after = await images();
  verdict('card-swatch', { imageChanged: before !== after && !!after }, { before: before.slice(-60), after: after.slice(-60) });
}

// the other reading of the AC: a swatch inside the quick view dialog. Information only
async function dialogSwatch(page) {
  const radio = page.locator('[data-quick-view-content] fieldset input[type="radio"]:not(:checked):not(:disabled)').first();
  if (!(await radio.count())) return report('INFO', 'dialog-swatch', { note: 'dialog không có lựa chọn khác' });
  const images = () => page.evaluate(() => [...document.querySelectorAll('[data-quick-view-content] img')]
    .filter((img) => img.checkVisibility()).map((img) => img.currentSrc || img.src).join(' '));
  const before = await images();
  const id = await radio.getAttribute('id');
  const clicked = await page.locator(`label[for="${id}"]`).click({ timeout: 3000 }).then(() => true, () => false);
  await page.waitForTimeout(1500);
  report('INFO', 'dialog-swatch', { clicked, imageChanged: before !== await images() });
}

/* ---------- focus (T03a-A1) ---------- */

async function focusState(handle) {
  return handle.evaluate((input) => ({
    same: input.isConnected && document.activeElement === input,
    focused: document.activeElement === input,
    checked: input.checked,
    disabled: input.disabled,
    top: Math.round(input.getBoundingClientRect().top * 100) / 100,
    open: [...(input.closest('dialog')?.querySelectorAll('details') ?? [])].map((d) => d.open) // [] once the node is replaced
  }));
}

// opens every group, focuses the box, returns its handle and the panel's scroll position
async function prepareBox(page, box) {
  await openDrawer(page);
  await drawer(page).evaluate((el) => el.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await qa.settle(page);
  const handle = await drawer(page).locator(byValue(box.name, box.value)).elementHandle();
  const scrolled = await handle.evaluate((input) => {
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center' });
    let node = input.parentElement;
    while (node && !(node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY))) node = node.parentElement;
    return node ? node.scrollTop : 0;
  });
  await qa.settle(page);
  return { handle, scrolled };
}

const FOCUS = {
  async stay() {
    await start(run.main);
    const { page, net } = session;
    const boxes = (await view(page)).boxes.filter((b) => !b.checked && !b.disabled && !/availability/.test(b.name));
    need(boxes.length, 'không có ô lọc bật được');
    const lastGroup = boxes.at(-1).filter;
    const box = boxes.find((b) => b.filter === lastGroup);
    const { handle, scrolled } = await prepareBox(page, box);
    need(scrolled > 0, 'bảng không cuộn (scrollTop = 0), không đo được AC');
    const before = await focusState(handle);
    need(before.focused, 'không focus được ô');
    await page.keyboard.press('Space');
    const arrived = await reaches(page, withParams(run.main, [[box.name, box.value]]));
    await idle(page, net);
    must(net.sections.length >= 1, 'không có lần cập nhật nào');
    const after = await focusState(handle);
    verdict('space-last-group', { ...kept(before, after), ticked: after.checked, updated: arrived },
      { box: box.key, scrolled, top: [before.top, after.top], groups: after.open.length, fetches: net.sections.length });
  },
  // unticking a box whose count is 0 under the other filters: the server disables it
  async zero() {
    await start(run.main);
    const [box] = await freeBoxes(session.page, 1);
    const unfiltered = withParams(run.main, [[PRICE_GTE, ZERO_PRICE]]);
    const target = withParams(unfiltered, [[box.name, box.value]]);
    const { page, net } = session;
    await visit(page, target);
    await assertUpgraded(page);
    const expected = (await truth(unfiltered)).boxes.find((b) => b.key === box.key);
    need(expected && expected.disabled, 'máy chủ không disable ô sau khi bỏ tick: dữ liệu không tạo được ca count 0');
    const { handle } = await prepareBox(page, box);
    const before = await focusState(handle);
    need(before.focused && before.checked, 'ô chưa được tick và focus');
    await page.keyboard.press('Space');
    const arrived = await reaches(page, unfiltered);
    await idle(page, net);
    must(net.sections.length >= 1, 'không có lần cập nhật nào');
    const after = await focusState(handle);
    await page.keyboard.press('Tab');
    await qa.settle(page);
    const left = await focusState(handle);
    verdict('untick-to-count-0', {
      updated: arrived,
      sameNodeFocused: after.same,
      enabledWhileFocused: !after.disabled,
      disabledAfterLeaving: !left.focused && left.disabled
    }, { box: box.key, disabled: [after.disabled, left.disabled] });
    // the AC states position and groups for the tick case only; printed here for the other reading
    report('INFO', 'untick-position', { top: [before.top, after.top], still: Math.abs(after.top - before.top) <= 1, groupsSame: JSON.stringify(after.open) === JSON.stringify(before.open) });
  }
};

/* ---------- main ---------- */

const RUNNERS = { history: HISTORY, race: { race }, fallback: FALLBACK, zero: { zero }, focus: FOCUS };

function clean(e) {
  const secret = process.env.STORE_PASSWORD;
  const message = e.message.split('\n')[0];
  return secret ? message.split(secret).join('…') : message;
}

async function finish() {
  if (session) await session.browser.close().catch(() => {});
  session = null;
  truths.clear();
}

// one retry after an in-page 429; a second one trips the breaker of preview.cjs
async function runCase(name) {
  currentCase = name;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    throttled = 0;
    const before = { ...tally };
    let error = null;
    try {
      await RUNNERS[run.mode][name]();
    } catch (e) {
      error = e;
    }
    const url = session ? session.page.url() : qa.STORE;
    await finish();
    if (throttled && (error || tally.FAIL > before.FAIL || tally.ERR > before.ERR)) {
      if (attempt === 2) qa.check429(429, url);
      console.log(`# 429 ở ca ${name}: bỏ kết quả lượt ${attempt}, thử lại một lần sau 10 s`);
      Object.assign(tally, before);
      await new Promise((r) => setTimeout(r, 10000));
      continue;
    }
    if (error) report(error instanceof Broken ? 'FAIL' : 'ERR', name, { error: clean(error) });
    return;
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--self-test') return selfTest();
  if (!MODES[argv[0]]) {
    console.log('Cách dùng: node qa/collection-facets-behaviour.cjs <history|race|fallback|zero|focus> [--width 1440|375] [--browser chromium|webkit] [--case a,b] [--path P] [--paged P] | --self-test');
    return 2;
  }
  run = parseArgs(argv);
  qa = require('./preview.cjs');
  console.log(`# ${run.mode} AC: ${MODES[run.mode].ac} | ca: ${run.cases.join(',')}`);
  for (const name of run.cases) {
    try {
      await runCase(name);
    } catch (e) {
      report('ERR', name, { error: clean(e) }); // the 429 breaker: stop, do not probe again
      break;
    }
  }
  console.log(`# PASS=${tally.PASS} FAIL=${tally.FAIL} ERR=${tally.ERR} SKIP=${tally.SKIP} INFO=${tally.INFO}`);
  return exitCode(tally);
}

main().then((code) => process.exit(code), (e) => {
  console.error(clean(e));
  process.exit(2);
});
