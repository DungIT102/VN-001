/**
 * reveal-on-scroll.cjs - kiểm hiệu ứng trượt khi cuộn (AC-T01-N1, N3, N5 của docs/tasks/reveal-on-scroll.md).
 *
 *   node tools/qa/reveal-on-scroll.cjs n1 [chromium,firefox,webkit]   dịch chuyển ở 25 % / 50 % / 75 % / 100 % khoảng entry
 *   node tools/qa/reveal-on-scroll.cjs n3 [browsers]                  reduced-motion và không hỗ trợ: cuộn mỗi 200 px
 *   node tools/qa/reveal-on-scroll.cjs n5 [browsers]                  link #id (bấm và tải thẳng), so với lúc gỡ thuộc tính
 *   node tools/qa/reveal-on-scroll.cjs steady [browsers]              cuộn xuống từng 25 px, giữa quãng trượt đổi scroll-padding-bottom
 *                                                                     của html từ auto sang 81px (như thanh mua hiện): dy không được tăng
 *
 * Git Bash: đặt MSYS_NO_PATHCONV=1 trước lệnh (không thì ROS_PATH=/... bị đổi thành đường dẫn Windows); ROS_STATIC khi đó
 * phải là đường dẫn kiểu C:/..., ví dụ: MSYS_NO_PATHCONV=1 ROS_STATIC=C:/tmp/ros node tools/qa/reveal-on-scroll.cjs n1
 *
 * Trang thật mở qua tools/qa/preview.cjs (cần STORE_PASSWORD), đường dẫn ROS_PATH (mặc định /?view=qa-home-h1).
 * ROS_STATIC=<thư mục>: dùng trang tĩnh page.html (và unsupported.html cho ca không hỗ trợ) thay cho cửa hàng.
 */
const path = require('path');
const { pathToFileURL } = require('url');

const STATIC = process.env.ROS_STATIC || '';
const PAGE_PATH = process.env.ROS_PATH || '/?view=qa-home-h1';
const SIZES = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
const ATTRIBUTE = 'data-reveal-on-scroll';
const ALLOWED = ':scope > :is(.s-rich-text, .s-faq, .s-contact-form, .featured-collections, .s-collection-tabs, .s-media-columns, .s-press-quotes, .product-recommendations, .trust-icons, .s-video)';
const KEYFRAMES = 'sn-reveal-on-scroll-in';
const STEP = 25;
/** What snippets/sticky-buy.liquid gives html while the buy bar shows (measured at 375 px). */
const BAR_PADDING = '81px';
let failed = 0;
let skipped = 0;
const measuredAt25 = new Set();

function report(ok, label, data) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${JSON.stringify(data)}`);
}

function skip(label, reason) {
  skipped += 1;
  console.log(`SKIP ${label} (${reason})`);
}

/** Runs while the page is parsed: removes the attribute ("off") and gives the heading target its id. */
function prepare({ attribute, off, heading }) {
  const apply = () => {
    const main = document.getElementById('MainContent');
    if (off && main && main.hasAttribute(attribute)) main.removeAttribute(attribute);
    const title = heading && !document.getElementById(heading.id) && document.querySelector(heading.selector);
    if (title) title.id = heading.id;
  };
  new MutationObserver(apply).observe(document, { childList: true, subtree: true, attributes: true });
}

async function open(browserName, viewport, { file = 'page.html', contextOptions = {} } = {}) {
  if (STATIC) {
    const browser = await require('../node_modules/@playwright/test')[browserName].launch();
    const context = await browser.newContext({ viewport, ...contextOptions });
    const page = await context.newPage();
    const url = pathToFileURL(path.resolve(STATIC, file)).href;
    await page.goto(url);
    return { browser, context, page, url };
  }
  const { openPreview } = require('./preview.cjs');
  const opened = await openPreview({ path: PAGE_PATH, browserName, viewport, contextOptions, noPopup: true });
  return { ...opened, url: opened.page.url().split('#')[0] };
}

const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const scrollToY = async (page, y) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await frames(page);
};
const supports = (page) => page.evaluate(() => CSS.supports('animation-timeline: view()'));

/** Translation and opacity of every section of <main>. */
const states = (page) => page.evaluate(() => [...document.querySelectorAll('#MainContent > .shopify-section')].map((section) => {
  const style = getComputedStyle(section);
  return {
    dy: style.transform === 'none' ? 0 : Math.round(new DOMMatrix(style.transform).m42 * 100) / 100,
    transform: style.transform,
    opacity: style.opacity,
  };
}));

const animationNames = (page, ids) => page.evaluate((list) => list.map((id) => getComputedStyle(document.getElementById(id)).animationName), ids);
const go = (page, url) => (STATIC
  ? page.goto(url, { waitUntil: 'load' })
  : require('./preview.cjs').safeGoto(page, url, { waitUntil: 'load' }));

/** Position of every section without the effect. */
async function layout(page) {
  await scrollToY(page, 0);
  return page.evaluate(({ attribute, allowed }) => {
    const main = document.getElementById('MainContent');
    const had = main.hasAttribute(attribute);
    main.removeAttribute(attribute);
    const result = {
      had,
      max: document.documentElement.scrollHeight - window.innerHeight,
      height: window.innerHeight,
      sections: [...main.querySelectorAll(':scope > .shopify-section')].map((section, index) => ({
        id: section.id,
        name: section.firstElementChild?.classList[0] || section.firstElementChild?.tagName.toLowerCase(),
        top: section.getBoundingClientRect().top + window.scrollY,
        height: section.getBoundingClientRect().height,
        selected: index > 0 && section.querySelector(allowed) !== null && section.querySelector('.b-custom-liquid') === null,
      })),
    };
    if (had) main.setAttribute(attribute, '');
    return result;
  }, { attribute: ATTRIBUTE, allowed: ALLOWED });
}

/** Entry range of a section, measured from the real viewport edges: the CSS sets inset 0, so scroll-padding must not count. */
const entryRange = (info, section) => ({
  start: section.top - info.height,
  span: Math.min(section.height, info.height),
});

async function n1(browserName, viewport) {
  const { browser, page } = await open(browserName, viewport);
  const tag = `${browserName} ${viewport.width}`;
  const supported = await supports(page);
  console.log(`INFO ${tag} CSS.supports(animation-timeline: view()) = ${supported}`);
  const info = await layout(page);
  report(info.had, `n1 ${tag} main has ${ATTRIBUTE}`, info.had);
  for (const [index, section] of info.sections.entries()) {
    const { start, span } = entryRange(info, section);
    const measured = {};
    const opacities = new Set();
    for (const percent of [25, 50, 75, 100]) {
      const y = Math.round(start + (span * percent) / 100);
      if (y < 0 || y > info.max) continue;
      await scrollToY(page, y);
      const state = (await states(page))[index];
      measured[percent] = state.dy;
      opacities.add(state.opacity);
    }
    const label = `n1 ${tag} #${index + 1} ${section.name} h=${Math.round(section.height)} ${section.selected ? 'selected' : 'excluded'}`;
    if (!Object.keys(measured).length) {
      skip(label, 'khoảng entry nằm ngoài vùng cuộn được');
      continue;
    }
    if (supported && section.selected && 25 in measured) measuredAt25.add(section.name);
    const still = Object.entries(measured).every(([percent, dy]) => Math.abs(dy) < 0.1 || (supported && section.selected && percent < 50));
    const moves = !(supported && section.selected && 25 in measured) || (measured[25] > 0 && measured[25] <= 24);
    const ok = still && moves && [...opacities].join() === '1';
    if (ok && !supported) skip(label, 'trình duyệt không hỗ trợ view(), tính theo n3');
    else if (ok && !(25 in measured)) skip(label, 'không đo được mốc 25 %');
    else report(ok, label, { dy: measured, opacity: [...opacities] });
  }
  await browser.close();
}

async function scrollAll(page, label) {
  const info = await layout(page);
  const selected = info.sections.filter((section) => section.selected).length;
  if (!info.had || !selected) return report(false, label, { attribute: info.had, selected, reason: 'không có gì để kiểm' });
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const moved = [];
  for (let y = 0; y <= max + 199; y += 200) {
    await scrollToY(page, Math.min(y, max));
    (await states(page)).forEach((state, index) => {
      if (state.transform !== 'none' || state.opacity !== '1') moved.push({ y, index, ...state });
    });
  }
  report(!moved.length, label, { steps: Math.ceil(max / 200) + 1, moved: moved.slice(0, 5) });
}

/** Positive control for n3: without reduced motion, a supporting browser does animate the selected sections. */
async function control(browserName, viewport) {
  const { browser, page } = await open(browserName, viewport);
  const label = `n3 ${browserName} control (không reduce)`;
  if (await supports(page)) {
    const ids = (await layout(page)).sections.filter((section) => section.selected).map((section) => section.id);
    const names = await animationNames(page, ids);
    report(ids.length > 0 && names.every((name) => name === KEYFRAMES), label, { selected: ids.length, animationName: [...new Set(names)] });
  } else {
    skip(label, 'trình duyệt không hỗ trợ view()');
  }
  await browser.close();
}

async function n3(browserName, viewport) {
  if (viewport.width !== 1440) return;
  await control(browserName, viewport);
  const reduced = await open(browserName, viewport, { contextOptions: { reducedMotion: 'reduce' } });
  await scrollAll(reduced.page, `n3 ${browserName} reduced-motion`);
  await reduced.browser.close();
  const other = await open(browserName, viewport, { file: 'unsupported.html' });
  const supported = await supports(other.page);
  if (!STATIC && supported) {
    // WebKit keeps the stylesheet in memory across a reload and never asks the route: give the link a new address.
    let swapped = 0;
    await other.context.route((url) => url.pathname.endsWith('/compiled_assets/styles.css'), async (route) => {
      const response = await route.fetch();
      const css = await response.text();
      const next = css.replaceAll('@supports (animation-timeline: view())', '@supports (stf-not-a-property: none)');
      if (next !== css) swapped += 1;
      await route.fulfill({ response, body: next });
    });
    await other.context.route((url) => url.href.split('#')[0] === other.url, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace(/(compiled_assets\/styles\.css\?)/g, '$1qa-n3=1&') });
    });
    await other.page.reload({ waitUntil: 'load' });
    if (!swapped) report(false, `n3 ${browserName} unsupported: CSS không bị thay, phép thử vô hiệu`, {});
  }
  await scrollAll(other.page, `n3 ${browserName} unsupported (${supported ? 'điều kiện @supports đã đổi' : 'trình duyệt không hỗ trợ'})`);
  await other.browser.close();
}

/** Waits until the scroll position has not changed for 500 ms, then returns the top of the target. */
async function restingTop(page, id) {
  let previous = -1;
  for (let i = 0; i < 20; i += 1) {
    const y = await page.evaluate(() => window.scrollY);
    if (y === previous && y > 0) break;
    previous = y;
    await page.waitForTimeout(500);
  }
  return page.evaluate((target) => ({
    top: Math.round(document.getElementById(target).getBoundingClientRect().top * 100) / 100,
    y: Math.round(window.scrollY),
  }), id);
}

/** What n5 needs from the page without #: the target section, whether it animates, whether it has a heading. */
async function probeTarget(browserName, viewport) {
  const { browser, page } = await open(browserName, viewport);
  const supported = await supports(page);
  const info = await layout(page);
  const section = info.sections.find((item) => item.selected && item.top > info.height && item.top < info.max);
  const result = { supported, section };
  if (section) {
    [result.animationName] = await animationNames(page, [section.id]);
    result.hasHeading = await page.evaluate((id) => document.getElementById(id).querySelector('h2, h3') !== null, section.id);
  }
  await browser.close();
  return result;
}

/** Opens the #target link one way with the effect on or off, returns where the page comes to rest. */
async function rest(browserName, viewport, { target, way, mode, heading }) {
  const { browser, context, page, url } = await open(browserName, viewport);
  await context.addInitScript(prepare, { attribute: ATTRIBUTE, off: mode === 'off', heading });
  const tab = await context.newPage();
  if (way === 'load') {
    await go(tab, `${url}#${target}`);
  } else {
    await go(tab, url);
    await tab.evaluate((id) => {
      const link = Object.assign(document.createElement('a'), { href: `#${id}`, textContent: 'ros-link', id: 'ros-link' });
      link.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;background:#fff';
      document.body.append(link);
    }, target);
    await tab.click('#ros-link');
  }
  const result = await restingTop(tab, target);
  result.attribute = await tab.evaluate((name) => document.getElementById('MainContent').hasAttribute(name), ATTRIBUTE);
  await page.close();
  await browser.close();
  return result;
}

async function n5(browserName, viewport) {
  const tag = `n5 ${browserName} ${viewport.width}`;
  const { supported, section, animationName, hasHeading } = await probeTarget(browserName, viewport);
  if (!supported) return skip(tag, 'trình duyệt không hỗ trợ view()');
  if (!section) return report(false, tag, 'không có section được chọn nằm dưới màn hình');
  if (animationName !== KEYFRAMES) return report(false, `${tag} ${section.name} có animation khi bật`, { animationName });
  const heading = hasHeading ? { id: 'ros-heading', selector: `#${section.id} :is(h2, h3)` } : null;
  for (const kind of ['section', 'heading']) {
    const target = kind === 'section' ? section.id : heading?.id;
    for (const way of ['click', 'load']) {
      const label = `${tag} ${kind} ${way}`;
      if (!target) {
        skip(label, `section ${section.name} không có h2/h3`);
        continue;
      }
      const on = await rest(browserName, viewport, { target, way, mode: 'on', heading });
      const off = await rest(browserName, viewport, { target, way, mode: 'off', heading });
      const delta = Math.round((on.top - off.top) * 100) / 100;
      const valid = on.attribute && !off.attribute && on.y > 0;
      report(valid && Math.abs(delta) <= 1, label, { delta, on, off });
    }
  }
}

const setPaddingBottom = async (page, value) => {
  await page.evaluate((padding) => document.documentElement.style.setProperty('scroll-padding-bottom', padding, 'important'), value);
  await frames(page);
};

/** Scrolls one section through its slide; at half the travel the bottom scroll-padding changes, as when the buy bar shows. */
async function slide(page, info, index) {
  const { start, span } = entryRange(info, info.sections[index]);
  const offset = async () => (await states(page))[index].dy;
  const end = Math.min(info.max, start + span / 2 + STEP);
  const dy = [];
  let changedAt = null;
  await setPaddingBottom(page, 'auto');
  for (let y = Math.max(0, Math.round(start)); y <= end; y += STEP) {
    await scrollToY(page, y);
    dy.push(await offset());
    if (changedAt === null && y >= start + span / 4) {
      changedAt = dy.at(-1);
      await setPaddingBottom(page, BAR_PADDING);
      dy.push(await offset());
    }
  }
  return { dy, changedAt };
}

async function steady(browserName, viewport) {
  const tag = `steady ${browserName} ${viewport.width}`;
  const { browser, page } = await open(browserName, viewport);
  const supported = await supports(page);
  const { had, sections } = await layout(page);
  let measured = 0;
  for (const [index, section] of sections.entries()) {
    if (!supported || !had || !section.selected) continue;
    const { dy, changedAt } = await slide(page, await layout(page), index);
    const label = `${tag} #${index + 1} ${section.name}`;
    if (changedAt === null) {
      skip(label, 'không cuộn được tới giữa quãng trượt');
      continue;
    }
    measured += 1;
    const falling = dy.every((value, step) => step === 0 || value <= dy[step - 1] + 0.05);
    report(changedAt > 0 && changedAt < 24 && falling, label, { changedAt, dy });
  }
  if (!supported) skip(tag, 'trình duyệt không hỗ trợ view()');
  else if (!measured) report(false, tag, { attribute: had, reason: 'không có section nào đo được' });
  await browser.close();
}

(async () => {
  const [mode = 'n1', browsers = 'chromium,firefox,webkit'] = process.argv.slice(2);
  const run = { n1, n3, n5, steady }[mode];
  if (!run) throw new Error('mode: n1 | n3 | n5 | steady');
  for (const browserName of browsers.split(',')) {
    for (const viewport of SIZES) await run(browserName, viewport);
  }
  console.log(`FAIL=${failed} SKIP=${skipped} 25%=[${[...measuredAt25].sort().join(', ')}]`);
  process.exitCode = failed ? 1 : 0;
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
