/* FIX-76 on the REAL storefront: a cart note typed before cart-drawer-update.js is there, or when it never comes. /cart.js is the judge.
   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 CART_VARIANT_IDS=<two in-stock variant ids> QA_BASE=http://127.0.0.1:9239 \
   node tools/qa/cart-note-early.cjs [chromium|firefox|webkit] [width=1440] [only: regexp on the case name]
   WebKit: QA_BASE=https://127.0.0.1:9242. DRAFT_DIR=<folder> serves the drafts of cart-page.js, cart-drawer.js, cart-drawer-update.js found there.
   FIX-78 (N2, N3, N4 cases): a request never answered is given up after 15 s; leaving while a number is being sent.
   Every case seeds its own cart and empties it afterwards. Exit 0 pass, 1 fail. */
const fs = require('fs');
const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const [browserName = 'chromium', widthArg = '1440', only = ''] = process.argv.slice(2);
const width = Number(widthArg);
const isPhone = width < 768;
const NOTE_UPDATE = /\/cart\/update\.js/;
const draft = (file) => process.env.DRAFT_DIR && fs.existsSync(path.join(process.env.DRAFT_DIR, file))
  && { contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(process.env.DRAFT_DIR, file), 'utf8') };
const SPECIAL = 'He said "hi" & it\'s <b>bold</b> = 100% + 1\nGiao giờ hành chính, cảm ơn ạ';
let failed = 0;
const check = (name, ok, detail) => { if (!ok) failed += 1; console.log(ok ? 'PASS' : 'FAIL', `[${browserName} ${width}]`, name, JSON.stringify(detail)); };

async function open(where, { module = 'fast', delay = 3000, note = '' } = {}) {
  const contextOptions = isPhone ? { hasTouch: true, ...(browserName === 'firefox' ? {} : { isMobile: true }) } : {};
  const opened = await openPreview({ path: '/collections/all', browserName, viewport: { width, height: isPhone ? 812 : 900 }, contextOptions });
  const { page } = opened;
  await seedCart(page, { lines: 2, qty: 1 });
  const setNote = (text) => page.evaluate((body) => fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: body }) }).then((r) => r.status), text);
  if (note) await setNote(note);
  const log = { errors: [], posts: [], module: 0 };
  page.on('pageerror', (e) => log.errors.push(e.message.slice(0, 160)));
  page.on('request', (r) => { if (r.method() === 'POST' && NOTE_UPDATE.test(r.url())) log.posts.push(r.postData()); });
  for (const file of ['cart-page.js', 'cart-drawer.js']) {
    if (draft(file)) await page.route((url) => url.pathname.endsWith('/' + file), (route) => route.fulfill(draft(file)));
  }
  await page.route(/\/cart-drawer-update\.js/, async (route) => {
    log.module += 1;
    if (module === 'broken') return route.abort();
    if (module === 'slow') await new Promise((resolve) => setTimeout(resolve, delay));
    if (!draft('cart-drawer-update.js')) return route.continue().catch(() => {});
    log.draft = true;
    return route.fulfill(draft('cart-drawer-update.js')).catch(() => {});
  });
  await page.goto(new URL(where === 'page' ? '/cart' : '/collections/all', page.url()).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.querySelectorAll('.shopify-pc__banner__dialog').forEach((d) => d.remove()); return Promise.all(['cart-page', 'cart-drawer'].filter((n) => document.querySelector(n)).map((n) => customElements.whenDefined(n))).then(() => true); });
  const press = (locator) => (isPhone ? locator.tap() : locator.click());
  const field = page.locator(where === 'page' ? 'cart-page [name="note"]' : '#CartDrawer-Note');
  const sheet = page.locator('dialog[data-cart-tool]:has(#CartDrawer-Note)');
  const openDrawer = async () => { await press(page.locator('[data-cart-drawer-trigger]:visible').first()); await page.locator('#CartDrawer-Viewport, cart-drawer > dialog[open]').first().waitFor(); };
  const openNote = async () => { await press(page.locator('cart-drawer [commandfor="' + await sheet.getAttribute('id') + '"][command="show-modal"]')); await field.waitFor(); };
  const closeNote = async () => { await press(sheet.locator('[command="close"], [command="request-close"], [data-overlay-close]').filter({ visible: true }).first()); await sheet.waitFor({ state: 'hidden' }); };
  // the next thing the shopper does on /cart: a press elsewhere
  const blur = () => press(page.locator('h1').first());
  const enter = async (text) => { if (where === 'drawer') await openNote(); await field.fill(text); };
  const leaveField = () => (where === 'drawer' ? closeNote() : blur());
  const serverNote = () => page.evaluate(() => fetch('/cart.js', { headers: { accept: 'application/json' } }).then((r) => r.json()).then((c) => c.note || ''));
  const settled = async (want, ms = 8000) => { const end = Date.now() + ms; let got; do { await page.waitForTimeout(500); try { got = await serverNote(); } catch { got = undefined; } } while (got !== want && Date.now() < end); return got; };
  const follow = async () => {
    if (where === 'drawer') await press(page.locator('#CartDrawer-ViewCart'));
    else {
      await field.evaluate((f) => { const a = document.createElement('a'); a.href = '/collections/all'; a.id = 'qa-link'; a.textContent = 'qa link'; a.style.cssText = 'display:block;padding:12px'; f.after(a); });
      await press(page.locator('#qa-link'));
    }
    await page.waitForURL((u) => u.pathname === (where === 'drawer' ? '/cart' : '/collections/all'));
  };
  if (where === 'drawer') await openDrawer();
  return { ...opened, log, field, sheet, setNote, press, enter, leaveField, blur, follow, openNote, closeNote, serverNote, settled };
}

// type, then leave the page at once: a press on a link while the note is focused (/cart), or close + View cart (drawer)
const leaveAtOnce = (where, module) => async () => {
  const t = await open(where, { module });
  await t.enter('leave at once');
  if (where === 'drawer') await t.closeNote();
  await t.follow();
  const got = await t.settled('leave at once');
  return [t, got === 'leave at once', { got, posts: t.log.posts.length }];
};

const twice = (where) => async () => {
  const t = await open(where, { module: 'slow', delay: 9000 });
  let count = 0;
  // A reaches the store after B: the last one typed must still win
  await t.page.route(NOTE_UPDATE, async (route) => { count += 1; if (count === 1) await new Promise((r) => setTimeout(r, 2500)); return route.continue().catch(() => {}); });
  await t.enter('note A'); await t.leaveField(); await t.enter('note B'); await t.leaveField();
  await t.page.waitForTimeout(5000);
  const got = await t.settled('note B');
  return [t, got === 'note B', { got, posts: t.log.posts }];
};

const exact = (where, text, before) => async () => {
  const t = await open(where, { module: 'slow', delay: 9000, note: before });
  await t.enter(text); await t.leaveField(); await t.follow();
  const got = await t.settled(text);
  return [t, got === text, { got }];
};

const attached = (where) => async () => {
  const t = await open(where);
  if (where === 'page') await t.page.locator('.main-cart [data-quantity-field]').first().focus();
  await t.page.waitForTimeout(2500);
  t.log.posts.length = 0;
  await t.enter('first'); await t.leaveField(); await t.settled('first'); await t.page.waitForTimeout(1000);
  const first = t.log.posts.length;
  if (where === 'drawer') await t.openNote();
  await t.field.focus(); await t.leaveField(); await t.page.waitForTimeout(1500);
  const unchanged = t.log.posts.length - first;
  await t.enter('second'); await t.leaveField(); const got = await t.settled('second'); await t.page.waitForTimeout(1000);
  const second = t.log.posts.length - first - unchanged;
  return [t, got === 'second' && first === 1 && unchanged === 0 && second === 1, { got, first, unchanged, second }];
};

const refused = (where, module) => async () => {
  const t = await open(where, { module, delay: 3000 });
  await t.page.route(NOTE_UPDATE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
  await t.page.evaluate(() => {
    window.qaSaid = [];
    const live = document.querySelector('#CartDrawer-Live');
    if (live) new MutationObserver(() => live.textContent && window.qaSaid.push(live.textContent)).observe(live, { childList: true, characterData: true, subtree: true });
  });
  await t.enter('refused note'); await t.leaveField(); await t.page.waitForTimeout(6000);
  const state = await t.field.evaluate((f) => ({ value: f.value, def: f.defaultValue, said: window.qaSaid, lines: Array.from(document.querySelectorAll('[data-note-error]'), (l) => l.textContent.trim()), expected: document.querySelector('cart-drawer')?.dataset.errorNote }));
  const got = await t.serverNote();
  const isKept = state.value === 'refused note' && state.def === '' && got === '';
  const isTold = where === 'page' || (state.said.length === 1 && state.lines.every((l) => l === state.expected));
  return [t, isKept && isTold, { ...state, expected: undefined, got, posts: t.log.posts.length }];
};

const CASES = {
  'N1/N2 page fast: type, press a link': leaveAtOnce('page', 'fast'),
  'N2 page slow: type, press a link': leaveAtOnce('page', 'slow'),
  'N2 page broken: type, press a link': leaveAtOnce('page', 'broken'),
  'N2 page: type, history Back while focused': async () => {
    const t = await open('page');
    await t.enter('back at once');
    await t.page.evaluate(() => history.back());
    await t.page.waitForURL((u) => u.pathname !== '/cart');
    const got = await t.settled('back at once');
    return [t, got === 'back at once', { got }];
  },
  'N2 drawer fast: type, close, View cart': leaveAtOnce('drawer', 'fast'),
  'N1/N2 drawer slow: type, close, View cart': leaveAtOnce('drawer', 'slow'),
  'N2 drawer broken: type, close, View cart': leaveAtOnce('drawer', 'broken'),
  'N3 page: A then B, A arrives last': twice('page'),
  'N3 drawer: A then B, A arrives last': twice('drawer'),
  'N3 page: emptied note': exact('page', '', 'old note'),
  'N3 drawer: emptied note': exact('drawer', '', 'old note'),
  'N3 page: quotes, tags, new line, Vietnamese': exact('page', SPECIAL, ''),
  'N3 drawer: quotes, tags, new line, Vietnamese': exact('drawer', SPECIAL, ''),
  'N4 page attached: one request per edit': attached('page'),
  'N4 drawer attached: one request per edit': attached('drawer'),
  'N5 page: 500 keeps the text unsaved': refused('page', 'fast'),
  'N5 drawer broken: 500, said once': refused('drawer', 'broken'),
  'N5 drawer slow: 500, said once': refused('drawer', 'slow'),
  'P1 no note request on load': async () => {
    const t = await open('page');
    await t.page.waitForTimeout(3000);
    return [t, t.log.posts.length === 0 && t.log.module === 0, { posts: t.log.posts.length, module: t.log.module }];
  },
};

/* ---- added by functional-qa (FIX-76): Checkout at once, offline, the 5 s ceiling, focus, Back with the module attached ---- */
const noteOf = (body) => {
  const multi = body.match(/name="note"\r\n\r\n([\s\S]*?)\r\n--/);
  const value = multi ? multi[1] : new URLSearchParams(body).get('note');
  return value === null ? null : value.replace(/\r\n/g, '\n');
};
// Checkout is never reached: the POST is read and answered 204
const catchCheckout = async (page) => {
  const sent = [];
  await page.route((url) => url.pathname === '/cart', (route) => {
    const body = route.request().postData() || '';
    if (route.request().method() !== 'POST' || !/checkout/.test(body)) return route.fallback();
    sent.push(noteOf(body));
    return route.fulfill({ status: 204 });
  });
  return sent;
};
const checkoutAtOnce = (where, module) => async () => {
  const t = await open(where, { module, delay: 9000, note: 'old note' });
  const sent = await catchCheckout(t.page);
  await t.enter('checkout at once');
  if (where === 'drawer') await t.closeNote();
  await t.press(t.page.locator((where === 'page' ? '.main-cart' : 'cart-drawer') + ' [name="checkout"]').first());
  await t.page.waitForTimeout(3000);
  const got = await t.settled('checkout at once');
  return [t, sent.length === 1 && sent[0] === 'checkout at once' && got === 'checkout at once', { sent, got, posts: t.log.posts.length }];
};

const offline = (where) => async () => {
  const t = await open(where, { module: 'broken' });
  await t.context.setOffline(true);
  await t.enter('offline note'); await t.leaveField(); await t.page.waitForTimeout(2500);
  const state = () => t.field.evaluate((f) => ({ value: f.value, def: f.defaultValue, lines: Array.from(document.querySelectorAll('[data-note-error]'), (l) => l.textContent.trim()) }));
  const away = await state();
  await t.context.setOffline(false);
  const stored = await t.serverNote();
  await t.enter('online again'); await t.leaveField();
  const got = await t.settled('online again'); await t.page.waitForTimeout(800);
  const back = await state();
  const isTold = where === 'page' || (away.lines.length > 0 && away.lines.every((l) => l !== ''));
  const ok = away.value === 'offline note' && away.def === '' && stored === '' && isTold && got === 'online again' && back.lines.every((l) => l === '');
  return [t, ok, { away, stored, got, linesAfter: back.lines }];
};

const quantities = (page) => page.evaluate(() => fetch('/cart.js', { headers: { accept: 'application/json' } }).then((r) => r.json()).then((c) => c.items.map((i) => i.quantity)));
// presses + on the first line and times how long until /cart.js has the wanted number
const plus = async (t, where, want, limit = 14000) => {
  const start = Date.now();
  await t.press(t.page.locator((where === 'page' ? '.main-cart' : 'cart-drawer') + ' [data-quantity-action="increase"]').first());
  let got;
  do { await t.page.waitForTimeout(250); got = await quantities(t.page); } while (got[0] !== want && Date.now() - start < limit);
  return { got, ms: Date.now() - start };
};
// the write of the note is never answered: every one, or only the first (the loader's)
const hang = async (t, onlyFirst) => { let n = 0; let at = 0; await t.page.route(NOTE_UPDATE, (route) => { n += 1; if (onlyFirst && n > 1) return route.continue().catch(() => {}); at = Date.now(); }); return Object.assign(() => n, { at: () => at }); };
// the queue gives a request up 15 s after sending it (N2, N3)
const isAtLimit = (ms, requests = 1) => ms > 15000 * requests - 1000 && ms < 15000 * requests + 1500 + 500 * requests;
const ceiling = (where, onlyFirst) => async () => {
  const t = await open(where, { module: 'slow', delay: 1500 });
  const hung = await hang(t, onlyFirst);
  // on /cart only the loader sends the note; the module of the drawer sends it again, and that write is in the queue
  const isQueued = where === 'drawer' && !onlyFirst;
  await t.enter('hung note'); await t.leaveField();
  const first = await plus(t, where, 2, 30000);
  const waited = Date.now() - hung.at();
  const second = await plus(t, where, 3);
  const value = await t.field.evaluate((f) => f.value);
  const isOnTime = isQueued ? hung() === 2 && isAtLimit(waited) : first.ms > 3000 && first.ms < 8500;
  const ok = isOnTime && first.got[0] === 2 && second.got[0] === 3 && second.ms < 4000 && value === 'hung note';
  return [t, ok, { hung: hung(), first, waited, second, value }];
};
const attach = async (t, where) => {
  if (where === 'page') await t.page.locator('.main-cart [data-quantity-field]').first().focus();
  await t.page.waitForFunction((h) => !!document.querySelector(h).api, where === 'page' ? 'cart-page' : 'cart-drawer');
};
const sentence = (t, where, name) => t.page.evaluate(([h, n]) => document.querySelector(h).dataset[n], [where === 'page' ? 'cart-page' : 'cart-drawer', name]);
const busyCount = (page) => page.evaluate(() => document.querySelectorAll('cart-page [aria-busy="true"], cart-drawer [aria-busy="true"]').length);
// like listen(), but it also hears a region that a redraw has put there afterwards
const hear = (page) => page.evaluate(() => {
  window.qaSaid = [];
  const selector = '[aria-live], [role="status"], [role="alert"]';
  const last = new Map();
  new MutationObserver((records) => {
    const regions = new Set();
    for (const { target, addedNodes } of records) {
      const region = (target.nodeType === 1 ? target : target.parentElement)?.closest(selector);
      if (region) regions.add(region);
      for (const node of addedNodes) if (node.nodeType === 1) node.querySelectorAll(selector).forEach((found) => regions.add(found));
    }
    for (const region of regions) {
      const text = region.textContent.trim();
      if (text && last.get(region) !== text) window.qaSaid.push((region.id || region.className) + ': ' + text.slice(0, 400));
      last.set(region, text);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
});
const timesSaid = async (t, text) => (await t.page.evaluate(() => window.qaSaid)).filter((line) => line.includes(text.slice(0, 30)));
const attachedHang = (where) => async () => {
  const t = await open(where);
  await attach(t, where);
  const hung = await hang(t);
  await hear(t.page);
  await t.enter('hung note'); await t.leaveField();
  const pressed = plus(t, where, 2, 30000);
  await t.page.waitForTimeout(1000);
  const before = await focused(t.page);
  const first = await pressed;
  const waited = Date.now() - hung.at();
  await t.page.waitForTimeout(1000);
  const after = await focused(t.page);
  const busy = await busyCount(t.page);
  // /cart has no sentence for a note that was not saved (no data-error-note): nothing to say there
  const noteSentence = await sentence(t, where, 'errorNote');
  const told = noteSentence ? await timesSaid(t, noteSentence) : await t.page.evaluate(() => window.qaSaid);
  const second = await plus(t, where, 3);
  const value = await t.field.evaluate((f) => f.value);
  const ok = hung() === 1 && first.got[0] === 2 && isAtLimit(waited) && second.got[0] === 3 && second.ms < 4000 && value === 'hung note';
  // Safari: a click does not focus the button, it focuses the list around it; the redraw then puts focus on the button pressed
  const isFocusKept = before === after || (browserName === 'webkit' && /^ul#/.test(before) && /^button# Increase quantity/.test(after));
  const isA11y = isFocusKept && !busy && (noteSentence ? told.filter((l) => /live/i.test(l.split(': ')[0])).length === 1 : where === 'page');
  return [t, ok && isA11y, { hung: hung(), first, waited, second, value, before, after, busy, told }];
};

// N3: the first request of each listed kind is never answered. 'refused': the change gets a 422, so /cart.js is read
const silent = (where, kinds) => async () => {
  const t = await open(where);
  await attach(t, where);
  const seen = {};
  const holdFirst = (kind, match, other) => t.page.route(match, (route) => {
    seen[kind] = (seen[kind] || 0) + 1;
    if (seen[kind] > 1) return route.continue().catch(() => {});
    return other ? other(route) : undefined;
  });
  const isRefused = kinds.includes('refused');
  if (isRefused) await holdFirst('refused', /\/cart\/change\.js/, (route) => route.fulfill({ status: 422, contentType: 'application/json', body: '{"description":"qa refused"}' }));
  if (kinds.includes('change')) await holdFirst('change', /\/cart\/change\.js/);
  if (kinds.includes('sections')) await holdFirst('sections', (url) => url.searchParams.has('sections'));
  if (kinds.includes('cart')) await holdFirst('cart', (url) => url.pathname === '/cart.js');
  await hear(t.page);
  const expected = isRefused ? 'qa refused' : await sentence(t, where, 'errorNetwork');
  const scope = where === 'page' ? '.main-cart' : 'cart-drawer';
  await t.page.locator(scope + ' [data-quantity-action="increase"]').first().focus();
  const before = await focused(t.page);
  const start = Date.now();
  await t.page.keyboard.press('Enter');
  const requests = kinds.includes('sections') ? 2 : 1;
  await t.page.waitForFunction((text) => window.qaSaid.some((l) => l.includes(text)), expected.slice(0, 30), { timeout: 15000 * requests + 6000 }).catch(() => {});
  const waited = Date.now() - start;
  await t.page.waitForTimeout(1000);
  const after = await focused(t.page);
  const busy = await busyCount(t.page);
  const told = await timesSaid(t, expected);
  const value = await t.page.locator(scope + ' [data-quantity-field]').first().inputValue();
  const next = await plus(t, where, 2);
  const ok = isAtLimit(waited, requests) && told.length === 1 && before === after && !busy && value === '1' && next.got[0] === 2 && next.ms < 4000;
  return [t, ok, { seen, waited, told, before, after, busy, value, next }];
};

// N4: the server has the new number at once, its answer comes 3 s later. together: the number reaches the server
// only when the note does
const slowChange = async (t, together) => {
  let noteSent;
  const note = new Promise((resolve) => { noteSent = resolve; });
  t.page.on('request', (r) => { if (NOTE_UPDATE.test(r.url())) noteSent(); });
  let n = 0;
  await t.page.route(/\/cart\/change\.js/, async (route) => {
    n += 1;
    if (n > 1) return route.continue().catch(() => {});
    if (together) await Promise.race([note, new Promise((r) => setTimeout(r, 3000))]);
    const response = await route.fetch().catch(() => null);
    if (!together) await new Promise((r) => setTimeout(r, 3000));
    if (response) await route.fulfill({ response }).catch(() => {});
  });
};
const pressPlus = (t, where) => t.press(t.page.locator((where === 'page' ? '.main-cart' : 'cart-drawer') + ' [data-quantity-action="increase"]').first());
const leaveWhileSending = (where, { together = false, edit = true } = {}) => async () => {
  const t = await open(where, { note: 'old note' });
  await attach(t, where);
  await slowChange(t, together);
  // a request sent while the page unloads is not reported to Playwright: the page counts its own, across the navigation
  await t.page.evaluate(() => {
    sessionStorage.qaNotes = 0;
    const send = window.fetch;
    window.fetch = (url, init) => { if (String(url).includes('cart/update.js')) sessionStorage.qaNotes = Number(sessionStorage.qaNotes) + 1; return send(url, init); };
  });
  await pressPlus(t, where);
  await t.page.waitForTimeout(400);
  if (edit) await t.enter('left while sending');
  if (where === 'page') {
    await t.page.evaluate(() => history.back());
    await t.page.waitForURL((u) => u.pathname !== '/cart');
  } else {
    if (edit) await t.closeNote();
    await t.follow();
  }
  await t.page.waitForTimeout(4000);
  const want = edit ? 'left while sending' : 'old note';
  const got = await t.settled(want);
  const counts = await quantities(t.page);
  const posts = await t.page.evaluate(() => Number(sessionStorage.qaNotes));
  return [t, got === want && counts[0] === 2 && posts === (edit ? 1 : 0), { got, counts, posts, draft: !!t.log.draft }];
};
// stands in for a return from bfcache: the page is told it is leaving, and stays
const hideAndStay = async () => {
  const t = await open('page');
  await attach(t, 'page');
  await slowChange(t);
  await pressPlus(t, 'page');
  await t.page.waitForTimeout(400);
  await t.enter('note A');
  await t.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await t.enter('note B'); await t.leaveField();
  await t.page.waitForTimeout(5000);
  const got = await t.settled('note B');
  const value = await t.field.inputValue();
  const counts = await quantities(t.page);
  return [t, got === 'note B' && value === 'note B' && counts[0] === 2, { got, value, counts, posts: t.log.posts }];
};

// every text written into a live region from now on
const listen = (page) => page.evaluate(() => {
  window.qaSaid = [];
  for (const region of document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')) {
    new MutationObserver(() => region.textContent.trim() && window.qaSaid.push((region.id || region.className) + ': ' + region.textContent.trim().slice(0, 80)))
      .observe(region, { childList: true, characterData: true, subtree: true });
  }
});
const focused = (page) => page.evaluate(() => { const a = document.activeElement; return a.localName + '#' + a.id + ' ' + (a.getAttribute('name') || a.getAttribute('href') || a.getAttribute('aria-label') || String(a.className).slice(0, 40)); });
const focusSaved = (where) => async () => {
  const t = await open(where, { module: 'slow', delay: 9000 });
  await t.page.route(NOTE_UPDATE, async (route) => { await new Promise((r) => setTimeout(r, 2000)); return route.continue().catch(() => {}); });
  await listen(t.page);
  await t.enter('focus note');
  await t.page.keyboard.press(where === 'drawer' ? 'Escape' : 'Tab');
  await t.page.waitForTimeout(500);
  const before = await focused(t.page);
  const got = await t.settled('focus note'); await t.page.waitForTimeout(800);
  const after = await focused(t.page);
  const said = await t.page.evaluate(() => window.qaSaid);
  return [t, got === 'focus note' && before === after && said.length === 0, { before, after, said }];
};
const focusAttach = (where) => async () => {
  const t = await open(where, { module: 'slow', delay: 4000 });
  if (where === 'page') await t.page.locator('.main-cart [data-quantity-field]').first().dispatchEvent('pointerover');
  const host = where === 'page' ? 'cart-page' : 'cart-drawer';
  if (where === 'drawer') await t.openNote();
  await listen(t.page);
  await t.field.focus();
  const isAttachedEarly = await t.page.evaluate((h) => !!document.querySelector(h).api, host);
  await t.page.keyboard.type('typed before ');
  const before = await focused(t.page);
  await t.page.waitForFunction((h) => !!document.querySelector(h).api, host, { timeout: 12000 });
  await t.page.waitForTimeout(1000);
  await t.page.keyboard.type('and after');
  const after = await focused(t.page);
  const value = await t.field.inputValue();
  const said = await t.page.evaluate(() => window.qaSaid);
  const posts = t.log.posts.length;
  await t.leaveField();
  const got = await t.settled('typed before and after');
  return [t, !isAttachedEarly && before === after && value === 'typed before and after' && said.length === 0 && got === value, { isAttachedEarly, before, after, value, said, postsWhileTyping: posts, got }];
};

Object.assign(CASES, {
  'CO page broken: type, Checkout at once': checkoutAtOnce('page', 'broken'),
  'CO page slow: type, Checkout at once': checkoutAtOnce('page', 'slow'),
  'CO drawer broken: type, close, Checkout': checkoutAtOnce('drawer', 'broken'),
  'CO drawer slow: type, close, Checkout': checkoutAtOnce('drawer', 'slow'),
  'OFF page broken: offline, then online': offline('page'),
  'OFF drawer broken: offline, then online': offline('drawer'),
  'CAP page: note write never answers, + after 5 s': ceiling('page'),
  'CAP drawer: note write never answers, + after 5 s': ceiling('drawer'),
  'CAP drawer: only the first note write never answers': ceiling('drawer', true),
  'CAP page attached: note write hangs, + still works': attachedHang('page'),
  'CAP drawer attached: note write hangs, + still works': attachedHang('drawer'),
  'N3 page: change.js never answers': silent('page', ['change']),
  'N3 drawer: change.js never answers': silent('drawer', ['change']),
  'N3 drawer: change.js and ?sections= never answer': silent('drawer', ['change', 'sections']),
  'N3 drawer: 422, then cart.js never answers': silent('drawer', ['refused', 'cart']),
  'N4 page: + then type, Back at once': leaveWhileSending('page'),
  'N4 drawer: + then type, close, View cart': leaveWhileSending('drawer'),
  'N4 page: + then Back, note unchanged': leaveWhileSending('page', { edit: false }),
  'N4 page: Back, number and note reach the server together': leaveWhileSending('page', { together: true }),
  'N4 page: pagehide but the page stays, newer note wins': hideAndStay,
  'A1 page: saved, focus stays, silent': focusSaved('page'),
  'A1 drawer: saved, focus stays, silent': focusSaved('drawer'),
  'A1 page: module attaches while typing': focusAttach('page'),
  'A1 drawer: module attaches while typing': focusAttach('drawer'),
  'X8 page attached: type, history Back while focused': async () => {
    const t = await open('page');
    await t.page.locator('.main-cart [data-quantity-field]').first().focus();
    await t.page.waitForFunction(() => !!document.querySelector('cart-page').api);
    await t.enter('attached back');
    await t.page.evaluate(() => history.back());
    await t.page.waitForURL((u) => u.pathname !== '/cart');
    const got = await t.settled('attached back', 5000);
    return [t, got === 'attached back' && t.log.posts.length <= 1, { got, posts: t.log.posts.length }];
  },
  'X8 drawer attached: type, page left while focused': async () => {
    const t = await open('drawer');
    await t.page.waitForFunction(() => !!document.querySelector('cart-drawer').api);
    await t.enter('attached left');
    await t.page.evaluate(() => { location.href = '/cart'; });
    await t.page.waitForURL((u) => u.pathname === '/cart');
    const got = await t.settled('attached left', 5000);
    return [t, got === 'attached left' && t.log.posts.length <= 1, { got, posts: t.log.posts.length }];
  },
  'X8 page attached: focused but not edited, Back: nothing sent': async () => {
    const t = await open('page', { note: 'kept note' });
    await t.page.locator('.main-cart [data-quantity-field]').first().focus();
    await t.page.waitForFunction(() => !!document.querySelector('cart-page').api);
    await t.field.focus();
    t.log.posts.length = 0;
    await t.page.evaluate(() => history.back());
    await t.page.waitForURL((u) => u.pathname !== '/cart');
    await t.page.waitForTimeout(1500);
    const got = await t.serverNote();
    return [t, got === 'kept note' && t.log.posts.length === 0, { got, posts: t.log.posts.length }];
  },
});

(async () => {
  for (const [name, run] of Object.entries(CASES)) {
    if (only && !new RegExp(only).test(name)) continue;
    let t;
    try {
      const [opened, ok, detail] = await run();
      t = opened;
      // WebKit reports a ?sections= request cancelled by leaving the page as a page error; only the N4 cases leave while one runs
      const isCancelled = (message) => browserName === 'webkit' && /^N4 /.test(name) && /\/\?sections=\S+ due to access control checks/.test(message);
      const errors = t.log.errors.filter((message) => !isCancelled(message));
      check(name, ok && !errors.length, { ...detail, module: t.log.module, errors: errors.length ? errors : undefined, cancelled: t.log.errors.length - errors.length || undefined });
      await t.page.unrouteAll({ behavior: 'ignoreErrors' });
      await t.page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then(() => fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"note":""}' })).then(() => true));
    } catch (error) { check(name + ' threw', false, error.message.slice(0, 300)); }
    await t?.browser.close();
  }
  console.log(failed ? `FAILED ${failed}` : 'ALL PASS');
  process.exitCode = failed ? 1 : 0;
})();
