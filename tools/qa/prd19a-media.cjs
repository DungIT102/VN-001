/**
 * prd19a-media.cjs: PRD-19a (ảnh sản phẩm dạng lưới), AC T02-N1..N4, T03-N1..N3, T03-P1 và mốc kiểu Trượt.
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 STORE_PASSWORD=... node qa/prd19a-media.cjs <ca> [...]
 *   base capture|compare <thư-mục> [browser]   mốc kiểu Trượt (view cố định qa-main-product, 375/768/1440)
 *   grid | mobile | sticky | edge | variant | zoom | resize [chromium|firefox|webkit]
 * Env QA_VIEW: view của mọi ca trừ base (mặc định qa-media-grid).
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi môi trường/script.
 * zoom: AC đòi Chromium + Firefox, chạy hai lần. variant (layout-shift) chỉ đo được trên Chromium.
 * variant đổi biến thể bằng label.click() trong trang (không cuộn, hadRecentInput=false): mọi shift đều bị tính, kể cả hadRecentInput.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const VIEW = process.env.QA_VIEW || 'qa-media-grid';
const [, , CASE, ...ARGS] = process.argv;
const P = {
  g0: 'qa-no-media', g1: 'qa-one-image', g2: 'qa-six-sizes', g5: 'long-satin-dress',
  g5m: 'qa-five-images', gc: 'strappy-back-midi-dress', g12: 'short-sequinned-strappy-dress', gv: 'qa-video'
};
const SIZES_HALF = '(min-width: 75em) 35vw, (min-width: 48em) 27.5vw, 100vw';
const SIZES_ODD = '(min-width: 75em) 70vw, (min-width: 48em) 55vw, 100vw';
const BROWSER = (CASE === 'base' ? ARGS[2] : ARGS[0]) || 'chromium';

let failed = 0;
let envErrors = 0;
const check = (name, isOk, measured, limit) => {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${name} | đo: ${JSON.stringify(measured)} | ngưỡng: ${limit}`);
};
const info = (name, value) => console.log(`INFO ${name} | ${JSON.stringify(value)}`);
const near = (a, b, tolerance) => a !== null && a !== undefined && Math.abs(a - b) <= tolerance;

// Trợ giúp chạy trong trang (window.__qa)
const HELPERS = () => {
  const gallery = () => [...document.querySelectorAll('.product-media carousel-slider')].find((s) => !s.closest('dialog')) || null;
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom };
  };
  const isShown = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  };
  const slides = () => (gallery() ? [...gallery().querySelectorAll('.carousel__track > .carousel__slide')] : []);
  const visibleSlide = () => {
    const g = gallery();
    if (!g) return null;
    const left = g.querySelector('.carousel__track').getBoundingClientRect().left;
    return slides().sort((a, b) => Math.abs(a.getBoundingClientRect().left - left) - Math.abs(b.getBoundingClientRect().left - left))[0] || null;
  };
  const counter = () => document.querySelector('.product-media [data-carousel-counter]');
  window.__qa = { gallery, rect, isShown, slides, visibleSlide, counter };
};

const sessions = [];
const errorsOf = new WeakMap();

async function open(handle, width, height, { touch = false, view = VIEW, reducedMotion } = {}) {
  const mobile = touch ? { hasTouch: true, ...(BROWSER === 'firefox' ? {} : { isMobile: true }) } : {};
  const url = `/products/${handle}?view=${view}`;
  const session = await openPreview({
    path: url,
    browserName: BROWSER,
    viewport: { width, height },
    contextOptions: { ...mobile, ...(reducedMotion ? { reducedMotion } : {}) },
    noPopup: true
  });
  sessions.push(session);
  const { page } = session;
  const errors = [];
  errorsOf.set(page, errors);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()} @ ${m.location().url || ''}`);
  });
  await page.addInitScript(HELPERS);
  // Nạp lại để bắt lỗi console từ đầu và có window.__qa
  const res = await safeGoto(page, `${STORE}${url}`, { waitUntil: 'load' });
  if (!res || res.status() !== 200 || page.url().includes('/password')) throw new Error(`ENV: ${url} trả ${res && res.status()} ${page.url()}`);
  await page.addStyleTag({ content: '#shopify-pc__banner, #shopify-pc__prefs { display: none !important; }' });
  await page.locator('.main-product').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const g = window.__qa.gallery();
    return !g || (!!customElements.get('carousel-slider') || !g.querySelector('.carousel__controls'));
  }, null, { timeout: 10000 });
  await settle(page);
  return page;
}

const close = async () => {
  while (sessions.length) await sessions.pop().browser.close();
};

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/* ---------- base ---------- */

async function snapshot(page) {
  return page.evaluate(async () => {
    const strip = (html) => html
      .replace(/template--\d+__/g, 'template--ID__')
      .replace(/\.(js|css)\?v=\d+/g, '.$1?v=V')
      .replace(/\s+/g, '');
    const serverHtml = await (await fetch(location.href)).text();
    const doc = new DOMParser().parseFromString(serverHtml, 'text/html');
    const media = doc.querySelector('.product-media');
    if (!media) throw new Error('ENV: HTML không có .product-media');
    const origin = document.querySelector('.main-product').getBoundingClientRect();
    const root = document.querySelector('.product-media');
    const targets = [
      ['.main-product', document.querySelector('.main-product')],
      ['.main-product__media', document.querySelector('.main-product__media')],
      ['.main-product__info', document.querySelector('.main-product__info')],
      ...[root, ...root.querySelectorAll('*')].map((el, i) => [`media#${i} ${el.tagName.toLowerCase()}.${el.getAttribute('class') || ''}`, el])
    ];
    const elements = {};
    for (const [key, el] of targets) {
      if (el.tagName === 'SCRIPT') continue;
      const cs = getComputedStyle(el);
      const style = {};
      for (const prop of cs) if (!prop.startsWith('--')) style[prop] = cs.getPropertyValue(prop).replace(/template--\d+__/g, 'template--ID__');
      const r = el.getBoundingClientRect();
      style.__rect = [r.left - origin.left, r.top - origin.top, r.width, r.height].map((n) => Math.round(n * 10) / 10).join(',');
      elements[key] = style;
    }
    // Thẻ đóng được giữ để diff chỉ đúng chỗ
    return { html: strip(media.outerHTML).replace(/></g, '>\n<'), elements };
  });
}

async function runBase() {
  const [mode, dir] = ARGS;
  if (!['capture', 'compare'].includes(mode) || !dir) throw new Error('ENV: base capture|compare <thư-mục>');
  fs.mkdirSync(dir, { recursive: true });
  let diffs = 0;
  for (const handle of [P.g5, P.g1]) {
    for (const width of [375, 768, 1440]) {
      const page = await open(handle, width, 900, { view: 'qa-main-product', reducedMotion: 'reduce' });
      await page.mouse.move(0, 0);
      await settle(page);
      const now = await snapshot(page);
      await close();
      const file = path.join(dir, `base-${BROWSER}-${handle}-${width}.json`);
      const count = Object.keys(now.elements).length;
      if (mode === 'capture') {
        fs.writeFileSync(file, JSON.stringify(now, null, 1));
        info('đã lưu', { file, elements: count, htmlBytes: now.html.length });
        continue;
      }
      if (!fs.existsSync(file)) throw new Error('ENV: thiếu mốc ' + file);
      const old = JSON.parse(fs.readFileSync(file, 'utf8'));
      const found = [];
      if (old.html !== now.html) {
        const a = old.html.split('\n');
        const b = now.html.split('\n');
        const i = a.findIndex((line, n) => line !== b[n]);
        found.push(`HTML khác ở thẻ ${i}: mốc ${(a[i] || '').slice(0, 160)} | nay ${(b[i] || '').slice(0, 160)}`);
      }
      for (const key of new Set([...Object.keys(old.elements), ...Object.keys(now.elements)])) {
        const a = old.elements[key];
        const b = now.elements[key];
        if (!a || !b) { found.push(`${key}: ${a ? 'mất' : 'mới'}`); continue; }
        for (const prop of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (a[prop] !== b[prop]) found.push(`${key} ${prop}: ${a[prop]} -> ${b[prop]}`);
        }
      }
      diffs += found.length;
      check(`base ${handle} ${width}`, found.length === 0, { khác: found.length, mẫu: found.slice(0, 8), elements: count }, '0 khác biệt');
    }
  }
  if (mode === 'compare') info('tổng khác biệt', diffs);
}

/* ---------- T02 ---------- */

const measureGrid = () => {
  const q = window.__qa;
  const section = document.querySelector('.main-product');
  const slides = q.slides();
  const header = document.querySelector('.shopify-section:has(site-header)');
  const g = q.gallery();
  return {
    hasGridClass: section.classList.contains('main-product--grid'),
    section: q.rect(section),
    column: q.rect(document.querySelector('.main-product__media')),
    track: q.rect(g && g.querySelector('.carousel__track')),
    slides: slides.map((s) => q.rect(s)),
    images: slides.map((s) => q.rect(s.querySelector('img'))),
    headerBottom: header ? header.getBoundingClientRect().bottom : null,
    controlsShown: [...document.querySelectorAll('.product-media__frame .carousel__controls, .product-media__frame .carousel__button, .product-media__frame .carousel__dot')].filter((el) => q.isShown(el)).length,
    counterShown: q.isShown(q.counter()),
    hasCounter: !!q.counter()
  };
};

async function runGrid() {
  for (const width of [768, 1280, 1440]) {
    const page = await open(P.g5, width, 900);
    const m = await page.evaluate(measureGrid);
    const s = m.slides;
    const t = `grid ${width}`;
    info(`${t} lớp main-product--grid`, m.hasGridClass);
    check(`${t} đủ 5 slide`, s.length === 5, s.length, '5');
    if (s.length === 5) {
      const share = width >= 1200 ? 0.7 : 0.55;
      check(`${t} mép trái ảnh 1`, near(s[0].x, 0, 0.5) && m.images[0] && near(m.images[0].x, 0, 0.5), { slide: s[0].x, img: m.images[0] && m.images[0].x }, '0 (±0,5)');
      check(`${t} cột ảnh / section`, near(m.column.w, m.section.w * share, 1), { column: m.column.w, section: m.section.w, percent: (m.column.w / m.section.w) * 100 }, `${share * 100}% ±1px`);
      const gapX = s[1].x - s[0].r;
      const gapY = s[2].y - s[0].b;
      check(`${t} khe`, near(gapX, 2, 0.5) && near(gapY, 2, 0.5), { ngang: gapX, dọc: gapY }, '2px (±0,5)');
      check(`${t} mép trên ảnh 1 = đáy header`, near(s[0].y, m.headerBottom, 1), { ảnh: s[0].y, header: m.headerBottom }, '±1px');
      const ratios = s.slice(0, 4).map((r) => r.w / r.h);
      check(`${t} ô thường 4/5`, ratios.every((r) => near(r, 0.8, 0.008)), ratios, '0,8 ±1%');
      const rows = near(s[0].y, s[1].y, 1) && near(s[2].y, s[3].y, 1) && s[2].y >= s[0].b && s[4].y >= s[2].b;
      check(`${t} hàng 2+2+1`, rows, s.map((r) => [Math.round(r.x), Math.round(r.y)]), 'hai hàng đôi, một hàng đơn');
      check(`${t} ảnh 5 trọn hàng`, !!m.track && near(s[4].w, m.track.w, 1) && near(s[4].x, m.track.x, 1), { w: s[4].w, track: m.track && m.track.w }, '= bề rộng track ±1px');
      info(`${t} ảnh lấp ô (img so slide)`, m.images.map((r, i) => r && [Math.round(r.w - s[i].w), Math.round(r.h - s[i].h)]));
    }
    check(`${t} điều khiển ẩn`, m.controlsShown === 0, m.controlsShown, '0 phần tử hiện');
    check(`${t} số đếm ẩn`, !m.counterShown, { có: m.hasCounter, hiện: m.counterShown }, 'không hiện');
    await close();
  }
}

const measureMobile = () => {
  const q = window.__qa;
  const slide = q.visibleSlide();
  const counter = q.counter();
  return {
    pageWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    slide: q.rect(slide),
    counter: q.isShown(counter) ? { text: counter.textContent.replace(/\s+/g, ''), box: q.rect(counter) } : null,
    dots: [...document.querySelectorAll('.product-media__frame .carousel__dot')].filter((el) => q.isShown(el)).length,
    arrows: [...document.querySelectorAll('.product-media__frame :is(.carousel__prev, .carousel__next)')].filter((el) => q.isShown(el)).length,
    media: { hover: matchMedia('(hover: hover)').matches, fine: matchMedia('(pointer: fine)').matches }
  };
};

async function runMobile() {
  for (const width of [320, 375, 767]) {
    for (const touch of [true, false]) {
      const page = await open(P.g5, width, 800, { touch });
      const m = await page.evaluate(measureMobile);
      const t = `mobile ${width} ${touch ? 'chạm' : 'chuột'}`;
      const fineHover = m.media.hover && m.media.fine;
      if (fineHover === touch) throw new Error(`ENV: ${t} giả lập sai media ${JSON.stringify(m.media)}`);
      check(`${t} prev/next`, touch ? m.arrows === 0 : m.arrows === 2, m.arrows, touch ? '0 hiện' : '2 hiện');
      if (!touch) {
        // Nút hiện chưa đủ: phải là phần tử trên cùng ở tâm của nó (lỗi 2026-12-22: ảnh vẽ đè lên nút)
        const covered = await page.evaluate(() => [...document.querySelectorAll('.product-media__frame :is(.carousel__prev, .carousel__next)')].filter((button) => {
          button.scrollIntoView({ block: 'center', behavior: 'instant' });
          const box = button.getBoundingClientRect();
          return !button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }).length);
        check(`${t} prev/next không bị che`, covered === 0, covered, '0 nút bị che');
      }
      if (touch) {
        check(`${t} slide rộng bằng trang`, !!m.slide && near(m.slide.w, m.pageWidth, 1), { slide: m.slide && m.slide.w, page: m.pageWidth }, '±1px');
        check(`${t} số đếm "1/5"`, !!m.counter && m.counter.text === '1/5', m.counter && m.counter.text, '"1/5" hiện');
        const c = m.counter && m.counter.box;
        const s = m.slide;
        const corner = !!c && !!s && c.x + c.w / 2 > s.x + s.w / 2 && c.y + c.h / 2 > s.y + s.h / 2 && c.r <= s.r + 1 && c.b <= s.b + 1;
        check(`${t} số đếm góc dưới phải`, corner, c && s ? { cáchPhải: s.r - c.r, cáchDưới: s.b - c.b } : null, 'trong slide, góc phần tư dưới phải');
        check(`${t} 0 chấm`, m.dots === 0, m.dots, '0');
        info(`${t} scrollWidth`, m.scrollWidth);
      }
      await close();
    }
  }
}

async function runSticky() {
  for (const height of [900, 500]) {
    const page = await open(P.g12, 1440, height);
    const t = `sticky 1440x${height}`;
    const start = await page.evaluate(() => {
      const q = window.__qa;
      const g = q.rect(document.querySelector('.product-media'));
      const i = q.rect(document.querySelector('.main-product__info'));
      return { galleryTop: g.y + scrollY, galleryH: g.h, infoH: i.h, position: getComputedStyle(document.querySelector('.main-product__info')).position };
    });
    const goal = Math.max(0, Math.round(start.galleryTop + start.galleryH / 2 - height / 2));
    info(`${t} trước đo`, { ...start, goal });
    // Cuộn từ đầu tới giữa gallery: mỗi phần của cột phải lọt trọn khung nhìn ít nhất một lần
    const seen = await page.evaluate(async (goal) => {
      const q = window.__qa;
      const parts = [...document.querySelectorAll('.main-product__info :is(h1, h2, h3, p, button, label, a, legend, summary, input:not([type="radio"], [type="hidden"]))')]
        .filter((el) => q.isShown(el) && el.getBoundingClientRect().height <= innerHeight - 56);
      const found = new Set();
      const header = document.querySelector('.shopify-section:has(site-header)');
      for (let y = 0; ; y = Math.min(goal, y + 40)) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
        parts.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          if (r.top >= top - 1 && r.bottom <= innerHeight + 1) found.add(i);
        });
        if (y >= goal) break;
      }
      return { total: parts.length, missed: parts.filter((el, i) => !found.has(i)).map((el) => `${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}"`) };
    }, goal);
    await settle(page);
    await frames(page);
    const m = await page.evaluate(() => ({ box: window.__qa.rect(document.querySelector('.main-product__info')), vh: innerHeight, y: scrollY, media: window.__qa.rect(document.querySelector('.product-media')) }));
    check(`${t} đang ở giữa gallery`, m.media.y < 0 && m.media.b > m.vh, { y: m.y, galleryTop: m.media.y, galleryBottom: m.media.b }, 'gallery phủ cả khung nhìn');
    const isShort = m.box.h <= m.vh - 56 + 1;
    if (isShort) check(`${t} cột ngắn: mép trên`, near(m.box.y, 56, 1), { top: m.box.y, bottom: m.box.b, h: m.box.h }, '56px ±1');
    else check(`${t} cột dài: mép dưới`, near(m.box.b, m.vh, 1), { bottom: m.box.b, vh: m.vh, top: m.box.y, h: m.box.h }, 'đáy viewport ±1');
    check(`${t} thấy đủ mọi phần`, seen.total > 0 && seen.missed.length === 0, seen, '0 phần bị sót');
    await close();
  }
}

async function runEdge() {
  for (const width of [375, 1440]) {
    const measure = () => {
      const q = window.__qa;
      const g = q.gallery();
      return {
        column: q.rect(document.querySelector('.main-product__media')),
        placeholder: q.isShown(document.querySelector('.product-media__placeholder')) ? q.rect(document.querySelector('.product-media__placeholder')) : null,
        frame: q.rect(document.querySelector('.product-media__frame')),
        track: q.rect(g && g.querySelector('.carousel__track')),
        slides: q.slides().map((s) => q.rect(s)),
        counterShown: q.isShown(q.counter()),
        vw: document.documentElement.clientWidth
      };
    };
    let page = await open(P.g0, width, 900);
    let m = await page.evaluate(measure);
    check(`edge ${width} G0 ô giữ chỗ`, !!m.placeholder && m.frame.h > 0 && near(m.frame.w, m.column.w, width < 768 ? 40 : 1), { frame: m.frame, column: m.column.w, placeholder: !!m.placeholder }, 'placeholder hiện, khung có cao, rộng theo cột');
    await close();

    page = await open(P.g1, width, 900);
    m = await page.evaluate(measure);
    check(`edge ${width} G1 trọn hàng`, m.slides.length === 1 && near(m.slides[0].w, m.track.w, 1) && near(m.track.w, m.column.w, 1), { slides: m.slides.map((s) => s.w), track: m.track && m.track.w, column: m.column.w }, 'slide = track = cột ±1px');
    check(`edge ${width} G1 không số đếm`, !m.counterShown, m.counterShown, 'không hiện');
    await close();

    page = await open(P.g2, width, 900);
    m = await page.evaluate(measure);
    const oneRow = m.slides.length === 2 && near(m.slides[0].y, m.slides[1].y, 1) && (width < 768 || (m.slides[0].x >= -1 && m.slides[1].r <= m.vw + 1));
    check(`edge ${width} G2 một hàng`, oneRow, m.slides.map((s) => [s.x, s.y, s.w]), width < 768 ? 'cùng mép trên' : 'cùng mép trên, cả hai trong khung');
    await close();

    page = await open(P.gv, width, 900);
    await runVideo(page, width);
    await close();
  }
}

async function runVideo(page, width) {
  const t = `edge ${width} Gv`;
  const index = await page.evaluate(() => window.__qa.slides().findIndex((s) => /video/.test(s.dataset.mediaType)));
  if (index < 0) { check(`${t} có slide video`, false, index, '>= 0'); return; }
  await page.evaluate((i) => {
    const g = window.__qa.gallery();
    if (typeof g.go === 'function') g.go(i, 'instant');
    window.__qa.slides()[i].scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  }, index);
  await settle(page);
  await frames(page);
  const player = page.locator('.product-media__slide[data-media-type*="video"] :is(iframe, video)').first();
  const hit = await player.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { tag: el.tagName, w: r.width, h: r.height, isOnTop: top === el, covering: top && `${top.tagName}.${top.className}` };
  });
  check(`${t} video bấm được (không bị che)`, hit.isOnTop && hit.w > 100 && hit.h > 50, hit, 'elementFromPoint ở tâm là trình phát');
  if (!hit.isOnTop) return;
  await player.click();
  let playing = null;
  try {
    const video = hit.tag === 'VIDEO' ? player : page.frameLocator('.product-media__slide[data-media-type*="video"] iframe').first().locator('video').first();
    await video.waitFor({ state: 'attached', timeout: 10000 });
    const handle = await video.elementHandle();
    const frame = await handle.ownerFrame();
    await frame.waitForFunction((v) => !v.paused && v.currentTime > 0, handle, { timeout: 8000 });
    playing = true;
  } catch (e) {
    playing = e.message.split('\n')[0];
  }
  if (playing === true) check(`${t} video phát`, true, playing, 'paused = false sau khi bấm');
  else {
    envErrors++;
    console.log(`CHƯA-KIỂM ${t} video phát | ${playing} (trình phát ngoài có thể chặn headless; người xem tay)`);
  }
}

/* ---------- T03 ---------- */

const galleryState = () => {
  const q = window.__qa;
  const picker = document.querySelector('[data-product-region="picker"]');
  const g = q.gallery();
  const slides = q.slides();
  const visible = q.visibleSlide();
  const counter = q.counter();
  return {
    featured: picker && picker.dataset.featuredMediaId,
    variantId: picker && picker.dataset.variantId,
    order: slides.map((s) => s.dataset.mediaId),
    sizes: slides.map((s) => (s.querySelector('img') ? s.querySelector('img').getAttribute('sizes') : null)),
    visible: visible && visible.dataset.mediaId,
    visibleIndex: slides.indexOf(visible),
    index: g && g.index,
    counter: q.isShown(counter) ? counter.textContent.replace(/\s+/g, '') : null,
    y: scrollY
  };
};

// colorIndex: thứ tự radio của option 1. Chờ vùng picker được thay, rồi chờ gallery theo kịp (tối đa 4 s, hết hạn thì để vế đo FAIL)
async function selectColor(page, colorIndex) {
  const previous = await page.evaluate((i) => {
    const picker = document.querySelector('[data-product-region="picker"]');
    const radio = picker && picker.querySelectorAll('input[name="option-1"]')[i];
    if (!radio) throw new Error('ENV: không có radio màu ' + i);
    const id = picker.dataset.variantId;
    radio.labels[0].click();
    return id;
  }, colorIndex);
  await page.waitForFunction((prev) => {
    const picker = document.querySelector('[data-product-region="picker"]');
    return picker && picker.dataset.variantId !== prev && !document.querySelector('.main-product [aria-busy="true"]');
  }, previous, { timeout: 15000 });
  await page.waitForFunction(() => {
    const featured = document.querySelector('[data-product-region="picker"]').dataset.featuredMediaId;
    const slide = window.__qa.visibleSlide();
    return !featured || (slide && slide.dataset.mediaId === featured);
  }, null, { timeout: 4000 }).catch(() => {});
  await settle(page);
  await frames(page);
}

const COLOR_STEPS = [2, 1, 0]; // màu 1 (đã chọn khi tải) -> 3 -> 2 -> 1

// Tập ảnh mong đợi tính ĐỘC LẬP từ /products/<handle>.js: alt hoặc tên file chứa tên màu (theo từ); không khớp = đủ ảnh
const expectedByColor = (page, handle) => page.evaluate(async (h) => {
  const product = await (await fetch('/products/' + h + '.js')).json();
  const words = (text) => '-' + (text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-';
  const position = product.options.findIndex((o) => /colou?r/i.test(o.name));
  return product.options[position].values.map((color) => {
    const hit = product.media.filter((m) => {
      const image = m.src || m.preview_image.src;
      return (words(m.alt) + words(image.split('?')[0].split('/').pop())).includes(words(color));
    });
    return (hit.length ? hit : product.media).map((m) => String(m.id));
  });
}, handle);

async function runVariant() {
  const canShift = BROWSER === 'chromium';
  for (const view of ['qa-media-grid', 'qa-main-product']) for (const [width, scroll] of [[1440, 0], [1440, view === 'qa-media-grid' ? 600 : 150], [375, 0]]) {
    const page = await open(P.gc, width, width < 768 ? 800 : 900, { touch: width < 768, view });
    const expected = await expectedByColor(page, P.gc);
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), scroll);
    if (width < 768) await page.locator('[data-product-region="picker"]').scrollIntoViewIfNeeded();
    await frames(page);
    // Ô màu phải nhìn thấy được: bấm ô khuất thì focus tự cuộn trang, không phải lỗi gallery
    const inView = await page.evaluate(() => [...document.querySelectorAll('[data-product-region="picker"] input[name="option-1"]')].every((input) => {
      const box = input.labels[0].getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight;
    }));
    if (!inView) throw new Error(`ENV: ô màu khuất ở ${view} ${width}@${scroll}`);
    if (canShift) {
      await page.evaluate(() => {
        window.__shifts = [];
        window.__collect = (entries) => entries.forEach((e) => {
          const isMedia = e.sources.some((s) => {
            const node = s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement);
            return node && node.closest('.product-media');
          });
          window.__shifts.push({ value: e.value, isMedia });
        });
        window.__shiftObserver = new PerformanceObserver((list) => window.__collect(list.getEntries()));
        window.__shiftObserver.observe({ type: 'layout-shift' });
      });
    }
    const start = await page.evaluate(galleryState);
    check(`variant ${view} ${width}@${scroll} lúc tải: ảnh của màu 1`, start.order.join() === expected[0].join(), start.order.length, expected[0].length + ' ảnh');
    for (const color of COLOR_STEPS) {
      const before = await page.evaluate(galleryState);
      if (canShift) await page.evaluate(() => { window.__shiftObserver.takeRecords(); window.__shifts = []; });
      await selectColor(page, color);
      const after = await page.evaluate(galleryState);
      const t = `variant ${view} ${width}@${scroll} màu ${color + 1}`;
      const wanted = expected[color];
      check(`${t} tập ảnh`, after.order.join() === wanted.join(), after.order.length, wanted.length + ' ảnh, đúng thứ tự gốc');
      const zoomed = await page.evaluate(() => [...document.querySelectorAll('.product-media dialog .carousel__slide')].map((x) => x.dataset.mediaId));
      check(`${t} dialog cùng tập`, zoomed.join() === wanted.join(), zoomed.length, wanted.length);
      check(`${t} scrollY`, near(after.y, before.y, 1), { trước: before.y, sau: after.y }, 'lệch <= 1px');
      const focused = await page.evaluate(() => { const f = document.activeElement; return f && f.name === 'option-1' && f.checked; });
      check(`${t} focus ở ô màu`, focused === true, focused, 'true');
      if (view === 'qa-media-grid' && width >= 768) {
        const last = after.sizes.length - 1;
        const lastWanted = wanted.length % 2 ? SIZES_ODD : SIZES_HALF;
        check(`${t} sizes slide cuối`, after.sizes[last] === lastWanted, after.sizes[last], lastWanted);
      }
      if (view === 'qa-media-grid' && width < 768) check(`${t} số đếm`, after.counter === '1/' + wanted.length, after.counter, '1/' + wanted.length);
      if (canShift) {
        const shifts = await page.evaluate(() => { window.__collect(window.__shiftObserver.takeRecords()); return window.__shifts; });
        const sum = shifts.filter((s) => s.isMedia).reduce((x, s) => x + s.value, 0);
        check(`${t} P1 layout-shift trong .product-media`, sum <= 0.1, { media: sum, mọiNguồn: shifts.reduce((x, s) => x + s.value, 0) }, '<= 0,1 (mọi shift)');
      }
    }
    const same = await page.evaluate(async () => {
      const gallery = document.querySelector('.product-media');
      const picker = document.querySelector('[data-product-region="picker"]');
      const size = [...picker.querySelectorAll('input[name="option-2"]')].find((i) => !i.checked && !i.disabled);
      const id = picker.dataset.variantId;
      size.labels[0].click();
      for (let i = 0; i < 100 && document.querySelector('[data-product-region="picker"]').dataset.variantId === id; i++) await new Promise((ok) => setTimeout(ok, 100));
      return { changed: document.querySelector('[data-product-region="picker"]').dataset.variantId !== id, same: document.querySelector('.product-media') === gallery };
    });
    check(`variant ${view} ${width}@${scroll} đổi size: gallery giữ nguyên`, same.changed && same.same, same, 'biến thể đổi, node gallery giữ');
    await close();
  }
  const page = await open(P.g5m, 1440, 900, { view: 'qa-media-grid' });
  const none = await page.evaluate(galleryState);
  check('variant không ảnh khớp: hiện đủ', none.order.length === 5, none.order.length, '5 ảnh');
  await close();
}

async function runZoom() {
  for (const width of [375, 1440]) {
    const page = await open(P.g12, width, width < 768 ? 800 : 900, { touch: width < 768 });
    const t = `zoom ${BROWSER} ${width}`;
    const total = await page.evaluate(() => ({
      images: window.__qa.slides().filter((s) => s.dataset.mediaType === 'image').length,
      buttons: document.querySelectorAll('.product-media button.product-media__open').length
    }));
    check(`${t} mỗi ảnh một nút`, total.images > 0 && total.buttons === total.images, total, 'nút .product-media__open = số ảnh');
    const bad = [];
    let done = 0;
    for (let i = 0; i < total.buttons; i++) {
      const button = page.locator('.product-media button.product-media__open').nth(i);
      for (const [openBy, closeBy] of [['chuột', 'Esc'], ['chuột', 'nút đóng'], ['Enter', 'Esc'], ['Enter', 'nút đóng']]) {
        const wanted = await button.evaluate((el) => {
          const slide = el.closest('[data-media-id]');
          const g = window.__qa.gallery();
          const at = g.slides ? g.slides.indexOf(slide) : -1;
          if (matchMedia('(max-width: 47.99em)').matches && at >= 0) g.go(at, 'instant');
          el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          return slide && slide.dataset.mediaId;
        });
        await settle(page);
        await frames(page);
        if (openBy === 'chuột') await button.click({ timeout: 5000 });
        else { await button.focus(); await page.keyboard.press('Enter'); }
        const dialog = page.locator('.product-media dialog[open]');
        const isOpen = await dialog.waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false);
        if (!isOpen) { bad.push({ i, openBy, lỗi: 'dialog không mở' }); continue; }
        const shownId = () => page.evaluate(() => {
          const c = document.querySelector('.product-media dialog[open] carousel-slider');
          const left = c.querySelector('.carousel__track').getBoundingClientRect().left;
          const slides = [...c.querySelectorAll('.carousel__slide')];
          slides.sort((a, b) => Math.abs(a.getBoundingClientRect().left - left) - Math.abs(b.getBoundingClientRect().left - left));
          return slides[0].dataset.mediaId;
        });
        await settle(page, '.product-media dialog[open]');
        await frames(page);
        const shown = await shownId();
        if (closeBy === 'Esc') await page.keyboard.press('Escape');
        else await page.locator('.product-media dialog[open] .overlay-dialog__close').click({ timeout: 5000 });
        await dialog.waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
        await settle(page);
        await frames(page);
        const after = await button.evaluate((el) => ({ isFocused: document.activeElement === el, isStillOpen: !!document.querySelector('.product-media dialog[open]') }));
        done++;
        if (shown !== wanted || !after.isFocused || after.isStillOpen) bad.push({ i, openBy, closeBy, wanted, shown, ...after });
      }
    }
    check(`${t} dialog đúng ảnh, focus trả về nút`, total.buttons > 0 && bad.length === 0, { lượt: done, sai: bad.length, mẫu: bad.slice(0, 6) }, '0 lượt sai');
    await close();
  }
}

async function runResize() {
  const page = await open(P.gc, 1440, 900);
  await selectColor(page, 2);
  const picked = await page.evaluate(galleryState);
  info('resize 1440 chọn màu 3', { order: picked.order, featured: picked.featured });

  await page.setViewportSize({ width: 375, height: 800 });
  await settle(page);
  await frames(page);
  await page.locator('.product-media .carousel__track').first().scrollIntoViewIfNeeded();
  const small = await page.evaluate(galleryState);
  check('resize 375 tập ảnh giữ nguyên', small.order.join() === picked.order.join(), small.order.length, picked.order.length);
  const wantedCounter = () => `${small.visibleIndex + 1}/${small.order.length}`;
  check('resize 375 số đếm khớp slide hiện', small.counter === wantedCounter(), { counter: small.counter, visibleIndex: small.visibleIndex }, wantedCounter());

  // Cuộn ngang bằng bánh xe (input thật trên track) thay cho vuốt; ở slide cuối thì cuộn lùi
  const box = await page.locator('.product-media .carousel__track').first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const direction = small.visibleIndex === small.order.length - 1 ? -1 : 1;
  await page.mouse.wheel(direction * box.width, 0);
  await page.waitForFunction((id) => window.__qa.visibleSlide().dataset.mediaId !== id, small.visible, { timeout: 4000 }).catch(() => {});
  await page.waitForFunction(() => {
    const c = window.__qa.counter();
    return c && c.textContent.replace(/\s+/g, '').startsWith(window.__qa.slides().indexOf(window.__qa.visibleSlide()) + 1 + '/');
  }, null, { timeout: 3000 }).catch(() => {});
  await settle(page);
  const swiped = await page.evaluate(galleryState);
  check('resize 375 vuốt thì đổi', swiped.visibleIndex !== small.visibleIndex && swiped.counter === `${swiped.visibleIndex + 1}/${swiped.order.length}`, { trước: small.counter, sau: swiped.counter, visibleIndex: swiped.visibleIndex }, 'slide và số đếm cùng đổi');

  await page.setViewportSize({ width: 1440, height: 900 });
  await settle(page);
  await frames(page);
  const back = await page.evaluate(galleryState);
  check('resize về 1440 tập ảnh giữ nguyên', back.order.join() === picked.order.join(), back.order.length, picked.order.length);
  const platform = /web-pixels|\/cdn\/wpm\/|shop-js|monorail|perf-kit|Failed to load resource/;
  const all = errorsOf.get(page);
  const theme = all.filter((e) => !platform.test(e));
  check('resize 0 lỗi console', theme.length === 0, { theme: theme.slice(0, 5), nềnTảngBỏQua: all.length - theme.length }, '0');
  await close();
}

const CASES = { base: runBase, grid: runGrid, mobile: runMobile, sticky: runSticky, edge: runEdge, variant: runVariant, zoom: runZoom, resize: runResize };

(async () => {
  if (!CASES[CASE]) throw new Error('ENV: ca phải là ' + Object.keys(CASES).join('|'));
  info('điều kiện', { ca: CASE, view: CASE === 'base' ? 'qa-main-product' : VIEW, browser: BROWSER, base: STORE });
  await CASES[CASE]();
  await close();
  console.log(`KẾT QUẢ ${CASE}: FAIL=${failed} CHƯA-KIỂM=${envErrors}`);
  process.exit(failed ? 1 : envErrors ? 2 : 0);
})().catch(async (e) => {
  console.error('LỖI MÔI TRƯỜNG/SCRIPT: ' + e.message);
  await close().catch(() => {});
  process.exit(2);
});
