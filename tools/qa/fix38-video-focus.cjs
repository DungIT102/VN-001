/**
 * fix38-video-focus.cjs: FIX-38 (docs/plans/fix-video-focus.md), hai lỗi trợ năng ở video.
 * Chạy (từ tools/):
 *   STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/fix38-video-focus.cjs <ca>
 *   tab     A1: 375 (isMobile, hasTouch), Tab tiến và lùi qua gallery /products/qa-video; mỗi điểm dừng trong track hiện >= 50%
 *   next    A2 + P1: bấm Next tới slide video (hết inert, Tab vào iframe), bấm Next tiếp (inert lại), đo layout-shift
 *   swipe   A2: như next nhưng cuộn track
 *   grid    A3: ?view=qa-media-grid, 1440 -> 375 -> 1440
 *   alt     A4: dòng video_tag của block khớp fixture ?view=qa-video-tag, img dự phòng có alt="", axe image-alt
 *   interrupt  I1: bấm Next ở slide video, chạm track <= 150 ms, đưa track về slide video khi nó còn hiện >= 60% (dựng trong
 *           listener touchstart, vì Chrome giả lập không tự snap về); index, chấm aria-current và slide không inert phải khớp
 *   quiet   I3: Next bình thường báo slide một lần; vuốt tay thật khi không có go() đang chạy không gọi thêm observe
 *   others  N1: / và /products/qa-action (slideshow, announcement bar, quick view, dialog zoom): 0 slide inert
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi môi trường/script.
 */
const fs = require('fs');
const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default;
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const ROOT = path.join(__dirname, '..', '..');
const MOBILE = { viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true } };
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const GALLERY = '.product-media__frame > carousel-slider';
const MAX_TABS = 60;
let failed = 0;

function check(name, isOk, actual) {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(actual)}`);
}

async function open(url, device) {
  const { browser, page, status } = await openPreview({ path: url, ...device });
  if (status !== 200) throw new Error(`HTTP ${status} ${url}`);
  await page.waitForFunction(() => !!customElements.get('carousel-slider') || !document.querySelector('carousel-slider .carousel__prev'));
  await page.waitForTimeout(800);
  return { browser, page };
}

const slideState = (page) => page.evaluate((gallery) => {
  const root = document.querySelector(gallery);
  const track = root.querySelector('.carousel__track').getBoundingClientRect();
  return [...root.querySelectorAll('.carousel__slide')].map((slide) => {
    const box = slide.getBoundingClientRect();
    const overlap = Math.max(0, Math.min(box.right, track.right) - Math.max(box.left, track.left));
    return { type: slide.dataset.mediaType, hasFrame: !!slide.querySelector('iframe'), isInert: slide.inert, shown: Math.round((overlap / box.width) * 100) };
  });
}, GALLERY);

// Đặt một mốc tạm ngay trước hoặc sau gallery rồi Tab/Shift+Tab cho tới khi focus rời .product-media
async function walk(page, key) {
  await page.evaluate((isBack) => {
    const media = document.querySelector('.product-media');
    const mark = document.createElement('button');
    mark.id = 'qa-mark';
    mark.textContent = 'qa';
    media[isBack ? 'after' : 'before'](mark);
    mark.focus();
  }, key !== 'Tab');
  const stops = [];
  let isEntered = false;
  for (let i = 0; i < MAX_TABS; i++) {
    await page.keyboard.press(key);
    await page.waitForTimeout(500);
    await settle(page, '.product-media');
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || !el.closest('.product-media')) return null;
      const track = el.closest('.carousel__track');
      const name = el.tagName + '.' + String(el.className).split(' ')[0];
      if (!track) return { name, shown: 100 };
      const box = el.getBoundingClientRect();
      const frame = track.getBoundingClientRect();
      const overlap = Math.max(0, Math.min(box.right, frame.right) - Math.max(box.left, frame.left));
      return { name, shown: box.width ? Math.round((overlap / box.width) * 100) : 0 };
    });
    if (stop) { isEntered = true; stops.push(stop); }
    else if (isEntered) break;
  }
  await page.evaluate(() => document.getElementById('qa-mark').remove());
  return stops;
}

async function tab() {
  for (const key of ['Tab', 'Shift+Tab']) {
    const { browser, page } = await open('/products/qa-video', MOBILE);
    const before = await slideState(page);
    const stops = await walk(page, key);
    const hidden = stops.filter((s) => s.shown < 50);
    check(`tab ${key}: có điểm dừng trong gallery`, stops.length > 0, { stops: stops.map((s) => `${s.name}:${s.shown}`), slides: before });
    check(`tab ${key}: 0 điểm dừng bị khuất`, hidden.length === 0, hidden);
    await browser.close();
  }
}

async function tabIntoFrame(page) {
  await page.evaluate((g) => document.querySelector(g + ' .carousel__track').focus(), GALLERY);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  return page.evaluate(() => document.activeElement.tagName);
}

async function move(page, mode, index) {
  if (mode === 'next') await page.locator(`${GALLERY} .carousel__next`).first().tap();
  else {
    await page.evaluate(({ g, i }) => {
      const root = document.querySelector(g);
      const track = root.querySelector('.carousel__track');
      const slide = root.querySelectorAll('.carousel__slide')[i];
      track.scrollTo({ left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: 'smooth' });
    }, { g: GALLERY, i: index });
  }
  await page.waitForTimeout(1300);
  await settle(page, GALLERY);
}

async function step(mode) {
  const { browser, page } = await open('/products/qa-video', MOBILE);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.evaluate(() => {
    window.__shift = 0;
    new PerformanceObserver((list) => list.getEntries().forEach((e) => (window.__shift += e.value))).observe({ type: 'layout-shift' });
  });
  let state = await slideState(page);
  const video = state.findIndex((s) => s.hasFrame);
  check(`${mode}: có slide iframe, không ở đầu`, video > 0, state);
  check(`${mode}: lúc tải slide iframe inert`, state[video].isInert, state[video]);
  for (let i = 1; i <= video; i++) await move(page, mode, i);
  state = await slideState(page);
  check(`${mode}: tới slide video thì hết inert`, !state[video].isInert && state[video].shown >= 50, state[video]);
  const tag = await tabIntoFrame(page);
  check(`${mode}: Tab vào được iframe`, tag === 'IFRAME', tag);
  await page.evaluate(() => document.activeElement.blur());
  await move(page, mode, (video + 1) % state.length);
  state = await slideState(page);
  check(`${mode}: đi tiếp thì inert trở lại`, state[video].isInert, state[video]);
  check(`${mode}: chỉ slide iframe mang inert`, state.every((s) => s.hasFrame || !s.isInert), state.map((s) => s.isInert));
  const shift = await page.evaluate(() => window.__shift);
  check(`${mode}: layout-shift = 0 (kể cả sau thao tác)`, shift === 0, shift);
  check(`${mode}: 0 pageerror`, errors.length === 0, errors);
  await browser.close();
}

async function grid() {
  const { browser, page } = await open('/products/qa-video?view=qa-media-grid', DESKTOP);
  const sizes = [[1440, false], [375, true], [1440, false]];
  for (const [width, isCarousel] of sizes) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(1200);
    const state = await slideState(page);
    const isOk = state.some((s) => s.hasFrame) && state.every((s) => s.isInert === (isCarousel && s.hasFrame && s.shown < 50));
    check(`grid ${width}: inert đúng`, isOk, state);
  }
  await browser.close();
}

async function alt() {
  const chain = (file, pattern) => (fs.readFileSync(path.join(ROOT, file), 'utf8').match(pattern) || [''])[0];
  const pattern = /assign main_html = media \| video_tag:.*?(?=\s*(?:-?%\}|\r?\n))/;
  const inBlock = chain('blocks/_product-media.liquid', pattern);
  const inFixture = chain('sections/qa-video-tag.liquid', pattern);
  check('alt: fixture khớp dòng video_tag của block', !!inBlock && inBlock === inFixture, { inBlock, inFixture });
  const { browser, page } = await open('/?view=qa-video-tag', DESKTOP);
  for (const variant of ['block', 'raw']) {
    const scope = `[data-variant="${variant}"]`;
    const imgs = await page.$$eval(`${scope} video img`, (list) => list.map((img) => img.getAttribute('alt')));
    const axe = await new AxeBuilder({ page }).include(scope).withRules(['image-alt']).analyze();
    const result = { imgs, violations: axe.violations.length, passes: axe.passes.length, inapplicable: axe.inapplicable.length };
    const isAllEmpty = imgs.length > 0 && imgs.every((value) => value === '');
    if (variant === 'block') check('alt block: mọi img dự phòng alt="", axe 0', isAllEmpty && !axe.violations.length, result);
    else check('alt raw (đối chứng): img thiếu alt', imgs.length > 0 && imgs.includes(null), result);
  }
  await browser.close();
}

const finger = (cdp, type, x, y) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

const centre = (page, selector) => page.locator(selector).first().evaluate((el) => {
  const box = el.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
});

const scrollToTrack = async (page) => {
  await page.locator(`${GALLERY} .carousel__track`).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(1200);
};

// Ghi mốc click Next và touchstart; ngay trong touchstart (sau listener của component) đưa track về slide video
const armReturn = (page, video) => page.evaluate(({ g, video }) => {
  const root = document.querySelector(g);
  const track = root.querySelector('.carousel__track');
  const slide = root.querySelectorAll('.carousel__slide')[video];
  const log = (window.__log = {});
  root.querySelector('.carousel__next').addEventListener('click', () => (log.click = performance.now()));
  track.addEventListener('touchstart', () => {
    log.touch = performance.now();
    const delta = slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    log.shownAtTouch = Math.round(100 - (Math.abs(delta) / slide.offsetWidth) * 100);
    track.scrollTo({ left: track.scrollLeft + delta, behavior: 'instant' });
  }, { once: true, passive: true });
}, { g: GALLERY, video });

async function interrupt() {
  const { browser, page } = await open('/products/qa-video', MOBILE);
  const video = (await slideState(page)).findIndex((s) => s.hasFrame);
  for (let i = 1; i <= video; i++) await move(page, 'next', i);
  await scrollToTrack(page);
  const cdp = await page.context().newCDPSession(page);
  await armReturn(page, video);
  const next = await centre(page, `${GALLERY} .carousel__next`);
  const middle = await centre(page, `${GALLERY} .carousel__track`);
  await finger(cdp, 'touchStart', ...next);
  await finger(cdp, 'touchEnd');
  await page.waitForFunction(() => !!window.__log.click);
  await finger(cdp, 'touchStart', ...middle);
  await finger(cdp, 'touchEnd');
  await page.waitForTimeout(1800);
  await settle(page, GALLERY);
  const log = await page.evaluate(() => window.__log);
  const gap = Math.round(log.touch - log.click);
  check('interrupt: chạm track <= 150 ms sau Next, slide video còn >= 60%', gap <= 150 && log.shownAtTouch >= 60, { gap, shownAtTouch: log.shownAtTouch });
  const slides = await slideState(page);
  const root = await page.evaluate((g) => {
    const el = document.querySelector(g);
    return { index: el.index, dot: [...el.querySelectorAll('.carousel__dot')].findIndex((d) => d.getAttribute('aria-current') === 'true') };
  }, GALLERY);
  const shown = slides.findIndex((s) => s.shown >= 60);
  const isSame = shown === video && root.index === shown && root.dot === shown && !slides[shown].isInert;
  check('interrupt: index, chấm và slide không inert là slide đang hiện', isSame, { video, shown, ...root, isVideoInert: slides[video].isInert });
  await browser.close();
}

async function swipeByFinger(page, cdp, direction) {
  const [x, y] = await centre(page, `${GALLERY} .carousel__track`);
  await finger(cdp, 'touchStart', x - direction * 120, y);
  for (let i = 1; i <= 8; i++) await finger(cdp, 'touchMove', x - direction * (120 - i * 30), y);
  await finger(cdp, 'touchEnd');
  await page.waitForTimeout(1500);
}

async function quiet() {
  const { browser, page } = await open('/products/qa-video', MOBILE);
  const cdp = await page.context().newCDPSession(page);
  await scrollToTrack(page);
  await page.evaluate((g) => {
    window.__said = [];
    window.__observed = 0;
    const status = document.querySelector(g + ' [data-carousel-status]');
    new MutationObserver(() => window.__said.push(status.textContent)).observe(status, { childList: true, characterData: true, subtree: true });
    const observe = IntersectionObserver.prototype.observe;
    IntersectionObserver.prototype.observe = function (target) {
      if (target.classList.contains('carousel__slide')) window.__observed++;
      return observe.call(this, target);
    };
  }, GALLERY);
  const index = () => page.evaluate((g) => document.querySelector(g).index, GALLERY);
  await move(page, 'next');
  const said = await page.evaluate(() => window.__said);
  check('quiet: Next bình thường báo đúng một lần', said.length === 1 && (await index()) === 1, said);
  await swipeByFinger(page, cdp, 1); // ngón đi sang phải: về slide đầu
  const result = { index: await index(), observed: await page.evaluate(() => window.__observed) };
  check('quiet: vuốt tay không có go() đang chạy, đổi slide mà observe không tăng', result.index === 0 && result.observed === 0, result);
  await browser.close();
}

const inertSlides = (page) => page.evaluate(() => ({
  carousels: document.querySelectorAll('carousel-slider').length,
  slides: document.querySelectorAll('.carousel__slide').length,
  inert: document.querySelectorAll('.carousel__slide[inert]').length,
}));

async function noInert(page, label) {
  const state = await inertSlides(page);
  check(`others ${label}: 0 slide inert`, state.slides > 0 && state.inert === 0, state);
}

async function clickNexts(page, scope) {
  const nexts = page.locator(`${scope} .carousel__next:visible`);
  for (let i = 0; i < (await nexts.count()); i++) await nexts.nth(i).click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(1200);
}

async function others() {
  const { browser, page } = await open('/', DESKTOP);
  await noInert(page, '/ 1440 lúc tải');
  await clickNexts(page, 'body');
  await noInert(page, '/ 1440 sau Next');
  await safeGoto(page, `${STORE}/products/qa-action`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await noInert(page, 'qa-action 1440 lúc tải');
  await page.locator('.product-media__zoom').click();
  await page.waitForTimeout(800);
  await clickNexts(page, '.product-media__dialog');
  await noInert(page, 'qa-action dialog zoom');
  await page.keyboard.press('Escape');
  await safeGoto(page, `${STORE}/collections/all`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const quick = page.locator('a[data-quick-view]').first();
  if (await quick.count()) {
    await quick.click({ force: true });
    await page.locator('dialog[open] .quick-view__image').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(800);
    await clickNexts(page, 'dialog[open]');
    await noInert(page, 'quick view (/collections/all)');
  } else console.log('CHƯA-KIỂM others quick view: không thấy a[data-quick-view] trên /collections/all');
  await browser.close();
}

const CASES = { tab, next: () => step('next'), swipe: () => step('swipe'), grid, alt, others, interrupt, quiet };

(async () => {
  const run = CASES[process.argv[2]];
  if (!run) throw new Error('ca: ' + Object.keys(CASES).join(' | '));
  await run();
  console.log(failed ? `FAIL=${failed}` : 'FAIL=0');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
