/**
 * back-to-top.cjs - kiểm nút "Back to top" (AC-T01-N1, N2, N4, A3 của docs/tasks/back-to-top.md).
 *
 *   node tools/qa/back-to-top.cjs show  [chromium,firefox,webkit]     N1: vị trí nút ở S = 0, 400, 500 (375x812, 1440x900)
 *   node tools/qa/back-to-top.cjs press [chromium,firefox,webkit]     N2: bấm và Enter, mỗi cách hai lần
 *   node tools/qa/back-to-top.cjs still capture <tag> [browsers]      N4: chụp trạng thái (bật hoặc tắt) ra <BTT_OUT>/still-<tag>.json
 *   node tools/qa/back-to-top.cjs still compare --off <trước> <tắt>   N4 (i): bản trước so với bản tắt setting
 *   node tools/qa/back-to-top.cjs still compare --on <trước> <bật>    N4 (ii), (iii): bản trước hoặc tắt so với bản bật
 *   node tools/qa/back-to-top.cjs focus [chromium,firefox]            A3: Tab hết trang, không phần tử nào bị che trọn
 *
 * Trang thật mở qua tools/qa/preview.cjs (cần STORE_PASSWORD; setting bật/tắt do lead đẩy lên theme).
 * BTT_STATIC=<thư mục>: dùng trang tĩnh home.html, search.html, collection.html, product.html thay cho cửa hàng.
 * BTT_OUT: thư mục ghi kết quả chụp (mặc định thư mục tạm của hệ điều hành). BTT_PRODUCT: đường dẫn trang sản phẩm
 * (bắt buộc cho focus và still capture trên cửa hàng; thiếu thì in CHUA_KIEM và thoát khác 0).
 * Giới hạn của still (iii): chỉ đo phần tử thật có position: absolute; pseudo-element (::before, ::after) không có
 * rect trong DOM nên KHÔNG được đo, phải nhìn ảnh nếu nghi ngờ.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const STATIC = process.env.BTT_STATIC || '';
const OUT = process.env.BTT_OUT || os.tmpdir();
const PATHS = { home: '/', search: '/search', collection: '/collections/all', product: process.env.BTT_PRODUCT || '' };
const SIZES = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
const SHORT_SIZE = { width: 1440, height: 1400 };
const LINK = '.sn-back-to-top__link';
let failed = 0;
let unchecked = 0;

function report(ok, label, data) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${JSON.stringify(data)}`);
}

function hasProduct(command) {
  if (STATIC || PATHS.product) return true;
  unchecked += 1;
  console.log(`CHUA_KIEM ${command} product: thiếu BTT_PRODUCT`);
  return false;
}

async function open(name, browserName, viewport) {
  if (STATIC) {
    const pw = require('@playwright/test');
    const browser = await pw[browserName].launch();
    const page = await browser.newPage({ viewport });
    await page.goto(pathToFileURL(path.resolve(STATIC, `${name}.html`)).href, { waitUntil: 'load' });
    return { browser, page };
  }
  const { openPreview } = require('./preview.cjs');
  return openPreview({ path: PATHS[name], browserName, viewport, noPopup: true });
}

async function scrollTo(page, y) {
  await page.evaluate((top) => new Promise((done) => {
    window.scrollTo({ top, behavior: 'instant' });
    requestAnimationFrame(() => requestAnimationFrame(done));
  }), y);
}

const measureLink = (page) => page.evaluate((selector) => {
  const link = document.querySelector(selector);
  if (!link) return null;
  const rect = link.getBoundingClientRect();
  const round = (value) => Math.round(value * 100) / 100;
  return {
    display: getComputedStyle(link).display,
    opacity: getComputedStyle(link).opacity,
    visibility: getComputedStyle(link).visibility,
    top: round(rect.top),
    gapBottom: round(window.innerHeight - rect.bottom),
    gapLeft: round(rect.left),
    gapRight: round(document.documentElement.clientWidth - rect.right),
    size: `${round(rect.width)}x${round(rect.height)}`,
    innerHeight: window.innerHeight,
    scrollY: window.scrollY,
  };
}, LINK);

async function show(browserName) {
  for (const viewport of SIZES) {
    const { browser, page } = await open('home', browserName, viewport);
    for (const target of [0, 400, 500]) {
      await scrollTo(page, target);
      const got = await measureLink(page);
      const visible = !!got && got.opacity === '1' && got.visibility === 'visible';
      const ok = !!got && got.display !== 'none'
        && (target <= 400 ? got.top >= got.innerHeight : visible && Math.abs(got.gapBottom - 24) <= 1);
      report(ok, `show ${browserName} ${viewport.width} S=${target}`, got);
    }
    await browser.close();
  }
}

const activeName = (page) => page.evaluate(() => {
  const el = document.activeElement;
  return el ? `${el.tagName.toLowerCase()}.${el.className}` : '';
});

// WebKit on Windows never tabs to a plain link (not even with Alt): an explicit tabindex keeps the same order testable
const tabbableLinks = (page, browserName) => browserName === 'webkit'
  && page.evaluate(() => document.querySelectorAll('a[href]').forEach((a) => a.setAttribute('tabindex', '0')));

async function press(browserName) {
  for (const viewport of SIZES) {
    for (const mode of ['click', 'enter']) {
      const { browser, page } = await open('home', browserName, viewport);
      if (!await page.$(LINK)) {
        report(false, `press ${browserName} ${viewport.width} ${mode}`, { link: null });
        await browser.close();
        continue;
      }
      for (const round of [1, 2]) {
        await tabbableLinks(page, browserName);
        // Focus left by the previous round keeps the link hidden on purpose: drop it first
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await scrollTo(page, 1e6);
        if (mode === 'click') await page.click(LINK);
        else {
          await page.focus(LINK);
          await page.keyboard.press('Enter');
        }
        await page.waitForTimeout(300);
        const scrollY = await page.evaluate(() => window.scrollY);
        await page.keyboard.press('Tab');
        const active = await activeName(page);
        report(scrollY === 0 && active.includes('skip-link'), `press ${browserName} ${viewport.width} ${mode} lần ${round}`,
          { scrollY, active, url: page.url().replace(/^.*\//, '/') });
      }
      await browser.close();
    }
  }
}

const snapshot = (page) => page.evaluate((selector) => {
  const body = document.body.cloneNode(true);
  body.querySelectorAll('script').forEach((node) => node.remove());
  const link = document.querySelector(selector);
  const rects = [...document.body.querySelectorAll('*')]
    .filter((el) => !el.closest('.sn-back-to-top') && getComputedStyle(el).position === 'absolute' && el.getClientRects().length)
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { el: `${el.tagName.toLowerCase()}.${el.getAttribute('class') || ''}`, box: [r.x, r.y, r.width, r.height] };
    });
  return {
    html: body.outerHTML.replace(/>\s+</g, '><').replace(/\?v=\d+/g, ''),
    scrollHeight: document.documentElement.scrollHeight,
    linkDisplay: link ? getComputedStyle(link).display : null,
    rects,
  };
}, LINK);

async function capture(tag, browsers) {
  const result = {};
  for (const browserName of browsers) {
    const cases = [['search', SHORT_SIZE]];
    const names = hasProduct('still capture') ? ['home', 'collection', 'product'] : ['home', 'collection'];
    for (const name of names) for (const viewport of SIZES) cases.push([name, viewport]);
    for (const [name, viewport] of cases) {
      const { browser, page } = await open(name, browserName, viewport);
      await scrollTo(page, 0);
      result[`${browserName} ${name} ${viewport.width}`] = await snapshot(page);
      await browser.close();
    }
  }
  const file = path.join(OUT, `still-${tag}.json`);
  fs.writeFileSync(file, JSON.stringify(result));
  console.log(`đã ghi ${file}`);
}

function compare(mode, tagBefore, tagAfter) {
  const read = (tag) => JSON.parse(fs.readFileSync(path.join(OUT, `still-${tag}.json`), 'utf8'));
  const beforeAll = read(tagBefore);
  const afterAll = read(tagAfter);
  for (const [key, before] of Object.entries(beforeAll)) {
    const after = afterAll[key];
    if (!after) {
      report(false, `still ${key}`, { thiếu: tagAfter });
      continue;
    }
    const linkDisplay = [before.linkDisplay, after.linkDisplay];
    const added = before.linkDisplay === null && after.linkDisplay !== null;
    if (mode === '--off') {
      report(before.linkDisplay === null && after.linkDisplay === null && before.html === after.html,
        `still (i) HTML giống nhau ${key}`, { linkDisplay, dài: [before.html.length, after.html.length] });
    } else if (key.includes(' search ')) {
      report(added && after.linkDisplay === 'none' && before.scrollHeight === after.scrollHeight,
        `still (ii) trang ngắn ${key}`, { scrollHeight: [before.scrollHeight, after.scrollHeight], linkDisplay });
    } else {
      const moved = before.rects.filter((item, index) => !after.rects[index]
        || item.box.some((value, side) => Math.abs(value - after.rects[index].box[side]) > 0.5));
      report(added && after.linkDisplay !== 'none' && !moved.length && before.rects.length === after.rects.length,
        `still (iii) không dịch ${key}`, { linkDisplay, phầnTử: before.rects.length, dịch: moved.slice(0, 5).map((item) => item.el) });
    }
  }
}

const focusState = (page) => page.evaluate((selector) => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  if (el.dataset.bttSeen) return { done: true };
  el.dataset.bttSeen = '1';
  if (el.matches(`.skip-link, ${selector}`)) return { skip: true, isLink: el.matches(selector) };
  // A visually hidden radio or checkbox is seen and clicked through its label: the labels count as the control
  const parts = [el, ...(el.labels || [])];
  const points = parts.flatMap((part) => {
    const r = part.getBoundingClientRect();
    return [[r.x + r.width / 2, r.y + r.height / 2], [r.x + 2, r.y + 2], [r.right - 2, r.y + 2], [r.x + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]];
  });
  const hits = points.map(([x, y]) => document.elementFromPoint(x, y));
  return {
    el: `${el.tagName.toLowerCase()}.${el.getAttribute('class') || ''}`,
    own: hits.filter((hit) => hit && parts.some((part) => part.contains(hit))).length,
    byButton: hits.filter((hit) => hit && hit.closest(selector)).length,
  };
}, LINK);

async function focus(browserName) {
  const names = hasProduct(`focus ${browserName}`) ? ['collection', 'home', 'product'] : ['collection', 'home'];
  for (const name of names) {
    for (const viewport of SIZES) {
      const { browser, page } = await open(name, browserName, viewport);
      const label = `focus ${browserName} ${name} ${viewport.width}`;
      const link = await measureLink(page);
      if (!link || link.display === 'none') {
        report(false, label, { link: link && link.display });
        await browser.close();
        continue;
      }
      await tabbableLinks(page, browserName);
      let count = 0;
      let reachedLink = false;
      const covered = [];
      for (let step = 0; step < 600; step += 1) {
        await page.keyboard.press('Tab');
        const state = await focusState(page);
        if (!state || state.done) break;
        if (state.isLink) reachedLink = true;
        if (state.skip) continue;
        count += 1;
        if (!state.own) covered.push(state);
      }
      report(reachedLink && count > 0 && !covered.length, label,
        { reachedLink, phầnTử: count, bịCheTrọn: covered.length, byButton: covered.filter((item) => item.byButton).length, ví_dụ: covered.slice(0, 5) });
      await browser.close();
    }
  }
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const list = (value, fallback) => (value || fallback).split(',');
  if (command === 'still' && rest[0] === 'capture' && rest[1]) await capture(rest[1], list(rest[2], 'chromium,firefox,webkit'));
  else if (command === 'still' && rest[0] === 'compare' && ['--off', '--on'].includes(rest[1]) && rest[3]) compare(rest[1], rest[2], rest[3]);
  else if (command === 'show') for (const name of list(rest[0], 'chromium,firefox,webkit')) await show(name);
  else if (command === 'press') for (const name of list(rest[0], 'chromium,firefox,webkit')) await press(name);
  else if (command === 'focus') for (const name of list(rest[0], 'chromium,firefox')) await focus(name);
  else {
    console.error('usage: node tools/qa/back-to-top.cjs show|press|focus [browsers] | still capture <tag> [browsers] | still compare --off|--on <tagBefore> <tagAfter>');
    process.exit(2);
  }
  console.log(`FAIL=${failed} CHUA_KIEM=${unchecked}`);
  const uncheckedCode = unchecked ? 3 : 0;
  process.exitCode = failed ? 1 : uncheckedCode;
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
