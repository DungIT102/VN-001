/**
 * variant-options-focus.cjs — PRD-20d Task.07: snippets/variant-options.liquid ở ba nơi: trang sản phẩm (pdp), xem nhanh (qv),
 * bảng sửa dòng giỏ trong ngăn giỏ (line).
 * Từ tools/: STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239
 *   node qa/variant-options-focus.cjs z1|z2|z3|z4|z5 [--browser chromium|webkit|firefox] [--width 375,1440] [--place pdp,qv,line] [--product <handle,handle>]
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242).
 * Biểu tượng xem nhanh ẩn dưới 48em nên ở 375 script mở hộp thoại khi cửa sổ rộng 800 rồi thu lại; khách trên điện thoại không mở được.
 *   z1  vị trí và cỡ mọi nhãn, legend, nút trong nhóm tùy chọn: bản cũ (HTML và CSS sửa trên đường về) so với bản mới, ngưỡng 0,5 px.
 *       BREAK=1: đối chứng, nới khung bọc thêm 1 px ở bản mới; phải bị bắt.
 *   z2  chữ 200 %: mũi tên đi hết từng nhóm, xuôi rồi ngược; nhãn cùng viền focus (4 px) phải nằm trọn trong khung nhìn và không bị
 *       header hay thanh mua dính che. OLD=1: chạy trên bản cũ, dùng làm đối chứng (Chromium phải FAIL).
 *   z3  bấm chuột (giữa và góc nhãn) và mũi tên đổi đúng biến thể (so với /products/<handle>.js), focus ở radio; ô hết hàng;
 *       nút tùy chọn của thanh mua dính (chuột, Enter) đưa focus về radio.
 *   z4  axe mọi mức trong vùng tùy chọn (có đối chứng: gỡ for của một nhãn phải bị bắt); forced-colors: ảnh có và không có focus phải khác nhau.
 *   z5  câu mất gói định kỳ của bảng sửa (gói GIẢ chèn vào phản hồi), 375x667 chữ 200 %: toạ độ câu và Save khi Tab tới Save.
 * Thoát 0 PASS · 1 FAIL · 2 lỗi công cụ. QA_SHOTS=<thư mục> lưu ảnh. Dọn giỏ khi xong.
 */
const path = require('path');
const { default: AxeBuilder } = require('@axe-core/playwright');
const { openPreview, settle, check429, safeGoto, STORE } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0];
const browserName = flag('browser', 'chromium');
const OLD = process.env.OLD === '1';
const BREAK = process.env.BREAK === '1';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const RING = 4; // 2 offset + 2 outline
const LIMIT = 0.5;
const PLAN = 990001;
const SHEET = '#CartDrawer-LineEdit';
const PLACES = {
  pdp: { scope: '[data-product-region="picker"]', idField: '[data-main-product] [data-product-form] [name=id]' },
  qv: { scope: '[data-quick-view-root] dialog', idField: '[data-quick-view-root] dialog [data-product-form] [name=id]' },
  line: { scope: SHEET, idField: null },
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failed = 0;
let toolErrors = 0;
const report = (label, checks, data) => {
  const wrong = Object.keys(checks).filter((name) => !checks[name]);
  if (wrong.length) failed += 1;
  console.log(`${wrong.length ? 'FAIL' : 'PASS'} ${mode} ${browserName} ${label} wrong=${JSON.stringify(wrong)} ${JSON.stringify(data)}`);
};

/* --- the snippet as it was before the change --- */
const oldHtml = (text, hits) => text.replace(/<span class="variant-options__choice">([\s\S]*?<\/label>)\s*<\/span>/g, (all, inner) => { hits.html += 1; return inner; });
const oldCss = (text, hits) => [
  /\.variant-options__choice\s*\{[^}]*\}/g,
  /\.variant-options__radio\s*\{\s*width: 100%;[^}]*\}/g,
  /:checked:focus-visible \+ \.variant-options__label\s*\{[^}]*\}/g,
].reduce((css, rule) => css.replace(rule, () => { hits.css += 1; return ''; }), text);
const serveOld = async (page, hits, swap = (text) => oldCss(oldHtml(text, hits), hits)) => {
  await page.route((url) => url.origin === new URL(STORE).origin && !/\.(js|json|woff2?|png|jpe?g|webp|svg|avif)$/.test(url.pathname), async (route) => {
    const type = route.request().resourceType();
    if (!['document', 'stylesheet', 'fetch', 'xhr'].includes(type) || route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch().catch(() => null);
    if (!response) return route.abort().catch(() => {});
    if (!/html|css/.test(response.headers()['content-type'] || '')) return route.fulfill({ response });
    return route.fulfill({ response, body: swap(await response.text()) });
  });
};

/* --- reaching the options --- */
const until = async (page, what, test, arg, timeout = 15000) => { await page.waitForFunction(test, arg, { timeout }).catch(() => { throw new Error('không tới được: ' + what); }); };
const api = async (page, url, body) => {
  const out = await page.evaluate(async ({ url, body }) => {
    const res = await fetch('/' + url, { method: body ? 'POST' : 'GET', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    return { status: res.status, data: res.ok ? await res.json() : null };
  }, { url, body });
  check429(out.status, STORE + '/' + url);
  if (!out.data) throw new Error(url + ' ' + out.status);
  return out.data;
};
const isIdle = (scope) => { const root = document.querySelector(scope); return !!root?.querySelector('.variant-options__option') && !root.closest('[aria-busy]') && !root.querySelector('[aria-busy]'); };
const rest = async (page) => {
  await settle(page, 'body', { extra: 120 });
  await page.evaluate(async () => {
    const read = () => scrollY + '|' + Array.from(document.querySelectorAll('dialog[open] *')).reduce((sum, el) => sum + el.scrollTop, 0);
    for (let last = null, same = 0, i = 0; same < 3 && i < 40; i += 1) { const now = read(); same = now === last ? same + 1 : 0; last = now; await new Promise((r) => setTimeout(r, 50)); }
  });
};
const loadProduct = async (page, handle) => (await api(page, `products/${handle}.js`));
const open = async (page, place, handle, { zoom = 1 } = {}) => {
  const scale = () => (zoom > 1 ? page.evaluate((zoom) => { const root = document.documentElement; root.style.fontSize = parseFloat(getComputedStyle(root).fontSize) * zoom + 'px'; }, zoom) : null);
  if (place === 'pdp') {
    await safeGoto(page, `${STORE}/products/${handle}`, { waitUntil: 'load' });
    await scale();
  } else if (place === 'qv') {
    // the quick view icon is hidden under 48em: open the dialog wider, then narrow the window
    const size = page.viewportSize();
    if (size.width < 768) await page.setViewportSize({ width: 800, height: size.height });
    const button = `.product-card:has(a[href*="/products/${handle}"]) .product-card__icon[data-quick-view]`;
    const lists = ['qa-test?view=qa-quick-view', ...Array.from({ length: 8 }, (_, n) => `all?view=qa-quick-view&page=${n + 1}`)];
    let isFound = false;
    for (const list of lists) {
      await safeGoto(page, `${STORE}/collections/${list}`, { waitUntil: 'load' });
      isFound = await page.locator(button).count() > 0;
      if (isFound) break;
    }
    if (!isFound) throw new Error('không có thẻ ' + handle);
    await scale();
    await page.evaluate((button) => { const el = document.querySelector(button); el.scrollIntoView({ block: 'center' }); el.focus(); }, button);
    await rest(page);
    await page.keyboard.press('Enter');
    await page.waitForSelector(PLACES.qv.scope + '[open]');
    await page.setViewportSize(size);
  } else {
    await safeGoto(page, STORE + '/cart.js');
    await api(page, 'cart/clear.js', {});
    const product = await loadProduct(page, handle);
    await api(page, 'cart/add.js', { items: [{ id: product.variants.find((v) => v.available).id, quantity: 1 }] });
    await safeGoto(page, STORE + '/', { waitUntil: 'load' });
    await scale();
    await page.waitForFunction(() => customElements.get('cart-drawer'));
    await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#CartDrawer-Dialog[open]');
    await rest(page);
    await page.locator('#CartDrawer-Dialog [data-line-edit]').first().focus();
    await page.keyboard.press('Enter');
  }
  await until(page, 'nhóm tùy chọn', isIdle, PLACES[place].scope);
  await page.evaluate(() => document.fonts.ready);
  await rest(page);
};
const mark = (page, scope) => page.evaluate((scope) => { window.qaOld = document.querySelector(scope + ' .variant-options__option'); }, scope);
const swapped = async (page, scope) => { await until(page, 'tùy chọn mới', () => !window.qaOld.isConnected); await until(page, 'hết bận', isIdle, scope); await rest(page); };
const variantOf = (page, place) => page.evaluate(({ scope, idField }) => (idField ? document.querySelector(idField)?.value : document.querySelector(scope + ' [data-line-edit-product]').dataset.variantId), PLACES[place]);
/** The variant the checked labels ask for. */
const wantedOf = async (page, place, product) => {
  const names = await page.evaluate((scope) => Array.from(document.querySelectorAll(scope + ' .variant-options__option input:checked'), (radio) => {
    const label = radio.labels[0].cloneNode(true);
    const parts = label.querySelectorAll('.visually-hidden');
    if (/^\s*\(/.test(parts[parts.length - 1]?.textContent || '')) parts[parts.length - 1].remove();
    return label.textContent.trim();
  }), PLACES[place].scope);
  return { names, id: String(product.variants.find((v) => v.options.every((option, i) => option === names[i]))?.id || '') };
};

/* --- z1 --- */
const measure = (page, scope) => page.evaluate((scope) => {
  const root = document.querySelector(scope);
  const base = root.getBoundingClientRect();
  const top = root.closest('dialog') ? 0 : scrollY;
  const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top + top, r.width, r.height]; };
  return {
    parts: Array.from(root.querySelectorAll('.variant-options__option, .variant-options__option > legend, .variant-options__option label, .variant-options__option > button'), (el) => ({ name: `${el.localName}:${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 24)}`, box: box(el) })),
    wrappers: root.querySelectorAll('.variant-options__choice').length, buttons: root.querySelectorAll('.variant-options__option > button').length, swatches: root.querySelectorAll('.variant-options__label--swatch').length, height: base.height,
  };
}, scope);
const z1 = async (withPage, place, width, handle) => {
  const hits = { html: 0, css: 0 };
  const read = (route) => withPage(width, async (page) => { if (route) await route(page); await open(page, place, handle); return measure(page, PLACES[place].scope); });
  const before = await read((page) => serveOld(page, hits));
  const after = await read(BREAK && ((page) => serveOld(page, hits, (text) => text.replace(/(\.variant-options__choice\s*\{)/g, '$1 padding-inline-end: 1px;'))));
  const deltas = after.parts.map((part, i) => ({ name: part.name, d: before.parts[i] ? Math.max(...part.box.map((v, k) => Math.abs(v - before.parts[i].box[k]))) : Infinity }));
  const max = Math.max(...deltas.map(({ d }) => d));
  report(`${place} ${width} ${handle}`, {
    oldServed: hits.html > 0 && hits.css >= 3 && before.wrappers === 0 && after.wrappers > 0, sameParts: before.parts.length === after.parts.length && before.parts.every((part, i) => part.name === after.parts[i].name), still: max <= LIMIT,
  }, { parts: after.parts.length, swatches: after.swatches, buttons: after.buttons, hits, wrappers: [before.wrappers, after.wrappers], maxDelta: Math.round(max * 1000) / 1000, scopeHeight: [before.height, after.height], moved: deltas.filter(({ d }) => d > LIMIT).slice(0, 5) });
};

/* --- z2 --- */
const seatOf = (page, scope) => page.evaluate(({ scope, RING }) => {
  const radio = document.activeElement;
  if (!radio?.matches(scope + ' input[data-option-input]')) return { name: radio?.id || radio?.localName, lost: true };
  const label = radio.labels[0];
  const r = label.getBoundingClientRect();
  const ring = { top: r.top - RING, bottom: r.bottom + RING, left: r.left - RING, right: r.right + RING };
  const free = { top: 0, left: 0, right: document.documentElement.clientWidth, bottom: innerHeight };
  for (let n = label.parentElement; n && n !== document.body; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
    const b = n.getBoundingClientRect();
    free.top = Math.max(free.top, b.top); free.left = Math.max(free.left, b.left); free.right = Math.min(free.right, b.right); free.bottom = Math.min(free.bottom, b.bottom);
  }
  // fixed and sticky boxes that are painted over the page
  const bars = label.closest('dialog') ? [] : [['header', document.querySelector('.site-header')], ['sticky-buy', document.querySelector('.sticky-buy')]]
    .filter(([, el]) => el && el.checkVisibility({ visibilityProperty: true })).map(([name, el]) => ({ name, r: el.getBoundingClientRect() })).filter(({ r: b }) => b.bottom > 0 && b.top < innerHeight);
  const over = bars.filter(({ r: b }) => b.bottom > ring.top + 0.5 && b.top < ring.bottom - 0.5 && b.right > ring.left && b.left < ring.right).map(({ name }) => name);
  const points = [[0.5, 0.5], [0.05, 0.1], [0.95, 0.1], [0.05, 0.9], [0.95, 0.9]];
  // a transparent box over the label (header row of the quick view dialog) hides nothing: only painted ones count
  const isPainted = (el) => { const s = getComputedStyle(el); return !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || s.backgroundImage !== 'none' || el.matches('img, svg, svg *, video'); };
  const covers = points.map(([x, y]) => {
    const stack = document.elementsFromPoint(r.left + r.width * x, r.top + r.height * y);
    const at = stack.findIndex((hit) => label.contains(hit) || hit === radio);
    return at < 0 ? 'outside' : stack.slice(0, at).filter(isPainted).map((hit) => String(hit.className || hit.localName))[0];
  }).filter(Boolean);
  const short = { top: Math.round((free.top - ring.top) * 10) / 10, bottom: Math.round((ring.bottom - free.bottom) * 10) / 10, side: Math.round(Math.max(free.left - ring.left, ring.right - free.right) * 10) / 10 };
  const style = getComputedStyle(label);
  return { name: label.textContent.replace(/\s+/g, ' ').trim(), y: [Math.round(ring.top), Math.round(ring.bottom)], bars: bars.map(({ name, r: b }) => [name, Math.round(b.top), Math.round(b.bottom)]), short, over, covers, outline: style.outlineStyle !== 'none' ? style.outlineWidth : '', isCut: short.top > 0.5 || short.bottom > 0.5 || short.side > 0.5 || over.length > 0 || covers.length > 0 };
}, { scope, RING });
const walk = async (page, scope, group, key) => {
  const stops = [];
  const count = await page.locator(`${scope} .variant-options__option`).nth(group).locator('input:enabled').count();
  for (let i = 0; i < count - 1; i += 1) {
    await mark(page, scope);
    await page.keyboard.press(key);
    await swapped(page, scope);
    stops.push({ key, group, ...await seatOf(page, scope) });
  }
  return stops;
};
const z2 = async (withPage, place, width, handle) => withPage(width, async (page) => {
  const hits = { html: 0, css: 0 };
  if (OLD) await serveOld(page, hits);
  const { scope } = PLACES[place];
  await open(page, place, handle, { zoom: 2 });
  const stops = [];
  const groups = await page.locator(scope + ' .variant-options__option').count();
  for (let group = groups - 1; group >= 0; group -= 1) {
    const inputs = page.locator(`${scope} .variant-options__option`).nth(group).locator('input:enabled');
    if (await inputs.count() < 2) continue;
    // start on the first value, reached with the keyboard as a customer would
    await page.locator(`${scope} .variant-options__option`).nth(group).locator('input:checked').focus();
    await rest(page);
    stops.push(...await walk(page, scope, group, 'ArrowDown'), ...await walk(page, scope, group, 'ArrowUp'));
  }
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `z2-${browserName}-${place}-${width}-${OLD ? 'old' : 'new'}.png`) });
  const bad = stops.filter((stop) => stop.isCut || stop.lost || !stop.outline);
  report(`${place} ${width} ${handle}${OLD ? ' OLD' : ''}`, { measured: stops.length > 4, ...(OLD ? { oldServed: hits.html > 0 && hits.css > 0 } : {}), focusKept: !stops.some(({ lost }) => lost), whole: !bad.length }, {
    stops: stops.length, cut: bad.length, hidden: bad.filter((stop) => stop.covers?.length === 5).length, bars: [...new Set(stops.flatMap((stop) => stop.bars || []).map(String))].slice(0, 6), ...(OLD ? { hits } : {}), bad: bad.slice(0, 8),
  });
});

/* --- z3 --- */
const focusState = (page) => page.evaluate(() => { const el = document.activeElement; return { id: el.id, checked: el.checked === true }; });
const clickLabel = async (page, id, [x, y]) => {
  await page.evaluate((id) => document.querySelector(`label[for="${id}"]`).scrollIntoView({ block: 'center' }), id);
  await rest(page);
  const box = await page.locator(`label[for="${id}"]`).boundingBox();
  await page.mouse.click(box.x + (x < 0 ? box.width + x : x || box.width / 2), box.y + (y < 0 ? box.height + y : y || box.height / 2));
};
const z3 = async (withPage, place, width, handle) => withPage(width, async (page) => {
  const { scope } = PLACES[place];
  await open(page, place, handle);
  const product = await loadProduct(page, handle);
  const steps = [];
  const check = async (how, id) => {
    const [wanted, variant, focus] = [await wantedOf(page, place, product), await variantOf(page, place), await focusState(page)];
    const isChecked = await page.evaluate((id) => document.getElementById(id).checked, id);
    steps.push({ how, id, names: wanted.names, isChecked, variantOk: wanted.id !== '' && wanted.id === variant, focusOk: focus.id === id && focus.checked, ...(wanted.id === variant ? {} : { wanted: wanted.id, variant }) });
  };
  const freeIds = (group) => page.locator(`${scope} .variant-options__option`).nth(group).locator('input:enabled:not(:checked)').evaluateAll((inputs) => inputs.map(({ id }) => id));
  const groups = await page.locator(scope + ' .variant-options__option').count();
  for (let group = 0; group < groups; group += 1) {
    for (const [how, at] of [['click centre', [0, 0]], ['click top left', [2, 2]], ['click bottom right', [-2, -2]]]) {
      const [id] = await freeIds(group);
      if (!id) continue;
      await mark(page, scope); await clickLabel(page, id, at); await swapped(page, scope); await check(how, id);
    }
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      if (!(await freeIds(group)).length) continue;
      await page.locator(`${scope} .variant-options__option`).nth(group).locator('input:checked').focus();
      await mark(page, scope); await page.keyboard.press(key);
      const { id } = await focusState(page);
      await swapped(page, scope); await check(key, id);
    }
  }
  // sold out: a combination of the product that is not available, reached from its first option
  const target = product.variants.find((v) => !v.available);
  const soldOut = { none: !target };
  if (target) {
    for (let group = 0; group < groups; group += 1) {
      const id = await page.evaluate(({ scope, group, name }) => Array.from(document.querySelectorAll(scope + ' .variant-options__option')[group].querySelectorAll('input')).find((radio) => { const text = radio.labels[0].textContent.trim(); return text === name || text.startsWith(name + ' ('); })?.id, { scope, group, name: target.options[group] });
      const at = await page.evaluate((id) => { const el = document.getElementById(id); return { disabled: el.disabled, checked: el.checked, isSoldOut: el.labels[0].classList.contains('variant-options__label--sold-out') }; }, id);
      if (at.checked) continue;
      const before = await variantOf(page, place);
      if (at.disabled) { await clickLabel(page, id, [0, 0]); await sleep(1500); Object.assign(soldOut, { ...at, clickIgnored: await variantOf(page, place) === before && !await page.evaluate((id) => document.getElementById(id).checked, id) }); break; }
      await mark(page, scope); await clickLabel(page, id, [0, 0]); await swapped(page, scope);
      if (at.isSoldOut) Object.assign(soldOut, { ...at, selected: await variantOf(page, place) === String(target.id), focusOk: (await focusState(page)).id === id });
    }
  }
  const sticky = [];
  if (place === 'pdp') {
    for (const how of ['click', 'Enter']) {
      await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await until(page, 'thanh mua hiện', () => document.querySelector('sticky-buy').hasAttribute('data-visible'));
      await rest(page);
      const button = page.locator('[data-sticky-options]');
      if (how === 'click') await button.click(); else { await button.focus(); await page.keyboard.press('Enter'); }
      await rest(page);
      const seat = await seatOf(page, scope);
      sticky.push({ how, ok: !seat.lost && (await focusState(page)).checked && !seat.short.top.toString().match(/^[1-9]/) && !seat.over.length && !seat.covers.length, name: seat.name, y: seat.y, outline: seat.outline });
    }
  }
  const wantLocked = place === 'qv';
  report(`${place} ${width} ${handle}`, {
    measured: steps.length > 3, variant: steps.every(({ variantOk, isChecked }) => variantOk && isChecked), focus: steps.every(({ focusOk }) => focusOk),
    ...(soldOut.none ? {} : { soldOut: wantLocked ? soldOut.disabled === true && soldOut.clickIgnored === true : soldOut.disabled === false && soldOut.selected === true && soldOut.focusOk === true }),
    ...(place === 'pdp' ? { sticky: sticky.length === 2 && sticky.every(({ ok }) => ok) } : {}),
  }, { steps: steps.length, bad: steps.filter((step) => !step.variantOk || !step.focusOk || !step.isChecked), last: steps[steps.length - 1]?.names, soldOut, sticky });
});

/* --- z4 --- */
const audit = async (page, scope) => {
  const result = await new AxeBuilder({ page }).include(scope).withTags(TAGS).analyze();
  return { rules: result.passes.length, violations: result.violations.flatMap((v) => v.nodes.map((n) => `${v.id} [${v.impact}] ${n.target[0]}`)), incomplete: result.incomplete.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target[0]} ${(n.any[0]?.message || '').slice(0, 60)}`)).slice(0, 4) };
};
const z4 = async (withPage, place, width, handle) => withPage(width, async (page) => {
  const { scope } = PLACES[place];
  const zone = scope + ' .variant-options__option';
  await open(page, place, handle);
  await page.evaluate((zone) => document.querySelectorAll(zone)[document.querySelectorAll(zone).length - 1].scrollIntoView({ block: 'center' }), zone);
  await rest(page);
  const axe = await audit(page, zone);
  const forced = [];
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' });
    const isForced = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
    const groups = await page.locator(zone).count();
    for (let group = 0; group < groups; group += 1) {
      const radio = page.locator(zone).nth(group).locator('input:checked');
      await radio.focus();
      if (await page.locator(zone).nth(group).locator('input:enabled').count() > 1) { await mark(page, scope); await page.keyboard.press('ArrowRight'); await swapped(page, scope); }
      const look = () => radio.evaluate((el) => { const s = getComputedStyle(el.labels[0]); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} offset ${s.outlineOffset}`; });
      const box = await radio.evaluate((el) => { const r = el.labels[0].getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: r.width + 16, height: r.height + 16 }; });
      const on = { look: await look(), png: await page.screenshot({ clip: box }) };
      if (process.env.QA_SHOTS && group === groups - 1) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `z4-forced-${place}-${width}-${handle}-focus.png`) });
      await radio.evaluate((el) => el.blur());
      await rest(page);
      const off = { look: await look(), png: await page.screenshot({ clip: box }) };
      if (process.env.QA_SHOTS && group === groups - 1) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `z4-forced-${place}-${width}-${handle}-rest.png`) });
      forced.push({ group, isForced, on: on.look, off: off.look, differs: !on.png.equals(off.png) });
    }
    await page.emulateMedia({ forcedColors: 'none' });
  }
  await page.evaluate((zone) => { const label = document.querySelector(zone + ' label'); label.removeAttribute('for'); }, zone);
  const control = await audit(page, zone);
  if (!control.violations.length) { toolErrors += 1; console.log('TOOL z4 đối chứng axe không bị bắt'); }
  report(`${place} ${width} ${handle}`, { axe: !axe.violations.length && axe.rules > 3, forced: forced.every(({ isForced, differs, on, off }) => isForced && differs && on !== off) }, { ...axe, controlCaught: control.violations.slice(0, 1), forced });
});

/* --- z5 --- */
const z5 = async (withPage, place, width, handle) => withPage(width, async (page) => {
  const hits = { section: 0, cart: 0 };
  await page.route(/[?&]section_id=cart-line-edit(&|$)/, async (route) => {
    const response = await route.fetch();
    hits.section += 1;
    const isFirst = !/option_values=/.test(route.request().url());
    return route.fulfill({ response, body: (await response.text()).replace('data-selling-plans=""', `data-selling-plans="${isFirst ? PLAN : ''}"`) });
  });
  await page.route(/\/cart\.js(\?|$)/, async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    hits.cart += 1;
    json.items.forEach((item) => { item.selling_plan_allocation = { selling_plan: { id: PLAN } }; });
    return route.fulfill({ response, json });
  });
  await open(page, 'line', handle, { zoom: 2 });
  const read = () => page.evaluate((sheet) => {
    const root = document.querySelector(sheet);
    const status = root.querySelector('[data-line-edit-status]');
    const range = document.createRange(); range.selectNodeContents(status);
    const box = (r) => [Math.round(r.top), Math.round(r.bottom)];
    const body = root.querySelector('.sn-cart-sheet__body');
    return { focus: document.activeElement.id, text: status.textContent, note: box(range.getBoundingClientRect()), save: box(root.querySelector('[data-line-edit-save]').getBoundingClientRect()), body: box(body.getBoundingClientRect()), scroll: [Math.round(body.scrollTop), body.scrollHeight - body.clientHeight], screen: innerHeight };
  }, SHEET);
  const groups = await page.locator(SHEET + ' .variant-options__option').count();
  await page.locator(SHEET + ' .variant-options__option').nth(groups - 1).locator('input:checked').focus();
  await mark(page, SHEET); await page.keyboard.press('ArrowRight'); await swapped(page, SHEET);
  const afterArrow = await read();
  let atSave = null;
  for (let i = 0; i < 8 && !/-Save$/.test(atSave?.focus || ''); i += 1) { await page.keyboard.press('Tab'); await rest(page); atSave = await read(); }
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `z5-${browserName}-${width}.png`) });
  const isSeen = ({ note, body, screen }) => note[1] > note[0] && note[0] >= body[0] && note[1] <= Math.min(body[1], screen) + 0.5;
  report(`${width} ${handle}`, { faked: hits.section > 1 && hits.cart > 0 && !!afterArrow.text, onSave: /-Save$/.test(atSave.focus), noteSeenAtSave: isSeen(atSave) }, { hits, noteSeenAfterArrow: isSeen(afterArrow), afterArrow, atSave });
});

/* --- run --- */
const MODES = {
  z1: { run: z1, height: (width) => (width < 768 ? 667 : 900), products: ['qa-ten-sizes', 'qa-stock-states', 'strappy-back-midi-dress'] },
  z2: { run: z2, height: (width) => (width < 768 ? 667 : 900), products: ['qa-ten-sizes'] },
  z3: { run: z3, height: (width) => (width < 768 ? 667 : 900), products: ['qa-ten-sizes'] },
  z4: { run: z4, height: (width) => (width < 768 ? 667 : 900), products: ['qa-ten-sizes'] },
  z5: { run: z5, height: () => 667, products: ['qa-ten-sizes'], places: ['line'], widths: '375' },
};
let blocked = null;
const main = async () => {
  const job = MODES[mode];
  if (!job) throw new Error('dùng: node qa/variant-options-focus.cjs z1|z2|z3|z4|z5 [--browser] [--width] [--place] [--product]');
  const withPage = async (width, run) => {
    const { browser, page } = await openPreview({ path: '/cart.js', browserName, viewport: { width, height: job.height(width) } });
    page.setDefaultTimeout(20000);
    page.on('response', (res) => { if (res.url().startsWith(STORE) && res.status() === 429) { try { check429(429, res.url()); } catch (error) { blocked = error; } } });
    try {
      return await run(page);
    } catch (error) {
      if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `tool-${mode}-${browserName}-${width}.png`) }).catch(() => {});
      throw error;
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      if (!blocked) { await safeGoto(page, STORE + '/cart.js').catch(() => {}); await api(page, 'cart/clear.js', {}).catch(() => {}); }
      await browser.close();
    }
  };
  const products = flag('product', '') ? flag('product').split(',') : job.products;
  const places = job.places || flag('place', 'pdp,qv,line').split(',');
  for (const width of flag('width', job.widths || '375,1440').split(',').map(Number)) {
    for (const place of places) {
      for (const handle of products) {
        try {
          await job.run(withPage, place, width, handle);
        } catch (error) {
          if (blocked || /BLOCKED_429|password/i.test(error.message)) throw blocked || error;
          toolErrors += 1;
          console.log(`TOOL ${mode} ${browserName} ${place} ${width} ${handle}: ${error.message.split('\n').slice(0, 2).join(' / ')} ${(error.stack.match(/focus\.cjs:\d+/g) || []).slice(0, 3)}`);
        }
      }
    }
  }
  console.log(`done failed=${failed} toolErrors=${toolErrors}`);
  process.exit(toolErrors ? 2 : failed ? 1 : 0);
};
main().catch((error) => { console.error(error.message); process.exit(2); });
