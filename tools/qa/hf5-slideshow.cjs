/**
 * hf5-slideshow.cjs: PRD-37 vòng 5, Task.S02 (dưới 48em, slideshow đặt Right = cột dọc và vuốt dọc). Trang tĩnh, không mở cửa hàng.
 * CSS, JS và nội dung slide đọc từ THEME_DIR (mặc định: repo này); markup dựng lại theo Liquid; font là font hệ thống.
 * Chạy: [THEME_DIR=<thư mục theme>] [BASE_REV=1958d50a] [QA_SHOTS=<thư mục>] [QA_DUMP=<thư mục>]
 *   node tools/qa/hf5-slideshow.cjs <chromium|chrome|firefox|webkit> [axis,swipe,chain,same,resize,cls,overlap,contrast,a11y,tall,tall-same,wheel-tall,glide-tall,keys-tall,fill,fill-same,fill-auto]
 *   fill = slide cao bằng khung, khung cao hơn cửa sổ (header che 56 px): lăn và phím đọc hết mọi slide, xuống rồi lên;
 *   fill-same = khung không cao hơn cửa sổ: [index, scrollY] như BASE_REV; fill-auto = tự chạy ở khung cao hơn cửa sổ (chỉ giữ slide cao).
 * Task.S03 (dấu theo đúng slide cao hơn khung):tall = slide 1,2 / 1,8 / 3 lần khung, chữ 200 %, tự chạy, bánh xe (vuốt CDP chỉ Chromium);
 *   tall-same = slide không cao hơn khung: chuỗi show() của JS ở THEME_DIR giống JS ở BASE_REV (CSS là của THEME_DIR cả hai lần).
 *   wheel-tall, keys-tall = slide cao 2 lần khung ở 320x256 và 640x400 (thêm lượt giảm chuyển động): lăn / phím đọc hết slide rồi mới đổi;
 *   glide-tall = bấm dấu qua lại slide cao và thường ở 320 px chữ 200 %, đo từng khung hình: không hở, không đè.
 * swipe, chain, cls chỉ đo được ở Chromium (CDP, layout-shift). In FAIL=n; thoát 0 đạt, 1 có FAIL, 2 lỗi môi trường.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const playwright = require('playwright');

const REPO = path.resolve(__dirname, '../..');
const THEME = process.env.THEME_DIR ? path.resolve(process.env.THEME_DIR) : REPO;
const BASE_REV = process.env.BASE_REV || '1958d50a';
const ORIGIN = 'http://qa.static.test';
const [, , engine = 'chromium', caseList = 'axis,swipe,chain,same,resize,cls,overlap,contrast,a11y,tall,tall-same,wheel-tall,glide-tall,keys-tall'] = process.argv;

let failures = 0;
const check = (name, ok, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}`);
};
const info = (text) => console.log(`INFO ${engine} ${text}`);

/* ---------- source: the theme folder, or the revision the change is compared with ---------- */
const current = (file) => fs.readFileSync(path.join(THEME, file), 'utf8');
// Kept once read: git inside a request handler delays the script, and WebKit then misses the first observer report
const revision = new Map();
const baseline = (file) => {
  if (!revision.has(file)) revision.set(file, execFileSync('git', ['-C', REPO, 'show', `${BASE_REV}:${file}`], { encoding: 'utf8', maxBuffer: 1 << 24 }));
  return revision.get(file);
};
const CSS_FILES = [
  'sections/slideshow.liquid',
  'blocks/_slide-video.liquid', 'blocks/header-button.liquid', 'blocks/header-text.liquid',
  'snippets/button.liquid', 'snippets/carousel.liquid', 'snippets/icon.liquid', 'snippets/slide-frame.liquid',
];
const stylesheet = (text) => (text.match(/\{%-? stylesheet -?%\}([\s\S]*?)\{%-? endstylesheet/) || [])[1] || '';
function css(read) {
  const preset = read('snippets/text-style-presets.liquid').split(/\{%- else %\}/).pop().split('{%- endcase')[0].replace(/\{%-? comment[\s\S]*?endcomment -?%\}/g, '');
  const variables = `:root { ${preset}
    --stf-scale-m: 1; --stf-scale-d: 1;
    --stf-ff-body: Arial, sans-serif; --stf-ff-heading: Georgia, serif; --stf-ff-subheading: Consolas, monospace;
    --stf-fw-subheading: 400; --stf-icon-stroke-width: 1px; --stf-button-radius-factor: 1;
    --stf-bh: var(--stf-bh-sm); --stf-button-pad: var(--stf-size-28); --stf-button-icon: var(--stf-size-16); --stf-button-r: var(--stf-radius-xs);
    --stf-button-fs: var(--stf-fs-md, 0.875rem); --stf-button-lh: 1.5; --stf-button-ls: 0; }
    :root { --stf-scheme-text: #111; --stf-scheme-bg: #fff; }
    .color-scheme-2 { --stf-scheme-text: #fff; --stf-scheme-bg: #111; --stf-button-primary-bg: #fff; --stf-button-primary-text: #111; }`;
  return [read('assets/base.css'), variables, ...CSS_FILES.map((file) => stylesheet(read(file)))].join('\n');
}

/* ---------- content of the four test pages ---------- */
const PAGES = ['index.qa-slideshow', 'index.qa-slideshow-video', 'index.qa-slideshow-controls-all', 'index'];
const DEFAULT_TEXT = { subheading: 'Subheading', heading: 'Heading', description: '<p>Short description that supports the heading.</p>' };
function templateShows() {
  const shows = [];
  for (const name of PAGES) {
    // content, not code under test: a draft folder has no QA templates
    const json = JSON.parse(fs.readFileSync(path.join(REPO, 'templates', `${name}.json`), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
    for (const id of json.order) {
      const section = json.sections[id];
      if (section.type !== 'slideshow' || section.disabled) continue;
      const slides = section.block_order.map((key) => section.blocks[key]).filter((block) => !block.disabled).slice(0, 5).map((block) => {
        const slide = { video: block.type === '_slide-video', mpos: block.settings.content_position_mobile || 'middle_center', pos: block.settings.content_position_desktop || 'middle_center', buttons: [] };
        for (const child of Object.values(block.blocks || {})) {
          if (child.type === 'header-text') Object.assign(slide, DEFAULT_TEXT, child.settings);
          if (child.type === 'header-button') slide.buttons = Object.values(child.blocks || {}).map((button) => button.settings.label || 'Button');
        }
        return slide;
      });
      const settings = section.settings || {};
      shows.push({ name: `${name}#${id}`, slides, size: settings.image_size || 'fit_screen', pos: settings.controls_position || 'end', autoplay: settings.autoplay !== false });
    }
  }
  return shows;
}
const simple = (count, extra = {}) => ({
  name: `${count} slide`, size: 'fit_screen', pos: 'end', autoplay: true,
  slides: Array.from({ length: count }, (_, i) => ({ heading: `Slide ${i + 1}`, subheading: 'New', description: '<p>Short description.</p>', buttons: ['Shop'], mpos: 'middle_center', pos: 'middle_center', video: false })),
  ...extra,
});

/* ---------- markup, as the Liquid prints it ---------- */
const svg = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor"/></svg>';
const icon = `<span class="icon">${svg}</span>`;
const PHOTO = {
  photo: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='1000'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%23e8d8c8'/%3E%3Cstop offset='1' stop-color='%23203040'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='1000' fill='url(%23g)'/%3E%3C/svg%3E",
  white: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='%23fff'/%3E%3C/svg%3E",
  black: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='%23000'/%3E%3C/svg%3E",
};
function carousel(id, show, slidesHtml) {
  const count = show.slides.length;
  const controls = count > 1;
  const minimal = controls && !show.variant;
  const auto = controls && show.autoplay;
  const variant = show.variant || 'hero';
  const thumb = (i) => (show.thumbs ? `<img class="carousel__thumb" src="${PHOTO.photo}" width="58" height="72" alt="" data-i="${i}">` : '');
  const dots = show.noDots || variant === 'bar' ? '' : `<div class="carousel__dots">${show.slides.map((_, i) => `<button type="button" class="carousel__dot${show.thumbs ? ' carousel__dot--thumb' : ''}" aria-controls="${id}-track" aria-label="Go to slide ${i + 1}" aria-current="${i === 0}">${thumb(i)}</button>`).join('')}</div>`;
  const pause = auto ? `<button type="button" class="carousel__button carousel__pause" aria-label="Pause slideshow">${icon}${icon}</button>` : '';
  return `<carousel-slider id="${id}" class="carousel carousel--${variant}${variant === 'hero' ? ` carousel--controls-${show.pos}` : ''}${minimal && show.pos !== 'sides' && !show.plain ? ' carousel--controls-minimal' : ''}" role="region"${controls ? ' aria-roledescription="carousel" data-label-slide="[i] of N" data-glide' : ''} aria-label="Slideshow"${auto ? ` data-autoplay data-interval="10000"${minimal ? ' data-progress' : ''} data-label-pause="Pause slideshow" data-label-play="Play slideshow"` : ''}>
${controls ? `<div class="carousel__controls"><button type="button" class="carousel__button carousel__prev" aria-controls="${id}-track" aria-label="Previous slide">${icon}</button>${dots}${pause}<button type="button" class="carousel__button carousel__next" aria-controls="${id}-track" aria-label="Next slide">${icon}</button></div><div class="visually-hidden" role="status" data-carousel-status></div>` : ''}
<div class="carousel__track" id="${id}-track" role="group" aria-label="Slideshow"${controls ? ' tabindex="0"' : ''} aria-live="off">${slidesHtml}</div></carousel-slider>`;
}
function slideshow(show, k, { photo = 'photo', allVideo = false, overlay } = {}) {
  const count = show.slides.length;
  const slides = show.slides.map((slide, i) => {
    const video = allVideo || slide.video;
    const text = slide.subheading || slide.heading || slide.description ? `<div class="header-text header-text--align-inherit header-text--gap-md">${slide.subheading ? `<p class="header-text__subheading">${slide.subheading}</p>` : ''}${slide.heading ? `<h2 class="header-text__heading heading-5xl">${slide.heading}</h2>` : ''}${slide.description ? `<div class="header-text__description body-base">${slide.description}</div>` : ''}</div>` : '';
    const buttons = slide.buttons.length ? `<div class="header-buttons header-buttons--align-inherit header-buttons--gap-md">${slide.buttons.map((label) => `<a class="button button--solid" href="#b"><span class="button__label">${label}</span></a>`).join('')}</div>` : '';
    return `<div class="shopify-block"><div class="carousel__slide slide slide--b${k}-${i} slide--w-md color-scheme-2" data-pos="${slide.pos}" data-mpos="${slide.mpos}"${count > 1 ? ` role="group" aria-roledescription="slide" aria-label="${i + 1} of ${count}"` : ''}>
<div class="slide__media"><a class="slide__link" href="#s" aria-label="Go to slide ${i + 1} link"><picture class="slide__picture"><img class="slide__image" src="${PHOTO[photo]}" alt=""></picture>${video ? '<slide-video class="slide__video"><video class="slide__video-element" muted playsinline aria-hidden="true" tabindex="-1"></video></slide-video>' : ''}</a>${video ? `<button type="button" class="slide__video-toggle" aria-label="Pause video">${icon}${icon}</button>` : ''}</div>
<div class="slide__overlay"${overlay === undefined ? '' : ` style="--stf-slide-overlay-opacity:${overlay}%"`}></div><div class="slide__content">${text}${buttons}</div></div></div>`;
  }).join('');
  return `<div class="shopify-section"><div class="slideshow slideshow--${show.size}">${carousel(`Slideshow-${k}`, show, slides)}</div></div>`;
}
const document_ = (body, styles) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>hf5</title><style>${styles}</style><script src="/assets/carousel-slider.js" type="module"></script></head><body>${body}</body></html>`;

/* ---------- harness ---------- */
let browser;
async function open(html, { width = 375, height = 812, touch = false, read = current, forced, scriptDelay = 0, observe = false, init } = {}) {
  const mobile = touch && engine !== 'firefox';
  const context = await browser.newContext({ viewport: { width, height }, ...(mobile ? { isMobile: true, hasTouch: true } : {}), ...(forced ? { forcedColors: 'active' } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  if (init) await page.addInitScript(init);
  if (observe) {
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => { window.shift += entry.value; })).observe({ type: 'layout-shift', buffered: true });
    });
  }
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/assets/carousel-slider.js') {
      if (scriptDelay) await new Promise((resolve) => setTimeout(resolve, scriptDelay));
      return route.fulfill({ contentType: 'text/javascript', body: read('assets/carousel-slider.js') });
    }
    if (url.origin === ORIGIN && url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
    return route.abort();
  });
  await page.goto(ORIGIN + '/', { waitUntil: 'load' });
  if (html.includes('<carousel-slider')) await page.waitForFunction(() => !!customElements.get('carousel-slider'));
  return { context, page, errors, close: () => context.close() };
}
const wait = (page, ms) => page.waitForTimeout(ms);
const textSize = (page, size) => page.evaluate((value) => { document.documentElement.style.fontSize = value; }, size === 100 ? '' : `${size}%`);
const still = (page) => page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });

/* ---------- Task.S03 ---------- */
// Runs before the page: records every show() call, and drives the track like a finger (snap off, small steps, snap back)
function s03Init() {
  window.calls = [];
  window.step = 0;
  const define = customElements.define.bind(customElements);
  customElements.define = (name, type, options) => {
    if (name === 'carousel-slider') {
      const show = type.prototype.show;
      type.prototype.show = function (index, isAuto) {
        window.calls.push([window.step, index, !!isAuto]);
        return show.call(this, index, isAuto);
      };
    }
    define(name, type, options);
  };
  const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))));
  const parts = () => {
    const root = document.querySelector('carousel-slider');
    const track = root.querySelector('.carousel__track');
    const vertical = getComputedStyle(track).scrollSnapType.startsWith('y');
    return { root, track, vertical, slides: [...track.querySelectorAll('.carousel__slide')] };
  };
  // at: 0 = start of the slide, 1 = its end (only differs for a slide taller than the frame)
  window.drag = async (to, at = 0, steps = 24) => {
    const { track, vertical, slides } = parts();
    const side = vertical ? 'top' : 'left';
    const scroll = vertical ? 'scrollTop' : 'scrollLeft';
    const from = track[scroll];
    const box = slides[to].getBoundingClientRect();
    const extra = vertical ? Math.max(0, box.height - track.clientHeight) : 0;
    const target = from + box[side] - track.getBoundingClientRect()[side] + extra * at;
    track.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    track.style.scrollSnapType = 'none';
    for (let i = 1; i <= steps; i += 1) {
      window.step += 1;
      track.scrollTo({ [side]: from + ((target - from) * i) / steps, behavior: 'instant' });
      await frames();
    }
    track.style.scrollSnapType = '';
    await frames();
    await new Promise((resolve) => setTimeout(resolve, 120));
  };
  // dot = the current mark, index = the element's own, seen = the slide covering the largest part of the frame
  window.state = () => {
    const { root, track, vertical, slides } = parts();
    const frame = track.getBoundingClientRect();
    const covered = slides.map((slide) => {
      const r = slide.getBoundingClientRect();
      return vertical ? Math.min(r.bottom, frame.bottom) - Math.max(r.top, frame.top) : Math.min(r.right, frame.right) - Math.max(r.left, frame.left);
    });
    const dots = [...root.querySelectorAll('.carousel__dot')];
    return { dot: dots.length ? dots.findIndex((d) => d.getAttribute('aria-current') === 'true') : root.index, index: root.index, seen: covered.indexOf(Math.max(...covered)) };
  };
  window.listen = () => {
    const status = document.querySelector('[data-carousel-status]');
    window.said = [];
    new MutationObserver(() => window.said.push(status.textContent)).observe(status, { childList: true, characterData: true, subtree: true });
  };
}
const RATIOS = [1, 1.2, 1.8, 3, 1.2];
const tallCss = () => RATIOS.map((k, i) => `.slide.slide--b0-${i} { min-block-size: ${k * 100}% !important; }`).join('');
const click = (page, selector, nth = 0) => page.evaluate(({ selector, nth }) => document.querySelectorAll(selector)[nth].click(), { selector, nth });
const state = (page) => page.evaluate(() => window.state());

async function tallPage({ width = 375, interval, touch = false } = {}) {
  let html = document_(slideshow(simple(RATIOS.length), 0), css(current) + tallCss());
  if (interval) html = html.replace('data-interval="10000"', `data-interval="${interval}"`);
  const t = await open(html, { width, touch, init: s03Init });
  await wait(t.page, 300);
  await click(t.page, '.carousel__pause');
  await t.page.evaluate(() => window.listen());
  return t;
}

// One move, then: mark, index and the most visible slide are the expected one, and the live region said it once
async function move(page, to, act, problems, label) {
  await page.evaluate(() => { window.said.length = 0; });
  const before = (await state(page)).index;
  await act();
  const now = await state(page);
  const said = await page.evaluate(() => window.said.slice());
  const expected = before === to ? [] : [`${to + 1} of N`]; // data-label-slide of the static markup
  if (now.dot !== to || now.index !== to || now.seen !== to || said.join('|') !== expected.join('|')) problems.push({ label, to, ...now, said });
}

async function tallMoves() {
  const t = await tallPage();
  const { page } = t;
  const heights = await page.evaluate(() => { const h = document.querySelector('.carousel__track').clientHeight; return [...document.querySelectorAll('.carousel__slide')].map((s) => Math.round((s.getBoundingClientRect().height / h) * 100) / 100); });
  check('N1 tall 375: slide heights in frames', heights.join() === RATIOS.join(), heights);
  const groups = {
    'drag forward': [[1, 0], [2, 0], [3, 0], [4, 0]],
    'drag back': [[3, 1], [2, 1], [1, 1], [0, 0]],
    'drag inside tall slides': [[1, 0], [1, 1], [2, 0], [2, 0.5], [2, 1], [3, 0], [3, 0.5], [3, 1], [3, 0.5], [2, 1]],
  };
  for (const [name, steps] of Object.entries(groups)) {
    const problems = [];
    for (const [to, at] of steps) await move(page, to, () => page.evaluate(([a, b]) => window.drag(a, b), [to, at]), problems, `${to + 1}@${at}`);
    check(`N1 tall 375 ${name}: mark = index = most visible, said once`, !problems.length, problems.length ? [problems.length, ...problems.slice(0, 3)] : undefined);
  }
  const problems = [];
  for (const to of [0, 3, 1, 2, 4, 3, 0]) await move(page, to, async () => { await click(page, '.carousel__dot', to); await wait(page, 1300); }, problems, `dot ${to + 1}`);
  check('N1 tall 375 marks clicked: mark = index = most visible, said once', !problems.length && !t.errors.length, problems.length ? [problems.length, ...problems.slice(0, 3)] : undefined);
  await t.close();
}

async function tallSwipe() {
  if (!['chromium', 'chrome'].includes(engine)) return info('CHƯA KIỂM tall swipe: chạm CDP chỉ có ở Chromium (đã đo bằng kéo từng bước)');
  const t = await tallPage({ touch: true });
  const { page } = t;
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (dy) => {
    const at = (i) => [{ x: 130, y: (dy < 0 ? 650 : 200) + (dy * i) / 12 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
    for (let i = 1; i <= 12; i += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) });
      await wait(page, 16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(page, 1500);
  };
  for (const [name, dy, end] of [['up', -430, RATIOS.length - 1], ['down', 430, 0]]) {
    const trail = [];
    for (let i = 0; i < 24; i += 1) {
      await swipe(dy);
      trail.push(await state(page));
      if (trail[trail.length - 1].seen === end) break;
    }
    const said = await page.evaluate(() => window.said.splice(0));
    const bad = trail.filter((s) => s.dot !== s.seen || s.index !== s.seen);
    check(`N1 tall 375 swipe ${name}: mark = index = most visible, each slide said once`, !bad.length && trail[trail.length - 1].seen === end && said.length === RATIOS.length - 1 && new Set(said).size === said.length, { swipes: trail.length, bad: bad.slice(0, 3), said });
  }
  await t.close();
}

async function tallAutoplay() {
  const t = await tallPage({ interval: 2500 });
  const { page } = t;
  await page.evaluate(async () => { await window.drag(1); await window.drag(2); await window.drag(3); await window.drag(3, 0.5); });
  const reading = await state(page);
  const top = () => page.evaluate(() => document.querySelector('.carousel__track').scrollTop);
  const stopped = await top();
  await wait(page, 3000);
  check('N3 tall paused: nothing moves while reading slide 4', (await top()) === stopped && (await state(page)).index === 3, { reading });
  await page.evaluate(() => { window.calls.length = 0; });
  await click(page, '.carousel__pause');
  await wait(page, 1500);
  const early = { moved: (await top()) - stopped, ...(await state(page)) };
  await wait(page, 2000);
  const after = await state(page);
  const calls = await page.evaluate(() => [...new Set(window.calls.map((c) => c[1]))]);
  check('N3 tall autoplay, reading mid slide 4: no jump before the interval, then slide 5', early.moved === 0 && calls.join() === '4' && after.index === 4 && after.dot === 4 && after.seen === 4, { early, after, calls });
  await t.close();
}

async function tallWheel() {
  const t = await tallPage({ width: 1024 });
  const { page } = t;
  await page.mouse.move(400, 400);
  await page.evaluate(async () => { await window.drag(1); await window.drag(2); await window.drag(3); });
  const trail = [await state(page)];
  for (const dy of [100, -100, -100]) {
    await page.mouse.wheel(0, dy);
    await wait(page, 1400);
    trail.push(await state(page));
  }
  // Slide 4 is 3 frames high: since N4 a notch down and one back up only read it, the next one up leaves from its start
  check('N3 tall wheel 1024: a tall slide is read, not jumped over; mark = index = most visible', trail.map((s) => s.seen).join() === '3,3,3,2' && trail.every((s) => s.dot === s.seen && s.index === s.seen), trail);
  await t.close();
}

// Real content: the tallest slides the templates give at 200 % text on a small phone
async function tallText() {
  let worst = { k: 0 };
  const shows = [...templateShows().filter((show) => show.slides.length > 1), simple(5)];
  for (const show of shows) {
    for (const size of ['fit_screen', 'medium', 'small', 'adapt']) {
      const html = document_(slideshow({ ...show, pos: 'end', size }, 0), css(current));
      const t = await open(html, { width: 320, height: 600, init: s03Init });
      await textSize(t.page, 200);
      await wait(t.page, 200);
      const k = await t.page.evaluate(() => { const h = document.querySelector('.carousel__track').clientHeight; return Math.max(...[...document.querySelectorAll('.carousel__slide')].map((s) => s.getBoundingClientRect().height / h)); });
      await t.close();
      if (k > worst.k) worst = { k, html, name: `${show.name} ${size}`, count: show.slides.length };
    }
  }
  const t = await open(worst.html, { width: 320, height: 600, init: s03Init });
  await textSize(t.page, 200);
  await wait(t.page, 300);
  if (await t.page.locator('.carousel__pause').count()) await click(t.page, '.carousel__pause');
  const problems = [];
  const order = [...Array(worst.count).keys()];
  for (const [to, at] of [...order.slice(1).map((i) => [i, 0]), ...order.slice(0, -1).reverse().map((i) => [i, 1])]) {
    await t.page.evaluate(([a, b]) => window.drag(a, b), [to, at]);
    const now = await state(t.page);
    if (now.dot !== to || now.index !== to || now.seen !== to) problems.push({ to, ...now });
  }
  check(`N1 tall text 200% 320x600: tallest slide ${Math.round(worst.k * 100) / 100} frames (${worst.name}), drag forward and back`, !problems.length, problems.length ? problems.slice(0, 4) : undefined);
  await t.close();
}

// Same page, two scripts: every show() call with the drag step it happened in, and where the carousel rests
async function sequence(html, width, read) {
  const t = await open(html, { width, read, init: s03Init });
  const { page } = t;
  await still(page);
  await wait(page, 350);
  if (await page.locator('.carousel__pause').count()) await click(page, '.carousel__pause');
  const rest = [await state(page)];
  for (const to of [1, 2, 3, 2, 1, 0]) {
    await page.evaluate((n) => window.drag(n), to);
    rest.push(await state(page));
  }
  for (const selector of ['.carousel__next', '.carousel__next', '.carousel__prev', '.carousel__prev', '.carousel__prev']) {
    await click(page, selector);
    await wait(page, 1250);
    rest.push(await state(page));
  }
  for (const to of [2, 0]) {
    await page.evaluate((n) => document.querySelector('carousel-slider').go(n, 'instant'), to);
    await wait(page, 250);
    rest.push(await state(page));
  }
  const calls = await page.evaluate(() => window.calls);
  const errors = t.errors.slice();
  await t.close();
  return { calls, rest, errors };
}

/* ---------- Task.S03 N4, N5, N6: a slide taller than the frame is read before the next one ---------- */
const READ_RATIOS = [1, 2, 1, 2];
const VIEWS = [{ width: 320, height: 256 }, { width: 640, height: 400 }, { width: 640, height: 400, reduce: true }];
const viewName = (v) => `${v.width}x${v.height}${v.reduce ? ' reduced-motion' : ''}`;

async function readingPage({ width, height, reduce }) {
  const show = simple(READ_RATIOS.length, { autoplay: false });
  const styles = css(current) + READ_RATIOS.map((k, i) => `.slide.slide--b0-${i} { min-block-size: ${k * 100}% !important; }`).join('');
  const body = `<div style="height:600px"></div>${slideshow(show, 0)}<div style="height:2000px"></div>`;
  const t = await open(document_(body, styles), { width, height, init: s03Init });
  if (reduce) await t.page.emulateMedia({ reducedMotion: 'reduce' });
  await wait(t.page, 300);
  await t.page.evaluate(() => {
    window.listen();
    const track = document.querySelector('.carousel__track');
    scrollBy(0, track.getBoundingClientRect().top);
    track.focus({ preventScroll: true });
  });
  return t;
}

// What of each slide is on screen now (frame and window), in px of that slide
const look = (page) => page.evaluate(() => {
  const root = document.querySelector('carousel-slider');
  const track = root.querySelector('.carousel__track');
  const frame = track.getBoundingClientRect();
  const top = Math.max(frame.top, 0);
  const bottom = Math.min(frame.bottom, innerHeight);
  const slides = [...track.querySelectorAll('.carousel__slide')].map((slide) => {
    const r = slide.getBoundingClientRect();
    const button = slide.querySelector('.button').getBoundingClientRect();
    return { from: Math.max(top, r.top) - r.top, to: Math.min(bottom, r.bottom) - r.top, height: r.height, button: button.top >= top - 1 && button.bottom <= bottom + 1 };
  });
  return { index: root.index, y: scrollY, at: track.scrollTop, frame: track.clientHeight, isOver: track.clientHeight > innerHeight + 1, slides, focus: document.activeElement === document.body ? 'body' : document.activeElement.className, said: (window.said || []).slice() };
});

// Px of slide i never on screen at rest in the given looks
function unread(looks, i) {
  const spans = looks.map((l) => l.slides[i]).filter((s) => s.to > s.from).sort((a, b) => a.from - b.from);
  let end = 0;
  let missed = 0;
  for (const span of spans) {
    missed += Math.max(0, span.from - end);
    end = Math.max(end, span.to);
  }
  return Math.round(missed + Math.max(0, looks[0].slides[i].height - end));
}

// Repeats one input until done(); every rest position is recorded
async function travel(page, input, done, limit = 30) {
  const looks = [await look(page)];
  while (looks.length <= limit && !done(looks)) {
    await input();
    await wait(page, 800);
    looks.push(await look(page));
  }
  return looks;
}

// One direction over the whole carousel: order of slides, nothing of a tall slide skipped, one input per plain slide
function judge(name, looks, order, errors) {
  const visits = [];
  for (const l of looks) {
    if (visits.length && visits[visits.length - 1][0].index === l.index) visits[visits.length - 1].push(l);
    else visits.push([l]);
  }
  const seen = visits.map((v) => v[0].index);
  // a frame taller than the window: every slide is read in parts, the plain ones too
  const { isOver } = looks[0];
  const tall = visits.filter((v) => isOver || READ_RATIOS[v[0].index] > 1).map((v) => ({ slide: v[0].index + 1, unread: unread(v, v[0].index), button: v.some((l) => l.slides[l.index].button), inputs: v.length }));
  const plain = visits.slice(1, -1).filter((v) => READ_RATIOS[v[0].index] === 1).map((v) => v.length);
  check(`${name}: slides in order, those not seen at once read whole with the button before leaving`, seen.join() === order.join() && tall.every((v) => v.unread <= 2 && v.button), { seen: seen.join(), tall, inputs: looks.length - 1 });
  if (!isOver) check(`${name}: one input, one plain slide`, plain.length > 0 && plain.every((n) => n === 1), plain);
  const said = looks[looks.length - 1].said.slice(looks[0].said.length);
  check(`${name}: focus kept, each slide said once, no error`, looks.every((l) => l.focus !== 'body') && said.join('|') === order.slice(1).map((i) => `${i + 1} of N`).join('|') && !errors.length, { said, errors });
}

const overTrack = async (page) => {
  const at = await page.evaluate(() => { const r = document.querySelector('.carousel__track').getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2 }; });
  await page.mouse.move(at.x, at.y);
};

async function wheelRead(view) {
  const t = await readingPage(view);
  const { page } = t;
  const name = `N4 wheel ${viewName(view)}`;
  const wheel = (dy) => async () => { await overTrack(page); await page.mouse.wheel(0, dy); };
  const last = READ_RATIOS.length - 1;
  const top = (looks) => looks[looks.length - 1];
  const movedOn = (sign, end) => (looks) => looks.length > 1 && top(looks).index === end && sign * (top(looks).y - looks[looks.length - 2].y) >= 50;
  const readLast = (looks) => top(looks).index === last && unread(looks.filter((l) => l.index === last), last) <= 2;
  judge(`${name} down`, await travel(page, wheel(100), readLast), [0, 1, 2, 3], t.errors);
  const past = await travel(page, wheel(100), movedOn(1, last), 4);
  check(`${name} past the last slide: the page goes on`, movedOn(1, last)(past), past.map((l) => l.y));
  // the page back to the last slide (its track is still at the end) before the way up is recorded
  await page.evaluate(() => scrollBy({ top: document.querySelector('.carousel__track').getBoundingClientRect().bottom - innerHeight, behavior: 'instant' }));
  await wait(page, 300);
  const readFirst = (looks) => top(looks).index === 0 && top(looks).slides[0].from <= 1;
  judge(`${name} up`, await travel(page, wheel(-100), readFirst), [3, 2, 1, 0], t.errors);
  const before = await travel(page, wheel(-100), movedOn(-1, 0), 4);
  check(`${name} before the first slide: the page goes on`, movedOn(-1, 0)(before), before.map((l) => l.y));
  await t.close();
}

// Long gestures from the start of tall slide 2: notches without a pause, then fading trackpad deltas
async function wheelGestures(view) {
  const momentum = Array.from({ length: 60 }, (_, i) => Math.max(2, Math.round(120 * 0.93 ** i)));
  const inputs = [
    ['12 notches', 1, Array(12).fill(100), 40, [1]],
    ['30 notches', 1, Array(30).fill(100), 50, [1, 2]],
    ['trackpad momentum', 1, momentum, 16, [1]],
    ['trackpad momentum from slide 1', 0, momentum, 16, [1]],
  ];
  for (const [label, start, deltas, gap, allowed] of inputs) {
    const t = await readingPage(view);
    await t.page.evaluate((n) => document.querySelector('carousel-slider').go(n, 'instant'), start);
    await wait(t.page, 1300);
    await overTrack(t.page);
    const begin = await look(t.page);
    for (const dy of deltas) {
      await t.page.mouse.wheel(0, dy);
      await wait(t.page, gap);
    }
    await wait(t.page, 1200);
    const end = await look(t.page);
    // plain slide 1 of a frame taller than the window: the gesture reads it (the page moves) and stops at its end
    const staysOnFirst = start === 0 && begin.isOver;
    const atStart = start !== 0 || staysOnFirst || end.slides[1].from <= 2;
    // a handler that swallows every wheel event would also "not skip": the track (or that page) has to have moved
    const scrolled = end.at - begin.at + (staysOnFirst ? end.y - begin.y : 0);
    check(`N4 ${viewName(view)} one gesture (${label}): the content scrolls, the next slide is not skipped`, scrolled >= 40 && (staysOnFirst ? [0] : allowed).includes(end.index) && atStart && end.focus !== 'body', { index: end.index, scrolled, from: end.slides[end.index].from });
    await t.close();
  }
}

async function keysRead(view) {
  const t = await readingPage(view);
  const { page } = t;
  const name = `N6 keys ${viewName(view)}`;
  const press = (key) => () => page.keyboard.press(key);
  const last = READ_RATIOS.length - 1;
  const top = (looks) => looks[looks.length - 1];
  const readLast = (looks) => top(looks).index === last && unread(looks.filter((l) => l.index === last), last) <= 2;
  judge(`${name} ArrowDown`, await travel(page, press('ArrowDown'), readLast, 60), [0, 1, 2, 3], t.errors);
  const pageMove = async (key, sign) => {
    const before = await look(page);
    await page.keyboard.press(key);
    await wait(page, 700);
    const after = await look(page);
    check(`${name} ${key === ' ' ? 'Space' : key} at the ${sign > 0 ? 'end' : 'start'} of the track: the page moves`, sign * (after.y - before.y) >= 50 && after.index === before.index, { moved: after.y - before.y, index: after.index });
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), before.y);
    await wait(page, 300);
  };
  await pageMove('PageDown', 1);
  await pageMove(' ', 1);
  const readFirst = (looks) => top(looks).index === 0 && top(looks).slides[0].from <= 1;
  judge(`${name} ArrowUp`, await travel(page, press('ArrowUp'), readFirst, 60), [3, 2, 1, 0], t.errors);
  await pageMove('PageUp', -1);
  await page.evaluate(() => document.querySelector('carousel-slider').go(1, 'instant'));
  await wait(page, 1300);
  for (const [selector, label] of [['.carousel__dot', 'a mark'], ['.carousel__prev', 'a button']]) {
    const can = await page.evaluate((q) => { const e = document.querySelector(q); e.focus({ preventScroll: true }); return document.activeElement === e; }, selector);
    if (!can) continue; // previous/next are hidden below 48em
    await page.keyboard.press('ArrowDown');
    await wait(page, 1000);
    const now = await look(page);
    check(`${name} ArrowDown on ${label}, on a tall slide: one step as before`, now.index === 2, { index: now.index });
    await page.evaluate(() => document.querySelector('carousel-slider').go(1, 'instant'));
    await wait(page, 1300);
  }
  await t.close();
}

// Every frame of one move: px of the track not covered by a slide, px covered by two
async function frames(page, act) {
  await page.evaluate(() => {
    const root = document.querySelector('carousel-slider');
    const track = root.querySelector('.carousel__track');
    window.worst = { gap: 0, overlap: 0, gliding: 0 };
    const until = performance.now() + 1100;
    const sample = () => {
      const frame = track.getBoundingClientRect();
      const spans = [...track.querySelectorAll('.carousel__slide')].map((s) => s.getBoundingClientRect())
        .map((r) => [Math.max(r.top, frame.top), Math.min(r.bottom, frame.bottom)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
      let end = frame.top;
      for (const [a, b] of spans) {
        window.worst.gap = Math.max(window.worst.gap, a - end);
        window.worst.overlap = Math.max(window.worst.overlap, Math.min(end, b) - a);
        end = Math.max(end, b);
      }
      window.worst.gap = Math.max(window.worst.gap, frame.bottom - end);
      if (root.hasAttribute('data-sliding')) window.worst.gliding += 1;
      if (performance.now() < until) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await act();
  await wait(page, 1300);
  return page.evaluate(() => window.worst);
}

async function glideTall() {
  const t = await readingPage({ width: 320, height: 600 });
  const { page } = t;
  await textSize(page, 200);
  await wait(page, 400);
  await page.evaluate(() => scrollBy(0, document.querySelector('.carousel__track').getBoundingClientRect().top));
  // [from, share of the tall part of "from" already scrolled, to]
  const moves = [[0, 0, 1], [1, 0, 0], [1, 0.5, 0], [1, 0.5, 2], [1, 1, 2], [2, 0, 1], [2, 0, 3], [3, 0.5, 2], [3, 1, 0], [0, 0, 3], [1, 0.5, 3], [3, 0.5, 1]];
  for (const [from, at, to] of moves) {
    await page.evaluate(([n, share]) => {
      const root = document.querySelector('carousel-slider');
      root.go(n, 'instant');
      const track = root.querySelector('.carousel__track');
      track.scrollBy({ top: (root.slides[n].getBoundingClientRect().height - track.clientHeight) * share, behavior: 'instant' });
    }, [from, at]);
    await wait(page, 1300);
    const worst = await frames(page, () => click(page, '.carousel__dot', to));
    const now = await look(page);
    check(`N5 glide 320 text 200% slide ${from + 1}@${at} -> ${to + 1}: no gap, no overlap over 1px`, worst.gliding > 5 && worst.gap <= 1 && worst.overlap <= 1 && now.index === to && now.focus !== 'body', { ...worst, index: now.index });
  }
  await page.evaluate(() => { const root = document.querySelector('carousel-slider'); root.go(2, 'instant'); root.track.focus({ preventScroll: true }); });
  await wait(page, 1300);
  const back = await frames(page, () => page.keyboard.press('ArrowUp'));
  const end = await look(page);
  check('N5 glide 320 text 200% ArrowUp from slide 3 to the end of tall slide 2', back.gliding > 5 && back.gap <= 1 && back.overlap <= 1 && end.index === 1 && end.slides[1].height - end.slides[1].to <= 2, { ...back, index: end.index });
  check('N5 glide 320 text 200%: no error', !t.errors.length, t.errors);
  await t.close();
}

/* ---------- Task.S03, after code review (29-12): run after the case of the same name, see EXTRA ---------- */
// SF1: a tall slide scrolled by hand is not taken away by autoplay (interval 5 s), until another slide or Play
async function holdByHand(mode, to) {
  let html = document_(`<div style="height:120px"></div>${slideshow(simple(RATIOS.length), 0)}<div style="height:900px"></div>`, css(current) + tallCss());
  html = html.replace('data-interval="10000"', 'data-interval="5000"');
  const t = await open(html, { width: 375, touch: mode === 'touch', init: s03Init });
  const { page } = t;
  const cdp = mode === 'touch' ? await page.context().newCDPSession(page) : null;
  // half a slide or so of scrolling inside the current one; the mouse leaves at once, so hover does not hold the timer
  const scrollByHand = async (dy) => {
    if (cdp) {
      const at = (i) => [{ x: 130, y: 600 - (dy * i) / 12 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (let i = 1; i <= 12; i += 1) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) });
        await wait(page, 40);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(130, 500);
      await page.mouse.wheel(0, dy);
      await wait(page, 300);
      await page.mouse.move(5, 5);
    }
    await wait(page, 1200);
  };
  const read = () => page.evaluate(() => {
    const root = document.querySelector('carousel-slider');
    return { index: root.index, at: Math.round(root.querySelector('.carousel__track').scrollTop), running: root.hasAttribute('data-running'), label: root.querySelector('.carousel__pause').getAttribute('aria-label'), said: window.said.length };
  });
  await page.evaluate((n) => { window.listen(); document.querySelector('carousel-slider').go(n, 'instant'); }, to);
  await wait(page, 600);
  const name = `SF1 hold (${mode}) slide ${to + 1}, ${RATIOS[to]} frames`;
  await scrollByHand(200);
  const before = await read();
  await wait(page, 12000);
  const after = await read();
  check(`${name}: 12 s later same slide, same place, shown as stopped, nothing more said`, after.index === to && after.at === before.at && !after.running && after.label === 'Play slideshow' && after.said === before.said, { before, after });
  await click(page, '.carousel__pause');
  await page.evaluate(() => document.activeElement.blur());
  const played = await read();
  await wait(page, 6200);
  const moved = await read();
  check(`${name}: Play runs it again`, played.running && moved.index === to + 1, { played, moved });
  await page.evaluate((n) => document.querySelector('carousel-slider').go(n, 'instant'), to);
  await wait(page, 600);
  await scrollByHand(150);
  await page.evaluate(() => window.drag(0));
  await wait(page, 6500);
  const left = await read();
  check(`${name}: held, then swiped to a plain slide: autoplay goes on`, left.index === 1 && left.running, left);
  await page.evaluate((n) => document.querySelector('carousel-slider').go(n, 'instant'), to);
  await wait(page, 6500);
  const untouched = await read();
  check(`${name}: not touched: autoplay as before`, untouched.index === to + 1 && !t.errors.length, { ...untouched, errors: t.errors });
  await t.close();
}

async function tallHold() {
  const modes = ['chromium', 'chrome'].includes(engine) ? ['touch', 'wheel'] : ['wheel'];
  for (const mode of modes) for (const to of [2, 3]) await holdByHand(mode, to);
}

// SF2 (static): a header that always covers the top 56px (worst case of the sticky one): nothing is read only under it
async function underHeader() {
  const t = await readingPage({ width: 320, height: 256 });
  const { page } = t;
  await page.addStyleTag({ content: ':root { scroll-padding-top: 56px; } body::after { content: ""; position: fixed; inset: 0 0 auto; height: 56px; background: #fff; z-index: 9; }' });
  await page.evaluate(() => scrollBy(0, document.querySelector('.carousel__track').getBoundingClientRect().top - 56));
  const see = () => page.evaluate(() => {
    const track = document.querySelector('.carousel__track');
    const frame = track.getBoundingClientRect();
    const index = document.querySelector('carousel-slider').index;
    const r = track.querySelectorAll('.carousel__slide')[index].getBoundingClientRect();
    return { index, from: Math.max(frame.top, 56, r.top) - r.top, to: Math.min(frame.bottom, innerHeight, r.bottom) - r.top, height: r.height };
  });
  for (const [way, dy] of [['down', 100], ['up', -100]]) {
    const looks = [await see()];
    for (let i = 0; i < 30; i += 1) {
      await overTrack(page);
      await page.mouse.wheel(0, dy);
      await wait(page, 800);
      looks.push(await see());
      if (looks[looks.length - 1].index === (dy > 0 ? 2 : 0)) break;
    }
    const spans = looks.filter((l) => l.index === 1 && l.to > l.from).sort((a, b) => a.from - b.from);
    let end = 0;
    let missed = 0;
    for (const s of spans) { missed += Math.max(0, s.from - end); end = Math.max(end, s.to); }
    missed += spans.length ? Math.max(0, spans[0].height - end) : 999;
    check(`SF2 header 56px 320x256 ${way}: every px of tall slide 2 is seen below the header`, missed <= 2, { missed: Math.round(missed), looks: looks.length });
  }
  await t.close();
}

/* ---------- Task.S03, round 2: SF3 ("frame taller than the window: scrollY as BASE_REV") is replaced by the three below ---------- */
const HEADER = ':root { scroll-padding-top: 56px; } body::after { content: ""; position: fixed; inset: 0 0 auto; height: 56px; background: #fff; z-index: 9; }';
const FILL_VIEWS = [{ width: 320, height: 256, frame: 384 }, { width: 320, height: 600, font: 200, frame: 768 }, { width: 640, height: 400, size: 'medium', frame: 480 }];

// All slides as tall as the frame (unless ratios), a header over the top 56px, the track just under it and focused
async function fillPage({ width, height, font = 100, frame, size = 'fit_screen' }, { autoplay = false, ratios, read = current, offset = 0 } = {}) {
  const extra = ratios ? ratios.map((k, i) => `.slide.slide--b0-${i} { min-block-size: ${k * 100}% !important; }`).join('') : '';
  const body = `<div style="height:600px"></div>${slideshow(simple(4, { autoplay, size }), 0)}<div style="height:2000px"></div>`;
  const html = document_(body, css(current) + HEADER + extra).replace('data-interval="10000"', 'data-interval="5000"');
  const t = await open(html, { width, height, read, init: s03Init });
  await textSize(t.page, font);
  await wait(t.page, 400);
  t.frame = await t.page.evaluate(() => document.querySelector('.carousel__track').clientHeight);
  if (frame && t.frame !== frame) throw new Error(`frame ${t.frame}px, expected ${frame}px: nothing is measured`);
  await t.page.evaluate((o) => {
    window.listen();
    const track = document.querySelector('.carousel__track');
    scrollBy(0, track.getBoundingClientRect().top - 56 + o);
    track.focus({ preventScroll: true });
  }, offset);
  return t;
}

// What of the current slide is on screen below the header
const seeBelow = (page) => page.evaluate(() => {
  const root = document.querySelector('carousel-slider');
  const track = root.querySelector('.carousel__track');
  const frame = track.getBoundingClientRect();
  const slide = track.querySelectorAll('.carousel__slide')[root.index];
  const r = slide.getBoundingClientRect();
  const b = slide.querySelector('.button').getBoundingClientRect();
  const top = Math.max(frame.top, 56);
  const bottom = Math.min(frame.bottom, innerHeight);
  return { index: root.index, y: scrollY, from: Math.max(top, r.top) - r.top, to: Math.min(bottom, r.bottom) - r.top, height: r.height, button: b.top >= top - 1 && b.bottom <= bottom + 1, body: document.activeElement === document.body, said: window.said.slice() };
});

// Per visit of a slide: px of it never seen, and whether its button was ever whole
function visitsOf(looks) {
  const visits = [];
  for (const l of looks) {
    if (visits.length && visits[visits.length - 1][0].index === l.index) visits[visits.length - 1].push(l);
    else visits.push([l]);
  }
  return visits.map((v) => {
    let end = 0;
    let missed = 0;
    for (const s of v.filter((l) => l.to > l.from).sort((a, b) => a.from - b.from)) { missed += Math.max(0, s.from - end); end = Math.max(end, s.to); }
    return { slide: v[0].index, missed: Math.round(missed + Math.max(0, v[0].height - end)), button: v.some((l) => l.button) };
  });
}

async function fillRead(view, mode) {
  const t = await fillPage(view);
  const { page } = t;
  const name = `SG1 ${mode} ${view.width}x${view.height}${view.font ? ' text 200%' : ''} frame ${t.frame}`;
  const input = async (way) => {
    if (mode === 'wheel') { await overTrack(page); await page.mouse.wheel(0, way * 100); } else await page.keyboard.press(way > 0 ? 'ArrowDown' : 'ArrowUp');
    await wait(page, 800);
    return seeBelow(page);
  };
  const passes = [
    [1, 'down', '0123', (l) => l.index === 3 && l.height - l.to <= 1],
    [-1, 'up', '3210', (l) => l.index === 0 && l.from <= 1],
  ];
  for (const [way, label, order, done] of passes) {
    const looks = [await seeBelow(page)];
    while (looks.length <= 40 && !done(looks[looks.length - 1])) looks.push(await input(way));
    const visits = visitsOf(looks);
    check(`${name} ${label}: every px of every slide seen below the header, button reached, not stuck`, visits.map((v) => v.slide).join('') === order && visits.every((v) => v.missed <= 2 && v.button) && done(looks[looks.length - 1]), { inputs: looks.length - 1, visits });
    const said = looks[looks.length - 1].said.slice(looks[0].said.length);
    check(`${name} ${label}: focus kept, each slide said once, no error`, looks.every((l) => !l.body) && said.length === 3 && new Set(said).size === 3 && !t.errors.length, { said, errors: t.errors });
    const before = await seeBelow(page);
    // past the end the arrows loop, as before: the page is left with PageDown/PageUp
    if (mode === 'wheel') for (let i = 0; i < 3; i += 1) await input(way);
    else { await page.keyboard.press(way > 0 ? 'PageDown' : 'PageUp'); await wait(page, 800); }
    const after = await seeBelow(page);
    check(`${name} ${label}: past the ${way > 0 ? 'last' : 'first'} slide the page goes on`, way * (after.y - before.y) >= 50 && after.index === before.index, { moved: after.y - before.y, index: after.index });
    // back to where the last slide ended before the way up is recorded
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), before.y);
    await wait(page, 300);
  }
  await t.close();
}

// SG3: a frame not taller than the window: the page scrolls exactly as with BASE_REV
async function fillSame() {
  for (const view of [{ width: 375, height: 812 }, { width: 1440, height: 900 }, { width: 320, height: 600, size: 'small' }]) {
    for (const offset of [0, 40, -30]) {
      const run = async (read) => {
        const t = await fillPage(view, { read, offset });
        if (t.frame > view.height) throw new Error('SG3: the frame is taller than the window');
        const trail = [];
        for (const input of ['wheel', 'wheel', 'key', 'key', 'wheel', 'wheel-back', 'key-back', 'wheel-back']) {
          await overTrack(t.page);
          if (input.startsWith('wheel')) await t.page.mouse.wheel(0, input === 'wheel' ? 100 : -100);
          else await t.page.keyboard.press(input === 'key' ? 'ArrowDown' : 'ArrowUp');
          await wait(t.page, 1200);
          trail.push(await t.page.evaluate(() => [document.querySelector('carousel-slider').index, Math.round(scrollY)]));
        }
        await t.close();
        return { frame: t.frame, trail };
      };
      const [before, after] = [await run(baseline), await run(current)];
      check(`SG3 ${view.width}x${view.height} frame ${after.frame}, header 56px, offset ${offset}: [index, scrollY] as ${BASE_REV}`, JSON.stringify(before) === JSON.stringify(after), { before: before.trail, after: after.trail });
    }
  }
}

// SG4: a frame taller than the window: a plain slide goes on after 5 s, read by hand or not; only a tall one is held
async function fillAuto() {
  const cases = [
    ['plain slide, not touched', undefined, null, 1],
    ['plain slide, read by wheel', undefined, 'wheel', 1],
    ['plain slide, read by arrow key', undefined, 'key', 1],
    ['tall slide, read by wheel', [2, 1, 1, 1], 'wheel', 0],
  ];
  for (const [label, ratios, input, expected] of cases) {
    const t = await fillPage(FILL_VIEWS[0], { autoplay: true, ratios });
    const { page } = t;
    const at = () => page.evaluate(() => scrollY + document.querySelector('.carousel__track').scrollTop);
    await page.evaluate(() => document.activeElement.blur());
    const start = await at();
    if (input === 'wheel') { await overTrack(page); await page.mouse.wheel(0, 100); await wait(page, 300); }
    if (input === 'key') { await page.evaluate(() => document.querySelector('.carousel__track').focus({ preventScroll: true })); await page.keyboard.press('ArrowDown'); await wait(page, 300); }
    const read = (await at()) - start;
    // the pointer off the carousel and no keyboard focus: nothing but the reading itself may hold the timer
    await page.evaluate(() => {
      document.activeElement.blur();
      document.querySelector('carousel-slider').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    });
    await wait(page, 5800);
    const now = await page.evaluate(() => ({ index: document.querySelector('carousel-slider').index, running: document.querySelector('carousel-slider').hasAttribute('data-running') }));
    check(`SG4 320x256 frame ${t.frame} ${label}: ${expected ? 'next slide after 5 s' : 'held'}`, (!input || read > 0) && now.index === expected && now.running === !!expected && !t.errors.length, { ...now, read });
    await t.close();
  }
}

// SF4: fractional device scale and frame height: PageDown/Space/PageUp at the ends of the track still move the page
async function keysScaled() {
  if (!['chromium', 'chrome'].includes(engine)) return info('CHƯA KIỂM SF4: tỉ lệ lẻ đặt bằng CDP, chỉ Chromium');
  for (const scale of [1.25, 1.5, 1.75]) {
    for (const size of [481.3, 480.5, 383.7]) {
      const t = await readingPage({ width: 640, height: 400 });
      const { page } = t;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 640, height: 400, deviceScaleFactor: scale, mobile: false });
      await page.addStyleTag({ content: `.carousel__track { block-size: ${size}px !important; min-block-size: 0 !important; max-block-size: none !important; }` });
      await wait(page, 400);
      const results = [];
      for (const [key, end] of [['PageDown', 1], [' ', 1], ['PageUp', 0]]) {
        const before = await page.evaluate((toEnd) => {
          const track = document.querySelector('.carousel__track');
          track.style.scrollSnapType = 'none';
          track.scrollTop = toEnd ? 99999 : 0;
          scrollTo(0, 600);
          track.focus({ preventScroll: true });
          return { y: scrollY, at: track.scrollTop, client: track.clientHeight, scroll: track.scrollHeight };
        }, end);
        await page.keyboard.press(key);
        await wait(page, 600);
        const moved = (await page.evaluate(() => scrollY)) - before.y;
        results.push({ key, moved: Math.round(moved), at: before.at, client: before.client, scroll: before.scroll });
      }
      check(`SF4 scale ${scale} frame ${size}: the page moves at both ends of the track`, results.every((r) => Math.abs(r.moved) >= 50), results);
      await t.close();
    }
  }
}

const EXTRA = { tall: [tallHold], 'wheel-tall': [underHeader], 'keys-tall': [keysScaled] };

/* ---------- cases ---------- */
const geometry = (page) => page.evaluate(() => {
  const root = document.querySelector('carousel-slider');
  const track = root.querySelector('.carousel__track');
  const box = (e) => e.getBoundingClientRect();
  const t = box(track);
  const dots = box(root.querySelector('.carousel__dots'));
  const pause = box(root.querySelector('.carousel__pause'));
  const top = Math.min(dots.top, pause.top);
  const bottom = Math.max(dots.bottom, pause.bottom);
  return {
    snap: getComputedStyle(track).scrollSnapType,
    column: dots.height > dots.width && pause.top >= dots.bottom && Math.abs((dots.left + dots.right) / 2 - (pause.left + pause.right) / 2) <= 1,
    middle: Math.round((top + bottom) / 2 - (t.top + t.bottom) / 2),
    fromRight: Math.round(t.right - Math.max(dots.right, pause.right)),
    height: track.clientHeight, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});

const CASES = {
  async axis() {
    for (const count of [2, 5]) {
      for (const width of [320, 375, 767]) {
        const t = await open(document_(slideshow(simple(count), 0), css(current)), { width });
        await wait(t.page, 300);
        const g = await geometry(t.page);
        check(`N1 axis ${count} slides ${width}`, g.snap === 'y mandatory' && g.column && Math.abs(g.middle) <= 2 && g.fromRight >= 0 && g.fromRight <= 40 && g.sideways <= 0 && !t.errors.length, g);
        await t.close();
      }
    }
  },

  async swipe() {
    if (!['chromium', 'chrome'].includes(engine)) return info('CHƯA KIỂM swipe: chạm CDP chỉ có ở Chromium');
    for (const count of [2, 5]) {
      for (const width of [320, 375, 767]) {
        const t = await touchPage(count, width);
        const { page, swipe, index } = t;
        const frame = await page.evaluate(() => { const r = document.querySelector('.carousel__track').getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top, w: r.width, h: r.height }; });
        const from = await index();
        await swipe({ x: frame.x, y: frame.y + frame.h * 0.8 }, 0, -frame.h * 0.6);
        const afterUp = [await index(), await page.evaluate(() => scrollY)];
        const at = await index();
        await swipe({ x: Math.min(width - 20, frame.w * 0.8), y: frame.y + frame.h * 0.25 }, -frame.w * 0.6, 0);
        const afterSide = await index();
        check(`N1 swipe ${count} slides ${width}: up = +1, page 0px; sideways = 0 slide`, afterUp[0] === from + 1 && afterUp[1] === 0 && afterSide === at, { from, afterUp, afterSide });
        await t.close();
      }
    }
  },

  async chain() {
    if (!['chromium', 'chrome'].includes(engine)) return info('CHƯA KIỂM chain: chạm CDP chỉ có ở Chromium');
    for (const count of [2, 5]) {
      for (const width of [320, 375, 767]) {
        const t = await touchPage(count, width, 200);
        const { page, swipe, index } = t;
        const scrollTo_ = async (y) => { await page.evaluate((v) => scrollTo(0, v), y); await wait(page, 400); };
        const axis = await page.evaluate(() => getComputedStyle(document.querySelector('.carousel__track')).scrollSnapType);
        await page.evaluate(() => document.querySelector('carousel-slider').go(99999, 'instant'));
        await page.evaluate((n) => document.querySelector('carousel-slider').go(n - 1, 'instant'), count);
        await scrollTo_(200);
        await wait(page, 900);
        const last = await index();
        await swipe({ x: width * 0.35, y: 600 }, 0, -350);
        const down = await page.evaluate(() => scrollY);
        await page.evaluate(() => document.querySelector('carousel-slider').go(0, 'instant'));
        await scrollTo_(200);
        await wait(page, 900);
        const first = await index();
        await swipe({ x: width * 0.35, y: 250 }, 0, 350);
        const up = await page.evaluate(() => scrollY);
        check(`N2 chain ${count} slides ${width}: vertical track, page moves at both ends`, axis.startsWith('y') && last === count - 1 && first === 0 && down - 200 >= 50 && 200 - up >= 50, { axis, last, down, first, up });
        await t.close();
      }
    }
  },

  async same() {
    const shows = [];
    for (const width of [320, 375, 767]) shows.push([`Bottom ${width}`, width, { pos: 'bottom' }]);
    for (const width of [768, 1440]) for (const pos of ['end', 'bottom']) shows.push([`${pos} ${width}`, width, { pos }]);
    for (const width of [320, 375, 767]) shows.push([`Right one slide ${width}`, width, { pos: 'end', count: 1 }]);
    const cases = [];
    for (const [name, width, extra] of shows) {
      for (const size of ['fit_screen', 'medium', 'small', 'adapt']) {
        const show = simple(extra.count || 3, { pos: extra.pos, size });
        show.slides[1] && (show.slides[1].video = true);
        cases.push([`slideshow ${size} ${name}`, width, slideshow(show, 0)]);
      }
    }
    const plain = (extra) => { const show = { ...simple(4), autoplay: false, ...extra }; return `<div class="shopify-section">${carousel('C', show, show.slides.map((s, i) => `<div class="carousel__slide" role="group" aria-label="${i + 1}"><img src="${PHOTO.photo}" alt="" width="800" height="1000"></div>`).join(''))}</div>`; };
    for (const width of [375, 1440]) {
      cases.push([`announcement bar ${width}`, width, plain({ variant: 'bar', autoplay: true })]);
      cases.push([`quick view ${width}`, width, plain({ pos: 'bottom' })]);
      cases.push([`product gallery ${width}`, width, plain({ pos: 'bottom', thumbs: true, plain: true })]);
      cases.push([`zoom sides ${width}`, width, plain({ pos: 'sides', noDots: true })]);
    }
    const snapshot = async (body, width, read, size) => {
      const t = await open(document_(body, css(read)), { width, read });
      await still(t.page);
      await textSize(t.page, size);
      await wait(t.page, 350);
      const data = await t.page.evaluate(() => {
        const pick = '.carousel, .carousel__controls, .carousel__prev, .carousel__next, .carousel__pause, .carousel__dots, .carousel__dot, .carousel__track, .carousel__slide, .slide__content, .slide__content *, .slide__video-toggle';
        const out = {};
        document.querySelectorAll(pick).forEach((element, i) => {
          for (const pseudo of element.matches('.carousel__dot') ? [null, '::before', '::after'] : [null]) {
            const style = getComputedStyle(element, pseudo);
            const values = {};
            for (const name of style) if (!name.startsWith('--')) values[name] = style.getPropertyValue(name);
            out[`${i} ${element.className || element.tagName}${pseudo || ''}`] = values;
          }
        });
        return out;
      });
      await t.close();
      return data;
    };
    let compared = 0;
    for (const [name, width, body] of cases) {
      const differences = [];
      for (const size of [100, 200]) {
        const [before, after] = [await snapshot(body, width, baseline, size), await snapshot(body, width, current, size)];
        for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
          compared += 1;
          for (const property of Object.keys({ ...before[key], ...after[key] })) {
            if (before[key]?.[property] !== after[key]?.[property]) differences.push(`${size}% ${key} ${property}: ${before[key]?.[property]} -> ${after[key]?.[property]}`);
          }
        }
      }
      check(`N3 same ${name}`, differences.length === 0, differences.length ? [differences.length, ...differences.slice(0, 3)] : undefined);
    }
    info(`N3: ${cases.length} ca, ${compared} phần tử được so với ${BASE_REV}`);
  },

  async resize() {
    for (const count of [2, 5]) {
      const t = await open(document_(slideshow(simple(count), 0) + '<div style="height:2000px"></div>', css(current)), { width: 375 });
      await t.page.locator('.carousel__dot').nth(1).click();
      await wait(t.page, 1200);
      const read = () => t.page.evaluate(() => {
        const track = document.querySelector('.carousel__track');
        const frame = track.getBoundingClientRect();
        const shown = [...track.querySelectorAll('.carousel__slide')].findIndex((s) => Math.abs(s.getBoundingClientRect().top - frame.top) < 2 && Math.abs(s.getBoundingClientRect().left - frame.left) < 2);
        return { dot: [...document.querySelectorAll('.carousel__dot')].findIndex((d) => d.getAttribute('aria-current') === 'true'), shown, snap: getComputedStyle(track).scrollSnapType };
      });
      const steps = [await read()];
      for (const width of [1024, 375]) {
        await t.page.setViewportSize({ width, height: 812 });
        await wait(t.page, 1200);
        steps.push(await read());
      }
      check(`N4 resize ${count} slides: slide 2, vertical, no error`, steps.every((s) => s.dot === 1 && s.shown === 1 && s.snap === 'y mandatory') && !t.errors.length, { steps, errors: t.errors });
      await t.close();
    }
  },

  async cls() {
    if (!['chromium', 'chrome'].includes(engine)) return info('CHƯA KIỂM cls: layout-shift chỉ có ở Chromium');
    const shows = templateShows().filter((show) => show.slides.length > 1);
    for (const size of ['fit_screen', 'medium', 'small', 'adapt']) {
      const worst = { load: 0, change: 0, name: '' };
      for (const show of shows) {
        const t = await open(document_(slideshow({ ...show, pos: 'end', size }, 0) + '<p>After the slideshow</p><div style="height:2000px"></div>', css(current)), { width: 375, scriptDelay: 500, observe: true });
        await wait(t.page, 800);
        const load = await t.page.evaluate(() => window.shift);
        for (let i = 1; i <= show.slides.length; i += 1) {
          await t.page.evaluate((n) => document.querySelector('carousel-slider').go(n), i);
          await wait(t.page, 800);
        }
        const change = (await t.page.evaluate(() => window.shift)) - load;
        if (load + change >= worst.load + worst.change) Object.assign(worst, { load, change, name: show.name });
        await t.close();
      }
      check(`P1 cls 375 Right ${size}: load and slide change <= 0.01`, worst.load <= 0.01 && worst.change <= 0.01, worst);
    }
  },

  async overlap() {
    const shows = [...templateShows(), simple(2), simple(5)].filter((show) => show.slides.length > 1);
    const sizes = ['fit_screen', 'medium', 'small', 'adapt'];
    for (const pos of ['end', 'bottom']) {
      for (const size of sizes) {
        const problems = [];
        let tall = 0;
        let measured = 0;
        for (const [k, show] of shows.entries()) {
          for (const allVideo of [false, true]) {
            const t = await open(document_(slideshow({ ...show, pos, size }, k, { allVideo }), css(current)), { width: 375 });
            await still(t.page);
            for (const width of [320, 375]) {
              for (const height of [600, 812]) {
                await t.page.setViewportSize({ width, height });
                for (const font of [100, 200]) {
                  await textSize(t.page, font);
                  await wait(t.page, 60);
                  const result = await t.page.evaluate(measureSlides);
                  measured += result.slides;
                  tall += result.tall;
                  for (const problem of result.problems) problems.push(`${show.name}${allVideo ? ' video' : ''} ${width}x${height} ${font}% ${problem}`);
                }
              }
            }
            await t.close();
          }
        }
        check(`A1 overlap ${pos === 'end' ? 'Right' : 'Bottom'} ${size}: ${measured} slide states, ${tall} taller than the frame`, measured > 0 && problems.length === 0, problems.length ? [problems.length, ...problems.slice(0, 5)] : undefined);
      }
    }
  },

  async contrast() {
    for (const pos of ['end', 'bottom']) {
      for (const photo of ['photo', 'white', 'black']) {
        for (const overlay of [0, 60]) {
          const t = await open(document_(slideshow(simple(3, { pos, autoplay: false }), 0, { photo, overlay }), css(current)), { width: 375 });
          await still(t.page);
          await wait(t.page, 250);
          const dots = await t.page.evaluate(() => [...document.querySelectorAll('.carousel__dot')].map((dot) => {
            const r = dot.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2, current: dot.getAttribute('aria-current') === 'true' };
          }));
          const png = (await t.page.screenshot()).toString('base64');
          // one dot is 4px at its narrowest: sample its centre and the point 7px beside it, across the axis
          const ratios = await t.page.evaluate(async ({ png, dots, pos }) => {
            const image = new Image();
            image.src = 'data:image/png;base64,' + png;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');
            context.drawImage(image, 0, 0);
            const ratio = image.width / innerWidth;
            const light = (x, y) => {
              const [r, g, b] = context.getImageData(Math.round(x * ratio), Math.round(y * ratio), 1, 1).data;
              const linear = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
              return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
            };
            return dots.filter((d) => !d.current).map((d) => {
              const a = light(d.x, d.y);
              const b = pos === 'end' ? light(d.x + 7, d.y) : light(d.x, d.y + 7);
              return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
            });
          }, { png, dots, pos });
          const lengths = await t.page.evaluate(() => [...document.querySelectorAll('.carousel__dot')].map((dot) => getComputedStyle(dot, '::before').clipPath));
          check(`A2 contrast ${pos === 'end' ? 'Right' : 'Bottom'} ${photo} overlay ${overlay}%: idle mark >= 3:1, current differs by length`, ratios.length === 2 && ratios.every((v) => v >= 3) && lengths[0] !== lengths[1], ratios);
          await t.close();
        }
      }
    }
  },

  async tall() {
    await tallMoves();
    await tallSwipe();
    await tallAutoplay();
    await tallWheel();
    await tallText();
  },

  async 'wheel-tall'() {
    for (const view of VIEWS) await wheelRead(view);
    for (const view of VIEWS.slice(0, 2)) await wheelGestures(view);
  },

  async 'keys-tall'() {
    for (const view of VIEWS) await keysRead(view);
  },

  async 'glide-tall'() {
    await glideTall();
  },

  async fill() {
    // wheel: Chromium and Firefox; keys: WebKit too
    const modes = engine === 'webkit' ? ['keys'] : ['wheel', 'keys'];
    for (const view of FILL_VIEWS) for (const mode of modes) await fillRead(view, mode);
  },

  async 'fill-same'() {
    await fillSame();
  },

  async 'fill-auto'() {
    await fillAuto();
  },

  async 'tall-same'() {
    const plain = (extra) => { const show = { ...simple(4), autoplay: false, ...extra }; return `<div class="shopify-section">${carousel('C', show, show.slides.map((s, i) => `<div class="carousel__slide" role="group" aria-label="${i + 1}"><img src="${PHOTO.photo}" alt="" width="800" height="1000"></div>`).join(''))}</div>`; };
    const cases = [
      ['slideshow vertical 375', 375, slideshow(simple(4), 0)],
      ['slideshow vertical 1440', 1440, slideshow(simple(4), 0)],
      ['slideshow horizontal 375', 375, slideshow(simple(4, { pos: 'bottom' }), 0)],
      ['announcement bar 375', 375, plain({ variant: 'bar', autoplay: true })],
      ['product gallery thumbs 375', 375, plain({ pos: 'bottom', thumbs: true, plain: true })],
      ['product gallery thumbs 1440', 1440, plain({ pos: 'bottom', thumbs: true, plain: true })],
    ];
    baseline('assets/carousel-slider.js');
    for (const [name, width, body] of cases) {
      const html = document_(body, css(current));
      const before = await sequence(html, width, baseline);
      const after = await sequence(html, width, current);
      const brief = (run) => run.calls.map((c) => c[1]).join('');
      const moved = before.calls.map((c, i) => [c, after.calls[i]]).filter(([a, b]) => JSON.stringify(a) !== JSON.stringify(b));
      if (moved.length) info(`${name}: calls that differ [old [step, index, isAuto], new]: ${JSON.stringify(moved.slice(0, 4))}`);
      check(`N2 same show() calls ${name}: ${before.calls.length} calls`,before.calls.length > 6 && JSON.stringify(before) === JSON.stringify(after) && !after.errors.length, { before: brief(before), after: brief(after), sameMoments: JSON.stringify(before.calls) === JSON.stringify(after.calls), sameRest: JSON.stringify(before.rest) === JSON.stringify(after.rest) });
    }
  },

  async a11y() {
    const AxeBuilder = require('@axe-core/playwright').default;
    for (const forced of [false, true]) {
      if (forced && !['chromium', 'chrome'].includes(engine)) continue;
      for (const font of [100, 200]) {
        const t = await open(document_(`<main><h1>Test</h1>${slideshow(simple(5), 0)}</main>`, css(current)), { width: 320, height: 600, forced });
        await textSize(t.page, font);
        await wait(t.page, 400);
        const sizes = await t.page.evaluate(() => [...document.querySelectorAll('.carousel__dot, .carousel__pause')].map((e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]));
        const seen = [];
        for (let i = 0; i < 6; i += 1) {
          await t.page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
          const focus = await t.page.evaluate(() => {
            const e = document.activeElement;
            if (!e.matches('.carousel__dot, .carousel__pause')) return null;
            const r = e.getBoundingClientRect();
            const style = getComputedStyle(e);
            const ring = parseFloat(style.outlineWidth);
            const clip = e.closest('.carousel').getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            // whole = not clipped by the frame; how far the browser scrolls the page to the focused control is its own choice, reported in "below"
            return { name: e.getAttribute('aria-label'), ring: style.outlineStyle !== 'none' && ring >= 2, whole: r.left - ring >= Math.max(clip.left, 0) && r.right + ring <= Math.min(clip.right, innerWidth) && r.top - ring >= clip.top && r.bottom + ring <= clip.bottom, clear: hit === e || e.contains(hit), below: Math.max(0, Math.round(r.bottom + ring - innerHeight)) };
          });
          if (focus) seen.push(focus);
          if (focus && process.env.QA_SHOTS) await t.page.screenshot({ path: path.join(process.env.QA_SHOTS, `hf5-${engine}-focus-${font}${forced ? '-forced' : ''}-${seen.length}.png`) });
        }
        check(`A3 keyboard 320x600 ${font}%${forced ? ' forced-colors' : ''}: 5 marks + pause, ring whole, >= 24px`, seen.length === 6 && seen.every((s) => s.ring && s.whole && s.clear) && sizes.every((s) => s[0] >= 24 && s[1] >= 24), { sizes, bad: seen.filter((s) => !(s.ring && s.whole && s.clear)), count: seen.length, belowFold: Math.max(0, ...seen.map((s) => s.below)) });
        if (!forced) {
          const { violations } = await new AxeBuilder({ page: t.page }).include('.slideshow').analyze();
          check(`A3 axe 320x600 ${font}%`, violations.length === 0, violations.map((v) => [v.id, v.nodes.length]));
        }
        await t.close();
      }
    }
  },
};

/* Runs in the page: every slide at its rest position(s); boxes of the controls, the video button and the text */
function measureSlides() {
  const out = { slides: 0, tall: 0, problems: [] };
  const track = document.querySelector('.carousel__track');
  const root = track.closest('.carousel');
  const vertical = getComputedStyle(track).scrollSnapType.startsWith('y');
  const slides = [...track.querySelectorAll('.carousel__slide')];
  const box = (e) => e.getBoundingClientRect();
  const hit = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) > 1;
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.problems.push('sideways scroll ' + (document.documentElement.scrollWidth - document.documentElement.clientWidth));
  slides.forEach((slide, i) => {
    out.slides += 1;
    const content = slide.querySelector('.slide__content');
    const start = () => (vertical ? track.scrollTop + box(slide).top - box(track).top : track.scrollLeft + box(slide).left - box(track).left);
    const extra = vertical ? Math.max(0, box(slide).height - track.clientHeight) : 0;
    if (extra > 1) out.tall += 1;
    const positions = extra > 1 ? [0, extra] : [0];
    for (const offset of positions) {
      track.scrollTo({ [vertical ? 'top' : 'left']: start() + offset, behavior: 'instant' });
      const frame = box(track);
      const texts = [];
      const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        texts.push(...[...range.getClientRects()].filter((r) => r.width && r.height));
      }
      content.querySelectorAll('.button').forEach((button) => texts.push(box(button)));
      const video = slide.querySelector('.slide__video-toggle');
      const controls = [...root.querySelectorAll('.carousel__pause, .carousel__dots')].filter((e) => e.offsetWidth).map((e) => [e.className.includes('dots') ? 'dots' : 'pause', box(e)]);
      const shown = (r) => r.bottom > frame.top + 1 && r.top < frame.bottom - 1;
      const items = [...controls];
      if (video && shown(box(video))) items.push(['video', box(video)]);
      for (let a = 0; a < items.length; a += 1) for (let b = a + 1; b < items.length; b += 1) if (hit(items[a][1], items[b][1])) out.problems.push(`slide ${i + 1}: ${items[a][0]} over ${items[b][0]}`);
      for (const [name, r] of items) if (texts.some((t) => shown(t) && hit(t, r))) out.problems.push(`slide ${i + 1}: ${name} over the text`);
      for (const [name, r] of controls) if (r.top < frame.top - 1 || r.bottom > frame.bottom + 1 || r.right > frame.right + 1) out.problems.push(`slide ${i + 1}: ${name} outside the frame`);
    }
    // the text stays inside its slide, and a slide is never taller than what can be scrolled to
    const s = box(slide);
    const inner = [...content.children].map(box);
    if (inner.some((r) => r.top < s.top - 1 || r.bottom > s.bottom + 1 || r.left < s.left - 1 || r.right > s.right + 1)) out.problems.push(`slide ${i + 1}: text cut (slide ${Math.round(s.height)}px)`);
    if (!vertical && s.height > track.clientHeight + 1) out.problems.push(`slide ${i + 1}: taller than the track`);
  });
  return out;
}

async function touchPage(count, width, before = 0) {
  const body = `<div style="height:${before}px"></div>${slideshow(simple(count), 0)}<div style="height:2000px"></div>`;
  const t = await open(document_(body, css(current)), { width, touch: true });
  const { page } = t;
  await wait(page, 300);
  await page.locator('.carousel__pause').click();
  await page.evaluate(() => scrollTo(0, 0));
  await wait(page, 300);
  const cdp = await page.context().newCDPSession(page);
  t.swipe = async (from, dx, dy) => {
    const at = (i) => [{ x: from.x + (dx * i) / 12, y: from.y + (dy * i) / 12 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
    for (let i = 1; i <= 12; i += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) });
      await wait(page, 16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(page, 1400);
  };
  t.index = () => page.evaluate(() => [...document.querySelectorAll('.carousel__dot')].findIndex((d) => d.getAttribute('aria-current') === 'true'));
  return t;
}

(async () => {
  const type = playwright[engine === 'chrome' ? 'chromium' : engine];
  // 'chromium' channel: the old headless shell can leave a CDP touch scroll between two snap points, the new one snaps
  browser = await type.launch(engine === 'chrome' || engine === 'chromium' ? { channel: engine } : {});
  info(`THEME_DIR=${THEME}`);
  for (const name of caseList.split(',')) {
    if (!CASES[name]) throw new Error('không có ca ' + name);
    // ONLY_EXTRA=1: just the checks added after review
    if (!process.env.ONLY_EXTRA) await CASES[name]();
    for (const extra of EXTRA[name] || []) await extra();
  }
  if (process.env.QA_DUMP) fs.writeFileSync(path.join(process.env.QA_DUMP, 'hf5-slideshow.html'), document_(`<main><h1>Test</h1>${slideshow(simple(5), 0)}</main>`, css(current)));
  await browser.close();
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((error) => { console.error('LỖI', error.stack || error.message); process.exit(2); });
