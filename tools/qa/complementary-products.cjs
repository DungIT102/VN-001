/**
 * complementary-products.cjs: PRD-28, khối "Style it with" tự lấy sản phẩm gợi ý. AC N1–N4 (docs/tasks/product-complementary.md) + ca bổ sung.
 *
 * Chạy (từ tools/), trang thật:
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node qa/complementary-products.cjs <chromium|firefox|webkit> <bề rộng> <ca,ca | n1 | n2 | n3a | n3b | n3c | n4>
 *   WebKit: QA_BASE=https://127.0.0.1:9242 (gzip-proxy H2=1). Dưới 768 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Trang giả, không gọi cửa hàng: thêm MOCK=1. Tự thử (bản đúng PASS, mỗi bản hỏng FAIL):
 *   THEME_ROOT=<thư mục theme> node qa/complementary-products.cjs selftest [trình duyệt] [bề rộng] [tên bản hỏng | clean]
 * Ca (nhóm):
 *   n1save            lưu HTML hai khối vào BASELINE; chạy TRƯỚC khi chép file PRD-28 (không ghi đè file đã có; ngoài nhóm n1)
 *   n1  = n1html (so với BASELINE) · n1net (cuộn hết trang, 0 request)
 *   n2  = n2fill · n2arrow · n2add (GHI GIỎ, tự dọn) · n2variant
 *   n3a = n3empty · n3s404 · n3s429 | n3b = n3s500 · n3offline · n3nosection | n3c = n3nojs · n3card · n3row · n3back
 *   n3cls · n3clsgrid (chỉ Chromium; cần fixture qa-complementary-grid; ngoài nhóm)
 *   n4  = n4reload · n4unload · n4remove · n4cross
 * Trả lời giả "có thẻ": máy chủ render section thật với intent=related (route.fetch rồi fulfill). n3empty: câu trả lời thật.
 * Env: THEME_ROOT  thư mục theme để đọc assets/ (MOCK và n4cross; mặc định repo này) · BASELINE=<file json> · QUIET_MS (10000)
 *      OUT=<thư mục> ảnh sau mỗi ca · BREAK=<tên trong BREAKS> phá file trên đường tải, ca tương ứng phải FAIL.
 * In PASS|FAIL từng ý, dòng DATA, cuối cùng FAILED n. Thoát 0 đạt, 1 có FAIL, 2 CHƯA KIỂM (429, /password, fixture sai, phép giả không khớp).
 *
 * Phần khung (createHarness) dùng chung với press-quotes.cjs.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const IS_MOCK = process.env.MOCK === '1';
const MOCK_ORIGIN = 'http://shop.test';
if (IS_MOCK) process.env.QA_BASE = MOCK_ORIGIN; // before preview.cjs reads it
const { openPreview, settle, safeGoto, check429, STORE } = require('./preview.cjs');

const THEME_ROOT = process.env.THEME_ROOT || path.join(__dirname, '..', '..');
const FAKE_CDN = '//cdn.shopify.com/s/files/qa-cross/assets/';
const THEME_JS = /(?:https?:)?(?:\/\/[^"'\s/]+)?\/cdn\/shop\/t\/\d+\/assets\/([a-z0-9._-]+\.js)/g;
const NETWORK_NOISE = /failed to load resource|net::ERR_|access control checks|cancelled|NetworkError|network connection/i;

/** Không đo được (môi trường, fixture, phép giả): không phải kết quả của theme. */
class NotMeasured extends Error {}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const firstLine = (error) => String(error.message).split('\n')[0];
const readTheme = (file) => {
  const full = path.join(THEME_ROOT, file);
  if (!fs.existsSync(full)) throw new NotMeasured(`không có ${full} (đặt THEME_ROOT)`);
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
};

/**
 * mockSite(url, request) -> { status?, contentType?, body } | undefined (= asset của theme hoặc 404)
 * breaks: { tên: { target: 'x.js' | 'page', from, to, fails: 'ca' } }; target 'page' = HTML của pagePath
 * cases:  { tên: async (h) => ({ checks: { ý: boolean }, data }) }
 */
function createHarness({ file, groups, cases, breaks, mockSite, pagePath, warmPath, selfTestCases }) {
  const [engine = 'chromium', widthArg = '1440', caseArg = ''] = process.argv.slice(2);
  const width = Number(widthArg);
  const isTouch = width < 768 && engine !== 'firefox';
  const breakName = process.env.BREAK;
  const broken = breaks[breakName];
  const envErrors = [];
  const contexts = [];
  let patched = 0;
  let browser;
  let mainContext;
  let current;

  const isBroken = (url) => !!broken && (broken.target === 'page' ? pagePath(url) : url.pathname.endsWith('/' + broken.target));
  const patch = (url, text) => {
    if (!isBroken(url)) return text;
    const next = text.replace(broken.from, typeof broken.to === 'function' ? broken.to : () => broken.to);
    if (next !== text) patched += 1;
    return next;
  };

  function fromMock(url, request) {
    const answer = mockSite(url, request);
    if (answer) return { status: 200, contentType: 'text/html', ...answer };
    const asset = /\/assets\/([a-z0-9._-]+\.(js|css))$/.exec(url.pathname);
    if (asset && url.origin === MOCK_ORIGIN) return { status: 200, contentType: asset[2] === 'js' ? 'text/javascript' : 'text/css', body: readTheme('assets/' + asset[1]) };
    return { status: 404, contentType: 'text/plain', body: '' };
  }

  /** Trả lời route bằng máy chủ (hoặc trang giả), có áp BREAK; url: hỏi địa chỉ khác; edit(body): sửa; delay: trễ trước khi trả. */
  async function answer(route, { url, edit = (body) => body, delay = 0 } = {}) {
    const target = new URL(url || route.request().url());
    let base;
    let body;
    if (IS_MOCK) {
      base = fromMock(target, route.request());
      body = base.body;
    } else {
      const response = await route.fetch({ url: target.href });
      if (new URL(response.url()).pathname.startsWith('/password')) envErrors.push('bị đẩy về /password');
      try { check429(response.status(), target.href); } catch (error) { envErrors.push(error.message); }
      base = { response };
      body = (await response.text()).replace(/\r\n/g, '\n');
    }
    body = edit(patch(target, body));
    if (delay) await wait(delay);
    // the page may be gone by now
    await route.fulfill({ ...base, body }).catch(() => {});
    return { status: base.status ?? base.response.status(), body };
  }

  async function prepare(context) {
    contexts.push(context);
    if (IS_MOCK) await context.route('**/*', (route) => answer(route));
    else if (broken) await context.route((url) => isBroken(url), (route) => answer(route));
  }

  const contextOptions = { viewport: { width, height: width < 768 ? 812 : 900 }, ...(isTouch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) };

  async function start() {
    if (IS_MOCK) {
      browser = await require('@playwright/test')[engine].launch();
      mainContext = await browser.newContext(contextOptions);
    } else {
      const { viewport, ...rest } = contextOptions;
      const opened = await openPreview({ path: warmPath, browserName: engine, viewport, contextOptions: rest, noPopup: true });
      ({ browser, context: mainContext } = opened);
      if (opened.status >= 400) throw new NotMeasured(`${warmPath} trả HTTP ${opened.status}`);
      await opened.page.close();
    }
    await prepare(mainContext);
  }

  async function contextWithoutScript() {
    const { cookies } = await mainContext.storageState();
    const context = await browser.newContext({ ...contextOptions, javaScriptEnabled: false, ignoreHTTPSErrors: true, storageState: { cookies, origins: [] } });
    await prepare(context);
    return context;
  }

  /** Mở trang mới; setup(page) gắn route trước khi tải. Trả { page, log }. */
  async function open(pathname, { script = true, setup, waitUntil } = {}) {
    const page = await (script ? mainContext : await contextWithoutScript()).newPage();
    page.setDefaultTimeout(15000);
    const log = { pageerrors: [], theme: [], other: [], requests: [] };
    page.on('pageerror', (error) => log.pageerrors.push(error.message));
    page.on('console', (message) => {
      const { url } = message.location();
      const isTheme = /\/assets\/[\w.-]+\.js/.test(url) && !NETWORK_NOISE.test(message.text());
      (isTheme ? log.theme : log.other).push(`${message.type()}: ${message.text().slice(0, 160)}`);
    });
    page.on('request', (request) => log.requests.push(request.url()));
    page.on('response', (response) => {
      if (response.status() !== 429 || !response.url().startsWith(STORE) || page.isSimulating429) return;
      try { check429(429, response.url()); } catch (error) { envErrors.push(error.message); }
    });
    if (setup) await setup(page);
    await go(page, pathname, waitUntil);
    current = page;
    return { page, log };
  }

  async function go(page, pathname, waitUntil = 'load') {
    const response = await safeGoto(page, STORE + pathname, { waitUntil });
    if (page.url().includes('/password')) throw new NotMeasured('PASSWORD bị đẩy về /password');
    if (response && response.status() >= 400) throw new NotMeasured(`${pathname} trả HTTP ${response.status()}`);
  }

  const press = (locator, options) => (isTouch && !options ? locator.tap() : locator.click(options));

  /** Chờ vị trí cuộn của phần tử (selector, mặc định trang) đứng yên. */
  async function restScroll(page, selector) {
    let before = null;
    for (let i = 0; i < 40; i += 1) {
      const now = await page.evaluate((s) => { const e = s ? document.querySelector(s) : document.scrollingElement; return `${e.scrollLeft},${e.scrollTop}`; }, selector);
      if (now === before) return;
      before = now;
      await page.waitForTimeout(150);
    }
  }

  /** Mọi asset JS của theme chuyển sang tên miền khác, nội dung lấy từ THEME_ROOT. Trả { rewritten, served: Set }. */
  async function serveCrossOrigin(page) {
    const stats = { rewritten: 0, served: new Set() };
    await page.route((url) => pagePath(url), (route) => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      return answer(route, { edit: (body) => body.replace(THEME_JS, (match, name) => { stats.rewritten += 1; return FAKE_CDN + name; }) });
    });
    // host too: the same path on the page's own domain must fail, as it does in the theme editor
    await page.route((url) => url.hostname === 'cdn.shopify.com' && url.pathname.startsWith('/s/files/qa-cross/assets/'), (route) => {
      const url = new URL(route.request().url());
      const name = path.basename(url.pathname);
      stats.served.add(name);
      return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: patch(url, readTheme('assets/' + name)) });
    });
    return stats;
  }

  /** fetch trong trang (cùng phiên). */
  async function call(page, url, method = 'GET') {
    const result = await page.evaluate(async ([u, m]) => {
      const response = await fetch(u, { method: m, cache: 'no-store' });
      return { status: response.status, text: await response.text() };
    }, [url, method]);
    check429(result.status, STORE + url);
    return result;
  }

  const helpers = { engine, width, isTouch, answer, open, go, press, restScroll, serveCrossOrigin, call, settle };

  async function runCase(name) {
    const label = `${engine} ${width} ${name}`;
    envErrors.length = 0;
    let result;
    try {
      result = await cases[name](helpers).catch((error) => {
        if (envErrors.length) throw new NotMeasured(envErrors[0]);
        if (error instanceof NotMeasured || /BLOCKED_429|PASSWORD/.test(error.message)) throw error;
        return { checks: { ran: false }, data: { error: firstLine(error) } };
      });
      if (envErrors.length) throw new NotMeasured(envErrors[0]);
      if (process.env.OUT && current && !current.isClosed()) await current.screenshot({ path: path.join(process.env.OUT, `${name}-${engine}-${width}${breakName ? '-' + breakName : ''}.png`) });
    } catch (error) {
      console.log(`CHƯA KIỂM ${label}: ${firstLine(error)}`);
      if (/BLOCKED_429|PASSWORD|password/.test(error.message)) throw error;
      return { failed: 0, unmeasured: 1 };
    } finally {
      for (const context of contexts) for (const page of context.pages()) { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.close(); }
    }
    const entries = Object.entries(result.checks);
    entries.forEach(([check, ok]) => console.log(`${ok === true ? 'PASS' : 'FAIL'} ${label} ${check}`));
    console.log(`DATA ${label} ${JSON.stringify(result.data ?? {})}`);
    return { failed: entries.filter(([, ok]) => ok !== true).length, unmeasured: 0 };
  }

  async function main() {
    const names = caseArg.split(',').filter(Boolean).flatMap((name) => groups[name] || [name]);
    if (!names.length || !width) throw new Error('thiếu tham số: <trình duyệt> <bề rộng> <ca,ca>; xem đầu file');
    const unknown = names.filter((name) => !cases[name]);
    if (unknown.length) throw new Error('ca lạ: ' + unknown);
    if (breakName && !broken) throw new Error('BREAK lạ: ' + breakName);
    const total = { failed: 0, unmeasured: 0 };
    try {
      await start();
      for (const name of names) {
        const { failed, unmeasured } = await runCase(name);
        total.failed += failed;
        total.unmeasured += unmeasured;
      }
    } finally {
      await browser?.close();
    }
    if (broken && !patched) throw new NotMeasured('BREAK không khớp mã nguồn');
    console.log(`FAILED ${total.failed}${total.unmeasured ? ` · CHƯA KIỂM ${total.unmeasured} ca` : ''}${broken ? ` · BREAK=${breakName}` : ''}`);
    process.exitCode = total.failed ? 1 : total.unmeasured ? 2 : 0;
  }

  /** Bản đúng: mọi ca thoát 0. Mỗi bản hỏng: ca của nó phải thoát 1 (thoát 2 = chưa kiểm, không tính là bắt được). */
  function selfTest() {
    const [, testEngine = 'chromium', testWidth = '1440', only] = process.argv.slice(2);
    const run = (names, breaking) => spawnSync(process.execPath, [file, testEngine, testWidth, names], { encoding: 'utf8', env: { ...process.env, MOCK: '1', BREAK: breaking || '' } });
    let wrong = 0;
    const note = (ok, text, output) => {
      if (!ok) wrong += 1;
      console.log(`${ok ? 'ok ' : 'SAI'} ${text}`);
      if (!ok) console.log(output);
    };
    if (!only || only === 'clean') {
      const { status, stdout, stderr } = run(selfTestCases.join(','));
      note(status === 0, `bản đúng ${selfTestCases.join(',')}: thoát ${status}, ${stdout.split('\n').filter((line) => line.startsWith('PASS ')).length} ý PASS`, stdout + stderr);
    }
    for (const [name, { fails }] of Object.entries(breaks)) {
      if (only && only !== name) continue;
      const { status, stdout, stderr } = run(fails, name);
      const caught = stdout.split('\n').filter((line) => line.startsWith('FAIL ')).map((line) => line.trim().split(' ').slice(3).join('.'));
      note(status === 1 && !caught.some((c) => c.endsWith('.ran')), `bản hỏng ${name}: thoát ${status}, ${caught.join(', ')}`, stdout + stderr);
    }
    console.log(`selftest SAI ${wrong}`);
    process.exitCode = wrong ? 1 : 0;
  }

  return () => {
    if (process.argv[2] === 'selftest') return selfTest();
    return main().catch((error) => { console.error('CHƯA KIỂM: ' + firstLine(error)); process.exitCode = 2; });
  };
}

module.exports = { createHarness, NotMeasured, IS_MOCK, readTheme };
if (require.main !== module) return;

// ---------------------------------------------------------------- PRD-28

const MANUAL = '/products/qa-action?view=qa-complementary';
const EMPTY = '/products/qa-stock-states?view=qa-complementary';
const EMPTY_GRID = '/products/qa-stock-states?view=qa-complementary-grid';
const QUIET_MS = Number(process.env.QUIET_MS) || (IS_MOCK ? 1200 : 10000);
const SLOW_MS = 2000; // the delay named in the AC
const FILL_MS = IS_MOCK ? 2500 : 12000;
const MAX_CARDS = 10;
const MAX_CLS = 0.1;

const isSuggestion = (url) => url.pathname.endsWith('/recommendations/products') && url.searchParams.get('section_id') === 'complementary-products';
const suggestionCount = (log) => log.requests.filter((url) => isSuggestion(new URL(url))).length;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Gắn câu trả lời giả; reply: 'related' | 'real' | { status, body } | 'offline'. */
function suggestions(h, reply = 'related', delay = 0) {
  const seen = { bodies: [], answered: 0 };
  const setup = async (page) => {
    if (reply.status === 429) page.isSimulating429 = true;
    await page.route(isSuggestion, async (route) => {
      if (reply === 'offline') return route.abort('internetdisconnected').catch(() => {});
      if (reply.status) return route.fulfill({ contentType: 'text/html', ...reply }).catch(() => {});
      const url = new URL(route.request().url());
      if (reply === 'related') url.searchParams.set('intent', 'related');
      const { body } = await h.answer(route, { url: url.href, delay });
      seen.bodies.push(body);
      seen.answered += 1;
    });
  };
  return { seen, setup };
}

const toBlocks = (page) => page.evaluate(() => [...document.querySelectorAll('.product-style-with')].at(-1)?.scrollIntoView({ block: 'center', behavior: 'instant' }));

/** Cuộn tới khối rồi chờ mọi khối có hàng (hết giờ thì đi tiếp, ca tự báo FAIL). */
async function reach(h, page) {
  await toBlocks(page);
  await page.waitForFunction(() => {
    const blocks = [...document.querySelectorAll('[data-complementary]')];
    return blocks.length && blocks.every((block) => block.querySelector('scroll-row li'));
  }, null, { timeout: FILL_MS }).catch(() => {});
  await h.settle(page);
}

const state = (page) => page.evaluate(() => {
  const sizesIn = (root) => [...[...root.querySelectorAll('img')].map((image) => image.sizes), ...[...root.querySelectorAll('template')].flatMap((t) => sizesIn(t.content))];
  const blocks = [...document.querySelectorAll('.product-style-with')];
  const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
  const own = blocks.flatMap((block) => [block, ...block.querySelectorAll('[id]')]).map((element) => element.id);
  return {
    duplicates: [...new Set(own.filter((id) => ids.filter((other) => other === id).length > 1))],
    blocks: blocks.map((block) => {
      const list = block.querySelector('[data-row-list]');
      return {
        isEmptyList: block.hasAttribute('data-complementary'),
        height: block.offsetHeight,
        rows: block.querySelectorAll('scroll-row').length,
        cards: [...block.querySelectorAll('[data-row-list] > li')].map((li) => { const link = li.querySelector('.product-card__title'); return link && new URL(link.href).pathname; }),
        headings: [...block.querySelectorAll('h2')].map((h2) => h2.textContent.trim()),
        sizesRight: !!list && sizesIn(list).every((sizes) => sizes === block.dataset.cardSizes),
      };
    }),
  };
});

function assertFixture(blocks, isEmptyList) {
  if (blocks.length !== 2) throw new NotMeasured(`fixture: cần 2 khối .product-style-with, thấy ${blocks.length}`);
  if (blocks.some((block) => block.isEmptyList !== isEmptyList)) throw new NotMeasured(`fixture: danh sách tay phải ${isEmptyList ? 'trống' : 'có món'}`);
}

/** Mở trang sản phẩm có danh sách tay trống, chờ hai hàng thẻ. */
async function openFilled(h, extraSetup) {
  const { seen, setup } = suggestions(h);
  const { page, log } = await h.open(EMPTY, { setup: async (p) => { await setup(p); await extraSetup?.(p); } });
  assertFixture((await state(page)).blocks, true);
  await reach(h, page);
  if (!suggestionCount(log)) throw new NotMeasured('0 request gợi ý khớp route giả');
  return { page, log, seen };
}

const oneRowEach = (now, count = 2) => now.blocks.length === count && now.blocks.every((block) => block.rows === 1 && block.cards.length > 0);
const summary = (now) => now.blocks.map((block) => ({ rows: block.rows, cards: block.cards.length, height: block.height }));
const quietChecks = (log) => ({ noPageerror: !log.pageerrors.length, noThemeLog: !log.theme.length });
const logs = (log) => ({ pageerrors: log.pageerrors, themeLog: log.theme, otherLog: [...new Set(log.other)].slice(0, 5) });

/** HTML thô của hai khối, bỏ tham số v=. */
async function rawBlocks(h) {
  const { page } = await h.open(MANUAL);
  const { status, text } = await h.call(page, MANUAL);
  if (status !== 200) throw new NotMeasured('HTTP ' + status);
  const blocks = text.split(/(?=<div\b[^>]*\bclass="product-style-with")/).slice(1).map((rest) => {
    let depth = 0;
    for (const tag of rest.matchAll(/<div\b|<\/div>/g)) {
      depth += tag[0] === '</div>' ? -1 : 1;
      if (!depth) return rest.slice(0, tag.index + tag[0].length).replace(/([?&](?:amp;)?)v=\d+/g, '$1v=');
    }
    return rest;
  });
  if (blocks.length !== 2) throw new NotMeasured(`fixture: cần 2 khối, thấy ${blocks.length}`);
  if (!blocks.every((block) => block.includes('scroll-row__item'))) throw new NotMeasured('fixture: qa-action phải có danh sách tay');
  return blocks;
}

function baselineFile() {
  if (!process.env.BASELINE) throw new NotMeasured('thiếu BASELINE=<file json>');
  return process.env.BASELINE;
}

/** 0 hàng, cao 0 px, không gửi lại sau QUIET_MS, không lỗi. */
async function failure(h, reply, { expectNoCards = false } = {}) {
  const { seen, setup } = suggestions(h, reply);
  const { page, log } = await h.open(EMPTY, { setup });
  assertFixture((await state(page)).blocks, true);
  await toBlocks(page);
  await page.waitForTimeout(IS_MOCK ? 500 : 3000);
  const first = suggestionCount(log);
  if (!first) throw new NotMeasured('0 request gợi ý');
  if (expectNoCards && seen.bodies.some((body) => body.includes('product-style-with__item'))) throw new NotMeasured('câu trả lời thật có thẻ: sản phẩm này đã có gợi ý bổ sung, ca rỗng cần sản phẩm khác');
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(QUIET_MS / 2);
  await toBlocks(page);
  await page.waitForTimeout(QUIET_MS / 2);
  const now = await state(page);
  return {
    checks: { zeroHeight: now.blocks.every((b) => b.height === 0), noRow: now.blocks.every((b) => b.rows === 0), oneRequestEach: first === 2, noRetry: suggestionCount(log) === first, ...quietChecks(log) },
    data: { first, after: suggestionCount(log), quietMs: QUIET_MS, blocks: summary(now), ...logs(log) },
  };
}

const CARD_ANSWER = '<div id="shopify-section-complementary-products" class="shopify-section"><li class="scroll-row__item product-style-with__item"><a class="product-card__title" href="/products/qa-one-image">x</a></li></div>';
const errorAnswer = (status) => ({ status, body: CARD_ANSWER }); // cards in an error page must not be used

/** Chặn một file hành vi: thẻ vẫn hiện, link mở được trang sản phẩm. */
async function blockedAsset(h, name) {
  let blocked = 0;
  const { page, log } = await openFilled(h, (p) => p.route((url) => url.pathname.endsWith('/' + name), (route) => { blocked += 1; return route.abort(); }));
  if (!blocked) throw new NotMeasured(`không có request ${name} để chặn`);
  const now = await state(page);
  const link = page.locator('.product-style-with .product-card__title').first();
  const shown = await link.isVisible().catch(() => false);
  let landed = null;
  if (shown) {
    const target = await link.evaluate((a) => { a.scrollIntoView({ block: 'center', behavior: 'instant' }); return new URL(a.href).pathname; });
    await h.press(link);
    await page.waitForURL((url) => url.pathname === target, { timeout: 15000 }).catch(() => {});
    landed = { target, url: new URL(page.url()).pathname };
  }
  return { checks: { cardsShown: oneRowEach(now) && shown, linkWorks: !!landed && landed.target === landed.url }, data: { blocked, landed, blocks: summary(now), ...logs(log) } };
}

/** CLS riêng của lúc chèn, khối nằm trong màn hình, chặn font. */
async function insertionShift(h, pathname) {
  if (h.engine !== 'chromium') throw new NotMeasured('layout-shift chỉ có ở Chromium');
  const { setup } = suggestions(h, 'related', SLOW_MS);
  const { page, log } = await h.open(pathname, {
    setup: async (p) => {
      await setup(p);
      await p.route((url) => /\.woff2?$/.test(url.pathname), (route) => route.abort());
      await p.addInitScript(() => {
        window.qaShifts = [];
        new PerformanceObserver((list) => list.getEntries().forEach((e) => window.qaShifts.push({ at: e.startTime, value: e.value, input: e.hadRecentInput }))).observe({ type: 'layout-shift', buffered: true });
      });
    },
  });
  assertFixture((await state(page)).blocks, true);
  await toBlocks(page);
  await page.evaluate(() => {
    window.qaInserted = [];
    new MutationObserver((records) => records.forEach(({ target, addedNodes }) => {
      if (![...addedNodes].some((node) => node.localName === 'scroll-row')) return;
      const { top } = target.getBoundingClientRect();
      window.qaInserted.push({ at: performance.now(), top: Math.round(top), inView: top >= 0 && top < innerHeight });
    })).observe(document.body, { childList: true, subtree: true });
  });
  await reach(h, page);
  await page.waitForTimeout(700);
  const { inserted, shifts } = await page.evaluate(() => ({ inserted: window.qaInserted, shifts: window.qaShifts }));
  if (!inserted.length) throw new NotMeasured('hàng chèn trước khi gắn máy đo, hoặc không chèn');
  if (!inserted.some((entry) => entry.inView)) throw new NotMeasured('khối không ở trong màn hình lúc chèn');
  const after = shifts.filter((shift) => shift.at >= inserted[0].at - 20 && !shift.input);
  const cls = Number(after.reduce((sum, shift) => sum + shift.value, 0).toFixed(4));
  return { checks: { clsWithinLimit: cls <= MAX_CLS, ...quietChecks(log) }, data: { cls, limit: MAX_CLS, inserted, shifts: after.map((s) => Number(s.value.toFixed(4))) } };
}

/** Editor nạp lại section: unload, HTML mới từ ?section_id=, load. dropLast: bỏ khối cuối (merchant xóa style_b). */
async function reloadSection(page, { dropLast = false } = {}) {
  const result = await page.evaluate(async (drop) => {
    const old = document.querySelector('.product-style-with').closest('.shopify-section');
    const url = new URL(location.href);
    url.searchParams.set('section_id', old.id.replace('shopify-section-', ''));
    old.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
    const response = await fetch(url);
    const fresh = new DOMParser().parseFromString(await response.text(), 'text/html').getElementById(old.id);
    const blocks = fresh ? [...fresh.querySelectorAll('[data-complementary]')] : [];
    if (drop) blocks.pop()?.remove();
    if (fresh) {
      old.replaceWith(document.adoptNode(fresh));
      fresh.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
    }
    return { status: response.status, blocks: blocks.length };
  }, dropLast);
  check429(result.status, STORE + EMPTY);
  if (!result.blocks) throw new NotMeasured(`?section_id= không trả khối (HTTP ${result.status})`);
}

const CASES = {
  async n1save(h) {
    const target = baselineFile();
    if (fs.existsSync(target)) throw new NotMeasured('BASELINE đã có, không ghi đè: ' + target);
    const blocks = await rawBlocks(h);
    fs.writeFileSync(target, JSON.stringify(blocks));
    return { checks: { saved: true }, data: { target, bytes: blocks.map((b) => b.length) } };
  },
  async n1html(h) {
    const target = baselineFile();
    if (!fs.existsSync(target)) throw new NotMeasured('chưa có BASELINE (chạy n1save trước khi chép file): ' + target);
    const before = JSON.parse(fs.readFileSync(target, 'utf8'));
    const now = await rawBlocks(h);
    const differs = now.map((block, i) => {
      if (block === before[i]) return null;
      let at = 0;
      while (block[at] === before[i][at]) at += 1;
      return { block: i, was: before[i].slice(Math.max(0, at - 40), at + 80), is: block.slice(Math.max(0, at - 40), at + 80) };
    }).filter(Boolean);
    return { checks: { sameHtml: !differs.length }, data: { bytes: now.map((b) => b.length), differs } };
  },
  async n1net(h) {
    const { page, log } = await h.open(MANUAL);
    const now = await state(page);
    assertFixture(now.blocks, false);
    let isAtBottom = false;
    for (let i = 0; i < 80 && !isAtBottom; i += 1) {
      isAtBottom = await page.evaluate(() => { scrollBy({ top: innerHeight * 0.7, behavior: 'instant' }); return Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2; });
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(IS_MOCK ? 300 : 2000);
    const script = log.requests.filter((url) => /\/complementary-products\.js/.test(url)).length;
    return { checks: { reachedBottom: isAtBottom, noSuggestionRequest: suggestionCount(log) === 0, noScriptRequest: script === 0 }, data: { suggestions: suggestionCount(log), script, blocks: summary(now), requests: log.requests.length } };
  },

  async n2fill(h) {
    const { page, log, seen } = await openFilled(h);
    await page.waitForTimeout(500);
    const now = await state(page);
    const expected = await page.evaluate((bodies) => bodies.map((body) => [...new DOMParser().parseFromString(body, 'text/html').querySelectorAll('#shopify-section-complementary-products > li')]
      .map((li) => { const link = li.querySelector('.product-card__title'); return link && new URL(link.getAttribute('href'), location.origin).pathname; })), seen.bodies);
    if (!expected.length || !expected[0].length) throw new NotMeasured('câu trả lời intent=related không có thẻ');
    return {
      checks: {
        oneRowEach: oneRowEach(now),
        oneRequestEach: suggestionCount(log) === 2,
        sameCardsSameOrder: now.blocks.every((block) => expected.some((cards) => same(cards, block.cards))),
        atMostTen: now.blocks.every((block) => block.cards.length <= MAX_CARDS),
        headingFirst: same(now.blocks[0].headings, ['Style it with']),
        noHeadingSecond: !now.blocks[1].headings.length,
        noDuplicateId: !now.duplicates.length,
        imageSizes: now.blocks.every((block) => block.sizesRight),
        ...quietChecks(log),
      },
      data: { requests: suggestionCount(log), blocks: now.blocks, expected: expected[0], duplicates: now.duplicates, ...logs(log) },
    };
  },
  async n2arrow(h) {
    const { page } = await openFilled(h);
    const checks = {};
    const data = [];
    for (const [i, name] of ['first', 'second'].entries()) {
      const id = await page.locator('.product-style-with').nth(i).getAttribute('id');
      const root = `[id="${id}"]`;
      const row = page.locator(`${root} scroll-row`);
      if (await row.evaluate((r) => r.hasAttribute('data-static'))) throw new NotMeasured('mọi thẻ vừa một màn hình: mũi tên ẩn, cần nhiều sản phẩm gợi ý hơn');
      const left = () => page.evaluate((s) => document.querySelector(s).scrollLeft, `${root} [data-row-list]`);
      const step = async (arrow) => {
        const button = page.locator(`${root} [data-row-${arrow}]`);
        await button.evaluate((b) => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await h.press(button);
        await page.waitForTimeout(150);
        await h.restScroll(page, `${root} [data-row-list]`);
        return left();
      };
      const [start, next] = [await left(), await step('next')];
      const back = next > start ? await step('prev') : next; // at the start the back arrow is aria-disabled: Playwright would wait for it
      checks[`${name}Next`] = next > start;
      checks[`${name}Prev`] = back < next;
      data.push({ start, next, back });
    }
    return { checks, data };
  },
  async n2add(h) {
    const { page, log } = await openFilled(h);
    await h.call(page, '/cart/clear.js', 'POST');
    const cart = async () => JSON.parse((await h.call(page, '/cart.js')).text);
    try {
      const single = page.locator('.product-style-with .product-card__icon--add');
      const sizes = page.locator('.product-style-with .product-card__sizes button[name="id"]:not([disabled])');
      const hasSingle = (await single.count()) > 0;
      const button = hasSingle ? single.first() : sizes.first();
      if (!hasSingle && (h.width < 768 || !(await sizes.count()))) throw new NotMeasured('không thẻ nào có nút thêm nhanh ở bề rộng này');
      const target = await button.evaluate((b) => {
        const item = b.closest('li');
        item.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const box = item.getBoundingClientRect();
        return { variant: Number(b.name === 'id' ? b.value : b.form.querySelector('[name="id"]').value), x: box.x + box.width / 2, y: box.y + box.height / 4 };
      });
      await h.restScroll(page);
      if (!h.isTouch) await page.mouse.move(target.x, target.y); // the icons show on hover
      await h.settle(page);
      const answer = page.waitForResponse((r) => /\/cart\/add/.test(r.url()), { timeout: 15000 }).catch(() => null);
      await h.press(button);
      const status = (await answer)?.status() ?? null;
      await page.waitForTimeout(800);
      const lines = (await cart()).items.map((item) => ({ variant: item.variant_id, quantity: item.quantity }));
      const posts = log.requests.filter((url) => /\/cart\/add/.test(url)).length;
      return { checks: { addAccepted: status === 200, onePost: posts === 1, rightVariantOnce: same(lines, [{ variant: target.variant, quantity: 1 }]) }, data: { status, posts, variant: target.variant, lines } };
    } finally {
      await h.call(page, '/cart/clear.js', 'POST');
      console.log(`INFO giỏ sau dọn: ${(await cart()).item_count}`);
    }
  },
  async n2variant(h) {
    const { page, log } = await openFilled(h);
    const before = await state(page);
    await page.evaluate(() => { window.qaRows = [...document.querySelectorAll('.product-style-with scroll-row')]; });
    const picker = () => page.locator('[data-product-region="picker"]').first().getAttribute('data-variant-id');
    const variant = await picker();
    const id = await page.evaluate(() => [...document.querySelectorAll('[data-product-region="picker"] input[type="radio"]')].find((radio) => !radio.checked && !radio.disabled)?.id);
    if (!id) throw new NotMeasured('không có lựa chọn biến thể nào khác');
    const label = page.locator(`label[for="${id}"]`).first();
    await label.evaluate((l) => l.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await h.press(label);
    await page.waitForFunction((v) => document.querySelector('[data-product-region="picker"]')?.dataset.variantId !== v, variant, { timeout: FILL_MS }).catch(() => {});
    await toBlocks(page);
    await page.waitForTimeout(1000);
    const after = await state(page);
    const isSameRow = await page.evaluate(() => { const rows = [...document.querySelectorAll('.product-style-with scroll-row')]; return rows.length === window.qaRows.length && rows.every((row, i) => row === window.qaRows[i]); });
    const now = await picker();
    return { checks: { variantChanged: now !== variant, rowsKept: isSameRow && oneRowEach(after) && same(before.blocks.map((b) => b.cards), after.blocks.map((b) => b.cards)), noNewRequest: suggestionCount(log) === 2, ...quietChecks(log) }, data: { from: variant, to: now, requests: suggestionCount(log), ...logs(log) } };
  },

  n3empty: (h) => failure(h, 'real', { expectNoCards: true }),
  n3s404: (h) => failure(h, errorAnswer(404)),
  n3s429: (h) => failure(h, errorAnswer(429)),
  n3s500: (h) => failure(h, errorAnswer(500)),
  n3offline: (h) => failure(h, 'offline'),
  n3nosection: (h) => failure(h, { status: 200, body: '<!doctype html><ul><li>menu</li></ul>' }),
  async n3nojs(h) {
    const { page, log } = await h.open(EMPTY, { script: false });
    const now = await state(page);
    assertFixture(now.blocks, true);
    return { checks: { zeroHeight: now.blocks.every((b) => b.height === 0), noRow: now.blocks.every((b) => b.rows === 0), noRequest: suggestionCount(log) === 0 }, data: { blocks: summary(now) } };
  },
  n3card: (h) => blockedAsset(h, 'product-card.js'),
  n3row: (h) => blockedAsset(h, 'scroll-row.js'),
  async n3back(h) {
    const { seen, setup } = suggestions(h, 'related', SLOW_MS);
    const { page, log } = await h.open(EMPTY, { setup });
    await page.evaluate(() => addEventListener('pageshow', (event) => { window.qaPersisted = event.persisted; }));
    await toBlocks(page);
    for (let i = 0; i < 40 && !suggestionCount(log); i += 1) await page.waitForTimeout(50);
    if (!suggestionCount(log)) throw new NotMeasured('0 request gợi ý trước khi rời trang');
    if (seen.answered) throw new NotMeasured('câu trả lời đã về trước khi rời trang');
    await h.go(page, '/collections/all');
    await page.goBack({ waitUntil: 'load' });
    await reach(h, page);
    await page.waitForTimeout(500);
    const now = await state(page);
    return {
      checks: { backOnProduct: page.url().includes('qa-stock-states'), wholeRowOrNothing: now.blocks.length === 2 && now.blocks.every((b) => (b.rows === 0 && b.height === 0) || (b.rows === 1 && b.cards.length > 0)), noDuplicateId: !now.duplicates.length, ...quietChecks(log) },
      data: { rowsShownAfterBack: now.blocks.map((b) => b.rows === 1), keptByBrowser: await page.evaluate(() => window.qaPersisted === true), requests: suggestionCount(log), blocks: summary(now), ...logs(log) },
    };
  },
  n3cls: (h) => insertionShift(h, EMPTY),
  n3clsgrid: (h) => insertionShift(h, EMPTY_GRID),

  async n4reload(h) {
    const { page, log } = await openFilled(h);
    const rounds = [];
    for (let i = 0; i < 3; i += 1) {
      await reloadSection(page);
      await reach(h, page);
      const now = await state(page);
      rounds.push({ ok: oneRowEach(now) && !now.duplicates.length, blocks: summary(now), duplicates: now.duplicates });
    }
    const requests = suggestionCount(log);
    await page.evaluate(() => document.querySelector('.product-style-with').closest('.shopify-section').dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true })));
    await page.waitForTimeout(IS_MOCK ? 500 : 3000);
    const last = await state(page);
    return { checks: { oneRowAfterEachReload: rounds.every((round) => round.ok), oneRequestPerBlock: requests === 8, repeatedLoadIgnored: oneRowEach(last) && suggestionCount(log) === requests, ...quietChecks(log) }, data: { requests, rounds, ...logs(log) } };
  },
  async n4unload(h) {
    const { seen, setup } = suggestions(h, 'related', SLOW_MS);
    const { page, log } = await h.open(EMPTY, { setup });
    await toBlocks(page);
    for (let i = 0; i < 40 && suggestionCount(log) < 2; i += 1) await page.waitForTimeout(50);
    if (suggestionCount(log) < 2 || seen.answered) throw new NotMeasured(`không bắt được lúc đang chờ (request ${suggestionCount(log)}, đã trả ${seen.answered})`);
    const fire = (type) => page.evaluate((t) => document.querySelector('.product-style-with').closest('.shopify-section').dispatchEvent(new CustomEvent(t, { bubbles: true })), type);
    await fire('shopify:section:unload');
    await page.waitForTimeout(SLOW_MS + (IS_MOCK ? 500 : 3000));
    const unloaded = await state(page);
    await fire('shopify:section:load');
    await reach(h, page);
    await page.waitForTimeout(300);
    const loaded = await state(page);
    return { checks: { nothingInserted: unloaded.blocks.every((b) => b.rows === 0), filledOnNextLoad: oneRowEach(loaded), ...quietChecks(log) }, data: { unloaded: summary(unloaded), loaded: summary(loaded), requests: suggestionCount(log), ...logs(log) } };
  },
  async n4remove(h) {
    const { page, log } = await openFilled(h);
    await reloadSection(page, { dropLast: true });
    await reach(h, page);
    const now = await state(page);
    return { checks: { firstStays: oneRowEach(now, 1), noDuplicateId: !now.duplicates.length, ...quietChecks(log) }, data: { blocks: summary(now), ...logs(log) } };
  },
  async n4cross(h) {
    let stats;
    const { page, log } = await openFilled(h, async (p) => { stats = await h.serveCrossOrigin(p); });
    if (!stats.rewritten) throw new NotMeasured('không đổi được địa chỉ asset nào');
    const needed = ['complementary-products.js', 'product-card.js', 'scroll-row.js'];
    const now = await state(page);
    const isUpgraded = await page.evaluate(() => [...document.querySelectorAll('.product-style-with [data-row-prev]')].every((arrow) => arrow.hasAttribute('aria-disabled')));
    return { checks: { rowsShown: oneRowEach(now), modulesFromOtherDomain: needed.every((name) => stats.served.has(name)), arrowsAlive: oneRowEach(now) && isUpgraded, ...quietChecks(log) }, data: { rewritten: stats.rewritten, served: [...stats.served], blocks: summary(now), ...logs(log) } };
  },
};

const GROUPS = {
  n1: ['n1html', 'n1net'], n2: ['n2fill', 'n2arrow', 'n2add', 'n2variant'],
  n3a: ['n3empty', 'n3s404', 'n3s429'], n3b: ['n3s500', 'n3offline', 'n3nosection'], n3c: ['n3nojs', 'n3card', 'n3row', 'n3back'],
  n4: ['n4reload', 'n4unload', 'n4remove', 'n4cross'],
};

const JS = 'complementary-products.js';
const BREAKS = {
  'manual-markup': { target: 'page', fails: 'n1html', from: 'scroll-row__item product-style-with__item', to: 'scroll-row__item product-style-with__item extra' },
  'manual-request': { target: 'page', fails: 'n1net', from: '</body>', to: '<script>fetch("/recommendations/products?section_id=complementary-products").catch(() => {})</script></body>' },
  'no-id-replace': { target: JS, fails: 'n2fill', from: '.replaceAll(ID_PLACEHOLDER, () => root.id)', to: '' },
  reversed: { target: JS, fails: 'n2fill', from: 'replaceChildren(...cards)', to: 'replaceChildren(...cards.reverse())' },
  'dead-arrows': { target: 'scroll-row.js', fails: 'n2arrow', from: 'this.list.scrollBy({ left: direction', to: 'void ({ left: direction' },
  'two-pieces': { target: 'product-card.js', fails: 'n2add', from: 'new FormData(form, button), button', to: '(() => { const d = new FormData(form, button); d.set("quantity", "2"); return d; })(), button' },
  'refill-on-change': { target: JS, fails: 'n2variant', from: 'eachRoot(document, start);', to: "eachRoot(document, start); document.addEventListener('change', () => eachRoot(document, (root) => load(root, new AbortController().signal)));" },
  'no-empty-check': { target: JS, fails: 'n3empty', from: 'if (!cards.length) return;', to: '' },
  retry: { target: JS, fails: 'n3s404', from: 'if (!cards.length) return;', to: 'if (!cards.length) { setTimeout(() => load(root, signal), 300); return; }' },
  'theme-log': { target: JS, fails: 'n3s429', from: 'if (!response.ok) return [];', to: "if (!response.ok) { console.warn('no cards'); return []; }" },
  'no-ok-check': { target: JS, fails: 'n3s500', from: 'if (!response.ok) return [];', to: '' },
  'no-fetch-catch': { target: JS, fails: 'n3offline', from: 'fetchCards(root, signal).catch(() => [])', to: 'fetchCards(root, signal)' },
  'any-li': { target: JS, fails: 'n3nosection', from: "'#shopify-section-complementary-products > li'", to: "'li'" },
  'row-without-script': { target: 'page', fails: 'n3nojs', from: /(data-complementary[^>]*>\s*)<template>/, to: (match, start) => start + '<div>' },
  'no-import-catch': { target: JS, fails: 'n3row', from: 'import(new URL(src, location.href)).catch(() => {})', to: 'import(new URL(src, location.href))' },
  'error-on-return': { target: JS, fails: 'n3back', from: 'eachRoot(document, start);', to: "eachRoot(document, start); addEventListener('pageshow', () => { throw new Error('broken'); });" },
  'big-shift': { target: 'page', fails: 'n3cls', from: '</head>', to: '<style>body:has(.product-style-with scroll-row) > *{position:relative;top:300px}</style></head>' },
  'no-start-guard': { target: JS, fails: 'n4reload', from: "if (controllers.has(root) || root.querySelector('[data-row-list]')) return;", to: '' },
  'no-abort': { target: JS, fails: 'n4unload', from: 'controllers.get(root)?.abort();', to: '' },
  'deaf-to-load': { target: JS, fails: 'n4remove', from: "document.addEventListener('shopify:section:load', (event) => eachRoot(event.target, start));", to: '' },
  'page-origin': { target: JS, fails: 'n4cross', from: 'import(new URL(src, location.href))', to: 'import(location.origin + new URL(src, location.href).pathname)' },
};

// ---------------------------------------------------------------- Trang giả (MOCK=1)
const asset = (name) => `//shop.test/cdn/shop/t/1/assets/${name}?v=1`;
const mockCart = { items: [] };
const mockCard = (n, prefix) => `<li class="scroll-row__item product-style-with__item"><article data-product-card><a class="product-card__title" href="/products/p${n}?pr=1">P${n}</a><img src="/i.png" sizes="old" alt="">
  <input type="radio" id="Swatch-${prefix}-${n}"><label for="Swatch-${prefix}-${n}">Red</label><template><img src="/s.png" sizes="old" alt=""></template>
  <div class="product-card__action"><form action="/cart/add" method="post" data-product-card-form><input type="hidden" name="id" value="${900 + n}"><button type="submit" class="product-card__icon product-card__icon--add">+</button></form><div class="product-card__status" role="status"></div></div></article></li>`;
const mockRow = (id, heading, items) => `<scroll-row class="scroll-row" id="ProductStyleWithRow-${id}"><div>${heading ? `<h2>${heading}</h2>` : ''}<button type="button" data-row-prev aria-label="Prev">p</button><button type="button" data-row-next aria-label="Next">n</button></div><ul role="list" data-row-list>${items}</ul></scroll-row><script src="${asset('scroll-row.js')}" type="module"></script>`;
const mockBlock = (id, heading, isManual) => (isManual
  ? `<div class="product-style-with" id="ProductStyleWith-${id}">${mockRow(id, heading, [1, 2, 3, 4].map((n) => mockCard(n, id)).join(''))}</div>`
  : `<div class="product-style-with" id="ProductStyleWith-${id}" data-complementary data-url="/recommendations/products?product_id=1&amp;limit=10&amp;section_id=complementary-products&amp;intent=complementary" data-card-sizes="22vw" data-product-card-src="${asset('product-card.js')}" data-scroll-row-src="${asset('scroll-row.js')}">
     <template>${mockRow(id, heading, '')}</template><script type="module" src="${asset(JS)}"></script></div>`);
const mockSection = (isManual) => `<div id="shopify-section-main" class="shopify-section"><div data-product-region="picker" data-variant-id="1"><input type="radio" id="r1" name="o" checked><label for="r1">A</label><input type="radio" id="r2" name="o"><label for="r2">B</label></div>${mockBlock('style_a', 'Style it with', isManual)}${mockBlock('style_b', '', isManual)}</div>`;
const MOCK_TEXT = '<div style="height:200px;background:#ddd">Visible content around the block</div>'; // something that can shift
const mockPage = (body) => `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>
  [data-row-list]{display:flex;overflow:auto;width:300px;list-style:none;padding:0}.scroll-row__item{flex:none;width:200px}</style></head><body>${body}
  <cart-drawer></cart-drawer><script>customElements.define('cart-drawer', class extends HTMLElement { open() {} load() { return Promise.resolve({ refresh() {}, announce() {} }); } });
  document.addEventListener('change', (e) => { if (e.target.name === 'o') document.querySelector('[data-product-region]').dataset.variantId = '2'; });</script></body></html>`;

function mockSite(url, request) {
  if (url.pathname === '/recommendations/products') {
    const cards = url.searchParams.get('intent') === 'related' ? [7, 3, 9, 1, 5].map((n) => mockCard(n, 'complementary-scope')).join('') : '';
    return { body: `<div id="shopify-section-complementary-products" class="shopify-section">${cards}</div>` };
  }
  if (url.pathname.startsWith('/products/qa-')) {
    const section = mockSection(url.pathname.endsWith('qa-action'));
    return { body: url.searchParams.has('section_id') ? section : mockPage(`<div style="height:1300px"></div>${MOCK_TEXT}${section}${MOCK_TEXT}<div style="height:1500px"></div>`) };
  }
  if (url.pathname.startsWith('/products/') || url.pathname === '/collections/all') return { body: '<!doctype html><h1>Other page</h1>' };
  if (url.pathname === '/cart/clear.js') mockCart.items = [];
  if (url.pathname.startsWith('/cart/add')) {
    const field = (name) => Number(new RegExp(`name="${name}"\\s+(\\d+)`).exec(request.postData() || '')?.[1]);
    mockCart.items.push({ variant_id: field('id'), quantity: field('quantity') || 1 });
  }
  if (url.pathname.startsWith('/cart')) return { contentType: 'application/json', body: JSON.stringify({ items: mockCart.items, item_count: mockCart.items.length }) };
  return undefined;
}

createHarness({
  file: __filename, groups: GROUPS, cases: CASES, breaks: BREAKS, mockSite,
  pagePath: (url) => /\/products\/qa-/.test(url.pathname),
  warmPath: EMPTY,
  selfTestCases: ['n1net', ...GROUPS.n2, ...GROUPS.n3a, ...GROUPS.n3b, ...GROUPS.n3c, 'n3cls', ...GROUPS.n4],
})();
