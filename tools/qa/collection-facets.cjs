/**
 * collection-facets.cjs — PRD-22: lọc và sắp xếp tức thì ở trang collection.
 * Chạy (từ tools/), một lượt = một chế độ x một bề rộng x một trình duyệt:
 *   timeout 110 env QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/collection-facets.cjs <chế độ> [--path P] [--width 1440|768|375] [--browser chromium|webkit] [--case a,b]
 * WebKit: nền `H2=1 node qa/gzip-proxy.mjs 9242` rồi QA_BASE=https://127.0.0.1:9242.
 * `node qa/collection-facets.cjs --self-test` thử phần so sánh thuần, không cần mạng.
 *
 * Chế độ (AC chấm; Không tính): bảng MODES bên dưới, in ra khi gọi không tham số.
 * Tùy chọn: before [--force] [--empty /collections/<handle rỗng>]; nojs --case n1,n1p,n2,n3a,n3b,n3c,grid
 *   [--empty …] [--n <columns_desktop>] [--m <columns_mobile>]; parity --case parity|size [--dpr 2].
 * Kết quả mốc: qa/.state/prd-22/before/. Chọn phần tử bằng data-* (kế hoạch mục 4), có đường lui cho markup cũ.
 * Dòng in: "PASS|FAIL|ERR|SKIP|INFO <AC> <ca> <rộng> <trình duyệt> {số}". FAIL kèm dòng "repro:".
 * Thoát 0 PASS; 1 có FAIL; 2 không đo được (ERR, SKIP, thiếu env, sai cách gọi, chế độ chưa viết).
 */
const fs = require('fs');
const path = require('path');

const STATE = path.join(__dirname, '.state', 'prd-22');
const BEFORE = path.join(STATE, 'before');
const F1 = '/collections/all';
const F2 = '/collections/all-dresses?view=qa-main-collection';
const F3 = '/collections/all?filter.v.price.gte=999999999';
const F4 = '/collections/all?view=qa-facets-off';
const F4_FIXTURE = path.join(__dirname, '..', '..', 'templates', 'collection.qa-facets-off.json');

const MODES = {
  before: { ac: 'MOC-B0', skip: 'không chấm; chỉ ghi mốc cho same (T01-P1, T01-R3)' },
  same: { ac: 'T01-P1,T01-R3', skip: 'node lưới, phân trang, quick-view-dialog; script nền tảng Shopify; authenticity_token, ?v=; dialog lọc và sắp xếp ở F1' },
  t0: { ac: 'KH-§8(T0)', skip: 'chỉ (1) chấm PASS/FAIL; (2)-(6) in INFO để lead đọc; disabled của ô đang focus' },
  nojs: { ac: 'T01-N1,T01-N2,T01-N3,T02-N2(=n1+n2),T02-N3(--case grid)', skip: 'vị trí và kiểu dáng (ND chấm T02-N1); đúng màu/scheme' },
  parity: { ac: 'T03a-N1; --case size: T03a-N7', skip: 'disabled của ô đang focus; nhóm mở/đóng; giá trị ô giá (chỉ in)' },
  sort: { ac: 'T03a-N2', skip: 'vị trí menu; animation đóng menu' },
  load: { ac: 'T03a-P1', skip: 'gzip (đo bằng js-size.cjs); rê chuột chỉ ở bề rộng desktop' }
};
const PENDING = ['history', 'race', 'fallback', 'zero', 'focus', 'price', 'show', 'live', 'cls'];

const USAGE = [
  'Cách dùng: node qa/collection-facets.cjs <chế độ> [--path P] [--width 1440|768|375] [--browser chromium|webkit] [--case a,b]',
  '           node qa/collection-facets.cjs --self-test',
  ...Object.entries(MODES).map(([name, m]) => `  ${name.padEnd(7)} AC: ${m.ac}\n          Không tính: ${m.skip}`),
  '  Chưa viết (thoát 2): ' + PENDING.join(' ')
].join('\n');

/* ---------- pure helpers (covered by --self-test) ---------- */

const parsePairs = (href, ignore = []) => [...new URL(href, 'http://x').searchParams]
  .filter(([key, value]) => value !== '' && !ignore.includes(key))
  .map(([key, value]) => `${key}=${value}`)
  .sort();

// numeric=true treats "500" and "500.0" as equal for price params
function samePairs(a, b, { ignore = [], numeric = false } = {}) {
  const norm = (href) => parsePairs(href, ignore).map((pair) => (numeric
    ? pair.replace(/^(filter\.v\.price\.[gl]te)=(.*)$/, (m, key, value) => `${key}=${Number(value)}`)
    : pair));
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

const boxList = (snap, skipFocused) => snap.boxes.map((box) => ({
  key: box.key,
  checked: box.checked,
  disabled: skipFocused.includes(box.key) ? '-' : box.disabled,
  label: box.label
}));

// names of the parts that differ between two snapshots of the results
function diffSnapshots(a, b, skipFocused = []) {
  const parts = {
    grid: (s) => s.handles,
    count: (s) => s.count,
    boxes: (s) => boxList(s, skipFocused),
    chips: (s) => s.chips,
    sortLinks: (s) => s.sortLinks,
    pageLinks: (s) => s.pageLinks
  };
  return Object.keys(parts).filter((name) => JSON.stringify(parts[name](a)) !== JSON.stringify(parts[name](b)));
}

const countColumns = (template) => (template && template !== 'none' ? template.trim().split(/\s+/).length : 0);

// column counts of the two card sizes for columns_desktop = n
function expectedSizes(n) {
  const pair = [3, n === 3 ? 4 : n];
  return { large: Math.min(...pair), small: Math.max(...pair), initial: n };
}

const normalizeHtml = (html) => html
  .replace(/>\s+</g, '><')
  .replace(/([?&](?:amp;)?)v=\d+/g, '$1v=_')
  .replace(/(name="authenticity_token" value=")[^"]*/g, '$1_');

const imageWideEnough = ({ current, largest, need }) => current >= need || (largest > 0 && current >= largest);
const sizesMatch = (sizesPx, cellPx) => cellPx > 0 && sizesPx / cellPx >= 0.98 && sizesPx / cellPx <= 1.2;

function selfTest() {
  const snap = { handles: ['a', 'b'], count: ['2'], boxes: [{ key: 'k=1', checked: true, disabled: false, label: 'x (2)' }], chips: [], sortLinks: [], pageLinks: [] };
  const other = (patch) => ({ ...snap, ...patch });
  const cases = [
    ['pairs same, other order', samePairs('/c?a=1&b=2', '/c?b=2&a=1'), true],
    ['pairs extra param', samePairs('/c?a=1', '/c?a=1&b=2'), false],
    ['pairs ignore sort_by', samePairs('/c?a=1&sort_by=x', '/c?sort_by=y&a=1', { ignore: ['sort_by'] }), true],
    ['pairs page differs', samePairs('/c?a=1', '/c?a=1&page=2'), false],
    ['pairs price strict', samePairs('/c?filter.v.price.lte=500', '/c?filter.v.price.lte=500.0'), false],
    ['pairs price numeric', samePairs('/c?filter.v.price.lte=500', '/c?filter.v.price.lte=500.0', { numeric: true }), true],
    ['pairs repeated values', samePairs('/c?a=1&a=2', '/c?a=1'), false],
    ['grid equal', diffSnapshots(snap, other({})).length === 0, true],
    ['grid order differs', diffSnapshots(snap, other({ handles: ['b', 'a'] })).join() === 'grid', true],
    ['box count differs', diffSnapshots(snap, other({ boxes: [{ key: 'k=1', checked: true, disabled: false, label: 'x (3)' }] })).join() === 'boxes', true],
    ['focused disabled skipped', diffSnapshots(snap, other({ boxes: [{ ...snap.boxes[0], disabled: true }] }), ['k=1']).length === 0, true],
    ['unfocused disabled counted', diffSnapshots(snap, other({ boxes: [{ ...snap.boxes[0], disabled: true }] })).length === 0, false],
    ['columns 4', countColumns('100px 100px 100px 100px') === 4, true],
    ['columns none', countColumns('none') === 0, true],
    ['columns 3 is not 4', countColumns('1px 1px 1px') === 4, false],
    ['sizes N=4', JSON.stringify(expectedSizes(4)) === '{"large":3,"small":4,"initial":4}', true],
    ['sizes N=2', JSON.stringify(expectedSizes(2)) === '{"large":2,"small":3,"initial":2}', true],
    ['sizes N=3', JSON.stringify(expectedSizes(3)) === '{"large":3,"small":4,"initial":3}', true],
    ['sizes N=5', JSON.stringify(expectedSizes(5)) === '{"large":3,"small":5,"initial":5}', true],
    ['dialog token and version', normalizeHtml('<a href="x?v=12"> <input name="authenticity_token" value="abc">') === normalizeHtml('<a href="x?v=99"><input name="authenticity_token" value="def">'), true],
    ['dialog real change', normalizeHtml('<a class="a">') === normalizeHtml('<a class="b">'), false],
    ['image wide enough', imageWideEnough({ current: 533, largest: 1066, need: 458 }), true],
    ['image too narrow', imageWideEnough({ current: 360, largest: 1066, need: 458 }), false],
    ['image at original max', imageWideEnough({ current: 300, largest: 300, need: 458 }), true],
    ['sizes match', sizesMatch(458, 455), true],
    ['sizes of 4 cols at 3', sizesMatch(344, 455), false],
    ['sizes of 3 cols at 4', sizesMatch(458, 339), false]
  ];
  const bad = cases.filter(([, got, want]) => got !== want);
  bad.forEach(([name, got]) => console.log('FAIL self-test', name, '-> got', got));
  console.log(`self-test: ${cases.length - bad.length}/${cases.length} đúng`);
  return bad.length ? 1 : 0;
}

/* ---------- arguments and report ---------- */

function parseArgs(argv) {
  const opts = { mode: argv[0] };
  for (let i = 1; i < argv.length; i += 1) {
    if (!argv[i].startsWith('--')) throw new Error('tham số lạ: ' + argv[i]);
    const key = argv[i].slice(2);
    if (key === 'force') opts.force = true;
    else opts[key] = argv[++i];
  }
  opts.width = Number(opts.width || 1440);
  opts.browser = opts.browser || 'chromium';
  opts.dpr = Number(opts.dpr || 1);
  opts.n = Number(opts.n || 4);
  opts.m = Number(opts.m || 2);
  opts.cases = opts.case ? opts.case.split(',') : null;
  return opts;
}

const tally = { PASS: 0, FAIL: 0, ERR: 0, SKIP: 0, INFO: 0 };
let run = null; // parsed options of this run

function reproLine(caseName) {
  const base = process.env.QA_BASE || 'http://127.0.0.1:9239';
  const extra = ['path', 'empty', 'n', 'm', 'dpr'].filter((k) => process.argv.includes('--' + k)).map((k) => ` --${k} "${run[k]}"`).join('');
  return `cd tools && timeout 110 env QA_BASE=${base} STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/collection-facets.cjs ${run.mode}${caseName ? ' --case ' + caseName : ''} --width ${run.width} --browser ${run.browser}${extra}`;
}

function report(status, ac, name, data, caseName) {
  tally[status] += 1;
  console.log([status, ac, name, run.width, run.browser, JSON.stringify(data)].join(' '));
  if (status === 'FAIL') console.log('  repro: ' + reproLine(caseName));
}

function verdict(ac, name, checks, data = {}, caseName) {
  const failed = Object.keys(checks).filter((key) => !checks[key]);
  report(failed.length ? 'FAIL' : 'PASS', ac, name, failed.length ? { failed, ...data } : data, caseName);
}

/* ---------- browser helpers ---------- */

let qa; // preview.cjs, loaded only for modes that need the network

async function open(target, { js = true } = {}) {
  const small = run.width < 768;
  const session = await qa.openPreview({
    path: target,
    browserName: run.browser,
    viewport: { width: run.width, height: small ? 812 : 900 },
    contextOptions: { javaScriptEnabled: js, deviceScaleFactor: run.dpr, ...(small ? { hasTouch: true } : {}) }
  });
  session.errors = [];
  session.page.on('pageerror', (e) => session.errors.push(e.message.slice(0, 160)));
  return session;
}

async function visit(page, target) {
  const res = await qa.safeGoto(page, qa.STORE + target, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password khi mở ' + target);
  if (res && res.status() >= 400) throw new Error('HTTP ' + res.status() + ' ở ' + target);
}

async function fetchHtml(context, target) {
  const res = await qa.safeRequest(context.request, 'get', qa.STORE + target);
  if (!res.ok() || res.url().includes('/password')) throw new Error('không lấy được ' + target + ' (HTTP ' + res.status() + ')');
  return res.text();
}

const withParams = (target, pairs) => {
  const url = new URL(target, 'http://x');
  pairs.forEach(([key, value]) => url.searchParams.append(key, value));
  return url.pathname + url.search;
};
const relative = (href) => {
  const url = new URL(href, 'http://x');
  return url.pathname + url.search;
};

// Runs inside the page: snapshot of the live document, or of an HTML string
function snapshotInPage(html) {
  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : document;
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const all = (selector, root) => [...(root || doc).querySelectorAll(selector)];
  const root = doc.querySelector('collection-facets') || doc.querySelector('[id^="MainCollection-"]') || doc.body;
  const results = root.querySelector('[data-facets-results]') || root;
  const handles = all('li', results)
    .filter((li) => !li.parentElement.closest('li'))
    .map((li) => li.querySelector('a[href*="/products/"]'))
    .filter(Boolean)
    .map((a) => (/\/products\/([^?#/]+)/.exec(a.getAttribute('href')) || [])[1]);
  let counts = all('[data-facets-count]', root);
  if (!counts.length) counts = all('.main-collection__count', root);
  const boxes = all('input[type="checkbox"][name^="filter."]', root).map((input) => ({
    key: input.name + '=' + input.value,
    name: input.name,
    value: input.value,
    checked: input.checked,
    disabled: input.disabled,
    label: text(input.id ? doc.getElementById(input.id) && doc.querySelector('label[for="' + CSS.escape(input.id) + '"]') : input.closest('label')),
    focused: input === doc.activeElement
  }));
  const links = (selector) => [...new Set(all(selector, root))].map((a) => ({
    text: text(a),
    href: a.getAttribute('href'),
    current: a.getAttribute('aria-current') === 'true'
  }));
  return {
    handles,
    count: counts.map(text),
    boxes,
    prices: all('input[type="number"][name^="filter."]', root).map((i) => ({ name: i.name, value: i.value, max: i.max })),
    chips: links('[data-facets-active] a[href], .main-collection__active a[href]').map(({ text: t, href }) => ({ text: t, href })),
    sortLinks: links('[data-facets-sort] a[href], a[data-facets-sort][href]'),
    sortOptions: all('select[name="sort_by"] option', root).map((o) => o.value),
    pageLinks: all('a[href*="page="]', root).filter((a) => !/\/products\//.test(a.getAttribute('href'))).map((a) => a.getAttribute('href')),
    sectionIdHrefs: all('a[href]', root).map((a) => a.getAttribute('href')).filter((h) => /[?&]section_id=/.test(h)),
    sectionId: root.getAttribute('data-section-id') || (root.id || '').replace(/^MainCollection-/, '')
  };
}

const snapshot = (page, html) => page.evaluate(snapshotInPage, html || null);

const filterButton = (page) => page.locator('[commandfor^="FacetDrawer-"][command="show-modal"]').first();
const drawer = (page) => page.locator('dialog[id^="FacetDrawer-"]').first();

// settle() relies on page timers, which may never fire when JavaScript is disabled
const rest = (page) => (run.js === false ? page.waitForTimeout(600) : qa.settle(page));

// opens a dialog with its button; falls back to showModal() where invoker commands are missing (no JS)
async function openDialog(page, button, dialog) {
  await button.click();
  const opened = await dialog.and(page.locator('[open]')).waitFor({ timeout: 3000 }).then(() => true, () => false);
  if (!opened) await dialog.evaluate((el) => el.showModal());
  await rest(page);
  return opened ? 'command' : 'showModal';
}

const openDrawer = (page) => openDialog(page, filterButton(page), drawer(page));

async function revealInput(page, name, value) {
  const input = page.locator(`input[name="${name}"]${value === undefined ? '' : `[value="${String(value).replace(/["\\]/g, '\\$&')}"]`}`).first();
  const group = input.locator('xpath=ancestor::details[1]');
  if ((await group.count()) && !(await group.evaluate((el) => el.open))) await group.locator('summary').first().click();
  return input;
}

// enabled, unchecked values of one list filter; `match` picks the filter by parameter name
function candidates(snap, match) {
  const free = snap.boxes.filter((b) => !b.checked && !b.disabled && !/availability/.test(b.name));
  const wanted = free.filter((b) => match.test(b.name));
  return wanted.length ? wanted : free;
}

const sortMenu = (page) => page.evaluate(() => {
  const holder = document.querySelector('[data-facets-sort]');
  const dialog = holder && holder.closest('dialog');
  return dialog ? dialog.id : '';
});

// picks a sort value from the menu; false when the page has no sort link for it
async function chooseSort(page, value) {
  const id = await sortMenu(page);
  const link = page.locator(`[data-facets-sort] a[href*="sort_by=${value}"], a[data-facets-sort][href*="sort_by=${value}"]`).first();
  if (!(await link.count())) return false;
  if (id) await openDialog(page, page.locator(`[commandfor="${id}"][command^="show"]`).first(), page.locator(`[id="${id}"]`));
  await link.click();
  return true;
}

function watch(page) {
  const net = { inflight: new Set(), documents: [] };
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame() && !r.redirectedFrom()) net.documents.push(relative(r.url()));
    else if (['fetch', 'xhr'].includes(r.resourceType()) && r.url().includes('/collections/')) net.inflight.add(r);
  });
  page.on('requestfinished', (r) => net.inflight.delete(r));
  page.on('requestfailed', (r) => net.inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) qa.check429(429, r.url()); });
  return net;
}

const signature = async (page) => {
  const s = await snapshot(page);
  return JSON.stringify([page.url(), s.handles, s.count]);
};

// waits for the results (or URL) to change, then for fetches and aria-busy to finish; false = nothing changed
async function waitUpdate(page, net, before, { timeout = 10000 } = {}) {
  const start = Date.now();
  let changed = false;
  let quietSince = Date.now();
  while (Date.now() - start < timeout) {
    const now = await signature(page).catch(() => before);
    if (now !== before) changed = true;
    const busy = net.inflight.size || (await page.locator('[aria-busy="true"]').count().catch(() => 1));
    if (busy) quietSince = Date.now();
    if (changed && Date.now() - quietSince >= 800) break;
    await page.waitForTimeout(100);
  }
  await qa.settle(page);
  return changed;
}

/* ---------- before / same ---------- */

async function captureState(session) {
  const { page, context } = session;
  const scripts = [];
  page.on('request', (r) => { if (r.resourceType() === 'script' && /\/assets\//.test(r.url())) scripts.push(new URL(r.url()).pathname.split('/').pop()); });
  await visit(page, F1);
  await page.waitForLoadState('networkidle');
  const dialogsOf = async (target) => page.evaluate((html) => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('dialog[data-overlay-dialog]')]
    .map((d) => ({ id: d.id, isFacet: /^FacetDrawer-/.test(d.id) || !!d.querySelector('[data-facets-sort]'), html: d.outerHTML })), await fetchHtml(context, target));
  const home = await dialogsOf('/');
  const f1 = (await dialogsOf(F1)).filter((d) => !d.isFacet);
  const nodes = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const root = doc.querySelector('collection-facets') || doc.querySelector('[id^="MainCollection-"]');
    if (!root) return 0;
    root.querySelectorAll('.main-collection__grid, .pagination, [data-quick-view-root]').forEach((el) => el.remove());
    return root.querySelectorAll('*').length;
  }, await fetchHtml(context, F1));
  const dialogs = { home: home.map((d) => ({ id: d.id, html: normalizeHtml(d.html) })), f1: f1.map((d) => ({ id: d.id, html: normalizeHtml(d.html) })) };
  const hasQuickView = f1.some((d) => d.id === 'quick-view-dialog');
  if (!nodes || !home.length || !hasQuickView || !scripts.length) {
    throw new Error(`mốc không đủ: nodes=${nodes} dialogHome=${home.length} quickViewF1=${hasQuickView} scripts=${scripts.length}`);
  }
  return { nodes, scripts: [...new Set(scripts)].sort(), dialogs };
}

async function modeBefore() {
  if (fs.existsSync(path.join(BEFORE, 'meta.json')) && !run.force) throw new Error('đã có mốc ở ' + BEFORE + ' (thêm --force để ghi đè, chỉ trên code chưa đổi)');
  const session = await open(F1);
  try {
    const state = await captureState(session);
    fs.mkdirSync(BEFORE, { recursive: true });
    const sectionId = (await snapshot(session.page)).sectionId;
    if (!sectionId) throw new Error('không tìm được section id');
    const targets = { F1, F2, F3, F4: fs.existsSync(F4_FIXTURE) ? F4 : null, F5: run.empty || null };
    for (const [name, target] of Object.entries(targets)) {
      if (!target) {
        report('SKIP', MODES.before.ac, name, { reason: name === 'F4' ? 'chưa có templates/collection.qa-facets-off.json' : 'chưa truyền --empty <collection rỗng>' });
        continue;
      }
      const onPage = await fetchHtml(session.context, target);
      const id = (await snapshot(session.page, onPage)).sectionId || sectionId;
      const html = await fetchHtml(session.context, withParams(target, [['section_id', id]]));
      fs.writeFileSync(path.join(BEFORE, name + '.html'), html);
      report('PASS', MODES.before.ac, name, { bytes: html.length, sectionId: id });
    }
    fs.writeFileSync(path.join(BEFORE, 'meta.json'), JSON.stringify({ date: new Date().toISOString(), ...state }, null, 1));
    report('PASS', MODES.before.ac, 'meta', { nodes: state.nodes, scripts: state.scripts, dialogsHome: state.dialogs.home.length, dialogsF1: state.dialogs.f1.length, dir: BEFORE });
  } finally {
    await session.browser.close();
  }
}

async function modeSame() {
  const file = path.join(BEFORE, 'meta.json');
  if (!fs.existsSync(file)) throw new Error('chưa có mốc: chạy before trên code chưa đổi (' + file + ')');
  const base = JSON.parse(fs.readFileSync(file, 'utf8'));
  const session = await open(F1);
  try {
    const now = await captureState(session);
    const extraScripts = now.scripts.filter((s) => !base.scripts.includes(s));
    verdict('T01-P1', 'nodes+scripts', { nodes: now.nodes <= base.nodes + 120, noNewScript: !extraScripts.length },
      { nodesBefore: base.nodes, nodesNow: now.nodes, limit: base.nodes + 120, extraScripts });
    for (const place of ['home', 'f1']) {
      const ids = [...new Set([...base.dialogs[place], ...now.dialogs[place]].map((d) => d.id))];
      const changed = ids.filter((id) => {
        const a = base.dialogs[place].find((d) => d.id === id);
        const b = now.dialogs[place].find((d) => d.id === id);
        return !a || !b || a.html !== b.html;
      });
      verdict('T01-R3', 'dialogs-' + place, { identical: !changed.length }, { compared: ids.length, changed });
    }
  } finally {
    await session.browser.close();
  }
}

/* ---------- t0 ---------- */

async function modeT0() {
  const target = run.path || F2;
  const session = await open(target);
  const { page, context } = session;
  try {
    const full = async (t) => snapshot(page, await fetchHtml(context, t));
    const base = await full(target);
    const id = base.sectionId;
    if (!id) throw new Error('không tìm được section id');
    const section = async (t) => full(withParams(t, [['section_id', id]]));
    const color = candidates(base, /color/i)[0];
    const max = Number((base.prices.find((p) => /lte/.test(p.name)) || {}).max);
    if (!color || !max) throw new Error(`không đủ dữ liệu lọc (color=${!!color} priceMax=${max || 0})`);
    const combos = {
      color: [[color.name, color.value]],
      price: [['filter.v.price.lte', String(Math.floor(max / 2))]],
      mix: [[color.name, color.value], ['filter.v.price.lte', String(Math.floor(max))], ['sort_by', 'price-ascending']]
    };
    const filtered = {};
    for (const [name, pairs] of Object.entries(combos)) {
      const url = withParams(target, pairs);
      const whole = await full(url);
      const part = await section(url);
      filtered[name] = { whole, part };
      const diff = diffSnapshots(whole, part);
      const priceSame = JSON.stringify(whole.prices) === JSON.stringify(part.prices);
      verdict('T0-1', 'section-vs-full-' + name, { same: !diff.length && priceSame, notEmpty: whole.handles.length > 0 },
        { url, diff, priceSame, cards: whole.handles.length, boxes: part.boxes.length });
    }

    const order = (snap) => snap.boxes.map((b) => b.key);
    for (const [name, { whole }] of Object.entries(filtered)) {
      const keys = order(whole);
      const kept = order(base).filter((k) => keys.includes(k));
      report('INFO', 'T0-2', name, {
        valuesUnfiltered: base.boxes.length,
        valuesFiltered: keys.length,
        sameOrder: JSON.stringify(kept) === JSON.stringify(keys.filter((k) => kept.includes(k)))
      });
    }

    const sorts = base.sortOptions.length
      ? base.sortOptions
      : base.sortLinks.map((l) => new URL(l.href, 'http://x').searchParams.get('sort_by')).filter(Boolean);
    const relevance = sorts.filter((s) => /relevan/.test(s));
    const effect = {};
    for (const value of relevance) {
      const snap = await section(withParams(target, [['sort_by', value]]));
      effect[value] = { sameOrderAsDefault: JSON.stringify(snap.handles) === JSON.stringify(base.handles) };
    }
    report('INFO', 'T0-3', 'sort-options', { options: sorts, relevance: effect });

    const part = filtered.mix.part;
    const hrefs = [...part.pageLinks, ...part.chips.map((c) => c.href), ...part.sortLinks.map((l) => l.href)];
    report('INFO', 'T0-4', 'section_id-in-links', {
      pageLinks: part.pageLinks.length,
      chipLinks: part.chips.length,
      sortLinks: part.sortLinks.length,
      withSectionId: [...new Set([...hrefs.filter((h) => /section_id=/.test(h)), ...part.sectionIdHrefs])],
      note: part.sortLinks.length ? '' : 'chưa có link sắp xếp (markup cũ): chạy lại t0 sau Task 01'
    });
    // sort links only exist from Task 01 and are not part of "pagination" hrefs, so they are listed above

    const perGroup = base.boxes.reduce((acc, b) => ({ ...acc, [b.name]: (acc[b.name] || 0) + 1 }), {});
    const all = await full(F1); // full page: the section id differs between templates
    const perGroupF1 = all.boxes.reduce((acc, b) => ({ ...acc, [b.name]: (acc[b.name] || 0) + 1 }), {});
    report('INFO', 'T0-5', 'values-per-group', {
      F2: perGroup,
      F1: perGroupF1,
      groupsOver50: Object.entries(perGroupF1).filter(([, n]) => n > 50).map(([k]) => k),
      note: 'nếu không nhóm nào > 50 thì dữ liệu cửa hàng không đủ để kết luận; nhóm đúng 50 đáng ngờ bị cắt'
    });

    const maxOf = (snap) => (snap.prices.find((p) => /lte/.test(p.name)) || {}).max;
    report('INFO', 'T0-6', 'range_max', { unfiltered: maxOf(base), color: maxOf(filtered.color.part), price: maxOf(filtered.price.part), mix: maxOf(filtered.mix.part) });
  } finally {
    await session.browser.close();
  }
}

/* ---------- nojs ---------- */

async function assertJsOff(page) {
  // match count of the "JS disabled" simulation: the inline head script defines window.Shopify when JS runs
  const off = await page.evaluate(() => typeof window.Shopify === 'undefined');
  if (!off) throw new Error('giả lập tắt JS không có tác dụng (window.Shopify vẫn có): 0 lần khớp');
}

async function colorAndMax(session, target) {
  const snap = await snapshot(session.page, await fetchHtml(session.context, target));
  const boxes = candidates(snap, /color/i);
  const max = Math.floor(Number((snap.prices.find((p) => /lte/.test(p.name)) || {}).max));
  if (!boxes.length || !max) throw new Error(`không đủ dữ liệu lọc ở ${target} (ô=${boxes.length} priceMax=${max || 0})`);
  return { boxes, max };
}

async function nojsSortLinks(session, caseName, withPage) {
  const { page, context } = session;
  const target = run.path || F2;
  let url = target;
  if (withPage) url = withParams(target, [['page', '2']]);
  else {
    const { boxes, max } = await colorAndMax(session, target);
    url = withParams(target, [[boxes[0].name, boxes[0].value], ['filter.v.price.lte', String(max)], ['sort_by', 'price-ascending']]);
  }
  await visit(page, url);
  await assertJsOff(page);
  const links = (await snapshot(page)).sortLinks;
  const ignore = ['sort_by', 'page'];
  const bad = (numeric) => links.filter((l) => !samePairs(l.href, url, { ignore, numeric })
    || !new URL(l.href, 'http://x').searchParams.get('sort_by')
    || new URL(l.href, 'http://x').searchParams.has('page')).map((l) => l.href);
  const emptySort = links.filter((l) => /sort_by=(&|$)/.test(l.href)).length;
  const data = { url, links: links.length, mismatchNumeric: bad(true), mismatchStringOnly: bad(false).length - bad(true).length, emptySort };
  if (withPage) {
    verdict('T01-N1', 'sort-links-from-page2', { hasLinks: links.length > 1, noMismatch: !data.mismatchNumeric.length }, data, caseName);
    return;
  }
  // click a sort other than the current one, then compare with opening that URL directly
  const current = new URL(url, 'http://x').searchParams.get('sort_by');
  const next = links.find((l) => new URL(l.href, 'http://x').searchParams.get('sort_by') !== current);
  let sameGrid = false;
  if (next) {
    const value = new URL(next.href, 'http://x').searchParams.get('sort_by');
    if (!(await chooseSort(page, value))) throw new Error('không bấm được link sắp xếp ' + value);
    await page.waitForURL((u) => u.searchParams.get('sort_by') === value);
    await page.waitForLoadState('load');
    const clicked = await snapshot(page);
    const direct = await snapshot(page, await fetchHtml(context, relative(next.href)));
    sameGrid = direct.handles.length > 0 && JSON.stringify(clicked.handles) === JSON.stringify(direct.handles);
    data.clicked = next.href;
    data.cards = clicked.handles.length;
  }
  verdict('T01-N1', 'sort-links', { hasLinks: links.length > 1, noMismatch: !data.mismatchNumeric.length, clickedGridEqualsDirect: sameGrid }, data, caseName);
}

async function nojsApply(session) {
  const { page } = session;
  const target = withParams(run.path || F2, [['sort_by', 'price-ascending']]);
  const { boxes, max } = await colorAndMax(session, target);
  const picks = boxes.filter((b) => b.name === boxes[0].name).slice(0, 2);
  if (picks.length < 2) throw new Error('cần 2 ô cùng nhóm để tick, chỉ có ' + picks.length);
  await visit(page, target);
  await assertJsOff(page);
  const net = watch(page);
  const openedBy = await openDrawer(page);
  for (const pick of picks) await (await revealInput(page, pick.name, pick.value)).check();
  await (await revealInput(page, 'filter.v.price.lte')).fill(String(max));
  const apply = page.locator('dialog[open] [data-facets-apply], dialog[open] button[type="submit"][form]').first();
  await Promise.all([page.waitForURL((u) => u.searchParams.has(picks[0].name)), apply.click()]);
  await page.waitForLoadState('load');
  const after = new URL(page.url());
  const expected = [...picks.map((p) => [p.name, p.value]), ['filter.v.price.lte', String(max)], ['sort_by', 'price-ascending']];
  const view = new URL(target, 'http://x').searchParams.get('view');
  if (view) expected.push(['view', view]);
  const missing = expected.filter(([k, v]) => !after.searchParams.getAll(k).includes(v)).map((p) => p.join('='));
  const chips = await drawer(page).locator('[data-facets-active] a[href]').evaluateAll((els) => els.filter((a) => !a.hasAttribute('data-facets-clear') && !/^\s*clear all\s*$/i.test(a.textContent)).length);
  const number = Number((/\d+/.exec((await filterButton(page).textContent()) || '') || [])[0] || 0);
  verdict('T01-N2', 'tick-apply', { oneLoad: net.documents.length === 1, urlComplete: !missing.length, chipsEqualButton: chips > 0 && chips === number },
    { loads: net.documents.length, missing, chips, buttonNumber: number, expectedChips: picks.length + 1, openedBy }, 'n2');
}

async function nojsEmpty(session, which) {
  const { page } = session;
  const target = which === 'n3c' ? run.empty : run.path || { n3a: F3, n3b: F4 }[which];
  if (which === 'n3b' && !run.path && !fs.existsSync(F4_FIXTURE)) {
    report('SKIP', 'T01-N3', 'F4', { reason: 'chưa có templates/collection.qa-facets-off.json (show_filters: false)' });
    return;
  }
  if (!target) {
    report('SKIP', 'T01-N3', 'F5', { reason: 'CHƯA KIỂM: chưa truyền --empty <collection rỗng>' });
    return;
  }
  await visit(page, target);
  await assertJsOff(page);
  const snap = await snapshot(page);
  const counts = {
    filterButtons: await filterButton(page).count(),
    sortControls: (await page.locator('[data-facets-sort]').count()) + (await page.locator('select[name="sort_by"]').count()),
    sortLinks: snap.sortLinks.length,
    toolbars: await page.locator('.main-collection__toolbar, [data-facets-sort], [data-facets-count], [commandfor^="FacetDrawer-"]').count()
  };
  if (which === 'n3a') {
    const empty = page.locator('.main-collection__empty').first();
    const clear = empty.locator('a[href]').first();
    const visible = (await empty.count()) > 0 && (await empty.isVisible());
    const href = (await clear.count()) ? await clear.getAttribute('href') : '';
    verdict('T01-N3', 'F3-empty', { noCards: !snap.handles.length, emptyRow: visible, clearAll: !!href && !/filter\./.test(href) && (await clear.isVisible()) },
      { cards: snap.handles.length, clearHref: href }, which);
  } else if (which === 'n3b') {
    verdict('T01-N3', 'F4-filters-off', { noFilterButton: counts.filterButtons === 0, sortKept: counts.sortLinks > 1, hasCards: snap.handles.length > 0 }, counts, which);
  } else {
    verdict('T01-N3', 'F5-empty-collection', { noToolbar: counts.toolbars === 0, noCards: !snap.handles.length, emptyRow: (await page.locator('.main-collection__empty').count()) === 1 }, counts, which);
  }
}

const gridState = (page) => page.evaluate(() => {
  const item = document.querySelector('[data-facets-results] li, .main-collection__grid > li');
  const grid = item && item.parentElement;
  const radios = [...document.querySelectorAll('input[name^="grid-size-"]')];
  const checked = radios.find((r) => r.checked);
  return {
    template: grid ? getComputedStyle(grid).gridTemplateColumns : 'none',
    visibleSizeButtons: radios.filter((r) => r.checkVisibility()).length,
    checked: checked ? checked.value : null
  };
});

async function chooseSize(page, value) {
  const radio = page.locator(`input[name^="grid-size-"][value="${value}"]`).first();
  if (!(await radio.count())) throw new Error('không có nút cỡ lưới ' + value);
  await radio.check();
  await rest(page);
}

async function nojsGrid(session) {
  const { page } = session;
  await visit(page, run.path || F1);
  await assertJsOff(page);
  const first = await gridState(page);
  const initialColumns = countColumns(first.template);
  if (!initialColumns) throw new Error('không thấy lưới sản phẩm');
  if (run.width < 768) {
    verdict('T02-N3', 'grid-mobile', { noSizeButtons: first.visibleSizeButtons === 0, columns: initialColumns === run.m },
      { columns: initialColumns, expected: run.m, visibleSizeButtons: first.visibleSizeButtons }, 'grid');
    return;
  }
  const want = expectedSizes(run.n);
  const got = { initial: initialColumns, initialChecked: first.checked };
  for (const size of ['large', 'small']) {
    await chooseSize(page, size);
    got[size] = countColumns((await gridState(page)).template);
  }
  const checkedWant = run.n === want.large ? 'large' : 'small';
  verdict('T02-N3', 'grid-N' + run.n, {
    twoButtons: first.visibleSizeButtons === 2,
    opensAtN: got.initial === want.initial,
    checkedMatchesN: got.initialChecked === checkedWant,
    large: got.large === want.large,
    small: got.small === want.small
  }, { got, want, checkedWant }, 'grid');
}

const CASE_AC = { n1: 'T01-N1', n1p: 'T01-N1', n2: 'T01-N2', n3a: 'T01-N3', n3b: 'T01-N3', n3c: 'T01-N3', grid: 'T02-N3' };

async function modeNojs() {
  if (run.path && (!run.cases || run.cases.length !== 1)) throw new Error('nojs --path cần đúng một --case');
  const wanted = run.cases || ['n1', 'n1p', 'n2', 'n3a', 'n3b', 'n3c'];
  const table = {
    n1: (s) => nojsSortLinks(s, 'n1', false),
    n1p: (s) => nojsSortLinks(s, 'n1p', true),
    n2: nojsApply,
    n3a: (s) => nojsEmpty(s, 'n3a'),
    n3b: (s) => nojsEmpty(s, 'n3b'),
    n3c: (s) => nojsEmpty(s, 'n3c'),
    grid: nojsGrid
  };
  for (const name of wanted) {
    if (!table[name]) throw new Error('ca lạ: ' + name);
    run.js = false;
    const session = await open('/', { js: false });
    try {
      await table[name](session);
    } catch (e) {
      rethrowBlocked(e);
      report('ERR', CASE_AC[name], name, { error: e.message.split('\n')[0] });
    } finally {
      await session.browser.close();
    }
  }
}

/* ---------- parity (T03a-N1) ---------- */

async function parityAt(session, target) {
  const { page, context } = session;
  await visit(page, target);
  const net = watch(page);
  const base = await snapshot(page);
  // a value whose server result differs from the unfiltered grid, so "nothing changed" cannot pass
  let pick = null;
  let expectedUrl = '';
  for (const box of candidates(base, /color/i).slice(0, 4)) {
    const url = withParams(target, [[box.name, box.value]]);
    const snap = await snapshot(page, await fetchHtml(context, url));
    if (JSON.stringify([snap.handles, snap.count]) !== JSON.stringify([base.handles, base.count])) {
      pick = box;
      expectedUrl = url;
      break;
    }
  }
  if (!pick) throw new Error('không có giá trị lọc nào làm lưới đổi ở ' + target);
  await openDrawer(page);
  const input = await revealInput(page, pick.name, pick.value);
  const before = await signature(page);
  net.documents.length = 0;
  await input.click();
  const changed = await waitUpdate(page, net, before);
  const mine = await snapshot(page);
  const drawerOpen = (await page.locator('dialog[id^="FacetDrawer-"][open]').count()) === 1;
  const url = relative(page.url());
  const other = await context.newPage();
  await visit(other, samePairs(url, expectedUrl, { ignore: ['page'], numeric: true }) ? url : expectedUrl);
  const direct = await snapshot(other);
  await other.close();
  const focused = mine.boxes.filter((b) => b.focused).map((b) => b.key);
  const diff = diffSnapshots(mine, direct, focused);
  const reason = !changed || JSON.stringify(mine.handles) === JSON.stringify(base.handles) ? 'lưới không đổi' : '';
  verdict('T03a-N1', new URL(target, 'http://x').pathname, {
    gridChanged: !reason,
    urlMatches: samePairs(url, expectedUrl, { numeric: true }),
    sameAsDirect: !diff.length,
    noDocumentRequest: net.documents.length === 0,
    drawerOpen,
    noSectionIdHref: mine.sectionIdHrefs.length === 0
  }, {
    reason,
    ticked: pick.key,
    url,
    diff,
    cards: [mine.handles.length, direct.handles.length],
    documents: net.documents.length,
    focusedSkipped: focused,
    priceSame: JSON.stringify(mine.prices) === JSON.stringify(direct.prices),
    sortLinks: mine.sortLinks.length,
    pageLinks: mine.pageLinks.length
  }, 'parity');
}

/* ---------- parity --case size (T03a-N7) ---------- */

// column count, checked size, and for the first cards: loaded image width vs need, sizes attribute vs cell
async function sizeState(page) {
  const count = Math.min(3, await page.locator('[data-facets-results] li img, .main-collection__grid > li img').count());
  if (count) await page.locator('[data-facets-results] li img, .main-collection__grid > li img').first().scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-facets-results] li, .main-collection__grid > li')].slice(0, 3)
    .every((li) => { const img = li.querySelector('img'); return !img || (img.complete && img.currentSrc); }), null, { timeout: 10000 });
  const cards = await page.evaluate(() => [...document.querySelectorAll('[data-facets-results] li, .main-collection__grid > li')]
    .slice(0, 3)
    .map((li) => {
      const img = li.querySelector('.product-card__image--primary, img[sizes]');
      if (!img || !img.currentSrc) return null;
      const sizes = img.getAttribute('sizes') || '';
      const parts = sizes.split(/,(?![^(]*\))/).map((p) => p.trim());
      const match = parts.map((p) => /^(\([^)]*\))\s+(.*)$/.exec(p) || [p, '', p]).find((m) => !m[1] || matchMedia(m[1]).matches);
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;visibility:hidden;height:0;width:' + (match ? match[2] : '100vw');
      document.body.append(probe);
      const sizesPx = probe.getBoundingClientRect().width;
      probe.remove();
      const widths = (img.getAttribute('srcset') || '').match(/\s\d+w/g) || [];
      return {
        current: Number(new URL(img.currentSrc, location.href).searchParams.get('width') || 0),
        largest: Math.max(0, ...widths.map((w) => parseInt(w, 10))),
        need: Math.floor(img.getBoundingClientRect().width * devicePixelRatio),
        sizesPx: Math.round(sizesPx),
        cellPx: Math.round(li.getBoundingClientRect().width)
      };
    })
    .filter(Boolean));
  const grid = await gridState(page);
  return { columns: countColumns(grid.template), checked: grid.checked, cards };
}

const sizeChecks = (state, columnsWanted) => ({
  columns: state.columns === columnsWanted,
  imagesSharp: state.cards.length > 0 && state.cards.every(imageWideEnough),
  sizesMatch: state.cards.length > 0 && state.cards.every((c) => sizesMatch(c.sizesPx, c.cellPx))
});

async function sizeUntouched(target) {
  const session = await open('/');
  const images = [];
  try {
    session.page.on('request', (r) => { if (r.resourceType() === 'image' && /\/(products|files)\//.test(r.url())) images.push(r.url()); });
    await visit(session.page, target);
    await session.page.waitForLoadState('networkidle');
    const atLoad = images.length;
    await session.page.waitForTimeout(3000);
    const byFile = new Map();
    images.forEach((u) => {
      const url = new URL(u);
      byFile.set(url.pathname, (byFile.get(url.pathname) || new Set()).add(url.searchParams.get('width')));
    });
    // swatch and thumbnail files may legitimately be requested at several widths, so only large ones count
    const twice = [...byFile].filter(([, w]) => [...w].filter((x) => Number(x) >= 200).length > 1).map(([file]) => file.split('/').pop());
    if (!atLoad) throw new Error('không bắt được request ảnh nào');
    verdict('T03a-N7', 'size-untouched', { noExtraAfterLoad: images.length === atLoad, noSecondWidth: !twice.length },
      { atLoad, after3s: images.length, requestedAtTwoWidths: twice }, 'size');
  } finally {
    await session.browser.close();
  }
}

async function modeSize() {
  const target = run.path || F1;
  if (run.width < 768) throw new Error('T03a-N7 chỉ đo ở >= 768 (nút cỡ ẩn ở mobile)');
  const session = await open(target);
  const { page } = session;
  const want = expectedSizes(run.n).large;
  try {
    const net = watch(page);
    await chooseSize(page, 'large');
    const chosen = await sizeState(page);
    verdict('T03a-N7', 'size-large', sizeChecks(chosen, want), chosen, 'size');

    const snap = await snapshot(page);
    const box = candidates(snap, /color/i)[0];
    if (!box) throw new Error('không có ô lọc');
    await openDrawer(page);
    let before = await signature(page);
    await (await revealInput(page, box.name, box.value)).click();
    const filtered = await waitUpdate(page, net, before);
    await drawer(page).evaluate((el) => el.close());
    await qa.settle(page);
    const afterTick = await sizeState(page);
    verdict('T03a-N7', 'size-after-filter', { gridChanged: filtered, checked: afterTick.checked === 'large', ...sizeChecks(afterTick, want) }, afterTick, 'size');

    before = await signature(page);
    const sorted = (await chooseSort(page, 'price-ascending')) && (await waitUpdate(page, net, before));
    const afterSort = await sizeState(page);
    verdict('T03a-N7', 'size-after-sort', { gridChanged: sorted, checked: afterSort.checked === 'large', ...sizeChecks(afterSort, want) }, afterSort, 'size');

    let back = false;
    if (filtered) {
      before = await signature(page);
      net.documents.length = 0;
      await page.goBack();
      back = (await waitUpdate(page, net, before)) && net.documents.length === 0;
    }
    const afterBack = await sizeState(page);
    verdict('T03a-N7', 'size-after-back', { wentBackInPage: back, checked: afterBack.checked === 'large', ...sizeChecks(afterBack, want) }, afterBack, 'size');

    const href = await page.locator('[data-facets-results] li a[href*="/products/"], .main-collection__grid li a[href*="/products/"]').first().getAttribute('href');
    await visit(page, relative(href));
    await page.goBack({ waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
    const returned = await sizeState(page);
    const returnedWant = returned.checked === 'large' ? want : expectedSizes(run.n).small;
    verdict('T03a-N7', 'size-leave-and-back', sizeChecks(returned, returnedWant), returned, 'size');
  } finally {
    await session.browser.close();
  }
  await sizeUntouched(target);
}

async function modeParity() {
  if ((run.cases || []).includes('size')) return modeSize();
  for (const target of run.path ? [run.path] : [F1, F2]) {
    const session = await open('/');
    try {
      await parityAt(session, target);
    } catch (e) {
      rethrowBlocked(e);
      report('ERR', 'T03a-N1', target, { error: e.message.split('\n')[0] });
    } finally {
      await session.browser.close();
    }
  }
}

/* ---------- sort (T03a-N2) ---------- */

async function modeSort() {
  const target = run.path || F1;
  const session = await open('/');
  const { page, context } = session;
  try {
    const all = await snapshot(page, await fetchHtml(context, target));
    const color = candidates(all, /color/i)[0];
    if (!color) throw new Error('không có ô lọc màu');
    const colored = withParams(target, [[color.name, color.value]]);
    await visit(page, colored);
    const net = watch(page);
    const value = 'price-ascending';
    let before = await signature(page);
    const chosen = await chooseSort(page, value);
    const changed = chosen && (await waitUpdate(page, net, before));
    const mine = await snapshot(page);
    const url = relative(page.url());
    const expected = withParams(colored, [['sort_by', value]]);
    const direct = await snapshot(page, await fetchHtml(context, expected));
    const active = mine.sortLinks.filter((l) => l.current);
    const id = await sortMenu(page);
    const openerText = id ? ((await page.locator(`[commandfor="${id}"][command^="show"]`).first().textContent()) || '').replace(/\s+/g, ' ').trim() : '';
    const documents = net.documents.length;
    verdict('T03a-N2', 'sort-with-color', {
      sortLinkExists: chosen,
      menuClosed: chosen && (!id || (await page.locator(`[id="${id}"][open]`).count()) === 0),
      tickMoved: active.length === 1 && active[0].href.includes('sort_by=' + value),
      buttonText: active.length === 1 && openerText.includes(active[0].text),
      urlKeepsColor: samePairs(url, expected, { numeric: true }),
      gridEqualsDirect: changed && direct.handles.length > 0 && JSON.stringify(mine.handles) === JSON.stringify(direct.handles)
    }, { url, openerText, documents, passesWithNoReloadRule: documents === 0, cards: mine.handles.length }, '');

    const size = candidates(mine, /size/i).filter((b) => /size/i.test(b.name))[0];
    let kept = false;
    let data = { reason: size ? '' : 'không có ô lọc cỡ' };
    if (size && chosen) {
      await openDrawer(page);
      before = await signature(page);
      await (await revealInput(page, size.name, size.value)).click();
      const ticked = await waitUpdate(page, net, before);
      const after = relative(page.url());
      kept = ticked && samePairs(after, withParams(expected, [[size.name, size.value]]), { numeric: true });
      data = { url: after, ticked: size.key };
    }
    verdict('T03a-N2', 'filter-keeps-sort', { sortAndColorKept: kept }, data, '');
  } finally {
    await session.browser.close();
  }
}

/* ---------- load (T03a-P1) ---------- */

async function modeLoad() {
  const target = run.path || F1;
  const session = await open('/');
  const { page } = session;
  try {
    const seen = { loader: 0, module: 0 };
    page.on('request', (r) => {
      if (/\/collection-facets\.js(\?|$)/.test(r.url())) seen.loader += 1;
      if (/\/collection-facets-update\.js(\?|$)/.test(r.url())) seen.module += 1;
    });
    await visit(page, target);
    if (!(await filterButton(page).count())) throw new Error('không thấy nút Filter ở ' + target);
    await page.waitForTimeout(5000); // the AC itself: 5 s without touching the page
    const atRest = { ...seen };
    verdict('T03a-P1', 'load-5s', { oneLoader: atRest.loader === 1, noModule: atRest.module === 0 }, atRest, '');
    if (run.width < 768) {
      report('SKIP', 'T03a-P1', 'hover', { reason: 'rê chuột chỉ đo ở desktop' });
      return;
    }
    await filterButton(page).hover();
    await page.waitForRequest(/\/collection-facets-update\.js/, { timeout: 4000 }).catch(() => null); // count below decides
    await page.waitForLoadState('networkidle');
    verdict('T03a-P1', 'hover-filter', { oneModule: seen.module === 1, loaderStillOne: seen.loader === 1 }, { ...seen, pageErrors: session.errors }, '');
  } finally {
    await session.browser.close();
  }
}

/* ---------- main ---------- */

function rethrowBlocked(e) {
  if (/BLOCKED_429/.test(e.message)) throw e;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--self-test') return selfTest();
  if (PENDING.includes(argv[0])) {
    console.log(`CHƯA VIẾT: chế độ "${argv[0]}" (không chấm gì)`);
    return 2;
  }
  if (!MODES[argv[0]]) {
    console.log(USAGE);
    return 2;
  }
  run = parseArgs(argv);
  qa = require('./preview.cjs');
  console.log(`# ${run.mode} AC: ${MODES[run.mode].ac} | Không tính: ${MODES[run.mode].skip}`);
  const modes = { before: modeBefore, same: modeSame, t0: modeT0, nojs: modeNojs, parity: modeParity, sort: modeSort, load: modeLoad };
  try {
    await modes[run.mode]();
  } catch (e) {
    const secret = process.env.STORE_PASSWORD;
    const message = e.message.split('\n')[0];
    report('ERR', MODES[run.mode].ac, run.mode, { error: secret ? message.split(secret).join('…') : message });
  }
  console.log(`# PASS=${tally.PASS} FAIL=${tally.FAIL} ERR=${tally.ERR} SKIP=${tally.SKIP} INFO=${tally.INFO}`);
  if (tally.ERR) return 2;
  if (tally.FAIL) return 1;
  // a skipped part or nothing measured can never count as a pass
  return tally.SKIP || !(tally.PASS + tally.INFO) ? 2 : 0;
}

main().then((code) => process.exit(code), (e) => {
  console.error(e.message.split('\n')[0]);
  process.exit(2);
});
