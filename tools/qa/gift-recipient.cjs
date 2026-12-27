/* gift-recipient.cjs - PRD-33 T04b: loi va gia tri cua form nguoi nhan khi co JS, trang tinh, cart/add.js gia.
 * Markup lay tu snippets/product-form.liquid, chay dung main-product-loader.js -> main-product.js -> product-form.js
 * -> product-card.js. Khong mo trang cua hang.
 *   node gift-recipient.cjs <thu muc theme> [chromium,firefox,webkit] [product-form.js thay the]
 */
const fs = require('fs');
const path = require('path');
const theme = process.argv[2];
const engines = (process.argv[3] || 'chromium,firefox,webkit').split(',');
const override = process.argv[4];
const playwright = require('C:/Users/Le Dung/Desktop/VN-003/tools/node_modules/playwright');

const read = (p) => fs.readFileSync(path.join(theme, p), 'utf8');
const locale = JSON.parse(read('locales/en.default.json').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
const t = (key) => key.split('.').reduce((o, k) => o[k], locale);
const liquid = read('snippets/product-form.liquid');
const fieldset = liquid.slice(liquid.indexOf('<fieldset class="product-form__recipient"'), liquid.indexOf('</fieldset>') + 11)
  .replace(/\{% if \w+ == blank %\} hidden\{% endif %\}/g, ' hidden')
  .replace(/\{%-? if [\s\S]*?\{% endif %\}/g, '')
  .replace(/\{\{ '([^']+)' \| t(?: \| escape)? \}\}/g, (m, key) => t(key))
  .replace(/\{\{ id_prefix \}\}/g, 'Product')
  .replace(/\{\{ send_on_min \}\}/g, '2026-12-27')
  .replace(/\{\{ send_on_max \}\}/g, '2027-03-27')
  .replace(/\{\{[\s\S]*?\}\}/g, '');
const css = liquid.split('{%- stylesheet -%}')[1].split('{%- endstylesheet -%}')[0];

const formInner = (kind, variant) => kind === 'soldout'
  ? '<input type="hidden" name="id" value="' + variant + '" disabled><button type="submit" name="add" disabled>Sold out</button>'
  : '<input type="hidden" name="id" value="' + variant + '">' + (kind === 'gift' ? fieldset : '') +
    '<div class="product-form__actions"><button type="submit" class="product-form__submit" name="add">Add to cart</button>' +
    '<button type="submit" class="product-form__buy" name="return_to" value="/checkout">Buy it now</button></div>';
const regions = (kind, variant) =>
  '<div data-product-region="picker" data-variant-id="' + variant + '">' +
  ['10', '25', '50'].map((v) => '<label><input type="radio" name="Denomination" value="' + v + '" id="o' + v + '" data-option-input form="F"' +
    (v === variant ? ' checked' : '') + '>' + v + '</label>').join('') + '</div>' +
  '<div data-product-region="buy"><form action="/cart/add" method="post" enctype="multipart/form-data" id="F" class="product-form" data-product-form>' +
  formInner(variant === '50' ? 'soldout' : kind, variant) + '</form></div>';
const html = (kind) => '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><style>' +
  'body{margin:0;font:16px/1.5 sans-serif}[hidden]{display:none!important}header{position:sticky;top:0;height:80px;background:#ddd}' +
  '.bar{position:fixed;bottom:0;left:0;right:0;height:72px;background:#eee}.space{height:700px}' + css + '</style><header>header</header>' +
  '<div class="space"></div><div data-main-product data-src="/assets/main-product.js" data-product-form-src="/assets/product-form.js" ' +
  'data-product-card-src="/assets/product-card.js" data-section-url="/section"><div class="main-product__info">' + regions(kind, '10') +
  '<p data-status role="status" data-adding="Adding" data-added="Added" data-failed="Could not add" data-loading="Loading" data-error="Error"></p>' +
  '</div></div><button id="elsewhere">Elsewhere</button><div class="space"></div><div class="bar"><button type="submit" form="F" id="sticky">Sticky add</button></div>' +
  '<cart-drawer data-after-add="none"></cart-drawer>' +
  '<script>customElements.define("cart-drawer",class extends HTMLElement{open(){}load(){return Promise.resolve({refresh(){},announce(){}})}});' +
  'window.said=[];new MutationObserver(function(){var x=document.querySelector("[data-status]").textContent;if(x)said.push(x)})' +
  '.observe(document.querySelector("[data-status]"),{childList:true});' +
  'window.sent=[];document.addEventListener("formdata",function(e){sent.push(Array.from(e.formData.keys()))});</script>' +
  '<script type="module" src="/assets/main-product-loader.js"></script></html>';

const ORIGIN = 'http://theme.test';
const VALUES = { email: 'a@b.co', name: 'Ann', message: 'Hi there', send_on: '2027-01-15' };
let fails = 0;
const check = (label, isOk, got) => {
  if (!isOk) fails += 1;
  console.log((isOk ? 'PASS ' : 'FAIL ') + label + (isOk || got === undefined ? '' : ' -> ' + JSON.stringify(got)));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, kind = 'gift', opts = {}) {
  const context = await browser.newContext({ viewport: { width: opts.width || 375, height: 600 } });
  const page = await context.newPage();
  const net = { queue: [], posts: [], native: [], errors: [] };
  page.on('pageerror', (e) => net.errors.push(e.message));
  await page.route(ORIGIN + '/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/assets/')) {
      const name = url.pathname.slice(8);
      if (name === 'main-product.js' && opts.slowHost) await wait(opts.slowHost);
      const body = name === 'product-form.js' && override ? fs.readFileSync(override, 'utf8') : read('assets/' + name);
      return route.fulfill({ contentType: 'text/javascript', body });
    }
    if (url.pathname === '/section') {
      const variant = url.searchParams.get('option_values');
      return route.fulfill({ contentType: 'text/html', body: regions(kind, variant) });
    }
    if (url.pathname === '/cart/add.js') {
      const next = net.queue.shift() || { status: 200, body: {} };
      net.posts.push(1);
      if (next.delay) await wait(next.delay);
      return route.fulfill({ status: next.status, contentType: 'application/json', body: JSON.stringify(next.body) });
    }
    if (url.pathname === '/cart/add') {
      net.native.push(route.request().postData() || '');
      return route.fulfill({ contentType: 'text/html', body: '<p>cart</p>' });
    }
    return route.fulfill({ contentType: 'text/html', body: html(kind) });
  });
  await page.goto(ORIGIN + '/p');
  return { page, net, context };
}

const toggle = '#Product-recipient-send';
const field = (key) => '[data-recipient-field="' + key + '"]';
const add = '.product-form__submit';
const bound = async (page) => { await page.focus('#o10'); await page.waitForFunction(() => window.productCardQuickAdd); await wait(150); };
const fill = async (page, values = VALUES) => {
  await page.check(toggle);
  for (const [key, value] of Object.entries(values)) await page.fill(field(key), value);
};
const state = (page) => page.evaluate(() => {
  const fields = [...document.querySelectorAll('[data-recipient-field]')];
  const lines = [...document.querySelectorAll('[data-recipient-error]')];
  return {
    checked: document.querySelector('[data-recipient-fields] [type=checkbox]')?.checked,
    values: Object.fromEntries(fields.map((f) => [f.dataset.recipientField, f.value])),
    disabled: fields.filter((f) => f.disabled).length,
    invalid: fields.filter((f) => f.getAttribute('aria-invalid')).map((f) => f.dataset.recipientField),
    described: fields.filter((f) => f.getAttribute('aria-describedby')).map((f) => f.getAttribute('aria-describedby')),
    shown: Object.fromEntries(lines.filter((l) => !l.hidden && l.getClientRects().length).map((l) => [l.dataset.recipientError, l.textContent])),
    status: document.querySelector('[data-status]').textContent,
    active: document.activeElement.dataset.recipientField || document.activeElement.id || document.activeElement.name || document.activeElement.localName,
    said: window.said.slice(), text: document.body.innerText, img: document.querySelectorAll('img').length, pwned: window.pwned || 0
  };
});
const submit = async (page, net, response, how) => {
  if (response) net.queue.push(response);
  const before = net.posts.length;
  if (how === 'click') await page.click(add);
  else if (how === 'sticky') { await page.focus('#sticky'); await page.keyboard.press('Enter'); }
  else { await page.focus(add); await page.keyboard.press('Enter'); }
  return before;
};
const settled = async (page) => { await wait(50); await page.waitForFunction(() => !document.querySelector('.product-form__submit[data-loading]')); await wait(80); };
const rejected = (description, errors) => ({ status: 422, body: { status: 422, message: 'Cart Error', description, ...(errors && { errors }) } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function giftCases(browser, tag) {
  const J1 = [
    ['chuoi', rejected('Email is invalid'), { email: 'Email is invalid' }],
    ['object', rejected({ email: ["can't be blank"] }), { email: "Recipient email can't be blank" }],
    ['errors', rejected('Cart Error', { email: ['is invalid'] }), { email: 'Recipient email is invalid' }],
    ['object nhieu o', rejected({ name: ['is too long', 'is odd'], send_on: ['is too far'] }), { name: 'Recipient name is too long, is odd', send_on: 'Send on is too far' }],
    ['mang rong', rejected({ message: [] }), { message: 'Check the message.' }]
  ];
  for (const [name, response, expected] of J1) {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page);
    await submit(page, net, response); await settled(page);
    let s = await state(page);
    const first = Object.keys(expected)[0];
    check(`${tag} J1 ${name}: cau loi dung o`, same(s.shown, expected) && same(s.invalid, Object.keys(expected)), [s.shown, s.invalid]);
    check(`${tag} J1 ${name}: 0 [object, 4 o con nguyen, describedby`, !s.text.includes('[object') && same(s.values, VALUES) && s.described.length === Object.keys(expected).length, [s.values, s.described]);
    check(`${tag} J5 ${name}: focus o loi dau, vung live rong, khong loan bao loi`, s.active === first && s.status === '' && same(s.said, ['Adding']), [s.active, s.status, s.said]);
    await submit(page, net); await settled(page);
    s = await state(page);
    check(`${tag} J1 ${name}: gui lai thanh cong, loi bien mat`, same(s.shown, {}) && !s.invalid.length && !s.described.length && s.status === 'Added' && !net.errors.length, [s.shown, s.status, net.errors]);
    await context.close();
  }
  for (const [name, response, status] of [
    ['chuoi ton kho', rejected('All 1 Name Tag are in your cart.'), 'All 1 Name Tag are in your cart.'],
    ['object khoa la', rejected({ quantity: ['is too high'] }), 'is too high'],
    ['khong co description', { status: 422, body: {} }, 'Could not add']
  ]) {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page);
    await submit(page, net, response); await settled(page);
    const s = await state(page);
    check(`${tag} J1 ${name}: khong gan vao o, bao o vung live`, !s.invalid.length && s.status === status && !s.text.includes('[object'), [s.invalid, s.status]);
    await context.close();
  }
  {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page);
    await submit(page, net, rejected({ email: ['is invalid'] })); await settled(page);
    for (const variant of ['25', '10', '50', '25']) {
      await page.check('#o' + variant);
      await page.waitForFunction((v) => document.querySelector('[data-product-region="picker"]').dataset.variantId === v, variant);
      await wait(100);
      if (variant === '50') continue;
      const s = await state(page);
      check(`${tag} J2 doi sang ${variant}: tick va 4 o giu nguyen, o mo`, s.checked && same(s.values, VALUES) && s.disabled === 0 && !s.invalid.length, [s.checked, s.values, s.disabled]);
    }
    await page.uncheck(toggle);
    await page.check('#o10'); await wait(300);
    const s = await state(page);
    check(`${tag} J2 bo tick roi doi: van bo tick, gia tri con, o khoa`, !s.checked && same(s.values, VALUES) && s.disabled === 4, [s.checked, s.disabled]);
    await context.close();
  }
  for (const how of ['keyboard', 'click', 'sticky']) {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page, { email: 'abc' });
    await page.uncheck(toggle);
    await submit(page, net, null, how); await settled(page);
    const keys = await page.evaluate(() => window.sent.pop() || []);
    check(`${tag} J3 Add (${how}): gui duoc, 0 thuoc tinh nguoi nhan`, net.posts.length === 1 && keys.includes('id') && !keys.some((k) => k.startsWith('properties')), [net.posts.length, keys]);
    await page.check(toggle);
    const s = await state(page);
    check(`${tag} J3 tick lai (${how}): gia tri con`, s.values.email === 'abc' && s.disabled === 0, s.values);
    await context.close();
  }
  {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page, { email: 'abc' });
    await page.uncheck(toggle);
    await page.click('.product-form__buy'); await page.waitForURL('**/cart/add');
    check(`${tag} J3 Buy it now: POST thuong, 0 thuoc tinh nguoi nhan`, net.native.length === 1 && !net.native[0].includes('properties') && net.native[0].includes('name="id"'), net.native);
    await context.close();
  }
  {
    const { page, net, context } = await open(browser);
    await page.click(add); await settled(page).catch(() => {}); await wait(400);
    const keys = await page.evaluate(() => window.sent.pop() || []);
    check(`${tag} J3 bam Add ngay luot dau: gui 1 lan, 0 thuoc tinh nguoi nhan`, net.posts.length === 1 && !keys.some((k) => k.startsWith('properties')), [net.posts.length, keys]);
    await context.close();
  }
  {
    // the loader has started the host but it has not arrived: typed, unticked, Add
    const { page, net, context } = await open(browser, 'gift', { slowHost: 1500 });
    await fill(page, { email: 'abc' });
    await page.uncheck(toggle);
    await page.click(add); await wait(2200);
    console.log(`GHI  ${tag} J3 host chua toi (tre 1,5 s), go abc + bo tick + Add ngay: POST=${net.posts.length + net.native.length}`);
    await page.click(add); await wait(600);
    check(`${tag} J3 bam lai sau khi host toi: gui duoc`, net.posts.length >= 1, net.posts.length);
    await context.close();
  }
  for (const where of ['elsewhere', 'name']) {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page);
    if (where === 'name') { net.queue.push(rejected({ email: ['is invalid'] })); await page.focus(field('name')); await page.keyboard.press('Enter'); }
    else {
      await submit(page, net, { ...rejected({ email: ['is invalid'] }), delay: 700 });
      await page.keyboard.press('Shift+Tab'); await page.focus('#elsewhere');
    }
    await settled(page);
    const s = await state(page);
    check(`${tag} J5 khach o ${where}: khong keo focus, 1 cau o vung live`, s.active === where && s.status === 'Recipient email is invalid' && same(s.said, ['Adding', 'Recipient email is invalid']), [s.active, s.said]);
    await context.close();
  }
  for (const [how, width] of [['click', 375], ['sticky', 375], ['sticky', 1440]]) {
    const { page, net, context } = await open(browser, 'gift', { width });
    await bound(page); await fill(page);
    if (how === 'sticky') await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await submit(page, net, rejected({ email: ['is invalid'] }), how); await settled(page);
    const s = await state(page);
    const box = await page.locator(field('email')).boundingBox();
    check(`${tag} J5 ${how} ${width}: focus o email, khong bi header/thanh duoi che`, s.active === 'email' && box.y >= 80 && box.y + box.height <= 528 && s.status === '', [s.active, box, s.status]);
    await context.close();
  }
  {
    const { page, net, context } = await open(browser);
    await bound(page); await fill(page);
    await submit(page, net, rejected({ email: ['<img src=x onerror="window.pwned=1">'] })); await settled(page);
    let s = await state(page);
    check(`${tag} J6 <img onerror> in bang text o o loi`, s.img === 0 && !s.pwned && s.shown.email.includes('<img'), [s.img, s.shown]);
    await page.uncheck(toggle); await page.check(toggle);
    s = await state(page);
    check(`${tag} J3 bo tick xoa loi`, !s.invalid.length && same(s.shown, {}), s.invalid);
    await submit(page, net, rejected('<img src=x onerror="window.pwned=1">')); await settled(page);
    s = await state(page);
    check(`${tag} J6 <img onerror> in bang text o vung live`, s.img === 0 && !s.pwned && s.status.includes('<img') && !net.errors.length, [s.img, s.status, net.errors]);
    await context.close();
  }
}

// J4: ordinary product, a trace to compare between the two versions of product-form.js
async function plainTrace(browser) {
  const { page, net, context } = await open(browser, 'plain');
  await bound(page);
  const trace = [];
  const snap = async (name) => {
    const s = await state(page);
    trace.push([name, s.status, s.active, s.said.length, net.posts.length, await page.evaluate(() => JSON.stringify(window.sent.pop() || null))]);
  };
  await submit(page, net, rejected('All 1 Tee are in your cart.')); await settled(page); await snap('422 chuoi');
  await submit(page, net, { status: 500, body: {} }); await settled(page); await snap('500');
  await submit(page, net); await settled(page); await snap('thanh cong');
  await submit(page, net, rejected('Email is invalid'), 'click'); await settled(page);
  trace.push(['click 422', (await state(page)).status, net.posts.length]);
  await page.check('#o25'); await wait(300); await snap('doi bien the');
  await page.click('.product-form__buy'); await page.waitForURL('**/cart/add');
  trace.push(['buy now', net.native.length, net.native[0].includes('name="return_to"'), net.errors.length]);
  await context.close();
  return trace;
}

(async () => {
  for (const engine of engines) {
    const browser = await playwright[engine].launch();
    if (process.env.PLAIN) console.log('TRACE ' + engine + ' ' + JSON.stringify(await plainTrace(browser)));
    else await giftCases(browser, engine);
    await browser.close();
  }
  console.log('FAIL=' + fails);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
