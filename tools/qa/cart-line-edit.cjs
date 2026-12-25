/**
 * cart-line-edit.cjs — PRD-20d: sửa biến thể của một dòng giỏ (bút chì, vỏ hộp thoại, section cart-line-edit).
 * Từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1
 *   node qa/cart-line-edit.cjs <print|open|pick|redraw|load> [--browser chromium|webkit|firefox] [--width 1440|320] [--only <chuỗi trong tên ca>] [--place drawer|page]
 *   print   pencil   T01-N1: giỏ qa-ten-sizes + qa-one-image: 1 bút chì, đúng dòng (ngăn giỏ ở /, trang /cart)
 *           redraw   T01-N1: bấm "+" từng dòng, vùng vẽ lại vẫn đúng 1 bút chì và bấm vào mở đúng hộp thoại
 *           nojs     T01-N1: /cart tắt JS: bút chì có in, 0 nhìn thấy, nút xóa còn
 *           empty    T01-N1: giỏ trống (tải trang, và vừa bấm "−" hết): vỏ còn, 0 bút chì
 *           long     T01-N3: tên, tên tùy chọn, giá trị 80 ký tự liền ở dòng giỏ và trong hộp thoại: 0 cuộn ngang, chữ nằm trong khung
 *           section  T01-S: section cho còn hàng, hết hàng, tổ hợp không tồn tại, gói định kỳ, > 250; gọi bằng variant= và option_values=
 *   Các ca dưới ở cart-line-edit-dialog.cjs; --place chọn FD hoặc FP (mặc định cả hai):
 *   open    lines    T03a-N1: bút chì dòng 2, dòng 1; đóng bằng X, Esc, bấm nền; rồi Esc đóng ngăn giỏ
 *           twins    hai dòng cùng biến thể khác Note · hurry  dòng 1, đóng, dòng 2 trước khi nội dung 1 về · note  bảng ghi chú trả focus
 *           held     T03a-N2: module giỏ giữ 3 s · blocked  T03a-N2: chặn từng file, section 500 (chia theo --place)
 *   pick    last, fault, soldout, over250   T03a-N3 · focus-dialog, focus-pdp, focus-quickview   H10
 *   redraw  plus, gone   T03a-N4
 *   load    idle         T03a-P1
 *   save    line, count, early (T03b-N1), merge, unit, plan-kept, plan-lost, plan-required (T03b-N2): cart-line-edit-save.cjs · fail (N3, S1), race (N4): cart-line-edit-fail.cjs
 * BREAK=1: đối chứng, làm hỏng HTML/CSS/JS trả về cho từng ca; mọi ca phải FAIL (trừ dòng ghi trong README). OUT=<thư mục>: ảnh chụp của ca long.
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242).
 * Thoát 0 PASS · 1 FAIL · 2 lỗi công cụ (gồm route đối chứng khớp 0 lần). Dọn giỏ khi xong.
 */
const path = require('path');
const { openPreview, settle, check429, safeGoto, safeRequest, markBlocked, STORE } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0] || 'print';
const SAVE_FILES = { save: 'cart-line-edit-save.cjs', fail: 'cart-line-edit-fail.cjs', race: 'cart-line-edit-fail.cjs' };
if (SAVE_FILES[mode]) { // Task.03b has its own files, which also run on their own
  const { status } = require('child_process').spawnSync(process.execPath, [path.join(__dirname, SAVE_FILES[mode]), ...argv], { stdio: 'inherit' });
  process.exit(status ?? 2);
}
const browserName = flag('browser', 'chromium');
const width = Number(flag('width', '1440'));
const only = flag('only', '');
const BREAK = process.env.BREAK === '1';
const OUT = process.env.OUT || '';

const TEN = { handle: 'qa-ten-sizes', id: 68574720033064 }; // Chocolate / XS
const LONG = 'W'.repeat(80);
const PLACES = {
  drawer: { url: '/', scope: '#CartDrawer-Dialog', prefix: 'CartDrawer' },
  page: { url: '/cart', scope: '[data-cart-content]', prefix: 'CartPage' },
};
const CHANGE = /\/cart\/change(\.js)?(\?|$)/;

let failed = 0;
let toolErrors = 0;
const expected = []; // URLs a case makes fail on purpose: their HTTP and console errors are not the theme's
const report = (label, ok, data) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${BREAK ? '[BREAK] ' : ''}${mode} ${browserName} ${width} ${label} ${JSON.stringify(data)}`);
};

const post = async (page, url, body) => {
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

const fill = async (page, ids) => {
  await post(page, 'cart/clear.js', {});
  if (ids.length) await post(page, 'cart/add.js', { items: ids.map((id) => ({ id, quantity: 1 })) });
};

/** Control run: rewrites matching responses; a route that never matched is a tool error. */
const breakRoute = async (target, pattern, edit) => {
  if (!BREAK) return async () => {};
  let hits = 0;
  const run = async (route) => {
    // the hot reload stream of theme dev has the page's own URL and never ends
    if (route.request().resourceType() === 'eventsource') return route.fallback();
    const response = await route.fetch();
    const before = await response.text();
    const after = edit(before);
    if (after !== before) hits += 1;
    return route.fulfill({ response, body: after });
  };
  await target.route(pattern, run);
  return async () => {
    await target.unroute(pattern, run);
    if (!hits) {
      toolErrors += 1;
      console.log(`TOOL BREAK route ${pattern} changed nothing`);
    }
  };
};
const isDocument = (url) => url.origin === new URL(STORE).origin && (url.pathname === '/' || url.pathname === '/cart') && !url.search;

/** Control run of the Task.03 cases: { 'file-name': [[from, to]] } on the script files; a text that is not there is a tool error. */
const sabotage = async (page, files) => {
  const restores = [];
  for (const [name, edits] of Object.entries(files)) {
    restores.push(await breakRoute(page, new RegExp(`/${name}\\.js(\\?|$)`), (source) => edits.reduce((code, [from, to]) => {
      const text = code.replace(/\r\n/g, '\n');
      if (!text.includes(from)) {
        toolErrors += 1;
        console.log(`TOOL BREAK ${name}.js has no "${from}"`);
      }
      return text.replaceAll(from, to);
    }, source)));
  }
  return async () => { for (const restore of restores) await restore(); };
};

const openPlace = async (page, place) => {
  await safeGoto(page, STORE + place.url, { waitUntil: 'load' });
  if (place.prefix !== 'CartDrawer') return;
  await page.waitForFunction(() => customElements.get('cart-drawer'));
  await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().click();
  await page.waitForSelector(place.scope + '[open]');
  await settle(page, place.scope);
};

/** What the scope prints: lines, pencils and the dialog they point to. */
const readPencils = (page, place) => page.evaluate(({ scope, prefix }) => {
  const root = document.querySelector(scope);
  const dialogs = document.querySelectorAll(`[id="${prefix}-LineEdit"]`);
  const isVisible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getBoundingClientRect().width > 0;
  return {
    lines: Array.from(root.querySelectorAll('[data-key]'), (line) => line.dataset.key.split(':')[0]),
    pencils: Array.from(root.querySelectorAll('[data-line-edit]'), (el) => ({
      line: el.closest('[data-key]')?.dataset.key.split(':')[0],
      visible: isVisible(el),
      name: el.getAttribute('aria-label'),
      title: el.closest('[data-key]')?.querySelector('.cart-line-item__name').textContent.trim(),
      target: el.getAttribute('commandfor'),
      url: el.dataset.editUrl,
    })),
    shells: dialogs.length,
    shellOk: dialogs.length === 1 && !dialogs[0].closest('form') && !dialogs[0].parentElement.closest('dialog')
      && !dialogs[0].closest('[data-cart-content],#CartDrawer-Content') && dialogs[0].dataset.cartTool === 'line-edit'
      && !!dialogs[0].querySelector('[data-line-edit-content]'),
  };
}, place);

const isOnePencil = (found, place) => {
  const [pencil] = found.pencils;
  return found.lines.length === 2 && found.pencils.length === 1 && found.shellOk && pencil.visible
    && pencil.line === String(TEN.id) && pencil.target === place.prefix + '-LineEdit'
    && !!pencil.title && pencil.name.includes(pencil.title)
    && pencil.url.startsWith(`/products/${TEN.handle}?`) && pencil.url.includes(`variant=${TEN.id}`) && pencil.url.split('?').length === 2;
};

const clickPencil = async (page, place) => {
  await page.locator(`${place.scope} [data-line-edit]`).first().click();
  await page.waitForSelector(`#${place.prefix}-LineEdit[open]`, { timeout: 5000 });
  await settle(page, `#${place.prefix}-LineEdit`);
};

const print = {
  async pencil({ page, oneId }) {
    await fill(page, [oneId, TEN.id]); // the last one added is the first line; the other cases have it second
    // control: every line gets a pencil
    const restore = await breakRoute(page, isDocument, (html) => html.replace(/<a\s+class="cart-line-item__remove"/g, '<button type="button" data-line-edit data-edit-url="/">x</button>$&'));
    for (const [name, place] of Object.entries(PLACES)) {
      await openPlace(page, place);
      const found = await readPencils(page, place);
      report(`pencil-${name}`, isOnePencil(found, place) && found.lines[0] === String(TEN.id), found);
    }
    await restore();
  },

  async redraw({ page, oneId }) {
    for (const [name, place] of Object.entries(PLACES)) {
      await fill(page, [TEN.id, oneId]);
      await openPlace(page, place);
      const restore = await breakRoute(page, CHANGE, (json) => json.replace(/data-line-edit(?=[\s\\>])/g, 'data-gone'));
      for (const [step, id] of [['edited-line', TEN.id], ['other-line', oneId]]) {
        await page.evaluate(({ scope, id }) => { window.qaLine = document.querySelector(`${scope} [data-key^="${id}"]`); }, { ...place, id });
        await page.locator(`${place.scope} [data-key^="${id}"] [data-quantity-action="increase"]`).click();
        await page.waitForFunction(() => !window.qaLine.isConnected, null, { timeout: 15000 }); // old line replaced = really redrawn
        await page.waitForFunction((scope) => !document.querySelector(`${scope}[aria-busy="true"], ${scope} [aria-busy="true"]`), place.scope);
        const found = await readPencils(page, place);
        const server = (await post(page, 'cart.js')).items.find((item) => item.variant_id === id);
        report(`redraw-${name}-${step}`, isOnePencil(found, place) && server?.quantity === 2, { quantity: server?.quantity, ...found });
      }
      const opened = await clickPencil(page, place).then(() => true, (error) => error.message.split('\n')[0]);
      report(`redraw-${name}-opens`, opened === true, { opened });
      await restore();
    }
  },

  async nojs({ page, context, oneId }) {
    await fill(page, [TEN.id, oneId]);
    const { cookies } = await context.storageState();
    const still = await context.browser().newContext({
      javaScriptEnabled: false, viewport: page.viewportSize(), ignoreHTTPSErrors: true, storageState: { cookies, origins: [] },
    });
    const restore = await breakRoute(still, /\/styles\.css(\?|$)/, (css) => css.replace(/\(scripting:\s*none\)/g, '(max-width: 0px)'));
    const quiet = await still.newPage();
    await safeGoto(quiet, STORE + '/cart', { waitUntil: 'load' });
    const scope = PLACES.page.scope;
    const count = async (selector) => ({ printed: await quiet.locator(`${scope} ${selector}`).count(), visible: await quiet.locator(`${scope} ${selector}`).filter({ visible: true }).count() });
    const found = { lines: await count('[data-key]'), pencils: await count('[data-line-edit]'), remove: await count('.cart-line-item__remove'), update: await count('.main-cart__update') };
    await restore();
    await still.close();
    // printed 1: hidden by CSS, not missing because the cart was empty
    report('nojs-page', found.lines.visible === 2 && found.pencils.printed === 1 && found.pencils.visible === 0 && found.remove.visible === 2 && found.update.visible === 1, found);
  },

  async empty({ page }) {
    const isEmpty = (found) => found.lines.length === 0 && found.pencils.length === 0 && found.shells === 1 && found.shellOk;
    const restore = await breakRoute(page, isDocument, (html) => html.replace(/id="(CartDrawer|CartPage)-LineEdit"/g, 'id="gone"'));
    for (const [name, place] of Object.entries(PLACES)) {
      await fill(page, []);
      await openPlace(page, place);
      let found = await readPencils(page, place);
      report(`empty-${name}-loaded`, isEmpty(found), found);
      await fill(page, [TEN.id]);
      await openPlace(page, place);
      const before = (await readPencils(page, place)).pencils.length;
      await page.locator(`${place.scope} [data-quantity-action="decrease"]`).first().click();
      await page.waitForFunction((scope) => !document.querySelector(scope + ' [data-key]'), place.scope, { timeout: 15000 });
      found = await readPencils(page, place);
      report(`empty-${name}-emptied`, before === 1 && isEmpty(found), { before, ...found });
    }
    await restore();
  },

  async long({ page, oneId }) {
    // print measures the markup: the module of Task.03 must not refill the dialog meanwhile
    const stub = (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export const attach = () => ({ submit() {} });' });
    await page.route(/\/cart-line-edit\.js(\?|$)/, stub);
    await fill(page, [TEN.id, oneId]);
    for (const [name, place] of Object.entries(PLACES)) {
      await openPlace(page, place);
      if (BREAK) await page.addStyleTag({ content: '* { overflow-wrap: normal !important; word-break: normal !important; }' });
      const lineTexts = await page.evaluate(({ scope, long }) => {
        const root = document.querySelector(scope);
        const texts = root.querySelectorAll('.cart-line-item__name, .cart-line-item__option');
        texts.forEach((el) => { el.textContent = (el.matches('.cart-line-item__option') ? 'Size: ' : '') + long; el.dataset.qaLong = ''; });
        return texts.length;
      }, { ...place, long: LONG });
      const measure = (rootSelector, boxes) => page.evaluate(({ rootSelector, boxes }) => {
        const root = document.querySelector(rootSelector);
        const frame = root.getBoundingClientRect();
        const over = (el) => el.scrollWidth - el.clientWidth;
        // overflow: hidden hides a scroll bar but not the cut text, so the painted text is measured too
        const outside = Array.from(root.querySelectorAll('[data-qa-long]')).filter((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return Array.from(range.getClientRects()).some((box) => box.right > frame.right + 1 || box.left < frame.left - 1);
        }).length;
        window.scrollTo(500, window.scrollY);
        return {
          texts: root.querySelectorAll('[data-qa-long]').length,
          outside,
          pageOver: over(document.documentElement),
          pageScrollX: window.scrollX,
          over: Object.fromEntries(boxes.map((box) => [box, Array.from(document.querySelectorAll(box), over)])),
        };
      }, { rootSelector, boxes });
      const isTight = (m) => m.texts > 0 && m.outside === 0 && m.pageOver <= 0 && m.pageScrollX === 0
        && Object.values(m.over).every((list) => list.length > 0 && list.every((n) => n <= 0));

      const lines = await measure(place.scope, name === 'drawer' ? [place.scope, place.scope + ' .overlay-dialog__body', '#CartDrawer-Items'] : [place.scope, '.main-cart__items']);
      report(`long-${name}-lines`, isTight(lines) && lineTexts >= 4, lines);
      if (OUT) await page.screenshot({ path: path.join(OUT, `cle-long-${name}-lines-${browserName}-${width}.png`) });

      await clickPencil(page, place);
      const dialog = `#${place.prefix}-LineEdit`;
      const status = await page.evaluate(async ({ scope, dialog, long }) => {
        const url = document.querySelector(scope + ' [data-line-edit]').dataset.editUrl;
        const res = await fetch(url + '&section_id=cart-line-edit');
        const product = new DOMParser().parseFromString(await res.text(), 'text/html').querySelector('[data-line-edit-product]');
        product.querySelectorAll('h3, .variant-options__legend-value, .variant-options__label:not(.variant-options__label--swatch)').forEach((el) => {
          el.textContent = long;
          el.dataset.qaLong = '';
        });
        product.querySelectorAll('legend').forEach((el) => { el.firstChild.data = long + ': '; el.dataset.qaLong = ''; });
        document.querySelector(dialog + ' [data-line-edit-content]').replaceChildren(document.importNode(product, true));
        return res.status;
      }, { ...place, dialog, long: LONG });
      check429(status, STORE + '/products/' + TEN.handle);
      await settle(page, dialog);
      const inside = await measure(dialog, [dialog, dialog + ' .sn-cart-sheet__body', dialog + ' .s-cart-line-edit']);
      const save = await page.evaluate((dialog) => {
        const button = document.querySelector(dialog + ' [data-line-edit-save]');
        button.scrollIntoView({ block: 'center' });
        const box = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      }, dialog);
      report(`long-${name}-dialog`, status === 200 && isTight(inside) && inside.texts >= 12 && save, { status, ...inside, saveReachable: save });
      if (OUT) {
        await page.evaluate((dialog) => { document.querySelector(dialog + ' .sn-cart-sheet__body').scrollTop = 0; }, dialog);
        await page.screenshot({ path: path.join(OUT, `cle-long-${name}-dialog-${browserName}-${width}.png`) });
      }
    }
    await page.unroute(/\/cart-line-edit\.js(\?|$)/, stub);
  },

  async section({ page, context }) {
    const get = async (url) => {
      const res = await safeRequest(context.request, 'get', STORE + url);
      return { status: res.status(), text: await res.text() };
    };
    const product = async (handle) => JSON.parse((await get(`/products/${handle}.js`)).text);
    const load = async (handle, query) => {
      const res = await get(`/products/${handle}?${query}&section_id=cart-line-edit`);
      // control: another variant id, Save always enabled, plans dropped
      const html = BREAK ? res.text.replace(/data-variant-id="/g, '$&9').replace(/\sdisabled(?=[\s>])/g, '').replace(/data-selling-plans="[^"]*"/g, 'data-selling-plans="x"') : res.text;
      const read = await page.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const root = doc.querySelector('[data-line-edit-product]');
        if (!root) return { none: html.slice(0, 200) };
        const form = root.querySelector('form[data-cart-tool-form]');
        const save = root.querySelector('[data-line-edit-save]');
        const label = (input) => {
          const el = root.querySelector(`label[for="${input.id}"]`).cloneNode(true);
          el.querySelectorAll('.visually-hidden').forEach((hint) => { if (/^\s*\(/.test(hint.textContent)) hint.remove(); });
          return el.textContent.trim();
        };
        const fieldsets = Array.from(root.querySelectorAll('fieldset'), (set) => Array.from(set.querySelectorAll('input[type="radio"]')));
        return {
          variantId: root.dataset.variantId,
          plans: root.dataset.sellingPlans,
          requiresPlan: root.dataset.requiresPlan,
          title: root.querySelector('h3').textContent.trim(),
          price: root.querySelector('.product-price')?.textContent.replace(/\s+/g, ' ').trim() || '',
          checked: fieldsets.map((inputs) => inputs.filter((input) => input.hasAttribute('checked')).map(label).join('+')),
          values: fieldsets.map((inputs) => inputs.map((input) => ({ id: input.value, name: label(input) }))),
          save: { text: save.textContent.trim(), disabled: save.disabled, type: save.type, inForm: save.form === form },
          markup: Array.from(root.querySelectorAll('input[type="radio"]')).every((input) => input.getAttribute('form') === form.id)
            && !form.hasAttribute('action') && !root.querySelector('[data-plan-note]')
            && !doc.querySelector('[data-key], [data-product-form]') && !/Liquid error|translation missing/i.test(html),
        };
      }, html);
      return { status: res.status, ...read };
    };
    const byValues = (section, names) => 'option_values=' + names.map((name, i) => section.values[i].find((value) => value.name === name).id).join(',');
    const check = (label, got, want) => {
      const { values, ...shown } = got;
      // product.js prices are in cents; the page prints whole VND with a dot between thousands
      const money = want.price === undefined || !!got.price?.replace(/[.,]/g, '').match(/\d+/g)?.includes(String(want.price / 100));
      const ok = got.status === 200 && got.markup === true && got.variantId === want.id && JSON.stringify(got.checked) === JSON.stringify(want.options)
        && got.save.text === want.save && got.save.disabled === (want.save !== 'Save') && got.save.type === 'submit' && got.save.inForm
        && got.plans === (want.plans || '') && got.requiresPlan === String(!!want.requires) && money;
      report('section-' + label, ok, { want, ...shown });
    };

    const ten = await product(TEN.handle);
    const has = (variant, id) => variant.id === id;
    const first = ten.variants.find((variant) => has(variant, TEN.id));
    const next = ten.variants.find((variant) => variant.available && !has(variant, TEN.id));
    const out = ten.variants.find((variant) => /^Chocolate.* \/ M$/.test(variant.title));
    if (!first?.available || !next || !out || out.available) throw new Error('fixture qa-ten-sizes đã đổi tồn kho');
    const want = (variant, save) => ({ id: String(variant.id), options: variant.options, save, price: variant.price, plans: (variant.selling_plan_allocations || []).map((plan) => plan.selling_plan_id).join(','), requires: variant.requires_selling_plan });

    const base = await load(TEN.handle, 'variant=' + first.id);
    check('available-variant', base, want(first, 'Save'));
    check('available-option_values', await load(TEN.handle, byValues(base, next.options)), want(next, 'Save'));
    check('soldout-variant', await load(TEN.handle, 'variant=' + out.id), want(out, 'Sold out'));
    check('soldout-option_values', await load(TEN.handle, byValues(base, out.options)), want(out, 'Sold out'));

    const support = await product('qa-support');
    const supportBase = await load('qa-support', 'variant=' + support.variants[0].id);
    const [colors, sizes] = supportBase.values;
    const missing = colors.flatMap((color) => sizes.map((size) => [color.name, size.name]))
      .find((names) => !support.variants.some((variant) => variant.options.join() === names.join()));
    if (!missing) throw new Error('qa-support không còn tổ hợp thiếu');
    check('missing-option_values', await load('qa-support', byValues(supportBase, missing)), { id: '', options: missing, save: 'Unavailable' });

    const plan = await product('qa-price-range-rating');
    const planned = plan.variants.find((variant) => variant.available && variant.selling_plan_allocations?.length);
    if (!planned) throw new Error('qa-price-range-rating không còn gói định kỳ');
    const planBase = await load('qa-price-range-rating', 'variant=' + planned.id);
    check('plan-variant', planBase, want(planned, 'Save'));
    if (planBase.values.length) check('plan-option_values', await load('qa-price-range-rating', byValues(planBase, planned.options)), want(planned, 'Save'));

    const many = await product('qa-over-250');
    const manyBase = await load('qa-over-250', 'variant=' + many.variants[0].id);
    const last = manyBase.values.map((values) => values[values.length - 1].name);
    const beyond = await load('qa-over-250', byValues(manyBase, last));
    const { values, ...shown } = beyond;
    report('section-over250-option_values', beyond.status === 200 && beyond.markup && /^\d{14}$/.test(beyond.variantId) && JSON.stringify(beyond.checked) === JSON.stringify(last) && !many.variants.some((variant) => String(variant.id) === beyond.variantId),
      { listedVariants: many.variants.length, want: last, ...shown });
  },
};

const MODES = {
  print,
  ...require('./cart-line-edit-dialog.cjs')({
    PLACES, STORE, browserName, place: flag('place', ''), post, openPlace, report, sabotage, settle, safeGoto,
    allow: (pattern) => expected.push(pattern),
  }),
};

(async () => {
  if (!MODES[mode]) throw new Error(`mode "${mode}" chưa có (hiện có: ${Object.keys(MODES).join(', ')}; save, fail, race viết ở Task.03b)`);
  const height = width < 500 ? 640 : 900;
  const { browser, context, page } = await openPreview({ path: '/', browserName, viewport: { width, height } });
  page.setDefaultTimeout(10000);
  const seen = { errors: [], console: [], bad: [] };
  const isExpected = (url) => expected.some((pattern) => pattern.test(url));
  page.on('pageerror', (error) => seen.errors.push(error.message));
  page.on('console', (message) => {
    const { url } = message.location();
    if (message.type() === 'error' && url.startsWith(STORE) && !isExpected(url) && !/web-pixel|shopifycloud|_shopify_test/.test(message.text())) seen.console.push(message.text().slice(0, 160) + ' @ ' + new URL(url).pathname);
  });
  page.on('response', (res) => {
    if (!res.url().startsWith(STORE)) return;
    if (res.status() === 429) markBlocked(res.url());
    if (res.status() >= 400 && !isExpected(res.url())) seen.bad.push(res.status() + ' ' + new URL(res.url()).pathname);
  });
  let ran = 0;
  try {
    const res = await safeRequest(context.request, 'get', STORE + '/products/qa-one-image.js');
    const one = await res.json();
    if (one.variants.length !== 1 || !one.variants[0].available) throw new Error('fixture qa-one-image phải có đúng 1 biến thể còn hàng');
    for (const [name, run] of Object.entries(MODES[mode])) {
      if (only && !name.includes(only)) continue;
      ran += 1;
      try {
        await run({ page, context, oneId: one.variants[0].id });
      } catch (error) {
        if (/BLOCKED_429|password/.test(error.message)) throw error;
        report(`${name} (ca dừng)`, false, { error: error.message.split('\n').slice(0, 4).join(' / ') });
        await page.unrouteAll({ behavior: 'ignoreErrors' });
      }
      page.setDefaultTimeout(10000); // a case may have shortened it
    }
    console.log(`pageerrors ${JSON.stringify(seen.errors)} console ${JSON.stringify([...new Set(seen.console)])} http>=400 ${JSON.stringify([...new Set(seen.bad)])}`);
    if (seen.errors.length || seen.console.length || seen.bad.length) failed += 1;
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await safeGoto(page, STORE + '/', { waitUntil: 'load' });
    await fill(page, []);
    await browser.close();
  }
  if (!ran) throw new Error(`--only ${only} không khớp ca nào`);
  console.log(`done failed=${failed} toolErrors=${toolErrors}`);
  process.exit(toolErrors ? 2 : failed ? 1 : 0);
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
