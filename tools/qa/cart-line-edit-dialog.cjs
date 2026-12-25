/**
 * cart-line-edit-dialog.cjs — các ca Task.03a của cart-line-edit.cjs (mode open, pick, redraw, load). KHÔNG chạy trực tiếp:
 *   node qa/cart-line-edit.cjs <open|pick|redraw|load> [--only <ca>] [--place drawer|page]
 * Mỗi ca khai một phép làm hỏng (sabotage) cho BREAK=1: sửa chuỗi trong file JS trả về; chuỗi không còn khớp là lỗi công cụ.
 * Đối chứng vẫn PASS là đúng ở các dòng mà phép làm hỏng không chạm tới: lines-*-line1-x, lines-drawer-esc-closes-drawer, twins-*-line1,
 * held-*-closed, focus-*-tab0, focus-*-click.
 */
const FP_URL = '/cart?view=qa-cart-tools';
const SECTION = /[?&]section_id=cart-line-edit(&|$)/;
const CHANGE = /\/cart\/change(\.js)?(\?|$)/;
const asset = (name) => new RegExp(`/${name}\\.js(\\?|$)`);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = (kit) => {
  const { post, openPlace, report, allow, settle, safeGoto, sabotage, STORE, browserName } = kit;
  const places = Object.entries({ drawer: kit.PLACES.drawer, page: { ...kit.PLACES.page, url: FP_URL } })
    .filter(([name]) => !kit.place || kit.place === name)
    .map(([name, place]) => [name, { ...place, dialog: `#${place.prefix}-LineEdit` }]);
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // WebKit: plain Tab skips buttons and links
  const backTab = browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab';

  /** Replaces the cart and returns its lines in the order the page prints them (last added first). */
  const fill = async (page, items) => {
    await post(page, 'cart/clear.js', {});
    await post(page, 'cart/add.js', { items: items.map((item) => ({ quantity: 1, ...item })) });
    return (await post(page, 'cart.js')).items;
  };

  const products = {};
  const load = async (page) => {
    for (const handle of ['qa-ten-sizes', 'qa-over-250', 'qa-unit-price']) products[handle] ||= await post(page, `products/${handle}.js`);
    const [ten, many, unit] = ['qa-ten-sizes', 'qa-over-250', 'qa-unit-price'].map((handle) => products[handle]);
    const isWhole = (variant) => ten.variants.filter((v) => v.options[0] === variant.options[0]).every((v) => v.available);
    return {
      ten, many, unit,
      tenId: ten.variants.filter((v) => v.available)[2].id, // not the first variant: a wrong default would show
      wholeColor: ten.variants.find(isWhole), // a colour with every size in stock
      manyId: many.variants.find((v) => v.available).id,
      unitId: unit.variants.find((v) => v.available).id,
    };
  };
  const twoLines = async (page) => {
    const data = await load(page);
    const items = await fill(page, [{ id: data.tenId }, { id: data.manyId }]);
    if (items.length !== 2) throw new Error('giỏ phải có 2 dòng');
    return { ...data, items };
  };

  const pencil = (page, place, index) => page.locator(`${place.scope} [data-key]`).nth(index).locator('[data-line-edit]');
  const waitLoaded = (page, place) => page.waitForFunction((dialog) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    return !root.dataset.state && !root.querySelector('[aria-busy]') && root.querySelector('[data-line-edit-product]');
  }, place.dialog);
  const waitError = (page, place) => page.waitForFunction((dialog) => document.querySelector(dialog + ' [data-cart-tool-error]').textContent, place.dialog);
  const waitShut = async (page, place) => {
    await page.waitForFunction((dialog) => !document.querySelector(dialog).open, place.dialog);
    await settle(page, 'body', { extra: 300 }); // focus given back on a later task must be seen too
  };
  const pressClose = async (page, place, how) => {
    if (how === 'x') await page.locator(place.dialog + ' .sn-cart-sheet__close').click();
    else if (how === 'esc') await page.keyboard.press('Escape');
    else {
      const box = await page.locator(place.dialog).boundingBox();
      const point = box.x > 40 ? [box.x / 2, box.y + box.height / 2] : [box.x + box.width / 2, box.y / 2];
      await page.mouse.click(...point);
    }
    await waitShut(page, place);
  };

  /** Everything the cases judge: the dialog, its content and where focus is. */
  const read = (page, place) => page.evaluate(({ scope, dialog }) => {
    const sheet = document.querySelector(dialog);
    const root = sheet.querySelector('[data-cart-tool-src]');
    const error = root.querySelector('[data-cart-tool-error]');
    const product = root.querySelector('[data-line-edit-product]');
    const save = root.querySelector('[data-line-edit-save]');
    const active = document.activeElement;
    const label = (input) => {
      const copy = root.querySelector(`label[for="${input.id}"]`).cloneNode(true);
      copy.querySelectorAll('.visually-hidden').forEach((hint) => { if (/^\s*\(/.test(hint.textContent)) hint.remove(); });
      return copy.textContent.trim();
    };
    const lines = Array.from(document.querySelectorAll(scope + ' [data-key]'));
    return {
      open: sheet.open,
      drawerOpen: document.querySelector('#CartDrawer-Dialog').open,
      state: root.dataset.state || '',
      busy: !!root.querySelector('[aria-busy]'),
      error: error.textContent,
      errorSeen: error.checkVisibility() && error.getBoundingClientRect().height > 0,
      errorTexts: [root.dataset.textNetwork, root.dataset.textError],
      title: product?.querySelector('h3').textContent.trim() || '',
      variant: product?.dataset.variantId || '',
      price: product?.querySelector('.product-price')?.textContent.replace(/\s+/g, ' ').trim() || '',
      checked: Array.from(root.querySelectorAll('input[data-option-input]:checked'), label),
      save: save && { text: save.textContent.trim(), enabled: !save.disabled },
      products: sheet.querySelectorAll('[data-line-edit-product]').length,
      editKey: sheet.dataset.editKey,
      keys: lines.map((line) => line.dataset.key),
      focus: `${active.localName}${active.id ? '#' + active.id : ''}`,
      focusOnChosen: active.matches('input[data-option-input]:checked') && sheet.contains(active),
      focusPencil: active.matches('[data-line-edit]') ? lines.indexOf(active.closest('[data-key]')) : -1,
      focusInCart: active !== document.body && !!active.closest(scope),
    };
  }, place);
  const showsLine = (now, item) => now.open && now.products === 1 && now.title === item.product_title
    && now.variant === String(item.variant_id) && same(now.checked, item.variant_options) && now.focusOnChosen && !now.error;
  const backOnPencil = (now, place, index) => !now.open && now.focusPencil === index && now.products === 0 && !now.state && !now.busy
    && now.drawerOpen === (place.prefix === 'CartDrawer');

  /** Route that counts its hits; a case is only PASS when it matched. */
  const intercept = async (page, pattern, act) => {
    const seen = { hits: 0, done: 0 };
    const run = async (route) => {
      const index = seen.hits;
      seen.hits += 1;
      await act(route, index);
      seen.done += 1;
    };
    await page.route(pattern, run);
    return { seen, off: () => page.unroute(pattern, run) };
  };
  const later = (ms) => async (route, index) => {
    await sleep(typeof ms === 'function' ? ms(index, route.request().url()) : ms);
    await route.fallback().catch(() => {}); // the page may have cancelled it
  };
  const waitHits = async (seen, count) => {
    for (let i = 0; i < 100 && seen.hits < count; i += 1) await sleep(50); // the hits are part of PASS
  };
  const waitAnswers = async (seen) => {
    while (seen.done < seen.hits) await sleep(100);
    await sleep(900); // time for a late answer to do harm
  };
  const countDocuments = (page) => {
    const count = { n: 0 };
    page.on('request', (request) => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) count.n += 1; });
    return count;
  };
  const trackPosts = (page) => {
    const urls = [];
    page.on('request', (request) => { if (request.method() === 'POST' && /\/cart\//.test(request.url())) urls.push(new URL(request.url()).pathname); });
    return urls;
  };

  const FIRST_LINE = [['pencil.dataset.editUrl', "document.querySelector('[data-line-edit]').dataset.editUrl"]];
  const FIRST_OPENER = [['editKey === undefined ? el : lineOf(el, editKey)', 'el']];
  /** The same edit in the loader of each place that is measured. */
  const loaders = (edits) => ({ 'cart-drawer': edits, ...(places.some(([name]) => name === 'page') ? { 'cart-page': edits } : {}) });

  const open = {
    // T03a-N1
    async lines({ page }) {
      const restore = await sabotage(page, { ...loaders(FIRST_LINE), 'cart-drawer-update': FIRST_OPENER });
      for (const [name, place] of places) {
        const { items } = await twoLines(page);
        await openPlace(page, place);
        for (const [index, how, key] of [[1, 'x'], [1, 'esc', 'Enter'], [1, 'backdrop'], [0, 'x']]) {
          if (key) {
            await pencil(page, place, index).focus();
            await page.keyboard.press(key);
          } else await pencil(page, place, index).click();
          await waitLoaded(page, place);
          await settle(page, place.dialog);
          const shown = await read(page, place);
          await pressClose(page, place, how);
          const shut = await read(page, place);
          report(`lines-${name}-line${index + 1}-${how}`, showsLine(shown, items[index]) && backOnPencil(shut, place, index),
            { want: [items[index].product_title, items[index].variant_id, items[index].variant_options], shown: [shown.title, shown.variant, shown.checked, shown.focus], shut: [shut.open, shut.drawerOpen, shut.focusPencil, shut.focus] });
        }
        if (name !== 'drawer') continue;
        await page.keyboard.press('Escape');
        const closed = await page.waitForFunction(() => !document.querySelector('#CartDrawer-Dialog').open).then(() => true, () => false);
        await settle(page, 'body', { extra: 300 });
        const focus = await page.evaluate(() => document.activeElement.matches('[data-cart-drawer-trigger]'));
        report('lines-drawer-esc-closes-drawer', closed && focus, { closed, focusOnTrigger: focus });
      }
      await restore();
    },

    // two lines of one variant, told apart by a property only
    async twins({ page }) {
      const restore = await sabotage(page, { 'cart-drawer-update': FIRST_OPENER });
      for (const [name, place] of places) {
        const { tenId } = await load(page);
        const items = await fill(page, [{ id: tenId, properties: { Note: 'A & <b>' } }, { id: tenId, properties: { Note: 'B' } }]);
        await openPlace(page, place);
        for (const index of [1, 0]) {
          await pencil(page, place, index).click();
          await waitLoaded(page, place);
          const shown = await read(page, place);
          await pressClose(page, place, 'esc');
          const shut = await read(page, place);
          report(`twins-${name}-line${index + 1}`, items.length === 2 && shown.keys.length === 2 && shown.keys[0] !== shown.keys[1] && showsLine(shown, items[index])
            && shown.editKey === shown.keys[index] && backOnPencil(shut, place, index), { keys: shown.keys, editKey: shown.editKey, focusPencil: shut.focusPencil });
        }
      }
      await restore();
    },

    // line 1 opened and closed, line 2 opened, then the content of line 1 arrives
    async hurry({ page }) {
      const restore = await sabotage(page, { 'cart-line-edit': [['SECTION_ID), request)', 'SECTION_ID))'], ['if (request.aborted) return;\n    render', 'render']] });
      for (const [name, place] of places) {
        const { items } = await twoLines(page);
        await openPlace(page, place);
        await pencil(page, place, 1).click(); // warm: both modules are in, only the sections race
        await waitLoaded(page, place);
        await pressClose(page, place, 'esc');
        const slow = await intercept(page, SECTION, later((index, url) => (url.includes(items[0].handle) ? 2500 : 0)));
        await pencil(page, place, 0).click();
        await waitHits(slow.seen, 1); // closed only once the content of line 1 has been asked for
        await page.keyboard.press('Escape');
        await page.waitForFunction((dialog) => !document.querySelector(dialog).open, place.dialog);
        await pencil(page, place, 1).click();
        await waitLoaded(page, place);
        const first = await read(page, place);
        const wasEarly = slow.seen.done === 1; // line 2 answered, line 1 still held
        await waitAnswers(slow.seen);
        const last = await read(page, place);
        await slow.off();
        await pressClose(page, place, 'esc');
        const shut = await read(page, place);
        report(`hurry-${name}`, slow.seen.hits === 2 && wasEarly && showsLine(first, items[1]) && showsLine(last, items[1]) && backOnPencil(shut, place, 1),
          { hits: slow.seen.hits, wasEarly, want: items[1].product_title, first: first.title, last: [last.title, last.variant, last.products], focusPencil: shut.focusPencil });
      }
      await restore();
    },

    // T03a-N2, module on its way; then closed before it arrives
    async held({ page }) {
      const restore = await sabotage(page, loaders(FIRST_LINE));
      for (const [name, place] of places) {
        const { items } = await twoLines(page);
        const slow = await intercept(page, asset('cart-drawer-update'), later(3000));
        await openPlace(page, place);
        const from = Date.now();
        await pencil(page, place, 1).click();
        await page.waitForSelector(place.dialog + '[open]');
        const ms = Date.now() - from;
        await settle(page, place.dialog); // data-state is written on overlay:open, one frame after showModal()
        const early = await read(page, place);
        const wasHeld = slow.seen.done === 0;
        await waitLoaded(page, place);
        const shown = await read(page, place);
        await pressClose(page, place, 'esc');
        const shut = await read(page, place);
        report(`held-${name}`, slow.seen.hits === 1 && wasHeld && ms < 1000 && early.open && early.state === 'loading' && !early.products && showsLine(shown, items[1]) && backOnPencil(shut, place, 1),
          { hits: slow.seen.hits, wasHeld, ms, early: early.state, shown: [shown.title, shown.variant, shown.focus], focusPencil: shut.focusPencil });

        await openPlace(page, place);
        await pencil(page, place, 1).click();
        await waitHits(slow.seen, 2);
        await pressClose(page, place, 'esc');
        const closedEarly = slow.seen.done === 1;
        await waitAnswers(slow.seen);
        const after = await read(page, place);
        await slow.off();
        report(`held-${name}-closed`, slow.seen.hits === 2 && closedEarly && !after.open && after.focusPencil === 1 && !after.products && !after.busy && after.drawerOpen === (name === 'drawer'),
          { hits: slow.seen.hits, closedEarly, open: after.open, state: after.state, products: after.products, focusPencil: after.focusPencil });
      }
      await restore();
    },

    // T03a-N2, each file blocked, section 500; opened twice, because the loader must say it each time
    async blocked({ page }) {
      const restore = await sabotage(page, {
        ...loaders([['root.dataset.textNetwork;', "'';"]]),
        'cart-drawer-update': [["root.dataset.textNetwork || ''", "''"]],
        'cart-line-edit': [["key === 'error' ? root.dataset.textError", "key === 'error' ? ''"]],
      });
      const documents = countDocuments(page);
      const faults = { 'cart-drawer-update': asset('cart-drawer-update'), 'cart-line-edit': asset('cart-line-edit'), 'product-form': asset('product-form'), 'section-500': SECTION };
      page.setDefaultTimeout(5000);
      for (const [name, place] of places) {
        await twoLines(page);
        for (const [fault, pattern] of Object.entries(faults)) {
          allow(pattern);
          const bad = await intercept(page, pattern, (route) => (fault === 'section-500' ? route.fulfill({ status: 500, body: 'x' }) : route.abort()));
          await openPlace(page, place);
          const before = documents.n;
          const shown = [];
          const shut = [];
          for (let time = 0; time < 2; time += 1) {
            await pencil(page, place, 1).click();
            await waitError(page, place).catch(() => {}); // judged below
            await settle(page, place.dialog);
            shown.push(await read(page, place));
            await pressClose(page, place, 'x');
            shut.push(await read(page, place));
          }
          await bad.off();
          let recovered = null;
          if (fault === 'section-500') {
            await pencil(page, place, 1).click();
            recovered = await waitLoaded(page, place).then(() => true, () => false);
            await pressClose(page, place, 'esc');
          }
          report(`blocked-${name}-${fault}`, bad.seen.hits >= 1 && documents.n === before && recovered !== false
            && shown.every((now) => now.open && now.state === 'error' && !now.busy && now.errorSeen && now.errorTexts.includes(now.error))
            && shut.every((now) => !now.open && now.focusPencil === 1 && now.drawerOpen === (name === 'drawer')),
          { hits: bad.seen.hits, navigations: documents.n - before, shown: shown.map((now) => [now.state, now.error, now.errorSeen, now.focus]), focusPencil: shut.map((now) => now.focusPencil), recovered });
        }
      }
      await restore();
    },

    // the note dialog of the drawer keeps its own way back, also after a line was edited
    async note({ page }) {
      const place = { ...kit.PLACES.drawer, dialog: '#CartDrawer-LineEdit' };
      const restore = await sabotage(page, { 'cart-drawer-update': [['const { editKey } = sheet.dataset;', "const editKey = 'none';"]] });
      await twoLines(page);
      await openPlace(page, place);
      for (const step of ['before-edit', 'after-edit']) {
        if (step === 'after-edit') {
          await pencil(page, place, 1).click();
          await waitLoaded(page, place);
          await pressClose(page, place, 'x');
        }
        for (const how of ['x', 'esc']) {
          await page.locator('#CartDrawer-Note-Open').click();
          const opened = await page.waitForSelector('#CartDrawer-NoteSheet[open]').then(() => true, () => false);
          await settle(page, '#CartDrawer-NoteSheet');
          await pressClose(page, { dialog: '#CartDrawer-NoteSheet' }, how).catch(() => {});
          const now = await page.evaluate(() => ({ focus: document.activeElement.id, drawer: document.querySelector('#CartDrawer-Dialog').open, sheet: document.querySelector('#CartDrawer-NoteSheet').open }));
          report(`note-${step}-${how}`, opened && now.focus === 'CartDrawer-Note-Open' && now.drawer && !now.sheet, { opened, ...now });
        }
      }
      await restore();
    },
  };

  const option = (page, place, set, index) => page.locator(`${place.dialog} fieldset`).nth(set).locator('label').nth(index);
  const optionNames = (page, place, set) => page.evaluate(({ dialog, set }) => Array.from(document.querySelectorAll(dialog + ' fieldset')[set].querySelectorAll('label'), (el) => {
    const copy = el.cloneNode(true);
    copy.querySelectorAll('.visually-hidden').forEach((hint) => { if (/^\s*\(/.test(hint.textContent)) hint.remove(); });
    return copy.textContent.trim();
  }), { ...place, set });
  const openLine = async (page, place, items) => {
    const lines = await fill(page, items);
    await openPlace(page, place);
    await pencil(page, place, 0).click();
    await waitLoaded(page, place);
    await settle(page, place.dialog);
    return lines;
  };
  /** Clicks an option and waits for the new markup, not only for an idle dialog. */
  const choose = async (page, place, set, index) => {
    await page.evaluate((dialog) => { window.qaOld = document.querySelector(dialog + ' [data-line-edit-product]'); }, place.dialog);
    await option(page, place, set, index).click();
    await page.waitForFunction(() => !window.qaOld.isConnected);
    await waitLoaded(page, place);
  };
  // product.js prices are in cents; the page prints whole VND with a dot between thousands
  const showsPrice = (now, variant) => (now.price.replace(/[.,]/g, '').match(/\d+/g) || []).includes(String(variant.price / 100));

  /** H10: change an option (answer 1 s late), move with the keyboard, see where focus ends. */
  const focusCase = async (page, name, scope, steps) => {
    const at = () => page.evaluate((scope) => {
      const el = document.activeElement;
      return { el: [el.localName, el.id, el.className, el.dataset.quantityAction || ''].join('|'), chosen: el.matches('input[data-option-input]:checked'), inside: !!el.closest(scope), body: el === document.body };
    }, scope);
    const slow = await intercept(page, /[?&]option_values=/, later(1000));
    const swap = async (act) => {
      const before = slow.seen.hits;
      await page.evaluate((scope) => { window.qaOld = document.querySelector(scope + ' fieldset'); }, scope);
      const on = await act();
      const moved = await at();
      const wasEarly = await page.evaluate(() => window.qaOld.isConnected);
      const swapped = await page.waitForFunction(() => !window.qaOld.isConnected).then(() => true, () => false);
      await sleep(400);
      return { on, moved, end: await at(), ok: wasEarly && swapped && slow.seen.hits > before };
    };
    for (const step of steps) {
      const got = await swap(async () => {
        await page.locator(`${scope} fieldset`).nth(1).locator('input:checked').focus();
        await page.keyboard.press('ArrowRight');
        const on = await at();
        for (let i = 0; i < Math.abs(step); i += 1) await page.keyboard.press(step > 0 ? tab : backTab);
        return on;
      });
      report(`focus-${name}-tab${step}`, got.ok && got.on.chosen && !got.end.body && got.end.el === got.moved.el && (step ? got.moved.el !== got.on.el : got.end.chosen),
        { ok: got.ok, on: got.on.el.slice(0, 60), moved: got.moved.el.slice(0, 90), end: got.end.el.slice(0, 90), inside: got.end.inside });
    }
    const target = page.locator(`${scope} fieldset`).nth(1).locator('input:not(:checked)').first();
    const id = await target.getAttribute('id');
    const got = await swap(async () => { await page.locator(`${scope} label[for="${id}"]`).click(); });
    report(`focus-${name}-click`, got.ok && got.end.chosen && got.end.el.split('|')[1] === id, { ok: got.ok, moved: got.moved.el.slice(0, 60), end: got.end.el.slice(0, 60) });
    await slow.off();
  };
  const PULL_FOCUS = { 'product-form': [['const restoreFocus = keepFocus(scope, radio);', 'const restoreFocus = () => document.getElementById(radio.id)?.focus();']] };

  const pick = {
    // T03a-N3: three quick choices; the first answer is the last to arrive
    async last({ page }) {
      const restore = await sabotage(page, { 'product-form': [['if (pending) pending.abort();', ''], ['if (request.signal.aborted) return;\n        const kept', 'const kept']] });
      for (const [name, place] of places) {
        const { ten, tenId } = await load(page);
        await openLine(page, place, [{ id: tenId }]);
        const names = await optionNames(page, place, 1);
        const start = (await read(page, place)).checked;
        const picks = names.map((_, index) => index).filter((index) => names[index] !== start[1]).slice(-3);
        const slow = await intercept(page, SECTION, later((index) => 2000 - index * 500)); // 2 s, 1.5 s, 1 s
        for (const index of picks) await option(page, place, 1, index).click();
        const wasEarly = slow.seen.done === 0;
        const middle = await read(page, place);
        await waitLoaded(page, place);
        await waitAnswers(slow.seen);
        const end = await read(page, place);
        await slow.off();
        const want = ten.variants.find((variant) => same(variant.options, [start[0], names[picks[2]], ...start.slice(2)]));
        report(`last-${name}`, slow.seen.hits === 3 && wasEarly && middle.state === 'loading' && middle.busy && same(end.checked, want.options) && end.variant === String(want.id)
          && end.save.enabled === want.available && showsPrice(end, want) && !end.state && !end.busy && !end.error,
        { hits: slow.seen.hits, wasEarly, picks: picks.map((index) => names[index]), middle: middle.state, want: [want.id, want.options, want.price], end: [end.variant, end.checked, end.price, end.save, end.state] });
        await pressClose(page, place, 'esc');
      }
      await restore();
    },

    // T03a-N3: a failed change goes back to the choice before
    async fault({ page }) {
      const restore = await sabotage(page, { 'product-form': [['input.checked = input.defaultChecked', 'input.id']] });
      allow(SECTION);
      for (const [name, place] of places) {
        const { tenId } = await load(page);
        for (const fault of ['500', 'network']) {
          await openLine(page, place, [{ id: tenId }]);
          const before = await read(page, place);
          const names = await optionNames(page, place, 1);
          const index = names.findIndex((label) => label !== before.checked[1]);
          const bad = await intercept(page, SECTION, (route) => (fault === '500' ? route.fulfill({ status: 500, body: 'x' }) : route.abort()));
          await option(page, place, 1, index).click();
          await waitError(page, place);
          const after = await read(page, place);
          await bad.off();
          const isBack = same(after.checked, before.checked);
          if (isBack) await choose(page, place, 1, index); // the same choice again, now answered
          const again = await read(page, place);
          report(`fault-${name}-${fault}`, bad.seen.hits === 1 && after.open && isBack && after.variant === before.variant && after.products === 1
            && after.errorSeen && after.errorTexts.includes(after.error) && !after.busy && again.checked[1] === names[index] && again.variant !== before.variant && !again.error,
          { hits: bad.seen.hits, tried: names[index], before: before.checked, after: [after.checked, after.variant, after.error, after.state], again: again.checked });
          await pressClose(page, place, 'esc');
        }
      }
      await restore();
    },

    // T03a-N3: Chocolate / M is sold out
    async soldout({ page }) {
      const posts = trackPosts(page);
      const restore = await sabotage(page, { 'cart-line-edit': [['installStyle(root, doc);', "installStyle(root, doc); content.querySelector('[data-line-edit-save]').disabled = false;"]] });
      for (const [name, place] of places) {
        const { ten } = await load(page);
        const out = ten.variants.find((variant) => /^Chocolate/.test(variant.options[0]) && variant.options[1] === 'M');
        const start = ten.variants.find((variant) => variant.options[0] === out.options[0] && variant.available);
        if (out.available || !start) throw new Error('fixture Chocolate/M đã đổi tồn kho');
        await openLine(page, place, [{ id: start.id }]);
        await choose(page, place, 1, (await optionNames(page, place, 1)).indexOf('M'));
        const shown = await read(page, place);
        const before = posts.length;
        await page.keyboard.press('Enter');
        await page.locator(place.dialog + ' [data-line-edit-save]').click({ force: true });
        await sleep(400);
        report(`soldout-${name}`, shown.variant === String(out.id) && same(shown.checked, out.options) && shown.save.text === 'Sold out' && !shown.save.enabled && posts.length === before,
          { want: out.id, shown: [shown.variant, shown.checked, shown.save], posts: posts.length - before });
        await pressClose(page, place, 'esc');
      }
      await restore();
    },

    // T03a-N3: variants past the 250 that Liquid lists
    async over250({ page }) {
      const restore = await sabotage(page, { 'product-form': [["url.searchParams.set('option_values', optionValues);", '']] });
      for (const [name, place] of places) {
        const { many, manyId } = await load(page);
        await openLine(page, place, [{ id: manyId }]);
        const start = await read(page, place);
        const want = [];
        for (let set = 0; set < start.checked.length; set += 1) {
          const names = await optionNames(page, place, set);
          want.push(names[names.length - 1]);
          await choose(page, place, set, names.length - 1);
        }
        const end = await read(page, place);
        const server = await post(page, `variants/${end.variant}.js`);
        report(`over250-${name}`, start.checked.length >= 2 && same(end.checked, want) && want.every((value, i) => value !== start.checked[i]) && same(server.options, want)
          && !many.variants.some((variant) => String(variant.id) === end.variant) && end.save.enabled === server.available,
        { listed: many.variants.length, start: start.checked, want, end: [end.variant, end.checked, end.save], server: [server.id, server.options, server.available] });
        await pressClose(page, place, 'esc');
      }
      await restore();
    },

    // H10 in this dialog, on the product page and in quick view
    async 'focus-dialog'({ page }) {
      const restore = await sabotage(page, PULL_FOCUS);
      for (const [name, place] of places) {
        const { wholeColor } = await load(page);
        await openLine(page, place, [{ id: wholeColor.id }]);
        await focusCase(page, `dialog-${name}`, `${place.dialog} [data-line-edit-content]`, [0, 1, -1, -2]);
        await pressClose(page, place, 'esc');
      }
      await restore();
    },
    // H10 while the FIRST content is loading: Tab off the close button, then the content arrives; focus must not be pulled
    async 'focus-first'({ page }) {
      const restore = await sabotage(page, { 'cart-line-edit': [['if (document.activeElement === firstFocus) ', '']] });
      for (const [name, place] of places) {
        const { wholeColor } = await load(page);
        for (const [what, pattern] of [['section', SECTION], ['module', asset('cart-line-edit')]]) {
          await fill(page, [{ id: wholeColor.id }]);
          await openPlace(page, place);
          const slow = await intercept(page, pattern, later(2000));
          await pencil(page, place, 0).click();
          await page.waitForSelector(place.dialog + '[open]');
          await waitHits(slow.seen, 1);
          const start = await read(page, place);
          await page.keyboard.press(tab);
          const moved = await read(page, place);
          const wasEarly = slow.seen.done === 0;
          await waitLoaded(page, place);
          await sleep(300);
          const end = await read(page, place);
          await slow.off();
          report(`focus-first-${name}-${what}-late`, slow.seen.hits === 1 && wasEarly && moved.focus !== start.focus && end.focus === moved.focus,
            { hits: slow.seen.hits, wasEarly, start: start.focus, moved: moved.focus, end: end.focus });
          await page.locator(place.dialog + ' .sn-cart-sheet__close').click();
        }
      }
      await restore();
    },
    async 'focus-pdp'({ page }) {
      const restore = await sabotage(page, PULL_FOCUS);
      const { wholeColor } = await load(page);
      await safeGoto(page, `${STORE}/products/qa-ten-sizes?variant=${wholeColor.id}`, { waitUntil: 'load' });
      await page.locator('.main-product__info fieldset').nth(1).locator('input:checked').focus();
      await sleep(1200); // the host imports product-form on the first intent
      await focusCase(page, 'pdp', '.main-product__info', [0, 1, 2, 3, -1, -2]);
      await restore();
    },
    async 'focus-quickview'({ page }) {
      const restore = await sabotage(page, PULL_FOCUS);
      await safeGoto(page, STORE + '/collections/all?view=qa-quick-view', { waitUntil: 'load' });
      const link = page.locator('[data-quick-view][href*="qa-ten-sizes"]').first();
      await link.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await sleep(800);
      await link.click({ force: true });
      await page.waitForSelector('[data-quick-view-root] dialog[open] fieldset');
      await settle(page);
      await focusCase(page, 'quickview', '[data-quick-view-content]', [0, 1, 2, -1, -2]);
      await restore();
    },
  };

  const redraw = {
    // T03a-N4: the line's own quantity change, whose key changes with the automatic discount, lands while the dialog is open
    async plus({ page }) {
      const restore = await sabotage(page, { 'cart-drawer-update': [['moveEdited(follow);', '']] });
      for (const [name, place] of places) {
        const { tenId, unitId } = await load(page);
        const items = await fill(page, [{ id: unitId }, { id: tenId }]);
        if (items[1].variant_id !== unitId) throw new Error('qa-unit-price phải ở dòng 2');
        await openPlace(page, place);
        const keyBefore = (await read(page, place)).keys[1];
        const slow = await intercept(page, CHANGE, later(2000));
        await page.evaluate((scope) => { window.qaLine = document.querySelector(scope + ' [data-key]'); }, place.scope);
        await page.locator(`${place.scope} [data-key]`).nth(1).locator('[data-quantity-action="increase"]').click();
        await pencil(page, place, 1).click();
        await waitLoaded(page, place);
        const wasEarly = slow.seen.done === 0 && await page.evaluate(() => window.qaLine.isConnected);
        const before = await read(page, place);
        await page.waitForFunction(() => !window.qaLine.isConnected);
        await sleep(400);
        const after = await read(page, place);
        await slow.off();
        if (after.open) await pressClose(page, place, 'esc');
        const shut = await read(page, place);
        const line = (await post(page, 'cart.js')).items[1];
        report(`plus-${name}`, slow.seen.hits === 1 && wasEarly && showsLine(before, items[1]) && showsLine(after, items[1]) && after.focus === before.focus
          && keyBefore !== after.keys[1] && after.editKey === after.keys[1] && line.quantity === 2 && line.key === after.keys[1] && backOnPencil(shut, place, 1),
        { hits: slow.seen.hits, wasEarly, keyBefore, keyAfter: after.keys[1], editKey: after.editKey, open: after.open, focus: [before.focus, after.focus], quantity: line.quantity, focusPencil: shut.focusPencil, shut: shut.focus });
      }
      await restore();
    },

    // T03a-N4: the line is removed elsewhere
    async gone({ page }) {
      const restore = await sabotage(page, { 'cart-drawer-update': [['if (!openerOf(el, sheet)) sheet.close();', ';']] });
      page.setDefaultTimeout(8000);
      for (const [name, place] of places) {
        for (const which of ['one-of-two', 'the-last']) {
          const { tenId, manyId } = await load(page);
          const items = await fill(page, which === 'the-last' ? [{ id: tenId }] : [{ id: tenId }, { id: manyId }]);
          const index = items.length - 1;
          await openPlace(page, place);
          await pencil(page, place, index).click();
          await waitLoaded(page, place);
          const before = await read(page, place);
          await post(page, 'cart/change.js', { id: items[index].key, quantity: 0 });
          await page.evaluate((isPage) => {
            document.dispatchEvent(new CustomEvent('cart:refresh'));
            if (isPage) document.dispatchEvent(new CustomEvent('cart:updated', { detail: {} })); // what the cart page listens to
          }, name === 'page');
          const closed = await page.waitForFunction((dialog) => !document.querySelector(dialog).open, place.dialog).then(() => true, () => false);
          await sleep(500);
          const after = await read(page, place);
          const seen = await page.evaluate(() => document.activeElement.checkVisibility());
          report(`gone-${name}-${which}`, before.open && closed && !after.open && after.keys.length === index && after.focusInCart && seen && after.drawerOpen === (name === 'drawer'),
            { closed, lines: after.keys.length, focus: after.focus, focusInCart: after.focusInCart, focusSeen: seen, drawerOpen: after.drawerOpen });
        }
      }
      await restore();
    },
  };

  const LAZY = /cart-line-edit|\/product-form\.js|\/cart-drawer-update\.js/;
  const loadMode = {
    // T03a-P1
    async idle({ page }) {
      const eager = [["if (!customElements.get('cart-drawer')) {", "import(document.querySelector('[data-cart-tool-src*=\"cart-line-edit\"]').dataset.cartToolSrc);\nif (!customElements.get('cart-drawer')) {"]];
      const restore = await sabotage(page, { 'cart-drawer': eager });
      await twoLines(page);
      for (const url of ['/', '/cart', FP_URL]) {
        const urls = [];
        const note = (request) => urls.push(request.url());
        page.on('request', note);
        await safeGoto(page, STORE + url, { waitUntil: 'load' });
        await sleep(4000); // idle callbacks and timers of the page
        page.off('request', note);
        const pencils = await page.locator('[data-line-edit]').count();
        const entries = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name));
        const lazy = [...new Set([...urls, ...entries].filter((address) => LAZY.test(address)))].map((address) => new URL(address).pathname);
        const sawLoader = urls.some((address) => asset('cart-drawer').test(address));
        report(`idle ${url}`, lazy.length === 0 && sawLoader && pencils >= 2, { requests: urls.length, sawLoader, pencils, lazy });
      }
      await restore();
    },
  };

  return { open, pick, redraw, load: loadMode };
};
