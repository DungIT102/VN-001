/**
 * quick-view-3d.cjs - PRD-29 T03c C3-N1, C3-N2, C3-P1 (phần mạng): mô hình 3D trong xem nhanh, TRANG THẬT (trang tĩnh: quick-view-3d-static.cjs).
 * Chạy từ gốc repo: STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 \
 *   timeout 110 node tools/qa/quick-view-3d.cjs <chromium|firefox|webkit> <bề rộng ≥ 768> <ca,ca>      WebKit: QA_BASE=https://127.0.0.1:9242
 * order    thứ tự media, "i of N" (qa-3d), khung 3D (qa-3d-only)
 * same     sản phẩm chỉ ảnh, video: HTML các slide đúng theo quy tắc của bản BASE_REF (mặc định 57ea2c95, trước 03c); slide video chỉ so thẻ mở
 * idle     mở xem nhanh, không bấm, 5 s: 0 request product-model.js, model-viewer, .glb
 * early    module trễ 2 s, bấm 1 và 3 lần; module nhanh, bấm 3 lần; mở lại khi module đã có, bấm 3 lần
 * rotate   phím mũi tên, kéo chuột (qa-3d, qa-3d-only). OUT=<thư mục> chụp ảnh
 * slide, variant, x, esc, backdrop   mô hình đóng, mở lại được; ROUNDS=3 vòng. variant: GIẢ khối ảnh của qa-3d vào sản phẩm có biến thể
 * pending  X, đổi slide, đổi biến thể khi module chưa tới: không có trình xem hiện muộn, bấm lại mở được
 * fail     C3-N3: module, trình xem bị chặn, .glb 404: câu lỗi trong khung, form còn chạy; bỏ chặn, bấm lại mở được
 *          chạy lẻ: fail-module, fail-viewer, fail-glb, fail-vendors (bấm lại vẫn lỗi: chấp nhận), fail-hang, fail-hang-glb (treo, báo sau 10 s)
 * fail-add thêm giỏ THẬT khi 3D đang lỗi, rồi dọn giỏ
 * cls      CLS (đếm cả hadRecentInput, chặn font) khi lỗi, mở, đóng 3D; chỉ chromium
 * BREAK=<tên>: bản hỏng trong bộ nhớ, ca ghi cạnh PHẢI FAIL; đích không còn trong file thì thoát 2:
 *   nomodel → order · mark → same · eager → idle · nolisten, double → early · inert → rotate · noslide → slide
 *   norender → variant · leak → x, backdrop · noesc → esc · keep → pending
 *   shift → cls (mọi mốc) · noerror → fail-module · noretry → fail-glb
 * keep KHÔNG làm x, backdrop FAIL: hộp đóng thì slide mất chỗ, product-model.js tự đóng; leak bỏ cả hai lớp.
 * Không gọi focus() lên model-viewer: focus vào phần tử chủ, mũi tên cuộn hàng slide. Thoát 0 đạt / 1 trượt / 2 môi trường.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, safeRequest, QA_BASE } = require('./preview.cjs');
const [, , engine = 'chromium', widthArg = '1440', casesArg = 'order,same,idle,early,rotate,slide,variant,x,esc,backdrop,pending'] = process.argv;
const ROUNDS = Number(process.env.ROUNDS || 3);
const BREAK = process.env.BREAK || '';
const BASE_REF = process.env.BASE_REF || '57ea2c95';
const REPO = path.resolve(__dirname, '../..');
const LISTS = ['/collections/qa-test?view=qa-quick-view', '/collections/all?view=qa-quick-view'];
const PRODUCT = 'qa-3d';
const VARIANT_PRODUCT = process.env.QV_VARIANT_HANDLE || 'strappy-back-midi-dress';
const D = 'dialog[open]';
const MODULE = /\/product-model\.js/;
const LAZY = /product-model\.js|model-viewer|\.glb/;
// Trình xem tự lắc mô hình mời khách kéo (đo được tới 0,2 rad): chỉ tính là xoay khi góc đổi hơn hẳn mức đó
const MIN_TURN = 0.6;

// tên: [[file, đích, thay bằng], ...]; file 'section' = HTML trả về của section quick-view
const KEEP = ['quick-view.js', "content.querySelectorAll('product-model').forEach((model) => model.replaceWith(...model.querySelectorAll(':scope > img')));", ''];
const NO_SLIDE = ['product-model.js', 'this.watchSlide(signal);', ''];
const BREAKS = {
  nomodel: [['section', /<div class="carousel__slide[^>]*data-media-type="model"[\s\S]*?<\/product-model>\s*<\/div>/, '']],
  mark: [['section', 'aria-label="1 of', 'data-media-id="1" aria-label="1 of']],
  eager: [['quick-view.js', 'loadCarousel(doc);\n', "loadCarousel(doc);\n  import(ctx.content.querySelector('product-model').dataset.src);\n"]],
  nolisten: [['quick-view.js', "content.addEventListener('click', loadModel, { signal: controller.signal });", '']],
  double: [['product-model.js', 'if (this.run) return;', '']],
  inert: [['product-model.js', 'this.viewerBox.inert = false;', '']],
  noslide: [NO_SLIDE],
  norender: [['quick-view.js', 'ctx.content.replaceChildren(', 'ctx.content.append(']],
  keep: [KEEP],
  leak: [KEEP, NO_SLIDE],
  shift: [
    ['quick-view.js', "model.dataset.state = 'error';", "model.dataset.state = 'error'; model.style.marginTop = '40px';"],
    ['product-model.js', 'setState(state) {', "setState(state) {\n      this.style.marginTop = state === 'open' || state === 'error' ? '40px' : '';"],
  ],
  noerror: [['quick-view.js', "model.dataset.state = 'error';", 'delete model.dataset.state;']],
  noretry: [['product-model.js', "if (failures.has(this.dataset.mediaId))", 'if (false)']],
  noesc: [['product-model.js', 'event.preventDefault();\n        event.stopPropagation();\n        this.closeByUser();', 'this.closeByUser();']],
};
const breakOf = (file) => (BREAK ? BREAKS[BREAK].find((b) => b[0] === file) : null);
const breakHits = {};
const applyBreak = (text, file) => {
  const b = breakOf(file);
  if (!b) return text;
  const before = text.replace(/\r\n/g, '\n');
  const after = before.replace(b[1], () => b[2]);
  if (after !== before) breakHits[file] = (breakHits[file] || 0) + 1;
  return after;
};

let failures = 0;
const say = (state, name, got) => { if (state === 'FAIL') failures++; console.log(`${state} [${engine} ${widthArg}] ${name} | ${JSON.stringify(got)}`); };
const check = (name, ok, got = null) => say(ok ? 'PASS' : 'FAIL', name, got);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const short = (u) => u.split('?')[0].slice(-50);

let browser, context, page;
let requests = [];
const errors = [], bad = [], pageOf = {};
let moduleDelay = 0, donorMedia = '';

/* ---- mở trang, mở hộp ---- */
async function visit(handle) {
  const urls = LISTS.flatMap((list) => Array.from({ length: list.includes('qa-test') ? 5 : 10 }, (_, i) => `${list}&page=${i + 1}`));
  for (const url of urls) {
    if (pageOf[handle]) break;
    const res = await safeRequest(context.request, 'get', QA_BASE + url);
    if (res.status() !== 200) throw new Error(`HTTP ${res.status()} ${url}`);
    if (new RegExp(`/products/${handle}["?]`).test(await res.text())) pageOf[handle] = url;
  }
  if (!pageOf[handle]) throw new Error('không thấy thẻ ' + handle);
  requests = [];
  const res = await safeGoto(page, QA_BASE + pageOf[handle], { waitUntil: 'load' });
  if (res.status() !== 200 || page.url().includes('/password')) throw new Error(`HTTP ${res.status()} ${page.url()}`);
}
const linkOf = (handle) => page.locator(['$="/products/' + handle, '*="/products/' + handle + '?'].map((m) => `a.product-card__icon--quick-view[href${m}"]`).join(', ')).first();
const waitContent = async () => {
  await page.locator(`${D} .quick-view`).first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction((d) => { const c = document.querySelector(d + ' carousel-slider'); return !c || c.slides; }, D, { timeout: 10000 });
  await settle(page, D);
};
const open = async (handle) => {
  const link = linkOf(handle);
  await link.scrollIntoViewIfNeeded();
  await link.hover({ force: true });
  await link.click({ force: true });
  await waitContent();
};

/* ---- mô hình ---- */
const M = `${D} product-model`;
const snap = () => page.evaluate(() => {
  const dialog = document.querySelector('[data-quick-view-root] dialog');
  const a = document.activeElement;
  const c = dialog.querySelector('carousel-slider');
  const m = dialog.querySelector('product-model');
  const cover = m?.querySelector(':scope > img');
  return {
    dialog: dialog.open, state: m ? m.dataset.state ?? 'none' : 'no element', viewers: document.querySelectorAll('model-viewer').length, index: c?.index ?? null,
    cover: cover ? getComputedStyle(cover).visibility : null,
    focus: a.hasAttribute('data-model-open') ? 'open button' : a.closest('.product-card__icon--quick-view') ? 'quick view link' : a.localName + (a.shadowRoot?.activeElement ? '>>inner' : ''),
  };
});
const waitState = (wants, timeout = BREAK ? 8000 : 25000) => page.waitForFunction(([m, w]) => w.includes(document.querySelector(m)?.dataset.state ?? 'none'), [M, wants], { timeout, polling: 30 }).then(() => true, () => false);
// chờ bằng điều kiện: slide đứng đúng chỗ
const settledAt = (i) => page.waitForFunction(([d, n]) => {
  const c = document.querySelector(d + ' carousel-slider');
  const left = c.querySelector('.carousel__track').getBoundingClientRect().left;
  return c.index === n && Math.abs(c.slides[n].getBoundingClientRect().left - left) < 1;
}, [D, i], { timeout: 8000 });
const showModel = async () => {
  const at = await page.evaluate((d) => { const c = document.querySelector(d + ' carousel-slider'); return c?.slides?.length > 1 ? c.slides.findIndex((s) => s.querySelector('product-model')) : -1; }, D);
  if (at >= 0) { await page.locator(`${D} .carousel__dot`).nth(at).click(); await settledAt(at); }
  await settle(page, D);
  return at;
};
// Bấm chuột thật k lần liền ở giữa nút mở
const press = async (k = 1) => {
  const box = await page.locator(`${M} [data-model-open]`).first().boundingBox();
  if (!box) throw new Error('nút mở 3D không hiện');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { clickCount: k });
};
const openModel = async (k = 1) => {
  await showModel();
  await press(k);
  await waitState(['open', 'error']);
  await settle(page, D);
  return snap();
};
const isOpen = (s) => s.dialog && s.state === 'open' && s.viewers === 1;
const orbit = () => page.locator(`${M} model-viewer`).first().evaluate((v) => { const o = v.getCameraOrbit(); return [o.theta, o.phi].map((x) => +x.toFixed(3)); });
const dialogClosed = () => page.waitForFunction(() => !document.querySelector('[data-quick-view-root] dialog').open, null, { timeout: 5000 }).then(() => true, () => false);

/* ---- các đường đóng ---- */
const ways = {
  x: async () => { await page.locator(`${D} .overlay-dialog__close`).click(); await dialogClosed(); },
  backdrop: async () => {
    const p = await page.evaluate((d) => { const el = document.querySelector(d), r = el.getBoundingClientRect(); const x = r.left / 2, y = innerHeight / 2; return { x, y, hit: document.elementFromPoint(x, y) === el }; }, D);
    if (!p.hit) throw new Error('điểm bấm không phải nền');
    await page.mouse.click(p.x, p.y);
    await dialogClosed();
  },
  // vòng lẻ: chấm; vòng chẵn: nút tới
  slide: async (round = 0) => {
    const from = (await snap()).index;
    if (round % 2) await page.locator(`${D} .carousel__next`).click();
    else await page.locator(`${D} .carousel__dot`).nth(from + 1).click();
    await settledAt(from + 1);
    await waitState(['none'], 3000);
  },
  variant: async () => {
    const id = await page.evaluate((d) => { window.__view = document.querySelector(d + ' .quick-view'); return document.querySelector(d + ' .quick-view__purchase input[type=radio]:not(:checked):not(:disabled)').id; }, D);
    await page.locator(`${D} label[for="${id}"]`).first().click();
    await page.waitForFunction((d) => [...document.querySelectorAll(d + ' .quick-view')].at(-1) !== window.__view && !document.querySelector(d + ' [aria-busy="true"]'), D, { timeout: 15000 });
    await waitContent();
  },
};
const loop = async (way) => {
  const handle = way === 'variant' ? VARIANT_PRODUCT : PRODUCT;
  const closesDialog = way === 'x' || way === 'backdrop';
  await visit(handle);
  await open(handle);
  for (let i = 0; i < ROUNDS; i++) {
    const opened = await openModel();
    if (!isOpen(opened)) { check(`${way} vòng ${i + 1}: mở được`, false, opened); return; }
    await ways[way](i);
    await settle(page, 'body');
    const closed = await snap();
    const ok = closed.viewers === 0 && closed.dialog === !closesDialog && (closesDialog ? closed.focus === 'quick view link' : closed.state === 'none' && closed.cover === 'visible');
    check(`${way} vòng ${i + 1}: 1 trình xem, đóng hết`, ok, { opened, closed });
    if (closesDialog) await open(handle);
  }
  const again = await openModel();
  check(`${way}: mở lại sau ${ROUNDS} vòng`, isOpen(again), again);
};

const productJs = async (handle) => (await safeRequest(context.request, 'get', `${QA_BASE}/products/${handle}.js`)).json();
const sectionHtml = async (handle) => applyBreak(await (await safeRequest(context.request, 'get', `${QA_BASE}/products/${handle}?section_id=quick-view`)).text(), 'section');

/* ---- C3-N3: hỏng ---- */
const VIEWER_FILE = /\/model-viewer\/v[\d.]+\/model-viewer/;
const held = []; // request treo, chưa trả lời
const FAILS = {
  module: { re: MODULE, handler: (r) => r.abort() },
  viewer: { re: VIEWER_FILE, handler: (r) => r.abort() },
  glb: { re: /\.glb/, handler: (r) => r.fulfill({ status: 404, body: '' }) },
  vendors: { re: /vendors~mv/, handler: (r) => r.abort(), staysBroken: true, slow: true },
  viewerHangs: { re: VIEWER_FILE, handler: (r) => { held.push(r); }, slow: true },
  glbHangs: { re: /\.glb/, handler: () => {}, slow: true },
};
const pressTimed = async () => {
  await showModel();
  const started = Date.now();
  await press();
  await waitState(['open', 'error']);
  const ms = Date.now() - started;
  await settle(page, D);
  return { ...(await snap()), ms };
};
const errorBox = () => page.evaluate((m) => {
  const root = document.querySelector(m), p = root.querySelector('[data-model-error]');
  const a = p.getBoundingClientRect(), f = root.getBoundingClientRect();
  const top = p.checkVisibility() && document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
  return { text: p.textContent.trim(), shown: top === p, inside: a.width > 0 && a.left >= f.left && a.right <= f.right && a.top >= f.top && a.bottom <= f.bottom };
}, M);
const failWith = async (...names) => {
  for (const name of names) {
    const { re, handler, staysBroken, slow } = FAILS[name];
    let hits = 0;
    const route = (r) => { hits++; return handler(r); };
    await visit(PRODUCT);
    await page.route(re, route);
    await open(PRODUCT);
    const isError = (s, e) => s.state === 'error' && s.dialog && s.viewers === 0 && s.cover === 'visible' && e.shown && e.inside && e.text.length > 5;
    const first = await pressTimed();
    const seen = await errorBox();
    check(`fail ${name}: câu lỗi trong khung, ảnh bìa và hộp còn`, hits > 0 && isError(first, seen) && (!slow || first.ms < 14000), { hits, ...first, ...seen });
    const field = page.locator(`${D} [data-quantity-field]`).first();
    const before = await field.inputValue();
    await page.locator(`${D} [data-quantity-action="increase"]`).first().click({ timeout: 5000 });
    const after = await field.inputValue();
    check(`fail ${name}: đổi số lượng được, nút thêm giỏ bấm được`, +after === +before + 1 && await page.locator(`${D} .product-form__submit`).isEnabled(), { before, after });
    if (!slow) {
      const still = await pressTimed();
      check(`fail ${name}: còn chặn, bấm lại báo lỗi lại`, isError(still, await errorBox()), still);
    }
    await page.unroute(re, route);
    const sentBefore = requests.filter((u) => re.test(u)).length;
    const again = await pressTimed();
    again.newRequests = requests.filter((u) => re.test(u)).length - sentBefore;
    const e = await errorBox();
    if (staysBroken) check(`fail ${name}: bấm lại báo lỗi lại (chấp nhận)`, isError(again, e) || isOpen(again), again);
    else check(`fail ${name}: bỏ chặn, bấm lại mở được`, isOpen(again) && !e.shown, again);
    if (held.length && !isOpen(again)) { // request cũ còn treo thì trình duyệt có thể ghép lần nạp mới vào nó: cắt nó rồi thử lại
      await Promise.all(held.splice(0).map((r) => r.abort('timedout').catch(() => {})));
      const third = await pressTimed();
      check(`fail ${name}: request treo đã bị cắt, bấm lần 3 mở được`, isOpen(third), third);
    }
    await ways.x();
    await settle(page, 'body'); // trình xem bị gỡ khi hộp mờ hết
    const closed = await snap();
    check(`fail ${name}: đóng hộp bằng X`, !closed.dialog && closed.viewers === 0 && closed.focus === 'quick view link', closed);
  }
};

const cases = {
  async order() {
    for (const handle of [PRODUCT, 'qa-3d-only']) {
      const product = await productJs(handle);
      await visit(handle);
      await open(handle);
      const got = await page.evaluate((d) => {
        const file = (u) => u.split('?')[0].split('/').pop();
        const slides = [...document.querySelectorAll(d + ' .carousel__slide')];
        return {
          media: slides.map((s) => {
            const m = s.querySelector('product-model'), f = s.querySelector('iframe'), v = s.querySelector('video');
            if (m) return `model:${m.dataset.mediaId}:${s.dataset.mediaId}`;
            if (f) return 'yt:' + file(f.src);
            if (v) return 'mp4:' + v.querySelector('source').src.split('/vp/')[1].split('/')[0];
            return 'img:' + file(s.querySelector('img').getAttribute('src'));
          }),
          labels: slides.map((s) => s.getAttribute('aria-label')),
          dots: document.querySelectorAll(d + ' .carousel__dot').length,
          buttons: [...document.querySelectorAll(d + ' [data-model-open]')].map((b) => b.getAttribute('aria-label')),
          ar: document.querySelectorAll(d + ' [data-model-ar]').length,
        };
      }, D);
      const file = (u) => u.split('?')[0].split('/').pop();
      const want = product.media.map((m) => ({ image: () => 'img:' + file(m.src), model: () => `model:${m.id}:${m.id}`, video: () => 'mp4:' + m.sources[0].url.split('/vp/')[1].split('/')[0], external_video: () => 'yt:' + m.external_id })[m.media_type]());
      const n = want.length;
      check(`order ${handle}: thứ tự media`, got.media.join() === want.join(), got.media.join() === want.join() ? { got: got.media, buttons: got.buttons, ar: got.ar } : { got: got.media, want });
      check(`order ${handle}: "i of N"`, got.labels.length === n && got.labels.every((l, i) => l === `${i + 1} of ${n}`) && (n < 2 || got.dots === n), { labels: got.labels, dots: got.dots });
      const cover = await page.evaluate((d) => { const i = document.querySelector(d + ' product-model > img'); const r = i?.getBoundingClientRect(); const s = i?.closest('.carousel__slide').getBoundingClientRect(); return i ? { loaded: i.naturalWidth > 0 || i.loading === 'lazy', image: [r.width, r.height].map(Math.round), slide: [s.width, s.height].map(Math.round) } : null; }, D);
      check(`order ${handle}: khung 3D có kích thước`, !!cover && cover.image[0] > 200 && cover.image[1] > 200, cover);
    }
  },

  async same() {
    const show = (file) => spawnSync('git', ['show', `${BASE_REF}:${file}`], { cwd: REPO, encoding: 'utf8' }).stdout.replace(/\r\n/g, '\n');
    const now = (file) => fs.readFileSync(path.join(REPO, file), 'utf8').replace(/\r\n/g, '\n');
    const file = 'sections/quick-view.liquid';
    // tham số ảnh lấy TỪ bản trước, không từ bản đang đo
    const imageCall = show(file).match(/media\.preview_image \| (image_url: width: 960 \| image_tag: .*)/)[1];
    check('same: lời gọi image_tag như bản trước', now(file).includes(imageCall), imageCall);
    const markup = (text) => text.slice(text.indexOf('<div class="quick-view" data-quick-view-content>'), text.indexOf('{% comment %}\n  CSS notes'));
    const outside = (text) => markup(text).replace(/capture carousel_slides[\s\S]*?endcapture/, '');
    check('same: markup ngoài vòng slide như bản trước', markup(show(file)).length > 500 && outside(show(file)) === outside(now(file)), markup(show(file)).length);
    const used = ['snippets/carousel.liquid', 'snippets/product-media-video.liquid', 'snippets/product-price.liquid', 'snippets/variant-options.liquid', 'snippets/product-form.liquid', 'snippets/media-for-color.liquid'];
    check('same: snippet dùng chung không đổi', used.every((f) => show(f).length > 100 && show(f) === now(f)), used.filter((f) => show(f) !== now(f)));
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    for (const handle of (process.env.QV_HANDLES || 'qa-video,strappy-back-midi-dress,qa-ten-sizes').split(',')) {
      const product = await productJs(handle);
      const html = await sectionHtml(handle);
      const from = html.indexOf('aria-live="polite">', html.indexOf('carousel__track')) + 'aria-live="polite">'.length;
      const track = html.slice(from, html.indexOf('</carousel-slider>')).replace(/\r\n/g, '\n'); // xuống dòng của carousel.liquid, file không đổi
      const slides = track.split(/(?=<div class="carousel__slide)/);
      const n = slides.length;
      const wrong = [];
      let types = '';
      slides.forEach((slide, i) => {
        const name = (slide.match(/<img src="[^"?]*\/([^"?/]+)\?/) || [])[1];
        const yt = (slide.match(/embed\/([\w-]+)\?/) || [])[1];
        const media = product.media.find((m) => (m.media_type === 'image' && !/<video|<iframe/.test(slide) && m.src.split('?')[0].endsWith('/' + name)) || (yt && m.external_id === yt) || (m.media_type === 'video' && /<video/.test(slide)));
        if (!media) return wrong.push(['không nhận ra media', slide.slice(0, 200)]);
        types += media.media_type[0];
        const type = media.media_type === 'image' ? '' : ` data-media-type="${media.media_type}"`;
        const opener = `<div class="carousel__slide quick-view__slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}"${type}>`;
        const src = (slide.match(/<img src="([^"]*?)&amp;width=960"/) || [])[1];
        const end = i === n - 1 ? '</div></div>\n' : '</div>';
        if (media.media_type === 'image') {
          const srcset = [320, 480, 720, 960].map((w) => `${src}&amp;width=${w} ${w}w`).join(', ');
          const want = `${opener}<img src="${src}&amp;width=960" alt="${esc(media.alt || product.title)}" srcset="${srcset}" width="480" height="600" loading="${i ? 'lazy' : 'eager'}" sizes="(min-width: 768px) 480px, 100vw" class="quick-view__image">${end}`;
          if (slide !== want) wrong.push({ got: slide, want });
        } else if (!slide.startsWith(opener) || !/^\s*<(video|iframe|div|img)/.test(slide.slice(opener.length)) || /data-media-id=/.test(slide)) wrong.push({ got: slide.slice(0, 260), opener });
      });
      check(`same ${handle}: ${n} slide đúng (ảnh: từng ký tự; video: thẻ mở)`, !wrong.length && !/product-model|data-media-type="model"/.test(html), wrong.length ? wrong.slice(0, 1) : { types });
    }
  },

  async idle() {
    await visit(PRODUCT);
    await open(PRODUCT);
    await showModel(); // slide 3D đang hiện, chưa bấm: tình huống dễ nạp sớm nhất
    await wait(5000);
    const entries = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name));
    const hits = [...new Set([...requests, ...entries].filter((u) => LAZY.test(u)))];
    check('idle: 5 s sau khi mở, chưa bấm: 0 request 3D', hits.length === 0, hits.length ? hits.map(short) : { tổngRequest: requests.length });
    check('idle: bộ đếm có thấy request (đối chứng)', requests.some((u) => /section_id=quick-view/.test(u)) && requests.some((u) => /\/quick-view\.js/.test(u)), null);
    const s = await openModel();
    check('idle đối chứng: bấm thì bộ đếm thấy đủ ba loại', isOpen(s) && [/product-model\.js/, /model-viewer/, /\.glb/].every((re) => requests.some((u) => re.test(u))), [...new Set(requests.filter((u) => LAZY.test(u)).map(short))]);
  },

  async early() {
    for (const [name, delay, k] of [['module trễ 2 s, bấm 1', 2000, 1], ['module trễ 2 s, bấm 3', 2000, 3], ['module nhanh, bấm 3', 0, 3]]) {
      await visit(PRODUCT);
      moduleDelay = delay;
      await open(PRODUCT);
      await showModel();
      await press(k);
      const first = await snap();
      await waitState(['open', 'error']);
      await wait(1000); // khoảng quan sát: trình xem thứ hai nếu có sẽ hiện
      const s = await snap();
      const count = requests.filter((u) => MODULE.test(u)).length;
      check(`early ${name}: một trình xem`, isOpen(s) && count === 1 && (!delay || (first.state === 'loading' && first.viewers === 0)), { ngaySauBấm: first.state, ...s, moduleRequests: count });
      moduleDelay = 0;
    }
    await ways.x();
    await open(PRODUCT);
    await showModel();
    await press(3);
    await waitState(['open', 'error']);
    await wait(1000);
    const s = await snap();
    check('early mở lại, module đã có, bấm 3: một trình xem', isOpen(s), s);
  },

  async rotate() {
    for (const handle of [PRODUCT, 'qa-3d-only']) {
      await visit(handle);
      await open(handle);
      const s = await openModel();
      if (!isOpen(s)) { check(`rotate ${handle}: mở`, false, s); continue; }
      const a = await orbit();
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowUp']) await page.keyboard.press(key);
      await wait(900); // camera quay có quán tính
      const b = await orbit();
      const box = await page.locator(M).first().boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height * 0.55;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 110, y, { steps: 10 });
      await page.mouse.up();
      await wait(900);
      const c = await orbit();
      const end = await snap();
      check(`rotate ${handle}: phím mũi tên xoay ngang và dọc`, Math.abs(a[0] - b[0]) >= MIN_TURN && Math.abs(a[1] - b[1]) >= MIN_TURN / 2, { focus: s.focus, a, b });
      check(`rotate ${handle}: kéo chuột xoay`, Math.abs(b[0] - c[0]) >= MIN_TURN, { b, c });
      check(`rotate ${handle}: slide giữ nguyên, vẫn mở`, isOpen(end) && end.index === s.index, end);
      if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/qv3d-${handle}-${engine}-${widthArg}.png` });
    }
  },

  slide: () => loop('slide'),
  variant: () => loop('variant'),
  x: () => loop('x'),
  backdrop: () => loop('backdrop'),

  async esc() {
    await visit(PRODUCT);
    for (let i = 0; i < ROUNDS; i++) {
      await open(PRODUCT);
      const opened = await openModel();
      if (!isOpen(opened)) { check(`esc vòng ${i + 1}: mở được`, false, opened); return; }
      await page.keyboard.press('Escape');
      await waitState(['none'], 3000);
      await wait(400); // khoảng quan sát: hộp thoại không được đóng theo
      const one = await snap();
      check(`esc vòng ${i + 1}: nhịp 1 chỉ đóng 3D`, one.dialog && one.viewers === 0 && one.state === 'none' && one.focus === 'open button', one);
      if (!one.dialog) continue;
      const again = await openModel();
      check(`esc vòng ${i + 1}: mở lại trong cùng hộp`, isOpen(again), again);
      await page.keyboard.press('Escape');
      await waitState(['none'], 3000);
      await page.keyboard.press('Escape');
      await dialogClosed();
      await settle(page, 'body');
      const two = await snap();
      check(`esc vòng ${i + 1}: nhịp 2 đóng hộp`, !two.dialog && two.viewers === 0 && two.focus === 'quick view link', two);
    }
  },

  async pending() {
    for (const way of ['x', 'slide', 'variant']) {
      const handle = way === 'variant' ? VARIANT_PRODUCT : PRODUCT;
      await visit(handle);
      moduleDelay = 3500;
      await open(handle);
      await showModel();
      await press();
      const before = await snap();
      await ways[way](0).catch((e) => say('INFO', `pending ${way}`, e.message.split('\n')[0]));
      const arrived = await page.waitForFunction(() => customElements.get('product-model'), null, { timeout: 10000 }).then(() => true, () => false);
      await wait(4000); // qua mốc trình xem hiện muộn
      const s = await snap();
      moduleDelay = 0;
      check(`pending ${way}: không có trình xem hiện muộn`, before.state === 'loading' && arrived && s.viewers === 0 && s.state !== 'loading' && s.state !== 'open', { before: before.state, arrived, ...s });
      if (way === 'x') await open(handle);
      const again = await openModel();
      check(`pending ${way}: bấm lại mở được`, isOpen(again), again);
    }
  },

  fail: () => failWith('module', 'viewer', 'glb'),
  'fail-module': () => failWith('module'),
  'fail-viewer': () => failWith('viewer'),
  'fail-glb': () => failWith('glb'),
  'fail-vendors': () => failWith('vendors'),
  'fail-hang': () => failWith('viewerHangs'),
  'fail-hang-glb': () => failWith('glbHangs'),

  // Thêm giỏ THẬT khi câu lỗi đang hiện, rồi dọn giỏ
  async 'fail-add'() {
    await visit(PRODUCT);
    await page.route(/\.glb/, (r) => r.fulfill({ status: 404, body: '' }));
    await open(PRODUCT);
    const s = await openModel();
    const added = page.waitForResponse((r) => /\/cart\/add/.test(r.url()), { timeout: 10000 }).then((r) => r.status(), () => null);
    await page.locator(`${D} .product-form__submit`).click({ timeout: 5000 });
    const status = await added;
    const cart = await (await safeRequest(context.request, 'get', `${QA_BASE}/cart.js`)).json();
    await safeRequest(context.request, 'post', `${QA_BASE}/cart/clear.js`);
    const left = (await (await safeRequest(context.request, 'get', `${QA_BASE}/cart.js`)).json()).item_count;
    check('fail-add: thêm giỏ được khi 3D đang lỗi', s.state === 'error' && status === 200 && cart.items.some((i) => i.handle === PRODUCT), { state: s.state, status, items: cart.items.map((i) => `${i.handle} x${i.quantity}`), sauKhiDọn: left });
  },

  // CLS gồm cả hadRecentInput, font bị chặn. BREAK=shift phải FAIL ở mọi mốc
  async cls() {
    await page.route((u) => /\.(woff2?|ttf|otf)$/.test(u.pathname), (r) => r.abort());
    await visit(PRODUCT);
    await page.evaluate(() => {
      window.__shift = [];
      const keep = (list) => list.getEntries().forEach((e) => window.__shift.push({ v: +e.value.toFixed(5), recent: e.hadRecentInput, who: e.sources.slice(0, 3).map((s) => s.node?.className || s.node?.nodeName) }));
      window.__shiftObserver = new PerformanceObserver(keep);
      window.__shiftObserver.observe({ type: 'layout-shift' });
      window.__shiftFlush = () => { keep({ getEntries: () => window.__shiftObserver.takeRecords() }); return window.__shift.splice(0); };
    });
    await open(PRODUCT);
    await showModel();
    const measure = async (name, act, want) => {
      await page.evaluate(() => window.__shiftFlush()); // bỏ phần trước mốc
      await act();
      await waitState(want);
      await wait(1500); // khoảng quan sát: xê dịch muộn
      const got = await page.evaluate(() => window.__shiftFlush());
      const s = await snap();
      const sum = got.reduce((n, e) => n + e.v, 0);
      check(`cls ${name}: 0`, want.includes(s.state) && sum === 0, { state: s.state, sum: +sum.toFixed(5), shifts: got.slice(0, 4) });
    };
    const blockModule = (r) => r.abort();
    await page.route(MODULE, blockModule);
    await measure('lỗi (module bị chặn)', () => press(), ['error']);
    await page.unroute(MODULE, blockModule);
    const notFound = (r) => r.fulfill({ status: 404, body: '' });
    await page.route(/\.glb/, notFound);
    await measure('lỗi (.glb 404)', async () => { await press(); await waitState(['loading']); }, ['error']);
    await page.unroute(/\.glb/, notFound);
    await measure('mở 3D', () => press(), ['open']);
    await measure('đóng 3D bằng nút', () => page.locator(`${M} [data-model-close]`).first().click(), ['none']);
    await measure('mở 3D lần 2', () => press(), ['open']);
    await measure('đóng 3D bằng Esc', () => page.keyboard.press('Escape'), ['none']);
  },
};

(async () => {
  if (BREAK && !BREAKS[BREAK]) throw new Error('BREAK không có: ' + BREAK);
  ({ browser, context, page } = await openPreview({ path: LISTS[0], browserName: engine, viewport: { width: +widthArg, height: 900 }, noPopup: true }));
  try {
    page.on('request', (r) => requests.push(r.url()));
    page.on('pageerror', (e) => errors.push(`${e.message} @ ${(e.stack || '').split('\n').slice(1, 4).join(' ').trim()}`));
    page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${short(r.url())}`); });
    for (const file of ['quick-view.js', 'product-model.js']) {
      if (file !== 'product-model.js' && !breakOf(file)) continue;
      await page.route((u) => u.pathname.endsWith('/assets/' + file), async (route) => {
        if (file === 'product-model.js' && moduleDelay) await wait(moduleDelay);
        if (!breakOf(file)) return route.continue().catch(() => {});
        const res = await route.fetch();
        return route.fulfill({ response: res, body: applyBreak(await res.text(), file) }).catch(() => {});
      });
    }
    const names = casesArg.split(',');
    const cut = (html) => [html.indexOf('<div class="quick-view__media">'), html.indexOf('<div class="quick-view__info">')];
    if (names.some((n) => n === 'variant' || n === 'pending')) {
      const donor = await (await safeRequest(context.request, 'get', `${QA_BASE}/products/${PRODUCT}?section_id=quick-view`)).text();
      donorMedia = donor.slice(...cut(donor));
      if (!donorMedia.includes('<product-model')) throw new Error('khối ảnh mẫu không có product-model');
    }
    if (donorMedia || breakOf('section')) {
      await page.route((u) => u.searchParams.get('section_id') === 'quick-view', async (route) => {
        const res = await route.fetch();
        let html = await res.text();
        const [from, to] = cut(html);
        if (donorMedia && new URL(route.request().url()).pathname.endsWith('/' + VARIANT_PRODUCT) && from > 0 && to > from) html = html.slice(0, from) + donorMedia + html.slice(to);
        await route.fulfill({ response: res, body: applyBreak(html, 'section') }).catch(() => {});
      });
    }
    for (const name of names) {
      try { await cases[name](); } catch (e) {
        if (/BLOCKED_429|\/password|HTTP \d|Target crashed/.test(e.message)) throw e;
        check(`${name}: chạy trọn ca`, false, e.message.split('\n').slice(0, 3).join(' '));
      }
    }
    // lỗi tính cho theme khi ngăn xếp trỏ vào file của theme; còn lại in riêng
    const isTheme = (t) => /\/cdn\/shop\/t\/\d+\/|\/assets\/[\w-]+\.js/.test(t) && !/web-pixel|wpm|shopifycloud|monorail/i.test(t);
    check('0 pageerror của theme', !errors.some(isTheme), errors.filter(isTheme).slice(0, 4));
    say('INFO', 'pageerror khác', [...new Set(errors.filter((e) => !isTheme(e)))].map((e) => e.slice(0, 200)).slice(0, 5));
    say('INFO', 'phản hồi ≥ 400', [...new Set(bad)].slice(0, 8));
    if (BREAK) {
      const missed = BREAKS[BREAK].map((b) => b[0]).filter((file) => !breakHits[file]);
      if (missed.length) throw new Error(`BREAK ${BREAK} không áp được vào ${missed}`);
      say('INFO', 'BREAK áp', { BREAK, breakHits });
    }
  } finally { await Promise.race([browser.close(), wait(5000)]); } // trang đã sập thì close() có thể treo
  console.log(failures ? `FAILED ${failures}` : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI MÔI TRƯỜNG', e.message); process.exit(2); });
