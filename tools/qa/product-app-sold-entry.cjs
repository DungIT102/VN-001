/**
 * product-app-sold-entry.cjs - FIX-51: vao trang san pham bang ?variant=<het hang> khi co khoi goi dinh ky cua app.
 * app-block.js THAT cua Shopify Subscriptions gan vao luc tai; doi sang bien the con hang, chon goi, them gio:
 * bien the, goi va gia khoi app dang hien phai bang dong trong /cart.js. Bo sung cho product-app-selling-plan.cjs.
 *
 * Chay (tu thu muc repo):
 *   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 \
 *     node tools/qa/product-app-sold-entry.cjs <app-block.js> [--cases=control,controloff,soldapp,soldappoff] [--browser=chromium]
 *     [--markup=current|proposed] [--radios=disabled|enabled] [--handle=qa-price-range-rating] [--sold=qa-stock-states] [--off-view=qa-support-off]
 * Ca:
 *   control     vao o bien the CON hang, show_notify bat (templates/product.json). Cung duong page.route nhu soldapp: phai PASS
 *   controloff  nhu tren, show_notify tat (?view=qa-support-off)
 *   soldapp     vao o bien the het hang, show_notify bat: "Notify me" thay form mua
 *   soldappoff  vao o bien the het hang, show_notify tat: form co nut "Sold out", khong co o id
 * PHAN GIA (store khong co san pham vua co goi vua co bien the het hang):
 *   - chi HTML cua lan tai trang dau: vung "buy" va "sticky" cua --handle bi thay bang hai vung THAT may chu in cho bien the het hang
 *     cua --sold, cung template; id, ten san pham va id bien the doi sang --handle. Phan hoi doi bien the, them gio, /cart.js la that.
 *   - markup cua app la ban toi thieu; radio cua bien the het hang mac dinh disabled (--radios=enabled de thu truong hop kia).
 * --markup=proposed: thu markup de xuat cho FIX-51 tren vung gia (KHONG phai theme that): form mua luon duoc in, co o id disabled;
 *   show_notify bat thi form nam trong <div hidden>. Khi theme da sua, chay voi --markup=current.
 * Ma thoat: 0 dat, 1 khong dat, 2 loi script/moi truong. Khong ghi du lieu store; gio duoc xoa truoc va sau.
 */
const fs = require('fs');
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');

const appFile = process.argv[2];
const args = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, '').split(/=(.*)/s).slice(0, 2)));
const cases = (args.cases || 'control,controloff,soldapp,soldappoff').split(',');
const handle = args.handle || 'qa-price-range-rating';
const soldHandle = args.sold || 'qa-stock-states';
const offView = args['off-view'] || 'qa-support-off';
const markup = args.markup || 'current';
const areSoldRadiosDisabled = (args.radios || 'disabled') === 'disabled';
const PICKER = '[data-product-region="picker"]';
const FORM = '[data-product-region="buy"] [data-product-form]';
const fails = [];
const pageErrors = [];

const request = async (page, method, path) => (await safeRequest(page.context().request, method, STORE + path)).json();
const getText = async (page, path) => (await safeRequest(page.context().request, 'get', STORE + path)).text();
const clearCart = (page) => request(page, 'post', '/cart/clear.js');

/** The <div …data-product-region="name"…> of server HTML, by balancing div tags. */
const findRegion = (html, name) => {
  const at = html.indexOf(`data-product-region="${name}"`);
  if (at < 0) return null;
  const start = html.lastIndexOf('<div', at);
  const tags = /<div\b|<\/div>/g;
  tags.lastIndex = start;
  let depth = 0;
  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    depth += tag[0] === '</div>' ? -1 : 1;
    if (depth === 0) return { start, end: tags.lastIndex, html: html.slice(start, tags.lastIndex) };
  }
  throw new Error('vung ' + name + ' khong dong the');
};

const proposeMarkup = (regions, offRegions, variantId, isNotify) => {
  const [form] = offRegions.buy.match(/<form[^>]*data-product-form[\s\S]*?<\/form>/) || [];
  if (!form) throw new Error('khong thay form mua o trang show_notify tat');
  const formId = regions.sectionFormId;
  const fixed = form.replace(/id="ProductForm-[^"]*"/, `id="${formId}"`)
    .replace('<div class="quantity-input"', `<input type="hidden" name="id" value="${variantId}" disabled><div class="quantity-input"`);
  if (!fixed.includes('disabled><div class="quantity-input"')) throw new Error('khong chen duoc o id');
  if (!isNotify) return regions.buy.replace(form, fixed);
  return regions.buy.replace(/<\/div>$/, `<div hidden>${fixed}</div></div>`);
};

/** Real sold-out regions of --sold in the same template, renamed to the product under test. */
const soldRegions = async (page, product, isOff) => {
  const stock = await request(page, 'get', `/products/${soldHandle}.js`);
  const sold = stock.variants.find((v) => !v.available);
  if (!sold) throw new Error(soldHandle + ' khong co bien the het hang');
  const read = async (view) => {
    const html = await getText(page, `/products/${soldHandle}?variant=${sold.id}${view ? '&view=' + view : ''}`);
    const rename = (region) => region && region.html.replaceAll(String(stock.id), String(product.id))
      .replaceAll(String(sold.id), String(product.variants[0].id)).replaceAll(stock.title, product.title);
    const regions = { buy: rename(findRegion(html, 'buy')), sticky: rename(findRegion(html, 'sticky')) };
    if (!regions.buy.includes('data-sold-out')) throw new Error('vung buy lay ve khong phai het hang');
    return regions;
  };
  const regions = await read(isOff ? offView : '');
  if (markup === 'proposed' && /<input[^>]*name="id"[^>]*disabled/.test(regions.buy)) throw new Error('theme da in form khi het hang: chay --markup=current');
  if (markup === 'proposed') {
    regions.sectionFormId = regions.buy.match(/id="(?:Notify|Product)Form-([^"]*?)(?:-toggle)?"/)[1];
    regions.sectionFormId = 'ProductForm-' + regions.sectionFormId;
    regions.buy = proposeMarkup(regions, isOff ? regions : await read(offView), product.variants[0].id, !isOff);
  }
  return regions;
};

/** Fakes the first document only; regions = null puts the page's own regions back (control: same path, nothing changed). */
const fakeDocument = async (page, regions) => {
  const state = { hits: 0 };
  const isDocument = (url) => url.pathname === `/products/${handle}` && !url.searchParams.has('section_id');
  await page.route(isDocument, async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    let body = await response.text();
    for (const name of ['buy', 'sticky']) {
      const own = findRegion(body, name);
      const next = regions ? regions[name] : own && own.html;
      if (own && next) body = body.slice(0, own.start) + next + body.slice(own.end);
    }
    state.hits += 1;
    return route.fulfill({ response, body });
  });
  return { state, stop: () => page.unroute(isDocument) };
};

/** Minimal markup of app-block.liquid; plain numbers as prices so they compare with /cart.js. */
const installApp = async (page, product, soldId) => {
  await page.evaluate(({ product, PICKER, soldId }) => {
    const region = document.querySelector(PICKER);
    const sectionId = region.closest('.shopify-section').id.replace('shopify-section-', '');
    const make = (tag, attributes, ...children) => {
      const element = document.createElement(tag);
      Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
      element.append(...children);
      return element;
    };
    const hidden = 'shopify_subscriptions_app_block--hidden';
    const container = make('div', { class: 'shopify_subscriptions_app_container', 'data-section-id': sectionId, 'data-product-id': product.id });
    product.variants.forEach((variant) => {
      const name = `purchaseOption_${sectionId}_${variant.id}`;
      const state = variant.id === soldId ? { disabled: '' } : {};
      const once = make('input', { type: 'radio', name, 'data-radio-type': 'one_time_purchase', 'data-variant-id': variant.id, 'data-variant-price': variant.price, checked: '', ...state });
      const block = make('section', { 'data-variant-id': variant.id, class: 'shopify_subscriptions_app_block' + (String(variant.id) === region.dataset.variantId ? '' : ' ' + hidden) },
        make('div', {}, make('label', {}, once, 'One-time'), make('div', { class: 'shopify_subscriptions_in_widget_price qa-once-price ' + hidden }, String(variant.price))));
      variant.selling_plan_allocations.forEach((allocation) => {
        const group = `qa_${allocation.selling_plan_group_id}_${variant.id}`;
        const plan = make('input', { type: 'radio', name, 'data-radio-type': 'selling_plan', 'data-selling-plan-id': allocation.selling_plan_id, 'data-selling-plan-group-id': group, 'data-variant-price': allocation.price, ...state });
        block.append(make('div', {}, make('label', {}, plan, 'Plan'), make('div', { id: group + '_allocation_price', class: 'shopify_subscriptions_in_widget_price qa-plan-price ' + hidden }, String(allocation.price))));
      });
      container.append(block);
    });
    const host = region.closest('.shopify-block') || region;
    host.after(make('style', {}, `.${hidden}{display:none}`), container, make('input', { name: 'selling_plan', class: 'selected-selling-plan-id', type: 'hidden' }));
  }, { product, PICKER, soldId });
  await page.addScriptTag({ content: fs.readFileSync(appFile, 'utf8') + '\n//# sourceURL=app-block.js' });
};

const choose = async (page, variant) => {
  const id = await page.evaluate(({ options, PICKER }) => [...document.querySelectorAll(PICKER + ' fieldset')].map((fieldset, index) => {
    const radio = [...fieldset.querySelectorAll('[data-option-input]')].find((r) => r.labels[0].textContent.trim().replace(/\s+/g, ' ').replace(' (Sold out)', '') === options[index]);
    return radio && !radio.checked ? radio.id : null;
  }).find(Boolean), { options: variant.options, PICKER });
  if (!id) throw new Error('khong thay option cua ' + variant.id);
  await page.locator(`label[for="${id}"]`).click();
  await page.waitForFunction(({ id, PICKER }) => document.querySelector(PICKER).dataset.variantId === String(id) && !document.querySelector('.main-product__info[aria-busy]'), { id: variant.id, PICKER }, { timeout: 15000 });
  await settle(page, '.main-product__info');
};

const readApp = (page) => page.evaluate(() => {
  const block = [...document.querySelectorAll('.shopify_subscriptions_app_block')].find((b) => b.offsetParent);
  const radio = block?.querySelector('input:checked');
  const isPlan = radio?.dataset.radioType === 'selling_plan';
  return { variant: block?.dataset.variantId, plan: radio?.dataset.sellingPlanId || null, price: Number(block?.querySelector(isPlan ? '.qa-plan-price' : '.qa-once-price')?.textContent) };
});

const readDom = (page) => page.evaluate(({ FORM, PICKER }) => {
  const section = document.querySelector(PICKER).closest('.shopify-section');
  const form = document.querySelector(FORM);
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.getAttribute('id')); // form.id returns the field named id
  return {
    cartForms: section.querySelectorAll('[action*="/cart/add"]').length,
    idFields: section.querySelectorAll('[action*="/cart/add"] [name="id"]').length,
    notifyForms: section.querySelectorAll('.notify-form').length,
    planFieldsInForm: form ? [...form.querySelectorAll('[name="selling_plan"]')].map((f) => f.value) : null,
    postedIds: form ? new FormData(form).getAll('id') : null,
    isAddVisible: !!form?.querySelector('[name="add"]')?.offsetParent,
    duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index && id.includes('Form-'))
  };
}, { FORM, PICKER });

const addToCart = async (page) => {
  const added = page.waitForResponse((r) => r.url().includes('/cart/add'), { timeout: 15000 });
  await page.locator(FORM + ' [name="add"]').click({ timeout: 5000 }); // a real click: fails on a hidden button
  await added;
  await page.waitForTimeout(500);
  const cart = await request(page, 'get', '/cart.js');
  await clearCart(page);
  return cart.items.map((i) => ({ variant: String(i.variant_id), plan: i.selling_plan_allocation ? String(i.selling_plan_allocation.selling_plan.id) : null, price: i.final_price }));
};

const runCase = async (page, name) => {
  const isOff = name.endsWith('off');
  const isSold = name.startsWith('soldapp');
  const product = await request(page, 'get', `/products/${handle}.js`);
  const [first, second] = product.variants;
  if (!second.available || !second.selling_plan_allocations.length) throw new Error('bien the 2 cua ' + handle + ' phai con hang va co goi');
  const regions = isSold ? await soldRegions(page, product, isOff) : null;
  await clearCart(page);
  const fake = await fakeDocument(page, regions);
  await safeGoto(page, `${STORE}/products/${handle}?variant=${first.id}${isOff ? '&view=' + offView : ''}`, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bi day ve /password');
  if (fake.state.hits !== 1) throw new Error('route trang khop ' + fake.state.hits + ' lan, can 1');
  await page.locator(PICKER).scrollIntoViewIfNeeded();
  const atLoad = await readDom(page);
  pageErrors.length = 0;
  await installApp(page, product, isSold && areSoldRadiosDisabled ? first.id : null);
  await page.waitForTimeout(100);
  const appErrors = [...pageErrors];
  const afterApp = await readDom(page);
  await choose(page, second);
  const picked = await page.locator('.shopify_subscriptions_app_block:visible [data-radio-type="selling_plan"]').first().check({ timeout: 2500 })
    .then(() => 'ok', (e) => (/not enabled|disabled/.test(e.message) ? 'goi dang hien bi disabled' : e.message.split('\n')[0]));
  const app = await readApp(page);
  const beforeAdd = await readDom(page);
  const [line, ...others] = await addToCart(page);
  await fake.stop();
  const isOk = !appErrors.length && picked === 'ok' && !others.length && !!line && line.variant === String(second.id) && !!line.plan
    && app.variant === line.variant && app.plan === line.plan && app.price === line.price && beforeAdd.postedIds.join() === String(second.id) && !beforeAdd.duplicateIds.length
    && beforeAdd.isAddVisible && (!isSold || !atLoad.postedIds.length);
  console.log((isOk ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify({ entry: String(first.id), target: String(second.id), atLoad, planFieldsAfterApp: afterApp.planFieldsInForm, appErrors, picked, app, cart: line || null, beforeAdd }, null, 1));
  if (!isOk) fails.push(name);
};

(async () => {
  if (!appFile || !fs.existsSync(appFile)) throw new Error('thieu duong dan app-block.js');
  const { browser, page } = await openPreview({ path: '/cart', browserName: args.browser || 'chromium', viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => pageErrors.push((e.stack || e.message).split('\n').slice(0, 5).map((l) => l.trim()).join(' < ')));
  try {
    for (const name of cases) await runCase(page, name);
  } finally {
    await clearCart(page).catch((e) => console.error('KHONG xoa duoc gio: ' + e.message));
    await browser.close();
  }
  console.log(`${fails.length ? 'FAIL' : 'PASS'} markup=${markup} ${JSON.stringify(fails)}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
