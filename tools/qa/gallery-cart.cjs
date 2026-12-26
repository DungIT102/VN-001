/**
 * gallery-cart.cjs: PRD-25 home-h3 Task.01-02b, N2 và N3 trên /?view=qa-home-h3-gallery (section g1, g2, g3).
 *
 * Chạy (từ gốc repo):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node tools/qa/gallery-cart.cjs <chromium|firefox|webkit> <375|1440> <ca,ca,... | n2 | n3>
 *   WebKit: QA_BASE=https://127.0.0.1:9242. 375 = isMobile + chạm (Firefox: chỉ bề rộng, bấm chuột).
 * Ca n2 (hộp thoại "Shop 3 products" của g1: qa-one-image, qa-sold-out, qa-ten-sizes đổi sang cỡ khác):
 *   all · one (kiểu drawer, chuột/chạm) · allkey (như all, chỉ bàn phím) · none · noneone (kiểu none)
 *   err (đóng hộp thoại lúc đang gửi, 500 giả lập) · ids (0 id trùng, dialog và label đúng đích)
 *   WebKit bấm chuột rồi Esc: focus ở MAIN là lỗi cũ của cart-drawer.js, in KNOWN và không tính FAIL; allkey thì tính.
 * Ca n3: nojs (tắt JS: bấm từng link của g1, g2, tới đúng trang) · nomodule (chặn product-set.js: form gửi tới /cart)
 * Env: OUT=<thư mục> ảnh chụp · BREAK=<kiểu> phá product-set.js để chứng minh ca bắt được lỗi (phải FAIL):
 *   noclose → all, allkey | noopener: không bắt được, trình duyệt tự trả focus | nonotice → err | oneall → one | noadded → none
 * Thoát: 0 PASS hết, 1 có FAIL, 2 lỗi môi trường. Tự dọn giỏ trước mỗi ca và khi xong.
 */
const { openPreview, settle, safeGoto, safeRequest, check429, QA_BASE } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '1440', caseArg = 'n2'] = process.argv.slice(2);
const width = Number(widthArg);
const GROUPS = { n2: 'all,one,allkey,none,noneone,err,ids', n3: 'nojs,nomodule' };
const names = caseArg.split(',').flatMap((c) => (GROUPS[c] || c).split(','));
const PATH = '/?view=qa-home-h3-gallery';
const DELAY_MS = 2000;
const isTouch = width < 768 && engine !== 'firefox';
const contextOptions = { viewport: { width, height: width < 768 ? 812 : 900 }, ...(isTouch ? { isMobile: true, hasTouch: true } : {}) };
// Theo fixture. Khối b của g2 không có ảnh nên khách không thấy khối đó.
const EXPECTED_LINKS = [
  [[], ['heeled-sandals'], ['qa-one-image', 'qa-sold-out', 'qa-ten-sizes'], ['qa-stock-states', 'qa-over-250', 'qa-no-media', 'qa-one-image', 'qa-ten-sizes', 'heeled-sandals']],
  [['qa-sold-out'], ['qa-over-250', 'qa-one-image']],
];
const BREAKS = {
  noclose: ['dialog?.close();', ''],
  noopener: ['openerFor(dialog, button), () =>', 'button, () =>'],
  nonotice: ['if (state && !isShown(form))', 'if (false)'],
  oneall: ['add(form, body, 1, button);', 'add(form, new FormData(form), 1, button);'],
  noadded: ["if (outcome === 'stay')", 'if (false)'],
};

let page;
let failures = 0;
const net = { delay: 0, fail: false, hits: 0, posts: 0, blocked: 0, pageErrors: [], consoleErrors: [], bad: [] };
const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${width} ${name} ${JSON.stringify(data)}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const press = (locator) => (isTouch ? locator.tap() : locator.click());
const shot = (name) => process.env.OUT && page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${width}.png` });

async function call(url, method = 'get') {
  const res = await safeRequest(page.context().request, method, QA_BASE + url);
  if (res.status() !== 200) throw new Error(`HTTP ${method} ${url} -> ${res.status()}`);
  return res.json();
}
const cart = async () => (await call('/cart.js')).items.map((i) => `${i.variant_id}x${i.quantity}`).sort();

const gallery = () => page.locator('.s-shoppable-gallery').first();
const opener = () => gallery().locator('button[command="show-modal"]').first();
const dialog = () => gallery().locator('dialog').first();
const form = () => dialog().locator('[data-product-set]');
const submit = () => form().locator('[type="submit"]');
const rowOf = (handle) => form().locator('[data-set-item]').filter({ has: page.locator(`a[href*="/products/${handle}"]`) });
const addOne = () => rowOf('qa-ten-sizes').locator('[data-set-add-one]');
const isOpen = () => dialog().evaluate((d) => d.open);
const drawerOpen = () => page.evaluate(() => document.querySelector('cart-drawer dialog').open);
const focus = () => page.evaluate(() => {
  const a = document.activeElement;
  return `${a.tagName} ${(a.getAttribute('aria-label') || '').slice(0, 60)}`.trim();
});
const notice = () => gallery().locator('[data-product-set-notice]');
const noticeText = async () => (await notice().textContent()).trim();
const sent = () => form().evaluate((f) => [...f.querySelectorAll('[name$="[id]"]')].map((x) => `${x.value}x1`).sort());
const waitIdle = async () => {
  await page.waitForFunction((f) => !f.hasAttribute('data-loading'), await form().elementHandle(), { timeout: 15000 });
  await settle(page);
};
/** Phần tử nằm trọn trong màn hình và giữa nó không bị che, KHÔNG tự cuộn. */
const inView = (locator) => locator.evaluate((e) => {
  const b = e.getBoundingClientRect();
  if (!b.height || b.top < 0 || b.bottom > innerHeight) return false;
  return e.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2));
});

async function fresh(afterAdd = 'drawer', { needsScript = true } = {}) {
  Object.assign(net, { delay: 0, fail: false });
  await call('/cart/clear.js', 'post');
  await safeGoto(page, QA_BASE + PATH, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('PASSWORD ' + page.url());
  if ((await cart()).length) throw new Error('cart not empty');
  if (needsScript) {
    await page.waitForFunction(() => document.querySelector('.s-shoppable-gallery [data-product-set]').hasAttribute('data-ready'), null, { timeout: 15000 });
    await page.evaluate((v) => { document.querySelector('cart-drawer').dataset.afterAdd = v; }, afterAdd);
  }
  Object.assign(net, { hits: 0, posts: 0 });
  await settle(page);
}

async function open(isKeyboard) {
  if (isKeyboard) {
    await opener().focus();
    await page.keyboard.press('Enter');
  } else await press(opener());
  await page.waitForFunction((d) => d.open, await dialog().elementHandle(), { timeout: 8000 });
  await settle(page);
}

/** Mở hộp thoại rồi đổi cỡ của qa-ten-sizes; trả variant id mới. */
async function openAndChoose(isKeyboard = false) {
  const name = await opener().getAttribute('aria-label');
  if (!/^Shop 3 products/.test(name)) throw new Error('wrong opener: ' + name);
  await open(isKeyboard);
  const select = rowOf('qa-ten-sizes').locator('select');
  const next = await select.evaluate((s) => [...s.options].filter((o) => !o.disabled && o.value !== s.value)[2].value);
  await select.selectOption(next);
  return next;
}

const allOf = (next, ids) => {
  if (ids.length !== 2 || !ids.includes(`${next}x1`)) throw new Error('form sends ' + ids);
  return ids;
};
const oneOf = (next) => [`${next}x1`];

async function drawerCase(name, button, expectedOf, isKeyboard = false) {
  await fresh('drawer');
  const next = await openAndChoose(isKeyboard);
  const expected = expectedOf(next, await sent());
  if (isKeyboard) {
    await button().focus();
    await page.keyboard.press('Enter');
  } else await press(button());
  await page.waitForFunction(() => document.querySelector('cart-drawer dialog').open, null, { timeout: 15000 });
  await waitIdle();
  const galleryDialogOpen = await isOpen();
  await shot(name);
  const got = await cart();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('cart-drawer dialog').open);
  await settle(page);
  const focusAfterEsc = await focus();
  const isBack = await opener().evaluate((e) => e === document.activeElement);
  const isKnown = engine === 'webkit' && !isKeyboard && focusAfterEsc.startsWith('MAIN');
  report(same(got, expected) && !galleryDialogOpen && net.posts === 1 && (isBack || isKnown), name,
    { got, expected, galleryDialogOpen, posts: net.posts, focusAfterEsc, isBack, ...(isKnown ? { KNOWN: 'cart-drawer.js' } : {}) });
}

async function noneCase(name, button, expectedOf) {
  await fresh('none');
  const next = await openAndChoose();
  const expected = expectedOf(next, await sent());
  await press(button());
  await page.waitForFunction((f) => f.hasAttribute('data-loading') || f.hasAttribute('data-success'), await form().elementHandle(), { timeout: 8000 });
  await waitIdle();
  const status = form().locator('[data-set-status]');
  const text = (await status.textContent()).trim();
  const isSeen = await inView(status);
  await shot(name);
  const state = { galleryDialogOpen: await isOpen(), drawerOpen: await drawerOpen(), text, isSeen, notice: await noticeText() };
  const got = await cart();
  report(same(got, expected) && state.galleryDialogOpen && !state.drawerOpen && /^Added/.test(text) && isSeen && !state.notice && net.posts === 1, name,
    { got, expected, posts: net.posts, ...state });
}

const CASES = {
  all: () => drawerCase('all', submit, allOf),
  one: () => drawerCase('one', addOne, oneOf),
  allkey: () => drawerCase('allkey', submit, allOf, true),
  none: () => noneCase('none', submit, allOf),
  noneone: () => noneCase('noneone', addOne, oneOf),

  async err() {
    await fresh('drawer');
    await openAndChoose();
    Object.assign(net, { delay: DELAY_MS, fail: true });
    await press(submit());
    await page.waitForFunction((f) => f.hasAttribute('data-loading'), await form().elementHandle(), { timeout: 5000 });
    await press(dialog().locator('.overlay-dialog__close'));
    await page.waitForFunction((d) => !d.open, await dialog().elementHandle(), { timeout: 5000 });
    const closedWhileSending = await form().evaluate((f) => f.hasAttribute('data-loading'));
    await waitIdle();
    const shown = { notice: await noticeText(), noticeInView: await inView(notice()), drawerOpen: await drawerOpen() };
    await shot('err-notice');
    await open(false);
    const status = form().locator('[data-set-status]');
    const reopened = {
      text: (await status.textContent()).trim(),
      inView: await inView(status),
      isError: await form().evaluate((f) => f.hasAttribute('data-error')),
      busyButtons: await form().locator('[aria-disabled="true"]').count(),
    };
    await shot('err-form');
    const got = await cart();
    report(net.hits === 1 && closedWhileSending && shown.notice && shown.noticeInView && !shown.drawerOpen
      && reopened.text && reopened.inView && reopened.isError && !reopened.busyButtons && !got.length, 'err',
    { routeHits: net.hits, closedWhileSending, ...shown, reopened, cart: got });
  },

  async ids() {
    await fresh();
    const r = await page.evaluate(() => {
      const count = {};
      document.querySelectorAll('[id]').forEach((e) => { count[e.id] = (count[e.id] || 0) + 1; });
      const inAll = (q) => [...document.querySelectorAll('.s-shoppable-gallery')].flatMap((s) => [...s.querySelectorAll(q)]);
      const target = (id) => document.getElementById(id);
      return {
        sections: document.querySelectorAll('.s-shoppable-gallery').length,
        ids: Object.keys(count).length,
        duplicates: Object.keys(count).filter((id) => count[id] > 1),
        openers: inAll('[command="show-modal"]').length,
        wrongTargets: inAll('[commandfor]').filter((b) => target(b.getAttribute('commandfor'))?.closest('.b-gallery-image') !== b.closest('.b-gallery-image')).length,
        wrongLabels: inAll('label[for]').filter((l) => target(l.htmlFor)?.closest('li') !== l.closest('li')).length,
      };
    });
    report(r.sections === 3 && !r.duplicates.length && !r.wrongTargets && !r.wrongLabels && r.openers === 3, 'ids', r);
  },

  async nojs() {
    await fresh('drawer', { needsScript: false });
    const scriptReady = await page.locator('[data-ready]').count();
    const linksOf = (s, b) => page.locator('.s-shoppable-gallery').nth(s).locator('.b-gallery-image').nth(b).locator('a[href*="/products/"]:visible');
    const images = [];
    for (const [s, blocks] of EXPECTED_LINKS.entries()) {
      const shownCount = await page.locator('.s-shoppable-gallery').nth(s).locator('.b-gallery-image').count();
      if (shownCount !== blocks.length) throw new Error(`section ${s + 1}: ${shownCount} images`);
      for (const [b, handles] of blocks.entries()) {
        const links = await linksOf(s, b).evaluateAll((as) => as.map((a) => new URL(a.href).pathname.split('/').pop()));
        images.push({ image: `g${s + 1}/${b + 1}`, ok: same(links, handles), links });
      }
    }
    await gallery().scrollIntoViewIfNeeded();
    await shot('nojs');
    const arrived = [];
    for (const [s, blocks] of EXPECTED_LINKS.entries()) {
      for (const [b, handles] of blocks.entries()) {
        for (const [i, handle] of handles.entries()) {
          await press(linksOf(s, b).nth(i));
          await page.waitForURL((u) => u.pathname.endsWith(`/products/${handle}`), { timeout: 15000, waitUntil: 'commit' }).catch(() => {});
          arrived.push(new URL(page.url()).pathname.endsWith(`/products/${handle}`));
          await safeGoto(page, QA_BASE + PATH, { waitUntil: 'domcontentloaded' });
        }
      }
    }
    report(scriptReady === 0 && images.every((a) => a.ok) && arrived.length === 13 && arrived.every(Boolean), 'nojs',
      { scriptReady, images, clicked: arrived.length, arrived: arrived.filter(Boolean).length });
  },

  async nomodule() {
    await fresh('drawer', { needsScript: false });
    const next = await openAndChoose();
    const expected = allOf(next, await sent());
    const ready = await form().evaluate((f) => f.hasAttribute('data-ready'));
    const addOneShown = await addOne().isVisible();
    await press(submit());
    await page.waitForURL((u) => /\/cart$/.test(u.pathname), { timeout: 25000 }).catch(() => {});
    await page.waitForLoadState('load');
    const got = await cart();
    await shot('nomodule');
    const onPage = await page.evaluate(() => [...new Set([...document.querySelectorAll('main a[href*="variant="]')].map((a) => new URL(a.href).searchParams.get('variant')))].sort());
    report(net.blocked > 0 && !ready && !addOneShown && /\/cart$/.test(new URL(page.url()).pathname) && same(got, expected) && same(onPage.map((v) => `${v}x1`), expected), 'nomodule',
      { blockedRequests: net.blocked, ready, addOneShown, landed: page.url(), got, expected, onPage });
  },
};

function watch(name) {
  page.on('pageerror', (e) => net.pageErrors.push(`${name}: ${e.message.slice(0, 160)}`));
  page.on('console', (m) => { if (m.type() === 'error') net.consoleErrors.push(`${name}: ${m.text().slice(0, 160)}`); });
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/cart/add')) net.posts += 1; });
  page.on('response', (r) => {
    if (r.status() < 400) return;
    net.bad.push(`${name}: ${r.status()} ${r.url().slice(0, 110)}`);
    try { check429(r.status(), r.url()); } catch (e) { console.error(e.message); }
  });
}

async function setRoutes(name) {
  await page.route('**/cart/add.js', async (route) => {
    net.hits += 1;
    const { delay, fail } = net;
    if (delay) await new Promise((r) => setTimeout(r, delay));
    await (fail ? route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }) : route.continue());
  });
  if (name === 'nomodule') await page.route(/\/product-set\.js/, (route) => { net.blocked += 1; return route.abort(); });
  const broken = BREAKS[process.env.BREAK];
  if (!broken) return;
  await page.route(/\/product-set\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!body.includes(broken[0])) { console.error('BREAK: string not found'); process.exit(2); }
    await route.fulfill({ response, body: body.replace(broken[0], broken[1]) });
  });
}

(async () => {
  const first = await openPreview({ path: PATH, browserName: engine, contextOptions });
  const storageState = await first.context.storageState();
  try {
    for (const name of names) {
      const own = await first.browser.newContext({ ...contextOptions, storageState, ignoreHTTPSErrors: true, javaScriptEnabled: name !== 'nojs' });
      await own.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('newsletter-popup').forEach((n) => n.remove())));
      page = await own.newPage();
      page.setDefaultTimeout(15000);
      net.blocked = 0;
      watch(name);
      await setRoutes(name);
      try { await CASES[name](); } catch (e) {
        if (/429|PASSWORD|net::|not empty|HTTP /.test(e.message)) throw e;
        report(false, name, { error: e.message.slice(0, 300) });
        await shot(`${name}-fail`);
      }
      await call('/cart/clear.js', 'post');
      await own.close();
    }
  } finally {
    console.log('pageerror', JSON.stringify(net.pageErrors), 'console', JSON.stringify([...new Set(net.consoleErrors)]), 'http>=400', JSON.stringify([...new Set(net.bad)]));
    await first.browser.close();
  }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message.slice(0, 400)); process.exit(2); });
