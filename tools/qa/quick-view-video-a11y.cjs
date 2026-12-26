/**
 * quick-view-video-a11y.cjs - PRD-29 T03b C-A1: khả năng truy cập của video trong xem nhanh.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/quick-view-video-a11y.cjs <chromium|firefox|webkit> <bề rộng ≥ 768> <ca,ca> [handle,handle]
 * Ca: names (tên trình phát), tab (Tab và Shift+Tab trọn vòng từ mỗi slide), keys (Space phát, dừng; mũi tên trên video và
 *     trên thanh thời gian), overlap (nút carousel với trình phát, cỡ mục tiêu, không tự phát), axe (từng slide, bỏ nội dung
 *     trong iframe nhưng vẫn kiểm thẻ iframe), text200 (cỡ chữ gốc 200 %), narrow (mở rồi thu cửa sổ về 320)
 * Ca short: cửa sổ thấp (HEIGHT=600), cỡ chữ thường. HEIGHT=<px> đổi chiều cao cửa sổ (mặc định 900).
 * FONT=32 (chỉ Firefox): cỡ chữ mặc định của trình duyệt, media query em đổi theo như người dùng thật; text200 không giả lập nữa.
 * WebKit: QA_BASE=https://127.0.0.1:9242 QA_MEDIA_ORIGIN=https://dev-somehow.myshopify.com. OUT=<thư mục> chụp ảnh.
 * BREAK=noguard|low : bản hỏng cố ý (bỏ guardHiddenVideos; kéo nút xuống đáy), ca tab và overlap PHẢI FAIL.
 * Thoát 0 đạt / 1 trượt / 2 môi trường.
 */
const { openPreview, settle, safeGoto, safeRequest, QA_BASE } = require('./preview.cjs');
const axeSource = require('axe-core').source;
const [, , engine = 'chromium', widthArg = '1440', casesArg = 'names,overlap,axe,tab,keys,text200,narrow', handlesArg = 'qa-3d,qa-video'] = process.argv;
const HANDLES = handlesArg.split(',');
const LIST = '/collections/qa-test?view=qa-quick-view';
const MEDIA_ORIGIN = process.env.QA_MEDIA_ORIGIN || '';
const D = 'dialog[open]';
const MAX_TABS = 80;

let failures = 0;
let page, context, cdp;
const say = (state, name, got) => { if (state === 'FAIL') failures++; console.log(`${state} ${name} | ${JSON.stringify(got)}`); };
const check = (name, ok, got) => say(ok ? 'PASS' : 'FAIL', name, got);
const shot = (name) => (process.env.OUT ? page.screenshot({ path: `${process.env.OUT}/a11y-${name}-${engine}-${widthArg}.png` }) : null);

const pageOf = {};
async function visit(handle) {
  for (let i = 1; i <= 5 && !pageOf[handle]; i++) {
    const res = await safeRequest(context.request, 'get', `${QA_BASE}${LIST}&page=${i}`);
    if (res.status() !== 200) throw new Error(`MÔI TRƯỜNG danh sách ${res.status()}`);
    if (new RegExp(`/products/${handle}["?]`).test(await res.text())) pageOf[handle] = `${LIST}&page=${i}`;
  }
  if (!pageOf[handle]) throw new Error('không thấy thẻ ' + handle);
  const res = await safeGoto(page, QA_BASE + pageOf[handle], { waitUntil: 'load' });
  if (res.status() !== 200 || page.url().includes('/password')) throw new Error(`MÔI TRƯỜNG trang ${res.status()} ${page.url()}`);
}
async function open(handle) {
  await visit(handle);
  const link = page.locator(['$="/products/' + handle, '*="/products/' + handle + '?'].map((m) => `a.product-card__icon--quick-view[href${m}"]`).join(', ')).first();
  await link.scrollIntoViewIfNeeded();
  await link.focus();
  await page.keyboard.press('Enter');
  await page.locator(`${D} .quick-view`).waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction((d) => document.querySelector(d + ' carousel-slider')?.slides, D, { timeout: 10000 });
  await settle(page, D);
  return page.evaluate((d) => [...document.querySelectorAll(d + ' .carousel__slide')].map((s) => (s.querySelector('iframe') ? 'iframe' : s.querySelector('video') ? 'video' : 'img')), D);
}
// Chuyển slide bằng bàn phím: focus chấm, Enter
async function goTo(i) {
  await page.locator(`${D} .carousel__dot`).nth(i).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(([d, n]) => {
    const c = document.querySelector(d + ' carousel-slider');
    const track = c.querySelector('.carousel__track').getBoundingClientRect();
    return c.index === n && Math.abs(c.slides[n].getBoundingClientRect().left - track.left) < 1;
  }, [D, i], { timeout: 8000 });
  await page.waitForTimeout(200); // IntersectionObserver gỡ inert sau khung hình kế tiếp
  await settle(page, D);
}
// Phần tử đang focus: loại, có thuộc slide khuất không, có thấy không
const focused = () => page.evaluate((d) => {
  const el = document.activeElement;
  if (!el || el === document.body) return { k: 'BODY' };
  const dialog = document.querySelector(d);
  const slide = el.closest('.carousel__slide');
  const c = dialog && dialog.querySelector('carousel-slider');
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 40);
  const hit = document.elementFromPoint(x, y);
  const kinds = [['.overlay-dialog__close', 'X'], ['.carousel__prev', 'prev'], ['.carousel__next', 'next'], ['.carousel__dot', 'dot'], ['.carousel__track', 'track'], ['video', 'video'], ['iframe', 'iframe']];
  const kind = kinds.find(([s]) => el.matches(s));
  return {
    k: kind ? kind[1] : el.tagName.toLowerCase() + (el.name ? `[${el.name}]` : el.className ? '.' + String(el.className).split(' ')[0] : ''),
    outside: !dialog || !dialog.contains(el),
    hidden: !!slide && c.slides.indexOf(slide) !== c.index,
    covered: !hit || !(el === hit || el.contains(hit) || hit.contains(el)),
  };
}, D);
const axFocus = async () => {
  if (!cdp) return '';
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const n = nodes.filter((x) => x.properties?.some((p) => p.name === 'focused' && p.value.value === true)).pop();
  return n ? `${n.role?.value}:${n.name?.value}` : '';
};
const compress = (list) => list.reduce((out, k) => { const last = out[out.length - 1]; if (last && last[0] === k) last[1]++; else out.push([k, 1]); return out; }, []).map(([k, n]) => (n > 1 ? `${k}×${n}` : k)).join(' > ');

const cases = {
  async names(h) {
    const kinds = await open(h);
    const players = await page.evaluate((d) => [...document.querySelectorAll(d + ' video, ' + d + ' iframe')].map((el) => ({ tag: el.tagName, ariaLabel: el.getAttribute('aria-label'), title: el.getAttribute('title'), autoplay: el.hasAttribute('autoplay') || /autoplay=1/.test(el.src || ''), imgNoAlt: el.querySelectorAll('img:not([alt])').length, slide: el.closest('.carousel__slide').getAttribute('aria-label') })), D);
    const media = await page.evaluate(async (handle) => { const r = await fetch(`/products/${handle}.js`); if (!r.ok) return [r.status]; const p = await r.json(); return [p.title, ...p.media.filter((m) => /video/.test(m.media_type)).map((m) => ({ type: m.media_type, alt: m.alt }))]; }, h);
    check(`names ${h}`, players.length > 0 && players.every((p) => (p.ariaLabel || p.title || '').trim() && !p.autoplay && !p.imgNoAlt), { kinds, players, media });
    console.log(`INFO dialog: ${await page.evaluate((d) => { const x = document.querySelector(d); return document.getElementById(x.getAttribute('aria-labelledby'))?.textContent; }, D)}`);
    console.log((await page.locator(`${D} carousel-slider`).ariaSnapshot()).slice(0, 1800));
  },

  async tab(h) {
    const kinds = await open(h);
    say('INFO', `tab ${h}: focus khi mở`, await focused());
    for (let i = 0; i < kinds.length; i++) {
      for (const key of ['Tab', 'Shift+Tab']) {
        await goTo(i);
        const seen = [];
        const bad = [];
        const start = `${D} .carousel__dot:nth-child(${i + 1})`;
        let isBack = false;
        while (!isBack && seen.length < MAX_TABS) {
          await page.keyboard.press(key);
          const f = await focused();
          seen.push(f.k);
          if (engine === 'firefox' && f.k === 'BODY') { await page.locator(D).focus(); seen.push('(đặt lại ở dialog)'); if (key === 'Shift+Tab') { await page.locator(`${D} button[name=add]`).last().focus(); seen.push('add'); } }
          if (f.k !== 'BODY' && (f.outside || f.hidden || f.covered)) bad.push(f);
          isBack = await page.evaluate((s) => document.activeElement === document.querySelector(s), start);
        }
        const has = (k) => seen.includes(k);
        const slideKept = await page.evaluate((d) => document.querySelector(d + ' carousel-slider').index, D);
        const ok = isBack && has('X') && bad.length === 0 && has('video') === (kinds[i] === 'video') && has('iframe') === (kinds[i] === 'iframe') && slideKept === i;
        check(`${key} ${h} slide ${i + 1} (${kinds[i]})`, ok, { vòng: compress(seen), khép: isBack, slide: slideKept + 1, ...(bad.length ? { bad: bad.slice(0, 4) } : {}) });
      }
    }
    await page.keyboard.press('Escape');
    await settle(page);
    say('INFO', `tab ${h}: sau Esc`, await page.evaluate(() => ({ open: !!document.querySelector('dialog[open]'), focus: document.activeElement.className })));
  },

  async keys(h) {
    const kinds = await open(h);
    const i = kinds.indexOf('video');
    if (i < 0) return say('SKIP', `keys ${h}`, 'không có video tải lên');
    await goTo(i);
    const video = page.locator(`${D} video`);
    const read = () => video.evaluate((v, d) => ({ paused: v.paused, t: +v.currentTime.toFixed(2), dur: +(v.duration || 0).toFixed(1), slide: document.querySelector(d + ' carousel-slider').index + 1, focus: document.activeElement === v }), D);
    await video.evaluate((v) => { v.muted = true; });
    for (let n = 0; n < 30 && (await focused()).k !== 'video'; n++) await page.keyboard.press('Tab');
    await settle(page, D);
    await shot(`focus-video-${h}`);
    say('INFO', `keys ${h}: vòng focus`, await video.evaluate((v) => { const s = getComputedStyle(v); return { visible: v.matches(':focus-visible'), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, offset: s.outlineOffset, padding: s.padding, bg: getComputedStyle(v.closest('.quick-view__media')).backgroundColor }; }));
    if (engine === 'webkit') await page.keyboard.press('Tab');
    const start = await read();
    await page.keyboard.press('Space');
    await page.waitForFunction((d) => { const v = document.querySelector(d + ' video'); return !v.paused && v.currentTime > 0.3; }, D, { timeout: 8000 }).catch(() => {});
    const playing = await read();
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    const paused = await read();
    check(`keys ${h}: Space phát rồi dừng`, start.paused && !playing.paused && paused.paused, { start, playing, paused });
    // Từng điểm dừng bên trong trình phát: phím mũi tên làm gì
    for (let n = 0; n < 12 && (await focused()).k === 'video'; n++) {
      const name = await axFocus();
      for (const key of ['ArrowRight']) {
        const before = await read();
        const volume = await video.evaluate((v) => v.volume);
        await page.keyboard.press(key);
        await page.waitForTimeout(900); // cuộn mượt sang slide khác, nếu có
        const after = await read();
        const volumeAfter = await video.evaluate((v) => v.volume);
        say('INFO', `keys ${h}: ${key} ở điểm dừng ${n + 1} "${name}"`, { t: [before.t, after.t], slide: [before.slide, after.slide], volume: [volume, volumeAfter], focus: (await focused()).k });
        check(`keys ${h}: ${key} ở điểm dừng ${n + 1} của trình phát không đổi slide`, after.slide === before.slide, name);
        if (/slider/i.test(name)) check(`keys ${h}: ${key} chỉnh được "${name}", không đổi slide`, after.slide === before.slide && (after.t !== before.t || volume !== volumeAfter), { t: [before.t, after.t], slide: [before.slide, after.slide] });
        if (after.slide !== before.slide) {
          await goTo(i);
          for (let m = 0; m < 30 && (await focused()).k !== 'video'; m++) await page.keyboard.press('Tab');
          for (let m = 0; m < n; m++) await page.keyboard.press('Tab');
        }
      }
      await page.keyboard.press('Tab');
    }
  },

  async overlap(h) {
    const kinds = await open(h);
    for (let i = 0; i < kinds.length; i++) {
      await goTo(i);
      const got = await page.evaluate((d) => {
        const c = document.querySelector(d + ' carousel-slider');
        const player = c.slides[c.index].querySelector('video, iframe, img');
        const p = player.getBoundingClientRect();
        const rects = [...c.querySelectorAll('.carousel__button, .carousel__dots')].map((b) => b.getBoundingClientRect());
        const top = Math.min(...rects.map((r) => r.top)), bottom = Math.max(...rects.map((r) => r.bottom));
        const center = document.elementFromPoint(p.left + p.width / 2, p.top + p.height / 2);
        return { khung: [p.width, p.height].map(Math.round), nútCáchĐáy: Math.round(p.bottom - bottom), nútCáchGiữa: Math.round(top - (p.top + p.height / 2)), giữaLàTrìnhPhát: center === player };
      }, D);
      if (kinds[i] !== 'img') {
        await page.waitForTimeout(kinds[i] === 'iframe' ? 3500 : 800); // giao diện YouTube không có tín hiệu sẵn sàng
        await shot(`player-${h}-${i + 1}-${kinds[i]}`);
        // 72 px: thanh điều khiển gốc của Chromium; nút phát lớn cao tối đa 48 px quanh tâm
        check(`overlap ${h} slide ${i + 1} (${kinds[i]})`, got.nútCáchĐáy >= 72 && got.nútCáchGiữa >= 24 && got.giữaLàTrìnhPhát, got);
      }
    }
    const small = await page.evaluate((d) => [...document.querySelectorAll(`${d} :is(a[href], button, input, select, [tabindex="0"])`)].filter((el) => el.checkVisibility() && !el.closest('[inert]')).map((el) => { const box = (el.matches('input[type=radio], input[type=checkbox]') && el.labels?.[0]) || el; const r = box.getBoundingClientRect(); return { n: (el.getAttribute('aria-label') || el.textContent || el.name || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44), D);
    check(`mục tiêu ${h} ≥ 24`, small.every((x) => x.w >= 24 && x.h >= 24), { dưới44: small });
    const auto = await page.evaluate((d) => [...document.querySelectorAll(d + ' video')].map((v) => ({ paused: v.paused, t: v.currentTime })), D);
    check(`không tự phát ${h} (sau khi qua mọi slide)`, auto.every((v) => v.paused && v.t === 0), auto);
  },

  async axe(h) {
    const kinds = await open(h);
    for (let i = 0; i < kinds.length; i++) {
      await goTo(i);
      await page.evaluate((src) => { if (!window.axe) (0, eval)(src); }, axeSource);
      const res = await page.evaluate(async (d) => {
        const r = await window.axe.run(document.querySelector(d), { iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], resultTypes: ['violations', 'incomplete'] });
        const brief = (list) => list.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => ({ t: n.target.join(' '), msg: (n.any[0] || n.all[0] || n.none[0])?.message.slice(0, 120) })), n: v.nodes.length }));
        return { violations: brief(r.violations), incomplete: r.incomplete.map((v) => `${v.id}×${v.nodes.length}`), rules: r.passes.length };
      }, D);
      check(`axe ${h} slide ${i + 1} (${kinds[i]})`, res.violations.length === 0, res);
    }
  },

  async text200(h) {
    const kinds = await open(h);
    if (!process.env.FONT) await page.evaluate(() => { const px = parseFloat(getComputedStyle(document.documentElement).fontSize); document.documentElement.style.fontSize = px * 2 + 'px'; });
    await page.waitForTimeout(300);
    for (let i = 0; i < kinds.length; i++) {
      if (kinds[i] === 'img' && i > 0) continue;
      await goTo(i);
      await shot(`text200-${h}-${i + 1}-${kinds[i]}`);
      check(`text200 ${h} slide ${i + 1} (${kinds[i]})`, ...(await clipped()));
    }
  },

  async short(h) {
    const kinds = await open(h);
    for (let i = 0; i < kinds.length; i++) {
      if (kinds[i] === 'img' && i > 0) continue;
      await goTo(i);
      await shot(`short-${h}-${i + 1}-${kinds[i]}`);
      check(`short ${h} slide ${i + 1} (${kinds[i]})`, ...(await clipped()));
    }
  },

  async narrow(h) {
    const kinds = await open(h);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(500);
    for (let i = 0; i < kinds.length; i++) {
      if (kinds[i] === 'img' && i > 0) continue;
      await goTo(i);
      await shot(`narrow320-${h}-${i + 1}-${kinds[i]}`);
      check(`narrow320 ${h} slide ${i + 1} (${kinds[i]})`, ...(await clipped()));
    }
    await page.setViewportSize({ width: +widthArg, height: +(process.env.HEIGHT || 900) });
  },
};

// Nút carousel và X nằm trọn trong khung, không đè nhau, không đè thanh điều khiển video; khung không cuộn ngang
async function clipped() {
  const got = await page.evaluate((d) => {
    const dialog = document.querySelector(d);
    const c = dialog.querySelector('carousel-slider');
    const box = (el) => el.getBoundingClientRect();
    const frame = box(dialog.querySelector('.quick-view__media')), body = box(dialog.querySelector('.overlay-dialog__body'));
    // phần của khung ảnh còn thấy trong hộp thoại (dưới 48em hộp thoại cuộn dọc nên không tính là cắt)
    const isLocked = getComputedStyle(dialog.querySelector('.overlay-dialog__body')).overflowY === 'hidden';
    const media = isLocked ? { left: Math.max(frame.left, body.left), right: Math.min(frame.right, body.right), top: Math.max(frame.top, body.top), bottom: Math.min(frame.bottom, body.bottom) } : frame;
    const player = box(c.slides[c.index].querySelector('video, iframe, img'));
    const controls = [...c.querySelectorAll('.carousel__button, .carousel__dot')];
    const cut = controls.filter((el) => { const r = box(el); return r.left < media.left - 1 || r.right > media.right + 1 || r.top < media.top - 1 || r.bottom > media.bottom + 1; }).map((el) => el.getAttribute('aria-label'));
    const bottom = Math.max(...controls.map((el) => box(el).bottom)), top = Math.min(...controls.map((el) => box(el).top));
    const x = box(dialog.querySelector('.overlay-dialog__close'));
    const hitsX = controls.filter((el) => { const r = box(el); return r.left < x.right && r.right > x.left && r.top < x.bottom && r.bottom > x.top; }).length;
    const scrollers = [document.documentElement, dialog, ...dialog.querySelectorAll('.overlay-dialog__panel, .overlay-dialog__body, .quick-view, .quick-view__info')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => `${el.className || el.tagName} ${el.scrollWidth}/${el.clientWidth}`);
    const lost = Math.round(player.bottom - media.bottom); // phần đáy trình phát (thanh điều khiển) bị cắt
    return { loại: c.slides[c.index].querySelector('video, iframe, img').tagName, cut, lost, hitsX, ngang: scrollers, X: [x.left, x.top, x.width, x.height].map(Math.round), trìnhPhát: [player.width, player.height].map(Math.round), nútTrên: Math.round(top - player.top), nútCáchĐáy: Math.round(player.bottom - bottom) };
  }, D);
  const isClear = got.loại === 'IMG' || got.nútCáchĐáy >= 72 || got.nútCáchĐáy <= -Math.abs(got.trìnhPhát[1]) || got.nútTrên >= got.trìnhPhát[1];
  return [got.cut.length === 0 && got.lost <= 1 && got.hitsX === 0 && got.ngang.length === 0 && isClear, got];
}

(async () => {
  let browser;
  ({ browser, context, page } = await openPreview({ path: LIST, browserName: engine, viewport: { width: +widthArg, height: +(process.env.HEIGHT || 900) }, noPopup: true, launchOptions: process.env.FONT ? { firefoxUserPrefs: { 'font.size.variable.x-western': +process.env.FONT } } : {} }));
  try {
    if (engine === 'chromium') { cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable'); }
    if (process.env.BREAK === 'noguard') {
      await page.route(/\/quick-view\.js/, async (route) => {
        const res = await route.fetch();
        const js = await res.text();
        const out = js.replace('slides.forEach((slide) => observer.observe(slide));', '');
        if (out === js) throw new Error('BREAK không áp được');
        console.log('BREAK áp: noguard');
        await route.fulfill({ response: res, body: out });
      });
    }
    if (process.env.BREAK === 'low') await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>.carousel.quick-view__carousel--video .carousel__controls{bottom:16px!important;margin:0 auto!important}</style>')));
    if (MEDIA_ORIGIN) {
      await page.route((u) => u.searchParams.get('section_id') === 'quick-view', async (route) => {
        const res = await route.fetch();
        const html = (await res.text()).replace(/(<source[^>]*src=")(?:https?:)?(?:\/\/[^/"]+)?(\/cdn\/[^"]+\.mp4)/g, `$1${MEDIA_ORIGIN}$2`);
        await route.fulfill({ response: res, body: html }).catch(() => {});
      });
    }
    for (const name of casesArg.split(',')) for (const h of HANDLES) {
      try { await cases[name](h); } catch (e) {
        if (/BLOCKED_429|MÔI TRƯỜNG/.test(e.message)) throw e;
        await shot(`error-${name}-${h}`);
        check(`${name} ${h}: chạy trọn ca`, false, e.message.split('\n').slice(0, 3).join(' '));
      }
    }
  } finally { await browser.close(); }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI MÔI TRƯỜNG', e.message); process.exit(2); });
