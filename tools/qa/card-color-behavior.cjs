/**
 * card-color-behavior.cjs — FIX-54: hành vi thẻ sản phẩm có màu chọn sẵn (đổi màu, hover, thêm giỏ, tắt JS, axe).
 * Từ gốc repo: QA_BASE=… STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node tools/qa/card-color-behavior.cjs <mode> [engine] [width]
 *   images   (N3) trang lọc Black: ảnh lúc tải, hover, đổi từng màu, quay về màu đầu, bấm nhanh; màu của link và lưới cỡ đối chiếu /products/<handle>.js
 *   add      (N5) dấu "+" (một lần bấm, rồi bấm đúp) và lưới cỡ sau khi đổi màu rồi quay lại: 1 POST, /cart.js, ngăn giỏ, ảnh dòng
 *   nojs     (N5) tắt JS (chromium): "+" và ô cỡ POST /cart/add rồi tới /cart
 *   axe      (A1) lưới sản phẩm ở trang lọc và /cart có dòng Black / L
 *   reload   ca bẩn: đổi màu rồi tải lại trang; ô màu và ảnh còn khớp không
 * width < 768 chạy bằng cảm ứng (tap, không hover). MUTATE=1 (images): gỡ data-swatch-selected lúc tải, script phải FAIL.
 * Ở trang lọc, link sau khi đổi màu có hai tham số variant; Shopify dùng tham số CUỐI, nên script cũng đọc tham số cuối.
 * Tự dọn giỏ. Mã thoát 0 đạt / 1 có FAIL / 2 lỗi chạy.
 */
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');

const [mode, engine = 'chromium', widthArg = '1440'] = process.argv.slice(2);
const width = Number(widthArg);
const isTouch = width < 768;
const FILTERED = '/collections/all?filter.v.t.shopify.color-pattern=gid%3A%2F%2Fshopify%2FTaxonomyValue%2F1';
const ALL = '/collections/all';
const CARDS = ['Gathered knot midi dress', 'Short studded halter dress', 'Strappy back midi dress'];
const BAGS = ['Seashell clutch bag', 'Beaded handbag'];
const BLACK_L = '68437225472296';

let failed = 0;
const check = (ok, name, detail) => {
  if (!ok) failed += 1;
  console.log(ok ? 'ok  ' : 'FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
};

const cardOf = (page, title) => page.locator('[data-product-card]').filter({ has: page.locator('.product-card__title', { hasText: new RegExp(`^\\s*${title}\\s*$`) }) }).first();

function watch(page) {
  const log = { console: [], bad: [], adds: [] };
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.console.push(`${m.type()}: ${m.text().slice(0, 160)} @${(m.location().url || '').slice(0, 90)}`));
  page.on('pageerror', (e) => log.console.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('response', (r) => r.status() >= 400 && log.bad.push(`${r.status()} ${r.url().slice(0, 120)}`));
  page.on('request', (r) => r.method() === 'POST' && new URL(r.url()).pathname.includes('/cart/add') && log.adds.push(new URL(r.url()).pathname));
  return log;
}
const printLog = (log) => {
  const count = (list) => Object.entries(list.reduce((all, item) => ({ ...all, [item]: (all[item] || 0) + 1 }), {}));
  console.log('CONSOLE', JSON.stringify(count(log.console), null, 1));
  console.log('HTTP>=400', JSON.stringify(count(log.bad), null, 1));
};

/** What the customer sees on one card, by computed style and currentSrc. */
const readCard = (card) => card.evaluate((root) => {
  const file = (url) => url && new URL(url, location.href).pathname.split('/').pop();
  const images = Array.from(root.querySelectorAll('.product-card__media img'), (image) => {
    const style = getComputedStyle(image);
    const box = image.getBoundingClientRect();
    return {
      file: file(image.currentSrc || image.src),
      isSecond: image.classList.contains('product-card__image--secondary'),
      isShown: style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0.99 && box.width > 0 && box.height > 0,
      isPartial: style.display !== 'none' && Number(style.opacity) > 0 && Number(style.opacity) <= 0.99,
      isLoaded: image.complete && image.naturalWidth > 0 && !!image.currentSrc,
    };
  });
  const variant = (href) => new URL(href, location.href).searchParams.getAll('variant').pop();
  const shown = images.filter((image) => image.isShown);
  const checked = root.querySelector('.product-card__swatch-input:checked');
  return {
    color: checked && checked.value,
    main: shown.filter((image) => !image.isSecond),
    second: shown.filter((image) => image.isSecond),
    partial: images.filter((image) => image.isPartial).length,
    total: images.length,
    links: Array.from(root.querySelectorAll('.product-card__title, a[data-quick-view]:not(.product-card__swatch-more)'), (link) => variant(link.getAttribute('href'))),
    sizes: Array.from(root.querySelectorAll('.product-card__action [name="id"]'), (button) => button.value),
    isGridHidden: !!root.querySelector('.product-card__action [data-product-card-form]')?.hidden,
  };
});

/** Waits until every displayed image of the card has its pixels. */
const waitImages = (card) => card.evaluate((root) => {
  const images = Array.from(root.querySelectorAll('.product-card__media img')).filter((image) => getComputedStyle(image).display !== 'none');
  return Promise.race([
    Promise.all(images.map((image) => image.complete || new Promise((done) => { image.onload = done; image.onerror = done; }))),
    new Promise((done) => setTimeout(done, 8000)),
  ]);
});

/** Independent source: variant id -> color, and the files expected for each color of the card. */
async function truthOf(page, card) {
  return card.evaluate(async (root) => {
    const path = new URL(root.querySelector('.product-card__title').getAttribute('href'), location.href).pathname.replace(/^.*\/products\//, '/products/');
    const product = await (await fetch(path + '.js')).json();
    const colorAt = product.options.findIndex(({ name }) => /colou?r/i.test(name));
    const file = (image) => new URL(image.src || image.getAttribute('src'), location.href).pathname.split('/').pop();
    const own = Array.from(root.querySelectorAll('.product-card__media img:not(.product-card__image--swatch)'), file);
    const images = {};
    root.querySelectorAll('.product-card__swatch-input').forEach((radio) => {
      const template = root.querySelector(`template[data-swatch-images="${radio.id}"]`);
      images[radio.value] = template ? Array.from(template.content.children, file) : own;
    });
    return { colorOf: Object.fromEntries(product.variants.map((variant) => [variant.id, variant.options[colorAt]])), images };
  });
}

function checkCard(label, state, color, truth, { hover = false } = {}) {
  const [first, second] = truth.images[color];
  check(state.color === color, `${label}: checked swatch`, state.color);
  check(state.main.length === 1 && state.main[0].isLoaded && state.main[0].file === first, `${label}: one main image, loaded, of ${color}`, { got: state.main, wanted: first });
  if (hover && second) check(state.second.length === 1 && state.second[0].isLoaded && state.second[0].file === second, `${label}: hover image of ${color}`, { got: state.second, wanted: second });
  if (!hover) check(state.second.length === 0 && state.partial === 0, `${label}: no second image over the first`, { second: state.second.length, partial: state.partial });
  const linkColors = [...new Set(state.links.map((id) => truth.colorOf[id]))];
  check(linkColors.length === 1 && linkColors[0] === color, `${label}: links`, linkColors);
  const sizeColors = [...new Set(state.sizes.map((id) => truth.colorOf[id]))];
  check(!state.isGridHidden && sizeColors.length === 1 && sizeColors[0] === color, `${label}: size grid (${state.sizes.length})`, sizeColors);
}

async function pickColor(card, color) {
  const id = await card.locator('.product-card__swatch-input').evaluateAll((radios, value) => radios.find((radio) => radio.value === value).id, color);
  const label = card.locator(`label[for="${id}"]`);
  await (isTouch ? label.tap() : label.click());
}

/** Moves the pointer and the focus away: hover and focus-within both show the second image. */
async function leaveCard(page) {
  if (!isTouch) await page.mouse.move(2, 2);
  await page.evaluate(() => document.activeElement?.blur());
}

async function hoverMedia(page, card) {
  const box = await card.locator('.product-card__media').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.3, { steps: 4 });
}

async function images(page) {
  for (const title of CARDS) {
    const card = cardOf(page, title);
    if (process.env.MUTATE) await card.evaluate((root) => root.removeAttribute('data-swatch-selected'));
    const truth = await truthOf(page, card);
    await card.scrollIntoViewIfNeeded();
    await leaveCard(page);
    await waitImages(card);
    await settle(page);
    const atLoad = await readCard(card);
    checkCard(`${title} / load`, atLoad, 'Black', truth);
    check(/black/i.test(atLoad.main[0]?.file || ''), `${title} / load: file name says black`, atLoad.main[0]?.file);
    if (!isTouch) {
      await hoverMedia(page, card);
      await waitImages(card);
      await settle(page);
      checkCard(`${title} / load+hover`, await readCard(card), 'Black', truth, { hover: true });
    }
    const colors = Object.keys(truth.images);
    for (const color of [...colors.filter((name) => name !== 'Black'), 'Black']) {
      await pickColor(card, color);
      if (!isTouch) {
        await hoverMedia(page, card);
        await waitImages(card);
        await settle(page);
        checkCard(`${title} / ${color}+hover`, await readCard(card), color, truth, { hover: true });
      }
      await leaveCard(page);
      await waitImages(card);
      await settle(page);
      checkCard(`${title} / ${color}`, await readCard(card), color, truth);
    }
    const back = await readCard(card);
    check(back.main[0]?.file === atLoad.main[0]?.file && back.total === atLoad.total, `${title} / back to Black = load`, { load: atLoad.main[0]?.file, back: back.main[0]?.file, imgs: [atLoad.total, back.total] });
    for (let round = 0; round < 3; round += 1) for (const color of colors) await pickColor(card, color);
    await pickColor(card, 'Black');
    await leaveCard(page);
    await waitImages(card);
    await settle(page);
    const fast = await readCard(card);
    checkCard(`${title} / after fast clicks`, fast, 'Black', truth);
    check(fast.total === atLoad.total, `${title} / no image left behind`, [atLoad.total, fast.total]);
  }
}

const readCart = async (page) => (await (await safeRequest(page.context().request, 'get', STORE + '/cart.js')).json()).items.map((item) => ({ id: String(item.variant_id), qty: item.quantity, title: item.title }));
const clearCart = (page) => safeRequest(page.context().request, 'post', STORE + '/cart/clear.js');

/** Presses a button that adds, waits for the drawer, checks the POST count, the cart and the picture of the line. */
async function addAndCheck(page, log, label, press, wanted, image) {
  log.adds.length = 0;
  await press();
  await page.waitForFunction(() => document.querySelector('cart-drawer dialog')?.open, null, { timeout: 20000 }).catch(() => {});
  await settle(page);
  const drawer = await page.evaluate(() => ({
    isOpen: !!document.querySelector('cart-drawer dialog')?.open,
    lines: Array.from(document.querySelectorAll('cart-drawer .cart-line-item'), (line) => ({ key: line.dataset.key.split(':')[0], image: line.querySelector('.cart-line-item__image')?.src.split('/').pop().split('?')[0] })),
  }));
  check(log.adds.length === 1 && log.adds[0].endsWith('/cart/add.js'), `${label}: one POST`, log.adds);
  const cart = await readCart(page);
  const line = cart.find((item) => item.id === wanted);
  check(line?.qty === 1, `${label}: /cart.js has the variant once`, cart);
  check(drawer.isOpen, `${label}: drawer open`);
  const shown = drawer.lines.find((item) => item.key === wanted);
  check(!!shown && image.test(shown.image || ''), `${label}: line image`, shown);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('cart-drawer dialog')?.open, null, { timeout: 5000 }).catch(() => check(false, `${label}: Esc closes the drawer`));
  await settle(page);
}

async function add(page, log) {
  await clearCart(page);
  const gathered = cardOf(page, CARDS[0]);
  await gathered.scrollIntoViewIfNeeded();
  await pickColor(gathered, 'Sand Beige');
  await pickColor(gathered, 'Black');
  await hoverMedia(page, gathered);
  await settle(page);
  await addAndCheck(page, log, 'size grid, back to Black, L', () => gathered.locator(`.product-card__action button[name="id"][value="${BLACK_L}"]`).click(), BLACK_L, /black/i);
  await pickColor(gathered, 'Sand Beige');
  await hoverMedia(page, gathered);
  await settle(page);
  const beige = gathered.locator('.product-card__action button[name="id"]:not([disabled])').first();
  const beigeId = await beige.getAttribute('value');
  await addAndCheck(page, log, 'size grid, Sand Beige', () => beige.click(), beigeId, /17-01-/);

  await safeGoto(page, STORE + ALL, { waitUntil: 'load' });
  for (const [index, title] of BAGS.entries()) {
    const bag = cardOf(page, title);
    await bag.scrollIntoViewIfNeeded();
    await hoverMedia(page, bag);
    await settle(page);
    const button = bag.locator('.product-card__icon--add');
    const id = await bag.locator('.product-card__action [name="id"]').inputValue();
    const own = (await readCard(bag)).main[0].file;
    const image = new RegExp(own.replace(/[.\-]/g, '\\$&'));
    await addAndCheck(page, log, `"+" ${title}${index ? ' (double click)' : ''}`, () => (index ? button.dblclick() : button.click()), id, image);
  }
}

async function noJs() {
  const { browser, page } = await openPreview({ path: ALL, browserName: 'chromium', viewport: { width, height: 900 }, contextOptions: { javaScriptEnabled: false } });
  const log = watch(page);
  const submit = async (label, card, button, id, image) => {
    log.adds.length = 0;
    await card.scrollIntoViewIfNeeded();
    await hoverMedia(page, card);
    await Promise.all([page.waitForURL((url) => url.pathname === '/cart', { timeout: 30000 }).catch(() => {}), button.click()]);
    check(log.adds.length === 1 && log.adds[0] === '/cart/add', `${label}: one POST /cart/add`, log.adds);
    check(new URL(page.url()).pathname === '/cart', `${label}: lands on /cart`, page.url());
    const cart = await readCart(page);
    check(cart.length === 1 && cart[0].id === id && cart[0].qty === 1, `${label}: cart`, cart);
    const src = await page.locator('main .cart-line-item__image').first().getAttribute('src');
    check(image.test(src || ''), `${label}: line image`, src);
    await clearCart(page);
  };
  try {
    await clearCart(page);
    const bag = cardOf(page, BAGS[0]);
    await submit('no JS "+"', bag, bag.locator('.product-card__icon--add'), await bag.locator('.product-card__action [name="id"]').inputValue(), /24-01/);
    await safeGoto(page, STORE + FILTERED, { waitUntil: 'load' });
    const gathered = cardOf(page, CARDS[0]);
    await submit('no JS size L Black', gathered, gathered.locator(`.product-card__action button[name="id"][value="${BLACK_L}"]`), BLACK_L, /black/i);
  } finally {
    await clearCart(page).catch(() => {});
    await browser.close();
  }
  printLog(log);
}

async function runAxe(page, scope, label) {
  // lazy images: scroll the whole page once so contrast is read over real pictures
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))); }
    window.scrollTo(0, 0);
  });
  await settle(page);
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const result = await page.evaluate(async (selector) => {
    const { violations, incomplete, passes } = await window.axe.run(selector);
    const brief = (list) => list.map((rule) => ({ id: rule.id, impact: rule.impact, nodes: rule.nodes.length, sample: rule.nodes[0].target.join(' ') + ' | ' + (rule.nodes[0].failureSummary || '').slice(0, 200) }));
    return { violations: brief(violations), incomplete: brief(incomplete), passes: passes.length };
  }, scope);
  check(result.violations.length === 0 && result.passes > 0, `axe ${label}`, result);
}

async function axe(page) {
  await page.evaluate(() => document.querySelector('[data-product-card]').closest('ul, ol').setAttribute('data-qa-grid', ''));
  await runAxe(page, '[data-qa-grid]', `filtered grid ${width}`);
  await clearCart(page);
  const response = await page.context().request.post(STORE + '/cart/add.js', { data: { items: [{ id: Number(BLACK_L), quantity: 1 }] } });
  check(response.ok(), 'seed Black / L', response.status());
  await safeGoto(page, STORE + '/cart', { waitUntil: 'load' });
  const line = await page.locator('main .cart-line-item').first().evaluate((item) => ({ text: item.textContent.replace(/\s+/g, ' ').trim().slice(0, 90), image: item.querySelector('img').currentSrc.split('/').pop(), alt: item.querySelector('img').getAttribute('alt') }));
  check(/black/i.test(line.image), '/cart line shows Black', line);
  await runAxe(page, 'main', `/cart ${width}`);
}

async function reload(page) {
  const card = cardOf(page, CARDS[2]);
  const truth = await truthOf(page, card);
  await pickColor(card, 'Red');
  await page.reload({ waitUntil: 'load' });
  await card.scrollIntoViewIfNeeded();
  await leaveCard(page);
  await waitImages(card);
  await settle(page);
  const state = await readCard(card);
  checkCard(`${CARDS[2]} / reload after Red`, state, state.color, truth);
}

(async () => {
  if (mode === 'nojs') return noJs();
  const run = { images, add, axe, reload }[mode];
  if (!run) throw new Error('usage: images|add|nojs|axe|reload [engine] [width]');
  const touch = isTouch ? { hasTouch: true, ...(engine === 'firefox' ? {} : { isMobile: true }) } : {};
  const { browser, page } = await openPreview({ path: '/cart', browserName: engine, viewport: { width, height: 900 }, contextOptions: touch });
  const log = watch(page);
  try {
    await safeGoto(page, STORE + FILTERED, { waitUntil: 'load' });
    await run(page, log);
  } finally {
    if (mode !== 'images' && mode !== 'reload') await clearCart(page).catch(() => {});
    printLog(log);
    await browser.close();
  }
})().then(() => {
  console.log(`${mode} ${engine} ${width}: FAIL=${failed}`);
  process.exitCode = failed ? 1 : 0;
}).catch((error) => { console.error('ERROR', error.message); process.exitCode = 2; });
