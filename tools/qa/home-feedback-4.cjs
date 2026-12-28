/**
 * home-feedback-4.cjs: góp ý vòng 4 (docs/tasks/home-feedback-4.md): slideshow vuốt ngang, video tắt tiếng, ô vị trí, bộ một sản phẩm có video.
 * Chạy: [QA_BASE=http://127.0.0.1:9239 | PREVIEW_THEME_ID=193390805288 STORE_PASSWORD=...] [QA_SHOTS=<thư mục>]
 *   node tools/qa/home-feedback-4.cjs [chromium|firefox|webkit] [1440|768|375|320]
 * Ca "one" cần templates/index.qa-hf4.json (chỉ theme dev); thiếu thì in CHƯA KIỂM. Vuốt thật chỉ đo được ở Chromium.
 * Thoát: 0 đạt, 1 có FAIL, 2 lỗi môi trường.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const path = require('path');
const { openPreview } = require('./preview.cjs');

const [, , engine = 'chromium', w = '1440'] = process.argv;
const wide = +w >= 768;
const touch = !wide && engine !== 'firefox';
let failures = 0;
const check = (name, ok, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${w} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}`);
};
const info = (name, data) => console.log(`INFO ${engine} ${w} ${name} ${JSON.stringify(data)}`);
const open = (url) => openPreview({
  path: url, browserName: engine, viewport: { width: +w, height: wide ? 900 : 812 },
  contextOptions: touch ? { isMobile: true, hasTouch: true } : {},
});

(async () => {
  const errors = [];
  const { browser, page } = await open('/');
  page.on('pageerror', (e) => errors.push(e.message));
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const press = (loc) => (touch ? loc.tap() : loc.click());
  const shot = async (name) => { if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `hf4-${engine}-${w}-${name}.png`) }); };
  const index = () => page.evaluate(() => [...document.querySelectorAll('.slideshow .carousel__dot')].findIndex((d) => d.getAttribute('aria-current') === 'true'));

  /* 1. Slideshow */
  await until(() => customElements.get('carousel-slider'));
  await page.evaluate(() => scrollTo(0, 0));
  const pause = page.locator('.slideshow .carousel__pause').first();
  if (await pause.count()) await press(pause);
  const layout = () => page.evaluate(() => {
    const root = document.querySelector('.slideshow');
    const track = root.querySelector('.carousel__track');
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const seen = (e) => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden';
    const controls = [...root.querySelectorAll('.carousel__pause, .carousel__dots')].filter(seen).map(box);
    const frame = box(track);
    const slide = [...track.querySelectorAll('.carousel__slide')].map((s) => ({ s, r: box(s) })).find(({ r }) => Math.abs(r.l - frame.l) < 2 && Math.abs(r.t - frame.t) < 2);
    const texts = slide ? [...slide.s.querySelectorAll('h1, h2, h3, p, a')].filter((e) => e.offsetWidth && e.textContent.trim()).map(box) : [];
    const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
    const all = { l: Math.min(...controls.map((c) => c.l)), t: Math.min(...controls.map((c) => c.t)), r: Math.max(...controls.map((c) => c.r)), b: Math.max(...controls.map((c) => c.b)) };
    return {
      snap: getComputedStyle(track).scrollSnapType, size: [track.clientWidth, track.clientHeight],
      row: all.r - all.l > all.b - all.t, gap: Math.round(frame.b - all.b), off: Math.round((all.l + all.r) / 2 - (frame.l + frame.r) / 2),
      covered: texts.filter((t) => controls.some((c) => hit(t, c))).length, texts: texts.length, page: document.documentElement.scrollWidth - innerWidth,
    };
  });
  const now = await layout();
  if (wide) check('1 from 48em: vertical track, column of marks', /^y/.test(now.snap) && !now.row, now);
  else check('1 below 48em: horizontal track, one centered row at the bottom', /^x/.test(now.snap) && now.row && now.gap >= 0 && now.gap <= 40 && Math.abs(now.off) <= 2, now);
  check('1 marks do not cover the text, page does not scroll sideways', now.texts > 0 && now.covered === 0 && now.page <= 0, [now.texts, now.covered, now.page]);
  await shot('slideshow');
  if (!wide) {
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.waitForTimeout(500);
    const large = await layout();
    check('1 text at 200%: not covered, no sideways scroll', large.covered === 0 && large.page <= 0, large);
    await shot('slideshow-200');
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await page.waitForTimeout(400);
  }
  if (touch && engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    // từng điểm chạm: synthesizeScrollGesture không cuộn gì trên trang này
    const swipe = async (dx, dy) => {
      const from = { x: dx < 0 ? +w - 40 : 160, y: 500 };
      const at = (i) => [{ x: from.x + (dx * i) / 12, y: from.y + (dy * i) / 12 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (let i = 1; i <= 12; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    // theme review: thanh xem trước đè nút dừng, Playwright cuộn trang để bấm; không về đầu trang thì cú vuốt rơi ra ngoài slideshow
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
    const first = await index();
    await swipe(-260, 0); await page.waitForTimeout(1200);
    const second = await index();
    check('1 a sideways swipe changes the slide', second === first + 1, [first, second]);
    await swipe(0, -260); await page.waitForTimeout(900);
    const y = await page.evaluate(() => scrollY);
    check('1 an upward swipe scrolls the page at once', y > 100 && (await index()) === second, { y });
    await page.evaluate(() => scrollTo(0, 0));
  }
  if (+w === 768 || +w === 375) {
    const dot = page.locator('.slideshow .carousel__dot').nth(1);
    await press(dot);
    await page.waitForTimeout(1200);
    await page.setViewportSize({ width: wide ? 700 : 900, height: 812 });
    await page.waitForTimeout(1200);
    const after = await layout();
    check('1 crossing 48em keeps slide 2 and turns the axis', (await index()) === 1 && (wide ? /^x/ : /^y/).test(after.snap) && after.texts > 0, [await index(), after.snap, after.texts]);
    await page.setViewportSize({ width: +w, height: wide ? 900 : 812 });
    await page.waitForTimeout(900);
  }

  /* 2. The position in the look window */
  const gallery = page.locator('shoppable-gallery').first();
  await gallery.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(1000);
  await press(gallery.locator('[data-look-open]').first());
  await until(() => document.querySelector('[data-look-product-content] [name=add]'));
  await press(gallery.locator('[data-look-step="1"]'));
  await page.waitForTimeout(500);
  const pill = await gallery.evaluate((g) => {
    const e = g.querySelector('[data-look-status]');
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const hits = [...g.querySelectorAll('[data-look-step], dialog[open] .overlay-dialog__close')].filter((o) => { const b = o.getBoundingClientRect(); return b.width && b.left < r.right && r.left < b.right && b.top < r.bottom && r.top < b.bottom; }).length;
    return { text: e.textContent, border: s.borderTopColor, style: s.borderTopStyle, width: s.borderTopWidth, color: s.color, bg: s.backgroundColor, radius: s.borderTopLeftRadius, shadow: s.boxShadow !== 'none', box: [r.left, r.top, r.right, r.bottom].map(Math.round), hits };
  });
  const clear = pill.width === '0px' || pill.style === 'none' || /, 0\)$|\/ 0\)$/.test(pill.border);
  check('2 position: no visible border, rounded, clear of the buttons', /\d/.test(pill.text) && clear && parseFloat(pill.radius) >= 8 && pill.hits === 0 && pill.box[0] >= 0 && pill.box[2] <= +w, pill);
  await shot('position');
  const sound = await page.evaluate(() => [...document.querySelectorAll('video')].map((v) => [v.className, v.muted]));
  check('3 every video on the page is muted', sound.length > 0 && sound.every((v) => v[1]), sound);
  check('no page error', errors.length === 0, errors);
  await browser.close();

  /* 3. A look with one product: with a video it opens the window, without one it is a link */
  const one = await open('/?view=qa-hf4');
  const items = await one.page.evaluate(() => [...document.querySelectorAll('shoppable-gallery [data-look]')].map((l) => ({ video: !!l.querySelector('[data-look-video]'), opens: !!l.querySelector('[data-look-open]'), template: !!l.querySelector('[data-look-template]'), badge: !!l.querySelector('.b-gallery-image__badge') })));
  if (!items.some((i) => i.video && !i.badge)) info('CHƯA KIỂM: trang không có bộ một sản phẩm kèm video', items);
  else {
    const p = one.page;
    check('one: a video opens the window, no video stays a link', items.filter((i) => !i.badge).every((i) => i.opens === i.video && i.template === i.video), items);
    const link = p.locator('[data-look]:has([data-look-video]):not(:has(.b-gallery-image__badge)) [data-look-open]').first();
    await link.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await p.waitForTimeout(1000);
    await press(link);
    const shown = await p.waitForFunction(() => document.querySelector('[data-look-product-content] [name=add]'), null, { timeout: 15000 }).then(() => true, () => false);
    await p.waitForTimeout(900);
    const state = await p.evaluate(() => {
      const d = document.querySelector('dialog[open]');
      const v = d?.querySelector('[data-look-slot="media"] video');
      return { video: !!v, muted: v?.muted, playing: v && !v.paused, toggle: !!d?.querySelector('[data-video-toggle]:not([hidden])'), thumbs: d?.querySelectorAll('[data-look-product]').length, slot: d?.querySelector('[data-look-slot="thumbs"]').offsetHeight };
    });
    check('one: the window has the muted player with its button, no thumbnails', shown && state.video && state.muted && state.toggle && state.thumbs === 0, state);
    if (process.env.QA_SHOTS) await p.screenshot({ path: path.join(process.env.QA_SHOTS, `hf4-${engine}-${w}-one.png`) });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    check('one: Escape closes and gives the focus back', await p.evaluate(() => !document.querySelector('dialog[open]') && document.activeElement.matches('[data-look-open]')));
    const click = await p.evaluate(() => [...document.querySelectorAll('video-player[data-mode=click] video')].map((v) => [v.hasAttribute('muted'), v.muted]));
    check('3 click video: sound follows the HTML', click.every(([html, live]) => html === live), click);
  }
  await one.browser.close();
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI', e.message); process.exit(2); });
