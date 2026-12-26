/**
 * outfits-resilience.cjs: PRD-25 home-h3 Task.03-04, N5 (file JS bị chặn, bấm trước khi JS gắn) và N6 (Back, BFCache,
 * vòng đời theme editor, liên kết tới một bộ, asset khác tên miền). Trang /?view=qa-home-h3-outfits; setting "sau khi thêm" đặt
 * tạm bằng data-after-add trên cart-drawer.
 *
 * Chạy (từ gốc repo):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node tools/qa/outfits-resilience.cjs <chromium|firefox|webkit> <375|1440> <ca,ca,... | n5 | back | sim | editor | links | cross>
 *   WebKit: QA_BASE=https://127.0.0.1:9242 (gzip-proxy H2=1). 375 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Ca:
 *   n5     = b-product-set · b-product-card · b-section-tabs · b-product-tabs · b-cart-drawer (chặn file) · earlytab · earlysubmit
 *            (năm file trễ 3 s): đổi sang bộ b, đổi một ô chọn, bấm mọi nút "Add" nhìn thấy, gửi cả bộ, so /cart.js
 *   back   = backsend (add.js đã tới máy chủ, trả lời giữ ≥ 2 s và tới khi trang mới mở; bấm link; goBack thật) · backpage
 *            (setting "page") · backprice (T10). Playwright KHÔNG khôi phục từ BFCache (đã thử 3 trình duyệt, kể cả bỏ cờ,
 *            đặt prefs, bỏ no-store): log in persisted=false; trang được tải lại. Trang giữ nguyên chỉ có ở nhóm sim.
 *   sim    = abortfirst · hidefirst · pending · stray · idle · pagesetting · dialog: pagehide/pageshow persisted GIẢ LẬP
 *   editor = outer (outerHTML 3 lần) · selectafter · selectbefore · selectchild · reattach
 *   links  = hash · link · linkagain (đã mở b bằng link, bấm tab a, bấm lại đúng link đó) · url
 *   cross  = asset JS của theme nằm ở cdn.shopify.com giả lập
 * Env:
 *   BREAK=<kiểu>  phá file JS trên đường tải, ca ghi cạnh phải FAIL:
 *     ready → b-cart-drawer | nohash → earlytab, hash | nolink → linkagain | noback → pending | nostale → abortfirst, dialog | strayclears → stray
 *     twice → pagesetting | always → idle | nosync → backprice | double → outer | norequest → selectbefore | badimport → cross
 * Thoát: 0 mọi ca PASS, 1 có FAIL, 2 lỗi môi trường. Tự dọn giỏ trước mỗi ca và khi xong.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, check429, QA_BASE } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '1440', caseArg = 'n5'] = process.argv.slice(2);
const width = Number(widthArg);
const GROUPS = {
  n5: 'b-product-set,b-product-card,b-section-tabs,b-product-tabs,b-cart-drawer,earlytab,earlysubmit',
  back: 'backsend,backpage,backprice',
  sim: 'abortfirst,hidefirst,pending,stray,idle,pagesetting,dialog',
  editor: 'outer,selectafter,selectbefore,selectchild,reattach',
  links: 'hash,link,linkagain,url',
};
const names = caseArg.split(',').flatMap((c) => (GROUPS[c] || c).split(','));
const HOME = '/?view=qa-home-h3-outfits';
const FILES = ['product-set.js', 'product-card.js', 'section-tabs.js', 'product-tabs.js', 'cart-drawer.js'];
const FAKE_BASE = '//cdn.shopify.com/s/files/qa-cross/assets/';
const THEME_JS = /(?:https?:)?(?:\/\/[^"'\s/]+)?\/cdn\/shop\/t\/\d+\/assets\/([a-z0-9._-]+\.js)/g;
const isTouch = width < 768 && engine !== 'firefox';

const BREAKS = {
  ready: ['product-set.js', 'const isReady = Boolean(usableQuickAdd());', 'const isReady = true;'],
  noback: ['product-set.js', 'if (!event.persisted) return;', 'return;'],
  nostale: ['product-set.js', 'isCartStale = runs.size > 0 || waitingResults.size > 0 || Boolean(document.querySelector(`${FORM}[data-error]`));', 'isCartStale = runs.size > 0;'],
  strayclears: ['product-set.js', "document.addEventListener('shopify:section:load', prepareForms);", "document.addEventListener('shopify:section:load', prepareForms); document.addEventListener('cart:refresh', () => { isCartStale = false; });"],
  twice: ['product-set.js', "if (event.detail?.outcome === 'leave') isCartStale = false;", ''],
  always: ['product-set.js', 'if (isCartStale) refreshCart();', 'refreshCart();'],
  nosync: ['product-set.js', "form.querySelectorAll('select').forEach(syncPrice);", ''],
  double: ['product-set.js', '  add(form, new FormData(form),', '  usableQuickAdd().add(`${form.action}.js`, new FormData(form), button); add(form, new FormData(form),'],
  nohash: ['section-tabs.js', 'tab.hash === location.hash', 'false'],
  nolink: ['section-tabs.js', 'if (tab && opensHere(link)) tab.click();', ''],
  norequest: ['section-tabs.js', 'else this.requestedTab = tab;', ''],
  badimport: ['section-tabs.js', 'new URL(this.dataset.tabsSrc, location.href)', "'data:text/plain,x'"],
};

let page;
let context;
let failures = 0;
let errors = [];
let defaultAfterAdd = ['', ''];
const net = {};
const resetNet = () => {
  net.release?.();
  Object.assign(net, { blocked: null, delay: 0, delayed: FILES, hits: 0, broken: 0, posts: 0, native: 0, hold: false, end: 'fulfill', reached: 0, release: null, cross: false, rewritten: 0, fake: [] });
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const press = (locator) => (isTouch ? locator.tap() : locator.click());

/** checks: { tên: boolean }; PASS khi mọi giá trị là true. */
function report(name, checks, data) {
  checks.noPageError = errors.length === 0;
  const failed = Object.keys(checks).filter((key) => checks[key] !== true);
  if (failed.length) failures += 1;
  console.log(`${failed.length ? 'FAIL' : 'PASS'} ${engine} ${width} ${name} ${JSON.stringify({ failed, ...data, hits: net.hits, ...(process.env.BREAK ? { broken: net.broken } : {}), ...(errors.length ? { errors } : {}) })}`);
}

async function call(url, method = 'GET') {
  const res = await page.evaluate(async ([u, m]) => {
    const r = await fetch(u, { method: m });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, [url, method]);
  check429(res.status, QA_BASE + url);
  if (res.status !== 200) throw new Error(`ENV ${method} ${url} -> ${res.status}`);
  return res.body;
}
const cartLines = async () => (await call('/cart.js')).items.map((i) => `${i.variant_id}x${i.quantity}`).sort();
const cartCount = async () => (await call('/cart.js')).item_count;
const clearCart = () => call('/cart/clear.js', 'POST');

async function open(url = HOME, waitUntil = 'load') {
  // about:blank first: the same URL with another fragment would not load the page again
  await page.goto('about:blank');
  await safeGoto(page, QA_BASE + url, { waitUntil });
  if (page.url().includes('/password')) throw new Error('ENV PASSWORD ' + page.url());
}
const upgraded = () => page.waitForFunction(() => document.querySelector('section-tabs')?.hasAttribute('data-upgraded') && document.querySelector('[data-product-set]').hasAttribute('data-ready'), null, { timeout: 20000 });
async function fresh(url = HOME) {
  await open(url);
  await upgraded();
  await settle(page);
}

const tabs = () => page.locator('.s-outfits').first().locator('[data-section-tabs] a');
const formOf = (n) => page.locator('.s-outfits').first().locator('[data-section-tab-panel]').nth(n).locator('[data-product-set]');
const submitOf = (n) => formOf(n).locator('[type="submit"]');
const panelsShown = () => page.evaluate(() => [...document.querySelector('.s-outfits').querySelectorAll('[data-section-tab-panel]')].map((p) => p.getClientRects().length > 0));
const selected = () => page.evaluate(() => [...document.querySelector('[data-section-tabs]').querySelectorAll('a')].findIndex((t) => t.getAttribute('aria-selected') === 'true'));
const chosen = (n) => formOf(n).evaluate((f) => [...f.querySelectorAll('[name$="[id]"]')].map((x) => `${x.value}x1`).sort());
const setAfterAdd = (action, url = '') => page.evaluate(([a, u]) => { const d = document.querySelector('cart-drawer'); d.dataset.afterAdd = a; d.dataset.afterAddUrl = u; }, [action, url]);
const idle = async (n) => { await page.waitForFunction((f) => !f.hasAttribute('data-loading'), await formOf(n).elementHandle(), { timeout: 20000 }); await settle(page); };
const until = async (test, what) => { for (let i = 0; i < 300 && !test(); i += 1) await pause(50); if (!test()) throw new Error('timeout ' + what); };
/** Đổi một ô chọn của bộ sang biến thể còn hàng khác; wantPrice: khác cả giá. */
const changeSelect = async (n, wantPrice = false) => {
  const pick = await formOf(n).evaluate((f, w) => {
    for (const s of f.querySelectorAll('select')) {
      const o = [...s.options].find((x) => !x.disabled && x.value !== s.value && (!w || x.dataset.price !== s.selectedOptions[0].dataset.price));
      if (o) return { id: s.id, value: o.value, price: o.dataset.price };
    }
    return null;
  }, wantPrice);
  if (pick) await page.locator(`[id="${pick.id}"]`).selectOption(pick.value);
  return pick;
};
const uiOf = (n) => formOf(n).evaluate((f) => {
  const bubble = document.querySelector('[data-cart-count]');
  return {
    status: f.querySelector('[data-set-status]').textContent.trim(),
    notice: f.closest('section-tabs').querySelector('[data-product-set-notice]').textContent.trim(),
    state: ['data-loading', 'data-error', 'data-success'].filter((a) => f.hasAttribute(a)).join(),
    ariaDisabled: f.querySelectorAll('[aria-disabled]').length,
    // the number is printed twice, for the eye and for screen readers: read the visible one
    bubble: bubble.hidden ? 0 : Number(bubble.querySelector('[aria-hidden]').textContent),
    refresh: window.qaRefresh, updated: window.qaUpdated,
  };
});
const isClean = (u) => !u.status && !u.notice && !u.state && !u.ariaDisabled;
/** Chờ số trên biểu tượng khớp giỏ (tối đa 6 s), rồi trả trạng thái cuối. */
async function settled(n) {
  const count = await cartCount();
  let ui = await uiOf(n);
  const first = ui.bubble;
  for (let i = 0; i < 30 && ui.bubble !== count; i += 1) { await pause(200); ui = await uiOf(n); }
  return { ...ui, bubbleAtFirst: first, cart: count };
}
const fire = (name, persisted = true) => page.evaluate(([n, p]) => window.dispatchEvent(new PageTransitionEvent(n, { persisted: p })), [name, persisted]);

/** Bấm mọi nút "Add" đang nhìn thấy của bộ, từng nút một; mỗi nút phải thêm đúng món của hàng. */
async function pressVisibleAdds(n) {
  const buttons = formOf(n).locator('[data-set-add-one]');
  const out = { visible: 0, dead: 0, total: await buttons.count() };
  for (let i = 0; i < out.total; i += 1) {
    if (!(await buttons.nth(i).isVisible())) continue; // isVisible counts visibility: hidden as not visible
    out.visible += 1;
    await clearCart();
    await setAfterAdd('none');
    const want = await buttons.nth(i).evaluate((b) => `${b.closest('[data-set-item]').querySelector('[name$="[id]"]').value}x1`);
    const before = net.posts;
    await press(buttons.nth(i));
    await pause(300);
    await idle(n);
    if (net.posts !== before + 1 || !same(await cartLines(), [want])) out.dead += 1;
  }
  await clearCart();
  await setAfterAdd(...defaultAfterAdd);
  return out;
}
/** Gửi cả bộ; chờ trang giỏ (gửi thường) hoặc form hết bận (gửi bằng JS). */
async function buySet(n) {
  const want = await chosen(n);
  const before = net.posts;
  net.native = 0;
  await press(submitOf(n));
  await until(() => net.posts > before, 'POST');
  let via = 'js';
  if (net.native) {
    await page.waitForURL(/\/cart(\?|$)/, { timeout: 30000 });
    via = new URL(page.url()).pathname;
  } else await idle(n);
  const got = await cartLines();
  return { ok: want.length > 1 && same(want, got), via, want, got };
}
const blockedCase = (file) => async (name) => {
  net.blocked = file;
  await open();
  await clearCart();
  await settle(page);
  await press(tabs().nth(1));
  await settle(page);
  const shown = await panelsShown();
  const pick = await changeSelect(1);
  const adds = await pressVisibleAdds(1);
  const bought = await buySet(1);
  report(name, { matched: net.hits > 0, switched: same(shown, [false, true, false]), picked: !!pick && bought.got.includes(`${pick.value}x1`), noDeadAdd: adds.dead === 0, bought: bought.ok }, { shown, adds, via: bought.via, got: bought.got });
};

/** Bấm "Add all" khi trả lời bị giữ; máy chủ ĐÃ nhận món. */
async function sendHeld(n = 0, end = 'abort') {
  Object.assign(net, { hold: true, end, reached: 0 });
  await press(submitOf(n));
  await until(() => net.reached === 1, 'held add');
}
const drop = async () => { net.release(); await pause(150); };
const leaveAndReturn = async () => { await fire('pagehide'); await fire('pageshow'); await pause(600); };
const startClean = async () => { await open(); await clearCart(); await fresh(); };
const sectionHtml = () => page.evaluate(async () => {
  const text = await (await fetch(location.pathname + location.search)).text();
  return new DOMParser().parseFromString(text, 'text/html').querySelector('section-tabs').closest('.shopify-section').outerHTML;
});
const panelId = (n) => page.evaluate((i) => document.querySelector('.s-outfits').querySelectorAll('[data-section-tab-panel]')[i].id, n);
const pageLog = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('qaLog') || '[]').filter((e) => e.path === '/'));
const clearLog = () => page.evaluate(() => sessionStorage.removeItem('qaLog'));
async function goBackTo(url) {
  await page.goBack({ waitUntil: 'commit', timeout: 15000 }).catch(() => {});
  await page.waitForURL(url, { timeout: 15000, waitUntil: 'commit' });
  await page.waitForLoadState('load');
  await pause(1000);
}
/** Bộ n nằm ở đâu trên màn hình khi cuộn xong, có bị header che không. */
const landing = async (n) => {
  await page.evaluate(() => new Promise((done) => {
    let last = -1; let still = 0;
    const look = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; if (still > 15) done(); else requestAnimationFrame(look); };
    look();
  }));
  return page.evaluate((i) => {
    const p = document.querySelector('.s-outfits').querySelectorAll('[data-section-tab-panel]')[i];
    const r = p.getBoundingClientRect();
    return { top: Math.round(r.top), vh: innerHeight, uncovered: p.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 3)) };
  }, n);
};
const hasLanded = (l) => l.top >= -1 && l.top < l.vh / 2 && l.uncovered;
const addLink = (id) => page.evaluate((x) => {
  const p = document.createElement('p');
  p.innerHTML = '<a id="qa-link" style="display:inline-block;padding:20px">to outfit b</a>';
  p.firstChild.href = '#' + x;
  [...document.querySelectorAll('.s-outfits')].pop().after(p);
}, id);
const pressLink = async () => {
  await page.locator('#qa-link').evaluate((a) => a.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await press(page.locator('#qa-link'));
  await pause(200);
};
const connected = () => page.waitForFunction(() => !!document.querySelector('section-tabs')?.controller, null, { timeout: 20000 });
const moveSection = () => page.evaluate(() => { const el = document.querySelector('section-tabs'); el.parentElement.append(el); });

const CASES = {
  async earlytab(name) {
    await clearCart();
    net.delay = 3000;
    await open(HOME, 'commit');
    await press(tabs().nth(1));
    const early = { shown: await panelsShown(), adds: await formOf(1).locator('[data-set-add-one]:visible').count(), upgraded: await page.evaluate(() => document.querySelector('section-tabs').hasAttribute('data-upgraded')) };
    const pick = await changeSelect(1);
    await upgraded();
    await page.waitForLoadState('load');
    await settle(page);
    const index = await selected();
    const kept = await chosen(1);
    const adds = await pressVisibleAdds(1);
    const bought = await buySet(1);
    report(name, { matched: net.hits >= 5, wasEarly: !early.upgraded, earlyShown: same(early.shown, [false, true, false]), earlyNoAdd: early.adds === 0, tabKept: index === 1, pickKept: kept.includes(`${pick.value}x1`), addsWork: adds.total > 0 && adds.visible === adds.total && adds.dead === 0, bought: bought.ok }, { early, index, adds, got: bought.got });
  },
  async earlysubmit(name) {
    await clearCart();
    net.delay = 3000;
    await open(HOME, 'commit');
    await press(tabs().nth(1));
    const pick = await changeSelect(1);
    const wasEarly = await page.evaluate(() => !customElements.get('section-tabs') && !window.productCardQuickAdd);
    const bought = await buySet(1);
    report(name, { matched: net.hits > 0, wasEarly, native: bought.via === '/cart', picked: bought.got.includes(`${pick.value}x1`), bought: bought.ok }, { via: bought.via, got: bought.got });
  },

  async backsend(name) {
    await startClean();
    await clearLog();
    const home = page.url();
    await sendHeld(0, 'fulfill');
    const isBusy = (await uiOf(0)).state === 'data-loading';
    const started = Date.now();
    await formOf(0).locator('[data-set-item] a').first().click();
    await page.waitForURL(/\/products\//, { timeout: 30000, waitUntil: 'commit' });
    await pause(Math.max(0, 2000 - (Date.now() - started)));
    net.release();
    net.hold = false;
    await page.waitForLoadState('load').catch(() => {});
    const { posts } = net;
    await goBackTo(home);
    const ui = await settled(0);
    const log = await pageLog();
    report(name, { isBusy, sentOnce: posts === 1, clean: isClean(ui), inCart: ui.cart > 0, countMatches: ui.bubble === ui.cart }, { log, ui });
  },
  async backpage(name) {
    await startClean();
    await clearLog();
    const home = page.url();
    await setAfterAdd('page', '/cart');
    await press(submitOf(0));
    await page.waitForURL(/\/cart(\?|$)/, { timeout: 30000 });
    await goBackTo(home);
    const ui = await settled(0);
    const log = await pageLog();
    report(name, { clean: isClean(ui), inCart: ui.cart > 0, countMatches: ui.bubble === ui.cart, refreshes: ui.refresh === (log.at(-1)?.persisted ? 1 : 0) }, { log, ui });
  },
  async backprice(name) {
    await startClean();
    const home = page.url();
    const pick = await changeSelect(0, true);
    const read = () => page.evaluate((id) => {
      const pair = (s) => [s.selectedOptions[0].dataset.price, s.closest('[data-set-item]').querySelector('[data-set-price-current]').textContent.trim()];
      const s = document.getElementById(id);
      const all = [...document.querySelectorAll('[data-product-set] select')].map(pair);
      return { value: s.value, option: pair(s)[0], shown: pair(s)[1], mismatched: all.filter(([a, b]) => a !== b).length, selects: all.length };
    }, pick.id);
    const before = await read();
    await clearLog();
    await formOf(0).locator('[data-set-item] a').first().click();
    await page.waitForURL(/\/products\//, { timeout: 30000 });
    await goBackTo(home);
    await upgraded();
    const after = await read();
    report(name, { changed: before.value === pick.value && before.shown === pick.price, matches: after.shown === after.option, allMatch: after.mismatched === 0 }, { realPersisted: (await pageLog()).at(-1)?.persisted, choiceRestored: after.value === pick.value, before, after });
  },

  async abortfirst(name) {
    await startClean(); await sendHeld(); await drop();
    const wrong = await uiOf(0);
    await leaveAndReturn();
    const ui = await settled(0);
    await leaveAndReturn();
    const again = await uiOf(0);
    report(name, { errorBefore: wrong.state === 'data-error', refreshed: ui.refresh === 1, clean: isClean(ui), countMatches: ui.cart > 0 && ui.bubble === ui.cart, secondLeaveIdle: again.refresh === 1 }, { ui });
  },
  async hidefirst(name) {
    await startClean(); await sendHeld();
    await fire('pagehide'); await drop(); await fire('pageshow'); await pause(600);
    const ui = await settled(0);
    report(name, { refreshed: ui.refresh === 1, clean: isClean(ui), countMatches: ui.cart > 0 && ui.bubble === ui.cart }, { ui });
  },
  async pending(name) {
    await startClean(); await sendHeld();
    await leaveAndReturn();
    const onReturn = await uiOf(0);
    await drop();
    const ui = await settled(0);
    report(name, { refreshed: ui.refresh === 1, cleanOnReturn: isClean(onReturn), clean: isClean(ui), countMatches: ui.cart > 0 && ui.bubble === ui.cart }, { ui });
  },
  async stray(name) {
    await startClean(); await sendHeld();
    await fire('pagehide');
    await page.evaluate(() => document.dispatchEvent(new Event('cart:refresh')));
    await drop();
    const heard = (await uiOf(0)).refresh;
    await fire('pageshow'); await pause(600);
    const ui = await settled(0);
    report(name, { strayHeard: heard === 1, refreshedAgain: ui.refresh === 2, clean: isClean(ui), countMatches: ui.cart > 0 && ui.bubble === ui.cart }, { ui });
  },
  async idle(name) {
    await startClean(); await leaveAndReturn();
    const ui = await uiOf(0);
    report(name, { noRefresh: ui.refresh === 0 && ui.updated === 0, clean: isClean(ui) }, { ui });
  },
  async pagesetting(name) {
    await startClean(); await setAfterAdd('page', '#qa');
    await press(submitOf(0));
    await page.waitForFunction(() => location.hash === '#qa', null, { timeout: 20000 });
    await leaveAndReturn();
    const ui = await settled(0);
    await pause(8500); // LEAVE_TIMEOUT_MS of product-card.js: no late second refresh
    const late = await uiOf(0);
    report(name, { once: ui.refresh === 1, lateNone: late.refresh === 1, clean: isClean(late), countMatches: ui.cart > 0 && ui.bubble === ui.cart }, { ui });
  },
  async dialog(name) { // the result waits for another dialog to close when the page is left
    await startClean(); await sendHeld();
    await page.evaluate(() => { const d = document.createElement('dialog'); d.id = 'qa-other'; d.innerHTML = '<button>x</button>'; document.body.append(d); d.showModal(); });
    await drop(); await leaveAndReturn();
    await page.evaluate(() => document.getElementById('qa-other').close());
    await pause(200);
    const ui = await settled(0);
    report(name, { refreshed: ui.refresh === 1, clean: isClean(ui), countMatches: ui.cart > 0 && ui.bubble === ui.cart }, { ui });
  },

  async outer(name) {
    await startClean();
    const html = await sectionHtml();
    await setAfterAdd('none');
    await page.evaluate((h) => {
      for (let i = 0; i < 3; i += 1) {
        const old = document.querySelector('section-tabs').closest('.shopify-section');
        const { id } = old;
        old.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
        old.outerHTML = h;
        document.getElementById(id).dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
      }
    }, html);
    await upgraded(); await settle(page);
    net.posts = 0;
    const want = await chosen(0);
    await press(submitOf(0)); await pause(400); await idle(0); await pause(300);
    const all = { posts: net.posts, right: same(await cartLines(), want) };
    const adds = await pressVisibleAdds(0);
    await press(tabs().nth(1));
    report(name, { onePost: all.posts === 1, right: all.right, addsWork: adds.visible === adds.total && adds.total > 0 && adds.dead === 0, tabWorks: (await selected()) === 1 }, { all, adds });
  },
  async selectafter(name) {
    await fresh();
    const url = page.url();
    const seen = [];
    for (const n of [2, 1, 0, 1]) {
      seen.push(await page.evaluate((i) => {
        const s = document.querySelector('.s-outfits');
        const p = s.querySelectorAll('[data-section-tab-panel]')[i];
        const wrapper = p.closest('.shopify-block');
        (wrapper ?? p).dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true, detail: { load: false } }));
        return { want: i, wrapper: !!wrapper, got: [...s.querySelectorAll('[data-section-tabs] a')].findIndex((t) => t.getAttribute('aria-selected') === 'true'), shown: [...s.querySelectorAll('[data-section-tab-panel]')].findIndex((x) => !x.hidden) };
      }, n));
    }
    report(name, { right: seen.every((s) => s.got === s.want && s.shown === s.want), urlKept: page.url() === url }, { seen });
  },
  async selectbefore(name) { // the event lands while product-tabs.js is still loading
    Object.assign(net, { delay: 2500, delayed: ['product-tabs.js'] });
    await open(HOME, 'commit');
    await connected();
    const wasUpgraded = await page.evaluate(() => {
      const s = document.querySelector('.s-outfits');
      const p = s.querySelectorAll('[data-section-tab-panel]')[2];
      (p.closest('.shopify-block') ?? p).dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true, detail: { load: true } }));
      return s.hasAttribute('data-upgraded');
    });
    await upgraded();
    const atLoad = await selected();
    // the way the editor does it: new section HTML, then section:load and block:select in the same task
    const html = await sectionHtml();
    const wasUpgradedAgain = await page.evaluate((h) => {
      const old = document.querySelector('section-tabs').closest('.shopify-section');
      const { id } = old;
      old.outerHTML = h;
      const now = document.getElementById(id);
      now.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
      const p = now.querySelectorAll('[data-section-tab-panel]')[1];
      (p.closest('.shopify-block') ?? p).dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true, detail: { load: true } }));
      return now.querySelector('section-tabs').hasAttribute('data-upgraded');
    }, html);
    await upgraded();
    const afterSwap = await selected();
    report(name, { matched: net.hits > 0, wasEarly: !wasUpgraded && !wasUpgradedAgain, atLoad: atLoad === 2, afterSwap: afterSwap === 1 }, { atLoad, afterSwap });
  },
  async selectchild(name) {
    await fresh();
    await press(tabs().nth(1));
    const targets = await page.evaluate(() => {
      const s = document.querySelector('.s-outfits');
      const list = [s.querySelector('.s-outfits__heading > *'), s.querySelector('.s-outfits__heading h2'), s.closest('.shopify-section'), s.querySelectorAll('[data-section-tab-panel]')[1].querySelector('[data-set-item]')].filter(Boolean);
      list.forEach((t) => ['shopify:block:select', 'shopify:block:deselect'].forEach((type) => t.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { load: false } }))));
      return list.length;
    });
    await pause(200);
    report(name, { targets: targets >= 3, tabKept: (await selected()) === 1 }, { targets });
  },
  async reattach(name) {
    Object.assign(net, { delay: 2500, delayed: ['product-tabs.js'] });
    await open(HOME, 'commit');
    await connected();
    await moveSection();
    await upgraded();
    await press(tabs().nth(1));
    const first = await selected();
    await moveSection();
    await pause(300);
    const moved = await selected();
    await press(tabs().nth(2));
    report(name, { matched: net.hits > 0, works: first === 1, keptAfterMove: moved === 1, worksAfterMove: (await selected()) === 2 }, { first, moved });
  },

  async hash(name) {
    await open();
    const id = await panelId(1);
    await fresh(`${HOME}#${id}`);
    const l = await landing(1);
    report(name, { opened: (await selected()) === 1, shown: same(await panelsShown(), [false, true, false]), landed: hasLanded(l) }, l);
  },
  async link(name) {
    await fresh();
    await addLink(await panelId(1));
    await pressLink();
    const l = await landing(1);
    report(name, { opened: (await selected()) === 1, shown: same(await panelsShown(), [false, true, false]), landed: hasLanded(l) }, l);
  },
  async linkagain(name) { // the fragment is already in the URL, so the browser sends no hashchange
    await fresh();
    await addLink(await panelId(1));
    await pressLink();
    const first = await selected();
    await press(tabs().nth(0));
    const between = await selected();
    await pressLink();
    const l = await landing(1);
    const last = await selected();
    report(name, { first: first === 1, between: between === 0, openedAgain: last === 1, landed: hasLanded(l) }, { first, between, last, ...l });
  },
  async url(name) {
    await fresh();
    const url = page.url();
    const entries = await page.evaluate(() => window.history.length);
    const seen = [];
    for (const n of [1, 2, 0]) { await press(tabs().nth(n)); seen.push(await selected()); }
    report(name, { switched: same(seen, [1, 2, 0]), urlKept: page.url() === url, historyKept: (await page.evaluate(() => window.history.length)) === entries }, { seen });
  },

  async cross(name) {
    await open(); await clearCart();
    net.cross = true;
    await open();
    await page.waitForFunction(() => document.querySelector('section-tabs')?.hasAttribute('data-upgraded'), null, { timeout: 10000 }).catch(() => {});
    await settle(page);
    const role = await tabs().first().getAttribute('role');
    await press(tabs().nth(1));
    const adds = await pressVisibleAdds(1);
    await setAfterAdd('none');
    const bought = await buySet(1);
    const fromFake = ['section-tabs.js', 'product-tabs.js', 'product-set.js', 'cart-drawer-update.js'].filter((f) => net.fake.includes(f));
    report(name, { matched: net.rewritten > 0, fromFake: fromFake.length === 4, upgraded: role === 'tab', switched: same(await panelsShown(), [false, true, false]), addsWork: adds.total > 0 && adds.visible === adds.total && adds.dead === 0, bought: bought.ok }, { rewritten: net.rewritten, fromFake, adds });
  },
};
FILES.forEach((file) => { CASES[`b-${file.replace('.js', '')}`] = blockedCase(file); });

async function wire() {
  await context.addInitScript(() => {
    window.qaRefresh = 0; window.qaUpdated = 0;
    document.addEventListener('cart:refresh', () => { window.qaRefresh += 1; });
    document.addEventListener('cart:updated', (e) => { if (e.detail?.source === 'product-set') window.qaUpdated += 1; });
    ['pagehide', 'pageshow'].forEach((type) => window.addEventListener(type, (e) => {
      if (!e.isTrusted) return;
      try {
        const log = JSON.parse(sessionStorage.getItem('qaLog') || '[]');
        log.push({ type, path: location.pathname, persisted: e.persisted, error: !!document.querySelector('[data-product-set][data-error]'), busy: !!document.querySelector('[data-product-set][data-loading]') });
        sessionStorage.setItem('qaLog', JSON.stringify(log));
      } catch { /* about:blank has no storage */ }
    }));
  });
  await context.route(/\/assets\/[a-z0-9._-]+\.js/, async (route) => {
    const file = path.basename(new URL(route.request().url()).pathname);
    const isFake = route.request().url().includes(FAKE_BASE);
    if (isFake) net.fake.push(file);
    if (net.blocked === file) { net.hits += 1; return route.abort(); }
    if (net.delay && net.delayed.includes(file)) { net.hits += 1; await pause(net.delay); }
    const rule = BREAKS[process.env.BREAK];
    const isBroken = rule?.[0] === file;
    if (!isFake && !isBroken) return route.continue().catch(() => {});
    let body = fs.readFileSync(path.join(__dirname, '..', '..', 'assets', file), 'utf8');
    if (isBroken) {
      if (body.includes(rule[1])) net.broken += 1;
      body = body.replace(rule[1], () => rule[2]);
    }
    return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/javascript; charset=utf-8' }, body }).catch(() => {});
  });
  await context.route((url) => url.href.startsWith(QA_BASE), async (route) => {
    if (!net.cross || route.request().resourceType() !== 'document') return route.fallback();
    const response = await route.fetch();
    const body = (await response.text()).replace(THEME_JS, (all, file) => { net.rewritten += 1; return FAKE_BASE + file; });
    return route.fulfill({ response, body });
  });
  await context.route(/\/cart\/add(\.js)?(\?|$)/, async (route) => {
    net.posts += 1;
    if (!/\.js$/.test(new URL(route.request().url()).pathname)) { net.native += 1; return route.continue(); }
    if (!net.hold) return route.continue();
    const { end } = net;
    const released = new Promise((r) => { net.release = r; });
    const response = await route.fetch(); // the server has the items from here on
    check429(response.status(), response.url());
    net.reached += 1;
    await released;
    return (end === 'abort' ? route.abort() : route.fulfill({ response })).catch(() => {});
  });
}

(async () => {
  const opened = await openPreview({ path: HOME, browserName: engine, viewport: { width, height: width < 768 ? 812 : 900 }, contextOptions: isTouch ? { isMobile: true, hasTouch: true } : {} });
  ({ page, context } = opened);
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  let limited = 0;
  page.on('response', (r) => { if (r.status() === 429 && r.url().startsWith(QA_BASE)) limited += 1; });
  defaultAfterAdd = await page.evaluate(() => { const d = document.querySelector('cart-drawer'); return [d.dataset.afterAdd ?? '', d.dataset.afterAddUrl ?? '']; });
  console.log('INFO', JSON.stringify({ engine, width, break: process.env.BREAK ?? null, afterAdd: defaultAfterAdd, blockWrappers: await page.evaluate(() => document.querySelectorAll('.s-outfits .shopify-block').length) }));
  resetNet();
  await wire();
  try {
    for (const name of names) {
      if (!CASES[name]) throw new Error('ENV unknown case ' + name);
      resetNet();
      errors = [];
      if (!page.url().startsWith(QA_BASE)) await open('/cart');
      try { await CASES[name](name); } catch (e) {
        if (limited || /^(ENV|BLOCKED_429)/.test(e.message)) throw e;
        report(name, { finished: false }, { error: e.message.split('\n')[0] });
      }
    }
  } finally {
    resetNet();
    if (!page.url().startsWith(QA_BASE)) await open('/cart').catch(() => {});
    await clearCart().then(() => console.log('INFO cart cleared', limited ? `429 x${limited}` : ''), (e) => console.log('INFO cart NOT cleared', e.message));
    await opened.browser.close();
  }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message); process.exit(2); });
