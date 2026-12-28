/**
 * home10.cjs: PRD-37 (home-upgrade-10) Task.10, 10-N1 + một phần 10-N2: 10 mục của trang chủ so cột "Trong video"
 * (docs/plans/home-upgrade-10.md mục 2). MỘT phiên đăng nhập cho mọi ca (openPreview), mỗi ca tải lại trang chủ.
 *
 * Chạy (từ gốc repo):
 *   MSYS_NO_PATHCONV=1 STORE_PASSWORD=... PREVIEW_THEME_ID=193390805288 \
 *     node tools/qa/home10.cjs [--browser chromium|firefox|webkit] [--width 1440|375] [--only N1,N2] [--path /]
 *   Theme dev: thêm QA_BASE=http://127.0.0.1:9239 (WebKit: QA_BASE=https://127.0.0.1:9242).
 * Ca: N1 quốc gia · N2 tìm kiếm · N3 slideshow · N4 New in (kéo) · N5 Shop the bags · N6 Complete the outfit
 *     · N7 video · N9 Shop by category (kéo) · N10 Shop our favorite looks. Chung (G) luôn chạy.
 * In: PASS/FAIL (tính điểm), SKIP (CHƯA KIỂM, nói thiếu gì), INFO (số đo). Ảnh: tools/qa/.state/home10/.
 * 1440 = chuột; 375 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Thoát: 0 không FAIL, 1 có FAIL, 2 lỗi môi trường / sai tham số.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const fs = require('fs');
const path = require('path');

const USAGE = `node tools/qa/home10.cjs [--browser chromium|firefox|webkit] [--width 1440|375] [--only N1,N2,N3,N4,N5,N6,N7,N9,N10] [--path /]
Cần cửa hàng: STORE_PASSWORD (hoặc phiên đã lưu ở tools/qa/.auth/) hoặc QA_BASE; theme review: PREVIEW_THEME_ID=193390805288.`;

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) { console.log(USAGE); process.exit(0); }
const arg = (name, fallback) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : fallback; };
const engine = arg('browser', 'chromium');
const width = Number(arg('width', '1440'));
const only = arg('only', '');
const homePath = arg('path', '/');
const isWide = width >= 768;
const isTouch = !isWide && engine !== 'firefox';
const OUT = path.join(__dirname, '.state', 'home10');

const preview = require('./preview.cjs');
const { openPreview, settle, safeGoto } = preview;

let page;
let HOME = '';
let current = 'G';
let failures = 0;
const net = { pageErrors: [], consoleErrors: [], bad: [] };
const NOISE = /web-pixels|\/wpm\/|monorail|private_access_tokens|shop\.app|favicon|\.well-known|perf-kit|shopifycloud|\/api\/collect|shop_events|privacy-banner|webmcp/;

const out = (tag, name, data) => console.log(`${tag} ${engine} ${width} ${current} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}`);
const check = (name, ok, data) => { if (!ok) failures += 1; out(ok ? 'PASS' : 'FAIL', name, data); };
const skip = (name, why) => out('SKIP', name, why);
const info = (name, data) => out('INFO', name, data);
const sleep = (ms) => page.waitForTimeout(ms); // chỉ dùng khi thứ cần đo CHÍNH LÀ "sau một quãng, không có gì đổi" hoặc nghỉ giữa hai nấc chuột
const until = (fn, argument, timeout = 8000) => page.waitForFunction(fn, argument, { timeout }).then(() => true, () => false);
const press = (locator) => (isTouch ? locator.tap() : locator.click());
const section = (key) => page.locator(`[id^="shopify-section"][id$="__${key}"], [id="x__${key}"]`).first();
const scrollY = () => page.evaluate(() => Math.round(scrollY));
const center = async (locator) => {
  await locator.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await settle(page);
  return locator.boundingBox();
};
const boxOf = (locator) => locator.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });

async function go() {
  await safeGoto(page, HOME, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('PASSWORD ' + page.url());
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
}

/* ---- N1: quốc gia ---- */
async function country() {
  const toggles = page.locator('.localization-form__toggle[commandfor]:visible');
  if (!(await toggles.count())) return skip('toggle', 'không có nút .localization-form__toggle nhìn thấy (cửa hàng một thị trường, hoặc nút nằm trong ngăn menu)');
  const toggle = toggles.first();
  const dialog = page.locator(`[id="${await toggle.getAttribute('commandfor')}"]`);
  await press(toggle);
  if (!(await until((d) => d.open, await dialog.elementHandle()))) return check('open', false, 'hộp không mở');
  await settle(page);
  // nhìn thấy = không phần tử cha nào (tới dialog) bị visually-hidden (clip-path inset 50% hoặc còn 1px) hay ẩn
  const seen = await dialog.evaluate((d) => {
    const shown = (element) => {
      for (let e = element; e && e !== d; e = e.parentElement) {
        const box = e.getBoundingClientRect();
        const style = getComputedStyle(e);
        if (style.display === 'contents') continue;
        if (box.width <= 1 || box.height <= 1 || style.visibility === 'hidden' || style.clipPath.startsWith('inset(50%')) return false;
      }
      return true;
    };
    const found = [];
    const walker = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (/country\/region/i.test(node.textContent) && shown(node.parentElement)) found.push({ text: node.textContent.trim(), in: node.parentElement.tagName + '.' + node.parentElement.className });
    }
    return found;
  });
  check('no-country-text', !seen.length, { visible: seen });
  await page.screenshot({ path: `${OUT}/country-open-${engine}-${width}.png` });
  const input = dialog.locator('[data-localization-search-input]');
  if (!(await input.isVisible())) { check('search-field', false, 'ô tìm không hiện (dưới 2 lựa chọn?)'); }
  else {
    const rows = dialog.locator('[data-localization-search-item]');
    const total = await rows.count();
    const first = (await rows.first().locator('.localization-form__option-name').textContent()).trim();
    const before = await boxOf(input);
    await input.fill(first.slice(0, 3));
    await settle(page);
    const filtered = await rows.evaluateAll((r) => r.filter((x) => !x.hidden).length);
    const after = await boxOf(input);
    await input.fill('zzzzq');
    await settle(page);
    const none = await rows.evaluateAll((r) => r.filter((x) => !x.hidden).length);
    const atNone = await boxOf(input);
    const status = (await dialog.locator('[data-localization-search-status]').textContent()).trim();
    check('filter', filtered >= 1 && (total < 3 || filtered < total) && none === 0 && status !== '', { total, query: first.slice(0, 3), filtered, none, status });
    const moved = [after.y - before.y, atNone.y - before.y].map((n) => Math.round(n * 10) / 10);
    check('input-stays', moved.every((n) => Math.abs(n) <= 0.5), { movedPx: moved });
    await input.fill('');
  }
  let escapes = 0;
  while (escapes < 2 && (await dialog.evaluate((d) => d.open))) { await page.keyboard.press('Escape'); escapes += 1; await settle(page); }
  const state = { escapes, open: await dialog.evaluate((d) => d.open), focusOnToggle: await toggle.evaluate((e) => e === document.activeElement) };
  check('esc-returns-focus', !state.open && state.focusOnToggle, state);
}

/* ---- N2: tìm kiếm ---- */
async function search() {
  const results = page.locator('#SearchDrawer-Results');
  const input = page.locator('#SearchDrawer-Input');
  const openDrawer = async () => {
    await press(page.locator('[data-search-drawer-trigger]:visible').first());
    return until(() => document.querySelector('search-drawer dialog')?.open);
  };
  // chỉ gọi từ ô trống (mới mở hoặc sau Clear), nên data-state=results là của đúng từ vừa gõ
  const type = async (text) => {
    await input.fill(text);
    const done = await until(() => {
      const box = document.querySelector('#SearchDrawer-Results');
      return document.querySelector('search-drawer').dataset.state === 'results' && box.children.length > 0;
    }, null, 10000);
    await settle(page);
    return done;
  };
  if (!(await openDrawer())) return check('open', false, 'bảng tìm không mở');
  if (!(await type('bag'))) return check('results', false, { state: await page.locator('search-drawer').getAttribute('data-state') });
  await page.screenshot({ path: `${OUT}/search-bag-${engine}-${width}.png` });
  const suggestions = await results.locator('.predictive-search__suggestion').evaluateAll((as) => as.map((a) => ({ text: a.textContent.trim(), marked: a.querySelector('.highlight')?.textContent || '' })));
  if (!suggestions.length) info('suggestions', 'cửa hàng KHÔNG trả gợi ý (queries) cho "bag": cột gợi ý tự ẩn (H5), báo người dùng');
  else check('suggestions-marked', suggestions.some((s) => /bag/i.test(s.marked)), suggestions);
  const tabs = results.locator('[role="tab"]');
  const names = await tabs.allTextContents();
  const switched = [];
  for (let i = names.length - 1; i >= 0; i -= 1) {
    await press(tabs.nth(i));
    await settle(page);
    switched.push({ tab: names[i].trim(), selected: await tabs.nth(i).getAttribute('aria-selected'), panels: await results.locator('[role="tabpanel"]:visible').count() });
  }
  check('tabs', names.length >= 2 && switched.every((s) => s.selected === 'true' && s.panels === 1), switched);
  const grid = results.locator('#PredictiveSearch-Panel-products .predictive-search__grid');
  if (!(await grid.count())) skip('columns', 'không có tab Products cho "bag"');
  else {
    const columns = await grid.evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
    check('columns', columns === (isWide ? 3 : 1), { columns, expected: isWide ? 3 : 1 });
    const prices = await grid.locator('.search-result-card__price').evaluateAll((boxes) => boxes.map((box) => {
      const price = box.querySelector('.product-price');
      const was = box.querySelector('s');
      return { display: price ? getComputedStyle(price).display : null, struck: was ? getComputedStyle(was).textDecorationLine : null };
    }));
    check('price-css', prices.length > 0 && prices.every((p) => p.display === 'flex'), { cards: prices.length, displays: [...new Set(prices.map((p) => p.display))] });
    const sale = prices.filter((p) => p.struck !== null);
    if (!sale.length) skip('sale-struck', 'không sản phẩm giảm giá nào trong kết quả "bag"');
    else check('sale-struck', sale.every((p) => p.struck.includes('line-through')), { onSale: sale.length });
  }
  const viewAll = results.locator('.predictive-search__view-all');
  if (!(await viewAll.count())) check('view-all', false, 'không có nút View all');
  else {
    const visible = await viewAll.evaluate((e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.bottom <= innerHeight + 1 && b.top >= 0; });
    await Promise.all([page.waitForURL((u) => u.pathname.endsWith('/search'), { timeout: 15000 }).catch(() => {}), press(viewAll)]);
    const url = new URL(page.url());
    check('view-all', visible && url.pathname.endsWith('/search') && url.searchParams.get('q') === 'bag', { visibleAtBottom: visible, landed: url.pathname + url.search });
    await go();
    await openDrawer();
    await type('bag');
  }
  const clear = page.locator('[data-search-clear]');
  const shown = await clear.isVisible();
  if (shown) await press(clear);
  await settle(page);
  const after = { value: await input.inputValue(), state: await page.locator('search-drawer').getAttribute('data-state'), hidden: await clear.isHidden(), focus: await input.evaluate((e) => e === document.activeElement), left: await results.evaluate((r) => r.children.length) };
  check('clear', shown && after.value === '' && after.state === 'empty' && after.hidden && after.focus && after.left === 0, after);
  // Chuỗi chắc chắn 0 kết quả: "<b>x" vẫn ra sản phẩm, khi đó trang không in lại chữ khách gõ
  await type('<b>zzqqxv');
  const literal = await results.evaluate((r) => ({ hasText: r.textContent.includes('<b>zzqqxv'), injected: [...r.querySelectorAll('b')].filter((b) => b.textContent.startsWith('zzqqxv')).length, said: r.querySelector('[data-live-text]')?.textContent.trim() || '' }));
  check('literal-markup', literal.hasText && literal.injected === 0, literal);
}

/* ---- N3: slideshow ---- */
async function slideshow() {
  const root = section('slideshow').locator('carousel-slider').first();
  const track = root.locator('.carousel__track');
  await until(() => document.querySelector('carousel-slider')?.matches(':defined'));
  const shape = await track.evaluate((t) => ({ slides: t.querySelectorAll('.carousel__slide').length, snap: getComputedStyle(t).scrollSnapType, overflowY: getComputedStyle(t).overflowY }));
  if (shape.slides < 2) return skip('slides', { ...shape, why: 'cần >= 2 slide' });
  if (!shape.snap.startsWith('y')) return skip('vertical', { ...shape, why: 'slideshow không ở bố cục dọc (controls_position khác Right)' });
  const at = () => track.evaluate((t) => ({ index: Math.round(t.scrollTop / t.clientHeight), off: Math.round(t.scrollTop % t.clientHeight), y: Math.round(scrollY) }));
  if (!isWide) {
    if (!isTouch || engine !== 'chromium') return skip('swipe', 'vuốt cảm ứng thật chỉ giả lập được ở Chromium');
    const box = await boxOf(track);
    const bottom = Math.min(box.y + box.h, page.viewportSize().height);
    const from = { x: Math.round(box.x + box.w * 0.4), y: Math.round(box.y + (bottom - box.y) * 0.75) };
    const cdp = await page.context().newCDPSession(page);
    // Dừng tự chạy trước: nếu không, slide đổi theo nhịp 5 s bị đọc nhầm thành kết quả vuốt. Dùng dispatchTouchEvent:
    // synthesizeScrollGesture không cuộn được track này (2026-12-28).
    const pause = root.locator('button[aria-label*="ause"]').first();
    if (await pause.count()) await pause.tap();
    const travel = Math.round((bottom - box.y) * 0.55);
    const swipes = [];
    for (let i = 0; i < shape.slides + 1 && (await scrollY()) === 0; i += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
      for (let n = 1; n <= 15; n += 1) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x, y: from.y - Math.round((travel * n) / 15) }] });
        await sleep(16);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(1200);
      swipes.push(await at());
    }
    const steps = swipes.slice(0, shape.slides - 1).map((s) => s.index);
    return check('swipe-no-trap', steps.every((index, i) => index === i + 1) && (await scrollY()) > 0, { swipes });
  }
  const interval = Number(await root.getAttribute('data-interval')) || 0;
  const box = await boxOf(track);
  await page.mouse.move(box.x + box.w / 2, box.y + Math.min(box.h, 800) / 2);
  await settle(page);
  const notch = async (dy) => { await page.mouse.wheel(0, dy); await sleep(1500); await settle(page); return at(); };
  if ((await root.getAttribute('data-autoplay')) === null) skip('hover-stops', 'slideshow không bật tự chạy');
  else {
    const first = await at();
    await sleep(interval + 1500);
    const later = await at();
    check('hover-stops', first.index === later.index, { intervalMs: interval, first: first.index, later: later.index });
  }
  let start = await at();
  // tua ngược về slide đầu trước khi đếm nấc
  for (let i = 0; i < shape.slides && start.index > 0; i += 1) start = await notch(-100);
  const down = [start];
  for (let i = 1; i < shape.slides; i += 1) down.push(await notch(100));
  check('one-notch-one-slide', down.every((s, i) => s.index === i && s.y === 0 && Math.abs(s.off) <= 2), down);
  const past = await notch(100);
  check('last-slide-releases', past.y > 0, past);
  const up = [];
  for (let i = 0; i < shape.slides + 3; i += 1) {
    up.push(await notch(-100));
    const last = up[up.length - 1];
    if (last.y === 0 && last.index === 0) break;
  }
  const indexes = up.map((s) => s.index);
  check('reverse', indexes[indexes.length - 1] === 0 && up[up.length - 1].y === 0 && indexes.every((v, i) => (i ? indexes[i - 1] - v : shape.slides - 1 - v) <= 1), up);
}

/* ---- N4, N9: hàng kéo được ---- */
async function row(key) {
  const host = section(key).locator('scroll-row:visible').first();
  if (!(await host.count())) return skip('row', `section ${key} không có <scroll-row>`);
  const list = host.locator('[data-row-list]');
  await center(list);
  await until((k) => document.querySelector(`[id$="__${k}"] scroll-row`)?.matches(':defined'), key);
  const range = await list.evaluate((l) => l.scrollWidth - l.clientWidth);
  const controls = await host.locator('.scroll-row__controls').isVisible().catch(() => false);
  if (!isWide) {
    if (isTouch) check('no-arrows-touch', !controls, { arrowsShown: controls });
    else skip('no-arrows-touch', 'Firefox không giả lập cảm ứng');
    const snap = await list.evaluate((l) => ({ overflowX: getComputedStyle(l).overflowX, snap: getComputedStyle(l).scrollSnapType }));
    return check('swipeable', range > 0 && /auto|scroll/.test(snap.overflowX), { range, ...snap });
  }
  if (range < 160) return skip('drag', { range, why: 'hàng không đủ rộng để kéo 200px (cần thêm thẻ)' });
  check('arrows', controls, { arrowsShown: controls });
  const box = await boxOf(list);
  const link = list.locator('li a[href]:visible').first();
  const linkBox = await link.boundingBox();
  const url = page.url();
  const x = Math.min(linkBox.x + linkBox.width / 2 + 220, box.x + box.w - 20);
  const y = linkBox.y + linkBox.height / 2;
  const before = await list.evaluate((l) => l.scrollLeft);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 200, y, { steps: 20 });
  const dragging = await host.getAttribute('data-dragging');
  await page.mouse.up();
  await until((k) => !document.querySelector(`[id$="__${k}"] scroll-row`).hasAttribute('data-dragging'), key);
  await settle(page);
  const rest = await list.evaluate((l) => {
    const pad = parseFloat(getComputedStyle(l).paddingInlineStart) || 0;
    const left = l.getBoundingClientRect().left + pad;
    const off = Math.min(...[...l.children].map((c) => Math.abs(c.getBoundingClientRect().left - left)));
    return { scrollLeft: Math.round(l.scrollLeft), edgeOffPx: Math.round(off * 10) / 10, atEnd: l.scrollLeft >= l.scrollWidth - l.clientWidth - 1 };
  });
  check('drag', dragging !== null && rest.scrollLeft - before >= 150 && (rest.edgeOffPx <= 2 || rest.atEnd) && page.url() === url,
    { before: Math.round(before), ...rest, dataDragging: dragging !== null, navigated: page.url() !== url });
  // bấm thường sau khi kéo phải mở link
  const next = await list.evaluate((l) => {
    const view = l.getBoundingClientRect();
    for (const a of l.querySelectorAll('li a[href]')) {
      const b = a.getBoundingClientRect();
      const px = b.left + b.width / 2;
      const py = b.top + b.height / 2;
      if (b.width && px > view.left && px < view.right && py > 0 && py < innerHeight && a.contains(document.elementFromPoint(px, py))) return { x: px, y: py, href: a.pathname };
    }
    return null;
  });
  if (!next) return skip('click-opens', 'không link nào trong khung bấm được ở giữa');
  await Promise.all([page.waitForURL((u) => u.href !== url, { timeout: 15000 }).catch(() => {}), page.mouse.click(next.x, next.y)]);
  check('click-opens', page.url() !== url, { expected: next.href, landed: new URL(page.url()).pathname });
}

/* ---- N5: Shop the bags ---- */
async function shopImage() {
  const root = section('review_shop_image').locator('.s-shop-the-image').first();
  if (!(await root.count())) return skip('section', 'không có .s-shop-the-image');
  const media = root.locator('.s-shop-the-image__media');
  const products = root.locator('.s-shop-the-image__products');
  const grid = root.locator('.s-shop-the-image__grid');
  await root.evaluate((e) => e.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }));
  if (!isWide) {
    await center(grid);
    const m = await grid.evaluate((g) => {
      const item = g.querySelector('.s-shop-the-image__item').getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(g).columnGap) || 0;
      const pad = parseFloat(getComputedStyle(g).paddingInlineStart) || 0;
      return { item, gap, inner: g.clientWidth - 2 * pad, range: g.scrollWidth - g.clientWidth, count: g.children.length };
    });
    if (m.count < 2) return check('one-card', Math.abs(m.item - m.inner) <= 2, m);
    const expected = (m.inner - m.gap) / 1.2;
    check('row-1.2', Math.abs(m.item - expected) <= 2 && m.range > 0, { ...m, expectedItem: Math.round(expected * 10) / 10 });
    return check('image-above', (await boxOf(media)).y < (await boxOf(products)).y);
  }
  if (!(await root.evaluate((e) => e.classList.contains('s-shop-the-image--framed')))) return skip('framed', 'không có --framed (bố cục không phải lưới, thiếu ảnh hoặc thiếu sản phẩm)');
  await center(products);
  // khung cuộn có đệm 4px và lề âm 4px (vòng focus): so phần nội dung với khối ảnh
  const frame = await products.evaluate((p) => p.getBoundingClientRect().height - parseFloat(getComputedStyle(p).paddingTop) - parseFloat(getComputedStyle(p).paddingBottom));
  const [a, b] = [await boxOf(media), await boxOf(products)];
  check('same-height', Math.abs(a.h - frame) <= 1, { media: Math.round(a.h * 10) / 10, products: Math.round(frame * 10) / 10 });
  const range = await products.evaluate((p) => p.scrollHeight - p.clientHeight);
  if (range <= 0) return skip('scroll-chain', { range, why: 'sản phẩm chưa đủ để cuộn trong khung' });
  await page.mouse.move(b.x + b.w / 2, Math.max(b.y, 0) + 200);
  const y0 = await scrollY();
  await page.mouse.wheel(0, 120);
  await sleep(700);
  const inner = { top: await products.evaluate((p) => Math.round(p.scrollTop)), pageMoved: (await scrollY()) - y0 };
  check('scrolls-inside-first', inner.top > 0 && Math.abs(inner.pageMoved) <= 1, { ...inner, range });
  await products.evaluate((p) => { p.scrollTop = p.scrollHeight; });
  await sleep(700);
  const y1 = await scrollY();
  const now = await boxOf(products);
  await page.mouse.move(now.x + now.w / 2, Math.min(Math.max(now.y, 0) + 200, 880));
  await page.mouse.wheel(0, 300);
  await sleep(900);
  const chained = (await scrollY()) - y1;
  check('end-releases-page', chained > 0, { pageMovedPx: chained });
}

/* ---- N6: Complete the outfit ---- */
async function outfits() {
  const root = section('review_outfits').locator('.s-outfits').first();
  if (!(await root.count())) return skip('section', 'không có .s-outfits');
  await center(root);
  if (!(await until(() => !document.querySelector('.s-outfits outfit-set [data-outfit-tabs]') || document.querySelector('.s-outfits outfit-set[data-upgraded]')))) return check('upgraded', false, 'outfit-set không nâng cấp');
  await root.evaluate((e) => Promise.all([...e.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  await settle(page);
  await root.evaluate((e) => {
    window.qaShift = 0;
    if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) { window.qaShift = null; return; }
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => {
      if (entry.sources?.some((s) => s.node && e.contains(s.node))) window.qaShift += entry.value;
    })).observe({ type: 'layout-shift' });
  });
  const sectionTabs = root.locator('.s-outfits__tabs [role="tab"]');
  const sets = Math.max(await sectionTabs.count(), 1);
  const seen = [];
  for (let s = 0; s < sets; s += 1) {
    if (sets > 1) { await press(sectionTabs.nth(s)); await settle(page); }
    const panel = root.locator('[data-section-tab-panel]:visible').first();
    const thumbs = panel.locator('[data-outfit-tabs] a');
    const count = await thumbs.count();
    const heights = [];
    let right = true;
    for (let i = 0; i < count; i += 1) {
      await press(thumbs.nth(i));
      await settle(page);
      heights.push(Math.round((await boxOf(panel)).h * 10) / 10);
      right = right && (await panel.evaluate((p, n) => {
        const cards = [...p.querySelectorAll('[data-set-item]')];
        return !cards[n].inert && cards.filter((c) => !c.inert).length === 1;
      }, i));
    }
    seen.push({ set: s + 1, products: count || 1, heights, oneShown: right });
  }
  check('height-stable', seen.every((x) => x.heights.length < 2 || Math.max(...x.heights) - Math.min(...x.heights) <= 1), seen);
  check('one-card-shown', seen.every((x) => x.oneShown), { sets });
  const shift = await page.evaluate(() => window.qaShift);
  if (shift === null) skip('layout-shift', 'trình duyệt không có layout-shift API');
  else check('layout-shift', shift === 0, { value: shift });
  if (sets > 1) check('set-tabs', (await sectionTabs.nth(sets - 1).getAttribute('aria-selected')) === 'true' && (await root.locator('[data-section-tab-panel]:visible').count()) === 1, { sets });
  else skip('set-tabs', 'chỉ có một bộ');
}

/* ---- N7: video ---- */
async function video() {
  const player = section('review_video').locator('video-player').first();
  if (!(await player.count())) return skip('section', 'không có <video-player>');
  const toggle = player.locator('[data-video-toggle]');
  await center(player);
  if (!(await until(() => document.querySelector('[id$="__review_video"] video-player[data-state]')))) return check('upgraded', false, 'không có data-state');
  const shape = await player.evaluate((p) => ({
    mode: p.dataset.mode,
    controls: [...p.querySelectorAll('video')].filter((v) => v.controls).length,
    buttons: p.querySelectorAll('button').length,
    hidden: p.querySelector('[data-video-toggle]').hidden,
    canDecode: p.querySelector('video').canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'),
  }));
  check('one-button-no-native', shape.controls === 0 && shape.buttons === 1 && !shape.hidden, shape);
  const state = () => player.evaluate((p) => ({
    state: p.dataset.state,
    paused: p.querySelector('video').paused,
    name: p.querySelector('[data-video-toggle]').getAttribute('aria-label'),
    play: p.querySelector('[data-video-toggle]').dataset.labelPlay,
    pause: p.querySelector('[data-video-toggle]').dataset.labelPause,
  }));
  const matches = (s) => s.name === (s.state === 'playing' ? s.pause : s.play);
  if (!shape.canDecode) return skip('play-pause', `${engine} không giải mã được mp4 H.264 (canPlayType rỗng): phát/dừng và đổi tên nút CHƯA KIỂM`);
  const wait = (value) => until((v) => document.querySelector('[id$="__review_video"] video-player').dataset.state === v, value, 15000);
  const steps = [];
  if (shape.mode === 'auto') await wait('playing');
  steps.push(await state());
  const wants = shape.mode === 'auto' ? ['paused', 'playing'] : ['playing', 'paused'];
  for (const want of wants) {
    await press(toggle);
    const reached = await wait(want);
    steps.push(await state());
    // canPlayType nói "được" nhưng bản Playwright không nạp nổi file: không phải lỗi theme đã chứng minh
    if (!reached && engine !== 'chromium') {
      const media = await player.evaluate((p) => { const v = p.querySelector('video'); return { readyState: v.readyState, error: v.error?.code ?? null, networkState: v.networkState }; });
      if (media.readyState < 2) return skip('play-pause', { why: `${engine} không nạp được dữ liệu video: phát/dừng CHƯA KIỂM`, ...media });
    }
  }
  const expected = [shape.mode === 'auto' ? 'playing' : 'idle', ...wants];
  check('play-pause', steps.every((s, i) => s.state === expected[i] && matches(s) && s.paused === (s.state !== 'playing')),
    steps.map((s) => ({ state: s.state, name: s.name, paused: s.paused })));
}

/* ---- N10: Shop our favorite looks ---- */
const duplicateIds = () => page.evaluate(() => {
  const count = {};
  document.querySelectorAll('[id]').forEach((e) => { const id = e.getAttribute('id'); count[id] = (count[id] || 0) + 1; });
  return Object.keys(count).filter((id) => count[id] > 1);
});

async function looks() {
  const root = section('review_gallery').locator('shoppable-gallery').first();
  if (!(await root.count())) return skip('section', 'không có <shoppable-gallery>');
  await center(root);
  await until(() => document.querySelector('[data-look-open][role="button"]'));
  const grid = await root.locator('[data-look]').evaluateAll((list) => list.map((l) => ({
    count: l.querySelector('.b-gallery-image__count')?.textContent.trim(),
    video: !!l.querySelector('[data-look-video]'),
    play: !!l.querySelector('.b-gallery-image__play'),
  })));
  check('four-looks', grid.length === 4 && grid.map((g) => g.count).join() === '4,3,1,2', grid);
  check('play-icon-on-video', grid.some((g) => g.video) && grid.every((g) => g.video === g.play), { withVideo: grid.filter((g) => g.video).length });
  const before = await duplicateIds();
  check('ids-before', !before.length, before);
  const opener = root.locator('[data-look-open]').first();
  const dialog = root.locator('dialog');
  await opener.scrollIntoViewIfNeeded();
  await press(opener);
  const loaded = () => until(() => document.querySelector('shoppable-gallery dialog[open] [data-look-product-content] [name="add"]'), null, 15000);
  if (!(await loaded())) return check('open', false, { url: page.url() });
  await settle(page);
  const title = () => dialog.locator('[data-look-product-content] [id*="QuickViewTitle-"]').textContent().then((t) => t.trim());
  const first = await title();
  check('open', true, { title: first, thumbs: await dialog.locator('[data-look-product]').count() });
  await page.screenshot({ path: `${OUT}/look-open-${engine}-${width}.png` });
  const open = await duplicateIds();
  check('ids-open', !open.length, open);
  const thumbs = dialog.locator('[data-look-product]');
  if ((await thumbs.count()) > 1) {
    await press(thumbs.nth(1));
    const changed = await until((t) => { const h = document.querySelector('shoppable-gallery dialog [data-look-product-content] [id*="QuickViewTitle-"]'); return h && h.textContent.trim() !== t; }, first, 15000);
    check('switch-product', changed && (await thumbs.nth(1).getAttribute('aria-current')) === 'true', { to: changed ? await title() : null });
  } else skip('switch-product', 'bộ 1 chỉ một sản phẩm');
  const next = dialog.locator('[data-look-step="1"]');
  if (await next.count()) {
    await press(next);
    const said = await until(() => /\d/.test(document.querySelector('[data-look-status]').textContent), null, 3000);
    const status = (await dialog.locator('[data-look-status]').textContent()).trim();
    const ready = await loaded();
    await settle(page);
    check('next-look', ready && said && /2\D+4/.test(status), { status, title: ready ? await title() : null });
    const again = await duplicateIds();
    check('ids-second-look', !again.length, again);
  } else skip('next-look', 'không có nút sang bộ khác');
  await press(dialog.locator('.overlay-dialog__close'));
  await until(() => !document.querySelector('shoppable-gallery dialog').open);
  await settle(page);
  const state = { open: await dialog.evaluate((d) => d.open), focusOnLink: await opener.evaluate((e) => e === document.activeElement) };
  check('close-returns-focus', !state.open && state.focusOnLink, state);
}

/* ---- Chung: cuộn ngang, CLS, ảnh từng section ---- */
async function general() {
  await go();
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < (await height()); y += 600) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await sleep(250);
  }
  await settle(page);
  const cls = await page.evaluate(() => window.qaCls);
  if (!cls) skip('cls', 'chỉ Chromium có layout-shift API');
  else check('cls', cls.max <= 0.1, { page: Math.round(cls.max * 10000) / 10000, sections: cls.by });
  for (const key of ['slideshow', 'review_tabs', 'review_shop_image', 'review_outfits', 'review_video', 'review_collections', 'review_gallery']) {
    const target = section(key);
    if (!(await target.count())) { skip('shot', key + ': không có section'); continue; }
    await target.scrollIntoViewIfNeeded();
    await settle(page);
    await target.screenshot({ path: `${OUT}/${key}-${engine}-${width}.png` }).catch((e) => info('shot-error', { key, error: e.message.split('\n')[0] }));
  }
  const size = page.viewportSize();
  for (const w of isWide ? [] : [320, 375]) {
    await page.setViewportSize({ width: w, height: size.height });
    await settle(page);
    const over = await page.evaluate(() => {
      const root = document.documentElement;
      const px = root.scrollWidth - root.clientWidth;
      scrollTo({ left: 100, behavior: 'instant' });
      const moved = scrollX;
      scrollTo({ left: 0, behavior: 'instant' });
      return { px, moved };
    });
    check(`no-h-scroll-${w}`, over.px <= 0 || over.moved === 0, over);
  }
  if (!isWide) await page.setViewportSize(size);
}

function reportNet() {
  current = 'G';
  const unique = (list) => [...new Set(list)];
  check('pageerror', !net.pageErrors.length, unique(net.pageErrors));
  check('console-error', !net.consoleErrors.length, unique(net.consoleErrors));
  check('http>=400', !net.bad.length, unique(net.bad));
}

const CASES = {
  N1: country, N2: search, N3: slideshow, N4: () => row('review_tabs'), N5: shopImage, N6: outfits, N7: video,
  N9: () => row('review_collections'), N10: looks,
};

(async () => {
  const names = only ? only.split(',').map((n) => n.trim().toUpperCase()) : Object.keys(CASES);
  if (!['chromium', 'firefox', 'webkit'].includes(engine) || !width || names.some((n) => !CASES[n])) { console.error(USAGE); process.exit(2); }
  if (!process.env.STORE_PASSWORD && !preview.QA_BASE && !fs.existsSync(preview.authFile())) { console.error('Thiếu cửa hàng.\n' + USAGE); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
  const contextOptions = isTouch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {};
  const opened = await openPreview({ path: homePath, browserName: engine, viewport: { width, height: isWide ? 900 : 812 }, contextOptions });
  page = opened.page;
  HOME = page.url();
  page.setDefaultTimeout(15000);
  await page.addInitScript(() => {
    if (!PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) return;
    // cửa sổ phiên (1 s giữa hai lần, tối đa 5 s) như CLS; kèm tổng theo section
    const cls = (window.qaCls = { max: 0, by: {} });
    let sum = 0;
    let first = 0;
    let last = 0;
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => {
      if (entry.hadRecentInput) return;
      if (entry.startTime - last > 1000 || entry.startTime - first > 5000) { sum = 0; first = entry.startTime; }
      last = entry.startTime;
      sum += entry.value;
      cls.max = Math.max(cls.max, sum);
      const node = entry.sources?.[0]?.node;
      const id = (node?.nodeType === 1 ? node : node?.parentElement)?.closest('.shopify-section')?.id.split('__').pop() || 'other';
      cls.by[id] = Math.round(((cls.by[id] || 0) + entry.value) * 10000) / 10000;
    })).observe({ type: 'layout-shift', buffered: true });
  });
  page.on('pageerror', (e) => net.pageErrors.push(`${current}: ${e.message.slice(0, 160)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !NOISE.test(m.text() + ' ' + (m.location().url || ''))) net.consoleErrors.push(`${current}: ${m.text().slice(0, 160)}`);
  });
  page.on('response', (r) => {
    if (r.status() < 400 || NOISE.test(r.url())) return;
    net.bad.push(`${current}: ${r.status()} ${r.url().slice(0, 120)}`);
    try { preview.check429?.(r.status(), r.url()); } catch (e) { console.error(e.message); }
  });
  try {
    for (const name of [...names, 'G']) {
      current = name;
      try {
        if (name === 'G') await general();
        else { await go(); await CASES[name](); }
      } catch (error) {
        if (/BLOCKED_429|PASSWORD/.test(error.message)) throw error;
        check('error', false, error.message.split('\n')[0]);
      }
    }
    reportNet();
  } finally {
    await opened.browser.close();
  }
  console.log(failures ? `KẾT QUẢ: ${failures} FAIL` : 'KẾT QUẢ: 0 FAIL (đọc các dòng SKIP: đó là CHƯA KIỂM)');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message.slice(0, 400)); process.exit(2); });
