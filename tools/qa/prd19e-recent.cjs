/**
 * prd19e-recent.cjs: PRD-19e (tab gợi ý / đã xem gần đây), các AC "M <ca>" trong docs/tasks/product-page-plus-e.md.
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 STORE_PASSWORD=... node qa/prd19e-recent.cjs <ca> [chromium|firefox]
 *   shift       T02-P1 (H0, cuộn hết trang)
 *   tabs        T03-N1
 *   history     T03-N2 (lịch sử trống, rác, lỗi) + T03-N3 (ghi lịch sử, quyền riêng tư)
 *   states      T03-N4 (500 rồi thử lại, 0 kết quả, gợi ý rỗng)
 *   editor      T03-N5 (hai section, section:unload/load)
 *   network     T03-P1
 *   tabshift    T03-P2 (đổi tab, /search trễ 1,5 s)
 * Fixture (gitignored): product.qa-recent, -off, -2. Gieo lịch sử bằng khóa KEY trước khi tải trang.
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi môi trường/script.
 */
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const KEY = 'recently-viewed'; // hợp đồng: mảng JSON id dạng chuỗi, mới nhất trước
const QN = 'qa-action';
const QN_ID = '15671761338664';
const H4 = ['15541311766824', '15543688560936', '15541754462504', '15543619191080'];
const TEN = [...H4, '15541305737512', '15544772919592', '15543662575912', '15541597274408', '15541569585448', '15543676174632'];
const UNIT = '15671980917032'; // qa-unit-price: thẻ cao thêm một dòng
const S = {
  root: '[data-product-recommendations]',
  header: '[data-pr-header]',
  tablist: '[role="tablist"]',
  tab: '[data-pr-tab]',
  related: '[data-pr-panel="related"]',
  recent: '[data-pr-panel="recent"]',
  status: '[data-pr-status]'
};
const SIZES = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];

let fails = 0;
const check = (name, ok, got, want) => {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok && !process.env.VERBOSE ? '' : ` | đo: ${JSON.stringify(got)} | chuẩn: ${want}`}`);
};

const browserName = process.argv[3] || 'chromium';

/* Một browser context mới cho mỗi tình huống: lịch sử không lẫn sang nhau. history: mảng, chuỗi thô, hoặc null. */
async function visit({ view = 'qa-recent', history = null, size = SIZES[1], init, routes = [], handle = QN } = {}) {
  const contextOptions = size.width < 768 ? { hasTouch: true, ...(browserName === 'firefox' ? {} : { isMobile: true }) } : {};
  const session = await openPreview({ path: '/cart.js', browserName, viewport: size, contextOptions });
  const { page, context, browser } = session;
  const errors = [];
  const requests = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && /recommend|recently|product-tabs|scroll-row|product-card/.test(m.text() + (m.location().url || '')) && errors.push(m.text()));
  page.on('request', (r) => requests.push({ url: r.url(), at: Date.now() }));
  await context.addInitScript(([key, value]) => {
    if (window !== top || sessionStorage.getItem('__seeded')) return; // iframe sandbox ném lỗi khi đọc storage
    sessionStorage.setItem('__seeded', '1');
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }, [KEY, history === null ? null : typeof history === 'string' ? history : JSON.stringify(history)]);
  if (init) await context.addInitScript(init);
  for (const [pattern, handler] of routes) await page.route(pattern, handler);
  const res = await safeGoto(page, `${STORE}/products/${handle}?view=${view}`, { waitUntil: 'load' });
  if (!res || res.status() !== 200 || page.url().includes('/password')) throw new Error(`trang ${view}: ${res && res.status()} ${page.url()}`);
  return { page, context, browser, errors, requests };
}

/* Cuộn tới section gợi ý thứ i, chờ thẻ vào hoặc section bị ẩn, rồi chờ thêm cho tab kịp gắn. */
async function reach(page, i = 0) {
  await page.evaluate(([s, n]) => document.querySelectorAll(s)[n].closest('.shopify-section').scrollIntoView({ block: 'start' }), [S.root, i]);
  await page.waitForFunction(([s, n]) => { const r = document.querySelectorAll(s)[n]; return r.hidden || r.querySelector('li'); }, [S.root, i], { timeout: 15000 });
  await page.waitForTimeout(900);
  await settle(page);
}

const search = (r) => /\/search\?/.test(r.url) && /section_id=recently-viewed/.test(r.url);

const read = (page, i = 0) => page.evaluate(([s, n]) => {
  const root = document.querySelectorAll(s.root)[n];
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  const recent = root.querySelector(s.recent);
  const shown = (el) => !!el && el.checkVisibility();
  const row = recent && recent.querySelector('scroll-row');
  const status = root.querySelector(s.status);
  return {
    hidden: root.hidden,
    tablists: document.querySelectorAll(s.tablist).length,
    selected: [...root.querySelectorAll(s.tab)].filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.dataset.prTab).join(),
    tabStops: root.querySelectorAll(`${s.tab}[tabindex="0"], ${s.tab}:not([tabindex])`).length,
    roles: root.querySelectorAll('[role="tabpanel"]').length,
    headerShown: shown(root.querySelector(s.header)) && root.querySelector(s.header).getBoundingClientRect().height > 2,
    h2: root.querySelectorAll('h2').length,
    relatedShown: shown(root.querySelector(s.related)),
    recentShown: shown(recent),
    cards: recent ? [...recent.querySelectorAll('li')].map((l) => l.dataset.productId) : [],
    sizes: recent ? [...new Set([...recent.querySelectorAll('li img')].map((m) => m.sizes))] : [],
    busy: recent && recent.hasAttribute('data-busy'),
    ariaBusy: !!root.querySelector('[aria-busy]'),
    status: status && status.textContent.trim(),
    want: status && { loading: status.dataset.loading, error: status.dataset.error, empty: status.dataset.empty },
    rowDefined: !!row && row.matches(':defined'),
    rowShown: shown(row),
    next: row && row.querySelector('[data-row-next]').getAttribute('aria-disabled'),
    dup: [...new Set(ids.filter((x, k) => ids.indexOf(x) !== k))],
    focus: document.activeElement && document.activeElement.dataset.prTab
  };
}, [S, i]);

const pick = async (page, name, i = 0) => {
  await page.locator(S.root).nth(i).locator(`[data-pr-tab="${name}"]`).click();
};
const waitCards = (page, i = 0) => page.waitForFunction(([s, n]) => document.querySelectorAll(s.root)[n].querySelector(`${s.recent} li`), [S, i], { timeout: 15000 });
const waitStatus = (page, key) => page.waitForFunction(([s, k]) => { const e = document.querySelector(s.status); return e && e.textContent.trim() === e.dataset[k]; }, [S, key], { timeout: 15000 });
const stored = (page) => page.evaluate((k) => localStorage.getItem(k), KEY);

const watchShift = (page, all) => page.evaluate((withInput) => {
  window.__shifts = [];
  window.__take = (list) => list.forEach((e) => { if (withInput || !e.hadRecentInput) window.__shifts.push({ value: e.value, nodes: e.sources.map((s) => { const n = s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement); return n ? { inRec: !!n.closest('[data-product-recommendations]'), sec: (n.closest('.shopify-section') || {}).id, cls: String(n.className).slice(0, 50) } : null; }).filter(Boolean) }); });
  window.__po = new PerformanceObserver((l) => window.__take(l.getEntries()));
  window.__po.observe({ type: 'layout-shift', buffered: !withInput });
}, all);
const readShift = (page) => page.evaluate(() => { window.__take(window.__po.takeRecords()); return window.__shifts; });
const FONTS = [/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort()];

const cases = {
  async shift() {
    for (const size of SIZES) {
      const { page, browser } = await visit({ size, routes: [FONTS] });
      await watchShift(page, false);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += size.height / 2) { await page.mouse.wheel(0, size.height / 2).catch(() => page.evaluate((d) => window.scrollBy(0, d), size.height / 2)); await page.waitForTimeout(350); }
      await page.waitForTimeout(1200);
      const cards = await page.evaluate((s) => document.querySelectorAll(`${s.root} li`).length, S);
      const all = await readShift(page);
      // Lỗi do section gợi ý: có node dịch trong section, hoặc section đứng SAU nó bị đẩy cùng lúc
      const sum = all.reduce((a, e) => a + e.value, 0);
      check(`T02-P1 ${size.width} tổng layout-shift cả trang khi cuộn`, cards > 0 && sum <= 0.02, { cards, sum, all }, '≤ 0,02 và có thẻ');
      await browser.close();
    }
  },

  async tabs() {
    for (const size of SIZES) {
      const { page, browser, errors, requests } = await visit({ history: H4, size });
      await reach(page);
      let r = await read(page);
      check(`T03-N1 ${size.width} lúc đầu`, r.tablists === 1 && r.selected === 'related' && r.tabStops === 1 && r.roles === 2 && r.relatedShown && !r.recentShown && !r.headerShown && r.h2 === 1, r, '1 tablist, tab gợi ý chọn, header ẩn mắt nhưng còn h2');
      await pick(page, 'recent');
      await waitCards(page);
      await settle(page);
      r = await read(page);
      check(`T03-N1 ${size.width} tab đã xem`, r.selected === 'recent' && r.recentShown && !r.relatedShown && r.cards.join() === H4.join(), r, `4 thẻ đúng thứ tự ${H4}`);
      check(`T03-N1 ${size.width} 0 id trùng, sizes đã chép, status rỗng, hết busy`, !r.dup.length && r.sizes.length === 1 && r.sizes[0].includes('100vw') && !r.status && !r.busy, { dup: r.dup, sizes: r.sizes, status: r.status, busy: r.busy }, '0 trùng, 1 chuỗi sizes');
      if (size.width < 768) {
        await page.locator(`${S.recent} [data-row-next]`).click();
        await page.waitForTimeout(700);
        const left = await page.evaluate((s) => document.querySelector(`${s.recent} [data-row-list]`).scrollLeft, S);
        check(`T03-N1 ${size.width} mũi tên cuộn hàng đã xem`, r.rowDefined && left > 50, { left, rowDefined: r.rowDefined }, 'scrollLeft > 50');
      } else check(`T03-N1 ${size.width} 4 thẻ vừa hàng: scroll-row chạy`, r.rowDefined, r.rowDefined, 'defined');
      await pick(page, 'related');
      await settle(page);
      await pick(page, 'recent');
      await page.waitForTimeout(600);
      const n = requests.filter(search).length;
      check(`T03-N1 ${size.width} mở lại tab không request mới`, n === 1, n, '1');
      check(`T03-N1 ${size.width} 0 lỗi console`, !errors.length, errors, '0');
      await browser.close();
    }
  },

  async history() {
    const none = { 'H0': {}, 'chỉ có QN': { history: [QN_ID] }, 'JSON hỏng': { history: '{oops' }, 'không phải mảng': { history: '{"a":1}' }, 'localStorage ném lỗi': { init: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }) } };
    for (const [name, options] of Object.entries(none)) {
      const { page, browser, errors, requests } = await visit(options);
      await reach(page);
      const r = await read(page);
      check(`T03-N2 ${name}: không tab, header hiện`, r.tablists === 0 && r.headerShown && r.relatedShown && !errors.length && !requests.some(search), { r, errors }, '0 tablist, header hiện, 0 lỗi');
      await browser.close();
    }
    {
      const { page, browser, requests } = await visit({ history: ['abc', '1&x=2', H4[0]] });
      await reach(page);
      await pick(page, 'recent');
      await waitCards(page);
      const q = new URL(requests.find(search).url).searchParams;
      check('T03-N2 rác bị lọc trước khi ghép URL', q.get('q') === `id:${H4[0]}` && !q.has('x'), q.toString(), `q=id:${H4[0]}`);
      await browser.close();
    }
    {
      const { page, browser } = await visit({ history: [QN_ID, ...TEN] });
      await reach(page);
      await pick(page, 'recent');
      await waitCards(page);
      const r = await read(page);
      check('T03-N2 H11: đúng 10 thẻ, không có QN', r.cards.join() === TEN.join(), r.cards, String(TEN));
      await browser.close();
    }
    {
      const { page, browser } = await visit({ handle: 'long-satin-dress' });
      for (const handle of ['beaded-shoulder-bag', 'heeled-sandals', QN, QN]) {
        await page.waitForTimeout(700);
        await safeGoto(page, `${STORE}/products/${handle}?view=qa-recent`, { waitUntil: 'load' });
      }
      await page.waitForTimeout(700);
      const got = await stored(page);
      check('T03-N3 mở 3 trang rồi QN hai lần', got === JSON.stringify([QN_ID, '15543619191080', '15543688560936', '15541311766824']), got, '4 id, QN đầu, không trùng');
      await browser.close();
    }
    {
      const eleven = [...TEN, '15543602676008'];
      const { page, browser } = await visit({ history: eleven });
      await page.waitForTimeout(700);
      const got = JSON.parse(await stored(page));
      check('T03-N3 gieo 11, mở QN: còn 11, QN đầu', got.length === 11 && got[0] === QN_ID && got[10] === TEN[9], got, '11');
      await browser.close();
    }
    for (const [name, options] of [['Froff', { view: 'qa-recent-off' }], ['quyền riêng tư từ chối', { init: () => { window.Shopify = window.Shopify || {}; const deny = { preferencesProcessingAllowed: () => false }; Object.defineProperty(window.Shopify, 'customerPrivacy', { get: () => deny, set() {}, configurable: true }); } }]]) {
      const { page, browser } = await visit({ ...options, history: H4 });
      const isDenied = name === 'Froff' || (await page.evaluate(() => window.Shopify.customerPrivacy?.preferencesProcessingAllowed() === false));
      await page.waitForTimeout(700);
      const got = await stored(page);
      await reach(page);
      const r = await read(page);
      check(`T03-N3 ${name}: 0 ghi, 0 tab`, isDenied && got === (name === 'Froff' ? JSON.stringify(H4) : null) && r.tablists === 0 && r.headerShown, { isDenied, got, tablists: r.tablists }, 'Froff: lịch sử không đổi; từ chối: lịch sử cũ bị xóa; 0 tablist');
      await browser.close();
    }
  },

  async states() {
    {
      // Tiêu đề có nút hoặc link: phải còn thấy được khi có tab (focus vô hình, 2.4.7)
      const { page, browser } = await visit({ history: H4, routes: [[/\/recommendations\/products/, async (route) => { const res = await route.fetch(); const body = (await res.text()).replace(/(<div[^>]*data-pr-header[^>]*>)/, '$1<a href="/collections/all">View all</a>'); await route.fulfill({ response: res, body }); }]] });
      await reach(page);
      const r = await read(page);
      check('T03-R1 tiêu đề có link: tab gắn, tiêu đề vẫn hiện', r.tablists === 1 && r.headerShown, r, 'headerShown true');
      await browser.close();
    }
    {
      let broken = true;
      const { page, browser } = await visit({ history: H4, routes: [[/\/search\?.*recently-viewed/, (route) => (broken ? route.fulfill({ status: 500, contentType: 'text/html', body: 'x' }) : route.continue())]] });
      await reach(page);
      await pick(page, 'recent');
      await waitStatus(page, 'error');
      await settle(page);
      let r = await read(page);
      check('T03-N4 /search 500: câu lỗi, không mũi tên thừa', r.status === r.want.error && !r.rowShown && !r.busy && r.selected === 'recent', r, 'status = data-error');
      broken = false;
      await pick(page, 'recent');
      await waitCards(page);
      r = await read(page);
      check('T03-N4 bấm lại tab: 4 thẻ, hết câu lỗi', r.cards.length === 4 && !r.status && r.rowShown, r, '4 thẻ');
      await browser.close();
    }
    {
      const { page, browser } = await visit({ history: ['111', '222'] });
      await reach(page);
      await pick(page, 'recent');
      await waitStatus(page, 'empty');
      const r = await read(page);
      check('T03-N4 0 kết quả: câu trống, tab còn', r.status === r.want.empty && r.tablists === 1 && !r.rowShown && !r.busy, r, 'status = data-empty');
      await browser.close();
    }
    {
      const { page, browser } = await visit({ history: H4, routes: [[/\/recommendations\/products/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<div></div>' })]] });
      await reach(page);
      const r = await read(page);
      check('T03-N4 gợi ý rỗng: section ẩn, 0 tab', r.hidden && r.tablists === 0, r, 'hidden');
      await browser.close();
    }
  },

  async editor() {
    {
      const { page, browser, errors } = await visit({ view: 'qa-recent-2', history: H4 });
      await reach(page, 0);
      await reach(page, 1);
      const [a, b] = [await read(page, 0), await read(page, 1)];
      check('T03-N5 hai section: 1 tablist ở section đầu', a.tablists === 1 && a.selected === 'related' && b.selected === '' && b.headerShown && !a.dup.length && !errors.length, { a, b, errors }, '1 tablist, 0 id trùng');
      await browser.close();
    }
    {
      const { page, browser, requests, errors } = await visit({ history: H4 });
      await reach(page);
      const html = await page.evaluate(async (s) => { const u = location.pathname + location.search; const d = new DOMParser().parseFromString(await (await fetch(u)).text(), 'text/html'); return d.querySelector(s).closest('.shopify-section').innerHTML; }, S.root);
      for (let i = 0; i < 3; i++) {
        await page.evaluate(([s, markup]) => {
          const wrapper = document.querySelector(s).closest('.shopify-section');
          wrapper.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
          wrapper.innerHTML = markup;
          wrapper.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
        }, [S.root, html]);
        await reach(page);
      }
      const before = requests.filter(search).length;
      await pick(page, 'recent');
      await waitCards(page);
      await page.waitForTimeout(500);
      const r = await read(page);
      const n = requests.filter(search).length - before;
      check('T03-N5 nạp lại 3 lần: 1 tablist, 1 request, 4 thẻ', r.tablists === 1 && n === 1 && r.cards.length === 4 && !errors.length, { tablists: r.tablists, n, cards: r.cards, errors }, '1/1/4');
      await browser.close();
    }
  },

  async network() {
    const { page, browser, requests, context } = await visit({ history: H4 });
    if (browserName === 'chromium') { const cdp = await context.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); }
    await safeGoto(page, 'about:blank');
    requests.length = 0;
    await safeGoto(page, `${STORE}/products/${QN}?view=qa-recent`, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    // Một đồng hồ duy nhất (performance timeline): giờ của Node và của trình duyệt lệch nhau vài ms
    const early = await page.evaluate(() => {
      const { loadEventStart } = performance.getEntriesByType('navigation')[0];
      return performance.getEntriesByType('resource').filter((e) => /recently-viewed\.js|product-tabs\.js|recommendations\/products/.test(e.name) && e.startTime < loadEventStart).map((e) => e.name);
    });
    check('T03-P1 trước load: 0 JS của tab, 0 /recommendations', !early.length, early, '0');
    check('T03-P1 chưa cuộn: 0 /search', !requests.some(search), requests.filter(search), '0');
    await reach(page);
    check('T03-P1 cuộn tới, chưa chọn: 0 /search', !requests.some(search), requests.filter(search), '0');
    await pick(page, 'recent');
    await waitCards(page);
    await page.waitForTimeout(500);
    check('T03-P1 chọn tab: đúng 1 /search', requests.filter(search).length === 1, requests.filter(search).length, '1');
    await browser.close();
  },

  async tabshift() {
    for (const size of SIZES) for (const [name, history, limit] of [['H4', H4, 0.02], ['có thẻ giá theo đơn vị', [UNIT, ...H4], null]]) {
      const { page, browser } = await visit({ history, size, routes: [FONTS, [/\/search\?.*recently-viewed/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); }]] });
      await reach(page);
      await watchShift(page, true);
      await pick(page, 'recent');
      await page.waitForTimeout(700);
      const mid = await read(page);
      const heightBusy = await page.evaluate((s) => document.querySelector(s.root).getBoundingClientRect().height, S);
      await waitCards(page);
      await page.waitForTimeout(700);
      const heightDone = await page.evaluate((s) => document.querySelector(s.root).getBoundingClientRect().height, S);
      const all = await readShift(page);
      const sum = all.reduce((a, e) => a + e.value, 0);
      const got = { sum, heightBusy, heightDone, busy: mid.busy, status: mid.status, all };
      if (limit === null) console.log(`GHI ${name} ${size.width}: ${JSON.stringify(got)}`);
      else check(`T03-P2 ${size.width} ${name}`, sum <= limit && mid.busy && !mid.ariaBusy && mid.status === mid.want.loading, got, '≤ 0,02, đang tải có câu và data-busy, không aria-busy (che câu đang tải)');
      await browser.close();
    }
  }
};

(async () => {
  const name = process.argv[2];
  if (!cases[name]) { console.log(`ca: ${Object.keys(cases).join(' | ')}`); process.exit(2); }
  await cases[name]();
  console.log(`KẾT QUẢ ${name}: FAIL=${fails}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log(`LỖI ${e.message}`); process.exit(2); });
