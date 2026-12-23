/**
 * cart-discount.cjs — PRD-20b Task.03a: mã giảm giá ở ngăn giỏ (FD, "/") và trang giỏ (FP, "/cart?view=qa-cart-tools").
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   CART_VARIANT_IDS=id1,id2 node qa/cart-discount.cjs <chế độ…> [--place FD|FP|all] [--width 1440,375] [--browser chromium|webkit]
 * WebKit: chạy nền `H2=1 node qa/gzip-proxy.mjs 9242` rồi QA_BASE=https://127.0.0.1:9242.
 *
 * Chế độ (nhiều chế độ trong một lượt được):
 *   apply    AC-T03a-N1  rỗng, có phẩy, sai, đúng, trùng, gỡ (6 ca × nơi)
 *   replace  AC-T03a-N2  update.js giả lập: mã mới làm mã cũ applicable:false (chỉ FP)
 *   network  AC-T03a-N2  update.js bị abort: câu lỗi mạng, giỏ khớp server (chỉ FP)
 *   two      AC-T03a-N3  QA-ORDER + QA-ORDER-2 thật, gỡ từng mã
 *   keep     AC-T03a-N4  đang gõ ở ô mã / ghi chú rồi vẽ lại giỏ; Tab khỏi ghi chú lưu note
 *   xss      AC-T03a-S1  nhập <img onerror>, và /cart.js giả lập trả mã đó applicable:true
 *   perf     AC-T03a-P1  0 request module lúc tải + 5 s, mở lần đầu 1 / mở lại 0, module chậm 2 s, CLS
 *
 * Mỗi ca in "PASS|FAIL|ERR <AC> <nơi> <rộng> <ca> {số đo}". Thoát 0 PASS, 1 có FAIL, 2 không đo được (429, ERR, thiếu env).
 * Một context mỗi bề rộng, giỏ 2 dòng seed bằng MỘT add.js (cart-drawer-seed.cjs), dọn giỏ + mã cuối lượt.
 * POST được đếm bằng nghe request thật. CLS: in cả clsAll (mọi layout-shift) và clsNoRecentInput; PASS tính theo clsAll.
 */
const { openPreview, settle, STORE, QA_BASE, safeGoto, check429 } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const MODES = { apply: 'N1', replace: 'N2', network: 'N2', two: 'N3', keep: 'N4', xss: 'S1', perf: 'P1' };
const PLACES = {
  FD: { path: '/', host: 'cart-drawer', live: '#CartDrawer-Live', note: '#CartDrawer-Note' },
  FP: { path: '/cart?view=qa-cart-tools', host: 'cart-page', live: '[data-cart-live]', note: 'cart-page [name="note"]' }
};
const CODE_A = 'QA-ORDER';
const CODE_B = 'QA-ORDER-2';
const PAYLOAD = '<img src=x onerror=window.__xss=(window.__xss||0)+1>';
const MODULE = /cart-discount\.js/;
const UPDATE = /\/cart\/update\.js/;
const CART_JS = /\/cart\.js(\?|$)/;
const CART_TRAFFIC = /\/cart(\/[a-z]+)?\.js|[?&]sections=|cart-discount\.js|cart-drawer-update\.js/;

const argv = process.argv.slice(2);
const option = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i < 0 ? fallback : argv.splice(i, 2)[1];
};
const placeArg = option('place', 'all');
const widths = option('width', '1440,375').split(',').map(Number);
const browserName = option('browser', 'chromium');
const modes = argv.length ? argv : [];
const places = placeArg === 'all' ? Object.keys(PLACES) : placeArg.split(',');
if (!modes.length || modes.some((m) => !MODES[m]) || places.some((p) => !PLACES[p])) {
  console.error('Dùng: node qa/cart-discount.cjs <' + Object.keys(MODES).join('|') + '…> [--place FD|FP|all] [--width 1440,375] [--browser chromium|webkit]');
  process.exit(2);
}
if (!QA_BASE || (browserName === 'webkit' && !QA_BASE.startsWith('https:'))) {
  console.error('Không đo được: cần QA_BASE (WebKit: https://127.0.0.1:9242 qua gzip-proxy H2=1).');
  process.exit(2);
}

const tally = { PASS: 0, FAIL: 0, ERR: 0 };
const report = (status, ctx, name, data) => {
  tally[status] += 1;
  console.log([status, 'AC-T03a-' + ctx.ac, ctx.place || '-', ctx.width, name, JSON.stringify(data)].join(' '));
};
const verdict = (ctx, name, checks, data = {}) => {
  const failed = Object.keys(checks).filter((key) => !checks[key]);
  report(failed.length ? 'FAIL' : 'PASS', ctx, name, failed.length ? { failed, ...data } : data);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function watch(page) {
  const net = { posts: [], modules: [], inflight: new Set(), errors: [], blocked: null };
  page.on('request', (r) => {
    const url = r.url();
    if (CART_TRAFFIC.test(url)) net.inflight.add(r);
    if (MODULE.test(url)) net.modules.push(url);
    if (r.method() === 'POST' && UPDATE.test(url)) net.posts.push(r.postDataJSON() || {});
  });
  page.on('requestfinished', (r) => net.inflight.delete(r));
  page.on('requestfailed', (r) => net.inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) net.blocked = r.url(); });
  page.on('pageerror', (e) => net.errors.push(e.message.slice(0, 160)));
  return net;
}

// waits until no cart request has been in flight for `quiet` ms (queue chains leave no longer gap)
async function idle(page, net, { quiet = 1000, timeout = 20000 } = {}) {
  const start = Date.now();
  let since = Date.now();
  while (Date.now() - start < timeout) {
    if (net.blocked) check429(429, net.blocked);
    if (net.inflight.size) since = Date.now();
    else if (Date.now() - since >= quiet) break;
    await page.waitForTimeout(100);
  }
  if (Date.now() - start >= timeout) throw new Error('mạng không yên sau ' + timeout + ' ms');
  await settle(page);
}

const api = async (page, path, body) => {
  const out = await page.evaluate(async ({ path, body }) => {
    const res = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers: { Accept: 'application/json' } });
    return { status: res.status, data: res.status === 429 ? null : await res.json() };
  }, { path, body });
  check429(out.status, STORE + path);
  return out.data;
};
const cartState = async (page) => {
  const c = await api(page, '/cart.js');
  return {
    applicable: (c.discount_codes || []).filter((d) => d.applicable).map((d) => d.code),
    rejected: (c.discount_codes || []).filter((d) => !d.applicable).map((d) => d.code),
    total: c.total_price,
    note: c.note || ''
  };
};
const resetCart = (page) => api(page, '/cart/update.js', { discount: '', note: '' });

const ui = (page, p) => page.evaluate(({ host, live }) => {
  const el = document.querySelector(host);
  const q = (s) => el.querySelector(s);
  const input = q('[data-discount-code]');
  const active = document.activeElement;
  return {
    list: Array.from(el.querySelectorAll('[data-discount-name]'), (n) => n.textContent),
    error: (q('[data-discount-error]') || {}).textContent || '',
    invalid: input ? input.getAttribute('aria-invalid') : null,
    value: input ? input.value : null,
    live: (q(live) || {}).textContent || '',
    total: ((q('[data-cart-total]') || {}).textContent || '').replace(/\D/g, ''),
    texts: Object.assign({}, (q('[data-cart-discount]') || {}).dataset),
    active: active.id || active.tagName,
    open: Array.from(el.querySelectorAll('[data-cart-tool][open]'), (d) => d.dataset.cartTool),
    imgs: el.querySelectorAll('img').length
  };
}, p);
// the shown total has no decimals in VND and two in other currencies; total_price is always in cents
const totalMatches = (shown, total) => Number(shown) === total || Number(shown) * 100 === total;

const input = (p) => p.host + ' [data-discount-code]';
const summary = (p, tool) => p.host + ' [data-cart-tool="' + tool + '"] > summary';

async function openTool(page, p, tool) {
  const isOpen = await page.evaluate(({ host, tool }) => {
    const d = document.querySelector(host + ' [data-cart-tool="' + tool + '"]');
    return d ? d.open : null;
  }, { host: p.host, tool });
  if (isOpen === false) await page.click(summary(p, tool));
}

async function goTo(page, net, p, { discount = true } = {}) {
  await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
  await resetCart(page);
  await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
  if (p.host === 'cart-drawer') await openDrawer(page, net);
  else await idle(page, net);
  if (discount) {
    await openTool(page, p, 'discount');
    await idle(page, net);
  }
}

async function openDrawer(page, net) {
  await page.click('[data-cart-drawer-trigger]');
  await page.locator('cart-drawer [data-cart-tool="discount"] > summary').waitFor({ state: 'visible' });
  await idle(page, net);
}

async function enterCode(page, net, p, code) {
  net.posts.length = 0;
  await page.fill(input(p), code);
  await page.press(input(p), 'Enter');
  await idle(page, net);
}

async function removeCode(page, net, p, code) {
  net.posts.length = 0;
  await page.locator(p.host + ' [data-discount-list] li').filter({ has: page.getByText(code, { exact: true }) }).locator('[data-discount-remove]').click();
  await idle(page, net);
}

// one measured case: the state of screen and server after an action, against what is expected
async function check(page, net, ctx, p, name, { codes, posts, error = '', value, live }) {
  const screen = await ui(page, p);
  const server = await cartState(page);
  const kind = error && screen.texts['text' + error[0].toUpperCase() + error.slice(1)];
  const checks = {
    posts: net.posts.length === posts,
    list: same(screen.list, server.applicable),
    codes: same(server.applicable, codes),
    noRejected: server.rejected.length === 0,
    total: totalMatches(screen.total, server.total),
    error: error ? Boolean(kind) && screen.error === kind.replace('[code]', () => value || '') : screen.error === ''
  };
  if (value !== undefined) checks.textKept = screen.value === value;
  if (live) checks.live = screen.live === (screen.texts['text' + live[0]] || '').replace('[code]', () => live[1]);
  verdict(ctx, name, checks, {
    posts: net.posts.map((b) => b.discount), list: screen.list, server: server.applicable, rejected: server.rejected,
    shown: screen.total, total: server.total, error: screen.error, value: screen.value, live: screen.live
  });
}

const RUN = {
  async apply(page, net, ctx, p) {
    await goTo(page, net, p);
    await enterCode(page, net, p, '');
    await check(page, net, ctx, p, 'empty', { codes: [], posts: 0, error: 'empty', value: '' });
    await enterCode(page, net, p, 'A,B');
    await check(page, net, ctx, p, 'comma', { codes: [], posts: 0, error: 'invalid', value: 'A,B' });
    await enterCode(page, net, p, 'QA-NOPE');
    await check(page, net, ctx, p, 'wrong', { codes: [], posts: 2, error: 'invalid', value: 'QA-NOPE' });
    await enterCode(page, net, p, CODE_A);
    await check(page, net, ctx, p, 'correct', { codes: [CODE_A], posts: 1, value: '', live: ['Applied', CODE_A] });
    await enterCode(page, net, p, CODE_A.toLowerCase());
    await check(page, net, ctx, p, 'duplicate', { codes: [CODE_A], posts: 0, error: 'duplicate', value: CODE_A.toLowerCase() });
    await removeCode(page, net, p, CODE_A);
    await check(page, net, ctx, p, 'remove', { codes: [], posts: 1, live: ['Removed', CODE_A] });
  },

  async replace(page, net, ctx, p) {
    if (p.host !== 'cart-page') return;
    await goTo(page, net, p);
    await enterCode(page, net, p, CODE_A);
    let applied = [CODE_A]; // what the faked server applies; /cart.js must agree or the list is redrawn from the real one
    const entry = (code, applicable) => ({ code, applicable });
    const fakeUpdate = async (route) => {
      const sent = (route.request().postDataJSON() || {}).discount || '';
      const list = sent.includes(CODE_A) ? [entry(CODE_A, false), entry(CODE_B, true)] : [entry(CODE_B, true)];
      applied = [CODE_B];
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ discount_codes: list }) });
    };
    const fakeCart = async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      body.discount_codes = applied.map((code) => entry(code, true));
      await route.fulfill({ response: res, json: body });
    };
    await page.route(UPDATE, fakeUpdate);
    await page.route(CART_JS, fakeCart);
    await enterCode(page, net, p, CODE_B);
    const screen = await ui(page, p);
    const bodies = net.posts.map((b) => b.discount);
    const expected = (screen.texts.textReplaced || '').replace('[code]', CODE_B).replace('[old]', CODE_A);
    verdict(ctx, 'replaced', {
      posts: bodies.length === 2,
      second: bodies[1] === CODE_B,
      live: screen.live === expected && screen.live.includes(CODE_A) && screen.live.includes(CODE_B),
      list: same(screen.list, [CODE_B])
    }, { bodies, live: screen.live, list: screen.list, error: screen.error });
    await page.unroute(UPDATE, fakeUpdate);
    await page.unroute(CART_JS, fakeCart);
  },

  async network(page, net, ctx, p) {
    if (p.host !== 'cart-page') return;
    await goTo(page, net, p);
    await enterCode(page, net, p, CODE_A);
    const abort = (route) => route.abort('failed');
    await page.route(UPDATE, abort);
    await enterCode(page, net, p, CODE_B);
    await check(page, net, ctx, p, 'network-apply', { codes: [CODE_A], posts: 1, error: 'network', value: CODE_B });
    await removeCode(page, net, p, CODE_A);
    await check(page, net, ctx, p, 'network-remove', { codes: [CODE_A], posts: 1, error: 'network' });
    await page.unroute(UPDATE, abort);
  },

  async two(page, net, ctx, p) {
    await goTo(page, net, p);
    await enterCode(page, net, p, CODE_A);
    await check(page, net, ctx, p, 'first', { codes: [CODE_A], posts: 1, value: '', live: ['Applied', CODE_A] });
    await enterCode(page, net, p, CODE_B);
    await check(page, net, ctx, p, 'second', { codes: [CODE_A, CODE_B], posts: 1, value: '', live: ['Applied', CODE_B] });
    await removeCode(page, net, p, CODE_A);
    await check(page, net, ctx, p, 'remove-first', { codes: [CODE_B], posts: 1, live: ['Removed', CODE_A] });
    await removeCode(page, net, p, CODE_B);
    await check(page, net, ctx, p, 'remove-second', { codes: [], posts: 1, live: ['Removed', CODE_B] });
  },

  async keep(page, net, ctx, p) {
    await goTo(page, net, p);
    const redraw = async () => {
      const content = p.host === 'cart-drawer' ? '#CartDrawer-Content' : 'cart-page [data-cart-content]';
      await page.evaluate(({ content, isDrawer }) => {
        document.querySelector(content).firstElementChild.dataset.qaOld = '1';
        document.dispatchEvent(isDrawer ? new Event('cart:refresh') : new CustomEvent('cart:updated', { detail: { source: 'qa' } }));
      }, { content, isDrawer: p.host === 'cart-drawer' });
      await page.locator(content + ' [data-qa-old]').waitFor({ state: 'detached', timeout: 15000 });
      await idle(page, net);
    };
    const caret = (selector) => page.evaluate((selector) => {
      const node = document.querySelector(selector);
      return { value: node.value, start: node.selectionStart, end: node.selectionEnd, focused: document.activeElement === node, id: document.activeElement.id };
    }, selector);
    const typeAndRedraw = async (name, selector, text, tool) => {
      await page.click(selector);
      await page.keyboard.type(text);
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      const before = await caret(selector);
      await redraw();
      const after = await caret(selector);
      const { open } = await ui(page, p);
      verdict(ctx, name, {
        value: after.value === text,
        caret: after.start === text.length - 2 && after.end === text.length - 2,
        focus: after.focused && after.id === before.id,
        open: !tool || open.includes(tool)
      }, { before, after, open });
    };
    await typeAndRedraw('keep-code', input(p), 'halfcode', 'discount');
    const isNoteTool = await page.locator(summary(p, 'note')).count();
    if (isNoteTool) await openTool(page, p, 'note');
    await typeAndRedraw('keep-note', p.note, 'gift wrap', isNoteTool ? 'note' : null);
    await page.keyboard.press('Tab');
    await idle(page, net);
    const server = await cartState(page);
    verdict(ctx, 'note-saved-on-tab', { note: server.note === 'gift wrap' }, { note: server.note });
  },

  async xss(page, net, ctx, p) {
    await goTo(page, net, p);
    await page.evaluate(() => { window.__xss = 0; });
    const probe = () => page.evaluate((host) => ({
      runs: window.__xss || 0,
      injected: document.querySelectorAll(host + ' img[src="x"], ' + host + ' [onerror]').length
    }), p.host);
    const before = await ui(page, p);
    await enterCode(page, net, p, PAYLOAD);
    const typed = await ui(page, p);
    let seen = await probe();
    verdict(ctx, 'typed', {
      noRun: seen.runs === 0, noImg: seen.injected === 0 && typed.imgs === before.imgs, verbatim: typed.value === PAYLOAD
    }, { ...seen, imgs: [before.imgs, typed.imgs], value: typed.value, error: typed.error });
    let hits = 0;
    const fake = async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      body.discount_codes = [{ code: PAYLOAD, applicable: true }];
      hits += 1;
      await route.fulfill({ response: res, json: body });
    };
    await page.route(CART_JS, fake);
    await page.click(summary(p, 'discount')); // close, then reopen: the list is read from /cart.js again
    await page.click(summary(p, 'discount'));
    await idle(page, net);
    const listed = await ui(page, p);
    seen = await probe();
    verdict(ctx, 'faked-code', {
      faked: hits > 0, noRun: seen.runs === 0, noImg: seen.injected === 0 && listed.imgs === before.imgs, verbatim: same(listed.list, [PAYLOAD])
    }, { ...seen, hits, imgs: [before.imgs, listed.imgs], list: listed.list });
    await page.unroute(CART_JS, fake);
  },

  async perf(page, net, ctx, p) {
    const delayModule = async (route) => {
      await new Promise((r) => setTimeout(r, 2000));
      await route.continue();
    };
    await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
    await resetCart(page);
    net.modules.length = 0;
    await page.route(MODULE, delayModule);
    await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
    await page.waitForTimeout(5000);
    verdict(ctx, 'load+5s', { noModule: net.modules.length === 0 }, { requests: net.modules.length });
    if (p.host === 'cart-drawer') await openDrawer(page, net);
    const isSupported = await page.evaluate(() => PerformanceObserver.supportedEntryTypes.includes('layout-shift'));
    const startCls = () => page.evaluate(() => {
      window.__cls = { all: 0, noInput: 0 };
      new PerformanceObserver((list) => list.getEntries().forEach((e) => {
        window.__cls.all += e.value;
        if (!e.hadRecentInput) window.__cls.noInput += e.value;
      })).observe({ type: 'layout-shift' });
    });
    const cls = async (name) => {
      if (!isSupported) return report('ERR', ctx, 'cls-' + name, { reason: browserName + ' không hỗ trợ layout-shift' });
      const v = await page.evaluate(() => { const out = window.__cls; window.__cls = { all: 0, noInput: 0 }; return out; });
      verdict(ctx, 'cls-' + name, { max01: v.all <= 0.1 }, { clsAll: +v.all.toFixed(4), clsNoRecentInput: +v.noInput.toFixed(4) });
    };
    if (isSupported) await startCls();
    net.posts.length = 0;
    await openTool(page, p, 'discount');
    await page.fill(input(p), CODE_A);
    await page.press(input(p), 'Enter'); // module is still 2 s away
    await idle(page, net, { quiet: 2500 });
    const server = await cartState(page);
    verdict(ctx, 'early-enter', { onePost: net.posts.length === 1, applied: same(server.applicable, [CODE_A]) },
      { posts: net.posts.map((b) => b.discount), server: server.applicable, url: page.url().replace(STORE, '') });
    await cls('open-apply');
    await removeCode(page, net, p, CODE_A);
    await cls('remove');
    await page.click(summary(p, 'discount'));
    await page.click(summary(p, 'discount'));
    await idle(page, net);
    verdict(ctx, 'module-requests', { once: net.modules.length === 1 }, { requestsAfterFirstOpenAndReopen: net.modules.length });
    await page.unroute(MODULE, delayModule);
  }
};

(async () => {
  for (const width of widths) {
    const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height: width < 768 ? 812 : 900 } });
    const net = watch(page);
    try {
      await seedCart(page, { lines: 2 });
      for (const mode of modes) {
        for (const place of places) {
          const ctx = { ac: MODES[mode], place, width };
          try {
            await RUN[mode](page, net, ctx, PLACES[place]);
          } catch (error) {
            if (/BLOCKED_429/.test(error.message)) throw error;
            report('ERR', ctx, mode, { error: error.message.split('\n').slice(0, 4).join(' | ').slice(0, 400) });
          }
          await page.unrouteAll({ behavior: 'ignoreErrors' });
        }
      }
      await resetCart(page);
      await api(page, '/cart/clear.js', {});
    } finally {
      if (net.errors.length) console.log('INFO pageerror ' + width + ' ' + JSON.stringify(net.errors));
      await browser.close();
    }
  }
  console.log('TỔNG ' + JSON.stringify(tally) + ' ' + browserName);
  process.exit(tally.FAIL ? 1 : tally.ERR || !tally.PASS ? 2 : 0);
})().catch((error) => {
  console.error('Không đo được: ' + error.message.slice(0, 400));
  process.exit(2);
});
