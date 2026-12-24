/**
 * editor-drawers.cjs — FIX-53: chọn Cart drawer / Search drawer trong theme editor thì ngăn mở, bỏ chọn thì đóng.
 * Mô phỏng editor: shopify:section:* bắn trên #shopify-section-<id>, shopify:block:select trên thẻ mang
 * block.shopify_attributes (hoặc thẻ bọc #shopify-block-<id>) có trong HTML thật; sửa section = unload → thay cả thẻ section (HTML mới từ máy chủ) → load → select (load: true).
 * Chạy từ gốc repo: STORE_PASSWORD=... QA_NO_POPUP=1 [CART_VARIANT_IDS=a] node tools/qa/editor-drawers.cjs [chromium|firefox|webkit] [--asset-dir=<thư mục chứa cart-drawer.js, search-drawer.js bản khác>]
 * Mã thoát: 0 đạt, 1 trượt, 2 lỗi môi trường (gồm: không có khối nào trong ngăn giỏ, bản thay thế không được nạp).
 */
const fs = require('fs');
const nodePath = require('path');
const { openPreview, safeGoto, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const WAIT = 6000;
const FOCUS_DELAY = 300; // the drawers restore focus in a task after "close"
const args = process.argv.slice(2);
const assetDir = args.find((arg) => arg.startsWith('--asset-dir='))?.slice('--asset-dir='.length);
const browserName = args.find((arg) => !arg.startsWith('--')) || 'chromium';
const CART = { tag: 'cart-drawer', trigger: '[data-cart-drawer-trigger]' };
// the tags that carry block.shopify_attributes (these blocks print no wrapper), plus any wrapper Shopify adds
const BLOCKS = 'cart-drawer [data-cart-apps], cart-drawer [data-cart-apps] > *, cart-drawer [id^="shopify-block-"]';
const SEARCH = { tag: 'search-drawer', trigger: '[data-search-drawer-trigger]' };

let failed = 0;
const check = (label, isOk, detail = '') => {
  if (!isOk) failed += 1;
  console.log(isOk ? 'PASS' : 'FAIL', label, detail === '' ? '' : JSON.stringify(detail));
};

/** Runs in the page before any script: counts showModal calls and theme listeners still alive on document. */
function instrument() {
  window.qaModals = 0;
  const { showModal } = HTMLDialogElement.prototype;
  HTMLDialogElement.prototype.showModal = function countedShowModal() {
    window.qaModals += 1;
    return showModal.call(this);
  };
  const listeners = [];
  const add = document.addEventListener;
  document.addEventListener = function trackedAdd(type, handler, options) {
    // Shopify's own analytics (/cdn/wpm/) adds a listener on every showModal and never removes it: not the theme's
    if (!/\/wpm\//.test(new Error().stack)) listeners.push(options?.signal);
    return add.call(document, type, handler, options);
  };
  window.qaListeners = () => listeners.filter((signal) => !signal?.aborted).length;
}

const isOpen = (page, tag) => page.evaluate((name) => !!document.querySelector(`${name} > dialog`)?.matches(':modal'), tag);
const waitOpen = (page, tag, wanted) => page.waitForFunction(([name, value]) => (
  !!document.querySelector(`${name} > dialog`)?.matches(':modal') === value
), [tag, wanted], { timeout: WAIT }).then(() => true, () => false);

/** Fires a section event on the wrapper Shopify prints, picked by the element it holds; returns the wrapper id. */
const fireSection = (page, type, inner, detail = {}) => page.evaluate(([name, selector, extra]) => {
  const wrapper = document.querySelector(selector).closest('[id^="shopify-section-"]');
  const sectionId = wrapper.id.slice('shopify-section-'.length);
  wrapper.dispatchEvent(new CustomEvent(`shopify:section:${name}`, { bubbles: true, detail: { sectionId, ...extra } }));
  return wrapper.id;
}, [type, inner, detail]);

/** What the editor does after a setting changes; returns how many showModal calls it caused. */
const editSection = (page, tag) => page.evaluate(async (name) => {
  const wrapper = document.querySelector(name).closest('[id^="shopify-section-"]');
  const sectionId = wrapper.id.slice('shopify-section-'.length);
  const response = await fetch(`/?sections=${encodeURIComponent(sectionId)}`);
  if (!response.ok) throw new Error(`section HTML ${response.status}`);
  const html = (await response.json())[sectionId];
  const fresh = new DOMParser().parseFromString(html, 'text/html').getElementById(wrapper.id);
  const fire = (target, type, detail) => target.dispatchEvent(new CustomEvent(`shopify:section:${type}`, { bubbles: true, detail: { sectionId, ...detail } }));
  const before = window.qaModals;
  fire(wrapper, 'unload');
  const placed = document.importNode(fresh, true);
  wrapper.replaceWith(placed);
  fire(placed, 'load');
  fire(placed, 'select', { load: true });
  return window.qaModals - before;
}, tag);

const cartQuantity = (page) => page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count);

async function pressPlus(page) {
  const before = await cartQuantity(page);
  let changes = 0;
  const count = (request) => { if (/\/cart\/change/.test(request.url())) changes += 1; };
  page.on('request', count);
  await page.locator('cart-drawer [data-quantity-action="increase"]').first().click({ timeout: WAIT });
  await page.waitForResponse((response) => /\/cart\/change/.test(response.url()), { timeout: WAIT }).catch(() => null);
  await page.waitForTimeout(1000); // a second, unwanted request would come here
  page.off('request', count);
  return { added: (await cartQuantity(page)) - before, changes };
}

async function searchFinds(page, word) {
  await page.locator('#SearchDrawer-Input').click({ timeout: WAIT });
  await page.keyboard.type(word, { delay: 40 });
  return page.waitForFunction(() => document.querySelector('#SearchDrawer-Results a[href]'), null, { timeout: WAIT }).then(() => true, () => false);
}

async function axeViolations(page, tag) {
  await settle(page, tag);
  const { violations } = await new AxeBuilder({ page }).include(`${tag} > dialog`).analyze();
  return violations.map(({ id, nodes }) => `${id}:${nodes.length}`);
}

/** An event fired on document (as newsletter-popup-t03.cjs does) names its section only by detail.sectionId. */
async function checkUnknownSection(page) {
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('shopify:section:select', { detail: { sectionId: 'qa-unknown-section' } })));
  const opened = [];
  for (const { tag } of [CART, SEARCH]) if (await isOpen(page, tag)) opened.push(tag);
  check('N1 select on document, unknown sectionId: no drawer opens', !opened.length, opened);
  // both would be modal here: leave a clean page for the next checks
  if (opened.length) await page.reload({ waitUntil: 'load' });
}

/** N1, N2, A1 (axe) for one drawer; `works` presses its real controls. */
async function checkSelect(page, { tag }, works) {
  const other = tag === CART.tag ? SEARCH.tag : CART.tag;
  await fireSection(page, 'select', 'header');
  await fireSection(page, 'select', other);
  check(`N1 ${tag}: another section selected, stays closed`, !(await isOpen(page, tag)));
  await fireSection(page, 'deselect', other);

  await fireSection(page, 'select', tag);
  const opened = await waitOpen(page, tag, true);
  check(`N1 ${tag}: section selected, opens`, opened);
  if (!opened) return;
  await fireSection(page, 'deselect', 'header');
  await fireSection(page, 'deselect', other);
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('shopify:section:deselect', { detail: { sectionId: 'qa-unknown-section' } })));
  const isStillOpen = await isOpen(page, tag);
  check(`N1 ${tag}: another section deselected, stays open`, isStillOpen);
  if (!isStillOpen) await fireSection(page, 'select', tag); // the next checks need it open
  await works(`N1 ${tag}: works as opened by hand`);
  const violations = await axeViolations(page, tag);
  check(`A1 ${tag}: axe while open`, !violations.length, violations);

  const listeners = await page.evaluate(() => window.qaListeners());
  const modals = [await editSection(page, tag), await editSection(page, tag)];
  check(`N2 ${tag}: open again after each of two edits, showModal once each`, (await isOpen(page, tag)) && modals.every((count) => count === 1), modals);
  const listenersAfter = await page.evaluate(() => window.qaListeners());
  check(`N2 ${tag}: no document listener left behind`, listenersAfter === listeners, [listeners, listenersAfter]);
  await works(`N2 ${tag}: works after the edits`);

  await fireSection(page, 'deselect', tag);
  check(`N1 ${tag}: deselected, closes`, await waitOpen(page, tag, false));
}

async function checkBlocks(page) {
  const names = await page.evaluate((selector) => Array.from(document.querySelectorAll(selector), ({ id, className }) => id || className), BLOCKS);
  for (const [index, name] of names.entries()) {
    await page.evaluate(([selector, position]) => document.querySelectorAll(selector)[position].dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true })), [BLOCKS, index]);
    check(`N3 block selected, cart drawer open: ${name}`, await waitOpen(page, CART.tag, true));
    await fireSection(page, 'deselect', CART.tag);
    check(`N3 section deselected, cart drawer closed: ${name}`, await waitOpen(page, CART.tag, false));
  }
  return names.length;
}

/**
 * N5 by hand as a customer, then A1: an editor open must not send focus back to that earlier button.
 * The "close" event comes in a later task and forgets the button, so an open after it can never fail. Deselect, select,
 * deselect in one task is the only order where the editor open itself has to forget it.
 */
async function checkFocus(page, { tag, trigger }) {
  const button = page.locator(`${trigger}:visible`).first();
  const onButton = () => page.evaluate((selector) => document.activeElement.matches(selector), trigger);
  const focused = () => page.evaluate(() => `${document.activeElement.tagName}.${document.activeElement.className}`);
  await button.click();
  check(`N5 ${tag}: header icon opens`, await waitOpen(page, tag, true));
  await settle(page, tag);
  await page.keyboard.press('Escape');
  const closed = await waitOpen(page, tag, false);
  await page.waitForTimeout(FOCUS_DELAY);
  check(`N5 ${tag}: Escape closes, focus back on the icon`, closed && (await onButton()), { closed, focus: await focused() });

  await button.focus();
  await page.keyboard.press('Space');
  check(`N5 ${tag}: Space on the header icon opens`, await waitOpen(page, tag, true));

  const states = await page.evaluate((name) => {
    const wrapper = document.querySelector(name).closest('[id^="shopify-section-"]');
    const dialog = document.querySelector(`${name} > dialog`);
    const sectionId = wrapper.id.slice('shopify-section-'.length);
    return ['deselect', 'select', 'deselect'].map((type) => {
      wrapper.dispatchEvent(new CustomEvent(`shopify:section:${type}`, { bubbles: true, detail: { sectionId } }));
      // the browser itself gives focus back to the icon here: only a focus() by the drawer may bring it there again
      if (!dialog.open) document.activeElement.blur();
      return dialog.open;
    });
  }, tag);
  await page.waitForTimeout(FOCUS_DELAY);
  check(`A1 ${tag}: editor open and close, focus not sent to the earlier icon`, states.join() === 'false,true,false' && !(await onButton()), { states, focus: await focused() });
  if (await isOpen(page, tag)) await page.keyboard.press('Escape');
}

async function checkCartPage(page) {
  await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
  if (!(await page.locator('cart-page').count())) throw new Error('no <cart-page> on /cart');
  await fireSection(page, 'select', CART.tag);
  check('N4 /cart: section selected, drawer opens', await waitOpen(page, CART.tag, true));
  await fireSection(page, 'deselect', CART.tag);
  check('N4 /cart: deselected, drawer closed', await waitOpen(page, CART.tag, false));
  const link = await page.evaluate((selector) => {
    const icon = document.querySelector(selector);
    let isIntercepted = null;
    window.addEventListener('click', (event) => { isIntercepted = event.defaultPrevented; event.preventDefault(); }, { once: true });
    icon.click();
    return { role: icon.getAttribute('role'), haspopup: icon.getAttribute('aria-haspopup'), isIntercepted };
  }, CART.trigger);
  check('N4 /cart: header icon is still a plain link', !link.role && !link.haspopup && link.isIntercepted === false && !(await isOpen(page, CART.tag)), link);
}

async function prepare(page) {
  await page.context().addInitScript(instrument);
  let swapped = 0;
  if (assetDir) {
    await page.route(/\/(cart|search)-drawer\.js(\?|$)/, (route) => {
      swapped += 1;
      const name = nodePath.basename(new URL(route.request().url()).pathname);
      return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(nodePath.join(assetDir, name), 'utf8') });
    });
  }
  await seedCart(page, { lines: 1 });
  const modules = [];
  page.on('request', (request) => { if (/(cart-drawer-update|search-drawer-results)\.js/.test(request.url())) modules.push(request.url()); });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1000);
  if (assetDir && swapped < 2) throw new Error(`replacement scripts loaded: ${swapped}/2`);
  check('P1 no drawer module requested at load', !modules.length, modules.length);
}

(async () => {
  const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width: 1440, height: 900 } });
  try {
    await prepare(page);
    const word = await page.evaluate(async () => (await (await fetch('/cart.js')).json()).items[0].product_title.split(/\s+/).find((part) => part.length > 2));
    await checkUnknownSection(page);
    await checkSelect(page, CART, async (label) => {
      const result = await pressPlus(page);
      check(`${label}: one press on + adds one`, result.added === 1 && result.changes === 1, result);
    });
    await checkSelect(page, SEARCH, async (label) => check(`${label}: typing gives results`, await searchFinds(page, word), word));
    const blocks = await checkBlocks(page);
    // a customer's page: without the text typed above (the first Escape in a search field only clears the field)
    await page.reload({ waitUntil: 'load' });
    await checkFocus(page, CART);
    await checkFocus(page, SEARCH);
    await checkCartPage(page);
    if (!blocks) throw new Error('no block in the cart drawer: N3 not tested');
    console.log(`${browserName}: FAIL=${failed}`);
    process.exitCode = failed ? 1 : 0;
  } finally {
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })).catch((error) => console.error('cart not cleared:', error.message));
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 2; });
