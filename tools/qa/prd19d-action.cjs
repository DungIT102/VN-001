/**
 * prd19d-action.cjs: PRD-19d (See it in action, Style it with, thanh mua dính), các AC "M <ca>" trong docs/tasks/product-page-plus-d.md.
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 STORE_PASSWORD=... node qa/prd19d-action.cjs <ca>
 *   rows        T01a-N1 (đếm, thứ tự, id trùng; Q1, Q0) + T03a-N2 (mũi tên, 2 block, thay HTML section)
 *   dialog      T03a-N1 (mở video, trước/sau, ảnh nhỏ, đóng; Q1)
 *   network     T03a-P1 (0 byte video trước khi bấm)
 *   bar         T03b-N1 (lúc ẩn/hiện, Fd + Fdgrid, 375/1440) + T01b-N1 vế Fdoff
 *   barvariant  T03b-N2 (thanh đổi theo biến thể, phản hồi thiếu vùng sticky)
 *   barnotify   T03b-N4 (Notify me, contact_posted, nút chọn)
 *   layout      T02-N1 (số đo)
 *   shift       T02-P1
 *   focus       T03b-A1
 * Biến môi trường: QA_VIEW (Fd, mặc định qa-action), QA_VIEW_GRID (qa-action-grid), QA_VIEW_OFF (qa-action-off).
 * Script KHÔNG bao giờ gửi POST /contact (bị chặn ở context).
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi môi trường/script (429, trang mật khẩu, không 200). CHƯA KIỂM in riêng, không tính FAIL.
 */
// Mã đầu tên file nguồn của Video-inaction-styles-01…05 (Admin files, 2026-12-22)
const VIDEO_ORDER = ['b931d66c', '0892e541', 'c24692e9', '59e0d763', 'e024d9f0'];
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, guardRequest, check429, STORE } = require('./preview.cjs');

// Hợp đồng DOM (mục "Bàn giao" của task): sửa selector ở đây
const S = {
  row: 'scroll-row',
  rowPrev: '[data-row-prev]',
  rowNext: '[data-row-next]',
  rowList: '[data-row-list]',
  videoButton: '.product-videos__button[data-index]',
  videoTemplate: 'template[data-video-index]',
  stage: '[data-video-stage]',
  videoPrev: '[data-video-prev]',
  videoNext: '[data-video-next]',
  videoThumb: '[data-video-thumb]',
  videoStatus: '[data-video-status]',
  dialogClose: '.overlay-dialog__close',
  card: '.product-card',
  cardLink: '.product-card__title',
  sticky: 'sticky-buy',
  stickyRegion: '[data-product-region="sticky"]',
  stickyBar: '.sticky-buy__bar',
  stickyMedia: '.sticky-buy__media',
  stickyInfo: '.sticky-buy__info',
  stickyButton: '.sticky-buy__button',
  stickyOptions: '[data-sticky-options]',
  notifyTarget: '[data-notify-target]',
  buy: '.main-product [data-product-region="buy"]',
  picker: '.main-product [data-product-region="picker"]',
  column: '.main-product__info',
  section: '.shopify-section:has(.main-product)',
  header: '.site-header'
};

const QN = 'qa-action';
const Q1 = 'qa-one-image';
const Q0 = 'qa-stock-states';
const FD = process.env.QA_VIEW || 'qa-action';
const FDGRID = process.env.QA_VIEW_GRID || 'qa-action-grid';
const FDOFF = process.env.QA_VIEW_OFF || 'qa-action-off';
// prd19-data.mjs: thứ tự metafield style_with và số video của QN (Video-inaction-styles-01..05; 01 ngang, 02-05 dọc)
const QN_CARDS = ['platform-heel-sandals', 'qa-ten-sizes', 'qa-sold-out', 'ruched-short-dress-black'];
const QN_VIDEOS = 5;
const MEDIA_URL = /\.(mp4|m3u8|mov)(\?|$)|\/videos\//i;

let failed = 0;
const check = (name, isOk, measured, limit) => {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${name} | đo: ${JSON.stringify(measured)} | ngưỡng: ${limit}`);
};
const info = (name, value) => console.log(`INFO ${name} | ${JSON.stringify(value)}`);
const unchecked = (name, why) => console.log(`CHƯA KIỂM ${name} | ${why}`);
const near = (a, b, tolerance) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tolerance;
const hasTemplate = (view) => fs.existsSync(path.join(__dirname, '..', '..', 'templates', `product.${view}.json`));

let session = null;
const pageErrors = [];
const consoleErrors = [];
const contactPosts = [];
// Log của nền tảng Shopify không tính (mục 1 của task: Đo sau settle(); không tính log của Shopify)
const SHOPIFY_NOISE = /shopifycloud|\/cdn\/wpm|web-pixels|shop\.app|monorail|perf-kit|shop-js|theme-hot-reload|privacy-banner|webmcp|private_access_tokens|\/checkouts\//i;

async function start(width = 1440, height = 900) {
  session = await openPreview({ path: `/products/${QN}?view=${FD}`, viewport: { width, height }, noPopup: true });
  if (session.status !== 200) throw new Error(`ENV: /products/${QN}?view=${FD} trả ${session.status}`);
  await session.context.route(/\/contact([?#/]|$)/, (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    contactPosts.push(route.request().url());
    return route.abort();
  });
  session.page.on('pageerror', (e) => pageErrors.push('pageerror: ' + e.message));
  session.page.on('console', (m) => {
    const text = `${m.text()} ${(m.location() && m.location().url) || ''}`;
    if (m.type() === 'error' && !SHOPIFY_NOISE.test(text)) consoleErrors.push(text.slice(0, 200));
  });
  return session.page;
}
const stop = async () => {
  if (session) await session.browser.close();
  session = null;
};

async function go(page, url) {
  const res = await safeGoto(page, `${STORE}${url}`, { waitUntil: 'load' });
  if (!res || res.status() !== 200 || page.url().includes('/password')) throw new Error(`ENV: ${url} trả ${res && res.status()} ${page.url()}`);
  await page.addStyleTag({ content: '#shopify-pc__banner, #shopify-pc__prefs, #preview-bar-iframe { display: none !important; }' });
  await page.locator('.main-product').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}
const open = (page, { handle = QN, view = FD, variant = '', extra = '' } = {}) => go(page, `/products/${handle}?view=${view}${variant ? '&variant=' + variant : ''}${extra}`);

async function fetchHtml(page, url) {
  await guardRequest(`${STORE}${url}`);
  const res = await page.evaluate(async (u) => {
    const r = await fetch(u);
    return { status: r.status, url: r.url, text: await r.text() };
  }, url);
  check429(res.status, `${STORE}${url}`);
  if (res.status !== 200 || res.url.includes('/password')) throw new Error(`ENV: ${url} trả ${res.status} ${res.url}`);
  return res.text;
}

// Id biến thể của QN theo "Màu/Size" (đọc .js, không ghi cứng)
async function variantIds(page) {
  const product = JSON.parse(await fetchHtml(page, `/products/${QN}.js`));
  const ids = Object.fromEntries(product.variants.map((v) => [v.options.join('/'), String(v.id)]));
  const missing = ['Black/S', 'Red/S', 'Red/M'].filter((k) => !ids[k]);
  if (missing.length) throw new Error(`ENV: ${QN} thiếu biến thể ${missing.join(', ')}`);
  return ids;
}

// Thiếu phần tử = FAIL nêu đúng selector (không văng lỗi)
async function need(page, name, selectors) {
  const missing = await page.evaluate((list) => list.filter((s) => !document.querySelector(s)), selectors);
  if (missing.length) check(name, false, { thiếu: missing }, 'đủ phần tử theo hợp đồng Bàn giao');
  return !missing.length;
}

// Bấm ô radio theo vị trí option và chữ nhãn, chờ vùng picker được thay
async function pick(page, position, value, variantId) {
  const isClicked = await page.evaluate(([picker, p, v]) => {
    const input = [...document.querySelectorAll(`${picker} input[type=radio][name="option-${p}"]`)].find((r) => r.labels[0].textContent.replace(/\(.*\)/s, '').trim() === v);
    if (!input || input.disabled) return false;
    input.labels[0].click();
    return true;
  }, [S.picker, position, value]);
  if (!isClicked) return false;
  const isSwapped = await page.waitForFunction(([picker, id]) => {
    const p = document.querySelector(picker);
    return p && p.dataset.variantId === id && !document.querySelector('.main-product [aria-busy="true"]');
  }, [S.picker, variantId], { timeout: 15000 }).then(() => true, () => false);
  await settle(page);
  return isSwapped;
}

// Chờ cuộn (trang hoặc một phần tử) đứng yên 150 ms, trần 2 s
const rest = (page, selector = null, index = 0) => page.evaluate(([s, i]) => new Promise((resolve) => {
  const read = () => {
    const el = s && document.querySelectorAll(s)[i];
    return `${window.scrollY}|${el ? el.scrollLeft : 0}`;
  };
  let last = read();
  let since = performance.now();
  const began = since;
  const step = (now) => {
    const value = read();
    if (value !== last) { last = value; since = now; }
    if (now - since > 150 || now - began > 2000) resolve();
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}), [selector, index]);

/* ---------- rows ---------- */

const readBlocks = (page) => page.evaluate((s) => {
  const rows = [...document.querySelectorAll(s.row)];
  const videoRow = rows.find((r) => r.querySelector(s.videoButton));
  const cardRow = rows.find((r) => r.querySelector(s.card));
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  return {
    rows: rows.length,
    buttons: document.querySelectorAll(s.videoButton).length,
    templates: document.querySelectorAll(s.videoTemplate).length,
    indexes: [...document.querySelectorAll(s.videoButton)].map((b) => b.dataset.index),
    cards: cardRow ? [...cardRow.querySelectorAll(s.card)].map((c) => {
      const link = c.querySelector(s.cardLink);
      return link ? new URL(link.href).pathname.split('/').pop() : null;
    }) : [],
    hasVideoRow: !!videoRow,
    duplicates: ids.filter((id, i) => ids.indexOf(id) !== i).slice(0, 5)
  };
}, S);

// Tỉ lệ preview_image và nguồn của từng video: kiểm được 01 ngang / 02-05 dọc; thứ tự giữa 02-05 chỉ in để đối chiếu
const readVideoOrder = (page) => page.evaluate(async (s) => Promise.all([...document.querySelectorAll(s.videoButton)].map(async (button, i) => {
  const img = button.querySelector('img');
  if (img) { img.loading = 'eager'; await img.decode().catch(() => {}); }
  const template = document.querySelectorAll(s.videoTemplate)[i];
  const source = template && template.content.querySelector('source[src*=".mp4"], source[src], video[src]');
  return { source: source ? source.getAttribute('src').split('?')[0].split('/').pop() : null };
})), S);

async function checkCounts(page) {
  await open(page);
  const got = await readBlocks(page);
  check('T01a-N1 QN số nút tròn', got.buttons === QN_VIDEOS, { nút: got.buttons, thiếu: got.buttons ? undefined : S.videoButton }, `${QN_VIDEOS} (số video B0)`);
  check('T01a-N1 QN 4 thẻ đúng thứ tự metafield', got.cards.join() === QN_CARDS.join(), got.cards.length ? got.cards : { thiếu: `${S.row} ${S.card}` }, QN_CARDS.join());
  check('T01a-N1 QN 0 id trùng', !got.duplicates.length, got.duplicates, '0');
  if (got.buttons) {
    const order = await readVideoOrder(page);
    check('T01a-N1 QN thứ tự video 01-05 theo mã file trên store', order.map((o) => String(o.source).slice(0, 8)).join() === VIDEO_ORDER.join(), order.map((o) => o.source), VIDEO_ORDER.join());
  }
  await open(page, { handle: Q1 });
  const one = await readBlocks(page);
  check('T01a-N1 Q1 1 video, 1 thẻ', one.buttons === 1 && one.cards.length === 1, { nút: one.buttons, thẻ: one.cards.length, selector: [S.videoButton, `${S.row} ${S.card}`] }, '1 và 1');
  await open(page, { handle: Q0 });
  const none = await readBlocks(page);
  const isPage = await page.locator(S.column).count();
  check('T01a-N1 Q0 0 phần tử của hai block', isPage === 1 && none.rows === 0 && none.buttons === 0 && none.templates === 0, { rows: none.rows, nút: none.buttons, template: none.templates }, '0');
}

// Đánh dấu hàng theo loại để đọc ổn định: data-qa-row="video" | "card" | ...
const markRows = (page) => page.evaluate((s) => [...document.querySelectorAll(s.row)].forEach((r) => {
  if (!r.dataset.qaRow) r.dataset.qaRow = r.querySelector(s.videoButton) ? 'video' : 'card';
}), S);
const rowSelector = (name) => `${S.row}[data-qa-row="${name}"]`;

const readRow = (page, name) => page.evaluate(([row, s]) => {
  const root = document.querySelector(row);
  const list = root.querySelector(s.rowList);
  const box = list.getBoundingClientRect();
  const last = list.lastElementChild.getBoundingClientRect();
  const arrow = (selector) => {
    const el = root.querySelector(selector);
    return el ? { shown: el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden', off: el.getAttribute('aria-disabled') === 'true' } : null;
  };
  return { scrollLeft: list.scrollLeft, prev: arrow(s.rowPrev), next: arrow(s.rowNext), lastFull: last.left >= box.left - 1 && last.right <= box.right + 1 };
}, [rowSelector(name), S]);

async function press(page, row, arrow) {
  await page.locator(`${rowSelector(row)} ${arrow}`).click({ timeout: 5000 });
  await rest(page, `${rowSelector(row)} ${S.rowList}`);
  await settle(page);
}

const hasArrowContract = (page) => need(page, 'T03a-N2 phần tử hàng cuộn', [`${S.row} ${S.rowList}`, `${S.row} ${S.rowPrev}`, `${S.row} ${S.rowNext}`, S.videoButton]);

async function checkArrows(page) {
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page);
  if (!(await hasArrowContract(page))) return;
  await markRows(page);
  const first = await readRow(page, 'video');
  check('T03a-N2 375 đầu hàng Prev aria-disabled', !!first.prev && first.prev.shown && first.prev.off && !!first.next && !first.next.off, first, 'Prev aria-disabled, Next không');
  let now = first;
  let step = 0;
  for (let i = 0; i < QN_VIDEOS && now.next && now.next.shown && !now.next.off; i++) {
    await press(page, 'video', S.rowNext);
    now = await readRow(page, 'video');
    if (!i) step = now.scrollLeft - first.scrollLeft;
  }
  check('T03a-N2 375 cuối hàng Next aria-disabled, mục cuối thấy trọn', !!now.next && now.next.off && now.lastFull, now, 'Next aria-disabled + mục cuối trọn');

  // Thay HTML section: một lần bấm = một lần chuyển
  const sectionId = await page.evaluate((s) => document.querySelector(s.section).id.replace('shopify-section-', ''), S);
  const html = await fetchHtml(page, `/products/${QN}?view=${FD}&section_id=${sectionId}`);
  await page.evaluate(([s, source, id]) => {
    const old = document.querySelector(s.section);
    const fresh = new DOMParser().parseFromString(source, 'text/html').querySelector('.shopify-section');
    const fire = (el, type) => el.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { sectionId: id } }));
    fire(old, 'shopify:section:unload');
    old.replaceWith(fresh);
    fire(fresh, 'shopify:section:load');
    window.__qaScrolls = 0;
    ['scrollBy', 'scrollTo', 'scroll'].forEach((name) => {
      const original = Element.prototype[name];
      Element.prototype[name] = function (...args) {
        if (this.matches(s.rowList)) window.__qaScrolls++;
        return original.apply(this, args);
      };
    });
  }, [S, html, sectionId]);
  await settle(page);
  await markRows(page);
  const before = await readRow(page, 'video');
  if (before.next && !before.next.off) {
    await press(page, 'video', S.rowNext);
    const after = await readRow(page, 'video');
    const got = { bước: after.scrollLeft - before.scrollLeft, bướcTrướcKhiThay: step, sốLệnhCuộn: await page.evaluate(() => window.__qaScrolls) };
    check('T03a-N2 sau thay HTML section: một lần bấm = một lần chuyển', got.bước > 0 && near(got.bước, step, 2) && got.sốLệnhCuộn <= 1, got, 'bước lệch <= 2px, <= 1 lệnh cuộn');
  } else check('T03a-N2 sau thay HTML section', false, before, 'Next bấm được');

  // 2 block videos độc lập: nhân bản hàng video (fixture chỉ có 1 block)
  await open(page);
  await markRows(page);
  await page.evaluate((row) => {
    const original = document.querySelector(row);
    const copy = original.cloneNode(true);
    copy.dataset.qaRow = 'copy';
    copy.querySelectorAll('[id]').forEach((e) => { e.id += '-qa'; });
    original.after(copy);
  }, rowSelector('video'));
  await settle(page);
  const start0 = [await readRow(page, 'video'), await readRow(page, 'copy')];
  await press(page, 'copy', S.rowNext);
  const moved = [await readRow(page, 'video'), await readRow(page, 'copy')];
  check('T03a-N2 2 hàng video độc lập (bản sao DOM)', moved[0].scrollLeft === start0[0].scrollLeft && moved[1].scrollLeft > start0[1].scrollLeft && moved[0].prev.off && !moved[1].prev.off,
    { gốc: [start0[0].scrollLeft, moved[0].scrollLeft], bảnSao: [start0[1].scrollLeft, moved[1].scrollLeft] }, 'chỉ bản sao cuộn và đổi trạng thái');

  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, { view: FDGRID });
  if (!(await hasArrowContract(page))) return;
  await markRows(page);
  const video = await readRow(page, 'video');
  const card = await readRow(page, 'card');
  check('T03a-N2 Fdgrid 1440 hàng video ẩn mũi tên', !!video.prev && !!video.next && !video.prev.shown && !video.next.shown, video, 'ẩn cả hai');
  check('T03a-N2 Fdgrid 1440 Style it with có mũi tên', !!card.prev && !!card.next && card.prev.shown && card.next.shown, card, 'hiện cả hai');
}

async function runRows() {
  const page = await start();
  await checkCounts(page);
  await checkArrows(page);
}

/* ---------- dialog ---------- */

// Video trong khung: chỉ số (1..n) theo template có cùng nguồn
const readStage = (page) => page.evaluate((s) => {
  const sourcesOf = (root) => [...root.querySelectorAll('video[src], video source[src]')].map((e) => e.getAttribute('src')).join('|');
  const stage = document.querySelector(s.stage);
  const dialog = stage.closest('dialog');
  const video = stage.querySelector('video');
  const now = sourcesOf(stage);
  const templates = [...document.querySelectorAll(s.videoTemplate)];
  const status = dialog.querySelector(s.videoStatus);
  const current = [...dialog.querySelectorAll(s.videoThumb)].findIndex((t) => t.getAttribute('aria-current') && t.getAttribute('aria-current') !== 'false');
  return {
    open: dialog.open,
    videos: dialog.querySelectorAll('video').length,
    index: now ? templates.findIndex((t) => sourcesOf(t.content) === now) + 1 : 0,
    muted: video ? video.muted : null,
    status: status ? status.textContent.trim() : null,
    current: current + 1
  };
}, S);

const isShown = (page, selector) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').length, selector);

async function runDialog() {
  const page = await start();
  await open(page);
  if (!(await need(page, 'T03a-N1 phần tử hộp thoại', [S.videoButton, S.videoTemplate, S.stage, S.videoPrev, S.videoNext, S.videoThumb, S.videoStatus]))) return;
  await page.locator(S.videoButton).nth(2).click({ timeout: 5000 });
  await page.locator(`${S.stage} video`).waitFor({ state: 'attached', timeout: 5000 }).catch(() => {});
  let got = await readStage(page);
  check('T03a-N1 bấm hình 3: đúng video 3, muted, 1 <video>', got.open && got.index === 3 && got.muted === true && got.videos === 1, got, 'video 3, muted, 1');
  const playing = await page.evaluate(async (s) => {
    const video = document.querySelector(`${s.stage} video`);
    if (!video) return null;
    const canPlay = !!(video.canPlayType('video/mp4; codecs="avc1.42E01E"') || video.canPlayType('application/x-mpegURL'));
    const from = video.currentTime;
    await new Promise((resolve) => {
      const done = () => { if (video.currentTime > from + 0.1) resolve(); };
      video.addEventListener('timeupdate', done);
      setTimeout(resolve, 5000);
    });
    return { canPlay, from, to: video.currentTime, paused: video.paused, error: video.error && video.error.code };
  }, S);
  if (playing && !playing.canPlay) unchecked('T03a-N1 video đang chạy', 'máy thiếu codec');
  else check('T03a-N1 currentTime tăng trong 5 s', !!playing && playing.to > playing.from && !playing.paused, playing, 'tăng');
  for (const [name, locator, want] of [
    ['Next 1', page.locator(S.videoNext), 4], ['Next 2', page.locator(S.videoNext), 5], ['Next 3', page.locator(S.videoNext), 1],
    ['Prev', page.locator(S.videoPrev), 5], ['ảnh nhỏ 2', page.locator(S.videoThumb).nth(1), 2]
  ]) {
    await locator.first().click({ timeout: 5000 });
    await settle(page);
    got = await readStage(page);
    check(`T03a-N1 ${name}`, got.index === want && got.videos === 1 && got.muted === true, got, `video ${want}, đúng 1 <video>, muted`);
    check(`T03a-N1 ${name} status + aria-current (Làm (2))`, got.status === `Video ${want} of ${QN_VIDEOS}` && got.current === want, { status: got.status, current: got.current }, `"Video ${want} of ${QN_VIDEOS}", ảnh nhỏ ${want}`);
  }
  await page.locator(`dialog:has(${S.stage}) ${S.dialogClose}`).click({ timeout: 5000 });
  await settle(page);
  got = await readStage(page);
  check('T03a-N1 đóng: 0 <video>', !got.open && got.videos === 0, got, '0');

  await open(page, { handle: Q1 });
  if (!(await need(page, 'T03a-N1 Q1 phần tử', [S.videoButton, S.stage]))) return;
  await page.locator(S.videoButton).first().click({ timeout: 5000 });
  await settle(page);
  const arrows = await isShown(page, `${S.videoPrev}, ${S.videoNext}`);
  got = await readStage(page);
  check('T03a-N1 Q1 không nút trước/sau', got.open && got.videos === 1 && arrows === 0, { ...got, nútHiện: arrows }, '0 nút');
  check('T03a-N1 0 lỗi console', !consoleErrors.length, consoleErrors.slice(0, 5), '0');
}

/* ---------- network ---------- */

async function runNetwork() {
  const page = await start();
  const cdp = await session.context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const requests = [];
  page.on('request', (r) => { if (MEDIA_URL.test(r.url())) requests.push(r.url()); });
  await open(page);
  if (!(await need(page, 'T03a-P1 phần tử', [S.videoButton, S.videoTemplate, S.stage]))) return;
  const scrollAll = async (isDown) => {
    await page.evaluate(async (down) => {
      const max = document.documentElement.scrollHeight;
      for (let y = 0; y <= max; y += window.innerHeight / 2) {
        window.scrollTo({ top: down ? y : max - y, behavior: 'instant' });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
    }, isDown);
    await rest(page);
  };
  await scrollAll(true);
  await scrollAll(false);
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  check('T03a-P1 chưa bấm: 0 request video', !requests.length, requests.slice(0, 5), '0 .mp4, .m3u8, .mov, /videos/');
  // Khóa nhận diện video: thư mục /vp/<id>/ của CDN, không có thì tên file trước dấu chấm đầu
  const keys = await page.evaluate((s) => [...document.querySelectorAll(s.videoTemplate)].map((t) => [...new Set([...t.content.querySelectorAll('video[src], source[src]')].map((e) => {
    const url = e.getAttribute('src').split('?')[0];
    return (url.match(/\/vp\/([^/]+)\//) || [])[1] || url.split('/').pop().split('.')[0];
  }))]), S);
  const mark = requests.length;
  const first = page.waitForRequest((r) => MEDIA_URL.test(r.url()), { timeout: 8000 }).catch(() => null);
  await page.locator(S.videoButton).first().click({ timeout: 5000 });
  await first;
  await page.waitForFunction((s) => document.querySelector(`${s} video`)?.readyState >= 2, S.stage, { timeout: 5000 }).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  const after = requests.slice(mark);
  const foreign = after.filter((u) => !keys[0].some((k) => u.includes(k)));
  check('T03a-P1 bấm hình 1: chỉ request video 1', after.length > 0 && !foreign.length, { request: after.length, khác: foreign.slice(0, 5), khóa: keys[0] }, '>= 1 request, 0 của video khác');
}

/* ---------- thanh dính: dùng chung ---------- */

const readBar = (page) => page.evaluate((s) => {
  const host = document.querySelector(s.sticky);
  const bar = host && host.querySelector(s.stickyBar);
  const buy = document.querySelector(s.buy);
  const header = document.querySelector(s.header);
  const style = bar && getComputedStyle(bar);
  const box = bar && bar.getBoundingClientRect();
  return {
    attr: !!host && host.hasAttribute('data-visible'),
    onScreen: !!bar && style.visibility !== 'hidden' && box.height > 0 && box.top < window.innerHeight && box.bottom > 0,
    buyBottom: buy ? Math.round(buy.getBoundingClientRect().bottom) : null,
    headerBottom: header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0,
    scrollY: Math.round(window.scrollY)
  };
}, S);

const scrollToY = async (page, y) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await rest(page);
};
const buyBottomY = (page) => page.evaluate((s) => document.querySelector(s.buy).getBoundingClientRect().bottom + window.scrollY, S);
const headerHeight = (page) => page.evaluate((s) => document.querySelector(s)?.getBoundingClientRect().height || 0, S.header);

async function expectBar(page, name, isVisible) {
  await page.waitForFunction(([s, want]) => !!document.querySelector(s)?.hasAttribute('data-visible') === want, [S.sticky, isVisible], { timeout: 3000 }).catch(() => {});
  await settle(page);
  const got = await readBar(page);
  check(name, got.attr === isVisible && got.onScreen === isVisible, got, isVisible ? 'hiện (data-visible, thanh trên màn hình)' : 'ẩn (không data-visible, visibility hidden hoặc ngoài màn hình)');
  return got;
}

const showBar = async (page) => scrollToY(page, (await buyBottomY(page)) + 100);
const needBar = (page, name) => need(page, name, [S.sticky, `${S.sticky} ${S.stickyRegion}`, `${S.sticky} ${S.stickyBar}`, S.buy]);

/* ---------- bar ---------- */

async function barSteps(page, label) {
  await scrollToY(page, 0);
  await expectBar(page, `T03b-N1 ${label} đầu trang: ẩn`, false);
  await showBar(page);
  await expectBar(page, `T03b-N1 ${label} cuộn qua vùng buy: hiện`, true);
  await scrollToY(page, 0);
  await expectBar(page, `T03b-N1 ${label} về đầu: ẩn`, false);
  await scrollToY(page, await page.evaluate(() => document.documentElement.scrollHeight));
  await expectBar(page, `T03b-N1 ${label} nhảy một bước tới cuối trang: hiện`, true);
  // Cuộn lên (header hiện lại) tới khi vùng buy ló 2px dưới header
  const target = (await buyBottomY(page)) - (await headerHeight(page)) - 2;
  await scrollToY(page, target + 60);
  await scrollToY(page, target);
  const got = await expectBar(page, `T03b-N1 ${label} thấy lại vùng buy dưới header: ẩn`, false);
  if (got.buyBottom - got.headerBottom < 1) check(`T03b-N1 ${label} điều kiện đo`, false, got, 'vùng buy ló >= 1px dưới header');
}

async function runBar() {
  const page = await start();
  const ids = await variantIds(page);
  for (const view of [FD, FDGRID]) {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
      await open(page, { view, variant: ids['Black/S'] });
      if (!(await needBar(page, `T03b-N1 ${view} ${width}`))) continue;
      await barSteps(page, `${view} ${width} Black/S`);
      await scrollToY(page, 0);
      if (await pick(page, 1, 'Red', ids['Red/S'])) await barSteps(page, `${view} ${width} đổi sang Red/S`);
      else check(`T03b-N1 ${view} ${width} đổi Black/S -> Red/S`, false, 'không đổi được biến thể', 'đổi được');
    }
  }
  if (!hasTemplate(FDOFF)) return unchecked('T01b-N1 Fdoff 0 sticky-buy', `thiếu templates/product.${FDOFF}.json`);
  await open(page, { view: FDOFF, variant: ids['Black/S'] });
  const count = await page.locator(S.sticky).count();
  check('T01b-N1 Fdoff 0 sticky-buy', count === 0 && (await page.locator(S.buy).count()) === 1, { [S.sticky]: count }, '0');
}

/* ---------- barvariant ---------- */

// Nội dung so được giữa DOM sống và HTML mở thẳng: chữ, giá, ảnh, nút
const barContent = (page, source = null) => page.evaluate(([s, html]) => {
  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : document;
  const region = doc.querySelector(`${s.sticky} ${s.stickyRegion}`);
  if (!region) return null;
  const text = (selector) => region.querySelector(selector)?.textContent.replace(/\s+/g, ' ').trim() ?? null;
  const img = region.querySelector(`${s.stickyMedia} img, img${s.stickyMedia}`);
  const button = region.querySelector(s.stickyButton);
  return {
    info: text(s.stickyInfo),
    options: text(s.stickyOptions),
    image: img ? img.getAttribute('src').replace(/^.*\/files\//, '') : null,
    button: button && { text: text(s.stickyButton), type: button.type, disabled: button.disabled, notify: button.getAttribute('data-notify-target'), form: button.getAttribute('form') }
  };
}, [S, source]);

// Vùng phải được thay khi đổi biến thể. Đánh dấu node cũ TRƯỚC, so SAU: 0 vùng, bớt vùng hay còn giữ dù chỉ một node cũ đều là lỗi
const SWAPPED_REGIONS = ['info', 'picker', 'buy'];
const readRegions = (page, isMarking) => page.evaluate(([names, mark]) => names.map((name) => {
  const regions = [...document.querySelectorAll(`.main-product [data-product-region="${name}"]`)];
  if (mark) regions.forEach((region) => { region.__qaOld = true; });
  return { name, count: regions.length, kept: regions.filter((region) => region.__qaOld).length };
}), [SWAPPED_REGIONS, isMarking]);
const markRegions = (page) => readRegions(page, true);
const brokenRegions = async (page, before) => (await readRegions(page, false))
  .map((now, index) => ({ name: now.name, before: before[index].count, after: now.count, kept: now.kept }))
  .filter((region) => !region.before || region.after < region.before || region.kept);

async function runBarVariant() {
  const page = await start();
  const ids = await variantIds(page);
  await open(page, { variant: ids['Black/S'] });
  if (!(await needBar(page, 'T03b-N2'))) return;
  const STEPS = [[1, 'Red', 'Red/S'], [1, 'Black', 'Black/S'], [1, 'Red', 'Red/S'], [2, 'M', 'Red/M']];
  for (const [i, [position, value, key]] of STEPS.entries()) {
    if (!(await pick(page, position, value, ids[key]))) {
      check(`T03b-N2 bước ${i + 1} -> ${key}`, false, 'không đổi được biến thể', 'đổi được');
      return;
    }
    const live = await barContent(page);
    const server = await barContent(page, await fetchHtml(page, `/products/${QN}?view=${FD}&variant=${ids[key]}`));
    check(`T03b-N2 bước ${i + 1} -> ${key}: chữ, giá, ảnh, nút bằng HTML mở thẳng`, !!live && !!server && JSON.stringify(live) === JSON.stringify(server), { sống: live, mởThẳng: server }, 'bằng nhau');
  }

  // Vùng sticky thiếu trong phản hồi: vùng khác vẫn đổi
  await open(page, { variant: ids['Black/S'] });
  await page.evaluate((region) => {
    const original = window.fetch;
    window.fetch = async (input, options) => {
      const response = await original(input, options);
      if (!String(input && input.url ? input.url : input).includes('section_id=')) return response;
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      doc.querySelectorAll(region).forEach((r) => r.remove());
      window.__qaPatched = (window.__qaPatched || 0) + 1;
      return new Response(doc.documentElement.outerHTML, { status: response.status, headers: { 'content-type': 'text/html' } });
    };
  }, S.stickyRegion);
  const before = await markRegions(page);
  const errorsBefore = consoleErrors.length;
  const isChanged = await pick(page, 1, 'Red', ids['Red/S']);
  const patched = await page.evaluate(() => window.__qaPatched || 0);
  const broken = await brokenRegions(page, before);
  check('T03b-N2 phản hồi thiếu vùng sticky: vùng khác vẫn đổi', isChanged && patched > 0 && !broken.length, { isChanged, patched, vùngLỗi: broken }, 'info, picker, buy đổi, đủ số vùng');
  check('T03b-N2 0 lỗi console', consoleErrors.length === errorsBefore && !pageErrors.length, consoleErrors.slice(errorsBefore, errorsBefore + 5), '0');
}

/* ---------- barnotify ---------- */

// Phần tử đang focus: nằm trọn viewport dưới header? (ô radio ẩn thì đo nhãn)
const focusBox = (page) => page.evaluate((s) => {
  const el = document.activeElement;
  const shown = el.matches('input[type=radio]') && el.labels[0] ? el.labels[0] : el;
  const box = shown.getBoundingClientRect();
  const header = Math.max(0, document.querySelector(s.header)?.getBoundingClientRect().bottom || 0);
  const bar = document.querySelector(`${s.sticky}[data-visible] ${s.stickyBar}`)?.getBoundingClientRect();
  return {
    el: `${el.tagName.toLowerCase()}#${el.id}[${el.type || ''}]`,
    top: Math.round(box.top), bottom: Math.round(box.bottom), header: Math.round(header), viewport: window.innerHeight,
    barTop: bar ? Math.round(bar.top) : null,
    isInView: box.height > 0 && box.top >= header - 0.5 && box.bottom <= window.innerHeight + 0.5
  };
}, S);

const clickBar = (page, selector) => page.locator(`${S.sticky} ${selector}`).click({ timeout: 5000 }).then(() => true, (e) => e.message.split('\n')[0]);

async function runBarNotify() {
  const page = await start();
  const ids = await variantIds(page);
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    await open(page, { variant: ids['Red/S'] });
    if (!(await needBar(page, `T03b-N4 ${width}`))) continue;
    if (!(await need(page, `T03b-N4 ${width} nút thanh`, [`${S.sticky} ${S.notifyTarget}`, `${S.sticky} ${S.stickyOptions}`]))) continue;
    await showBar(page);
    await expectBar(page, `T03b-N4 ${width} thanh hiện trước khi bấm`, true);
    let clicked = await clickBar(page, S.notifyTarget);
    await rest(page);
    await settle(page);
    const state = await page.evaluate((s) => {
      const id = document.querySelector(`${s.sticky} ${s.notifyTarget}`).dataset.notifyTarget;
      const target = document.getElementById(id);
      const details = target && target.closest('details');
      const el = document.activeElement;
      return { id, hasTarget: !!target, open: !!details && details.open, isEmail: el.type === 'email' && !!details && details.contains(el) };
    }, S);
    let box = await focusBox(page);
    check(`T03b-N4 ${width} Notify me: details mở, ô email focus`, clicked === true && state.open && state.isEmail, { clicked, ...state }, 'open + focus input[type=email]');
    check(`T03b-N4 ${width} ô email trọn trong viewport dưới header`, state.isEmail && box.isInView, box, 'top >= header, bottom <= viewport');

    await showBar(page);
    clicked = await clickBar(page, S.stickyOptions);
    await rest(page);
    await settle(page);
    const isChecked = await page.evaluate((s) => document.activeElement.matches(`${s} input[type=radio]:checked`), S.picker);
    box = await focusBox(page);
    check(`T03b-N4 ${width} nút chọn: ô đang chọn có focus, thấy trọn`, clicked === true && isChecked && box.isInView, { clicked, isChecked, ...box }, 'radio :checked của picker, trọn dưới header');

    await open(page, { variant: ids['Red/S'], extra: '&contact_posted=true' });
    await showBar(page);
    await expectBar(page, `T03b-N4 ${width} posted: thanh hiện`, true);
    clicked = await clickBar(page, S.notifyTarget);
    await rest(page);
    await settle(page);
    const posted = await page.evaluate((s) => {
      const id = document.querySelector(`${s.sticky} ${s.notifyTarget}`)?.dataset.notifyTarget;
      const target = id && document.getElementById(id);
      return { id, hasTarget: !!target, hasDetails: !!target && !!target.closest('details'), isFocused: !!target && target.contains(document.activeElement) };
    }, S);
    check(`T03b-N4 ${width} contact_posted: focus tới khung kết quả`, clicked === true && posted.isFocused && !posted.hasDetails, { clicked, ...posted }, 'focus ở phần tử id đích, không details');
  }
  check('T03b-N4 0 POST /contact', !contactPosts.length, contactPosts.slice(0, 3), '0 (script chặn và đếm)');
}

/* ---------- layout ---------- */

async function runLayout() {
  const page = await start();
  for (const [view, width, share] of [[FD, 375, 0.78], [FDGRID, 1440, 0.44]]) {
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    await open(page, { view });
    if (!(await need(page, `T02-N1 ${view} ${width}`, [S.videoButton, `${S.row} ${S.rowList}`, `${S.row} ${S.card}`]))) continue;
    await markRows(page);
    const got = await page.evaluate(([videoRow, cardRow, s]) => {
      const column = document.querySelector(s.column);
      const style = getComputedStyle(column);
      const content = column.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const list = document.querySelector(`${videoRow} ${s.rowList}`).getBoundingClientRect();
      const columnBox = column.getBoundingClientRect();
      const boxes = [...document.querySelectorAll(`${videoRow} ${s.videoButton}`)].map((b) => b.getBoundingClientRect());
      const left = Math.max(list.left, 0);
      const right = Math.min(list.right, window.innerWidth);
      const card = document.querySelector(`${cardRow} ${s.card}`);
      return {
        column: content,
        columnRight: columnBox.right,
        listWidth: list.width,
        full: boxes.filter((b) => b.left >= left - 0.5 && b.right <= right + 0.5).length,
        fullInColumn: boxes.filter((b) => b.left >= columnBox.left - 0.5 && b.right <= columnBox.right + 0.5).length,
        partial: boxes.filter((b) => b.left < right - 1 && b.right > right + 0.5).length,
        notRound: boxes.filter((b) => Math.abs(b.width - b.height) > 1).map((b) => [b.width, b.height]),
        cardWidth: card.getBoundingClientRect().width
      };
    }, [rowSelector('video'), rowSelector('card'), S]);
    if (width < 768) check(`T02-N1 ${view} ${width}: 3 hình tròn trọn + một phần hình thứ tư`, got.full === 3 && got.partial === 1, got, '3 trọn, 1 cắt');
    else check(`T02-N1 ${view} ${width}: 5 hình trọn trong cột`, got.fullInColumn === QN_VIDEOS && got.full === QN_VIDEOS, got, '5');
    check(`T02-N1 ${view} ${width}: hình tròn rộng = cao`, !got.notRound.length, got.notRound, 'lệch <= 1px');
    const percent = (got.cardWidth / got.column) * 100;
    check(`T02-N1 ${view} ${width}: thẻ rộng ${share * 100}% cột`, near(percent, share * 100, 2), { percent: Number(percent.toFixed(2)), thẻ: got.cardWidth, cột: got.column, list: got.listWidth }, `${share * 100}% +-2 điểm (cột = bề rộng nội dung ${S.column})`);
  }
}

/* ---------- shift ---------- */

async function runShift() {
  const page = await start();
  await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort());
  for (const view of [FD, FDGRID]) {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
      await open(page, { view });
      if (!(await needBar(page, `T02-P1 ${view} ${width}`))) continue;
      await showBar(page);
      await settle(page);
      await page.evaluate(() => {
        window.__shift = 0;
        window.__count = (entries) => entries.forEach((e) => { window.__shift += e.value; });
        window.__observer = new PerformanceObserver((list) => window.__count(list.getEntries()));
        window.__observer.observe({ type: 'layout-shift' });
      });
      const states = [];
      for (let i = 0; i < 6; i++) {
        await page.evaluate(([s, on]) => document.querySelector(s).toggleAttribute('data-visible', on), [S.sticky, i % 2 === 0]);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await settle(page);
        states.push((await readBar(page)).onScreen);
      }
      const sum = await page.evaluate(() => { window.__count(window.__observer.takeRecords()); return window.__shift; });
      check(`T02-P1 ${view} ${width} gắn/gỡ data-visible 3 lần`, sum === 0 && states.join() === 'true,false,true,false,true,false', { layoutShift: sum, hiện: states }, 'layout-shift = 0, thanh thật sự hiện/ẩn');
    }
  }
}

/* ---------- focus ---------- */

const readFocus = (page) => page.evaluate((s) => {
  const el = document.activeElement;
  const bar = document.querySelector(`${s.sticky} ${s.stickyBar}`);
  const barStyle = bar && getComputedStyle(bar);
  const barBox = bar && bar.getBoundingClientRect();
  const isBarShown = !!bar && barStyle.visibility !== 'hidden' && barBox.top < window.innerHeight && barBox.height > 0;
  const base = { barShown: isBarShown, scrollY: window.scrollY };
  if (!el || el === document.body) return { ...base, none: true };
  if (!el.__qaKey) el.__qaKey = (window.__qaSeq = (window.__qaSeq || 0) + 1);
  const inBar = !!el.closest(s.sticky);
  const tiny = el.getBoundingClientRect().width <= 1 && el.labels && el.labels[0];
  const shown = tiny ? el.labels[0] : el;
  const box = shown.getBoundingClientRect();
  // Che = hit-test 9 điểm trúng header hoặc thanh: phần tử nằm TRÊN header (z-index) không bị tính là bị che
  let hits = 0;
  let covered = 0;
  for (const fx of [0.1, 0.5, 0.9]) for (const fy of [0.1, 0.5, 0.9]) {
    const top = document.elementFromPoint(box.left + box.width * fx, box.top + box.height * fy);
    if (top && (shown.contains(top) || top.contains(shown))) hits++;
    else if (top && top.closest(`${s.sticky}, ${s.header}`)) covered++;
  }
  return {
    ...base,
    key: el.__qaKey,
    inBar,
    name: `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.getAttribute('aria-label') || el.textContent || el.name || '').replace(/\s+/g, ' ').trim().slice(0, 30)}"`,
    cover: !covered ? 'none' : hits ? 'partial' : 'full'
  };
}, S);

async function tabWalk(page, key, label) {
  const full = [];
  const partial = [];
  const hiddenEntry = [];
  const jumps = [];
  const trapped = [];
  const seen = new Set();
  let before = await readFocus(page);
  let count = 0;
  let inBar = 0;
  let isEnded = false;
  const MAX = 250;
  while (count < MAX) {
    await page.keyboard.press(key);
    await rest(page);
    const now = await readFocus(page);
    count++;
    // Ra khỏi tài liệu hoặc quay vòng = hết trang
    if (now.none || (seen.has(now.key) && now.key !== before.key)) { isEnded = true; break; }
    if (now.key === before.key) { trapped.push(now.name); break; }
    seen.add(now.key);
    if (now.inBar) inBar++;
    if (now.inBar && !before.inBar && !before.barShown && !now.barShown) hiddenEntry.push(now.name);
    if (now.inBar && before.inBar && Math.abs(now.scrollY - before.scrollY) > 1) jumps.push({ name: now.name, delta: now.scrollY - before.scrollY });
    if (now.cover === 'full') full.push({ name: now.name, scrollY: now.scrollY });
    if (now.cover === 'partial') partial.push(now.name);
    before = now;
  }
  const name = `T03b-A1 ${label} ${key}`;
  check(`${name}: thanh ẩn thì không vào thanh`, !hiddenEntry.length, hiddenEntry, '0');
  check(`${name}: 0 phần tử bị che hết`, !full.length, { sốPhầnTử: seen.size, cheHết: full.slice(0, 6) }, '0 (2.4.11)');
  check(`${name}: không kẹt`, !trapped.length && isEnded && seen.size > 5, { lượt: count, trapped, hếtTrang: isEnded }, `đi hết trang trong ${MAX} lượt (2.1.2)`);
  if (inBar > 1) check(`${name}: Tab trong thanh scrollY đổi <= 1px`, !jumps.length, jumps, '<= 1px');
  if (partial.length) info(`${name} bị che một phần (ghi riêng)`, partial.slice(0, 10));
  info(`${name} số điểm dừng trong thanh`, inBar);
}

async function runFocus() {
  for (const view of [FD, FDGRID]) {
    for (const [width, height] of [[375, 667], [1440, 500]]) {
      // Trình duyệt mới cho mỗi tổ hợp: dùng chung một trang qua mọi lượt đi Tab thì renderer crash
      await stop();
      const page = await start(width, height);
      await open(page, { view });
      const label = `${view} ${width}x${height}`;
      if (!(await needBar(page, `T03b-A1 ${label}`))) continue;
      await tabWalk(page, 'Tab', label);
      await open(page, { view });
      await scrollToY(page, await page.evaluate(() => document.documentElement.scrollHeight));
      // Bắt đầu Shift+Tab từ cuối tài liệu: mốc focus tạm ở cuối body
      await page.evaluate(() => {
        const mark = document.createElement('span');
        mark.tabIndex = -1;
        mark.style.position = 'absolute';
        document.body.append(mark);
        mark.focus({ preventScroll: true });
      });
      await tabWalk(page, 'Shift+Tab', label);

      // Tab giữa các nút trong thanh
      await open(page, { view });
      await showBar(page);
      await expectBar(page, `T03b-A1 ${label} thanh hiện trước khi đi trong thanh`, true);
      const total = await page.evaluate((s) => [...document.querySelectorAll(`${s} button:not([disabled]), ${s} a[href]`)].filter((e) => e.getClientRects().length).length, S.sticky);
      await page.locator(`${S.sticky} button:not([disabled])`).first().focus({ timeout: 3000 }).catch(() => {});
      await rest(page);
      const deltas = [];
      let previous = await readFocus(page);
      for (const key of [...Array(Math.max(0, total - 1)).fill('Tab'), ...Array(Math.max(0, total - 1)).fill('Shift+Tab')]) {
        await page.keyboard.press(key);
        await rest(page);
        const now = await readFocus(page);
        deltas.push({ key, inBar: !!now.inBar, delta: now.scrollY - previous.scrollY });
        previous = now;
      }
      check(`T03b-A1 ${label} Tab giữa các nút trong thanh: scrollY đổi <= 1px`, total > 1 && deltas.every((d) => d.inBar && Math.abs(d.delta) <= 1), { nút: total, deltas }, '<= 1px, focus ở trong thanh');
    }
  }
}

const CASES = { rows: runRows, dialog: runDialog, network: runNetwork, bar: runBar, barvariant: runBarVariant, barnotify: runBarNotify, layout: runLayout, shift: runShift, focus: runFocus };
const CASE = process.argv[2];

if (!CASES[CASE]) {
  console.log(`Cách dùng (từ tools/): QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 STORE_PASSWORD=... node qa/prd19d-action.cjs <${Object.keys(CASES).join('|')}>`);
  console.log('Env: QA_VIEW, QA_VIEW_GRID, QA_VIEW_OFF. Thoát 0 đạt, 1 FAIL, 2 lỗi môi trường. Chi tiết ở đầu file.');
  process.exit(CASE ? 2 : 0);
}

(async () => {
  info('điều kiện', { ca: CASE, base: STORE, FD, FDGRID, FDOFF });
  [FD, FDGRID].filter((v) => !hasTemplate(v)).forEach((v) => info('CHÚ Ý: thiếu template, view bị bỏ qua', `templates/product.${v}.json`));
  await CASES[CASE]();
  if (pageErrors.length) check('0 pageerror', false, pageErrors.slice(0, 5), '0');
  await stop();
  console.log(`KẾT QUẢ ${CASE}: FAIL=${failed}`);
  process.exit(failed ? 1 : 0);
})().catch(async (e) => {
  console.error('LỖI MÔI TRƯỜNG/SCRIPT: ' + e.message);
  await stop().catch(() => {});
  process.exit(2);
});
