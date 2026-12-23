/**
 * cart-line-key.cjs — PRD-20b Task.03c: a line with an automatic discount gets a NEW key after every quantity change.
 * Checks that the cart drawer follows the new keys (Cart AJAX API, real storefront).
 *
 * Run from tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/cart-line-key.cjs [k2,k3,k4,f2,f3,f4,f5,f6]
 *   k2: two discounted lines of one variant (told apart by a line property): fast "+" on both, then remove the first.
 *   k3: keyboard "+" once: focus stays on the "+" of that line after the redraw.
 *   k4: 9999 -> 422 message on that line, then a normal change works.
 *   f2: a line that can no longer be told apart is clicked: nothing is written, the cart is redrawn and the customer is told.
 *   f3: 422, then GET cart.js is aborted / 429 / without items: the 422 message stays and the cart is redrawn.
 *   f4: change.js 200 without items: cart:updated fires once, no network error.
 *   f5: an action waiting behind a change that loses its line: not written, the customer is told.
 *   f6: actions waiting on (or pressed on) a line the customer just removed: not written, no error.
 * Env CART_UPDATE_SRC: local file served instead of cart-drawer-update.js (to reproduce against an older copy).
 * Env CART_LINE_VARIANT: variant id that has an automatic discount (default 68913452024104).
 * Prints PASS/FAIL per check; exit 1 on any FAIL. Clears the cart when done.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');

const VARIANT = Number(process.env.CART_LINE_VARIANT || 68913452024104);
const CASES = (process.argv[2] || 'k2,k3,k4,f2,f3,f4,f5,f6').split(',');
let failures = 0;
let responses = [];

const check = (name, isOk, detail) => {
  if (!isOk) failures += 1;
  console.log((isOk ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail));
};

const seed = (page, tags) => page.evaluate(async ({ id, tags }) => {
  await fetch('/cart/clear.js', { method: 'POST' });
  const items = tags.map((qa) => ({ id, quantity: 1, properties: { qa } }));
  const res = await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
  if (!res.ok) throw new Error('add.js ' + res.status);
}, { id: VARIANT, tags });

const serverLines = (page) => page.evaluate(async () => (await (await fetch('/cart.js')).json()).items
  .map((item) => ({ tag: item.properties.qa, quantity: item.quantity, key: item.key, discounts: item.discounts.length })));

const domLines = (page) => page.locator('cart-drawer [data-key]').evaluateAll((lines) => lines.map((line) => ({
  key: line.dataset.key,
  quantity: Number(line.querySelector('[data-quantity-field]').value),
  error: line.querySelector('[id^="CartLine-Error-"]').textContent
})));

const idle = async (page) => {
  await page.waitForTimeout(800);
  await page.waitForFunction(() => !document.querySelector('#CartDrawer-Content[aria-busy]'), null, { timeout: 15000 });
  await page.waitForTimeout(700);
};

const open = async (page, tags) => {
  await seed(page, tags);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1000);
  await page.locator('[data-cart-drawer-trigger]').first().click();
  await page.locator('cart-drawer [data-quantity-field]').first().waitFor();
  await page.waitForTimeout(800);
  responses = [];
  return serverLines(page);
};

// holds every change.js request long enough to act while it is in flight; change(data) edits the response of the first
const slowChanges = async (page, change) => {
  let count = 0;
  await page.route(/\/cart\/change/, async (route) => {
    count += 1;
    const isEdited = Boolean(change) && count === 1;
    const res = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (!isEdited) return route.fulfill({ response: res });
    const data = await res.json();
    change(data);
    return route.fulfill({ response: res, json: data });
  });
};

const button = (page, index, action) => page.locator('cart-drawer [data-key]').nth(index).locator('[data-quantity-action="' + action + '"]');

// DOM and server agree line by line, and no request was refused for a stale key
const checkSame = async (page, name, expected) => {
  const server = await serverLines(page);
  const dom = await domLines(page);
  const got = server.map((line) => line.tag + ':' + line.quantity);
  const isSameAsDom = dom.length === server.length && dom.every((line, i) => line.key === server[i].key && line.quantity === server[i].quantity);
  check(name, got.join() === expected.join() && isSameAsDom && !responses.includes(400),
    { expected, server: got, dom: dom.map((line) => line.quantity), isSameAsDom, responses });
};

const cases = {
  async k2(page) {
    const start = await open(page, ['a', 'b']);
    check('k2 seed: two discounted lines', start.length === 2 && start.every((line) => line.discounts > 0), start.map((line) => line.discounts));
    const [first, second] = start.map((line) => line.tag);
    for (const index of [0, 0, 0, 1, 1]) await button(page, index, 'increase').click({ noWaitAfter: true });
    await idle(page);
    await checkSame(page, 'k2 fast + on both lines', [first + ':4', second + ':3']);
    responses = [];
    await button(page, 0, 'increase').click({ noWaitAfter: true });
    await button(page, 1, 'increase').click({ noWaitAfter: true });
    await page.locator('cart-drawer [data-key]').nth(0).locator('.cart-line-item__remove').click({ noWaitAfter: true });
    await idle(page);
    await checkSame(page, 'k2 + + then remove first', [second + ':4']);
  },
  async k3(page) {
    const [{ tag }] = await open(page, ['a']);
    await button(page, 0, 'increase').focus();
    await page.keyboard.press('Enter');
    await idle(page);
    const focus = await page.evaluate(() => {
      const node = document.activeElement;
      const line = node.closest('[data-key]');
      return { action: node.dataset.quantityAction || null, key: line && line.dataset.key, tag: node.tagName, id: node.id };
    });
    const [line] = await serverLines(page);
    check('k3 focus on "+" of the line', focus.action === 'increase' && focus.key === line.key, focus);
    await checkSame(page, 'k3 quantity', [tag + ':2']);
  },
  async k4(page) {
    const [{ tag }] = await open(page, ['a']);
    // a first change gives the line a key the page did not load with
    await button(page, 0, 'increase').click();
    await idle(page);
    const field = page.locator('cart-drawer [data-quantity-field]').first();
    const refuse = async () => {
      responses = [];
      await field.fill('9999');
      await field.press('Enter');
      await idle(page);
    };
    await refuse();
    // the store may cap the line at its stock while refusing, so the quantity is compared with the server
    const [server] = await serverLines(page);
    const [refused] = await domLines(page);
    check('k4 422 message on the line', responses.includes(422) && refused.error !== '' && refused.quantity === server.quantity,
      { error: refused.error, server: server.quantity, responses });
    responses = [];
    await field.fill('2');
    await field.press('Enter');
    await idle(page);
    await checkSame(page, 'k4 change after 422', [tag + ':2']);
    // two lines share the stock: capping one can remove the other, so the line may not be told apart
    await open(page, ['a', 'b']);
    await refuse();
    const lines = await domLines(page);
    const live = await page.locator('#CartDrawer-Live').textContent();
    const shown = lines.filter((line) => line.error !== '').length;
    check('k4 two lines: message not lost, not on another line', responses.includes(422) && (shown === 1 ? lines[0].error !== '' : live !== ''),
      { errors: lines.map((line) => line.error), live });
  },
  async f2(page) {
    await open(page, ['a', 'b']);
    const network = await page.locator('cart-drawer').getAttribute('data-error-network');
    // both re-keyed lines come back with other quantities (none can be matched) and the redraw fails
    await page.route(/\/cart\/change/, async (route) => {
      const res = await route.fetch();
      const data = await res.json();
      data.items = data.items.map((item) => ({ ...item, key: item.key + 'x', quantity: item.quantity + 5 }));
      delete data.sections;
      await route.fulfill({ response: res, json: data });
    });
    await page.route(/[?&]sections=/, (route) => route.abort());
    await button(page, 0, 'increase').click();
    await idle(page);
    await page.unroute(/\/cart\/change/);
    await page.unroute(/[?&]sections=/);
    await page.locator('#CartDrawer-Live').evaluate((node) => { node.textContent = ''; });
    responses = [];
    await button(page, 1, 'increase').click();
    await idle(page);
    const live = await page.locator('#CartDrawer-Live').textContent();
    const server = await serverLines(page);
    const dom = await domLines(page);
    check('f2 lost line: no write, redrawn, customer told',
      responses.length === 0 && live === network && dom.every((line, i) => line.key === server[i].key), { live, responses });
  },
  async f3(page) {
    const broken = {
      abort: (route) => route.abort(),
      429: (route) => route.fulfill({ status: 429, contentType: 'text/html', body: 'Too many requests' }),
      'no items': (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    };
    for (const [name, handler] of Object.entries(broken)) {
      await open(page, ['a']);
      const network = await page.locator('cart-drawer').getAttribute('data-error-network');
      // only the module's GET: the checks below read the cart through the same URL
      await page.route(/\/cart\.js$/, handler);
      const redraw = page.waitForRequest(/[?&]sections=/, { timeout: 15000 }).then(() => true, () => false);
      const field = page.locator('cart-drawer [data-quantity-field]').first();
      await field.fill('9999');
      await field.press('Enter');
      const isRedrawn = await redraw;
      await idle(page);
      await page.unroute(/\/cart\.js$/);
      const [line] = await domLines(page);
      const [server] = await serverLines(page);
      const live = await page.locator('#CartDrawer-Live').textContent();
      const shown = line.error || live;
      check('f3 cart.js ' + name + ': 422 message kept, cart redrawn',
        responses.includes(422) && shown !== '' && shown !== network && isRedrawn && line.key === server.key && line.quantity === server.quantity,
        { error: line.error, live, isRedrawn, responses });
    }
  },
  async f4(page) {
    await open(page, ['a']);
    await page.evaluate(() => {
      window.qaUpdated = 0;
      document.addEventListener('cart:updated', () => { window.qaUpdated += 1; });
    });
    await page.route(/\/cart\/change/, async (route) => {
      const res = await route.fetch();
      const data = await res.json();
      delete data.items;
      await route.fulfill({ response: res, json: data });
    });
    await button(page, 0, 'increase').click();
    await idle(page);
    await page.unroute(/\/cart\/change/);
    const [line] = await domLines(page);
    const count = await page.evaluate(() => window.qaUpdated);
    check('f4 change.js 200 without items: cart:updated once', count === 1 && line.error === '' && line.quantity === 2,
      { count, error: line.error, quantity: line.quantity });
  },
  async f5(page) {
    await open(page, ['a', 'b']);
    const network = await page.locator('cart-drawer').getAttribute('data-error-network');
    await slowChanges(page, (data) => {
      data.items = data.items.map((item) => ({ ...item, key: item.key + 'x', quantity: item.quantity + 5 }));
      delete data.sections;
    });
    await button(page, 0, 'increase').click();
    await page.waitForTimeout(300);
    await button(page, 1, 'increase').click();
    await page.waitForTimeout(2500);
    await idle(page);
    await page.unroute(/\/cart\/change/);
    const live = await page.locator('#CartDrawer-Live').textContent();
    check('f5 waiting action on a lost line: not written, customer told', responses.length === 1 && live === network, { live, responses });
  },
  async f6(page) {
    const press = (index, action) => button(page, index, action).click({ noWaitAfter: true });
    const remove = (index) => page.locator('cart-drawer [data-key]').nth(index).locator('.cart-line-item__remove').click({ noWaitAfter: true });
    const run = async (name, act, requests) => {
      await open(page, ['a', 'b']);
      const network = await page.locator('cart-drawer').getAttribute('data-error-network');
      await slowChanges(page);
      await act();
      await page.waitForTimeout(4000);
      await idle(page);
      await page.unroute(/\/cart\/change/);
      const live = await page.locator('#CartDrawer-Live').textContent();
      const errors = (await domLines(page)).map((line) => line.error).join('');
      check(name, responses.length === requests && !responses.includes(400) && live !== network && errors === '', { live, errors, responses });
    };
    await run('f6 "+" waiting on the removed line: no error', async () => {
      await remove(0);
      await page.waitForTimeout(300);
      await press(0, 'increase');
    }, 1);
    await run('f6 "+" pressed on the removed line before the redraw: no error', async () => {
      await remove(0);
      await page.waitForTimeout(300);
      const second = page.waitForRequest(/\/cart\/change/); // sent only once the removal is answered
      await press(1, 'increase');
      await second;
      await page.waitForTimeout(300);
      await press(0, 'increase');
    }, 2);
  }
};

(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', browserName: 'chromium', viewport: { width: 1440, height: 900 }, noPopup: true });
  const source = process.env.CART_UPDATE_SRC;
  if (source) {
    const body = fs.readFileSync(source, 'utf8');
    await page.route(/cart-drawer-update\.js/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body }));
  }
  page.on('response', (res) => { if (/\/cart\/change/.test(res.url())) responses.push(res.status()); });
  try {
    for (const name of CASES) {
      try {
        await cases[name](page);
      } catch (error) {
        check(name + ' run', false, error.message.split('\n')[0]);
      }
    }
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  } finally {
    await browser.close();
  }
  console.log('FAIL=' + failures);
  process.exit(failures ? 1 : 0);
})().catch((error) => { console.error(error.message); process.exit(2); });
