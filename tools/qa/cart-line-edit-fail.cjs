/**
 * cart-line-edit-fail.cjs — PRD-20d Task.03b: lưu biến thể của một dòng giỏ khi mạng, máy chủ hỏng (mode fail) và khi thao tác chồng nhau (mode race).
 * Từ tools/: STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239
 *   node qa/cart-line-edit-fail.cjs fail|race [--browser chromium|webkit|firefox] [--width 1440] [--only <chuỗi trong "ca-biến thể">] [--place drawer|page]
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242).
 *   fail  refused-soldout, refused-over  N3a: máy chủ THẬT trả 422 (section giả chỉ mở khóa nút Save của biến thể hết hàng; L x5 sang S còn 3)
 *         offline-add                    N3b: add.js đứt mạng, không tới máy chủ; bấm Save lại
 *         both-500, both-cut             N3c: chỉ change.js có quantity 0 bị trả 500 hoặc cắt
 *         lost-add                       N3d: add.js đã ghi, mất phản hồi
 *         unknown-add                    N3e: như lost, rồi /cart.js và ?sections= cũng hỏng; mở lại khi còn hỏng, rồi khi mạng đã về
 *         xss-dialog, xss-line, xss-save S1: thuộc tính dòng và description của 422 chứa thẻ img
 *   race  double-click, double-enter     N4a · same-kept, same-back  N4b · loading-save  N4c
 *         closed-ok, closed-error        N4d: đóng khi đang lưu (add trễ 2 s), focus sang nút khác
 *         other-ok, other-error          N4e: đóng khi đang lưu, mở bút chì của dòng khác
 * Mỗi dòng in checks, hits (số lần route giả khớp; 0 = phép kiểm "faked" trượt) và POST đã gửi.
 * BREAK=1: chạy mỗi đối chứng (sửa JS hoặc HTML trả về); phép kiểm nó nhắm tới phải trượt, không thì TOOL.
 * Thoát 0 PASS (BREAK=1: mọi đối chứng đều bị bắt) · 1 FAIL · 2 lỗi công cụ. Dọn giỏ khi xong.
 */
const { openPreview, settle, check429, safeGoto, markBlocked, STORE } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0];
const browserName = flag('browser', 'chromium');
const width = Number(flag('width', '1440'));
const only = flag('only', '');
const placeName = flag('place', 'drawer');
const BREAK = process.env.BREAK === '1';

const PLACES = {
  drawer: { url: '/', scope: '#CartDrawer-Dialog', dialog: '#CartDrawer-LineEdit', live: '#CartDrawer-Live' },
  page: { url: '/cart?view=qa-cart-tools', scope: '[data-cart-content]', dialog: '#CartPage-LineEdit', live: '[data-cart-live]' },
};
const place = PLACES[placeName];
const TEN = 68574720033064; // qa-ten-sizes Chocolate / XS
const STOCK = { few: 68910976041256, soldOut: 68910976074024, many: 68910976106792 }; // qa-stock-states S (3 left), M, L
const PROPS = { Note: 'A & <b> "x"', _ref: 'r-1?a=1&b=2' };
const XSS = '<img src=x onerror=window.__xss=1>';
const REASON = 'QA: no stock left';
const ADD = /\/cart\/add\.js(\?|$)/;
const CHANGE = /\/cart\/change\.js(\?|$)/;
const CART = /\/cart\.js(\?|$)/;
const SECTIONS = /[?&]sections=/;
const SECTION = /[?&]section_id=cart-line-edit(&|$)/;
const LATE = 2000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isRemoval = (route) => JSON.parse(route.request().postData()).quantity === 0;

let failed = 0;
let toolErrors = 0;
const toolError = (text) => { toolErrors += 1; console.log('TOOL ' + text); };
const report = (label, checks, data, control) => {
  const wrong = Object.keys(checks).filter((name) => !checks[name]);
  if (wrong.length) failed += 1;
  console.log(`${wrong.length ? 'FAIL' : 'PASS'} ${control ? `[BREAK ${control.name}] ` : ''}${mode} ${browserName} ${width} ${placeName} ${label} wrong=${JSON.stringify(wrong)} checks=${Object.keys(checks).length} ${JSON.stringify(data)}`);
  if (control && !wrong.includes(control.fails)) toolError(`control ${control.name} of ${label}: "${control.fails}" did not fail`);
};

/* --- controls: { name, on: variant, fails: check, files: { 'file-name': [[from, to]] }, rawHtml } --- */
const SAY_ERROR = "root.querySelector('[data-cart-tool-error]').textContent = state === 'loading' ? '' : message;";
const IS_SHOWN = 'const isShown = opening === current && sheet.open;';
const edit = (...edits) => ({ 'cart-line-edit': edits });
const CONTROLS = {
  refused: [
    { name: 'no-take-back', on: 'soldout', fails: 'cartBack', files: edit(['const gained = Math.min(count - start, quantity);', 'const gained = 0;']) },
    { name: 'no-confirm', on: 'over', fails: 'cartBack', files: edit(['const confirmed = await confirmLine(cart, newLine(items));', 'const confirmed = { isSaved: true };']) },
  ],
  offline: [{ name: 'silent', on: 'add', fails: 'told', files: edit([SAY_ERROR, '']) }],
  both: [{ name: 'says-failed', on: '500', fails: 'told', files: edit(["if (countOf(left, identity) >= count) throw failure('both');", "if (countOf(left, identity) >= count) throw failure('failed');"]) }],
  lost: [{ name: 'trust-status', on: 'add', fails: 'saved', files: edit(['if (!isWhole(items)) await', "if (!added.isSaved) throw failure('failed'); if (!isWhole(items)) await"]) }],
  unknown: [
    { name: 'no-redraw', on: 'add', fails: 'shownBeforeSave', files: edit(["if (result || DEAD_ENDS.includes(reason.key)) staleText = textOf(root, result ? 'savedStale' : reason.key);", '']) },
    { name: 'invites-retry', on: 'add', fails: 'told', files: edit(["throw failure(isSaved ? 'both' : 'unknown');", "throw failure('failed');"]) },
  ],
  xss: [
    { name: 'dialog-html', on: 'dialog', fails: 'noRun', files: edit([SAY_ERROR, SAY_ERROR.replace('textContent', 'innerHTML')]) },
    { name: 'line-html', on: 'line', fails: 'noRun', files: { 'cart-drawer-update': [['error.textContent = text;', 'error.innerHTML = text;']] } },
    { name: 'raw-property', on: 'save', fails: 'noRun', rawHtml: true },
  ],
  // the click guard while saving, the state test of submit() and the queue each stop a second save, so all three have to go
  double: ['click', 'enter'].map((on) => ({ name: 'no-guards', on, fails: 'oneAdd', files: edit(['[STATES.loading, ...DEAD_ENDS].includes(root.dataset.state)', 'false'], ['if (opening?.isSaving) event.preventDefault();', ''], ["if (!old) throw failure('failed');\n  const { quantity } = old;", 'const { quantity } = old || { quantity: 3 };']) })),
  same: [{ name: 'saves-anyway', on: 'kept', fails: 'noPost', files: edit(['if (Number(product.dataset.variantId) === opening.line?.variantId) sheet.close();\n    else save(', 'save('], ['if (variantId === line.variantId) return { isChanged: false };', '']) }],
  loading: [{ name: 'no-guard', on: 'save', fails: 'noPost', files: edit(['[STATES.loading, ...DEAD_ENDS].includes(root.dataset.state)', 'false']) }],
  closed: [
    { name: 'steals-focus', on: 'ok', fails: 'focusStays', files: edit([IS_SHOWN, IS_SHOWN + " el.querySelector('[data-line-edit]').focus();"]) },
    { name: 'says-nothing', on: 'error', fails: 'lineTold', files: edit(['else api.reportLine(', 'else String(']) },
  ],
  other: [
    { name: 'closes-other', on: 'ok', fails: 'stillOpen', files: edit([IS_SHOWN, 'const isShown = sheet.open;']) },
    { name: 'leaks', on: 'error', fails: 'noLeak', files: edit([IS_SHOWN, 'const isShown = sheet.open;']) },
  ],
};

const sabotage = async (page, { files = {}, rawHtml }) => {
  const hits = {};
  for (const [name, edits] of Object.entries(files)) {
    hits[name] = 0;
    await page.route(new RegExp(`/${name}\\.js(\\?|$)`), async (route) => {
      const response = await route.fetch();
      const source = (await response.text()).replace(/\r\n/g, '\n');
      const code = edits.reduce((text, [from, to]) => {
        if (!text.includes(from)) toolError(`${name}.js has no "${from}"`);
        return text.replaceAll(from, () => to);
      }, source);
      if (code !== source) hits[name] += 1;
      return route.fulfill({ response, body: code });
    });
  }
  if (rawHtml) {
    hits.html = 0;
    await page.route((url) => url.pathname === '/' && !url.search, async (route) => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      const response = await route.fetch();
      const source = await response.text();
      const body = source.replaceAll('&lt;img src=x onerror=window.__xss=1&gt;', XSS);
      if (body !== source) hits.html += 1;
      return route.fulfill({ response, body });
    });
  }
  return () => { for (const [name, n] of Object.entries(hits)) if (!n) toolError(`BREAK never changed ${name}`); };
};

/* --- page helpers (createKit, choose, readCart follow cart-line-edit-save.cjs) --- */
const createKit = (page) => {
  const log = [];
  const entries = new WeakMap();
  page.on('request', (request) => {
    if (!request.url().startsWith(STORE)) return;
    const entry = { method: request.method(), path: new URL(request.url()).pathname, body: request.postData() };
    entries.set(request, entry);
    log.push(entry);
  });
  const end = (request, status) => { const entry = entries.get(request); if (entry) entry.status = status; };
  page.on('response', (res) => end(res.request(), res.status()));
  page.on('requestfailed', (request) => end(request, 'cut'));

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
    return cart.items.map((item) => ({
      key: item.key, variant: item.variant_id, quantity: item.quantity, properties: item.properties || {}, plan: item.selling_plan_allocation?.selling_plan?.id ?? null,
    }));
  };
  const products = {};
  const variantsOf = async (handle) => (products[handle] ||= (await api(`products/${handle}.js`)).variants);

  const openPlace = async () => {
    await safeGoto(page, STORE + place.url, { waitUntil: 'load' });
    if (place.url === '/') {
      await page.waitForFunction(() => customElements.get('cart-drawer'));
      await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().click();
      await page.waitForSelector(place.scope + '[open]');
      await settle(page, place.scope);
    }
    // every sentence written, also one that is gone again when the case looks
    await page.evaluate(({ dialog, live }) => {
      window.qaSaid = { dialog: [], live: [] };
      const watch = (selector, list) => {
        const node = document.querySelector(selector);
        new MutationObserver(() => { if (node.textContent.trim()) list.push(node.textContent.trim()); }).observe(node, { childList: true, characterData: true, subtree: true });
      };
      watch(dialog + ' [data-cart-tool-error]', window.qaSaid.dialog);
      watch(live, window.qaSaid.live);
    }, place);
  };
  /** Waits for a condition the case then judges itself; false after the time is up. */
  const until = (test, arg, timeout = 9000) => page.waitForFunction(test, arg, { timeout }).then(() => true, () => false);
  const loadedTest = (dialog) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    return !root.dataset.state && !root.querySelector('[aria-busy]') && !!root.querySelector('[data-line-edit-product]');
  };
  const waitLoaded = () => page.waitForFunction(loadedTest, place.dialog);
  const pencil = (key) => page.locator(`${place.scope} [data-key="${key}"] [data-line-edit]`);
  const openLine = async (key) => {
    await pencil(key).click();
    await waitLoaded();
    await settle(page, place.dialog);
  };
  /** The radio of one option by its visible name. */
  const findOption = async (set, want) => {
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
    }, { dialog: place.dialog, set, want });
    if (!found.id) throw new Error(`không có tùy chọn ${want} trong ${found.names}`);
    return { ...found, label: page.locator(`${place.dialog} label[for="${found.id}"]`) };
  };
  const choose = async (options) => {
    for (let set = 0; set < options.length; set += 1) {
      const option = await findOption(set, options[set]);
      if (option.isChosen) continue;
      await option.label.click();
      await page.waitForFunction(() => !window.qaOld.isConnected);
      await waitLoaded();
    }
  };
  const look = () => page.evaluate(({ scope, dialog }) => {
    const sheet = document.querySelector(dialog);
    const root = sheet.querySelector('[data-cart-tool-src]');
    const save = root.querySelector('[data-line-edit-save]');
    const error = root.querySelector('[data-cart-tool-error]');
    const active = document.activeElement;
    const isSeen = (el) => !!el && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getBoundingClientRect().height > 0;
    const lines = Array.from(document.querySelectorAll(scope + ' [data-key]')).filter((node) => node.matches('.cart-line-item'));
    return {
      open: sheet.open,
      state: root.dataset.state || '',
      busy: Array.from(document.querySelectorAll('[aria-busy]'), (el) => el.id || el.className),
      variant: Number(root.querySelector('[data-line-edit-product]')?.dataset.variantId || 0),
      save: isSeen(save) ? (save.disabled ? 'off' : 'on') : 'hidden',
      options: Array.from(root.querySelectorAll('fieldset')).some(isSeen),
      error: isSeen(error) ? error.textContent.trim() : '',
      errorTags: error.children.length,
      focus: `${active.closest('[data-key]')?.dataset.key || ''}|${active.dataset.quantityAction || active.classList[0] || active.localName}`,
      focusInDialog: sheet.contains(active) && isSeen(active),
      keys: lines.map((line) => line.dataset.key),
      lineErrors: Object.fromEntries(lines.map((line) => [line.dataset.key, line.querySelector('.cart-line-item__error')]).filter(([, node]) => node?.textContent.trim()).map(([key, node]) => [key, node.textContent.trim()])),
      texts: { failed: root.dataset.textFailed, both: root.dataset.textBoth, unknown: root.dataset.textUnknown, saved: root.dataset.textSaved },
      said: window.qaSaid,
      xss: { ran: window.__xss !== undefined, tags: document.querySelectorAll('img[src="x"]').length, asText: lines.map((line) => line.textContent.split('<img src=x onerror=window.__xss=1>').length - 1) },
    };
  }, place);
  /** The cart region and the dialog have come to rest. */
  const idle = async () => {
    await until((dialog) => !document.querySelector('[data-cart-content][aria-busy], #CartDrawer-Content[aria-busy], ' + dialog + ' [aria-busy]'), place.dialog);
    await settle(page, 'body', { extra: 400 });
  };
  const waitError = () => until((dialog) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    return !!root.dataset.state && root.dataset.state !== 'loading';
  }, place.dialog);
  const waitClosed = () => until((dialog) => !document.querySelector(dialog).open, place.dialog);
  const saveButton = page.locator(place.dialog + ' [data-line-edit-save]');
  /** Esc, then the focus that goes back to a pencil: the close event comes a task after the dialog is closed, no customer is that fast. */
  const escape = async () => {
    await page.keyboard.press('Escape');
    if (!(await waitClosed())) throw new Error('Esc không đóng bảng');
    await until((scope) => !!document.activeElement.closest(scope + ' [data-line-edit]'), place.scope, 3000); // judged by the focus checks
    await settle(page, 'body', { extra: 100 });
  };
  const fake = async (pattern, run) => {
    const seen = { hits: 0 };
    const handler = (route) => { seen.hits += 1; return run(route, seen.hits); };
    await page.route(pattern, handler);
    return { seen, off: () => page.unroute(pattern, handler) };
  };
  const postsSince = (mark) => log.slice(mark).filter((entry) => entry.method === 'POST' && /\/cart\//.test(entry.path))
    .map(({ path, status, body }) => `${path.replace('/cart/', '')} ${status} q${JSON.parse(body).quantity}`);
  /** Cart, page and dialog ready, the given options chosen. Returns the cart before and the two sizes used. */
  const start = async ({ items, variant = TEN, options } = {}) => {
    const { variants, next, next2 } = await sizes();
    await api('cart/clear.js', {});
    await api('cart/add.js', { items: items || [{ id: TEN, quantity: 3, properties: PROPS }, { id: STOCK.few, quantity: 1 }] });
    const before = await readCart();
    const line = before.find((item) => item.variant === variant);
    if (!line) throw new Error('fixture: giỏ thiếu dòng ' + variant);
    await openPlace();
    await openLine(line.key);
    if (options !== null) await choose(options || next.options);
    return { before, line, variants, next, next2, mark: log.length };
  };
  const sizes = async () => {
    const variants = await variantsOf('qa-ten-sizes');
    const mine = variants.find((variant) => variant.id === TEN);
    const [next, next2] = variants.filter((variant) => variant.available && variant.id !== TEN && variant.options[0] === mine.options[0]);
    if (!mine.available || !next2) throw new Error('fixture qa-ten-sizes đã đổi tồn kho');
    return { variants, next, next2 };
  };
  return { page, log, api, readCart, variantsOf, until, waitLoaded, pencil, openLine, findOption, choose, look, idle, waitError, waitClosed, saveButton, escape, fake, postsSince, start };
};

const identity = (item) => JSON.stringify([item.variant, item.quantity, Object.entries(item.properties).sort(), item.plan]);
const sameLines = (a, b) => same(a.map(identity).sort(), b.map(identity).sort());
const swapped = ({ before, line }, to, quantity = line.quantity) => before.map((item) => (item === line ? { ...item, variant: to.id, quantity } : item));
const withBoth = ({ before, line, next }) => [...before, { ...line, variant: next.id }];
const drawn = (now, cart) => same([...now.keys].sort(), cart.map((item) => item.key).sort());
const count = (sent, name) => sent.filter((post) => post.startsWith(name)).length;
const brief = (items) => items.map((item) => `${item.variant}x${item.quantity}${Object.keys(item.properties).length ? '+' + Object.keys(item.properties).length + 'p' : ''}`);
const shot = ({ open, state, save, error, focus }) => ({ open, state, save, error, focus });
const answer = (status, body) => (route) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

const FAIL_CASES = {
  refused: { variants: ['soldout', 'over'], async run(kit, which, control) {
    const { page } = kit;
    const to = (await kit.variantsOf('qa-stock-states')).find((variant) => variant.id === (which === 'over' ? STOCK.few : STOCK.soldOut));
    const quantity = which === 'over' ? 5 : 1;
    // the section locks Save for a sold out variant: opened here, as if it had sold out a moment ago
    const section = await kit.fake(SECTION, async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      return route.fulfill({ response, body: html.replace(/<button[^>]*data-line-edit-save[^>]*>/, (tag) => tag.replace(/\sdisabled(="[^"]*")?(?=[\s>])/, '').replace(/\saria-disabled="true"/, '')) });
    });
    const at = await kit.start({ items: [{ id: STOCK.many, quantity, properties: PROPS }, { id: TEN, quantity: 1 }], variant: STOCK.many, options: to.options });
    const shown = await kit.look();
    await kit.saveButton.click();
    await kit.waitError(); await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    const mark = kit.log.length;
    if (now.open && now.save === 'on') await kit.saveButton.click(); // usable: a second press is a real second try
    await kit.until(() => false, null, 300);
    await kit.waitError(); await kit.idle();
    const again = kit.postsSince(mark);
    const cartAgain = await kit.readCart();
    report(`refused-${which}`, {
      asked: shown.variant === to.id && shown.save === 'on', faked: section.seen.hits > 0, real422: sent.some((post) => / 422 /.test(post)),
      cartBack: sameLines(cart, at.before), told: now.open && !!now.error && now.state === 'error', saveUsable: now.save === 'on' && count(again, 'add.js') === 1,
      cartBackAgain: sameLines(cartAgain, at.before), drawn: drawn(now, cart), notBusy: !now.busy.length, focusIn: now.focusInDialog,
    }, { before: brief(at.before), after: brief(cart), now: shot(now), posts: sent, again, hits: section.seen.hits }, control);
    await page.unroute(SECTION);
  } },

  offline: { variants: ['add'], async run(kit, which, control) {
    const at = await kit.start();
    const add = await kit.fake(ADD, (route, n) => (n === 1 ? route.abort() : route.fallback()));
    await kit.saveButton.click();
    await kit.waitError(); await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    const mark = kit.log.length;
    if (now.save === 'on') await kit.saveButton.click();
    const isClosed = await kit.waitClosed(); await kit.idle();
    const end = await kit.look();
    const cartEnd = await kit.readCart();
    const again = kit.postsSince(mark);
    report('offline-add', {
      faked: add.seen.hits === 2, cartBack: same(cart, at.before), told: now.error === now.texts.failed, saveOn: now.save === 'on' && now.options,
      onlyAdd: sent.length === 1, savedAgain: sameLines(cartEnd, swapped(at, at.next)), closed: isClosed && !end.error, oneAdd: count(again, 'add.js') === 1, drawn: drawn(end, cartEnd), notBusy: !end.busy.length,
    }, { before: brief(at.before), after: brief(cart), now: shot(now), end: brief(cartEnd), posts: sent, again, hits: add.seen.hits }, control);
    await add.off();
  } },

  both: { variants: ['500', 'cut'], async run(kit, which, control) {
    const at = await kit.start();
    let removals = 0;
    const change = await kit.fake(CHANGE, (route) => {
      if (!isRemoval(route)) return route.fallback();
      removals += 1;
      return which === '500' ? answer(500, {})(route) : route.abort();
    });
    await kit.saveButton.click();
    await kit.waitError(); await kit.idle();
    const now = await kit.look();
    await change.off();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    report(`both-${which}`, {
      faked: removals > 0, confirmReal: sent.some((post) => /^change\.js 200 q3$/.test(post)), cartHasBoth: sameLines(cart, withBoth(at)),
      told: now.open && now.error === now.texts.both, saveHidden: now.save === 'hidden', optionsHidden: !now.options, focusIn: now.focusInDialog, drawn: drawn(now, cart), oneAdd: count(sent, 'add.js') === 1, notBusy: !now.busy.length,
    }, { before: brief(at.before), after: brief(cart), now: shot(now), posts: sent, hits: removals }, control);
  } },

  lost: { variants: ['add'], async run(kit, which, control) {
    const at = await kit.start();
    const add = await kit.fake(ADD, async (route) => { await route.fetch(); return route.abort(); });
    await kit.saveButton.click();
    const isClosed = await kit.waitClosed(); await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    const mine = cart.find((item) => item.variant === at.next.id);
    report('lost-add', {
      faked: add.seen.hits === 1, saved: sameLines(cart, swapped(at, at.next)), oneAdd: count(sent, 'add.js') === 1, twoChanges: count(sent, 'change.js 200') === 2 && sent.length === 3,
      closed: isClosed && !now.error && !now.state, focus: !!mine && now.focus === `${mine.key}|cart-line-item__edit`, drawn: drawn(now, cart), saidSaved: now.said.live.includes(now.texts.saved), notBusy: !now.busy.length,
    }, { before: brief(at.before), after: brief(cart), now: shot(now), live: now.said.live, posts: sent, hits: add.seen.hits }, control);
    await add.off();
  } },

  unknown: { variants: ['add'], async run(kit, which, control) {
    const { page } = kit;
    const at = await kit.start();
    let isDown = false;
    let cuts = 0;
    const cut = (route) => { if (!isDown) return route.fallback(); cuts += 1; return route.abort(); };
    const add = await kit.fake(ADD, async (route) => { await route.fetch(); isDown = true; return route.abort(); });
    const cartRoute = await kit.fake(CART, cut);
    const sections = await kit.fake(SECTIONS, cut);
    await kit.saveButton.click();
    await kit.waitError(); await kit.idle();
    const now = await kit.look();
    const cutsFirst = cuts;
    await kit.escape(); await kit.idle();
    // opened again while the cart cannot be read
    await kit.pencil(at.line.key).click();
    await kit.waitError(); await kit.idle();
    const offline = await kit.look();
    await kit.escape(); await kit.idle();
    const old = await kit.look();
    await add.off(); await cartRoute.off(); await sections.off();
    const cart = await kit.readCart();
    // online again, the redraw slow: what is on screen in the first frame that shows Save?
    const slow = await kit.fake(SECTIONS, async (route) => { await sleep(1500); return route.fallback(); });
    await page.evaluate(({ scope, dialog, next }) => {
      window.qaFirst = null;
      const tick = () => {
        const save = document.querySelector(dialog + '[open] [data-line-edit-save]');
        if (!save?.checkVisibility()) { requestAnimationFrame(tick); return; }
        window.qaFirst = Array.from(document.querySelectorAll(`${scope} [data-key^="${next}:"] [data-quantity-field]`), (field) => field.defaultValue);
      };
      tick();
    }, { ...place, next: at.next.id });
    await kit.pencil(at.line.key).click();
    await kit.waitLoaded(); await kit.idle();
    const first = await page.evaluate(() => window.qaFirst);
    const back = await kit.look();
    await kit.escape(); await kit.idle();
    const cartEnd = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    report('unknown-add', {
      faked: add.seen.hits === 1 && cutsFirst > 0, told: now.open && now.error === now.texts.unknown, saveHidden: now.save === 'hidden' && !now.options, focusIn: now.focusInDialog,
      offlineNoSave: offline.open && offline.save === 'hidden' && !!offline.error, wasOldView: !old.keys.some((key) => key.startsWith(at.next.id + ':')),
      written: sameLines(cart, withBoth(at)), shownBeforeSave: same(first, ['3']), saveBack: back.save === 'on' && !back.error, noExtra: same(cartEnd, cart), onePost: sent.length === 1, notBusy: !back.busy.length,
    }, { before: brief(at.before), after: brief(cartEnd), now: shot(now), offline: shot(offline), firstFrame: first, back: shot(back), posts: sent, hits: [add.seen.hits, cutsFirst, cuts, slow.seen.hits] }, control);
    await slow.off();
  } },

  xss: { variants: ['dialog', 'line', 'save'], async run(kit, which, control) {
    const properties = { Note: XSS, [XSS]: 'x', _ref: XSS };
    const at = await kit.start({ items: [{ id: TEN, quantity: 3, properties }, { id: STOCK.few, quantity: 1 }] });
    const isLine = which === 'line';
    const add = await kit.fake(ADD, async (route) => { if (isLine) await sleep(1000); return route.fallback(); });
    const change = await kit.fake(CHANGE, (route, n) => (which !== 'save' && n === 1 ? answer(422, { status: 422, message: XSS, description: XSS })(route) : route.fallback()));
    await kit.saveButton.click();
    if (which === 'dialog') await kit.waitError(); else if (isLine) await kit.escape(); else await kit.waitClosed();
    if (isLine) await kit.until(({ scope }) => Array.from(document.querySelectorAll(scope + ' .cart-line-item__error')).some((node) => node.childNodes.length), place);
    await kit.idle();
    await sleep(500); // a failed image load comes later than the markup
    const now = await kit.look();
    const cart = await kit.readCart();
    const isText = which === 'dialog' ? now.error === XSS && now.errorTags === 0 : isLine ? now.lineErrors[at.line.key] === XSS : sameLines(cart, swapped(at, at.next));
    const asText = now.xss.asText.reduce((sum, n) => sum + n, 0); // the value of Note, and one more in a line error; _ref is private
    // property.first comes from Shopify without its tags (": x", measured 2026-12-25), so the name can only be checked by noTag and noRun
    report(`xss-${which}`, {
      faked: which === 'save' || change.seen.hits > 1, [which === 'save' ? 'saved' : 'reasonIsText']: isText, propertyIsText: asText === (isLine ? 2 : 1),
      noRun: !now.xss.ran, noTag: now.xss.tags === 0, noImageRequest: !kit.log.some((entry) => entry.path === '/x'), cart: which === 'save' || sameLines(cart, at.before),
    }, { ran: now.xss, now: shot(now), lineErrors: Object.values(now.lineErrors), after: brief(cart), posts: kit.postsSince(at.mark), hits: change.seen.hits }, control);
    await add.off(); await change.off();
    kit.log.length = 0;
  } },
};

/** Presses Save, waits until the (late) add.js is on its way, closes the dialog. */
const saveAndClose = async (kit, isError) => {
  const add = await kit.fake(ADD, async (route) => { await sleep(LATE); return isError ? answer(422, { status: 422, description: REASON })(route) : route.fallback(); });
  const sent = kit.page.waitForRequest(ADD);
  await kit.saveButton.click();
  await sent;
  await kit.escape();
  return add;
};
const waitSwapped = (kit, { line, next }) => kit.until(({ scope, from, to }) => !document.querySelector(`${scope} [data-key="${from}"]`) && !!document.querySelector(`${scope} [data-key^="${to}:"]`), { ...place, from: line.key, to: next.id });
const waitLineError = (kit, { line }) => kit.until(({ scope, key }) => !!document.querySelector(`${scope} [data-key="${key}"] .cart-line-item__error`)?.textContent.trim(), { ...place, key: line.key });

const RACE_CASES = {
  double: { variants: ['click', 'enter'], async run(kit, which, control) {
    const { page } = kit;
    const at = await kit.start();
    const add = await kit.fake(ADD, async (route) => { await sleep(700); return route.fallback(); });
    if (which === 'click') await kit.saveButton.dblclick();
    else {
      await page.locator(place.dialog + ' input[data-option-input]:checked').last().focus();
      await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
    }
    const isClosed = await kit.waitClosed();
    await sleep(1500); // a second save would be queued behind the first
    await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    report(`double-${which}`, { faked: add.seen.hits > 0, oneAdd: count(sent, 'add.js') === 1, threePosts: sent.length === 3, saved: sameLines(cart, swapped(at, at.next)), closed: isClosed && !now.open, noError: !now.error && !Object.keys(now.lineErrors).length, notBusy: !now.busy.length },
      { after: brief(cart), now: shot(now), posts: sent, hits: add.seen.hits }, control);
    await add.off();
  } },

  same: { variants: ['kept', 'back'], async run(kit, which, control) {
    const at = await kit.start({ options: null });
    if (which === 'back') {
      await kit.choose(at.next.options);
      await kit.choose(at.variants.find((variant) => variant.id === TEN).options);
    }
    const shown = await kit.look();
    await kit.saveButton.click();
    const isClosed = await kit.waitClosed();
    await sleep(800); // proves an absence
    await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    report(`same-${which}`, { isOld: shown.variant === TEN && shown.save === 'on', noPost: sent.length === 0, closed: isClosed, cart: same(cart, at.before), focus: now.focus === `${at.line.key}|cart-line-item__edit`, notBusy: !now.busy.length },
      { after: brief(cart), now: shot(now), posts: sent }, control);
  } },

  loading: { variants: ['save'], async run(kit, which, control) {
    const { page } = kit;
    const at = await kit.start();
    const box = await kit.saveButton.boundingBox();
    const section = await kit.fake(SECTION, async (route) => { await sleep(LATE); return route.fallback(); });
    const option = await kit.findOption(1, at.next2.options[1]);
    await option.label.click();
    await kit.until((dialog) => document.querySelector(dialog + ' [data-cart-tool-src]').dataset.state === 'loading', place.dialog, 1000);
    const shown = await kit.look();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.locator(place.dialog + ' input[data-option-input]:checked').last().focus();
    await page.keyboard.press('Enter');
    await sleep(500);
    const wasLoading = await page.evaluate(() => window.qaOld.isConnected);
    await kit.waitLoaded();
    await sleep(800); // a press that was only held back would be sent now
    await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    const sent = kit.postsSince(at.mark);
    report('loading-save', { faked: section.seen.hits === 1, whileLoading: shown.state === 'loading' && wasLoading, noPost: sent.length === 0, stillOpen: now.open && now.variant === at.next2.id && now.save === 'on', cart: same(cart, at.before), notBusy: !now.busy.length },
      { shown: shot(shown), now: shot(now), after: brief(cart), posts: sent, hits: section.seen.hits }, control);
    await section.off();
  } },

  closed: { variants: ['ok', 'error'], async run(kit, which, control) {
    const isError = which === 'error';
    for (const target of ['close button', 'pencil of the other line']) {
      const at = await kit.start();
      const add = await saveAndClose(kit, isError);
      const other = at.before.find((item) => item !== at.line);
      await (target === 'close button' ? kit.page.locator(place.scope + ' .overlay-dialog__close').first() : kit.pencil(other.key)).focus();
      const from = await kit.look();
      const isDone = await (isError ? waitLineError(kit, at) : waitSwapped(kit, at));
      await kit.idle();
      const now = await kit.look();
      const cart = await kit.readCart();
      const sent = kit.postsSince(at.mark);
      const isWanted = target === 'close button' ? from.focus === '|overlay-dialog__close' : from.focus === `${other.key}|cart-line-item__edit`;
      report(`closed-${which} -> ${target}`, {
        faked: add.seen.hits === 1, moved: isWanted, wasSaving: from.keys.includes(at.line.key), focusStays: now.focus === from.focus, stillClosed: !now.open,
        ...(isError ? { lineTold: isDone && now.lineErrors[at.line.key] === REASON, onlyThere: Object.keys(now.lineErrors).length === 1, cart: sameLines(cart, at.before) }
          : { saved: isDone && sameLines(cart, swapped(at, at.next)), saidSaved: now.said.live.includes(now.texts.saved), noError: !Object.keys(now.lineErrors).length }),
        drawn: drawn(now, cart), notBusy: !now.busy.length,
      }, { from: from.focus, now: shot(now), lineErrors: Object.values(now.lineErrors), live: now.said.live, after: brief(cart), posts: sent, hits: add.seen.hits }, control);
      await add.off();
      if (control || placeName === 'page') break; // the close button is only in the drawer; one target proves a control
    }
  } },

  other: { variants: ['ok', 'error'], async run(kit, which, control) {
    const isError = which === 'error';
    const at = await kit.start();
    const other = at.before.find((item) => item !== at.line);
    const add = await saveAndClose(kit, isError);
    await kit.page.evaluate(() => { window.qaSaid.dialog.length = 0; });
    await kit.pencil(other.key).click();
    await kit.until((dialog) => document.querySelector(dialog).open, place.dialog);
    const shown = await kit.look();
    const isAddPending = !kit.postsSince(at.mark).some((post) => /^add\.js (200|422)/.test(post));
    await kit.until(({ dialog, variant }) => {
      const root = document.querySelector(dialog + ' [data-cart-tool-src]');
      return !root.dataset.state && root.querySelector('[data-line-edit-product]')?.dataset.variantId === String(variant);
    }, { ...place, variant: other.variant });
    if (!isError) await waitSwapped(kit, at);
    await sleep(800); // a late result would be written now
    await kit.idle();
    const now = await kit.look();
    const cart = await kit.readCart();
    if (now.open) await kit.escape();
    if (isError) await waitLineError(kit, at); // refusals are held until the dialog is closed
    const end = await kit.look();
    report(`other-${which}`, {
      faked: add.seen.hits === 1, wasSaving: shown.open && isAddPending, stillOpen: now.open, isOther: now.variant === other.variant && now.save === 'on', noLeak: !now.said.dialog.length && !now.error && !now.state, notBusy: !now.busy.length, focusIn: now.focusInDialog,
      cart: sameLines(cart, isError ? at.before : swapped(at, at.next)), ...(isError ? { lineTold: end.lineErrors[at.line.key] === REASON } : { noLineError: !Object.keys(end.lineErrors).length }), focusBack: end.focus === `${other.key}|cart-line-item__edit`,
    }, { shown: shot(shown), now: shot(now), saidInDialog: now.said.dialog, end: end.focus, lineErrors: Object.values(end.lineErrors), after: brief(cart), posts: kit.postsSince(at.mark), hits: add.seen.hits }, control);
    await add.off();
  } },
};

const MODES = { fail: FAIL_CASES, race: RACE_CASES };

const main = async () => {
  const cases = MODES[mode];
  if (!cases || !place) throw new Error('dùng: node qa/cart-line-edit-fail.cjs fail|race [--browser] [--width] [--only] [--place drawer|page]');
  const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height: width < 500 ? 640 : 900 } });
  page.setDefaultTimeout(BREAK ? 9000 : 15000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // "Failed to load resource" is left out: the cases cut requests on purpose. Same for scripts of Shopify.
  page.on('console', (message) => {
    const { url } = message.location();
    if (message.type() === 'error' && url.startsWith(STORE) && !/Failed to load resource|web-pixel|shopifycloud|_shopify_test/.test(message.text())) errors.push(message.text().slice(0, 160));
  });
  let blocked = null;
  page.on('response', (res) => {
    if (res.url().startsWith(STORE) && res.status() === 429) { try { markBlocked(res.url()); } catch (error) { blocked = error; } }
  });
  const kit = createKit(page);
  let ran = 0;
  try {
    for (const [caseName, { variants, run }] of Object.entries(cases)) {
      const todo = BREAK ? CONTROLS[caseName].map((control) => [control.on, control]) : variants.map((variant) => [variant]);
      for (const [variant, control] of todo) {
        if (only && !`${caseName}-${variant}`.includes(only)) continue;
        ran += 1;
        const checkHits = control && await sabotage(page, control);
        try {
          await run(kit, variant, control);
          checkHits?.();
        } catch (error) {
          if (blocked || /BLOCKED_429|password/.test(error.message)) throw blocked || error;
          toolError(`${caseName}-${variant} ${control ? control.name + ' ' : ''}dừng: ${error.message.split('\n').slice(0, 3).join(' / ')} ${(error.stack.match(/fail\.cjs:\d+/g) || []).join()} ${JSON.stringify(await kit.look().catch(() => null))}`);
        }
        await page.unrouteAll({ behavior: 'ignoreErrors' });
      }
    }
    console.log(`page and console errors ${JSON.stringify([...new Set(errors)])}`);
    if (errors.length && !BREAK) failed += 1;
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
  process.exit(toolErrors ? 2 : failed && !BREAK ? 1 : 0);
};

main().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
