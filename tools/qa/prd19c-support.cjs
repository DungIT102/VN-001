/**
 * prd19c-support.cjs: PRD-19c (hỗ trợ mua), các AC "M <ca>" trong docs/tasks/product-page-plus-c.md.
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 STORE_PASSWORD=... node qa/prd19c-support.cjs <ca>
 *   base <thư-mục>          lưu mốc: vùng info, picker, buy, danh sách con của .main-product__info, quick view 5 sản phẩm QV
 *   base compare <thư-mục>  so mốc (T01a-N6, T01b-N3); biến thể hết hàng: buy chỉ in INFO
 *   select                  T01a-N1
 *   notify <thư-mục-mốc>    T01a-N2 (Foff cần templates/product.qa-support-off.json: F0 + show_notify tắt)
 *   posted                  T01a-N3
 *   blocks                  T01b-N1
 *   layout                  T02-N1 (số đo; so ảnh d1, c2 do design-fidelity-qa)
 *   shift                   T02-P1
 *   share                   T03-N1 (giả lập navigator.share / clipboard)
 *   pickup                  T03-N2 (giả nội dung phản hồi section_id); in thêm INFO dòng pickup thật cho T03-N3
 * Script KHÔNG bao giờ gửi POST /contact (bị chặn ở context).
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi môi trường/script.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, guardRequest, check429, STORE } = require('./preview.cjs');

const [, , CASE, ...ARGS] = process.argv;
const QN = 'qa-support';
const F = 'qa-support';
const F0 = 'qa-support-none';
const FOFF = 'qa-support-off';
const QV = ['qa-stock-states', 'qa-ten-sizes', 'qa-missing-combo', 'qa-sold-out', 'strappy-back-midi-dress'];
const ID = {
  'Black/S': '68911912616232',
  'Black/M': '68911912649000',
  'Red/S': '68911912681768',
  'Red/M': '68911912714536',
  'Red/L': '68911912747304'
};
const INFO_COL = '.main-product__info';
const BUY = '.main-product [data-product-region="buy"]';
const PICKER = '.main-product [data-product-region="picker"]';
const PICKUP = '.main-product [data-product-region="pickup"]';

let failed = 0;
const check = (name, isOk, measured, limit) => {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${name} | đo: ${JSON.stringify(measured)} | ngưỡng: ${limit}`);
};
const info = (name, value) => console.log(`INFO ${name} | ${JSON.stringify(value)}`);
const near = (a, b, tolerance) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tolerance;
const hasTemplate = (view) => fs.existsSync(path.join(__dirname, '..', '..', 'templates', `product.${view}.json`));

let session = null;
const pageErrors = [];

async function start(width = 1440, height = 900) {
  session = await openPreview({ path: `/products/${QN}?view=${F0}`, viewport: { width, height }, noPopup: true });
  // Chốt an toàn: không request POST /contact nào được rời trình duyệt
  await session.context.route(/\/contact([?#/]|$)/, (route) => (route.request().method() === 'POST' ? route.abort() : route.fallback()));
  session.page.on('pageerror', (e) => pageErrors.push('pageerror: ' + e.message));
  // Kèm địa chỉ nguồn để phân biệt lỗi của theme (/assets/, trang) với script nền tảng Shopify
  session.page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console.error: ${m.text().slice(0, 160)} @ ${m.location().url.slice(0, 140)}`); });
  return session.page;
}
const stop = async () => {
  if (session) await session.browser.close();
  session = null;
};

async function go(page, url) {
  const res = await safeGoto(page, `${STORE}${url}`, { waitUntil: 'load' });
  if (!res || res.status() !== 200 || page.url().includes('/password')) throw new Error(`ENV: ${url} trả ${res && res.status()} ${page.url()}`);
  await page.addStyleTag({ content: '#shopify-pc__banner, #shopify-pc__prefs { display: none !important; }' });
  await page.locator('.main-product').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}
const openVariant = (page, key, view = F0, extra = '', handle = QN) => go(page, `/products/${handle}?view=${view}${key ? '&variant=' + ID[key] : ''}${extra}`);

// Ô radio theo vị trí option (1 màu, 2 size) và chữ nhãn (bỏ "(Sold out)")
const radioState = (page, position, value) => page.evaluate(([picker, p, v]) => {
  const input = [...document.querySelectorAll(`${picker} input[type=radio][name="option-${p}"]`)].find((r) => r.labels[0].textContent.replace(/\(.*\)/s, '').trim() === v);
  if (!input) return null;
  const label = input.labels[0];
  return {
    id: input.id,
    value: input.value,
    disabled: input.disabled,
    checked: input.checked,
    soldOut: label.classList.contains('variant-options__label--sold-out'),
    lineThrough: getComputedStyle(label).textDecorationLine.includes('line-through'),
    text: label.textContent.replace(/\s+/g, ' ').trim()
  };
}, [PICKER, position, value]);

const waitVariant = async (page, variantId) => {
  await page.waitForFunction(([picker, id]) => {
    const p = document.querySelector(picker);
    return p && p.dataset.variantId === id && !document.querySelector('.main-product [aria-busy="true"]');
  }, [PICKER, variantId], { timeout: 15000 });
  await settle(page);
};

// Bấm một ô (không cuộn) rồi chờ vùng picker được thay. Trả false nếu ô không có hoặc disabled
async function pick(page, position, value, key) {
  const radio = await radioState(page, position, value);
  if (!radio || radio.disabled) return false;
  await page.evaluate((id) => document.getElementById(id).labels[0].click(), radio.id);
  await waitVariant(page, ID[key]);
  return true;
}

/* ---------- base ---------- */

async function fetchHtml(page, url) {
  await guardRequest(`${STORE}${url}`);
  const res = await page.evaluate(async (u) => {
    const r = await fetch(u);
    return { status: r.status, url: r.url, text: await r.text() };
  }, url);
  check429(res.status, `${STORE}${url}`);
  if (res.status !== 200 || res.url.includes('/password')) throw new Error(`ENV: ${url} trả ${res.status} ${res.url}`);
  return res.text;
}

const normalize = (html) => html
  .replace(/template--\d+__/g, 'template--ID__')
  .replace(/\.(js|css)\?v=\d+/g, '.$1?v=V')
  .replace(/\s+/g, ' ')
  .replace(/ ?([<>]) ?/g, '$1')
  .replace(/></g, '>\n<')
  .trim();

async function pageParts(page, url) {
  const html = await fetchHtml(page, url);
  const parts = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    const column = doc.querySelector('.main-product__info');
    const region = (name) => doc.querySelector(`.main-product [data-product-region="${name}"]`);
    return {
      // mỗi khối _product-* là một vùng info, nối theo thứ tự tài liệu
      info: [...doc.querySelectorAll('.main-product [data-product-region="info"]')].map((el) => el.outerHTML).join('\n'),
      picker: region('picker') && region('picker').outerHTML,
      buy: region('buy') && region('buy').outerHTML,
      children: column && [...column.children].map((c) => `${c.tagName.toLowerCase()}.${c.getAttribute('class') || ''}[${c.getAttribute('data-product-region') || ''}]>${(c.firstElementChild && c.firstElementChild.getAttribute('class')) || ''}`).join('\n')
    };
  }, html);
  const missing = Object.keys(parts).filter((k) => !parts[k]);
  if (missing.length) throw new Error(`ENV: ${url} thiếu ${missing.join(', ')}`);
  return { info: normalize(parts.info), picker: normalize(parts.picker), buy: normalize(parts.buy), children: parts.children };
}

const BASE_PAGES = () => [
  ['qn-black-s', `/products/${QN}?view=${F0}&variant=${ID['Black/S']}`],
  ['qn-red-s', `/products/${QN}?view=${F0}&variant=${ID['Red/S']}`],
  ['qa-stock-states', '/products/qa-stock-states'],
  ['qa-sold-out', '/products/qa-sold-out'],
  ['strappy', '/products/strappy-back-midi-dress']
];

async function quickViewHtml(page, handle) {
  const html = await fetchHtml(page, `/products/${handle}?section_id=quick-view`);
  if (!html.includes('data-quick-view-content')) throw new Error(`ENV: ${handle} quick view không có data-quick-view-content`);
  return normalize(html);
}

const firstDiff = (before, now) => {
  const a = before.split('\n');
  const b = now.split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) return { dòng: i, mốc: (a[i] || '').slice(0, 160), nay: (b[i] || '').slice(0, 160) };
  }
  return null;
};
const readBase = (file) => {
  if (!fs.existsSync(file)) throw new Error('ENV: thiếu mốc ' + file);
  return fs.readFileSync(file, 'utf8');
};
const withoutDisabled = (html) => html.replace(/(<input\b[^>]*?) disabled(="[^"]*")?(?=[ >])/g, '$1').replace(/ >/g, '>');

async function runBase() {
  const isCompare = ARGS[0] === 'compare';
  const dir = isCompare ? ARGS[1] : ARGS[0];
  if (!dir) throw new Error('ENV: base <thư-mục> | base compare <thư-mục>');
  fs.mkdirSync(dir, { recursive: true });
  const page = await start();
  let diffs = 0;
  const compare = (name, before, now) => {
    const diff = firstDiff(before, now);
    if (diff) diffs++;
    check(name, !diff, diff || { dòng: now.split('\n').length }, '0 khác');
  };
  for (const [key, url] of BASE_PAGES()) {
    const parts = await pageParts(page, url);
    for (const [kind, now] of Object.entries(parts)) {
      const file = path.join(dir, `${kind}-${key}.html`);
      if (!isCompare) {
        fs.writeFileSync(file, now);
        continue;
      }
      const before = readBase(file);
      const name = `base ${key} ${kind}`;
      const isSoldOut = readBase(path.join(dir, `buy-${key}.html`)).includes('product-form__submit--sold-out');
      if (kind === 'buy' && isSoldOut) info(`${name} (hết hàng, không tính)`, firstDiff(before, now) || '0 khác');
      else if (kind === 'picker') {
        compare(`${name} (bỏ qua thuộc tính disabled)`, withoutDisabled(before), withoutDisabled(now));
        if (before !== now) info(`${name} disabled mốc/nay`, [before, now].map((h) => (h.match(/<input\b[^>]* disabled/g) || []).length));
      } else compare(name, before, now);
    }
    if (!isCompare) info('đã lưu', { key, url });
  }
  for (const handle of QV) {
    const now = await quickViewHtml(page, handle);
    const file = path.join(dir, `quickview-${handle}.html`);
    if (isCompare) compare(`base quick view ${handle}`, readBase(file), now);
    else {
      fs.writeFileSync(file, now);
      info('đã lưu', { file, bytes: now.length });
    }
  }
  if (isCompare) info('tổng số chỗ khác', diffs);
}

/* ---------- select ---------- */

async function dropTruncated(page, handle, radios, wrong) {
  for (const cell of wrong.filter((w) => w.want && !w.disabled).slice(0, 10)) {
    const ids = radios.filter((r) => r.checked && r.position !== cell.option).concat([{ position: cell.option, id: cell.id }]).sort((a, b) => a.position - b.position).map((r) => r.id);
    const html = await fetchHtml(page, `/products/${handle}?view=${F0}&option_values=${ids.join(',')}`);
    const variantId = await page.evaluate(([s, picker]) => new DOMParser().parseFromString(s, 'text/html').querySelector(picker).dataset.variantId, [html, PICKER]);
    info(`select ${handle} ${cell.value}: biến thể ngoài 250 của .js`, variantId || 'không có');
    if (variantId) wrong.splice(wrong.indexOf(cell), 1);
  }
}

// Quy tắc "Làm (1)": disabled khi value.available = false (xét từ trên xuống) VÀ không có biến thể với các option đang chọn
async function checkDisabledRule(page, handle, variantId) {
  await go(page, `/products/${handle}?view=${F0}${variantId ? '&variant=' + variantId : ''}`);
  const data = await page.evaluate(async ([h, picker]) => {
    const product = await (await fetch(`/products/${h}.js`)).json();
    const radios = [...document.querySelectorAll(`${picker} input[type=radio]`)].map((r) => ({
      position: Number(r.name.replace('option-', '')),
      value: r.labels[0].textContent.replace(/\(.*\)/s, '').trim(),
      checked: r.checked,
      disabled: r.disabled
    }));
    const inputs = [...document.querySelectorAll(`${picker} input[type=radio]`)];
    radios.forEach((r, i) => (r.id = inputs[i].value));
    return { variants: product.variants.map((v) => ({ options: v.options, available: v.available })), radios };
  }, [handle, PICKER]);
  const selected = [];
  data.radios.forEach((r) => { if (r.checked) selected[r.position - 1] = r.value; });
  const wrong = [];
  data.radios.forEach((r) => {
    const i = r.position - 1;
    const isAvailable = data.variants.some((v) => v.available && v.options[i] === r.value && selected.slice(0, i).every((s, k) => v.options[k] === s));
    const hasVariant = data.variants.some((v) => v.options.every((o, k) => o === (k === i ? r.value : selected[k])));
    const want = !isAvailable && !hasVariant;
    if (want !== r.disabled) wrong.push({ option: r.position, value: r.value, id: r.id, disabled: r.disabled, want });
  });
  // .js cat o 250 bien the: o nghi sai vi "khong co bien the" phai hoi lai may chu bang option_values
  if (data.variants.length >= 250) await dropTruncated(page, handle, data.radios, wrong);
  info(`select ${handle}`, { biếnThểTrongJs: data.variants.length, ô: data.radios.length, đangChọn: selected });
  check(`select ${handle} disabled đúng quy tắc`, data.radios.length > 0 && !wrong.length, wrong.length ? { sai: wrong.length, mẫu: wrong.slice(0, 5) } : { ô: data.radios.length }, '0 ô sai');
}

async function runSelect() {
  const page = await start();
  await openVariant(page, 'Black/S');
  const m = await radioState(page, 2, 'M');
  const l = await radioState(page, 2, 'L');
  const red = await radioState(page, 1, 'Red');
  if (!m || !l || !red) throw new Error('ENV: qa-support thiếu ô M, L hoặc Red');
  check('select ô M bấm được, gạch, "(Sold out)"', !m.disabled && m.soldOut && m.lineThrough && /\(Sold out\)/.test(m.text), m, 'enabled + --sold-out + line-through');
  check('select ô L disabled', l.disabled, l, 'disabled (Black/L không tồn tại)');
  check('select ô Red bấm được', !red.disabled, red, 'enabled');
  if (m.disabled) check('select bấm M', false, 'ô M đang disabled, chưa bấm được', 'đổi sang Black/M');
  else {
    await page.evaluate(() => { window.__qaNoReload = true; });
    await page.locator(`${PICKER} label[for="${m.id}"]`).click({ timeout: 5000 });
    const isSwapped = await waitVariant(page, ID['Black/M']).then(() => true, () => false);
    const got = await page.evaluate((id) => ({ url: location.href, sameDocument: window.__qaNoReload === true, focus: document.activeElement && document.activeElement.id, want: id }), m.id);
    check('select bấm M', isSwapped && new URL(got.url).searchParams.get('variant') === ID['Black/M'] && got.sameDocument && got.focus === m.id, { isSwapped, ...got }, 'URL variant=Black/M, 0 lần tải trang, focus ở ô M');
  }
  for (const handle of ['qa-three-options', 'qa-over-250']) await checkDisabledRule(page, handle);
}

/* ---------- notify ---------- */

const readBuy = (page) => page.evaluate((buy) => {
  const root = document.querySelector(buy);
  if (!root) return null;
  const buttons = [...root.querySelectorAll('button, summary')];
  return {
    notify: buttons.filter((b) => b.textContent.replace(/\s+/g, ' ').trim() === 'Notify me').length,
    // FIX-51: the buying form stays in the page, hidden, while Notify me replaces it
    quantity: Array.from(root.querySelectorAll('[data-quantity-field]')).filter((field) => !field.closest('[hidden]')).length,
    add: root.querySelectorAll('button[name="add"]:not(.product-form__submit--sold-out)').length,
    wallet: root.querySelectorAll('.product-form__payment').length,
    soldOut: root.querySelectorAll('.product-form__submit--sold-out').length
  };
}, BUY);

async function runNotify() {
  const page = await start();
  const checkOut = async (name) => {
    const got = await readBuy(page);
    check(name, !!got && got.notify === 1 && got.quantity === 0 && got.add === 0 && got.wallet === 0, got || 'thiếu vùng buy', '1 Notify me, 0 số lượng, 0 Add to cart, 0 ví');
  };
  await openVariant(page, 'Black/M');
  await checkOut('notify Black/M');
  await openVariant(page, 'Red/S');
  await checkOut('notify Red/S');
  await go(page, `/products/qa-sold-out?view=${F0}`);
  await checkOut('notify qa-sold-out');
  await openVariant(page, 'Black/S');
  const inStock = await readBuy(page);
  check('notify Black/S (còn hàng)', !!inStock && inStock.notify === 0 && inStock.quantity === 1 && inStock.add === 1 && inStock.wallet >= 1, inStock, '0 Notify me, 1 số lượng, 1 Add to cart, có ví');
  const black = await radioState(page, 1, 'Black');
  const large = await radioState(page, 2, 'L');
  if (!black || !large) throw new Error('ENV: thiếu giá trị Black/L');
  await go(page, `/products/${QN}?view=${F0}&option_values=${black.value},${large.value}`);
  const variantId = await page.evaluate((picker) => document.querySelector(picker).dataset.variantId, PICKER);
  if (variantId) throw new Error('ENV: Black/L vẫn ra biến thể ' + variantId);
  const none = await readBuy(page);
  check('notify Black/L (không tồn tại)', !!none && none.notify === 0 && none.soldOut === 1 && none.add === 0, none, 'chỉ nút Sold out');

  const dir = ARGS[0];
  if (!hasTemplate(FOFF)) return check('notify Foff Red/S', false, `thiếu templates/product.${FOFF}.json`, '0 Notify me, buy bằng mốc');
  await openVariant(page, 'Red/S', FOFF);
  const off = await readBuy(page);
  check('notify Foff Red/S 0 Notify me', !!off && off.notify === 0, off, '0');
  if (!dir) return check('notify Foff Red/S buy bằng mốc', false, 'chưa truyền thư mục mốc (notify <thư-mục>)', '0 khác');
  const parts = await pageParts(page, `/products/${QN}?view=${FOFF}&variant=${ID['Red/S']}`);
  // data-sold-out: dấu hiệu cho main-product.js (T01a vòng 1), không phải thay đổi giao diện
  const diff = firstDiff(readBase(path.join(dir, 'buy-qn-red-s.html')), parts.buy.replace(/\s*data-sold-out(="")?/g, ''));
  check('notify Foff Red/S buy bằng mốc', !diff, diff || '0 khác', '0 khác');
}

/* ---------- posted ---------- */

async function readPosted(page, query, key = 'Red/S') {
  await openVariant(page, key, F0, query);
  const live = await page.evaluate((column) => {
    const boxes = [...document.querySelectorAll(`${column} .notify-form`)];
    const box = boxes[0];
    const result = [...document.querySelectorAll(`${column} .notify-form__success`)];
    const page = { success: result.length, contactForms: document.querySelectorAll(`${column} form[action*="/contact"]`).length, focused: result.includes(document.activeElement), add: document.querySelectorAll(`${column} [name="add"]:not([disabled])`).length };
    if (!box) return { count: 0, ...page };
    const details = box.matches('details') ? box : box.querySelector('details') || box.closest('details');
    return {
      count: boxes.length,
      open: !!details && details.open,
      ...page,
      forms: box.querySelectorAll('form').length + (box.matches('form') ? 1 : 0)
    };
  }, INFO_COL);
  // Popup bị gỡ khỏi DOM (QA_NO_POPUP) nên đọc HTML máy chủ
  const source = await fetchHtml(page, `/products/${QN}?view=${F0}&variant=${ID[key]}${query}`);
  const others = await page.evaluate((s) => {
    const doc = new DOMParser().parseFromString(s, 'text/html');
    return { newsletterForms: doc.querySelectorAll('form.newsletter-form').length, newsletterSuccess: doc.querySelectorAll('.newsletter-form__success').length };
  }, source);
  return { ...live, ...others };
}

async function runPosted() {
  const page = await start();
  // Shopify đưa về trang KHÔNG kèm variant: kết quả phải hiện cả khi biến thể đang mở còn hàng
  for (const key of ['Red/S', 'Black/S']) {
    const got = await readPosted(page, '&contact_posted=true', key);
    check(`posted ?contact_posted=true ${key}`, got.count === 0 && got.success === 1 && got.contactForms === 0 && got.focused && got.add === (key === 'Black/S' ? 1 : 0), got, '1 khung thành công có focus, 0 form contact, 0 details; Black/S còn Add to cart');
    check(`posted footer/popup không thành công ${key}`, got.newsletterSuccess === 0, got, '0 .newsletter-form__success');
  }
  const customer = await readPosted(page, '&customer_posted=true');
  if (!customer.count) check('posted ?customer_posted=true', false, 'thiếu .notify-form', 'details đóng, có form');
  else check('posted ?customer_posted=true', !customer.open && customer.success === 0 && customer.forms === 1, customer, 'details đóng, có form');
}

/* ---------- blocks ---------- */

async function runBlocks() {
  const page = await start();
  await openVariant(page, 'Black/S', F);
  const got = await page.evaluate((column) => {
    const children = [...document.querySelector(column).children].filter((c) => !['SCRIPT', 'STYLE'].includes(c.tagName));
    const has = (el, selector) => el.matches(selector) || !!el.querySelector(selector);
    const buy = children.findIndex((c) => has(c, '[data-product-region="buy"]'));
    const after = children.slice(buy + 1).map((el) => {
      if (has(el, 'product-share')) return { type: 'share' };
      if (has(el, '[data-product-region="pickup"]')) return { type: 'pickup' };
      if (has(el, '.product-perks__item')) return { type: 'perks', items: el.querySelectorAll('.product-perks__item').length };
      if (has(el, '.product-accordion__summary')) {
        const details = el.matches('details') ? el : el.querySelector('details');
        return { type: 'accordion', open: !!details && details.open };
      }
      return { type: '?' + el.tagName.toLowerCase() + '.' + el.className };
    });
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    return { buy, after, duplicates: ids.filter((id, i) => ids.indexOf(id) !== i) };
  }, INFO_COL);
  if (got.buy < 0) throw new Error('ENV: thiếu vùng buy');
  const order = got.after.map((b) => b.type).join();
  const want = 'share,pickup,perks,accordion,accordion,accordion,accordion';
  check('blocks thứ tự sau nút mua', order === want, got.after.length ? order : 'thiếu: 0 phần tử sau nút mua (F chưa có block)', want);
  const perks = got.after.find((b) => b.type === 'perks');
  check('blocks Perks 2 ô', !!perks && perks.items === 2, perks || 'thiếu .product-perks__item', '2');
  const open = got.after.filter((b) => b.type === 'accordion').map((b) => b.open);
  check('blocks chỉ mục 1 mở', open.join() === 'true,false,false,false', open.length ? open : 'thiếu .product-accordion__summary', '4 mục, chỉ mục 1 mở');
  check('blocks 0 id trùng', !got.duplicates.length, got.duplicates.slice(0, 5), '0');
}

/* ---------- layout ---------- */

async function runLayout() {
  const page = await start();
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    await openVariant(page, 'Black/S', F);
    const addHeight = await page.evaluate((buy) => document.querySelector(`${buy} button[name="add"]`)?.getBoundingClientRect().height, BUY);
    if (!addHeight) throw new Error('ENV: Black/S không có nút Add to cart');
    await openVariant(page, 'Red/S', F);
    const toggle = page.locator(`${BUY} .notify-form__toggle`);
    if ((await toggle.count()) !== 1) {
      check(`layout ${width}`, false, 'thiếu .notify-form__toggle', '1 nút Notify me');
      continue;
    }
    const size = await page.evaluate((column) => {
      const el = document.querySelector(column);
      const style = getComputedStyle(el);
      const button = el.querySelector('.notify-form__toggle').getBoundingClientRect();
      return { column: el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), width: button.width, height: button.height };
    }, INFO_COL);
    check(`layout ${width} rộng bằng cột`, near(size.width, size.column, 1), size, 'lệch <= 1px');
    check(`layout ${width} cao bằng Add to cart`, near(size.height, addHeight, 1), { notify: size.height, add: addHeight }, 'lệch <= 1px');
    await toggle.click({ timeout: 5000 });
    await settle(page, BUY);
    const opened = await page.evaluate((buy) => {
      const root = document.querySelector(buy);
      const parts = ['.notify-form__toggle', '.notify-form__intro', '.notify-form__label', '.notify-form__input', '.notify-form__submit']
        .map((s) => ({ name: s, box: root.querySelector(s)?.getBoundingClientRect() }));
      const missing = parts.filter((p) => !p.box || !p.box.height).map((p) => p.name);
      const hits = [];
      parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
        if (a.box && b.box && a.box.left < b.box.right - 0.5 && a.box.right > b.box.left + 0.5 && a.box.top < b.box.bottom - 0.5 && a.box.bottom > b.box.top + 0.5) hits.push(a.name + ' x ' + b.name);
      }));
      const bottom = parts[0].box && parts[0].box.bottom;
      const above = parts.slice(1).filter((p) => p.box && p.box.top < bottom - 0.5).map((p) => p.name);
      return { missing, hits, above };
    }, BUY);
    check(`layout ${width} mở: ô email, Send nằm dưới, 0 giao`, !opened.missing.length && !opened.hits.length && !opened.above.length, opened, '0 thiếu, 0 giao, 0 phần nằm trên nút');
  }
}

/* ---------- shift ---------- */

async function runShift() {
  const page = await start();
  await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort());
  const STEPS = [[2, 'M', 'Black/M'], [2, 'S', 'Black/S'], [1, 'Red', 'Red/S'], [2, 'M', 'Red/M']];
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    await openVariant(page, 'Black/S', F);
    await page.evaluate((picker) => document.querySelector(picker).scrollIntoView({ block: 'center', behavior: 'instant' }), PICKER);
    await settle(page);
    await page.evaluate(() => {
      window.__shifts = [];
      window.__collect = (entries) => entries.forEach((e) => {
        const isInside = e.sources.some((s) => {
          const node = s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement);
          return !s.node || (node && node.closest('.main-product'));
        });
        if (isInside) window.__shifts.push(e.value);
      });
      window.__observer = new PerformanceObserver((list) => window.__collect(list.getEntries()));
      window.__observer.observe({ type: 'layout-shift' });
    });
    for (const [position, value, key] of STEPS) {
      await page.evaluate(() => { window.__observer.takeRecords(); window.__shifts = []; });
      if (!(await pick(page, position, value, key))) {
        check(`shift ${width} -> ${key}`, false, `ô ${value} thiếu hoặc disabled, chưa đổi được`, 'đổi được và shift <= 0,1');
        break;
      }
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const sum = await page.evaluate(() => { window.__collect(window.__observer.takeRecords()); return window.__shifts.reduce((a, b) => a + b, 0); });
      check(`shift ${width} -> ${key}`, sum <= 0.1, { layoutShift: sum }, 'tổng <= 0,1');
    }
  }
}

/* ---------- share ---------- */

const mockShare = () => {
  if (window !== window.top) return; // iframe sandbox cua pixel khong doc duoc sessionStorage
  const mode = sessionStorage.getItem('qa-share-mode');
  if (!mode) return;
  window.__qaShare = { shared: [], copied: [] };
  const share = async (data) => {
    window.__qaShare.shared.push(data.url);
    if (mode === 'abort') throw new DOMException('closed', 'AbortError');
  };
  Object.defineProperty(navigator, 'share', { configurable: true, value: mode === 'native' || mode === 'abort' ? share : undefined });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text) => {
        if (mode === 'fail') throw new DOMException('denied', 'NotAllowedError');
        window.__qaShare.copied.push(text);
      }
    }
  });
};

async function runShare() {
  const page = await start();
  await page.addInitScript(mockShare);
  const open = async (mode) => {
    await page.evaluate((m) => sessionStorage.setItem('qa-share-mode', m), mode);
    await openVariant(page, 'Black/S', F, '&contact_posted=true');
    await page.waitForFunction(() => !document.querySelector('product-share') || customElements.get('product-share'), null, { timeout: 8000 }).catch(() => {});
    return (await page.locator(`${INFO_COL} product-share .product-share__button`).count()) === 1;
  };
  const click = async () => {
    await page.locator(`${INFO_COL} .product-share__button`).click({ timeout: 5000 });
    await page.waitForTimeout(600); // promise của share/clipboard đã giả lập: chỉ chờ microtask và chữ thông báo
    return page.evaluate(() => {
      const status = document.querySelector('.main-product__info [data-share-status]');
      return { ...window.__qaShare, status: status ? status.textContent.trim() : null, copiedText: status && status.dataset.copied, failedText: status && status.dataset.failed };
    });
  };
  const urlOf = (key) => new RegExp(`^https?://[^/?#]+/products/${QN}\\?variant=${ID[key]}$`);

  if (!(await open('native'))) return check('share', false, 'thiếu product-share .product-share__button (F chưa có block Share)', '1 nút');
  let got = await click();
  check('share có navigator.share', got.shared.length === 1 && urlOf('Black/S').test(got.shared[0]) && !got.copied.length, got, '1 lần, URL chỉ có variant=Black/S');
  if (await pick(page, 2, 'M', 'Black/M')) {
    got = await click();
    check('share sau đổi Black/M', got.shared.length === 2 && urlOf('Black/M').test(got.shared[1]), got.shared, 'URL variant=Black/M');
  } else check('share sau đổi Black/M', false, 'ô M thiếu hoặc disabled', 'URL variant=Black/M');
  await open('abort');
  got = await click();
  check('share AbortError', got.shared.length === 1 && !got.copied.length && got.status === '', got, '0 sao chép, 0 thông báo');
  await open('copy');
  got = await click();
  check('share không có API -> clipboard', got.copied.length === 1 && urlOf('Black/S').test(got.copied[0]) && got.status === 'Link copied', got, 'clipboard đúng URL, "Link copied"');
  await open('fail');
  got = await click();
  check('share clipboard lỗi', !!got.failedText && got.status === got.failedText, got, 'status = data-failed');
}

/* ---------- pickup ---------- */

// Bọc fetch: sửa vùng pickup trong phản hồi section_id theo window.__qaPickup = { texts: [...] | null (bỏ vùng) }
const mockPickup = () => {
  const original = window.fetch;
  window.fetch = async (input, options) => {
    const response = await original(input, options);
    const plan = window.__qaPickup;
    if (!plan || !String(input && input.url ? input.url : input).includes('section_id=')) return response;
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const regions = [...doc.querySelectorAll('[data-product-region="pickup"]')];
    if (plan.texts === null) regions.forEach((r) => r.remove());
    else if (regions.length) {
      let last = regions[regions.length - 1];
      while (regions.length < plan.texts.length) {
        const copy = last.cloneNode(true);
        last.after(copy);
        regions.push(copy);
        last = copy;
      }
      regions.forEach((r, i) => {
        r.textContent = '';
        if (plan.texts[i]) r.appendChild(doc.createElement('p')).textContent = plan.texts[i];
      });
    }
    window.__qaPatched = (window.__qaPatched || 0) + 1;
    return new Response(doc.documentElement.outerHTML, { status: response.status, headers: { 'content-type': 'text/html' } });
  };
};

const readPickup = (page) => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.textContent.replace(/\s+/g, ' ').trim()), PICKUP);

// Vùng phải được thay khi đổi biến thể. Đánh dấu node cũ TRƯỚC, so SAU: 0 vùng, bớt vùng hay còn giữ dù chỉ một node cũ đều là lỗi
const SWAPPED_REGIONS = ['info', 'picker', 'buy'];
const readRegions = (page, isMarking) => page.evaluate(([names, mark]) => names.map((name) => {
  const regions = [...document.querySelectorAll(`.main-product [data-product-region="${name}"]`)];
  if (mark) regions.forEach((region) => { region.__qaOld = true; });
  return { name, count: regions.length, kept: regions.filter((region) => region.__qaOld).length };
}), [SWAPPED_REGIONS, isMarking]);
const markRegions = (page) => readRegions(page, true);
const brokenRegions = async (page, before) => (await readRegions(page, false))
  .map((now, index) => ({ name: now.name, before: before[index].count, after: now.count, kept: now.kept }))
  .filter((region) => !region.before || region.after < region.before || region.kept);

async function runPickup() {
  const page = await start();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });

  // T03-N3 (tham khảo): dòng thật khi mở thẳng và khi bấm
  for (const key of ['Black/S', 'Black/M']) {
    await openVariant(page, key, F);
    info(`pickup thật, mở thẳng ${key}`, await readPickup(page));
  }
  await openVariant(page, 'Black/S', F);
  if (await pick(page, 2, 'M', 'Black/M')) info('pickup thật, bấm Black/M', await readPickup(page));
  if (await pick(page, 2, 'S', 'Black/S')) info('pickup thật, bấm lại Black/S', await readPickup(page));

  await page.addInitScript(mockPickup);
  const change = async (color) => {
    if (!(await pick(page, 1, color, `${color}/S`))) throw new Error(`ENV: không bấm được ${color}`);
  };
  for (const blocks of [1, 2]) {
    await openVariant(page, 'Black/S', F);
    const real = (await readPickup(page)).length;
    if (!real) {
      check(`pickup ${blocks} block`, false, 'thiếu [data-product-region="pickup"] (F chưa có block Pickup)', `${blocks} vùng`);
      continue;
    }
    if (blocks === 2) await page.evaluate((s) => { const r = document.querySelector(s); r.after(r.cloneNode(true)); }, PICKUP);
    let color = 'Black';
    for (const [step, isFilled] of [['có', true], ['rỗng', false], ['có lại', true]]) {
      const texts = Array.from({ length: blocks }, (_, i) => (isFilled ? `qa-${step}-${i + 1}` : ''));
      await page.evaluate((t) => { window.__qaPickup = { texts: t }; }, texts);
      color = color === 'Black' ? 'Red' : 'Black';
      await change(color);
      const got = await readPickup(page);
      check(`pickup ${blocks} block, ${step}`, JSON.stringify(got) === JSON.stringify(texts), got, JSON.stringify(texts));
    }
    await page.evaluate(() => { window.__qaPickup = { texts: null }; });
    const before = await markRegions(page);
    color = color === 'Black' ? 'Red' : 'Black';
    const isChanged = await change(color).then(() => true, () => false);
    const broken = await brokenRegions(page, before);
    check(`pickup ${blocks} block, phản hồi thiếu vùng pickup`, isChanged && !broken.length, { isChanged, vùngLỗi: broken }, 'info, picker, buy vẫn đổi, đủ số vùng');
  }
  check('pickup 0 lỗi console', !consoleErrors.length, consoleErrors.slice(0, 5), '0');
}

const CASES = { base: runBase, select: runSelect, notify: runNotify, posted: runPosted, blocks: runBlocks, layout: runLayout, shift: runShift, share: runShare, pickup: runPickup };

(async () => {
  if (!CASES[CASE]) throw new Error('ENV: ca phải là ' + Object.keys(CASES).join('|'));
  info('điều kiện', { ca: CASE, base: STORE });
  await CASES[CASE]();
  if (pageErrors.length) check('0 pageerror', false, pageErrors.slice(0, 5), '0');
  await stop();
  console.log(`KẾT QUẢ ${CASE}: FAIL=${failed}`);
  process.exit(failed ? 1 : 0);
})().catch(async (e) => {
  console.error('LỖI MÔI TRƯỜNG/SCRIPT: ' + e.message);
  await stop().catch(() => {});
  process.exit(2);
});
