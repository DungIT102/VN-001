/**
 * cart-sheets.cjs — PRD-20c Task.03a: bảng ghi chú đơn hàng trong ngăn giỏ, trên trang thật.
 * Từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 CART_VARIANT_IDS=a,b QA_NO_POPUP=1 MSYS_NO_PATHCONV=1
 *   node qa/cart-sheets.cjs <note|early|redraw|live> [--browser chromium|webkit] [--width 1440|375] [--only <chuỗi trong tên ca>]
 *   note    T03a-N1: đóng bằng X / Esc / bấm nền -> ngăn còn mở, focus về nút, 1 POST, /cart.js khớp; không sửa 0 POST; POST 500
 *   early   T03a-N2: cart-drawer-update.js bị giữ 3 s (kể cả bảng còn mở lúc module gắn); module bị chặn -> FIX-76: lưu được thì không dòng lỗi, POST 500 mới hiện (một lần); Checkout gửi note
 *   redraw  T03a-N3: change.js chậm 2 s, mở bảng và gõ; giỏ thành trống; cartDrawer.close() khi bảng mở
 *   live    vùng #CartDrawer-Live khi change.js thành công / 422 giả / lỗi mạng lúc bảng đang mở
 * OLD=<thư mục> phục vụ cart-drawer.js, cart-drawer-update.js từ thư mục đó (đối chứng code cũ: ca phải FAIL).
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242).
 * Thoát 0 PASS · 1 FAIL · 2 lỗi công cụ, hoặc một route làm chậm/lỗi khớp 0 lần. Dọn giỏ và ghi chú khi xong.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, check429, safeGoto, markBlocked, STORE } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0] || 'note';
const browserName = flag('browser', 'chromium');
const width = Number(flag('width', '1440'));
const only = flag('only', '');
const OLD = process.env.OLD || '';
const OLD_FORM = process.env.OLD_FORM || ''; // FIX-49 A/B: 1 = serve '/' with the drawer form as the hand-written tag it was, 0 = same route, nothing changed
const IDS = (process.env.CART_VARIANT_IDS || '').split(',').filter(Boolean).map(Number);

const DRAWER = '#CartDrawer-Dialog';
const SHEET = '#CartDrawer-NoteSheet';
const OPENER = '#CartDrawer-Note-Open';
const FIELD = '#CartDrawer-Note';
const UPDATE = /\/cart\/update(\.js)?(\?|$)/;
const CHANGE = /\/cart\/change(\.js)?(\?|$)/;
const MODULE = /\/cart-drawer-update\.js(\?|$)/;

let failed = 0;
let unmatched = 0;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const report = (label, ok, data) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${OLD ? '[OLD] ' : ''}${mode} ${browserName} ${width} ${label} ${JSON.stringify(data)}`);
};

const cart = async (page, url, body) => {
  const out = await page.evaluate(async ({ url, body }) => {
    const res = await fetch('/' + url, {
      method: body ? 'POST' : 'GET',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, data: res.ok ? await res.json() : null };
  }, { url, body });
  check429(out.status, STORE + '/' + url);
  if (!out.data) throw new Error(url + ' ' + out.status);
  return out.data;
};

const reset = async (page, lines = 2) => {
  await cart(page, 'cart/clear.js', {});
  await cart(page, 'cart/update.js', { note: '' });
  if (lines) await cart(page, 'cart/add.js', { items: IDS.slice(0, lines).map((id) => ({ id, quantity: 1 })) });
};

/** A route that counts its matches; done() removes it and reports a tool error when it never matched. */
const inject = async (page, pattern, handler) => {
  const state = { hits: 0 };
  const run = (route) => {
    state.hits += 1;
    return handler(route);
  };
  await page.route(pattern, run);
  state.done = async () => {
    await page.unroute(pattern, run);
    if (!state.hits) {
      unmatched += 1;
      console.log(`TOOL ${mode} route ${pattern} matched 0 times`);
    }
  };
  return state;
};

/** Fresh page on "/" with a seeded cart, live region and submit recorders, drawer opened by a real click. */
const start = async (ctx, { lines = 2, attached = true, before } = {}) => {
  const { page, seen } = ctx;
  await safeGoto(page, STORE + '/', { waitUntil: 'load' });
  await reset(page, lines);
  const injected = before ? await before() : null;
  await safeGoto(page, STORE + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => customElements.get('cart-drawer'));
  await page.evaluate(() => {
    window.qaLive = [];
    const live = document.querySelector('#CartDrawer-Live');
    new MutationObserver(() => {
      if (live.textContent) window.qaLive.push({ text: live.textContent, locked: !!document.querySelector('dialog[data-cart-tool][open]') });
    }).observe(live, { childList: true, characterData: true, subtree: true });
    window.addEventListener('submit', (event) => {
      window.qaSubmit = {
        button: event.submitter && event.submitter.name,
        note: new FormData(event.target, event.submitter).getAll('note'),
        prevented: event.defaultPrevented,
      };
      event.preventDefault(); // measured here: WebKit gives an empty postData, and checkout is not needed
    });
  });
  seen.posts.length = 0;
  ctx.clickAt = Date.now();
  await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().click();
  await page.waitForSelector(DRAWER + '[open]');
  if (attached) await page.waitForFunction(() => document.querySelector('cart-drawer').api);
  await settle(page, DRAWER);
  return injected;
};

const openSheet = async (page) => {
  await page.locator(OPENER).click();
  await page.waitForSelector(SHEET + '[open]');
  await settle(page, SHEET);
};

const closeSheet = async (page, how) => {
  // what the page received, printed when the sheet does not close
  await page.evaluate((how) => {
    window.qaClose = [how];
    ['pointerdown', 'click', 'keydown'].forEach((type) => window.addEventListener(type, (event) => {
      window.qaClose.push([type, event.target.id || event.target.localName, Math.round(event.clientX), Math.round(event.clientY)].join(' '));
    }, { capture: true, once: true }));
  }, how);
  if (how === 'x') await page.locator(SHEET + ' button[command="close"]').click();
  else if (how === 'esc') await page.keyboard.press('Escape');
  else {
    const box = await page.locator(SHEET).boundingBox();
    const view = page.viewportSize();
    const point = box.x > 40 ? { x: box.x / 2, y: view.height / 2 } : { x: view.width / 2, y: box.y / 2 };
    await page.mouse.click(point.x, point.y);
  }
  await page.waitForSelector(SHEET + ':not([open])', { state: 'attached' });
  await settle(page, SHEET);
};

const state = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const active = document.activeElement;
  const field = q('#CartDrawer-Note');
  const line = q('#CartDrawer-Note-Error');
  return {
    drawer: q('#CartDrawer-Dialog').open,
    sheet: q('#CartDrawer-NoteSheet').open,
    openDialogs: document.querySelectorAll('dialog[open]').length,
    focus: !active || active === document.body ? 'body' : active.id || (active.className && String(active.className).split(' ')[0]) || active.localName,
    value: field.value,
    caret: field.selectionStart,
    line: line ? line.textContent : null,
    live: window.qaLive.map((w) => (w.locked ? 'LOCKED ' : '') + w.text),
    errorText: q('cart-drawer').dataset.errorNote || '',
  };
});

const count = (list, text) => list.join(' | ').split(text).length - 1;
const serverNote = async (page) => (await cart(page, 'cart.js')).note || '';
const QUIET = 1500; // window in which an unwanted extra request or write would show

const note = {
  async saves(ctx) {
    const { page, seen } = ctx;
    for (const how of ['x', 'esc', 'backdrop']) {
      if (only && !`save-${how}`.includes(only)) continue;
      await start(ctx);
      await openSheet(page);
      const openedFocus = (await state(page)).focus;
      await page.keyboard.type('gift & wrap');
      await closeSheet(page, how);
      await sleep(QUIET);
      const s = await state(page);
      const server = await serverNote(page);
      report(`save-${how}`, openedFocus === 'CartDrawer-Note' && s.drawer && !s.sheet && s.focus === 'CartDrawer-Note-Open' && seen.posts.length === 1 && seen.posts[0] === 'gift & wrap' && server === 'gift & wrap' && s.line === '',
        { openedFocus, drawer: s.drawer, sheet: s.sheet, focus: s.focus, posts: seen.posts, server, line: s.line });
      // untouched: reopen the saved note and close it the same way
      seen.posts.length = 0;
      await openSheet(page);
      await closeSheet(page, how);
      await sleep(QUIET);
      const t = await state(page);
      report(`untouched-${how}`, t.drawer && !t.sheet && t.focus === 'CartDrawer-Note-Open' && seen.posts.length === 0, { drawer: t.drawer, focus: t.focus, posts: seen.posts });
    }
  },
  async fail500(ctx) {
    const { page, seen } = ctx;
    for (const how of ['x', 'esc', 'backdrop']) {
      if (only && !`500-${how}`.includes(only)) continue;
      await start(ctx);
      const broken = await inject(page, UPDATE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
      await openSheet(page);
      await page.keyboard.type('gift');
      await closeSheet(page, how);
      await sleep(QUIET + 500);
      let s = await state(page);
      const posts = seen.posts.slice();
      await broken.done();
      report(`500-${how}`, broken.hits >= 1 && s.drawer && !s.sheet && s.focus === 'CartDrawer-Note-Open' && s.value === 'gift' && s.line === s.errorText && s.errorText !== '' && count(s.live, s.errorText) === 1 && !s.live.some((t) => t.startsWith('LOCKED')),
        { hits: broken.hits, posts, focus: s.focus, value: s.value, line: s.line, live: s.live });
      seen.posts.length = 0;
      await openSheet(page);
      await closeSheet(page, how);
      await sleep(QUIET);
      s = await state(page);
      const server = await serverNote(page);
      report(`500-retry-${how}`, server === 'gift' && s.line === '' && seen.posts.length === 1 && count(s.live, s.errorText) === 1,
        { posts: seen.posts, server, line: s.line, live: s.live });
    }
  },
};

const early = {
  async held(ctx) {
    const { page, seen } = ctx;
    for (const [name, how] of [['held-x', 'x'], ['held-esc', 'esc'], ['held-backdrop', 'backdrop'], ['held-still-open', null]]) {
      if (only && !name.includes(only)) continue;
      let release = 0;
      let hitAt = 0;
      let free;
      const gate = new Promise((done) => { free = done; }); // opened once the customer part is done
      const slow = await start(ctx, {
        attached: false,
        before: () => inject(page, MODULE, async (route) => {
          hitAt = Date.now();
          await Promise.all([sleep(3000), gate]);
          release = Date.now();
          await route.continue();
        }),
      });
      await openSheet(page);
      await page.keyboard.type('gift');
      if (how) await closeSheet(page, how);
      const s = await state(page);
      const isAttachedAtClose = await page.evaluate(() => !!document.querySelector('cart-drawer').api);
      const postsBefore = seen.posts.length;
      free();
      const ms = { requestAfterClick: hitAt - ctx.clickAt, readAfterRequest: Date.now() - hitAt };
      await page.waitForFunction(() => document.querySelector('cart-drawer').api, null, { timeout: 10000 });
      await sleep(QUIET);
      let mid = null;
      if (!how) {
        mid = seen.posts.length; // nothing is sent while the customer is still typing
        await closeSheet(page, 'esc');
        await sleep(QUIET);
      }
      const t = await state(page);
      const server = await serverNote(page);
      await slow.done();
      report(name, slow.hits >= 1 && release > 0 && !isAttachedAtClose && postsBefore === (how ? 1 : 0) && (how ? !s.sheet && s.drawer : s.sheet && mid === 0) && seen.posts.length === 1 && server === 'gift' && t.line === '',
        { ms, hits: slow.hits, attachedAtClose: isAttachedAtClose, afterClose: { sheet: s.sheet, drawer: s.drawer, focus: s.focus }, postsBefore, postsWhileOpen: mid, posts: seen.posts, server, line: t.line, focus: t.focus });
    }
  },
  // FIX-76: without the module the loader saves the note itself (form post): the error line shows only if that fails
  async blocked(ctx) {
    const { page } = ctx;
    for (const [outcome, how] of [['saved', 'x'], ['saved', 'esc'], ['saved', 'backdrop'], ['500', 'x'], ['500', 'esc'], ['500', 'backdrop']]) {
      const name = outcome === 'saved' ? `blocked-${how}` : `blocked-500-${how}`;
      if (only && !name.includes(only)) continue;
      const sent500 = [];
      const posts = [];
      const count76 = (req) => { if (req.method() === 'POST' && UPDATE.test(req.url())) posts.push(req.postData()); };
      let failing = null;
      const block = await start(ctx, { attached: false, before: async () => {
        if (outcome === '500') failing = await inject(page, UPDATE, (route) => { sent500.push(1); return route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }); });
        return inject(page, MODULE, (route) => route.abort());
      } });
      page.on('request', count76);
      await openSheet(page);
      await page.keyboard.type('gift');
      await closeSheet(page, how);
      await sleep(QUIET);
      let s = await state(page);
      const expected = outcome === 'saved' ? '' : s.errorText;
      const said = () => (s.errorText ? count(s.live, s.errorText) : 0);
      const first = { hits: block.hits, drawer: s.drawer, sheet: s.sheet, focus: s.focus, value: s.value, line: s.line, live: s.live };
      const okFirst = s.drawer && !s.sheet && s.focus === 'CartDrawer-Note-Open' && s.value === 'gift' && s.errorText !== '' && s.line === expected && said() === (outcome === 'saved' ? 0 : 1);
      await openSheet(page);
      await closeSheet(page, how);
      await sleep(500);
      s = await state(page);
      const server = await serverNote(page);
      await page.locator('#CartDrawer-Footer button[name="checkout"]').click();
      await page.waitForFunction(() => window.qaSubmit, null, { timeout: 5000 }).catch(() => {});
      const sent = await page.evaluate(() => window.qaSubmit || null);
      page.off('request', count76);
      await block.done();
      if (failing) await failing.done();
      // after a failure the second close may try once more
      const okPosts = outcome === 'saved' ? posts.length === 1 && server === 'gift' : posts.length >= 1 && server === '';
      report(name, block.hits >= 1 && okFirst && said() === (outcome === 'saved' ? 0 : 1) && okPosts && !!sent && sent.button === 'checkout' && !sent.prevented && sent.note.join() === 'gift',
        { ...first, saidAfterSecondClose: said(), posts, server, submit: sent });
    }
  },
};

const slowChange = (page, outcome) => inject(page, CHANGE, async (route) => {
  await sleep(2000);
  if (outcome === 'net') return route.abort();
  if (outcome === '422') {
    return route.fulfill({ status: 422, contentType: 'application/json', body: '{"status":422,"message":"Cart Error","description":"QA only 1 left"}' });
  }
  return route.continue();
});

const chainDone = async (page) => {
  await page.waitForFunction(() => !document.querySelector('#CartDrawer-Content[aria-busy]'), null, { timeout: 12000 });
  await sleep(500); // say() writes 50 ms later
};

const redraw = {
  async plus(ctx) {
    const { page, seen } = ctx;
    await start(ctx);
    const slow = await slowChange(page, 'ok');
    await page.evaluate(() => { window.qaOpener = document.querySelector('#CartDrawer-Note-Open'); });
    await page.locator(DRAWER + ' [data-quantity-action="increase"]').first().click();
    await openSheet(page);
    await page.keyboard.type('gift');
    await page.keyboard.press('ArrowLeft');
    const isStillOld = await page.evaluate(() => window.qaOpener.isConnected);
    await page.waitForFunction(() => !window.qaOpener.isConnected, null, { timeout: 12000 });
    await chainDone(page);
    let s = await state(page);
    const under = { redrawnAfterTyping: isStillOld, sheet: s.sheet, value: s.value, caret: s.caret, focus: s.focus };
    await closeSheet(page, 'esc');
    await sleep(QUIET);
    s = await state(page);
    const isNew = await page.evaluate(() => document.activeElement === document.querySelector('#CartDrawer-Note-Open') && document.activeElement !== window.qaOpener);
    const server = await serverNote(page);
    await slow.done();
    report('plus', isStillOld && under.sheet && under.value === 'gift' && under.caret === 3 && under.focus === 'CartDrawer-Note' && isNew && s.drawer && server === 'gift' && seen.posts.length === 1,
      { under, after: { focus: s.focus, onNewOpener: isNew, drawer: s.drawer, value: s.value }, posts: seen.posts, server });
  },
  async empty(ctx) {
    const { page, seen } = ctx;
    await start(ctx, { lines: 1 });
    const slow = await slowChange(page, 'ok');
    await page.locator(DRAWER + ' [data-quantity-action="decrease"]').first().click();
    await openSheet(page);
    await page.keyboard.type('gift');
    await page.waitForSelector('.cart-drawer__empty-message', { timeout: 12000 });
    await chainDone(page);
    await sleep(QUIET);
    const s = await state(page);
    const server = await serverNote(page);
    await slow.done();
    report('empty', !s.sheet && s.drawer && s.focus !== 'body' && s.openDialogs === 1,
      { sheet: s.sheet, drawer: s.drawer, focus: s.focus, openDialogs: s.openDialogs, posts: seen.posts, server, live: s.live });
  },
  async codeClose(ctx) {
    const { page } = ctx;
    await start(ctx);
    await openSheet(page);
    await page.keyboard.type('gift');
    await page.evaluate(() => document.querySelector('cart-drawer').close());
    await page.waitForFunction(() => !document.querySelector('dialog[open]'), null, { timeout: 5000 }).catch(() => {});
    await settle(page);
    const s = await state(page);
    const clickable = await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().click({ timeout: 3000 })
      .then(() => page.waitForSelector(DRAWER + '[open]', { timeout: 3000 }))
      .then(() => true, () => false);
    report('code-close', s.openDialogs === 0 && clickable, { openDialogs: s.openDialogs, focus: s.focus, clickable, server: await serverNote(page) });
  },
};

const live = Object.fromEntries(['ok', '422', 'net'].map((outcome) => [outcome, async (ctx) => {
  const { page } = ctx;
  await start(ctx);
  let said = outcome === 'ok'
    ? await page.getAttribute('#CartDrawer-Content', 'data-live-updated')
    : outcome === '422' ? 'QA only 1 left' : await page.getAttribute('cart-drawer', 'data-error-network');
  const slow = await slowChange(page, outcome);
  await page.locator(DRAWER + ' [data-quantity-action="increase"]').first().click();
  await openSheet(page);
  await page.waitForResponse((r) => CHANGE.test(r.url()), { timeout: outcome === 'net' ? 100 : 8000 }).catch(() => {});
  await sleep(outcome === 'net' ? 2000 : 0);
  await chainDone(page);
  const open = await state(page);
  await closeSheet(page, 'esc');
  await sleep(QUIET);
  const closed = await state(page);
  // the sentence carries the new item count: read it from the redrawn content
  if (outcome === 'ok') {
    // apply() keeps the old #CartDrawer-Content element, so ask the server for the sentence of the new cart
    said = await page.evaluate(async () => {
      const id = document.querySelector('cart-drawer').dataset.sectionId;
      const data = await (await fetch('/?sections=' + encodeURIComponent(id))).json();
      return new DOMParser().parseFromString(data[id], 'text/html').querySelector('#CartDrawer-Content').dataset.liveUpdated;
    });
  }
  await slow.done();
  report(outcome, !!said && open.sheet && open.live.length === 0 && closed.live.length === 1 && count(closed.live, said) === 1 && !closed.live[0].startsWith('LOCKED'),
    { expect: said, whileOpen: open.live, afterClose: closed.live, sheetStayed: open.sheet });
}]));

const MODES = { note, early, redraw, live };

(async () => {
  if (!MODES[mode] || IDS.length < 2) throw new Error('mode note|early|redraw|live và CART_VARIANT_IDS=a,b');
  const height = width < 500 ? 740 : 900;
  const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height } });
  const seen = { posts: [], errors: [] };
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => seen.errors.push(error.message));
  page.on('response', (res) => {
    if (res.status() === 429 && res.url().startsWith(STORE)) markBlocked(res.url());
  });
  page.on('request', (req) => {
    if (req.method() !== 'POST' || !UPDATE.test(req.url())) return;
    let body = null;
    try { body = JSON.parse(req.postData() || 'null'); } catch (e) { body = Object.fromEntries(new URLSearchParams(req.postData())); /* form post of the loader (FIX-76) */ }
    // the script's own reset writes an empty note before the drawer opens; seen.posts is cleared after it
    if (body && 'note' in body) seen.posts.push(body.note);
  });
  const oldHits = {};
  if (OLD) {
    for (const file of ['cart-drawer.js', 'cart-drawer-update.js']) {
      await page.route(new RegExp('/' + file.replace('.', '\\.') + '(\\?|$)'), (route) => {
        oldHits[file] = (oldHits[file] || 0) + 1;
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(OLD, file)) });
      });
    }
  }
  if (OLD_FORM) {
    await page.route((url) => url.pathname === '/' && !url.search, async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const tag = /<form [^>]*id="CartDrawer-Form"[^>]*>(<input type="hidden"[^>]*>)*/;
      const body = OLD_FORM === '1' ? html.replace(tag, '<form id="CartDrawer-Form" action="/cart" method="post" novalidate>') : html;
      if (tag.test(html) && (OLD_FORM === '0' || body !== html)) oldHits.form = (oldHits.form || 0) + 1;
      return route.fulfill({ response, body });
    });
  }
  try {
    const served =await page.evaluate(async () => {
      const src = document.querySelector('cart-drawer').dataset.updateSrc;
      return (await (await fetch(src)).text()).includes('returnToOpener');
    });
    console.log(`served cart-drawer-update has t03a code: ${served}`);
    for (const [name, run] of Object.entries(MODES[mode])) {
      // note/early filter their own loop with --only; the others filter by function name
      if (only && (mode === 'redraw' || mode === 'live') && !name.includes(only)) continue;
      try {
        await run({ page, seen });
      } catch (error) {
        if (/BLOCKED_429|password/.test(error.message)) throw error;
        const at = await page.evaluate(() => ({ close: window.qaClose, url: location.href, module: !!document.querySelector('cart-drawer')?.api, dialogs: Array.from(document.querySelectorAll('dialog[open]'), (dialog) => dialog.id), focus: document.activeElement?.id || document.activeElement?.localName, opener: !!document.querySelector('#CartDrawer-Note-Open') })).catch((reason) => reason.message);
        report(`${name} (ca dừng)`, false, { error: error.message.split('\n').slice(0, 4).join(' / '), at });
        await page.unrouteAll({ behavior: 'ignoreErrors' });
      }
    }
    console.log(`pageerrors ${JSON.stringify(seen.errors)}${OLD || OLD_FORM ? ' oldHits ' + JSON.stringify(oldHits) : ''}`);
    if (seen.errors.length) failed += 1;
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await safeGoto(page, STORE + '/', { waitUntil: 'load' });
    await reset(page, 0);
    await browser.close();
  }
  if (OLD && !Object.keys(oldHits).length) unmatched += 1;
  console.log(`done failed=${failed} unmatched=${unmatched}`);
  process.exit(unmatched ? 2 : failed ? 1 : 0);
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
