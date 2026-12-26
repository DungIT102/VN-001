/**
 * product-installments.cjs - PRD-27 (F06 trả góp): khối .product-form__terms ở trang sản phẩm.
 * Cửa hàng thử không đủ điều kiện nên Shopify không in <shopify-payment-terms>: route chèn thẻ GIẢ (light DOM, nội dung theo
 * variant id) vào HTML máy chủ, cả trang lẫn Section Rendering. Thẻ thật có shadow DOM và script riêng: không thay được ca thật.
 * Chạy (từ gốc repo): STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 \
 *   node tools/qa/product-installments.cjs <n1|n3|a1|p1|fix55> [--browser=chromium|webkit] [--width=1440,375]
 *   (WebKit: QA_BASE=https://127.0.0.1:9242)
 *   n1     HTML máy chủ: còn hàng 1 khối trong [data-product-form]; hết hàng 0; quick view 0
 *   n3     đổi biến thể tuần tự ×5, bấm nhanh ×5, hết hàng rồi quay lại, thêm giỏ (xóa giỏ sau khi đo)
 *   a1     axe trong form (scheme 1, 2, 3), màu chữ theo scheme, Tab tới nút, focus sau khi đổi biến thể
 *   p1     thẻ rỗng, 1 s sau hiện 2 dòng: CLS; đối chứng bỏ min-height phải có xê dịch
 *   fix55  không có ô số lượng: nút "Add to cart" phải rộng bằng form. Giả lập show_quantity=false bằng cách gỡ
 *          [data-quantity-input] khỏi HTML máy chủ; template có setting này = false thì đo thẳng bằng --path=<đường dẫn>
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi script hoặc môi trường.
 */
const { default: AxeBuilder } = require('../node_modules/@axe-core/playwright');
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');

const [mode, ...flags] = process.argv.slice(2);
const flag = (name, fallback) => (flags.find((f) => f.startsWith(`--${name}=`)) || '').split('=').slice(1).join('=') || fallback;
const browserName = flag('browser', 'chromium');
const widths = flag('width', '1440,375').split(',').map(Number);
const PRODUCT = '/products/qa-ten-sizes'; // có cỡ M hết hàng ở màu đầu
const THREE = '/products/qa-three-options';
const SOLD_OUT = '/products/qa-sold-out';
const EMPTY_TERMS = '<div class="product-form__terms"></div>';
const CLS_LIMIT = 0.01;

let failed = 0;
const report = (label, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${mode} ${browserName} ${label} ${JSON.stringify(detail)}`);
};

const withFakeTerms = (html, content) => html.split(EMPTY_TERMS).reduce((before, after) => {
  const id = (before.match(/name="id" value="(\d+)"/g) || ['']).pop().replace(/\D/g, '');
  return `${before}<div class="product-form__terms"><shopify-payment-terms data-fake="${id}">${content(id)}</shopify-payment-terms></div>${after}`;
});

const lineAndButton = (id) => `<span data-fake-text>Pay in 4 installments (${id})</span> <button type="button">Learn more</button>`;

const openProduct = async ({ path, width, transform }) => {
  const session = await openPreview({ path: SOLD_OUT, browserName, viewport: { width, height: 900 } });
  const { context, page } = session;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  await context.addInitScript(() => {
    window.fakeConnects = 0;
    customElements.define('shopify-payment-terms', class extends HTMLElement {
      connectedCallback() { window.fakeConnects += 1; }
    });
  });
  const state = { delay: 0 };
  await page.route((url) => url.pathname.startsWith('/products/') && !/\.js$/.test(url.pathname), async (route) => {
    const response = await route.fetch();
    if (state.delay && route.request().url().includes('section_id')) await new Promise((r) => setTimeout(r, state.delay));
    const headers = { ...response.headers() };
    delete headers['content-encoding'];
    delete headers['content-length'];
    await route.fulfill({ status: response.status(), headers, body: transform(await response.text()) }).catch(() => {}); // bị hủy khi bấm nhanh
  });
  const response = await safeGoto(page, STORE + path, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password');
  return { ...session, errors, state, status: response.status() };
};

const readForm = (page) => page.evaluate(() => {
  const form = document.querySelector('[data-main-product] [data-product-form]');
  const terms = form.querySelectorAll('.product-form__terms');
  const idField = form.querySelector('[name="id"]');
  return {
    picker: document.querySelector('[data-product-region="picker"]').dataset.variantId,
    id: idField?.value, idDisabled: idField?.disabled,
    url: new URL(location.href).searchParams.get('variant'),
    terms: terms.length,
    fakes: Array.from(document.querySelectorAll('shopify-payment-terms'), (n) => n.dataset.fake),
    display: terms[0] ? getComputedStyle(terms[0]).display : null,
    sameForm: window.firstForm === undefined ? null : form === window.firstForm,
    connects: window.fakeConnects
  };
});

const radioId = (page, text) => page.evaluate((text) => {
  const radios = Array.from(document.querySelectorAll('[data-product-region="picker"] input[type=radio]'));
  // ô hết hàng có thêm chữ ẩn ('Sold out'): so từ đầu tiên
  return radios.find((r) => r.labels[0]?.textContent.trim().split(/\s+/)[0] === text)?.id;
}, text);

const clickOption = async (page, text) => {
  const id = await radioId(page, text);
  if (!id) throw new Error(`không có tùy chọn ${text}`);
  await page.locator(`label[for="${id}"]`).click();
};

const swapped = (page, variantId) => page.waitForFunction((id) =>
  document.querySelector('[data-product-region="picker"]').dataset.variantId === id && !document.querySelector('.main-product__info[aria-busy]'), String(variantId), { timeout: 20000 });

const productVariants = async (context, path) => (await (await safeRequest(context.request, 'get', `${STORE}${path}.js`)).json()).variants;

const checkSwap = (label, state, variant, connectsBefore) => {
  const id = String(variant.id);
  const expected = variant.available ? 1 : 0;
  const ok = state.picker === id && state.id === id && state.url === id && state.idDisabled === !variant.available
    && state.terms === expected && state.fakes.length === expected && (!expected || state.fakes[0] === id)
    && state.sameForm && state.connects - connectsBefore === expected;
  report(label, ok, { ...state, newConnects: state.connects - connectsBefore });
};

const runN1 = async () => {
  const { browser, context, page } = await openPreview({ path: SOLD_OUT, browserName, viewport: { width: 1440, height: 900 } });
  const cases = [[THREE, 1, 1], [`${PRODUCT}?variant=68574720000296`, 1, 1], [`${PRODUCT}?variant=68574720098600`, 0, 1], [SOLD_OUT, 0, 1], [`${THREE}?section_id=quick-view`, 0, 1]];
  for (const [path, expected, forms] of cases) {
    const response = await safeRequest(context.request, 'get', STORE + path);
    const html = await response.text();
    const found = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return { all: doc.querySelectorAll('.product-form__terms').length, inForm: doc.querySelectorAll('[data-product-form] .product-form__terms').length, forms: doc.querySelectorAll('[data-product-form]').length };
    }, html);
    report(path, response.status() === 200 && found.all === expected && found.inForm === expected && found.forms === forms, { status: response.status(), ...found });
  }
  await browser.close();
};

const runN3 = async (width) => {
  const { browser, context, page, errors } = await openProduct({ path: PRODUCT, width, transform: (html) => withFakeTerms(html, lineAndButton) });
  try {
    const variants = await productVariants(context, PRODUCT);
    const color = variants[0].option1;
    const bySize = (size) => variants.find((v) => v.option1 === color && v.option2 === size);
    await page.evaluate(() => { window.firstForm = document.querySelector('[data-main-product] [data-product-form]'); });
    const first = await readForm(page);
    report(`${width} tải đầu`, first.terms === 1 && first.fakes.length === 1 && first.fakes[0] === first.id, first);
    const change = async (label, size) => {
      const { connects } = await readForm(page);
      await clickOption(page, size);
      await swapped(page, bySize(size).id);
      checkSwap(`${width} ${label} ${size}`, await readForm(page), bySize(size), connects);
    };
    for (const size of ['XS', 'S', 'L', 'XL', '2XL']) await change('tuần tự', size);
    const { connects } = await readForm(page);
    for (const size of ['XXS', 'XS', 'S', 'L', '3XL']) await clickOption(page, size);
    await swapped(page, bySize('3XL').id);
    checkSwap(`${width} bấm nhanh 5 lần`, await readForm(page), bySize('3XL'), connects);
    await change('hết hàng', 'M');
    await change('quay lại', 'L');

    const added = page.waitForResponse((r) => r.url().includes('/cart/add'), { timeout: 20000 });
    await page.locator('[data-main-product] .product-form__submit').click();
    const addStatus = (await added).status();
    const cart = await page.evaluate(async () => (await fetch('/cart.js')).json());
    const items = cart.items.map((i) => [i.variant_id, i.quantity]);
    report(`${width} thêm giỏ L`, addStatus === 200 && items.length === 1 && items[0][0] === bySize('L').id && items[0][1] === 1, { addStatus, items, want: bySize('L').id });
    report(`${width} console`, errors.length === 0, errors);
  } finally {
    const left = await page.evaluate(async () => (await (await fetch('/cart/clear.js', { method: 'POST' })).json()).item_count).catch((e) => e.message);
    console.log(`giỏ sau khi dọn: ${left}`);
    await browser.close();
  }
};

const axeForm = async (page) => {
  const { violations, passes } = await new AxeBuilder({ page }).include('[data-main-product] [data-product-form]').analyze();
  return { rules: passes.length, violations: violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message || '')).join(' | ')}`.slice(0, 400)) };
};

const focusState = (page) => page.evaluate(() => {
  const active = document.activeElement;
  return { tag: active.localName, id: active.id, text: active.textContent.trim().slice(0, 20), onBody: active === document.body };
});

const runA1 = async (width) => {
  const { browser, context, page, state } = await openProduct({ path: PRODUCT, width, transform: (html) => withFakeTerms(html, lineAndButton) });
  const variants = await productVariants(context, PRODUCT);
  const idOf = (size) => variants.find((v) => v.option1 === variants[0].option1 && v.option2 === size).id;
  const terms = page.locator('.product-form__terms');
  await terms.evaluate((n) => n.scrollIntoView({ block: 'center' }));
  for (const scheme of ['color-scheme-1', 'color-scheme-2', 'color-scheme-3']) {
    const colors = await page.evaluate((scheme) => {
      const root = document.querySelector('[data-main-product]');
      const host = root.closest('[class*="color-scheme-"]') || root.querySelector('[class*="color-scheme-"]');
      host.className = host.className.replace(/color-scheme-\d+/, scheme);
      const probe = document.createElement('i');
      probe.style.color = 'var(--stf-scheme-text)';
      host.append(probe);
      const want = getComputedStyle(probe).color;
      probe.remove();
      return { text: getComputedStyle(document.querySelector('[data-fake-text]')).color, want, bg: getComputedStyle(host).backgroundColor };
    }, scheme);
    await settle(page);
    const axe = await axeForm(page);
    report(`${width} ${scheme}`, axe.violations.length === 0 && axe.rules > 3 && colors.text === colors.want, { ...colors, ...axe });
  }
  // đối chứng: chữ gần giống nền scheme 3 phải bị axe bắt (trùng hẳn thì axe chỉ báo incomplete)
  await page.evaluate(() => { document.querySelector('[data-fake-text]').style.color = 'rgb(135, 105, 80)'; });
  const control = await axeForm(page);
  report(`${width} đối chứng axe`, control.violations.length > 0, control.violations.slice(0, 1));

  await page.locator('[data-main-product] .product-form__submit').focus();
  let presses = 0;
  let reached = false;
  while (!reached && presses < 6) {
    await page.keyboard.press('Tab');
    presses += 1;
    reached = await page.evaluate(() => Boolean(document.activeElement.closest('.product-form__terms')));
  }
  report(`${width} Tab tới nút`, reached, { presses, ...(await focusState(page)) });

  await page.evaluate((id) => document.getElementById(id).focus(), await radioId(page, 'XXS'));
  await page.keyboard.press('ArrowRight');
  await swapped(page, idOf('XS'));
  const afterRadio = await focusState(page);
  report(`${width} focus sau đổi biến thể`, !afterRadio.onBody, afterRadio);

  // khách đã Tab tới nút trong thẻ khi câu trả lời về
  for (const [label, size] of [['còn hàng', 'L'], ['hết hàng', 'M']]) {
    state.delay = 1500;
    await clickOption(page, size);
    await page.locator('.product-form__terms button').focus();
    const during = await focusState(page);
    await swapped(page, idOf(size));
    const after = await focusState(page);
    report(`${width} đang ở nút của thẻ, ${label}`, during.text === 'Learn more' && !after.onBody, { during, after });
  }
  await browser.close();
};

const measureShift = async (page) => {
  await page.locator('.product-form__terms').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await page.waitForLoadState('networkidle').catch(() => {});
  return page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const shifts = [];
    const observer = new PerformanceObserver((list) => list.getEntries().forEach((e) => shifts.push({ value: e.value, at: e.startTime, nodes: e.sources.map((s) => s.node?.className || s.node?.localName) })));
    observer.observe({ type: 'layout-shift', buffered: true });
    await wait(1000);
    const fake = document.querySelector('shopify-payment-terms');
    const box = fake.closest('.product-form__terms');
    const before = box.getBoundingClientRect();
    const start = performance.now();
    fake.innerHTML = 'Pay in 4 interest-free installments<br>of $12.50 with Shop Pay';
    const lines = Math.round(fake.getBoundingClientRect().height / parseFloat(getComputedStyle(box).lineHeight));
    await wait(1000);
    const after = shifts.filter((s) => s.at >= start - 20);
    return { inView: before.top >= 0 && before.bottom <= innerHeight, heights: [before.height, box.getBoundingClientRect().height], lines,
      clsFill: +after.reduce((sum, s) => sum + s.value, 0).toFixed(4), clsPage: +shifts.reduce((sum, s) => sum + s.value, 0).toFixed(4), shifts: shifts.slice(-4) };
  });
};

const runP1 = async (width) => {
  for (const isControl of [false, true]) {
    const transform = (html) => withFakeTerms(html, () => '').replace('</head>', isControl ? '<style>.product-form .product-form__terms{min-height:0!important}</style></head>' : '</head>');
    const session = await openProduct({ path: PRODUCT, width, transform });
    const { browser, page } = session;
    await page.route(/\.woff2?(\?|$)/, (route) => route.abort());
    await safeGoto(page, `${STORE}${PRODUCT}`, { waitUntil: 'load' });
    const result = await measureShift(page);
    const valid = result.inView && result.lines === 2;
    if (isControl) report(`${width} đối chứng bỏ min-height`, valid && result.clsFill > 0, result);
    else report(`${width} hiện sau 1 s`, valid && result.clsFill <= CLS_LIMIT && result.clsPage <= CLS_LIMIT, result);
    await browser.close();
  }
};

const runFix55 = async (width) => {
  const path = flag('path', '');
  const { browser, page } = await openProduct({ path: path || THREE, width, transform: (html) => html });
  const result = await page.evaluate((isEmulated) => {
    const form = document.querySelector('[data-main-product] [data-product-form]');
    const submit = form.querySelector('.product-form__submit');
    const before = submit.getBoundingClientRect().width;
    if (isEmulated) form.querySelector('[data-quantity-input]').remove();
    return { hasQuantity: Boolean(form.querySelector('[data-quantity-input]')), withQuantity: before, submit: submit.getBoundingClientRect().width, form: form.getBoundingClientRect().width,
      payment: form.querySelector('.product-form__payment')?.getBoundingClientRect().width, columns: getComputedStyle(form).gridTemplateColumns };
  }, !path);
  report(`${width} nút = cột`, !result.hasQuantity && Math.abs(result.submit - result.form) <= 1, result);
  await browser.close();
};

(async () => {
  const run = { n1: runN1, n3: runN3, a1: runA1, p1: runP1, fix55: runFix55 }[mode];
  if (!run) throw new Error('chế độ: n1 | n3 | a1 | p1 | fix55');
  for (const width of mode === 'n1' ? [1440] : widths) await run(width);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
