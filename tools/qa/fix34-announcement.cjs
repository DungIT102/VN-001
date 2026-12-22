/**
 * fix34-announcement.cjs — FIX-34 T01-N1, N2, N3, N4 và phần đo 320px của T01-A3.
 * Fixture: templates/index.qa-fix-34.json (section mix, solo, zero, lone, long, play). Chỉ đo trong sáu section này.
 *
 * Chạy (từ tools/, theme dev bật):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/fix34-announcement.cjs
 * Tham số: env ENGINE=chromium|firefox|webkit (mặc định chromium); SHOT_DIR=<thư mục> chụp từng thanh ở 320/375/1440.
 * Phiên hết hạn: env STORE_PASSWORD.
 * Viewport: N1 375, 414, 767, 768, 1440 · N2 375, 1440 · N3 375, 414, 767 · N4 768, 1440 · A3 320. Dưới 768 là isMobile + hasTouch.
 * Slide đang ngoài khung đo so với chính slide đó (quy đổi về vị trí của track).
 * Mã thoát: 0 PASS, 1 FAIL (kể cả thiếu phần tử), 2 lỗi công cụ (429, trang không có section, quá 100 s).
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');

const ENGINE = process.env.ENGINE || 'chromium';
const SHOT_DIR = process.env.SHOT_DIR || '';
const PAGE_PATH = '/?view=qa-fix-34';
const KEYS = ['mix', 'solo', 'zero', 'lone', 'long', 'play'];
const LONG_HEADING = 'Only Today Sale Up to 80%';
const TOLERANCE = 0.5;
const CENTER_TOLERANCE = 1;
const SINGLE_GUTTER = 36;
let browser = null;
let failures = 0;

const check = (ok, label, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} :: ${JSON.stringify(data)}`);
};
const sectionSelector = (key) => `.shopify-section[id^="shopify-section-template"][id$="__${key}"]`;
const round = (n) => Math.round(n * 100) / 100;

const contextFor = (width) => {
  const isTouch = width < 768;
  const options = { hasTouch: isTouch };
  if (isTouch && ENGINE !== 'firefox') options.isMobile = true;
  return options;
};

const readSections = (page) => page.evaluate((keys) => {
  const r2 = (n) => Math.round(n * 100) / 100;
  const box = (r) => ({ l: r2(r.left), r: r2(r.right), t: r2(r.top), b: r2(r.bottom), w: r2(r.width), h: r2(r.height) });
  const rect = (el) => (el ? box(el.getBoundingClientRect()) : null);
  const lines = (el) => {
    if (!el) return [];
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map(box);
  };
  const overflow = (el) => (el ? { sw: el.scrollWidth, cw: el.clientWidth, display: getComputedStyle(el).display } : null);
  const unit = (root, slide) => {
    const p = root.querySelector('.announcement-bar__item');
    const heading = root.querySelector('.announcement-bar__heading');
    const text = root.querySelector('.announcement-bar__text');
    const button = [...root.querySelectorAll('.announcement-bar__more')].find((b) => !b.closest('dialog'));
    return {
      name: heading ? heading.textContent.trim() : null,
      slide: rect(slide),
      slideOverflow: overflow(slide),
      p: overflow(p),
      pDisplay: p ? getComputedStyle(p).display : null,
      heading: rect(heading),
      headingLines: lines(heading),
      text: text && getComputedStyle(text).display !== 'none' ? rect(text) : null,
      textLines: lines(text),
      button: button ? { display: getComputedStyle(button).display, ...rect(button) } : null,
      glyph: button ? rect(button.querySelector('svg')) : null,
    };
  };
  const out = {};
  for (const key of keys) {
    const s = document.querySelector(`.shopify-section[id^="shopify-section-template"][id$="__${key}"]`);
    if (!s) { out[key] = null; continue; }
    const all = (q) => [...s.querySelectorAll(q)];
    const bar = s.querySelector('.announcement-bar');
    const slides = all('.carousel__slide');
    out[key] = {
      bars: all('.announcement-bar').length,
      sliders: all('carousel-slider').length,
      dialogs: all('dialog').length,
      arrows: all('.announcement-bar__more').length,
      listItems: all('.announcement-bar__list-item').map((li) => {
        const get = (q) => (li.querySelector(q) ? li.querySelector(q).textContent.trim() : null);
        const link = li.querySelector('.announcement-bar__list-link');
        return { heading: get('.announcement-bar__list-heading'), text: get('.announcement-bar__list-text'), link: link ? link.getAttribute('href') : null };
      }),
      slideLabels: slides.map((e) => e.getAttribute('aria-label')),
      texts: all('.announcement-bar__text').map((e) => ({ t: e.textContent.trim(), display: getComputedStyle(e).display })),
      bar: rect(bar),
      track: rect(s.querySelector('.carousel__track')),
      pause: rect(s.querySelector('.carousel__pause')),
      units: slides.length ? slides.map((e) => unit(e, e)) : (bar ? [unit(bar, null)] : []),
    };
  }
  return out;
}, KEYS);

const isShown = (b) => Boolean(b) && b.display !== 'none' && b.w > 0 && b.h > 0;
const centerOf = (r) => (r.l + r.r) / 2;
/** Độ dời ngang đưa slide ngoài khung về vị trí của track; thanh đơn = 0. */
const shiftOf = (section, u) => (u.slide && section.track ? section.track.l - u.slide.l : 0);
const unitLabel = (key, u, i) => `${key}[${i}] "${u.name}"`;

/** Gọi fn cho từng slide/thanh đơn; section hay đơn vị thiếu thì ghi FAIL. */
function eachUnit(data, key, prefix, expected, fn) {
  const section = data[key];
  const found = section ? section.units.length : 0;
  if (found !== expected) check(false, `${prefix} ${key} đủ ${expected} slide/thanh đơn`, { found });
  if (section) section.units.forEach((u, i) => fn(section, u, unitLabel(key, u, i), i));
}

function checkN1(width, data) {
  const isMobile = width < 768;
  const sections = KEYS.filter((k) => data[k]);
  const texts = sections.flatMap((k) => data[k].texts.map((x) => ({ k, ...x })));
  const headings = sections.flatMap((k) => data[k].units.map((u) => ({ k, height: u.heading ? u.heading.h : 0 })));
  const textOk = sections.length === KEYS.length && texts.length > 0 && texts.every((x) => (isMobile ? x.display === 'none' : x.display !== 'none'));
  check(textOk, `N1 ${width} mọi Text ${isMobile ? 'display:none' : 'khác display:none'} (6 section)`, texts.map((x) => `${x.k}:${x.display}`));
  check(headings.length > 0 && headings.every((x) => x.height > 0), `N1 ${width} mọi Heading cao > 0`, headings.map((x) => `${x.k}:${x.height}`));
}

function checkN2(width, data) {
  const count = (key, field, expected) => {
    const section = data[key];
    let actual = null;
    if (section) actual = Array.isArray(section[field]) ? section[field].length : section[field];
    check(actual === expected, `N2 ${width} ${key} ${field} = ${expected}`, { actual });
  };
  count('mix', 'slideLabels', 2);
  count('mix', 'arrows', 2);
  count('mix', 'dialogs', 1);
  count('mix', 'listItems', 2);
  const labels = data.mix ? data.mix.slideLabels : [];
  const labelsOk = labels.length === 2 && labels.every((label, i) => (label.match(/\d+/g) || []).join(',') === `${i + 1},2`);
  check(labelsOk, `N2 ${width} mix nhãn slide đếm 2`, labels);
  const singles = { solo: ['Solo A', 'Solo A message with link'], long: [LONG_HEADING, 'Long A message with link'] };
  for (const [key, [heading, text]] of Object.entries(singles)) {
    count(key, 'sliders', 0);
    count(key, 'arrows', 1);
    count(key, 'dialogs', 1);
    count(key, 'listItems', 1);
    const item = (data[key] && data[key].listItems[0]) || null;
    const ok = Boolean(item) && item.heading === heading && item.text === text && Boolean(item.link) && item.link.endsWith('/collections/all');
    check(ok, `N2 ${width} ${key} mục bảng đủ Heading, Text, link`, item);
  }
  count('lone', 'arrows', 0);
  count('lone', 'dialogs', 0);
  count('zero', 'bars', 0);
}

function checkArrowPosition(width, data, key, expected) {
  const isSingle = key === 'solo' || key === 'long';
  eachUnit(data, key, `N3 ${width}`, expected, (section, u, label) => {
    if (!isShown(u.button) || !section.bar || (!isSingle && !u.slide)) {
      check(false, `N3 ${width} ${label} mũi tên ở mép phải`, { button: u.button ? u.button.display : 'thiếu' });
    } else {
      const target = isSingle ? section.bar.r - SINGLE_GUTTER : u.slide.r;
      const diff = round(u.button.r - target);
      check(Math.abs(diff) <= TOLERANCE, `N3 ${width} ${label} mép phải nút = ${isSingle ? 'thanh-36' : 'slide'}`,
        { diff, buttonRight: round(u.button.r + shiftOf(section, u)), barRight: section.bar.r });
    }
    if (key === 'play') {
      const right = isShown(u.button) ? round(u.button.r + shiftOf(section, u)) : null;
      const ok = right !== null && Boolean(section.pause) && section.pause.w > 0 && right <= section.pause.l + TOLERANCE;
      check(ok, `N3 ${width} ${label} mép phải nút <= mép trái nút tạm dừng`, { buttonRight: right, pauseLeft: section.pause ? section.pause.l : null });
    }
    const off = u.heading && section.bar ? round(centerOf(u.heading) + shiftOf(section, u) - centerOf(section.bar)) : null;
    check(off !== null && Math.abs(off) <= CENTER_TOLERANCE, `N3 ${width} ${label} tâm Heading lệch tâm thanh <= 1`, { off });
  });
}

function checkN3(width, data) {
  checkArrowPosition(width, data, 'mix', 2);
  checkArrowPosition(width, data, 'play', 2);
  checkArrowPosition(width, data, 'solo', 1);
  checkArrowPosition(width, data, 'long', 1);
}

function checkN4(width, data) {
  for (const key of ['mix', 'play']) {
    eachUnit(data, key, `N4 ${width}`, 2, (section, u, label, i) => {
      check(isShown(u.button), `N4 ${width} ${label} nút hiện`, { display: u.button ? u.button.display : 'thiếu' });
      check(u.pDisplay === 'inline', `N4 ${width} ${label} p inline`, { display: u.pDisplay });
      if (i !== 0) return;
      const last = u.textLines[u.textLines.length - 1];
      const gap = last && u.glyph && isShown(u.button) ? round(u.glyph.l - last.r) : null;
      check(gap !== null && gap >= 12 && gap <= 20, `N4 ${width} ${label} Text->glyph 12-20px`, { gap });
    });
  }
  for (const key of ['solo', 'long']) {
    eachUnit(data, key, `N4 ${width}`, 1, (section, u, label) => {
      check(Boolean(u.button) && u.button.display === 'none', `N4 ${width} ${label} nút display:none`, { display: u.button ? u.button.display : 'thiếu' });
      const parts = [u.heading, u.text].filter(Boolean);
      const off = parts.length === 2 && section.bar
        ? round((Math.min(...parts.map((r) => r.l)) + Math.max(...parts.map((r) => r.r))) / 2 - centerOf(section.bar)) : null;
      check(off !== null && Math.abs(off) <= CENTER_TOLERANCE, `N4 ${width} ${label} tâm cụm Heading+Text lệch <= 1`, { off });
    });
  }
}

async function checkA3(page, data) {
  const doc = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  check(doc.sw <= doc.cw && doc.cw <= 320, 'A3 320 trang không tràn ngang', doc);
  const targets = [];
  if (data.long && data.long.units[0]) targets.push({ section: data.long, u: data.long.units[0], label: 'long' });
  const playUnit = data.play && data.play.units.find((u) => u.name === LONG_HEADING);
  if (playUnit) targets.push({ section: data.play, u: playUnit, label: 'play (slide dài)' });
  check(targets.length === 2, 'A3 320 đủ long và slide dài của play', { found: targets.map((t) => t.label) });
  for (const { section, u, label } of targets) {
    const boxes = [u.p, u.slideOverflow].filter(Boolean);
    check(Boolean(u.p) && boxes.every((b) => b.sw <= b.cw), `A3 320 ${label} p/slide scrollWidth <= clientWidth`, { p: u.p, slide: u.slideOverflow });
    const frame = u.slide || section.bar;
    const inside = u.headingLines.length > 0 && u.headingLines.every((r) => r.l >= frame.l - TOLERANCE && r.r <= frame.r + TOLERANCE
      && r.t >= section.bar.t - TOLERANCE && r.b <= section.bar.b + TOLERANCE);
    check(inside, `A3 320 ${label} chữ Heading nằm trong thanh/slide`, { frame: [frame.l, frame.r], lines: u.headingLines.map((r) => [r.l, r.r]) });
    const hits = isShown(u.button) ? u.headingLines.filter((r) => r.l < u.button.r - TOLERANCE && r.r > u.button.l + TOLERANCE
      && r.t < u.button.b - TOLERANCE && r.b > u.button.t + TOLERANCE).length : null;
    check(hits === 0, `A3 320 ${label} chữ Heading không giao nút`, { hits, button: u.button ? [u.button.l, u.button.r] : 'thiếu' });
  }
}

async function checkDialogText(page) {
  const section = page.locator(sectionSelector('mix'));
  const label = 'N1 375 Text trong bảng của mix hiện';
  try {
    await section.locator('.announcement-bar__more').first().click({ timeout: 5000 });
    await section.locator('dialog[open]').waitFor({ timeout: 5000 });
  } catch (e) {
    check(false, label, { error: e.message.split('\n')[0] });
    return;
  }
  await settle(page);
  const list = await section.locator('.announcement-bar__list-text').evaluateAll((els) => els.map((e) => ({
    t: e.textContent.trim(), display: getComputedStyle(e).display, height: Math.round(e.getBoundingClientRect().height),
  })));
  check(list.length > 0 && list.every((x) => x.display !== 'none' && x.height > 0), label, list);
}

async function shoot(page, width) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  for (const key of KEYS) {
    const bar = page.locator(`${sectionSelector(key)} .announcement-bar`);
    if (await bar.count() === 0) continue;
    await bar.first().screenshot({ path: path.join(SHOT_DIR, `fix34-${ENGINE}-${width}-${key}.png`), timeout: 5000 })
      .catch((e) => console.log(`INFO ảnh ${width} ${key} lỗi: ${e.message.split('\n')[0]}`));
  }
}

async function measure(width) {
  const opened = await openPreview({ path: PAGE_PATH, browserName: ENGINE, viewport: { width, height: 900 }, contextOptions: contextFor(width) });
  browser = opened.browser;
  const { page, status } = opened;
  await settle(page);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const data = await readSections(page);
  const missing = KEYS.filter((k) => !data[k]);
  if (missing.length === KEYS.length) throw new Error(`Không có section fixture nào (HTTP ${status}, ${page.url()})`);
  check(status === 200 && missing.length === 0, `N2 ${width} trang 200, đủ 6 section fixture`, { status, missing });

  if (width === 320) {
    await checkA3(page, data);
  } else {
    checkN1(width, data);
    if (width === 375 || width === 1440) checkN2(width, data);
    if (width < 768) checkN3(width, data);
    else checkN4(width, data);
  }
  if (SHOT_DIR && [320, 375, 1440].includes(width)) await shoot(page, width);
  if (width === 375) await checkDialogText(page);
  await browser.close();
  browser = null;
}

const watchdog = setTimeout(async () => {
  console.error('TOOL-ERROR quá 100 s');
  if (browser) await browser.close().catch(() => {});
  process.exit(2);
}, 100000);

(async () => {
  try {
    for (const width of [320, 375, 414, 767, 768, 1440]) await measure(width);
    console.log(`RESULT ${failures ? 'FAIL' : 'PASS'} (${ENGINE}), số điều kiện trượt: ${failures}`);
    process.exitCode = failures ? 1 : 0;
  } catch (e) {
    console.error(`TOOL-ERROR ${e.message}`);
    process.exitCode = 2;
  } finally {
    clearTimeout(watchdog);
    if (browser) await browser.close().catch(() => {});
  }
})();
