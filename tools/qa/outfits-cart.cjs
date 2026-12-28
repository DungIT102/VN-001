/**
 * outfits-cart.cjs: PRD-37 Task.10 (10-N4, nguồn PRD-25 Task.03-04): "Add all" của bộ đồ dựng bằng outfit-set
 * (ảnh nhỏ là tab, H4: không còn nút "Add" từng món), giá theo ô chọn, và thao tác khi add.js đang gửi (trễ 2 s),
 * trên section .s-outfits đầu tiên. Kiểm /cart.js đúng biến thể và số lượng, ngăn giỏ mở, số trên icon giỏ.
 *
 * Chạy (từ gốc repo):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node tools/qa/outfits-cart.cjs <chromium|firefox|webkit> <375|1440> <ca,ca,... | n1 | n2>
 *   WebKit: QA_BASE=https://127.0.0.1:9242 (gzip-proxy H2=1). 375 = isMobile + chạm (Firefox: chỉ bề rộng, bấm chuột).
 *   Trang: QA_PATH (mặc định /?view=qa-home-h3-outfits; trang chủ bản demo: QA_PATH=/ và PREVIEW_THEME_ID, bỏ QA_BASE).
 * Ca:
 *   n1 = all (đổi ô chọn, thêm cả bộ 1) · setb (bộ 2) · price (mọi option của món đầu có ô chọn, so /products/<handle>.js)
 *        · tabs (tab bộ và ảnh nhỏ: đổi khung, giữ lựa chọn, cùng URL)
 *   n2 = t1 (bấm đôi + bấm ảnh nhỏ khác) · t1key (Enter hai lần, focus ở nguyên nút) · t2 · t3 (sau "Added" và sau lỗi 500)
 *        · t4ok · t4err · t4errb (tên bộ có & và <b>, chỉ có ở fixture) · t6 ("Adding" trong role=status <= 100 ms)
 *   WebKit bấm chuột không đặt focus vào nút, nên t1key mới là ca chứng minh nút giữ focus ở WebKit.
 * Env:
 *   OUT=<thư mục>  ảnh chụp ca t4err, t4errb
 *   BREAK=<kiểu>   phá product-set.js / section-tabs.js trên đường tải để chứng minh ca bắt được lỗi (phải FAIL):
 *     nolock → t1, t1key | disable → t1key | latebody → t2, t6 | noclear → t3 | nonotice → t4err, t4errb
 *     noprice → price | tabhref → tabs
 * Thoát: 0 mọi ca PASS, 1 có FAIL, 2 lỗi môi trường. Tự dọn giỏ trước mỗi ca và khi xong. Không đi tới thanh toán.
 */
const { openPreview, settle, safeGoto, check429, QA_BASE } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '375', caseArg = 'n1'] = process.argv.slice(2);
const width = Number(widthArg);
const GROUPS = { n1: 'all,setb,price,tabs', n2: 't1,t1key,t2,t3,t4ok,t4err,t4errb,t6' };
const names = caseArg.split(',').flatMap((c) => (GROUPS[c] || c).split(','));
const PATH = process.env.QA_PATH || '/?view=qa-home-h3-outfits';
const DELAY_MS = 2000;
const isTouch = width < 768 && engine !== 'firefox';

const BREAKS = {
  nolock: ['product-set.js', 'if (runs.has(form)) return;', ''],
  disable: ['product-set.js', "if (isBusy) button.setAttribute('aria-disabled', 'true');", "button.disabled = isBusy; if (isBusy) button.setAttribute('aria-disabled', 'true');"],
  latebody: ['product-set.js', "add(form, new FormData(form), form.querySelectorAll('[name$=\"[id]\"]').length, button);", "setTimeout(() => add(form, new FormData(form), 4, button), 700);"],
  noclear: ['product-set.js', 'if (!runs.has(form)) clearResult(form);', ''],
  nonotice: ['product-set.js', 'if (state && !isShown(form))', 'if (false)'],
  noprice: ['product-set.js', 'syncPrice(event.target);', ''],
  tabhref: ['section-tabs.js', 'else event.preventDefault();', 'else location.hash = tabOf(event).hash;'],
};

let page;
let home = '';
let failures = 0;
const net = { delay: 0, fail: false, posts: [], hits: 0 };

const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${width} ${name} ${JSON.stringify(data)}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const press = (locator, options) => (isTouch ? locator.tap(options) : locator.click(options));

async function call(url, method = 'GET') {
  const res = await page.evaluate(async ([u, m]) => {
    const r = await fetch(u, { method: m });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, [url, method]);
  check429(res.status, new URL(url, page.url()).href);
  if (res.status !== 200) throw new Error(`${method} ${url} -> ${res.status}`);
  return res.body;
}
const cart = async () => (await call('/cart.js')).items.map((i) => `${i.variant_id}x${i.quantity}`).sort();
const iconCount = () => page.evaluate(() => Number((document.querySelector('[data-cart-count] [aria-hidden]') || document.querySelector('[data-cart-count]'))?.textContent.replace(/\D/g, '') || 0)); // bong bóng có "3" và "3 items" ẩn: chỉ đọc số nhìn thấy

async function fresh() {
  Object.assign(net, { delay: 0, fail: false });
  await call('/cart/clear.js', 'POST');
  await safeGoto(page, home, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('PASSWORD ' + page.url());
  await page.waitForFunction(() => {
    const s = document.querySelector('.s-outfits');
    const set = s?.querySelector('outfit-set');
    return s && (!s.querySelector('[data-section-tabs]') || s.hasAttribute('data-upgraded'))
      && (!set?.querySelector('[data-outfit-tabs]') || set.hasAttribute('data-upgraded'))
      && s.querySelector('[data-product-set]')?.hasAttribute('data-ready');
  }, null, { timeout: 15000 });
  if ((await cart()).length) throw new Error('cart not empty');
  net.posts = [];
  net.hits = 0;
  await settle(page);
}

const o1 = () => page.locator('.s-outfits').first();
const panel = (n) => o1().locator('[data-section-tab-panel]').nth(n);
const formOf = (n) => panel(n).locator('[data-product-set]');
const tab = (n) => o1().locator('.s-outfits__tabs [role="tab"]').nth(n);
const thumb = (n, row) => panel(n).locator('[data-outfit-tabs] a').nth(row);
const card = (n, row) => formOf(n).locator('[data-set-item]').nth(row);
const submit = (n) => formOf(n).locator('[type="submit"]');
/** Chỉ số các khung có ô chọn biến thể. */
const selectRows = (n) => formOf(n).evaluate((f) => [...f.querySelectorAll('[data-set-item]')].map((r, i) => (r.querySelector('select') ? i : -1)).filter((i) => i >= 0));
/** Khung không chọn là inert: phải bấm ảnh nhỏ của nó trước. */
async function showItem(n, row) {
  if (!(await thumb(n, row).count())) return;
  await press(thumb(n, row));
  await settle(page);
}
const shownPanels = () => o1().evaluate((s) => [...s.querySelectorAll('[data-section-tab-panel]')].map((p, i) => (p.getClientRects().length ? i : -1)).filter((i) => i >= 0));
const chosen = (n) => formOf(n).evaluate((f) => [...f.querySelectorAll('[name$="[id]"]')].map((x) => `${x.value}x1`).sort());
const titles = (n) => formOf(n).evaluate((f) => [...f.querySelectorAll('[data-set-item]')].filter((r) => r.querySelector('[name$="[id]"]')).map((r) => r.querySelector('a').textContent.trim()));
const active = () => page.evaluate(() => {
  const a = document.activeElement;
  return `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''} ${a.getAttribute('aria-label') || a.textContent.trim().slice(0, 30)}`;
});
const isActive = (locator) => locator.evaluate((e) => e === document.activeElement);
const afterAdd = (value) => page.evaluate((v) => { document.querySelector('cart-drawer').dataset.afterAdd = v; }, value);
const drawer = () => page.evaluate(() => {
  const d = document.querySelector('cart-drawer dialog');
  return { open: d.open, setting: document.querySelector('cart-drawer').dataset.afterAdd, text: d.innerText };
});
const waitDrawer = () => page.waitForFunction(() => document.querySelector('cart-drawer dialog').open, null, { timeout: 15000 });
const escDrawer = async () => {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('cart-drawer dialog').open);
  await settle(page);
};
const waitBusy = (n) => formOf(n).evaluate((f) => new Promise((done) => {
  const look = () => (f.hasAttribute('data-loading') ? done() : requestAnimationFrame(look));
  look();
}));
const waitIdle = async (n) => {
  await page.waitForFunction((f) => !f.hasAttribute('data-loading'), await formOf(n).elementHandle(), { timeout: 15000 });
  await settle(page);
};
const texts = (n) => formOf(n).evaluate((f) => ({
  status: f.querySelector('[data-set-status]').textContent.trim(),
  state: ['data-loading', 'data-error', 'data-success'].filter((a) => f.hasAttribute(a)),
  notice: f.closest('.s-outfits').querySelector('[data-product-set-notice]')?.textContent.trim() ?? '',
  noticeShown: (f.closest('.s-outfits').querySelector('[data-product-set-notice]')?.getBoundingClientRect().height ?? 0) > 0,
  noticeBold: f.closest('.s-outfits').querySelectorAll('[data-product-set-notice] b').length,
}));
/** Chọn option bật được đầu tiên khác option đang chọn của khung row; trả [cũ, mới]. */
async function change(n, row) {
  await showItem(n, row);
  const select = card(n, row).locator('select');
  const [before, next] = await select.evaluate((s) => [s.value, [...s.options].find((o) => !o.disabled && o.value !== s.value)?.value]);
  if (!next) throw new Error(`khung ${row + 1}: chỉ một biến thể bán được`);
  await select.selectOption(next);
  return [before, next];
}
/** Hai cú bấm liền thật (chạm hoặc chuột), không qua kiểm "enabled" của Playwright. */
async function pressTwice(locator) {
  await locator.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await settle(page);
  if (!isTouch) return locator.dblclick();
  const box = await locator.boundingBox();
  const at = [box.x + box.width / 2, box.y + box.height / 2];
  await page.touchscreen.tap(...at);
  return page.touchscreen.tap(...at);
}
const oneAddPost = () => net.posts.length === 1 && net.posts[0].endsWith('/cart/add.js');

async function errorInHiddenTab(name, from, to) {
  if (from !== 0) { await press(tab(from)); await settle(page); }
  const setName = await formOf(from).getAttribute('data-set-name');
  Object.assign(net, { delay: DELAY_MS, fail: true });
  await press(submit(from));
  await waitBusy(from);
  await press(tab(to));
  const during = await texts(from);
  await waitIdle(from);
  const t = await texts(from);
  const d = await drawer();
  if (process.env.OUT) {
    await o1().locator('[data-product-set-notice]').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await settle(page);
    await page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${width}.png` });
  }
  const panels = await shownPanels();
  await press(tab(from));
  await settle(page);
  const back = await texts(from);
  const ok = oneAddPost() && during.state.includes('data-loading') && t.notice.includes(setName) && t.noticeShown && t.noticeBold === 0
    && !d.open && same(panels, [to]) && back.status !== '' && back.state.includes('data-error') && !(await cart()).length;
  report(ok, name, { posts: net.posts, routeHits: net.hits, setName, notice: t.notice, noticeShown: t.noticeShown, drawerOpen: d.open, panels, formOnReturn: back.status, focus: await active() });
}

/** Thêm cả bộ n rồi so giỏ, ngăn giỏ, số trên icon. */
async function addSet(name, n, changed) {
  const expected = await chosen(n);
  await press(submit(n));
  await waitDrawer();
  await waitIdle(n);
  const got = await cart();
  const d = await drawer();
  const missing = (await titles(n)).filter((t) => !d.text.toLowerCase().includes(t.toLowerCase()));
  const count = await iconCount();
  report(expected.length >= 2 && same(got, expected) && changed.every(([, next]) => got.includes(`${next}x1`)) && !missing.length && d.open && count === expected.length,
    name, { changed, got, expected, drawerOpen: d.open, iconCount: count, missingInDrawer: missing, posts: net.posts });
}

const CASES = {
  async all() {
    const changed = [];
    for (const row of (await selectRows(0)).slice(0, 2)) changed.push(await change(0, row));
    await addSet('all', 0, changed);
  },
  async setb() {
    await press(tab(1));
    await settle(page);
    await addSet('setb', 1, []);
  },
  async price() {
    const [index] = await selectRows(0);
    if (index === undefined) throw new Error('bộ 1 không có ô chọn biến thể');
    await showItem(0, index);
    const row = card(0, index);
    const handle = new URL(await thumb(0, index).getAttribute('href'), page.url()).pathname.split('/').pop();
    const product = await call(`/products/${handle}.js`);
    // .js trả giá x100; tiền không có phần lẻ (VND) in ra không có hai số cuối.
    const hasDecimals = /[.,]\d{2}(?!\d)/.test(await row.locator('[data-set-price-current]').textContent());
    const cents = (text) => Number(text.replace(/\D/g, '')) * (hasDecimals ? 1 : 100);
    const seen = [];
    const values = await row.locator('option').evaluateAll((os) => os.filter((o) => !o.disabled).map((o) => o.value));
    for (const value of [...values.slice(1), values[0]]) {
      await row.locator('select').selectOption(value);
      const shown = await row.evaluate((r) => {
        const option = r.querySelector('select').selectedOptions[0];
        const was = r.querySelector('[data-set-price-compare]');
        return { option: option.textContent.trim(), price: r.querySelector('[data-set-price-current]').textContent.trim(), compare: was && !was.hidden ? was.querySelector('s').textContent.trim() : '' };
      });
      const variant = product.variants.find((v) => String(v.id) === value);
      const compare = variant.compare_at_price > variant.price ? variant.compare_at_price : 0;
      seen.push({ ...shown, api: variant.price, ok: (!product.price_varies || shown.option.includes(shown.price)) && cents(shown.price) === variant.price && cents(shown.compare || '0') === compare });
    }
    // một giá cho mọi biến thể vẫn hợp lệ trên dữ liệu demo: distinct=1 nghĩa là ca chưa chứng minh giá ĐỔI theo ô chọn
    report(seen.length > 1 && seen.every((s) => s.ok), 'price', { handle, distinct: new Set(seen.map((s) => s.price)).size, seen });
  },
  async tabs() {
    const href = page.url();
    const seen = [];
    const sets = await o1().locator('.s-outfits__tabs [role="tab"]').count();
    for (const n of [...Array(sets).keys()].reverse()) {
      await press(tab(n));
      await settle(page);
      seen.push({ tab: n, panels: await shownPanels(), sameUrl: page.url() === href, selected: await tab(n).getAttribute('aria-selected') });
    }
    const [row] = await selectRows(0);
    const [, next] = await change(0, row);
    await showItem(0, row ? 0 : 1);
    await showItem(0, row);
    const kept = (await card(0, row).locator('select').inputValue()) === next;
    report(sets >= 2 && seen.every((s) => same(s.panels, [s.tab]) && s.sameUrl && s.selected === 'true') && kept && page.url() === href, 'tabs', { seen, choiceKept: kept });
  },
  async t1() {
    const expected = await chosen(0);
    await page.evaluate(() => document.addEventListener('click', () => { window.qaFocusAtClick ??= document.activeElement; }, { capture: true }));
    net.delay = DELAY_MS;
    await pressTwice(submit(0));
    await waitBusy(0);
    const focus = await submit(0).evaluate((e) => ({
      atClick: window.qaFocusAtClick === e ? 'pressed button' : window.qaFocusAtClick.tagName,
      whileSending: document.activeElement === e ? 'pressed button' : document.activeElement.tagName,
      unchanged: document.activeElement === window.qaFocusAtClick,
    }));
    const ariaDisabled = await submit(0).getAttribute('aria-disabled');
    await press(thumb(0, 1), { force: true });
    const stillBusy = (await texts(0)).state.includes('data-loading');
    await waitDrawer();
    await waitIdle(0);
    const got = await cart();
    await escDrawer();
    report(oneAddPost() && stillBusy && ariaDisabled === 'true' && same(got, expected), 't1',
      { posts: net.posts, routeHits: net.hits, stillBusyAtOther: stillBusy, focus, ariaDisabled, got, expected, focusAfterEsc: await active() });
  },
  async t1key() {
    const expected = await chosen(0);
    net.delay = DELAY_MS;
    await submit(0).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await waitBusy(0);
    const whileSending = await isActive(submit(0));
    await waitDrawer();
    await waitIdle(0);
    const got = await cart();
    await escDrawer();
    report(oneAddPost() && whileSending && same(got, expected), 't1key', { posts: net.posts, routeHits: net.hits, focusOnButtonWhileSending: whileSending, got, expected, focusAfterEsc: await active() });
  },
  async t2() {
    const [row] = await selectRows(0);
    await showItem(0, row);
    const expected = await chosen(0);
    net.delay = DELAY_MS;
    await press(submit(0));
    const [before, next] = await change(0, row);
    const stillBusy = net.hits === 1 && (await texts(0)).state.includes('data-loading');
    await waitDrawer();
    await waitIdle(0);
    const got = await cart();
    report(oneAddPost() && stillBusy && same(got, expected) && got.includes(`${before}x1`) && (await card(0, row).locator('select').inputValue()) === next, 't2', { changedWhileSending: [before, next], stillBusy, got, expected, posts: net.posts, routeHits: net.hits });
  },
  async t3() {
    await afterAdd('none');
    const [row] = await selectRows(0);
    const seen = [];
    for (const fail of [false, true]) {
      Object.assign(net, { delay: DELAY_MS, fail });
      await press(submit(0));
      await waitBusy(0);
      await waitIdle(0);
      const before = await texts(0);
      await change(0, row);
      const after = await texts(0);
      seen.push({ fail, before: before.status, state: before.state, after: after.status, afterState: after.state });
    }
    report(seen.every((s) => s.before && s.state.length === 1 && !s.after && !s.afterState.length) && net.posts.length === 2, 't3', { seen, posts: net.posts.length, routeHits: net.hits });
  },
  async t4ok() {
    const expected = await chosen(0);
    net.delay = DELAY_MS;
    await press(submit(0));
    await waitBusy(0);
    await press(tab(1));
    const during = await texts(0);
    await waitDrawer();
    await waitIdle(0);
    const [got, d, t, panels] = [await cart(), await drawer(), await texts(0), await shownPanels()];
    await escDrawer();
    report(oneAddPost() && during.state.includes('data-loading') && same(got, expected) && d.open && same(panels, [1]) && !t.notice && !t.status, 't4ok',
      { posts: net.posts, routeHits: net.hits, setting: d.setting, drawerOpen: d.open, got, expected, panels, notice: t.notice, focusAfterEsc: await active() });
  },
  async t4err() { await errorInHiddenTab('t4err', 0, 1); },
  async t4errb() { await errorInHiddenTab('t4errb', 1, 0); },
  async t6() {
    await formOf(0).evaluate((f) => {
      const status = f.querySelector('[data-set-status]');
      f.addEventListener('click', (e) => { window.qaClickAt ??= e.timeStamp; }, { capture: true });
      new MutationObserver(() => { if (status.textContent.trim()) window.qaSaid ??= { at: performance.now(), text: status.textContent.trim(), role: status.getAttribute('role') }; })
        .observe(status, { childList: true, characterData: true, subtree: true });
    });
    net.delay = DELAY_MS;
    await press(submit(0));
    await page.waitForFunction(() => window.qaSaid, null, { timeout: 5000 });
    const said = await page.evaluate(() => ({ ...window.qaSaid, ms: Math.round((window.qaSaid.at - window.qaClickAt) * 10) / 10 }));
    await page.waitForTimeout(1000); // vẫn bận giữa quãng trễ 2 s
    const mid = await texts(0);
    await waitDrawer();
    await waitIdle(0);
    report(/^Adding/.test(said.text) && said.role === 'status' && said.ms <= 100 && mid.state.includes('data-loading') && /^Adding/.test(mid.status), 't6', { said, mid: mid.status, after: (await texts(0)).status, routeHits: net.hits });
  },
};

(async () => {
  const unknown = names.filter((n) => !CASES[n]);
  if (unknown.length) throw new Error('ca không có: ' + unknown.join());
  const contextOptions = isTouch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {};
  const { browser, page: opened } = await openPreview({ path: PATH, browserName: engine, viewport: { width, height: width < 768 ? 812 : 900 }, contextOptions });
  page = opened;
  home = page.url();
  page.setDefaultTimeout(15000);
  const errors = [];
  const bad = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && /\/cart|\/cdn\/shop\/t\//.test(r.url())) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  page.on('request', (r) => { if (r.method() === 'POST' && /\/cart\/add/.test(r.url())) net.posts.push(new URL(r.url()).pathname); });
  await page.route(/\/cart\/add/, async (route) => {
    net.hits += 1;
    const { delay, fail } = net;
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (fail) await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' });
    else await route.continue();
  });
  const broken = BREAKS[process.env.BREAK];
  if (process.env.BREAK && !broken) throw new Error('BREAK?');
  let patched = 0;
  if (broken) {
    await page.route((url) => url.pathname.endsWith(`/${broken[0]}`), async (route) => {
      const response = await route.fetch();
      const source = await response.text();
      if (source.includes(broken[1])) patched += 1;
      await route.fulfill({ response, body: source.replaceAll(broken[1], () => broken[2]) });
    });
  }
  try {
    for (const name of names) {
      await fresh();
      try {
        await CASES[name]();
      } catch (error) {
        if (/BLOCKED_429|PASSWORD/.test(error.message)) throw error;
        report(false, name, { error: error.message.split('\n')[0], posts: net.posts });
      }
    }
  } finally {
    console.log(`INFO pageerror=${JSON.stringify(errors)} http>=400=${JSON.stringify(bad)}${broken ? ` BREAK=${process.env.BREAK} patched=${patched}` : ''}`);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await call('/cart/clear.js', 'POST').then(async () => console.log(`INFO cart sau dọn: ${(await cart()).length} dòng`), (e) => console.log(`INFO chưa dọn được giỏ: ${e.message}`));
    await browser.close();
  }
  if (broken && !patched) throw new Error('BREAK không khớp mã nguồn');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message); process.exit(2); });
