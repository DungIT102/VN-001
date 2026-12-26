/**
 * quick-view-3d-a11y.cjs - PRD-29 T03c C3-A1, C3-A2, P2-2 và tương phản: khả năng truy cập của mô hình 3D trong xem nhanh, TRANG THẬT.
 * Chạy từ gốc repo: STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 \
 *   timeout 110 node tools/qa/quick-view-3d-a11y.cjs <chromium|firefox|webkit> <bề rộng ≥ 768> <ca,ca>      OUT=<thư mục> chụp ảnh. HEIGHT=<px> (900)
 * focus, focus2, only   mở 3D bằng Enter, mũi tên ở mọi điểm dừng, Tab và Shift+Tab trọn vòng, nút đóng, Esc hai nhịp
 *                       (mô hình thứ nhất, thứ hai của qa-3d; qa-3d-only)
 * video                 slide YouTube, slide video: tên, tới được trình phát bằng bàn phím, không vào trình phát đang khuất
 * rounds                5 lượt mỗi chiều (mỗi lượt rời slide rồi quay lại): vào trình phát bằng Tab, Shift+Tab; 5 vòng Tab khi 3D mở
 * leave                 đứng ở nút mở 3D (chưa mở), mũi tên trái, phải: focus về track, có vòng, có tên; ba điểm dừng Tab kế tiếp
 * info200               chữ 200 %, 3D mở, Add bị từ chối: Tab, Shift+Tab qua cột thông tin, phần control bị câu báo che (đối chứng BREAK=old)
 * shift                 câu báo dời chỗ khi Tab ra, vào khung 3D (3 lượt): 0 layout-shift (kể cả ngay sau phím), vùng live ghi một lần
 *                       (đối chứng BREAK=inset: dời bằng inset, PHẢI FAIL)
 * axe                   chưa mở, 3D mở, câu báo thêm giỏ hỏng khi 3D mở, 3D lỗi. Bỏ nội dung TRONG iframe, vẫn kiểm thẻ iframe
 * cover, cover200       Add bị từ chối (giả 422, không ghi giỏ), câu 40 và 100 ký tự, chữ 100 % / 200 %: Tab trọn vòng, đo phần bị che
 *                       ở từng điểm dừng; số lần câu báo được ghi vào vùng live. DIR=rtl: đặt dir trên <html>
 * layout                chữ 100 %, 200 % × LTR, RTL × chưa mở, 3D mở, lỗi: nút X không đè, không cuộn ngang
 * contrast, forced      màu tính trên nền trắng và đen dưới lớp scrim; vòng focus
 * webkit: QA_BASE=https://127.0.0.1:9242; Tab được đổi thành Alt+Tab.
 * Câu báo có pointer-events: none nên elementFromPoint nhìn xuyên qua: script bật lại pointer-events trước khi đo.
 * BREAK=<tên>, ca ghi cạnh PHẢI FAIL: old (bỏ luật dời câu báo) → cover · always (dời cả khi focus ở nút carousel) → cover200 ở 768
 *   arrows → focus (không phải only: một slide) · noesc → focus · xover → layout ở 768 · noname → axe. Thoát 0 đạt / 1 trượt / 2 môi trường.
 */
const { openPreview, settle, safeGoto, safeRequest, QA_BASE } = require('./preview.cjs');
const axeSource = require('../node_modules/axe-core').source;
const [, , engine = 'chromium', widthArg = '1440', casesArg = 'focus,axe,cover'] = process.argv;
const BREAK = process.env.BREAK || '';
const DIR = process.env.DIR || 'ltr';
const LISTS = ['/collections/qa-test?view=qa-quick-view', '/collections/all?view=qa-quick-view'];
const D = 'dialog[open]';
const ROOT = '[data-quick-view-root] dialog';
const MAX_TABS = 70;
const TEXTS = {
  c40: 'You can only add 3 of this item to a cart',
  c100: 'All 12 units of the Water bottle 3D sample are already in your cart, so we could not add another one.',
};
const STYLES = {
  old: '.quick-view-dialog [data-quick-view-status]{translate:none!important}',
  always: ".quick-view-dialog:has(product-model[data-state='open']) [data-quick-view-status]{translate:0 calc(var(--stf-space-48) + var(--stf-size-44))!important}",
  inmodel: ".quick-view-dialog:not(:has(product-model[data-state='open']:focus-within)) [data-quick-view-status]{translate:none!important}", // thử hướng sửa: chỉ dời khi focus ở trong mô hình
  inset: ".quick-view-dialog [data-quick-view-status]{translate:none!important}.quick-view-dialog:has(product-model[data-state='open']:focus-within) [data-quick-view-status]{inset-block-start:108px!important}",
  xover: '.quick-view-dialog .overlay-dialog__header{inset:0!important;display:grid!important;place-content:center!important;pointer-events:none}',
};
const PATCHES = {
  arrows: [/event\.stopPropagation\(\); \/\/ the arrows[^\n]*/, 'return;'],
  noesc: [/event\.preventDefault\(\);\s*event\.stopPropagation\(\);\s*this\.closeByUser\(\);/, 'this.closeByUser();'],
};

let failures = 0;
let browser, context, page;
let refusal = '';
const errors = [];
const say = (state, name, got) => { if (state === 'FAIL') failures++; console.log(`${state} [${widthArg}${DIR === 'rtl' ? ' rtl' : ''}] ${name} | ${JSON.stringify(got)}`); };
const check = (name, ok, got) => say(ok ? 'PASS' : 'FAIL', name, got);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (name) => (process.env.OUT ? page.screenshot({ path: `${process.env.OUT}/${name}-${widthArg}${DIR === 'rtl' ? '-rtl' : ''}${BREAK ? '-' + BREAK : ''}.png` }) : null);

/* ---- mở trang, mở hộp ---- */
const pageOf = {};
async function open(handle) {
  for (const url of LISTS.flatMap((list) => [1, 2, 3, 4, 5].map((i) => `${list}&page=${i}`))) {
    if (pageOf[handle]) break;
    const res = await safeRequest(context.request, 'get', QA_BASE + url);
    if (res.status() !== 200) throw new Error(`MÔI TRƯỜNG HTTP ${res.status()} ${url}`);
    if (new RegExp(`/products/${handle}["?]`).test(await res.text())) pageOf[handle] = url;
  }
  if (!pageOf[handle]) throw new Error('MÔI TRƯỜNG không thấy thẻ ' + handle);
  const res = await safeGoto(page, QA_BASE + pageOf[handle], { waitUntil: 'load' });
  if (res.status() !== 200 || page.url().includes('/password')) throw new Error(`MÔI TRƯỜNG HTTP ${res.status()} ${page.url()}`);
  await page.evaluate((dir) => { document.documentElement.dir = dir; }, DIR);
  if (STYLES[BREAK]) await page.addStyleTag({ content: STYLES[BREAK] });
  await reopen(handle);
}
async function reopen(handle) {
  const link = page.locator(['$="/products/' + handle, '*="/products/' + handle + '?'].map((m) => `a.product-card__icon--quick-view[href${m}"]`).join(', ')).first();
  await link.scrollIntoViewIfNeeded();
  await link.focus();
  await page.keyboard.press('Enter');
  await page.locator(`${D} .quick-view`).waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction((d) => { const c = document.querySelector(d + ' carousel-slider'); return !c || c.slides; }, D, { timeout: 10000 });
  await settle(page, D);
}
const slidesOf = () => page.evaluate((d) => [...document.querySelectorAll(d + ' .carousel__slide')].map((s) => (s.querySelector('product-model') ? 'model' : s.querySelector('iframe') ? 'iframe' : s.querySelector('video') ? 'video' : 'img')), D);
// Sang slide i bằng bàn phím
async function goTo(i) {
  if ((await slidesOf()).length < 2) return;
  await page.locator(`${D} .carousel__dot`).nth(i).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(([d, n]) => {
    const c = document.querySelector(d + ' carousel-slider');
    return c.index === n && Math.abs(c.slides[n].getBoundingClientRect().left - c.querySelector('.carousel__track').getBoundingClientRect().left) < 1;
  }, [D, i], { timeout: 8000 });
  await wait(200); // IntersectionObserver gỡ inert sau khung hình kế tiếp
  await settle(page, D);
}
const setText = async (percent) => {
  await page.evaluate((p) => { const h = document.documentElement; h.style.fontSize = ''; h.style.fontSize = (parseFloat(getComputedStyle(h).fontSize) * p) / 100 + 'px'; }, percent);
  await wait(400); // carousel đo lại khung
  await settle(page, D);
};

/* ---- đọc trạng thái ---- */
// Tên điểm dừng, slide khuất, và phần bị câu báo hay nút X che (tỉ lệ diện tích và 9 điểm elementFromPoint)
const stop = () => page.evaluate((root) => {
  const el = document.activeElement;
  if (!el || el === document.body) return { k: 'BODY' };
  const dialog = document.querySelector(root);
  const c = dialog.querySelector('carousel-slider');
  const slide = el.closest('.carousel__slide');
  const kinds = [['.overlay-dialog__close', 'X'], ['.carousel__prev', 'prev'], ['.carousel__next', 'next'], ['.carousel__dot', 'dot'], ['.carousel__track', 'track'], ['model-viewer', 'viewer'], ['[data-model-open]', 'open3d'], ['[data-model-close]', 'close3d'], ['[class*="zoom-in"]', 'zoomin'], ['[class*="zoom-out"]', 'zoomout'], ['[class*="fullscreen"]', 'fullscreen'], ['video', 'video'], ['iframe', 'iframe'], ['.product-form__submit, button[name=add]', 'add'], ['.product-card__icon--quick-view', 'link']];
  const kind = kinds.find(([s]) => el.matches(s));
  const r = el.getBoundingClientRect();
  const s = dialog.querySelector('[data-quick-view-status]');
  const b = s.getBoundingClientRect();
  const w = Math.min(r.right, b.right) - Math.max(r.left, b.left), h = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
  const area = s.textContent && w > 0 && h > 0 ? (w * h) / (r.width * r.height) : 0;
  const byStatus = [], byOther = [];
  for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.15, 0.5, 0.85]) {
    const x = r.left + r.width * fx, y = r.top + r.height * fy;
    s.style.pointerEvents = 'auto';
    const hit = document.elementFromPoint(x, y);
    s.style.pointerEvents = '';
    if (hit && (hit === s || s.contains(hit))) byStatus.push(1);
    else if (!hit || !(el === hit || el.contains(hit) || (hit.contains(el) && hit !== dialog))) byOther.push(hit ? hit.localName + '.' + String(hit.className.baseVal ?? hit.className).split(' ')[0] : 'ngoài màn hình');
  }
  return {
    k: kind ? kind[1] : el.localName + (el.name ? `[${el.name}]` : el.className ? '.' + String(el.className).split(' ')[0] : ''),
    inner: !!el.shadowRoot?.activeElement,
    outside: !dialog.contains(el), hidden: !!slide && !!c.slides && c.slides.indexOf(slide) !== c.index,
    visible: el.matches(':focus-visible'), rect: [r.left, r.top, r.width, r.height].map(Math.round), status: [b.left, b.top, b.width, b.height].map(Math.round),
    area: +area.toFixed(2), byStatus: byStatus.length, byOther,
  };
}, ROOT);
const snap = () => page.evaluate((root) => {
  const dialog = document.querySelector(root), c = dialog.querySelector('carousel-slider');
  const m = c?.slides?.length > 1 ? c.slides[c.index].querySelector('product-model') : dialog.querySelector('product-model');
  const track = dialog.querySelector('.carousel__track');
  return { dialog: dialog.open, state: m ? m.dataset.state ?? 'none' : 'no model', index: c?.index ?? null, left: track ? Math.round(track.scrollLeft) : null };
}, ROOT);
const waitState = (want) => page.waitForFunction(([root, w]) => [...document.querySelectorAll(root + ' product-model')].some((m) => m.dataset.state === w), [ROOT, want], { timeout: 25000, polling: 30 }).then(() => true, () => false);
const compress = (list) => list.reduce((out, k) => { const last = out[out.length - 1]; if (last && last[0] === k) last[1]++; else out.push([k, 1]); return out; }, []).map(([k, n]) => (n > 1 ? `${k}×${n}` : k)).join(' > ');
// Tới một nút. Nút trong khung 3D: đặt focus ở nút mở hay đóng của slide đang hiện rồi Tab, để không đi qua slide khác
const tabTo = async (kind) => {
  const isThere = async () => { const s = await stop(); return s.k === kind && !s.hidden; };
  if (await isThere()) return true;
  let limit = MAX_TABS;
  if (['viewer', 'close3d', 'zoomin', 'zoomout', 'fullscreen', 'open3d'].includes(kind)) {
    limit = 8;
    await page.evaluate((d) => {
      const c = document.querySelector(d + ' carousel-slider');
      const m = c?.slides?.length > 1 ? c.slides[c.index].querySelector('product-model') : document.querySelector(d + ' product-model');
      [...m.querySelectorAll('[data-model-open], [data-model-close]')].find((b) => b.checkVisibility()).focus({ preventScroll: true, focusVisible: true });
    }, D);
    if (await isThere()) return true;
  }
  // nút hàng dưới ảnh đứng trước hàng slide trong DOM: vào từ X để không đi qua slide khác
  else if (['prev', 'next', 'dot'].includes(kind)) await page.locator(`${D} .overlay-dialog__close`).focus();
  for (let i = 0; i < limit; i++) { await page.keyboard.press('Tab'); if (await isThere()) return true; }
  return false;
};
// Tab tới khi trở lại điểm xuất phát; trả mọi điểm dừng
// Dừng sớm khi Tab vào nút mở của mô hình ở slide khác: trình duyệt cuộn sang slide đó và mô hình đang mở tự đóng
async function ring(key) {
  await page.evaluate(() => { window.__start = document.activeElement; window.__inner = !!document.activeElement.shadowRoot?.activeElement; });
  const base = await snap();
  const stops = [];
  let isBack = false;
  let after = null; // trạng thái khi Tab đã đưa khách sang slide khác
  while (!isBack && stops.length < MAX_TABS) {
    await page.keyboard.press(key);
    await settle(page, D);
    stops.push(await stop());
    // ngay sau khi mở, Shift+Tab còn dừng một lần ở thẻ model-viewer trước khi rời đi: chưa phải hết vòng
    isBack = await page.evaluate(() => document.activeElement === window.__start && !!document.activeElement.shadowRoot?.activeElement === window.__inner);
    if (!isBack && stops.at(-1).k === 'open3d') {
      await wait(700); // cuộn xong
      const now = await snap();
      if (now.index !== base.index) { after = { từSlide: base.index + 1, sangSlide: now.index + 1, state: now.state }; break; }
    }
  }
  return { stops, isBack, left: !!after, after, path: compress(stops.map((s) => s.k)) };
}
// Ghi mọi khung hình mà focus nằm ở body
const watchBody = () => page.evaluate(() => {
  window.__body = [];
  if (window.__watching) return;
  window.__watching = true;
  const look = () => { if (document.activeElement === document.body) window.__body.push(Math.round(performance.now())); requestAnimationFrame(look); };
  look();
});
const bodyFrames = () => page.evaluate(() => window.__body.splice(0).length);

const open3d = async (want = 'open') => {
  await tabTo('open3d');
  await page.keyboard.press('Enter');
  const ok = await waitState(want);
  await settle(page, D);
  return ok;
};
const block3d = () => page.route(/\.glb/, (r) => r.fulfill({ status: 404, body: '' }));

/* ---- câu báo thật từ Add bị từ chối ---- */
async function refuseAdd(text) {
  refusal = text;
  await page.evaluate(() => {
    window.__said = [];
    window.__live?.disconnect();
    window.__live = new MutationObserver((list) => new Set(list.map((m) => (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[aria-live], [role=status], [role=alert]')).filter(Boolean)).forEach((el) => {
      const t = el.textContent.trim();
      if (t) window.__said.push({ where: el.hasAttribute('data-quick-view-status') ? 'status' : el.className || el.id || el.localName, text: t.slice(0, 120), readable: el.checkVisibility() && !el.closest('[inert], [aria-hidden=true]') });
    }));
    window.__live.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  });
  await page.locator(`${D} .product-form__submit`).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction((t) => document.querySelector('[data-quick-view-status]').textContent.trim() === t, text, { timeout: 10000 });
  await settle(page, D);
}

async function focusCase(handle, nth) {
  await open(handle);
  const kinds = await slidesOf();
  const at = kinds.map((k, i) => (k === 'model' ? i : -1)).filter((i) => i >= 0)[nth] ?? 0;
  const name = `focus ${handle} slide ${at + 1}`;
  await goTo(at);
  await watchBody();
  await open3d();
  const opened = { ...(await snap()), ...(await stop()) };
  check(`${name}: mở bằng Enter, focus trong mô hình`, opened.state === 'open' && opened.k === 'viewer' && opened.inner, { state: opened.state, focus: opened.k, trongShadow: opened.inner });
  const base = await snap();
  const same = (s) => s.state === 'open' && s.index === base.index && s.left === base.left && s.dialog;
  const pressArrows = async (where) => {
    const bad = [];
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown']) {
      await page.keyboard.press(key);
      await wait(350); // khoảng quan sát: cuộn mượt sang slide khác
      const s = await snap();
      if (!same(s)) bad.push({ key, ...s });
    }
    check(`${name}: 4 mũi tên ở ${where} không đổi slide`, !bad.length, bad);
    return !bad.length;
  };
  if (!await pressArrows('mô hình')) return;
  check(`${name}: focus không rơi về body khi mở và bấm mũi tên`, true && (await bodyFrames()) === 0, null);
  const restore = async () => { if (same(await snap())) return; await goTo(at); await open3d(); };
  for (const key of ['Tab', 'Shift+Tab']) {
    await tabTo('viewer');
    let r = await ring(key);
    const has = (k) => r.stops.some((s) => s.k === k);
    if (r.left) {
      check(`${name}: ${key} từ mô hình không nhảy sang slide khác, 3D không tự đóng`, false, { vòng: r.path, sau: r.after });
      await restore();
      // đi tiếp phần còn lại của vòng, từ nút đầu tiên sau hàng slide (Tab) hoặc từ hàng slide (Shift+Tab)
      await page.locator(key === 'Tab' ? `${D} .quick-view__info [data-quantity-action]` : `${D} .carousel__track`).first().focus();
      const rest = await ring(key);
      const until = rest.stops.findIndex((s) => s.k === 'viewer');
      const kept = until > 0 ? rest.stops.slice(0, until + 1) : rest.left ? rest.stops.slice(0, -1) : rest.stops;
      r = { stops: [...r.stops.slice(0, -1), ...kept], isBack: until > 0 || rest.left };
      r.path = compress(r.stops.map((s) => s.k));
      await restore();
    }
    const bad = r.stops.filter((s) => s.k !== 'BODY' && (s.outside || s.hidden || s.byOther.length > 8));
    const s = await snap();
    check(`${name}: ${key} trọn vòng, ra khỏi mô hình, tới X`, r.isBack && has('X') && !bad.length && same(s) && !has('iframe') && !has('video'), { vòng: r.path, tớiXSau: r.stops.findIndex((x) => x.k === 'X') + 1, body: r.stops.filter((x) => x.k === 'BODY').length, bad: bad.slice(0, 3) });
    const partly = r.stops.filter((x) => x.byOther?.length && x.k !== 'viewer').map((x) => `${x.k}:${x.byOther.length}/9 ${x.byOther[0]}`);
    if (partly.length) say('INFO', `${name}: ${key}, điểm bị phần tử khác che`, partly);
  }
  for (const kind of ['zoomin', 'zoomout', 'fullscreen', 'close3d']) { await restore(); if (await tabTo(kind)) await pressArrows(kind); else check(`${name}: Tab tới ${kind}`, false, null); }
  await restore();
  await bodyFrames();
  await tabTo('close3d');
  await page.keyboard.press('Enter');
  await settle(page, D);
  const closed = { ...(await snap()), focus: (await stop()).k };
  check(`${name}: nút đóng 3D trả focus về nút mở`, closed.state === 'none' && closed.focus === 'open3d', closed);
  await open3d();
  await page.keyboard.press('Escape');
  await wait(400); // khoảng quan sát: hộp thoại không được đóng theo
  const one = { ...(await snap()), focus: (await stop()).k };
  check(`${name}: Esc 1 chỉ đóng 3D`, one.dialog && one.state === 'none' && one.focus === 'open3d', one);
  if (!one.dialog) return;
  await page.keyboard.press('Escape');
  await wait(400);
  await settle(page);
  const two = { ...(await snap()), focus: (await stop()).k };
  check(`${name}: Esc 2 đóng hộp, focus về nút xem nhanh`, !two.dialog && two.focus === 'link', two);
  const frames = await bodyFrames();
  check(`${name}: focus không rơi về body khi đóng, mở lại, Esc`, frames === 0, { khungHình: frames });
}

async function runAxe(name) {
  await settle(page, D);
  await page.evaluate((src) => { if (!window.axe) (0, eval)(src); }, axeSource);
  const res = await page.evaluate(async (d) => {
    const r = await window.axe.run(document.querySelector(d), { iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], resultTypes: ['violations', 'incomplete'] });
    const brief = (list) => list.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, nodes: v.nodes.slice(0, 4).map((n) => ({ t: n.target.join(' '), msg: ([...n.any, ...n.all, ...n.none][0]?.message || '').slice(0, 140) })) }));
    return { violations: brief(r.violations), incomplete: brief(r.incomplete), rules: r.passes.length };
  }, D);
  check(`axe ${name}`, res.violations.length === 0 && res.rules > 10, { violations: res.violations, rules: res.rules, incomplete: res.incomplete.map((v) => `${v.id}×${v.n}: ${v.nodes.map((n) => n.t).join(', ')}`) });
}

const VIEWER_BUTTONS = ['zoomin', 'zoomout', 'fullscreen', 'close3d'];
const CAROUSEL = ['prev', 'next', 'dot'];
async function coverCase(percent) {
  await open('qa-3d');
  await goTo(1);
  await open3d();
  await setText(percent);
  for (const [len, text] of Object.entries(TEXTS)) {
    const name = `cover chữ ${percent} %, câu ${text.length} ký tự`;
    if ((await snap()).state !== 'open') { await goTo(1); await open3d(); } // vòng trước đi qua mô hình thứ hai
    await refuseAdd(text);
    const add = await stop();
    const seen = await page.evaluate((d) => { const s = document.querySelector('[data-quick-view-status]'), r = s.getBoundingClientRect(), p = document.querySelector(d + ' .overlay-dialog__panel').getBoundingClientRect(); return { inView: r.top >= p.top && r.bottom <= Math.min(p.bottom, innerHeight) && r.left >= p.left && r.right <= p.right, lines: Math.round((r.height - 16) / parseFloat(getComputedStyle(s).lineHeight)), rect: [r.left, r.top, r.width, r.height].map(Math.round) }; }, D);
    check(`${name}: câu báo nằm trọn trong hộp, focus còn ở Add`, seen.inView && add.k === 'add' && (await snap()).state === 'open', { ...seen, focus: add.k });
    await shot(`cover-${percent}-${len}-add`);
    const r = await ring('Tab');
    const kinds = [...VIEWER_BUTTONS, 'X', ...CAROUSEL];
    const missing = kinds.filter((k) => !r.stops.some((s) => s.k === k));
    const covered = r.stops.filter((s) => kinds.includes(s.k) && (s.area > 0 || s.byStatus > 0));
    const brief = (s) => ({ k: s.k, che: s.area, điểm: s.byStatus + '/9', nút: s.rect, câu: s.status });
    check(`${name}: nút đang focus không bị che`, !missing.length && !covered.length, { missing, bịChe: covered.map(brief), câuBáoỞ: [...new Set(r.stops.filter((s) => kinds.includes(s.k)).map((s) => (CAROUSEL.includes(s.k) ? 'carousel ' : 'khác ') + s.status.join()))] });
    const others = r.stops.filter((s) => !kinds.includes(s.k) && s.k !== 'BODY' && s.k !== 'viewer' && s.area > 0);
    if (others.length) say('INFO', `${name}: điểm dừng khác bị câu báo che`, others.map(brief));
    const byX = r.stops.filter((s) => s.byOther?.length && !['viewer', 'X', 'BODY'].includes(s.k));
    if (byX.length) say('INFO', `${name}: điểm dừng bị phần tử khác che`, byX.map((s) => `${s.k} ${s.byOther.length}/9 ${s.byOther[0]}`));
    const said = await page.evaluate(() => window.__said);
    const mine = said.filter((s) => s.text === text.slice(0, 120));
    check(`${name}: vùng live nhận câu báo đúng một lần, kể cả sau trọn vòng Tab`, mine.length === 1 && mine[0].where === 'status' && mine[0].readable, said);
    if (process.env.OUT) {
      if ((await snap()).state !== 'open') { await goTo(1); await open3d(); } // câu báo vẫn còn, 3D mở lại
      for (const k of ['zoomin', 'next']) { check(`${name}: chụp ảnh ở ${k}, 3D đang mở`, await tabTo(k) && (await snap()).state === 'open', null); await settle(page, D); await shot(`cover-${percent}-${len}-${k}`); }
    }
  }
}

const readLayout = () => page.evaluate((d) => {
  const dialog = document.querySelector(d);
  const box = (el) => el.getBoundingClientRect();
  const c = dialog.querySelector('carousel-slider');
  const m = c.slides?.length > 1 ? c.slides[c.index].querySelector('product-model') : dialog.querySelector('product-model');
  const x = box(dialog.querySelector('.overlay-dialog__close'));
  const items = { open3d: '[data-model-open]', close3d: '[data-model-close]', error: '[data-model-error]' };
  m.querySelectorAll('.shopify-model-viewer-ui__controls-area button').forEach((b, i) => { b.dataset.qa = i; items['viewer' + i] = `[data-qa="${i}"]`; });
  const shown = {}, hits = [];
  for (const [k, sel] of Object.entries(items)) {
    const el = m.querySelector(sel);
    if (!el || !el.checkVisibility()) continue;
    const r = box(el);
    shown[k] = [r.left, r.top, r.width, r.height].map(Math.round);
    if (r.left < x.right && r.right > x.left && r.top < x.bottom && r.bottom > x.top) hits.push(k);
  }
  const f = box(m), e = shown.error && box(m.querySelector('[data-model-error]'));
  const errorCut = !!e && (e.left < f.left - 1 || e.right > f.right + 1 || e.top < f.top - 1 || e.bottom > f.bottom + 1);
  const o = shown.open3d && box(m.querySelector('[data-model-open]'));
  const errorOnOpen = !!e && !!o && e.left < o.right && e.right > o.left && e.top < o.bottom && e.bottom > o.top;
  const wide = [document.documentElement, dialog, ...dialog.querySelectorAll('.overlay-dialog__panel, .overlay-dialog__body, .quick-view, .quick-view__media, .quick-view__info')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => `${el.className || el.tagName} ${el.scrollWidth}/${el.clientWidth}`);
  return { X: [x.left, x.top, x.width, x.height].map(Math.round), khung: [f.left, f.top, f.width, f.height].map(Math.round), ...shown, hits, wide, errorCut, errorOnOpen };
}, D);

/* ---- màu ---- */
const readColors = () => page.evaluate((d) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const on = (...layers) => { ctx.clearRect(0, 0, 1, 1); layers.forEach((l) => { ctx.fillStyle = l; ctx.fillRect(0, 0, 1, 1); }); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = (c) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
  const dialog = document.querySelector(d);
  const m = [...dialog.querySelectorAll('product-model')].find((x) => x.dataset.state) || dialog.querySelector('product-model');
  const out = {};
  const parts = { open3d: '[data-model-open]', close3d: '[data-model-close]', error: '[data-model-error]', viewerButton: '.shopify-model-viewer-ui__controls-area button' };
  for (const [k, sel] of Object.entries(parts)) {
    const el = m.querySelector(sel);
    if (!el || !el.checkVisibility()) continue;
    const s = getComputedStyle(el);
    const under = ['white', 'black'].map((bg) => on(bg, s.backgroundColor));
    const svg = el.querySelector('svg');
    out[k] = { color: s.color, bg: s.backgroundColor, trênTrắng: ratio(on('white', s.backgroundColor, s.color), under[0]), trênĐen: ratio(on('black', s.backgroundColor, s.color), under[1]), ...(svg ? { svg: getComputedStyle(svg).stroke + ' / ' + getComputedStyle(svg).fill } : { cỡChữ: s.fontSize }) };
  }
  const st = dialog.querySelector('[data-quick-view-status]'), s = getComputedStyle(st);
  if (st.textContent) out.status = { color: s.color, bg: s.backgroundColor, tỉLệ: ratio(on('white', s.color), on('white', s.backgroundColor)) };
  const media = getComputedStyle(dialog.querySelector('.quick-view__media')).backgroundColor;
  const v = m.querySelector('model-viewer');
  if (v) out.viewerFrame = { bgKhung: media, chữ: getComputedStyle(m).color, tỉLệ: ratio(on('white', getComputedStyle(m).color), on('white', media)) };
  return out;
}, D);
const readRing = () => page.evaluate(() => { const el = document.activeElement, s = getComputedStyle(el); return { outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, offset: s.outlineOffset, shadow: s.boxShadow, border: `${s.borderTopWidth} ${s.borderTopStyle}`, bg: s.backgroundColor }; });
async function rings(tag, kinds) {
  for (const k of kinds) {
    if (!await tabTo(k)) { check(`${tag} ${k}: Tab tới được`, false, null); continue; }
    await settle(page, D);
    const r = await readRing();
    check(`${tag} vòng focus ${k}`, parseFloat(r.outline) >= 2 && !/ none /.test(r.outline), r);
    await shot(`${tag}-${k}`);
  }
}

const cases = {
  focus: () => focusCase('qa-3d', 0),
  focus2: () => focusCase('qa-3d', 1),
  only: () => focusCase('qa-3d-only', 0),

  async video() {
    await open('qa-3d');
    const kinds = await slidesOf();
    for (const kind of ['iframe', 'video']) {
      await goTo(kinds.indexOf(kind));
      const label = await page.evaluate(([d, k]) => { const el = document.querySelector(`${d} ${k}`); return el.getAttribute('title') || el.getAttribute('aria-label'); }, [D, kind]);
      // Từ chấm của slide này: Tab tới, và từ khối thông tin: Shift+Tab lùi. Khách phải vào được trình phát bằng ít nhất một chiều
      const reached = {};
      for (const key of ['Tab', 'Shift+Tab']) {
        if ((await snap()).index !== kinds.indexOf(kind)) await goTo(kinds.indexOf(kind));
        if (key === 'Shift+Tab') await page.locator(`${D} .quick-view__info [data-quantity-action]`).first().focus();
        const r = await ring(key);
        const bad = r.stops.filter((s) => s.k !== 'BODY' && s.k !== 'open3d' && (s.outside || s.hidden));
        reached[key] = { vào: r.stops.some((s) => s.k === kind), vòng: r.path, nhảy: r.after, nútMở3D: r.stops.filter((s) => s.k === 'open3d').map((s) => ({ hidden: s.hidden, rect: s.rect })) };
        check(`video ${kind} ${key}: không vào trình phát đang khuất, tên có`, !!label && !bad.length && !r.stops.some((s) => s.k === (kind === 'video' ? 'iframe' : 'video')), { tên: label, bad: bad.slice(0, 3) });
      }
      check(`video ${kind}: tới được trình phát bằng bàn phím`, reached.Tab.vào || reached['Shift+Tab'].vào, reached);
      check(`video ${kind}: Tab không đưa sang slide khác`, !reached.Tab.nhảy && !reached['Shift+Tab'].nhảy, null);
    }
  },

  async rounds() {
    await open('qa-3d');
    const kinds = await slidesOf();
    for (const kind of ['iframe', 'video']) {
      const at = kinds.indexOf(kind);
      for (const key of ['Tab', 'Shift+Tab']) {
        const got = [];
        for (let i = 0; i < 5; i++) {
          await goTo((at + 1 + i % (kinds.length - 1)) % kinds.length); // mọi slide khác, lần lượt
          await goTo(at);
          await page.locator(key === 'Tab' ? `${D} .carousel__track` : `${D} .quick-view__info [data-quantity-action]`).first().focus();
          await page.keyboard.press(key);
          await wait(700); // đủ để trình duyệt cuộn sang slide khác
          got.push(`${(await stop()).k}@${(await snap()).index + 1}`);
        }
        check(`rounds ${kind} ${key}: 5 lượt vào trình phát, slide ${at + 1} đứng yên`, got.every((g) => g === `${kind}@${at + 1}`), got);
      }
    }
    const at = kinds.indexOf('model');
    await goTo(at);
    await open3d();
    for (const key of ['Tab', 'Shift+Tab']) {
      const got = [];
      for (let i = 0; i < 5; i++) {
        await tabTo('close3d');
        const r = await ring(key);
        const now = await snap();
        got.push({ stops: r.stops.length, isBack: r.isBack, X: r.stops.some((x) => x.k === 'X'), hidden: r.stops.filter((x) => x.hidden || x.outside).length, state: now.state, index: now.index });
      }
      check(`rounds 3D mở ${key}: 5 vòng trọn, tới X, 3D còn mở`, got.every((g) => g.isBack && g.X && !g.hidden && g.state === 'open' && g.index === at), got);
    }
  },

  async leave() {
    await open('qa-3d');
    const kinds = await slidesOf();
    await watchBody();
    for (const at of kinds.map((k, i) => (k === 'model' ? i : -1)).filter((i) => i >= 0)) for (const key of ['ArrowRight', 'ArrowLeft']) {
      await goTo(at);
      await tabTo('open3d');
      await bodyFrames();
      await page.keyboard.press(key);
      await wait(1200); // cuộn mượt xong
      await settle(page, D);
      const want = (at + (key === 'ArrowRight' ? 1 : -1) + kinds.length) % kinds.length;
      const now = { ...(await snap()), ...(await stop()) };
      const ringStyle = await readRing();
      const name = await page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.getElementById(document.activeElement.getAttribute('aria-labelledby'))?.textContent.trim());
      await shot(`leave-${at + 1}-${key}`);
      const next = [];
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); await wait(500); next.push(`${(await stop()).k}@${(await snap()).index + 1}`); }
      const frames = await bodyFrames();
      check(`leave slide ${at + 1} ${key} → ${want + 1} (${kinds[want]})`, now.index === want && now.k === 'track' && now.visible && !!name && parseFloat(ringStyle.outline) >= 2 && !/ none /.test(ringStyle.outline) && !frames && next.every((n) => n.endsWith('@' + (want + 1))), { index: now.index + 1, focus: now.k, tên: name, vòng: ringStyle.outline, offset: ringStyle.offset, khungBody: frames, TabKếTiếp: next });
    }
  },

  async info200() {
    await open('qa-3d');
    await goTo(1);
    await open3d();
    await setText(200);
    for (const text of Object.values(TEXTS)) for (const key of ['Tab', 'Shift+Tab']) {
      if ((await snap()).state !== 'open') { await goTo(1); await open3d(); }
      await refuseAdd(text);
      const stops = [await stop()];
      for (let i = 0; i < 15; i++) {
        await page.keyboard.press(key);
        await wait(300);
        await settle(page, D);
        if (!await page.evaluate((d) => !!document.activeElement.closest(d + ' .quick-view__info'), D)) break;
        stops.push(await stop());
      }
      const brief = stops.map((x) => ({ k: x.k, che: x.area, điểm: x.byStatus + '/9', nút: x.rect, câu: x.status }));
      const hidden = stops.filter((x) => x.area >= 0.99 || x.byStatus === 9);
      check(`info200 câu ${text.length} ký tự, ${key}: không control nào bị che hết`, stops.length > 1 && !hidden.length && (await snap()).state === 'open', { state: (await snap()).state, chiềuCaoCửaSổ: page.viewportSize().height, stops: brief });
      if (hidden.length) await shot(`info200-${text.length}-${key === 'Tab' ? 'tab' : 'shift'}`);
    }
    // sweep200: mọi vị trí cuộn, đi bằng Tab thật từ control đứng trước
    for (const text of Object.values(TEXTS)) {
      if ((await snap()).state !== 'open') { await goTo(1); await open3d(); }
      await refuseAdd(text);
      const max = await page.evaluate((d) => { const b = document.querySelector(d + ' .overlay-dialog__body'); return b.scrollHeight - b.clientHeight; }, D);
      const count = await page.locator(`${D} .quick-view__info :is(button, a[href], input:not([type=hidden]), select)`).evaluateAll((l) => l.filter((e) => e.checkVisibility()).length);
      const worst = {};
      for (let top = max; top >= 0; top -= 40) for (let i = 0; i < count; i++) {
        const isIn = await page.evaluate(([d, t, n]) => {
          const b = document.querySelector(d + ' .overlay-dialog__body');
          const l = [...document.querySelectorAll(d + ' .quick-view__info :is(button, a[href], input:not([type=hidden]), select)')].filter((e) => e.checkVisibility());
          b.scrollTo({ top: t, behavior: 'instant' });
          const r = l[n].getBoundingClientRect(), p = b.getBoundingClientRect();
          if (r.top < p.top || r.bottom > p.bottom) return false;
          (l[n - 1] || document.querySelector(d + ' model-viewer')).focus({ preventScroll: true });
          return true;
        }, [D, top, i]);
        if (!isIn) continue;
        if (i) await page.keyboard.press('Tab');
        else await page.evaluate((d) => [...document.querySelectorAll(d + ' .quick-view__info :is(button, a[href], input:not([type=hidden]), select)')].find((e) => e.checkVisibility()).focus({ preventScroll: true }), D);
        await settle(page, D);
        const x = await stop();
        const key = `${i + 1} ${x.k}`;
        if (!worst[key] || x.area > worst[key].che) worst[key] = { che: x.area, điểm: x.byStatus + '/9', cuộn: top, nút: x.rect, câu: x.status };
        if (x.area >= 0.99 && !worst[key].ảnh) { worst[key].ảnh = true; await shot(`sweep200-${text.length}-${i + 1}`); }
      }
      check(`info200 sweep câu ${text.length} ký tự, cuộn 0–${Math.round(max)}: không control nào bị che hết`, Object.keys(worst).length === count && Object.values(worst).every((w) => w.che < 0.99 && w.điểm !== '9/9'), worst);
    }
  },

  async shift() {
    await open('qa-3d');
    await goTo(1);
    await open3d();
    const isInModel = () => page.evaluate(() => !!document.activeElement.closest('product-model'));
    for (const text of Object.values(TEXTS)) {
      await refuseAdd(text);
      await wait(600);
      await page.evaluate(() => {
        window.__shifts = [];
        window.__po?.disconnect();
        window.__po = new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__shifts.push({ v: e.value, từ: e.sources.map((s) => s.node?.className || s.node?.localName).join(', ') })));
        window.__po.observe({ type: 'layout-shift' });
      });
      const tops = [];
      const mark = async (where) => { await wait(300); const s = await stop(); tops.push({ where, k: s.k, top: s.status[1] }); };
      for (let i = 0; i < 3; i++) {
        await tabTo('close3d');
        await mark('trong');
        for (let n = 0; n < 8 && await isInModel(); n++) await page.keyboard.press('Shift+Tab');
        await mark('ngoài');
        for (let n = 0; n < 8 && !await isInModel(); n++) await page.keyboard.press('Tab');
        await mark('trong');
      }
      await wait(600);
      const { shifts, said } = await page.evaluate(() => ({ shifts: window.__shifts, said: window.__said }));
      const topsOf = (where) => [...new Set(tops.filter((t) => t.where === where).map((t) => t.top))];
      const inside = topsOf('trong'), outside = topsOf('ngoài');
      check(`shift câu ${text.length} ký tự: câu báo có dời, CLS 0`, (await snap()).state === 'open' && inside.length === 1 && outside.length === 1 && inside[0] !== outside[0] && !shifts.length, { tops, CLS: shifts.reduce((a, s) => a + s.v, 0), shifts });
      check(`shift câu ${text.length} ký tự: vùng live ghi mỗi câu đúng một lần`, said.filter((s) => s.text === text.slice(0, 120)).length === 1 && new Set(said.map((s) => s.text)).size === said.length && said.every((s) => s.where === 'status'), said);
    }
  },

  async axe() {
    await open('qa-3d');
    await goTo(1);
    if (BREAK === 'noname') await page.evaluate((d) => document.querySelectorAll(d + ' [data-model-open]').forEach((b) => b.removeAttribute('aria-label')), D);
    await runAxe('chưa mở');
    if (process.env.TREE) console.log(await page.locator(`${D} .carousel__slide`).nth(1).ariaSnapshot());
    await open3d();
    await runAxe('3D mở');
    if (process.env.TREE) console.log(await page.locator(`${D} .carousel__slide`).nth(1).ariaSnapshot());
    await refuseAdd(TEXTS.c100);
    await runAxe('3D mở, thêm giỏ hỏng');
    await block3d();
    await goTo(4); // mô hình thứ hai
    const failed = await open3d('error');
    check('axe: mô hình thứ hai ra lỗi, focus còn trong hộp', failed && (await stop()).k === 'open3d', await stop());
    await runAxe('3D lỗi');
  },

  cover: () => coverCase(100),
  cover200: () => coverCase(200),

  async layout() {
    await open('qa-3d');
    const see = async (state, at) => {
      // đổi cỡ chữ hay chiều có thể làm hàng slide lệch sang slide khác: đưa về trước khi đo
      const back = async () => {
        if ((await snap()).index !== at) await goTo(at);
        if (state !== 'none' && (await snap()).state !== state) await open3d(state);
      };
      for (const percent of [100, 200]) {
        await setText(percent);
        for (const dir of ['ltr', 'rtl']) {
          await page.evaluate((v) => { document.documentElement.dir = v; }, dir);
          await wait(400);
          await page.evaluate((d) => { document.querySelector(d + ' .overlay-dialog__body').scrollTop = 0; const c = document.querySelector(d + ' carousel-slider'); c.go(c.index, 'instant'); }, D);
          await wait(200);
          await settle(page, D);
          await back();
          await page.evaluate((d) => { document.querySelector(d + ' .overlay-dialog__body').scrollTop = 0; }, D);
          const got = await readLayout();
          const want = state === 'open' ? ['close3d', 'viewer0'] : state === 'error' ? ['open3d', 'error'] : ['open3d'];
          check(`layout ${state} chữ ${percent} % ${dir}`, want.every((k) => got[k]) && !got.hits.length && !got.wide.length && !got.errorCut && !got.errorOnOpen, got);
          if (state !== 'open' || percent === 200) await shot(`layout-${state}-${percent}-${dir}`);
        }
        await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
      }
      await setText(100);
    };
    await goTo(1);
    await see('none', 1);
    await goTo(1);
    await open3d();
    await see('open', 1);
    await block3d();
    await goTo(4);
    await open3d('error');
    await see('error', 4);
  },

  async contrast() {
    await open('qa-3d');
    await goTo(1);
    const seen = { none: await readColors() };
    await rings('ring', ['open3d']);
    await open3d();
    await shot('ring-viewer');
    say('INFO', 'vòng focus mô hình', await readRing());
    await refuseAdd(TEXTS.c40);
    seen.open = await readColors();
    await rings('ring', ['close3d', 'zoomin', 'zoomout', 'fullscreen', 'X']);
    await block3d();
    await goTo(4);
    await open3d('error');
    seen.error = await readColors();
    await shot('contrast-error');
    for (const [state, parts] of Object.entries(seen)) for (const [k, v] of Object.entries(parts)) {
      const floor = k === 'error' || k === 'status' ? 4.5 : 3;
      check(`contrast ${state} ${k} ≥ ${floor}`, Math.min(v.trênTrắng ?? 99, v.trênĐen ?? 99, v.tỉLệ ?? 99) >= floor, v);
    }
  },

  async forced() {
    await page.emulateMedia({ forcedColors: 'active' });
    await open('qa-3d');
    await goTo(1);
    await rings('forced', ['open3d']);
    await open3d();
    const r = await readRing();
    check('forced vòng focus viewer', parseFloat(r.outline) >= 2 && !/ none /.test(r.outline), r);
    await shot('forced-viewer');
    await rings('forced', ['close3d', 'zoomin', 'fullscreen', 'X']);
    await block3d();
    await goTo(4);
    await open3d('error');
    await shot('forced-error');
    await page.emulateMedia({ forcedColors: 'none' });
  },
};

(async () => {
  if (BREAK && !STYLES[BREAK] && !PATCHES[BREAK] && BREAK !== 'noname') throw new Error('BREAK không có: ' + BREAK);
  ({ browser, context, page } = await openPreview({ path: LISTS[0], browserName: engine, viewport: { width: +widthArg, height: +(process.env.HEIGHT || 900) }, noPopup: true }));
  // Safari bỏ qua nút và liên kết khi Tab: mọi phím Tab, Shift+Tab của script thành Alt+Tab, Alt+Shift+Tab
  if (engine === 'webkit') { const press = page.keyboard.press.bind(page.keyboard); page.keyboard.press = (key, o) => press(key.endsWith('Tab') ? 'Alt+' + key : key, o); }
  let patched = 0;
  try {
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
    await page.route(/\/cart\/add/, (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: refusal || 'Refused by the test' }) }));
    if (PATCHES[BREAK]) await page.route((u) => u.pathname.endsWith('/assets/product-model.js'), async (route) => {
      const res = await route.fetch();
      const js = await res.text();
      const out = js.replace(PATCHES[BREAK][0], PATCHES[BREAK][1]);
      if (out !== js) patched++;
      await route.fulfill({ response: res, body: out });
    });
    for (const name of casesArg.split(',')) {
      try { await cases[name](); } catch (e) {
        if (/BLOCKED_429|MÔI TRƯỜNG|Target crashed/.test(e.message)) throw e;
        await shot('error-' + name);
        check(`${name}: chạy trọn ca`, false, e.message.split('\n').slice(0, 3).join(' '));
      }
      await page.unroute(/\.glb/);
    }
    if (errors.length) say('INFO', 'pageerror', [...new Set(errors)].slice(0, 5));
    if (PATCHES[BREAK] && !patched) throw new Error('BREAK không áp được');
  } finally { await Promise.race([browser.close(), wait(5000)]); }
  console.log(failures ? `FAILED ${failures}` : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI MÔI TRƯỜNG', e.message); process.exit(2); });
