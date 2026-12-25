/**
 * cart-line-edit-save.cjs — PRD-20d Task.03b: LƯU biến thể mới của một dòng giỏ (mode save). fail, race: chưa viết, thoát 2.
 * Từ tools/: STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239
 *   node qa/cart-line-edit-save.cjs save [--browser chromium|webkit|firefox] [--width 1440] [--only <chuỗi trong tên ca>] [--place drawer|page]
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242).
 *   save  line      T03b-N1: qa-ten-sizes x3 có Note, _ref cạnh một dòng khác, đổi cỡ, Save (ngăn giỏ ở /, trang /cart)
 *         count     T03b-N1: nơi khác thêm 2 món khi bảng đang mở: số trên icon phải theo giỏ sau khi lưu
 *         early     J5: /cart.js trả chậm 3 s, bấm Save trước khi dòng được đọc
 *         merge     T03b-N2: biến thể mới trùng một dòng cùng thuộc tính (2 + 1), cạnh một dòng cùng biến thể khác Note
 *         unit      T03b-N2: qa-unit-price nhiều dòng, giảm giá tự động đổi khóa dòng (J4)
 *         plan-kept, plan-lost, plan-required   T03b-N2: gói định kỳ; lost và required sửa HTML section trả về
 *   Mặc định: line, count, early chạy cả hai nơi; các ca còn lại chỉ ở ngăn giỏ (--place page để chạy ở /cart).
 * Mỗi dòng kết quả in từng phép kiểm (checks) và POST đã gửi. Bảng không đóng: in thêm stuck = data-state, aria-busy, focus, nhật ký request.
 * BREAK=1: mỗi ca chạy một lần cho mỗi đối chứng (sửa JS trả về); phép kiểm mà đối chứng nhắm tới phải FAIL, không thì TOOL, thoát 2.
 * Thoát 0 PASS · 1 FAIL · 2 lỗi công cụ. Dọn giỏ khi xong.
 */
const { openPreview, settle, check429, safeGoto, markBlocked, STORE } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0];
const browserName = flag('browser', 'chromium');
const width = Number(flag('width', '1440'));
const only = flag('only', '');
const placeFlag = flag('place', '');
const BREAK = process.env.BREAK === '1';

const PLACES = {
  drawer: { url: '/', scope: '#CartDrawer-Dialog', dialog: '#CartDrawer-LineEdit' },
  page: { url: '/cart?view=qa-cart-tools', scope: '[data-cart-content]', dialog: '#CartPage-LineEdit' },
};
const TEN = 68574720033064; // qa-ten-sizes Chocolate / XS
const STOCK = 68910976041256; // qa-stock-states S, 3 in stock; has a pencil too
const PLAN = { variant: 68800903020840, id: 692304707880 }; // qa-price-range-rating
const PROPS = { Note: 'A & <b> "x"', _ref: 'r-1?a=1&b=2' };
const SECTION = /[?&]section_id=cart-line-edit(&|$)/;
const CART = /\/cart\.js(\?|$)/;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let failed = 0;
let toolErrors = 0;
const toolError = (text) => { toolErrors += 1; console.log('TOOL ' + text); };

/** checks: { name: true | false }. In a control run, control.fails is the check that has to be false. */
const report = (label, checks, data, control) => {
  const wrong = Object.keys(checks).filter((name) => !checks[name]);
  if (wrong.length) failed += 1;
  console.log(`${wrong.length ? 'FAIL' : 'PASS'} ${control ? `[BREAK ${control.name}] ` : ''}${mode} ${browserName} ${width} ${label} wrong=${JSON.stringify(wrong)} checks=${Object.keys(checks).length} ${JSON.stringify(data)}`);
  if (control && !wrong.includes(control.fails)) toolError(`control ${control.name} of ${label}: "${control.fails}" did not fail`);
};

/* --- controls: { name, fails, files: { 'file-name': [[from, to]] } } --- */
const BLIND = ['Object.entries(properties || {}).map', 'Object.entries({}).map']; // the module no longer tells lines apart by property
const CONTROLS = {
  line: [
    { name: 'drop-_ref', fails: 'properties', files: { 'cart-line-edit': [BLIND, ['const body = { id: variantId, quantity, properties };', 'const body = { id: variantId, quantity, properties: { Note: properties.Note } };']] } },
    { name: 'keep-old', fails: 'oldGone', files: { 'cart-line-edit': [['quantity: 0, sections:', 'quantity: 1, sections:']] } },
    { name: 'touch-other', fails: 'others', files: { 'cart-line-edit': [['const start = countOf(before, targetId);', "const start = countOf(before, targetId); await cart.post('cart/change.js', { id: before.find((item) => item.variant_id !== line.variantId).key, quantity: 2 });"]] } },
    { name: 'no-heir', fails: 'focus', files: { 'cart-drawer-update': [['change.heir ? next.get(change.heir) || null : REMOVED', 'REMOVED']] } },
    { name: 'no-confirm', fails: 'posts', files: { 'cart-line-edit': [['const confirmed = await confirmLine(cart, newLine(items));', 'const confirmed = { isSaved: true };']] } },
    { name: 'no-close', fails: 'closed', files: { 'cart-line-edit': [['if (isShown) sheet.close();', '']] } },
  ],
  count: [{ name: 'old-count', fails: 'count', files: { 'cart-drawer-update': [['count.replaceWith(document.importNode(bubble, true));', ';']] } }],
  early: [{ name: 'no-line', fails: 'closed', files: { 'cart-line-edit': [["if (!line) throw failure('failed');", "throw failure('failed');"]] } }],
  merge: [
    { name: 'add-one-more', fails: 'oneLine', files: { 'cart-line-edit': [['addLine(cart, target, quantity)', 'addLine(cart, target, quantity + 1)']] } },
    { name: 'first-pencil', fails: 'focus', files: { 'cart-drawer-update': [['const { editKey } = sheet.dataset;', 'const editKey = undefined;']] } },
  ],
  unit: [{ name: 'wrong-line', fails: 'lines', files: { 'cart-line-edit': [['return lines.find((item) => item.key === key) || (lines.length === 1 ? lines[0] : null);', 'return items[items.length - 1];']] } }],
  'plan-kept': [{ name: 'drop-plan', fails: 'plan', files: { 'cart-line-edit': [['if (plan) body.selling_plan = plan;', ''], ['JSON.stringify([variantId, plan, ', 'JSON.stringify([variantId, ']] } }],
  'plan-lost': [
    { name: 'silent', fails: 'noteBefore', files: { 'cart-line-edit': [["product.toggleAttribute('data-plan-lost', !isPlanRequired && Boolean(plan));", '']] } },
    { name: 'plan-stays', fails: 'oneTime', files: { 'cart-line-edit': [['plan: isPlanKept ? line.plan : null', 'plan: line.plan']] } },
  ],
  'plan-required': [
    { name: 'save-open', fails: 'noPost', files: { 'cart-line-edit': [['save.disabled = isPlanRequired;', '']] } },
    { name: 'no-text', fails: 'told', files: { 'cart-line-edit': [["product.toggleAttribute('data-plan-missing', isPlanRequired);", '']] } },
  ],
};

const sabotage = async (page, files) => {
  const hits = {};
  for (const [name, edits] of Object.entries(files)) {
    hits[name] = 0;
    await page.route(new RegExp(`/${name}\\.js(\\?|$)`), async (route) => {
      const response = await route.fetch();
      const source = (await response.text()).replace(/\r\n/g, '\n');
      const code = edits.reduce((text, [from, to]) => {
        if (!text.includes(from)) toolError(`${name}.js has no "${from}"`);
        return text.replaceAll(from, to);
      }, source);
      if (code !== source) hits[name] += 1;
      return route.fulfill({ response, body: code });
    });
  }
  return () => { for (const [name, n] of Object.entries(hits)) if (!n) toolError(`BREAK never changed ${name}.js`); };
};

/* --- page helpers --- */
const createKit = (page) => {
  const log = []; // every request to the store: { at, method, path, body, status, ms }
  const entries = new WeakMap();
  page.on('request', (request) => {
    if (!request.url().startsWith(STORE) || /shopifycloud|monorail|\/api\/collect/.test(request.url())) return;
    const url = new URL(request.url());
    const entry = { at: Date.now(), method: request.method(), path: url.pathname, query: url.search.slice(0, 60), body: request.postData() };
    entries.set(request, entry);
    log.push(entry);
  });
  const end = (request, status) => { const entry = entries.get(request); if (entry) Object.assign(entry, { status, ms: Date.now() - entry.at }); };
  page.on('response', (res) => end(res.request(), res.status()));
  page.on('requestfailed', (request) => end(request, request.failure()?.errorText));

  const api = async (url, body) => {
    const out = await page.evaluate(async ({ url, body }) => {
      const res = await fetch('/' + url, {
        method: body ? 'POST' : 'GET',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      return { status: res.status, data: res.ok ? await res.json() : null };
    }, { url, body });
    check429(out.status, STORE + '/' + url);
    if (!out.data) throw new Error(url + ' ' + out.status);
    return out.data;
  };
  const readCart = async () => {
    const cart = await api('cart.js');
    return {
      count: cart.item_count,
      items: cart.items.map((item) => ({
        key: item.key, variant: item.variant_id, quantity: item.quantity, properties: item.properties || {},
        plan: item.selling_plan_allocation?.selling_plan?.id ?? null, discount: item.total_discount,
      })),
    };
  };
  const fill = async (items) => {
    await api('cart/clear.js', {});
    await api('cart/add.js', { items });
    const cart = await readCart();
    if (cart.items.length !== items.length) throw new Error(`fixture: giỏ có ${cart.items.length} dòng, cần ${items.length}`);
    return cart;
  };
  const products = {};
  const product = async (handle) => (products[handle] ||= await api(`products/${handle}.js`));

  const openPlace = async (place) => {
    await safeGoto(page, STORE + place.url, { waitUntil: 'load' });
    if (place.url !== '/') return;
    await page.waitForFunction(() => customElements.get('cart-drawer'));
    await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().click();
    await page.waitForSelector(place.scope + '[open]');
    await settle(page, place.scope);
  };
  const waitLoaded = (place) => page.waitForFunction((dialog) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    return !root.dataset.state && !root.querySelector('[aria-busy]') && root.querySelector('[data-line-edit-product]');
  }, place.dialog);
  const openLine = async (place, key) => {
    await page.locator(`${place.scope} [data-key="${key}"] [data-line-edit]`).click();
    await waitLoaded(place);
    await settle(page, place.dialog);
  };
  /** Clicks the options (by visible name) that differ from the chosen ones, waiting for the new markup each time. */
  const choose = async (place, options) => {
    for (let set = 0; set < options.length; set += 1) {
      const found = await page.evaluate(({ dialog, set, want }) => {
        const name = (input) => {
          const copy = document.querySelector(`${dialog} label[for="${input.id}"]`).cloneNode(true);
          copy.querySelectorAll('.visually-hidden').forEach((hint) => { if (/^\s*\(/.test(hint.textContent)) hint.remove(); });
          return copy.textContent.trim();
        };
        window.qaOld = document.querySelector(dialog + ' [data-line-edit-product]');
        const inputs = Array.from(document.querySelectorAll(dialog + ' fieldset')[set].querySelectorAll('input[data-option-input]'));
        const input = inputs.find((node) => name(node) === want);
        return input ? { id: input.id, isChosen: input.checked } : { names: inputs.map(name) };
      }, { ...place, set, want: options[set] });
      if (!found.id) throw new Error(`không có tùy chọn ${options[set]} trong ${found.names}`);
      if (found.isChosen) continue;
      await page.locator(`${place.dialog} label[for="${found.id}"]`).click();
      await page.waitForFunction(() => !window.qaOld.isConnected);
      await waitLoaded(place);
    }
  };
  const look = (place) => page.evaluate(({ scope, dialog }) => {
    const sheet = document.querySelector(dialog);
    const root = sheet.querySelector('[data-cart-tool-src]');
    const save = root.querySelector('[data-line-edit-save]');
    const note = root.querySelector('[data-cart-tool-src]:has([data-plan-lost]) [data-line-edit-status]');
    const status = root.querySelector('[data-line-edit-status]');
    const active = document.activeElement;
    const isSeen = (el) => !!el && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getBoundingClientRect().height > 0 && !!el.textContent.trim();
    return {
      open: sheet.open,
      state: root.dataset.state || '',
      busy: Array.from(document.querySelectorAll('[aria-busy]'), (el) => el.id || el.className),
      variant: root.querySelector('[data-line-edit-product]')?.dataset.variantId || '',
      save: save && { seen: isSeen(save), enabled: !save.disabled },
      note: isSeen(note) ? note.textContent.trim() : '',
      status: isSeen(status) ? status.textContent.trim() : '',
      planRequired: root.dataset.textPlanRequired,
      error: root.querySelector('[data-cart-tool-error]').textContent,
      focus: active.localName + (active.id ? '#' + active.id : '') + '.' + (active.classList[0] || ''),
      focusKey: active.matches('[data-line-edit]') && active.closest(scope) ? active.closest('[data-key]').dataset.key : null,
      keys: Array.from(document.querySelectorAll(scope + ' [data-key]'), (line) => line.dataset.key),
      counts: Array.from(document.querySelectorAll('[data-cart-count]'), (el) => Number(el.textContent.match(/\d+/)?.[0])),
    };
  }, place);

  const postsSince = (mark) => log.slice(mark).filter((entry) => entry.method === 'POST' && /\/cart\//.test(entry.path));
  /** Presses Save and waits for the end of it. shown: the dialog right before; now: the page after; cart: the server after. */
  const pressSave = async (place) => {
    const shown = await look(place);
    const mark = log.length;
    const from = Date.now();
    await page.locator(place.dialog + ' [data-line-edit-save]').click();
    const isClosed = await page.waitForFunction((dialog) => !document.querySelector(dialog).open
      && !document.querySelector('[data-cart-content][aria-busy], #CartDrawer-Content[aria-busy]'), place.dialog).then(() => true, () => false);
    const ms = Date.now() - from;
    await settle(page, 'body', { extra: 400 }); // focus or a request that comes later must be seen too
    const cart = await readCart();
    // on /cart the count comes with one more request (cart:updated -> cart:refresh), after the dialog is closed
    await page.waitForFunction((count) => Array.from(document.querySelectorAll('[data-cart-count]')).every((el) => Number(el.textContent.match(/\d+/)?.[0]) === count), cart.count, { timeout: 8000 }).catch(() => {}); // judged by the count check
    const countMs = Date.now() - from;
    await settle(page, 'body', { extra: 400 });
    const now = await look(place);
    const sent = postsSince(mark);
    const stuck = isClosed ? undefined : { now, log: log.slice(mark).map(({ at, method, path, query, body, status, ms: took }) => [at - from, method, path + query, (body || '').slice(0, 120), status, took]) };
    return { shown, now, isClosed: isClosed && !now.open, sent, stuck, ms, countMs, cart };
  };
  return { page, log, api, readCart, fill, product, openPlace, openLine, choose, look, pressSave, postsSince };
};

const names = (sent) => sent.map((entry) => entry.path.replace('/cart/', '') + ' ' + entry.status);
const isThreePosts = (sent) => same(names(sent), ['add.js 200', 'change.js 200', 'change.js 200'])
  && JSON.parse(sent[1].body).quantity > 0 && JSON.parse(sent[2].body).quantity === 0;
const brief = (items) => items.map((item) => `${item.variant}x${item.quantity}${Object.keys(item.properties).length ? JSON.stringify(item.properties) : ''}${item.plan ? ' plan ' + item.plan : ''}`);
/** What a line is, whatever its key: an automatic discount gives lines new keys. */
const identity = (item) => JSON.stringify([item.variant, item.quantity, Object.entries(item.properties).sort(), item.plan]);
const sameLines = (a, b) => same(a.map(identity).sort(), b.map(identity).sort());
/** Checks shared by every save that goes through. line: the cart line that must hold focus now. */
const outcome = ({ isClosed, now, cart, sent }, line) => ({
  closed: isClosed && !now.state && !now.error,
  focus: !!line && now.focusKey === line.key,
  redrawn: same([...now.keys].sort(), cart.items.map((item) => item.key).sort()),
  count: now.counts.length > 0 && now.counts.every((count) => count === cart.count),
  posts: isThreePosts(sent),
});
const facts = (done) => ({ ms: done.ms, countMs: done.countMs, after: brief(done.cart.items), focus: [done.now.focus, done.now.focusKey], counts: done.now.counts, item_count: done.cart.count, posts: names(done.sent), ...(done.stuck ? { stuck: done.stuck } : {}) });

const nextSize = async (kit) => {
  const { variants } = await kit.product('qa-ten-sizes');
  const mine = variants.find((variant) => variant.id === TEN);
  const next = variants.find((variant) => variant.available && variant.id !== TEN && variant.options[0] === mine.options[0]);
  if (!mine?.available || !next) throw new Error('fixture qa-ten-sizes đã đổi tồn kho');
  return next;
};
const lineOf = (cart, test) => cart.items.find(test);

/** qa-ten-sizes x3 with two properties next to another line, dialog open, the next size chosen. */
const startLine = async (kit, place) => {
  const next = await nextSize(kit);
  const before = await kit.fill([{ id: TEN, quantity: 3, properties: PROPS }, { id: STOCK, quantity: 1 }]);
  await kit.openPlace(place);
  await kit.openLine(place, lineOf(before, (item) => item.variant === TEN).key);
  return { next, before };
};
const checkLine = (done, { next, before }) => {
  const mine = done.cart.items.filter((item) => item.variant === next.id);
  const other = lineOf(before, (item) => item.variant === STOCK);
  return {
    oneNew: mine.length === 1 && mine[0].quantity === 3,
    properties: mine.length === 1 && same(Object.entries(mine[0].properties).sort(), Object.entries(PROPS).sort()),
    oldGone: !done.cart.items.some((item) => item.variant === TEN),
    others: same(lineOf(done.cart, (item) => item.variant === STOCK), other),
    ...outcome(done, mine[0]),
  };
};

const save = {
  async line(kit, name, place, control) {
    const start = await startLine(kit, place);
    await kit.choose(place, start.next.options);
    const done = await kit.pressSave(place);
    report(`line-${name}`, { ...checkLine(done, start), twoLines: done.cart.items.length === 2 }, { before: brief(start.before.items), ...facts(done) }, control);
  },

  async count(kit, name, place, control) {
    const extra = (await kit.product('qa-one-image')).variants[0].id;
    const start = await startLine(kit, place);
    await kit.choose(place, start.next.options);
    await kit.api('cart/add.js', { items: [{ id: extra, quantity: 2 }] }); // as another tab would
    const done = await kit.pressSave(place);
    report(`count-${name}`, { ...checkLine(done, start), wasOld: done.shown.counts.every((n) => n === 4), isSix: done.cart.count === 6 }, { countsBefore: done.shown.counts, ...facts(done) }, control);
  },

  async early(kit, name, place, control) {
    const { page } = kit;
    const seen = { hits: 0 };
    const hold = async (route) => {
      seen.hits += 1;
      if (seen.hits === 1) { await sleep(3000); seen.isAnswered = true; }
      return route.fallback();
    };
    const next = await nextSize(kit);
    const before = await kit.fill([{ id: TEN, quantity: 3, properties: PROPS }, { id: STOCK, quantity: 1 }]);
    await kit.openPlace(place);
    await page.route(CART, hold);
    await kit.openLine(place, lineOf(before, (item) => item.variant === TEN).key);
    await kit.choose(place, next.options);
    const wasEarly = seen.hits === 1 && !seen.isAnswered;
    const done = await kit.pressSave(place);
    await page.unroute(CART, hold);
    report(`early-${name}`, { wasEarly, ...checkLine(done, { next, before }) }, { hits: seen.hits, ...facts(done) }, control);
  },

  async merge(kit, name, place, control) {
    const next = await nextSize(kit);
    const before = await kit.fill([
      { id: next.id, quantity: 2, properties: PROPS }, { id: TEN, quantity: 1, properties: PROPS },
      { id: next.id, quantity: 1, properties: { Note: 'other' } }, { id: STOCK, quantity: 1 },
    ]);
    await kit.openPlace(place);
    await kit.openLine(place, lineOf(before, (item) => item.variant === TEN).key);
    await kit.choose(place, next.options);
    const done = await kit.pressSave(place);
    const merged = done.cart.items.filter((item) => item.variant === next.id && item.properties._ref);
    const want = before.items.filter((item) => item.variant !== TEN).map((item) => (item.properties._ref ? { ...item, quantity: 3 } : item));
    report(`merge-${name}`, { oneLine: merged.length === 1 && merged[0].quantity === 3, lines: sameLines(done.cart.items, want), ...outcome(done, merged[0]) },
      { before: brief(before.items), ...facts(done) }, control);
  },

  async unit(kit, name, place, control) {
    const [a, b, c] = (await kit.product('qa-unit-price')).variants.filter((variant) => variant.available);
    if (!b) throw new Error('fixture qa-unit-price cần ít nhất 2 biến thể còn hàng');
    const to = c || b;
    const before = await kit.fill([{ id: a.id, quantity: 2 }, { id: b.id, quantity: 3 }, { id: a.id, quantity: 2, properties: { Note: 'x' } }, { id: STOCK, quantity: 1 }]);
    const mine = lineOf(before, (item) => item.variant === a.id && item.properties.Note);
    await kit.openPlace(place);
    await kit.openLine(place, mine.key);
    await kit.choose(place, to.options);
    const done = await kit.pressSave(place);
    const want = before.items.map((item) => (item === mine ? { ...item, variant: to.id } : item));
    const line = lineOf(done.cart, (item) => item.variant === to.id && item.properties.Note === 'x');
    report(`unit-${name}`, { discounted: before.items.some((item) => item.discount > 0), lines: sameLines(done.cart.items, want), total: done.cart.count === before.count, ...outcome(done, line) },
      { before: brief(before.items), discounts: before.items.map((item) => item.discount), rekeyed: before.items.filter((item) => item !== mine && !done.cart.items.some(({ key }) => key === item.key)).length, ...facts(done) }, control);
  },
};

/** Opens the line of qa-price-range-rating and chooses another variant that has the plan. edit: rewrites the section of the new choice only. */
const startPlan = async (kit, place, { plan, edit }) => {
  const { variants } = await kit.product('qa-price-range-rating');
  const next = variants.find((variant) => variant.available && variant.id !== PLAN.variant && variant.selling_plan_allocations.some((item) => item.selling_plan_id === PLAN.id));
  if (!next) throw new Error('fixture qa-price-range-rating cần 2 biến thể có gói');
  const before = await kit.fill([{ id: PLAN.variant, quantity: 2, ...(plan ? { selling_plan: plan } : {}) }, { id: STOCK, quantity: 1 }]);
  const seen = { hits: 0 };
  if (edit) {
    await kit.page.route(SECTION, async (route) => {
      if (!route.request().url().includes('option_values=')) return route.fallback();
      const response = await route.fetch();
      const html = await response.text();
      const body = edit(html);
      if (body !== html) seen.hits += 1;
      return route.fulfill({ response, body });
    });
  }
  await kit.openPlace(place);
  await kit.openLine(place, lineOf(before, (item) => item.variant === PLAN.variant).key);
  const first = await kit.look(place);
  await kit.choose(place, next.options);
  return { next, before, seen, first };
};
const setPlans = (plans, isRequired) => (html) => html.replace(/data-selling-plans="[^"]*"/, `data-selling-plans="${plans}"`).replace(/data-requires-plan="[^"]*"/, `data-requires-plan="${isRequired}"`);
const checkPlan = (done, { next, before }, plan) => {
  const want = before.items.map((item) => (item.variant === PLAN.variant ? { ...item, variant: next.id, plan } : item));
  return { lines: sameLines(done.cart.items, want), ...outcome(done, lineOf(done.cart, (item) => item.variant === next.id)) };
};

Object.assign(save, {
  async 'plan-kept'(kit, name, place, control) {
    const start = await startPlan(kit, place, { plan: PLAN.id });
    const done = await kit.pressSave(place);
    const line = lineOf(done.cart, (item) => item.variant === start.next.id);
    report(`plan-kept-${name}`, { hadPlan: start.before.items.some((item) => item.plan === PLAN.id), plan: line?.plan === PLAN.id, noNote: !start.first.note && !done.shown.note, ...checkPlan(done, start, PLAN.id) },
      { before: brief(start.before.items), ...facts(done) }, control);
  },

  async 'plan-lost'(kit, name, place, control) {
    const start = await startPlan(kit, place, { plan: PLAN.id, edit: setPlans('', false) });
    const done = await kit.pressSave(place); // done.shown was read before the press
    const line = lineOf(done.cart, (item) => item.variant === start.next.id);
    report(`plan-lost-${name}`, { faked: start.seen.hits === 1, noNoteAtFirst: !start.first.note, noteBefore: !!done.shown.note && done.shown.save.enabled, oneTime: !!line && line.plan === null, ...checkPlan(done, start, null) },
      { hits: start.seen.hits, note: done.shown.note, before: brief(start.before.items), ...facts(done) }, control);
  },

  async 'plan-required'(kit, name, place, control) {
    const { page } = kit;
    for (const [which, plan] of [['one-time-line', null], ['other-plan-line', PLAN.id]]) {
      const start = await startPlan(kit, place, { plan, edit: setPlans('1', true) });
      const mark = kit.log.length;
      const shown = await kit.look(place);
      await page.locator(place.dialog + ' input[data-option-input]:checked').last().focus();
      await page.keyboard.press('Enter');
      await page.locator(place.dialog + ' [data-line-edit-save]').click({ force: true, timeout: 3000 }).catch(() => {}); // gone when the control let Enter save
      await page.evaluate((dialog) => document.querySelector(dialog + ' form')?.requestSubmit(), place.dialog);
      await sleep(800); // proves an absence: there is nothing to wait for
      const sent = kit.postsSince(mark);
      await page.waitForFunction(() => !document.querySelector('[data-cart-content][aria-busy], #CartDrawer-Content[aria-busy]'));
      const now = await kit.look(place);
      const cart = await kit.readCart();
      report(`plan-required-${name}-${which}`, {
        faked: start.seen.hits === 1, wasOpenAtFirst: start.first.save.enabled && !start.first.status, locked: shown.save.seen && !shown.save.enabled,
        told: !!shown.status && shown.status === shown.planRequired, noNote: !shown.note, noPost: sent.length === 0, stillOpen: now.open, cart: same(cart, start.before),
      }, { hits: start.seen.hits, status: shown.status, save: shown.save, posts: names(sent), after: brief(cart.items) }, control);
      await page.unrouteAll({ behavior: 'wait' });
      if (control) break; // the control is on the script files, whose routes are gone now
    }
  },
});

const DRAWER_AND_PAGE = ['line', 'count', 'early'];

const main = async () => {
  if (mode === 'fail' || mode === 'race') throw new Error(`mode "${mode}" chưa viết`);
  if (mode !== 'save') throw new Error('dùng: node qa/cart-line-edit-save.cjs save [--browser] [--width] [--only] [--place]');
  const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height: width < 500 ? 640 : 900 } });
  page.setDefaultTimeout(BREAK ? 8000 : 15000);
  const seen = { errors: [], console: [], bad: [] };
  page.on('pageerror', (error) => seen.errors.push(error.message));
  page.on('console', (message) => {
    const { url } = message.location();
    if (message.type() === 'error' && url.startsWith(STORE) && !/web-pixel|shopifycloud|_shopify_test/.test(message.text())) seen.console.push(message.text().slice(0, 160) + ' @ ' + new URL(url).pathname);
  });
  let blocked = null;
  page.on('response', (res) => {
    if (!res.url().startsWith(STORE)) return;
    if (res.status() === 429) { try { markBlocked(res.url()); } catch (error) { blocked = error; } }
    if (res.status() >= 400) seen.bad.push(res.status() + ' ' + new URL(res.url()).pathname);
  });
  const kit = createKit(page);
  let ran = 0;
  try {
    for (const [caseName, run] of Object.entries(save)) {
      if (only && !caseName.includes(only)) continue;
      const places = placeFlag ? [placeFlag] : DRAWER_AND_PAGE.includes(caseName) ? ['drawer', 'page'] : ['drawer'];
      for (const name of places) {
        for (const control of BREAK ? CONTROLS[caseName] : [undefined]) {
          ran += 1;
          const checkHits = control && await sabotage(page, control.files);
          try {
            await run(kit, name, PLACES[name], control);
            checkHits?.();
          } catch (error) {
            if (blocked || /BLOCKED_429|password/.test(error.message)) throw blocked || error;
            // a case that stops proves nothing, in a control run neither
            toolError(`${caseName}-${name} ${control ? control.name + ' ' : ''}dừng: ${error.message.split('\n').slice(0, 3).join(' / ')} ${(error.stack.match(/save\.cjs:\d+/g) || []).join()} ${JSON.stringify(await kit.look(PLACES[name]).catch(() => null))}`);
          }
          await page.unrouteAll({ behavior: 'ignoreErrors' });
        }
      }
    }
    console.log(`pageerrors ${JSON.stringify(seen.errors)} console ${JSON.stringify([...new Set(seen.console)])} http>=400 ${JSON.stringify([...new Set(seen.bad)])}`);
    if (seen.errors.length || seen.console.length || seen.bad.length) failed += 1;
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    if (!blocked) {
      await safeGoto(page, STORE + '/', { waitUntil: 'load' });
      await kit.api('cart/clear.js', {});
    }
    await browser.close();
  }
  if (!ran) throw new Error(`--only ${only} không khớp ca nào`);
  console.log(`done failed=${failed} toolErrors=${toolErrors}`);
  process.exit(toolErrors ? 2 : failed ? 1 : 0);
};

main().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
