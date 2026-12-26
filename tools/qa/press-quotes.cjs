/**
 * press-quotes.cjs: PRD-26, section press-quotes. AC N2, N3 (docs/tasks/home-h4a.md, phần giao functional-qa). Không ghi giỏ hàng.
 *
 * Chạy (từ tools/), trang thật /?view=qa-home-h4a:
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node qa/press-quotes.cjs <chromium|firefox|webkit> <bề rộng> <ca,ca | n2 | n3>
 *   WebKit: QA_BASE=https://127.0.0.1:9242 (gzip-proxy H2=1). Dưới 768 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Trang giả, không gọi cửa hàng: thêm MOCK=1. Tự thử (bản đúng PASS, mỗi bản hỏng FAIL):
 *   THEME_ROOT=<thư mục theme> node qa/press-quotes.cjs selftest [trình duyệt] [bề rộng] [tên bản hỏng | clean]
 * Ca (nhóm):
 *   n2 = n2click (kèm hai section không ảnh hưởng nhau) · n2keys · n2ctrl · n2hash · n2editor
 *   n3 = n3nojs · n3tabs (chặn section-tabs.js) · n3product (chặn product-tabs.js)
 *   ngoài nhóm: n2idle (60 s để yên, chạy riêng) · n2early (bấm khi product-tabs.js trễ 2 s) · n2cross (asset khác tên miền, K1)
 * Env: THEME_ROOT  thư mục theme (MOCK và n2cross; mặc định repo này) · IDLE_MS (60000) · OUT=<thư mục> ảnh sau mỗi ca
 *      BREAK=<tên trong BREAKS>  phá file trên đường tải, ca tương ứng phải FAIL.
 * In PASS|FAIL từng ý, dòng DATA, cuối cùng FAILED n. Thoát 0 đạt, 1 có FAIL, 2 CHƯA KIỂM. Khung chạy: complementary-products.cjs.
 */
const { createHarness, NotMeasured, IS_MOCK, readTheme } = require('./complementary-products.cjs');

const PAGE = '/?view=qa-home-h4a';
const IDLE_MS = Number(process.env.IDLE_MS) || (IS_MOCK ? 1500 : 60000);
const SLOW_MS = 2000;
const TABS = 3; // quotes of p1 that have text (a, b, c)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const only = (index, count = TABS) => Array.from({ length: count }, (_, i) => i === index);

/** Mỗi section: panel nào nhìn thấy, tab nào được chọn, dấu tab. */
const state = (page) => page.evaluate(() => [...document.querySelectorAll('.s-press-quotes')].map((section) => ({
  isUpgraded: section.hasAttribute('data-upgraded'),
  seen: [...section.querySelectorAll('[data-section-tab-panel]')].map((panel) => {
    const style = getComputedStyle(panel);
    const box = panel.getBoundingClientRect();
    return style.display !== 'none' && style.visibility === 'visible' && Number(style.opacity) > 0.99 && box.width > 1 && box.height > 1;
  }),
  selected: [...section.querySelectorAll('.s-press-quotes__tab')].map((tab) => tab.getAttribute('aria-selected') === 'true'),
})));

const section = (page, index = 0) => page.locator('.s-press-quotes').nth(index);
const tabsOf = (page, index = 0) => section(page, index).locator('.s-press-quotes__tab');

async function openPage(h, { upgraded = true, pathname = PAGE, ...options } = {}) {
  const { page, log } = await h.open(pathname, options);
  const counts = await page.evaluate(() => [...document.querySelectorAll('.s-press-quotes')].map((s) => s.querySelectorAll('.s-press-quotes__tab').length));
  if (counts[0] !== TABS || counts.length !== 3) throw new NotMeasured(`fixture: p1 cần ${TABS} tab, trang cần 3 section (p3 không in), thấy ${JSON.stringify(counts)}`);
  if (upgraded) await page.waitForFunction(() => [...document.querySelectorAll('.s-press-quotes')].every((s) => !s.querySelector('[data-section-tabs]') || s.hasAttribute('data-upgraded')), null, { timeout: 10000 }).catch(() => {});
  await tabsOf(page).first().evaluate((tab) => tab.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await h.settle(page);
  return { page, log };
}

const isOpen = (now, index) => same(now.seen, only(index)) && same(now.selected, only(index));
const quietChecks = (log) => ({ noPageerror: !log.pageerrors.length, noThemeLog: !log.theme.length });
const logs = (log) => ({ pageerrors: log.pageerrors, themeLog: log.theme });

/** Bấm từng tab khi các tab còn là link: đúng một trích dẫn đọc được, đầu trích dẫn không bị header che. */
async function linkTabs(h, options, isBlocked) {
  const { page, log } = await openPage(h, { ...options, upgraded: false });
  if (isBlocked) {
    await page.waitForTimeout(IS_MOCK ? 300 : 1500);
    if (!isBlocked()) throw new NotMeasured('không có request nào bị chặn');
  }
  const first = (await state(page))[0];
  const checks = { notUpgraded: !first.isUpgraded, startsWithFirst: same(first.seen, only(0)) };
  const data = { start: first.seen, steps: [] };
  for (const index of [1, 2, 0]) {
    const target = await tabsOf(page).nth(index).evaluate((tab) => new URL(tab.href).hash);
    await h.press(tabsOf(page).nth(index));
    await page.waitForURL((url) => url.hash === target, { timeout: 8000 }).catch(() => {});
    await h.restScroll(page);
    await h.settle(page);
    const now = (await state(page))[0];
    const place = await section(page).evaluate((root, i) => {
      const panel = root.querySelectorAll('[data-section-tab-panel]')[i];
      const box = panel.getBoundingClientRect();
      const header = document.querySelector('.site-header')?.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 2);
      return { top: Math.round(box.top), headerBottom: header ? Math.round(header.bottom) : 0, isOnTop: !!hit && panel.contains(hit), viewport: innerHeight, text: panel.innerText.trim().length };
    }, index);
    checks[`tab${index + 1}Alone`] = same(now.seen, only(index)) && place.text > 0;
    checks[`tab${index + 1}NotCovered`] = place.top >= Math.max(0, place.headerBottom) - 1 && place.top < place.viewport && place.isOnTop;
    data.steps.push({ index, seen: now.seen, ...place });
  }
  return { checks, data: { ...data, pageerrors: log.pageerrors } };
}

/** Chặn một file; đếm lần chặn. */
function blocking(name) {
  let count = 0;
  return {
    setup: (page) => page.route((url) => url.pathname.endsWith('/' + name), (route) => { count += 1; return route.abort(); }),
    isBlocked: () => count > 0,
  };
}

const CASES = {
  async n2click(h) {
    const { page, log } = await openPage(h);
    const url = page.url();
    const start = await state(page);
    const last = start.length - 1; // p4, the other section with tabs
    const checks = { upgraded: start[0].isUpgraded && start[last].isUpgraded, startsWithFirst: isOpen(start[0], 0) };
    const steps = [];
    for (const index of [1, 2, 0, 1]) {
      await h.press(tabsOf(page).nth(index));
      await h.settle(page);
      const now = (await state(page))[0];
      checks[`click${steps.length + 1}Tab${index + 1}`] = isOpen(now, index);
      steps.push(now.seen);
    }
    const other = await state(page);
    checks.otherSectionUntouched = same(other[last], start[last]);
    await h.press(tabsOf(page, last).last());
    await h.settle(page);
    const after = await state(page);
    checks.otherSectionWorks = same(after[last].seen, only(after[last].seen.length - 1, after[last].seen.length));
    checks.firstSectionKept = isOpen(after[0], 1);
    checks.sameUrl = page.url() === url;
    return { checks: { ...checks, ...quietChecks(log) }, data: { steps, other: after[last].seen, ...logs(log) } };
  },
  async n2keys(h) {
    const { page, log } = await openPage(h);
    const url = page.url();
    const checks = {};
    const steps = [];
    const focusOn = (index) => tabsOf(page).nth(index).evaluate((tab) => tab.focus({ preventScroll: true }));
    const focused = () => section(page).evaluate((root) => [...root.querySelectorAll('.s-press-quotes__tab')].indexOf(document.activeElement));
    await focusOn(0);
    const scroll = await page.evaluate(() => scrollY);
    for (const [key, index] of [['ArrowRight', 1], ['ArrowRight', 2], ['ArrowRight', 0], ['ArrowLeft', 2], ['Home', 0], ['End', 2]]) {
      await page.keyboard.press(key);
      await h.settle(page);
      const now = (await state(page))[0];
      checks[`${steps.length + 1}${key}`] = isOpen(now, index) && (await focused()) === index;
      steps.push([key, now.seen]);
    }
    // Space has to open the focused tab: arrows open on focus, so put the focus on a closed one
    await focusOn(1);
    await page.keyboard.press('Space');
    await h.restScroll(page);
    await h.settle(page);
    const now = (await state(page))[0];
    checks.space = isOpen(now, 1);
    checks.pageNotScrolled = Math.abs((await page.evaluate(() => scrollY)) - scroll) <= 1;
    checks.sameUrl = page.url() === url;
    return { checks: { ...checks, ...quietChecks(log) }, data: { steps, afterSpace: now.seen, ...logs(log) } };
  },
  async n2ctrl(h) {
    const { page, log } = await openPage(h);
    const url = page.url();
    const before = await state(page);
    const popup = page.context().waitForEvent('page', { timeout: 4000 }).catch(() => null);
    await h.press(tabsOf(page).nth(1), { modifiers: ['Control'] });
    const opened = await popup;
    const openedUrl = opened && opened.url();
    await opened?.close();
    await h.settle(page);
    const after = await state(page);
    return { checks: { sameQuote: same(after, before), sameUrl: page.url() === url, ...quietChecks(log) }, data: { openedNewTab: !!opened, openedUrl, seen: after[0].seen, ...logs(log) } };
  },
  async n2hash(h) {
    const first = await openPage(h);
    const hash = await tabsOf(first.page).nth(1).evaluate((tab) => tab.hash);
    await first.page.close();
    if (!hash.startsWith('#PressQuote-')) throw new NotMeasured('id lạ: ' + hash);
    const { page, log } = await openPage(h, { pathname: PAGE + hash });
    const now = (await state(page))[0];
    return { checks: { upgraded: now.isUpgraded, secondShown: isOpen(now, 1), ...quietChecks(log) }, data: { hash, seen: now.seen, ...logs(log) } };
  },
  async n2idle(h) {
    const { page, log } = await openPage(h);
    const before = await state(page);
    await page.evaluate(() => {
      window.qaChanges = 0;
      new MutationObserver((records) => { window.qaChanges += records.length; }).observe(document.querySelector('.s-press-quotes'), { attributes: true, childList: true, subtree: true });
    });
    await page.waitForTimeout(IDLE_MS);
    const changes = await page.evaluate(() => window.qaChanges);
    const after = await state(page);
    // the observer must be alive, else "0 changes" means nothing
    await h.press(tabsOf(page).nth(1));
    if (!(await page.evaluate(() => window.qaChanges))) throw new NotMeasured('máy đếm thay đổi không chạy');
    return { checks: { nothingChanged: changes === 0 && same(after, before), ...quietChecks(log) }, data: { idleMs: IDLE_MS, changes, ...logs(log) } };
  },
  async n2editor(h) {
    const { page, log } = await openPage(h);
    // selectNow: the editor selects the block before the new section has upgraded
    const reload = (selectNow) => page.evaluate(async (now) => {
      const old = document.querySelector('.s-press-quotes').closest('.shopify-section');
      const url = new URL(location.href);
      url.searchParams.set('section_id', old.id.replace('shopify-section-', ''));
      old.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
      const response = await fetch(url);
      const fresh = new DOMParser().parseFromString(await response.text(), 'text/html').getElementById(old.id);
      if (!fresh) return response.status;
      const { id } = old;
      old.outerHTML = fresh.outerHTML;
      const next = document.getElementById(id);
      next.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
      if (now) next.querySelectorAll('[data-section-tab-panel]')[1].dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true }));
      return 0;
    }, selectNow);
    const upgrade = async () => {
      await page.waitForFunction(() => document.querySelector('.s-press-quotes').hasAttribute('data-upgraded'), null, { timeout: 8000 }).catch(() => {});
      await h.settle(page);
      return (await state(page))[0];
    };
    const checks = {};
    const seen = [];
    for (let i = 1; i <= 3; i += 1) {
      const failedStatus = await reload(false);
      if (failedStatus) throw new NotMeasured(`?section_id= không trả section (HTTP ${failedStatus})`);
      const now = await upgrade();
      checks[`reload${i}`] = now.isUpgraded && isOpen(now, 0);
      seen.push(now.seen);
    }
    await section(page).locator('[data-section-tab-panel]').nth(1).evaluate((panel) => panel.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true })));
    await h.settle(page);
    const selected = (await state(page))[0];
    checks.selectOpensSecond = isOpen(selected, 1);
    await h.press(tabsOf(page).nth(2));
    await h.settle(page);
    checks.clickStillWorks = isOpen((await state(page))[0], 2);
    await reload(true);
    const early = await upgrade();
    checks.selectBeforeUpgrade = isOpen(early, 1);
    return { checks: { ...checks, ...quietChecks(log) }, data: { seen, selected: selected.seen, early: early.seen, ...logs(log) } };
  },
  async n2early(h) {
    let isHeld = false;
    const { page, log } = await openPage(h, {
      upgraded: false,
      waitUntil: 'domcontentloaded', // WebKit holds the load event until product-tabs.js arrives
      setup: (p) => p.route((url) => url.pathname.endsWith('/product-tabs.js'), async (route) => { isHeld = true; await p.waitForTimeout(SLOW_MS + (IS_MOCK ? 0 : 1500)).catch(() => {}); await route.fallback().catch(() => {}); }),
    });
    if (!isHeld || (await state(page))[0].isUpgraded) throw new NotMeasured('section đã nâng cấp trước khi bấm');
    await h.press(tabsOf(page).nth(1));
    await h.settle(page);
    const before = (await state(page))[0];
    if (before.isUpgraded) throw new NotMeasured('section nâng cấp trong lúc bấm');
    await page.waitForFunction(() => document.querySelector('.s-press-quotes').hasAttribute('data-upgraded'), null, { timeout: 15000 }).catch(() => {});
    await h.settle(page);
    const after = (await state(page))[0];
    return { checks: { opensAsLink: same(before.seen, only(1)), keptAfterUpgrade: after.isUpgraded && isOpen(after, 1), ...quietChecks(log) }, data: { before: before.seen, after: after.seen, ...logs(log) } };
  },
  async n2cross(h) {
    let stats;
    const { page, log } = await openPage(h, { setup: async (p) => { stats = await h.serveCrossOrigin(p); } });
    if (!stats.rewritten) throw new NotMeasured('không đổi được địa chỉ asset nào');
    await h.press(tabsOf(page).nth(1));
    await h.settle(page);
    const now = (await state(page))[0];
    return { checks: { upgraded: now.isUpgraded, clickWorks: isOpen(now, 1), modulesFromOtherDomain: ['section-tabs.js', 'product-tabs.js'].every((name) => stats.served.has(name)), ...quietChecks(log) }, data: { rewritten: stats.rewritten, served: [...stats.served], seen: now.seen, ...logs(log) } };
  },

  n3nojs: (h) => linkTabs(h, { script: false }),
  n3tabs: (h) => { const { setup, isBlocked } = blocking('section-tabs.js'); return linkTabs(h, { setup }, isBlocked); },
  n3product: (h) => { const { setup, isBlocked } = blocking('product-tabs.js'); return linkTabs(h, { setup }, isBlocked); },
};

const GROUPS = {
  n2: ['n2click', 'n2keys', 'n2ctrl', 'n2hash', 'n2editor'],
  n3: ['n3nojs', 'n3tabs', 'n3product'],
};

const JS = 'section-tabs.js';
const style = (css) => ({ target: 'page', from: '</head>', to: `<style>${css}</style></head>` });
const BREAKS = {
  'url-changes': { target: JS, fails: 'n2click', from: 'else event.preventDefault();', to: '' },
  'wrong-row': { target: JS, fails: 'n2click', from: "this.querySelector('[data-section-tabs]')", to: "document.querySelector('[data-section-tabs]')" },
  'no-space': { target: JS, fails: 'n2keys', from: 'if (!event.repeat) tab.click();', to: '' },
  'no-home': { target: 'product-tabs.js', fails: 'n2keys', from: "if (key === 'Home') return tabs[0];", to: '' },
  'ctrl-opens-here': { target: JS, fails: 'n2ctrl', from: 'if (hasModifier(event)) event.stopPropagation();', to: 'if (false) return;' },
  'ignores-hash': { target: JS, fails: 'n2hash', from: '?? this.tabOfHash()', to: '' },
  autoplay: { target: JS, fails: 'n2idle', from: "this.toggleAttribute('data-upgraded', true);", to: "this.toggleAttribute('data-upgraded', true); setTimeout(() => this.tabs[2].click(), 900);" },
  'no-select': { target: JS, fails: 'n2editor', from: "if (this.hasAttribute('data-upgraded')) tab.click();", to: "if (this.hasAttribute('data-upgraded')) return;" },
  'no-early-select': { target: JS, fails: 'n2editor', from: 'else this.requestedTab = tab;', to: '' },
  'forgets-press': { target: JS, fails: 'n2early', from: '?? this.tabOfHash()', to: '' },
  'page-origin': { target: JS, fails: 'n2cross', from: 'import(new URL(this.dataset.tabsSrc, location.href))', to: 'import(location.origin + new URL(this.dataset.tabsSrc, location.href).pathname)' },
  'all-shown': { ...style('.s-press-quotes [data-section-tab-panel]{visibility:visible!important;opacity:1!important}'), fails: 'n3nojs' },
  'target-hidden': { ...style('[data-section-tab-panel]:target:not(:first-child){visibility:hidden!important}'), fails: 'n3tabs' },
  'under-header': { ...style('html{scroll-padding-top:0!important}.s-press-quotes [data-section-tab-panel]{scroll-margin-top:0!important}'), fails: 'n3product' },
};

// ---------------------------------------------------------------- Trang giả (MOCK=1): CSS thật của hai file, markup theo §2 của task
const asset = (name) => `//shop.test/cdn/shop/t/1/assets/${name}?v=1`;
const stylesheetOf = (file) => /\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet/.exec(readTheme(file))[1];
const LONG = 'This sample text only checks how a long quote wraps. '.repeat(12);
const mockSection = (id, texts) => {
  const panelId = (i) => `PressQuote-${id}-${'abcdef'[i]}`;
  const hasTabs = texts.length > 1;
  const tabs = texts.map((_, i) => `<a class="s-press-quotes__tab" id="PressTab-${panelId(i)}" href="#${panelId(i)}"${i ? '' : ' aria-current="true"'}>Name ${i + 1}</a>`).join('');
  const panels = texts.map((text, i) => `<div class="b-press-quote" id="${panelId(i)}" data-section-tab-panel data-press-name="Name ${i + 1}"><figure class="b-press-quote__figure"><blockquote class="b-press-quote__quote heading-2xl"><p>${text}</p></blockquote></figure></div>`).join('');
  return `<div id="shopify-section-${id}" class="shopify-section"><section-tabs class="s-press-quotes" data-tabs-src="${asset('product-tabs.js')}">${hasTabs ? `<div class="s-press-quotes__tabs" role="group" aria-label="Press quotes" data-section-tabs>${tabs}</div>` : ''}<div class="s-press-quotes__panels">${panels}</div></section-tabs>${hasTabs ? `<script type="module" src="${asset(JS)}"></script>` : ''}</div>`;
};
const MOCK_SECTIONS = { t__p1: ['Short.', LONG, 'Third.'], t__p2: ['Only.'], t__p4: ['1', '2', '3', '4', '5', '6'] };

function mockSite(url) {
  if (url.pathname !== '/') return undefined;
  const wanted = url.searchParams.get('section_id');
  if (wanted) return { body: mockSection(wanted, MOCK_SECTIONS[wanted]) };
  const sections = Object.entries(MOCK_SECTIONS).map(([id, texts]) => mockSection(id, texts)).join('');
  return {
    body: `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>[hidden]{display:none!important}
      html{scroll-padding-top:80px;--stf-size-44:2.75rem;--stf-size-120:7.5rem;--stf-space-8:.5rem;--stf-space-32:2rem;--stf-space-48:3rem;--stf-space-64:4rem;--stf-layout-padding:1rem;--stf-container-sm:640px;--stf-border-bold:2px;--stf-duration-base:.2s;--stf-ease-out:ease-out}
      body{margin:0}.site-header{position:sticky;top:0;height:80px;background:#ddd;z-index:9}.heading-2xl{font-size:2rem}
      ${stylesheetOf('sections/press-quotes.liquid')}${stylesheetOf('blocks/_press-quote.liquid')}</style></head>
      <body><header class="site-header">Header</header><div style="height:600px"></div>${sections}<div style="height:1500px"></div></body></html>`,
  };
}

createHarness({
  file: __filename, groups: GROUPS, cases: CASES, breaks: BREAKS, mockSite,
  pagePath: (url) => url.pathname === '/',
  warmPath: PAGE,
  selfTestCases: [...GROUPS.n2, ...GROUPS.n3, 'n2idle', 'n2early', 'n2cross'],
})();
