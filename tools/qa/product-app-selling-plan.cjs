/**
 * product-app-selling-plan.cjs - FIX-50: khoi goi dinh ky cua app tren trang san pham khi doi bien the.
 * Chen vao section markup toi thieu cua app mau (Shopify subscriptions-reference-app, app-block.liquid) roi chay app-block.js THAT
 * (duong dan truyen vao, khong chep ma app vao repo). Khong ghi du lieu store; gio hang duoc xoa truoc va sau moi ca co them gio.
 *
 * Chay (tu thu muc repo):
 *   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=https://127.0.0.1:9242 \
 *     node tools/qa/product-app-selling-plan.cjs <app-block.js> [--cases=n1,n2,fast,n3,soldfirst,cls,gift] [--browser=chromium]
 *     [--handle=qa-price-range-rating] [--sold=qa-stock-states] [--gift=<handle>] [--asset=<main-product.js khac>]
 * --asset: phuc vu main-product.js tu file khac (page.route) de so ban cu va moi; 0 lan khop = ma thoat 2.
 * Ca (mac dinh n1,n2,fast,n3,soldfirst; cls va gift chi in so do, khong cham):
 *   n1        chon goi o bien the 1, doi sang 2: (a) de nguyen, (b) chon lai goi, (c) quay ve 1. App hien = dong /cart.js
 *   n2        5 lan doi: 1 o selling_plan, 1 o app dat sau trong form, id = bien the dang hien, 1 request/lan, 1 change/lan, focus, status
 *   fast      phan hoi dau tre 1500 ms, doi hai lan: chi ap phan hoi cuoi
 *   n3        khong app: so luong giu, con hang -> het -> con: cung phan tu form, listener con, nut vi dung lai, them gio, thanh mua dinh
 *   soldfirst tai trang o bien the het hang, doi sang con hang, them gio
 * Ma thoat: 0 dat, 1 khong dat, 2 loi script/moi truong.
 */
const fs = require('fs');
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');

const appFile = process.argv[2];
const args = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, '').split(/=(.*)/s).slice(0, 2)));
const cases = (args.cases || 'n1,n2,fast,n3,soldfirst').split(',');
const handle = args.handle || 'qa-price-range-rating';
const soldHandle = args.sold || 'qa-stock-states';
const PICKER = '[data-product-region="picker"]';
const FORM = '[data-product-region="buy"] [data-product-form]';
const STICKY_ADD = '[data-product-region="sticky"] button[type="submit"]';
const fails = [];
let assetHits = 0;

const check = (label, isOk, detail) => {
  console.log((isOk ? 'PASS ' : 'FAIL ') + label + ' ' + JSON.stringify(detail));
  if (!isOk) fails.push(label);
};
const isSection = (url) => url.includes('section_id=') && url.includes('option_values=');

const request = async (page, method, path) => (await safeRequest(page.context().request, method, STORE + path)).json();
const clearCart = (page) => request(page, 'post', '/cart/clear.js');
const getProduct = (page, h) => request(page, 'get', `/products/${h}.js`);

const openProduct = async (page, h, variantId) => {
  await safeGoto(page, `${STORE}/products/${h}${variantId ? '?variant=' + variantId : ''}`, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bi day ve /password');
  await page.locator(PICKER).scrollIntoViewIfNeeded();
};

/** Markup toi thieu cua app-block.liquid; gia la so xu de so thang voi /cart.js. */
const installApp = async (page, product) => {
  await page.evaluate(({ product, PICKER }) => {
    const region = document.querySelector(PICKER);
    const sectionId = region.closest('.shopify-section').id.replace('shopify-section-', '');
    const make = (tag, attributes, ...children) => {
      const element = document.createElement(tag);
      Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
      element.append(...children);
      return element;
    };
    const hidden = 'shopify_subscriptions_app_block--hidden';
    const current = region.dataset.variantId;
    const container = make('div', { class: 'shopify_subscriptions_app_container', 'data-section-id': sectionId, 'data-product-id': product.id });
    product.variants.forEach((variant) => {
      const name = `purchaseOption_${sectionId}_${variant.id}`;
      const once = make('input', { type: 'radio', name, 'data-radio-type': 'one_time_purchase', 'data-variant-id': variant.id, 'data-variant-price': variant.price, checked: '' });
      const block = make('section', { 'data-variant-id': variant.id, class: 'shopify_subscriptions_app_block' + (String(variant.id) === current ? '' : ' ' + hidden) },
        make('div', {}, make('label', {}, once, 'One-time'), make('div', { class: 'shopify_subscriptions_in_widget_price qa-once-price ' + hidden }, String(variant.price))));
      variant.selling_plan_allocations.forEach((allocation) => {
        const group = `qa_${allocation.selling_plan_group_id}_${variant.id}`;
        const plan = make('input', { type: 'radio', name, 'data-radio-type': 'selling_plan', 'data-selling-plan-id': allocation.selling_plan_id, 'data-selling-plan-group-id': group, 'data-variant-price': allocation.price });
        block.append(make('div', {}, make('label', {}, plan, 'Plan'), make('div', { id: group + '_allocation_price', class: 'shopify_subscriptions_in_widget_price qa-plan-price ' + hidden }, String(allocation.price))));
      });
      container.append(block);
    });
    const host = region.closest('.shopify-block') || region;
    host.after(make('style', {}, `.${hidden}{display:none}`), container, make('input', { name: 'selling_plan', class: 'selected-selling-plan-id', type: 'hidden' }));
  }, { product, PICKER });
  await page.addScriptTag({ path: appFile });
  const count = await page.locator(FORM + ' [name="selling_plan"]').count();
  if (count !== 1) throw new Error('app gia lap khong gan duoc vao form: ' + count + ' o selling_plan');
};

/** Click tung gia tri option cho toi bien the can; tra khi vung da thay xong. */
const choose = async (page, variant, { isWaiting = true } = {}) => {
  const ids = await page.evaluate(({ options, PICKER }) => [...document.querySelectorAll(PICKER + ' fieldset')].map((fieldset, index) => {
    const radio = [...fieldset.querySelectorAll('[data-option-input]')].find((r) => [options[index], options[index] + ' (Sold out)'].includes(r.labels[0].textContent.trim().replace(/\s+/g, ' ')));
    return radio && !radio.checked ? radio.id : null;
  }).filter(Boolean), { options: variant.options, PICKER });
  if (ids.length !== 1) throw new Error(`can doi dung 1 option de toi ${variant.id}, thay ${ids.length}`);
  await page.locator(`label[for="${ids[0]}"]`).click();
  if (isWaiting) await waitVariant(page, variant.id);
  return ids[0];
};
const waitVariant = async (page, id) => {
  await page.waitForFunction(({ id, PICKER }) => document.querySelector(PICKER).dataset.variantId === String(id) && !document.querySelector('.main-product__info[aria-busy]'), { id, PICKER }, { timeout: 15000 });
  await settle(page, '.main-product__info');
};

const pickPlan = (page) => page.locator('.shopify_subscriptions_app_block:visible [data-radio-type="selling_plan"]').first().check({ timeout: 2500 });

const readApp = (page) => page.evaluate(() => {
  const block = [...document.querySelectorAll('.shopify_subscriptions_app_block')].find((b) => b.offsetParent);
  const radio = block?.querySelector('input:checked');
  const isPlan = radio?.dataset.radioType === 'selling_plan';
  return { variant: block?.dataset.variantId, plan: radio?.dataset.sellingPlanId || null, price: Number(block?.querySelector(isPlan ? '.qa-plan-price' : '.qa-once-price')?.textContent) };
});

const readForm = (page) => page.evaluate(({ FORM, PICKER }) => {
  const form = document.querySelector(FORM);
  const data = form && new FormData(form);
  return {
    shown: document.querySelector(PICKER).dataset.variantId,
    ids: data ? data.getAll('id') : null,
    plans: form ? form.querySelectorAll('[name="selling_plan"]').length : null,
    deep: form ? form.querySelectorAll('[name="properties[_qa_app]"]').length : null,
    quantity: form?.querySelector('[data-quantity-field]')?.value,
    wallet: !!form?.querySelector('shopify-accelerated-checkout button'),
    url: new URL(location.href).searchParams.get('variant'),
    status: document.querySelector('.main-product__info [data-status]').textContent,
    focus: document.activeElement?.id
  };
}, { FORM, PICKER });

const addToCart = async (page, selector = FORM + ' [name="add"]') => {
  const added = page.waitForResponse((r) => r.url().includes('/cart/add'), { timeout: 15000 });
  await page.evaluate((s) => document.querySelector(s).click(), selector); // sticky bar is off screen: a DOM click on purpose
  await added;
  await page.waitForTimeout(500);
  const cart = await request(page, 'get', '/cart.js');
  await clearCart(page);
  return cart.items.map((i) => ({ variant: String(i.variant_id), quantity: i.quantity, plan: i.selling_plan_allocation ? String(i.selling_plan_allocation.selling_plan.id) : null, price: i.final_price }));
};

/** Dem change cua form (listener gan nhu app, luc tai) va danh dau phan tu form goc. */
const probeForm = (page) => page.evaluate((FORM) => {
  const form = document.querySelector(FORM);
  window.qaForm = form;
  window.qaChanges = 0;
  form?.addEventListener('change', (event) => { if (event.target.name === 'id') window.qaChanges += 1; });
}, FORM);
const readProbe = (page) => page.evaluate((FORM) => ({ isSameForm: document.querySelector(FORM) === window.qaForm, changes: window.qaChanges }), FORM);

const countRequests = (page) => {
  const urls = [];
  const onRequest = (r) => urls.push(r.url());
  page.on('request', onRequest);
  return { urls, section: () => urls.filter(isSection).length, stop: () => page.off('request', onRequest) };
};

const matches = (app, line) => !!line && app.variant === line.variant && app.plan === line.plan && app.price === line.price;

const runN1 = async (page) => {
  const product = await getProduct(page, handle);
  const [first, second] = product.variants;
  const variations = {
    'a: de nguyen': async () => {},
    'b: chon lai goi': (p) => pickPlan(p),
    'c: quay ve bien the 1': (p) => choose(p, first)
  };
  for (const [name, act] of Object.entries(variations)) {
    await clearCart(page);
    await openProduct(page, handle);
    await installApp(page, product);
    await pickPlan(page);
    await choose(page, second);
    const problem = await Promise.resolve(act(page)).then(() => null, (e) => e.message.split('\n')[0]);
    const app = await readApp(page);
    const lines = await addToCart(page);
    const wantsPlan = !name.startsWith('a');
    check('N1 ' + name, !problem && lines.length === 1 && matches(app, lines[0]) && (!wantsPlan || !!lines[0].plan), { app, cart: lines, problem });
  }
};

const runN2 = async (page) => {
  const product = await getProduct(page, handle);
  const [a, b, c] = product.variants;
  await openProduct(page, handle);
  await installApp(page, product);
  await probeForm(page);
  await page.evaluate((FORM) => {
    const field = Object.assign(document.createElement('input'), { type: 'hidden', name: 'properties[_qa_app]', value: 'kept' });
    document.querySelector(FORM + ' [name="add"]').parentElement.append(field);
  }, FORM);
  await pickPlan(page);
  let previous = 0;
  for (const [index, variant] of [b, c, a, c, b].entries()) {
    const counter = countRequests(page);
    const radioId = await choose(page, variant);
    await page.waitForTimeout(400); // room for a wrong extra request
    counter.stop();
    const form = await readForm(page);
    const probe = await readProbe(page);
    const id = String(variant.id);
    const isOk = form.plans === 1 && form.deep === 1 && form.shown === id && form.ids.length === 1 && form.ids[0] === id && form.url === id
      && counter.section() === 1 && probe.isSameForm && probe.changes === previous + 1 && form.focus === radioId && form.status === '';
    previous = probe.changes;
    check(`N2/N4/A1 lan ${index + 1}`, isOk, { ...form, ...probe, sectionRequests: counter.section(), requests: counter.urls.length });
  }
};

const runFast = async (page) => {
  const product = await getProduct(page, handle);
  const [, b, c] = product.variants;
  await openProduct(page, handle);
  await installApp(page, product);
  await probeForm(page);
  await pickPlan(page);
  let hits = 0;
  await page.route(isSectionUrl, async (route) => {
    hits += 1;
    if (hits === 1) await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => {}); // the first one is aborted by the page: that is the point
  });
  await choose(page, b, { isWaiting: false });
  await page.waitForTimeout(300);
  await choose(page, c, { isWaiting: false });
  await waitVariant(page, c.id);
  await page.waitForTimeout(2000);
  await page.unroute(isSectionUrl);
  const form = await readForm(page);
  const probe = await readProbe(page);
  const app = await readApp(page);
  if (!hits) throw new Error('route fast khong khop request nao');
  check('N2 doi nhanh', hits === 2 && form.ids.join() === String(c.id) && form.plans === 1 && app.variant === String(c.id) && probe.changes === 1, { hits, ...form, ...probe, app });
};
const isSectionUrl = (url) => isSection(url.href);

/** Cap bien the con hang / het hang khac nhau dung mot option. */
const stockPair = (product) => {
  for (const sold of product.variants.filter((v) => !v.available)) {
    const near = product.variants.find((v) => v.available && v.options.filter((o, i) => o !== sold.options[i]).length === 1);
    if (near) return { sold, near };
  }
  throw new Error('khong co cap con hang / het hang');
};

const runN3 = async (page) => {
  const { sold, near } = stockPair(await getProduct(page, soldHandle));
  await clearCart(page);
  await openProduct(page, soldHandle, near.id);
  await probeForm(page);
  await page.locator('[data-quantity-action="increase"]').first().click();
  await page.waitForTimeout(800); // lazy host of the first click
  const kept = (await readForm(page)).quantity;
  await choose(page, sold);
  const soldForm = await readForm(page);
  check('N3 het hang', soldForm.status !== '' && soldForm.shown === String(sold.id), { ...soldForm, hasForm: soldForm.ids !== null });
  await choose(page, near);
  await page.waitForFunction((s) => document.querySelector(s + ' shopify-accelerated-checkout button'), FORM, { timeout: 8000 }).catch(() => {});
  const form = await readForm(page);
  const probe = await readProbe(page);
  // two swaps (sold out, then back): since FIX-51 the sold-out form keeps its variant id, so each swap tells the app once
  check('N3 ve con hang: form goc, listener con', probe.isSameForm && probe.changes === 2, probe);
  check('N3 ve con hang: form dung', form.ids.join() === String(near.id) && form.wallet && form.status === '', { quantityBefore: kept, ...form });
  await page.locator('[data-quantity-action="increase"]').first().click();
  const wanted = Number((await readForm(page)).quantity);
  const lines = await addToCart(page);
  check('N3 them gio', lines.length === 1 && lines[0].variant === String(near.id) && lines[0].quantity === wanted, { wanted, lines });
  const plain = await getProduct(page, handle);
  await openProduct(page, handle);
  await page.locator('[data-quantity-action="increase"]').first().click();
  await page.waitForTimeout(800);
  await choose(page, plain.variants[1]);
  const quantity = (await readForm(page)).quantity;
  const stickyLines = await addToCart(page, STICKY_ADD);
  check('N3 thanh mua dinh + giu so luong', quantity === '2' && stickyLines.length === 1 && stickyLines[0].variant === String(plain.variants[1].id) && stickyLines[0].quantity === 2, { quantity, stickyLines });
};

const runSoldFirst = async (page) => {
  const { sold, near } = stockPair(await getProduct(page, soldHandle));
  await clearCart(page);
  await openProduct(page, soldHandle, sold.id);
  const before = await readForm(page);
  await choose(page, near);
  const after = await readForm(page);
  const lines = await addToCart(page);
  check('N3 tai o het hang -> con hang', after.ids.join() === String(near.id) && lines.length === 1 && lines[0].variant === String(near.id), { hadForm: before.ids !== null, after, lines });
};

/** Tong moi layout-shift (ke ca hadRecentInput) khi doi bien the, vung mua nam giua man hinh. */
const runCls = async (page) => {
  for (const h of [handle, soldHandle]) {
    const product = await getProduct(page, h);
    const targets = h === handle ? [1, 2, 0, 1].map((i) => product.variants[i]) : (({ sold, near }) => [sold, near, sold, near])(stockPair(product));
    await openProduct(page, h, targets[targets.length - 1 - (h === handle ? 1 : 0)].id);
    await page.evaluate((r) => document.querySelector(r).scrollIntoView({ block: 'center', behavior: 'instant' }), '[data-product-region="buy"]');
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      window.qaShift = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.qaShift += e.value; })).observe({ type: 'layout-shift' });
    });
    const counter = countRequests(page);
    for (const variant of targets) { await choose(page, variant); await page.waitForTimeout(700); }
    counter.stop();
    console.log('SO DO cls ' + h + ' ' + JSON.stringify({ shift: +(await page.evaluate(() => window.qaShift)).toFixed(4), changes: targets.length, section: counter.section(), requests: counter.urls.length }));
  }
};

const runGift = async (page) => {
  if (!args.gift) throw new Error('ca gift can --gift=<handle>');
  const product = await getProduct(page, args.gift);
  await openProduct(page, args.gift, product.variants[0].id);
  await page.locator(FORM + ' [type="checkbox"]').check();
  await page.locator(FORM + ' [type="email"]').fill('recipient@example.com');
  await choose(page, product.variants[1]);
  console.log('SO DO gift ' + JSON.stringify(await page.evaluate((FORM) => ({ checked: document.querySelector(FORM + ' [type="checkbox"]')?.checked, email: document.querySelector(FORM + ' [type="email"]')?.value }), FORM)));
};

const RUNNERS = { n1: runN1, n2: runN2, fast: runFast, n3: runN3, soldfirst: runSoldFirst, cls: runCls, gift: runGift };

(async () => {
  if (!appFile || !fs.existsSync(appFile)) throw new Error('thieu duong dan app-block.js');
  const { browser, page } = await openPreview({ path: '/cart', browserName: args.browser || 'chromium', viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  if (args.asset) {
    const body = fs.readFileSync(args.asset, 'utf8');
    await page.route(/\/main-product\.js(\?|$)/, (route) => { assetHits += 1; return route.fulfill({ contentType: 'text/javascript', body }); });
  }
  try {
    for (const name of cases) await RUNNERS[name](page);
  } finally {
    await clearCart(page).catch((e) => console.error('KHONG xoa duoc gio: ' + e.message));
    await browser.close();
  }
  if (args.asset && !assetHits) throw new Error('--asset khong khop request nao');
  console.log('page errors: ' + JSON.stringify(pageErrors));
  console.log((fails.length ? 'FAIL ' : 'PASS ') + JSON.stringify(fails));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
