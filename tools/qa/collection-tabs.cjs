// collection-tabs.cjs: behaviour of assets/collection-tabs.js (PRD-24 b-N1..N6, A1, A2, P1) on /?view=qa-home-h2-tabs.
// Run from tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 node qa/collection-tabs.cjs <case...> [--browser firefox|webkit] [--width 375] [--break <name>]
// Cases: switch modified slow error fallback ids editor keyboard focus cross cls reattach
// --break serves a deliberately broken copy of the JS (the theme file is not touched) to prove a case can fail:
//   no-modifier no-restore no-abort no-hold no-rescue no-idprefix no-signal no-tabindex no-reattach no-viewall
// Every page.route prints how many times it matched. Exit 0 all PASS, 1 a FAIL, 2 not measured (error or a route that matched nothing).
const fs = require('fs');
const path = require('path');
const { openPreview, safeGoto, settle } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf('--' + name);
  return at < 0 ? fallback : argv.splice(at, 2)[1];
};
const BROWSER = flag('browser', 'chromium');
const WIDTH = Number(flag('width', 1440));
const BREAK = flag('break', '');
// The fixture's first section needs show_view_all: true, off by default (sections/collection-tabs.liquid:146,362).
const PATH = '/?view=qa-home-h2-tabs';
const CARDS = /section_id=collection-tab-cards/;
const BREAKS = {
  'no-modifier': ['if (hasModifier(event)) event.stopPropagation();\n      else event.preventDefault();', 'event.preventDefault();'],
  'no-restore': ['panel.hidden = true;\n      this.shownPanel.hidden = false;', ''],
  'no-abort': ['this.pending.controller.abort();\n    this.endPending();', 'clearTimeout(this.pending.timer);'],
  'no-hold': ['if (height) this.panels.style', 'if (false) this.panels.style'],
  'no-rescue': ["=== 'hidden')) {\n      tab.focus();", "=== 'hidden')) {"],
  'no-idprefix': ['.replaceAll(ID_PLACEHOLDER, () => tab.id)', ''],
  'no-signal': [
    "this.cancelAll(), { signal });\n    window.addEventListener('pageshow', (event) => {\n      if (event.persisted) this.recover();\n    }, { signal });",
    "this.cancelAll());\n    window.addEventListener('pageshow', (event) => {\n      if (event.persisted) this.recover();\n    });",
  ],
  'no-tabindex': ['this.list.tabIndex = -1;', ''],
  'no-reattach': ['this.recover(); // moved', '// moved'],
  'no-viewall': ['this.updateViewAll(tab);', ''],
};

let failed = 0;
let notMeasured = 0;
const routes = [];
const errors = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function check(name, ok, detail) {
  if (!ok) failed += 1;
  console.log(ok ? 'PASS' : 'FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
}

async function route(page, label, pattern, handler) {
  const entry = { label, hits: 0 };
  routes.push(entry);
  const wrapped = async (r) => {
    entry.hits += 1;
    await handler(r).catch(() => {});
  };
  await page.route(pattern, wrapped);
  return () => page.unroute(pattern, wrapped);
}
const delay = (page, ms) => route(page, `delay ${ms}`, CARDS, async (r) => {
  await sleep(ms);
  await r.continue();
});

async function open(page, { wait = true, waitUntil = 'load' } = {}) {
  await safeGoto(page, new URL(PATH, page.url()).href, { waitUntil });
  if (wait) await page.waitForSelector('collection-tabs[data-upgraded]', { state: 'attached', timeout: 15000 });
}

const section = (page, i = 0) => page.locator('collection-tabs').nth(i);
const tabAt = (page, s, t) => section(page, s).locator('[data-collection-tab]').nth(t);

const read = (page, i = 0) => page.evaluate((i) => {
  const root = document.querySelectorAll('collection-tabs')[i];
  const tabs = [...root.querySelectorAll('[data-collection-tab]')];
  const shown = [...root.querySelectorAll('[data-collection-tabs-panel]')].filter((p) => !p.hidden);
  const viewAll = root.querySelector('[data-collection-tabs-view-all]');
  const active = document.activeElement;
  return {
    selected: tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
    busy: tabs.filter((t) => t.hasAttribute('data-busy')).length,
    shown: shown.length,
    shownFor: shown[0] ? tabs.findIndex((t) => t.getAttribute('aria-controls') === shown[0].id) : -1,
    state: shown[0]?.dataset.state,
    cards: shown[0]?.querySelectorAll('li.s-collection-tabs__item').length,
    message: shown[0]?.querySelector('[data-collection-tabs-message-text]')?.textContent ?? null,
    messageLink: shown[0]?.querySelector('[data-collection-tabs-message-link]')?.getAttribute('href') ?? null,
    status: root.querySelector('[data-collection-tabs-status]').textContent,
    viewAll: viewAll?.getAttribute('href'),
    viewAllSeen: viewAll ? getComputedStyle(viewAll).visibility === 'visible' : null,
    focus: active === document.body ? 'body' : active.matches('[data-collection-tab]') ? 'tab' + tabs.indexOf(active) : active.tagName,
  };
}, i);

const waitShown = (page, i, t) => page.waitForFunction(([i, t]) => {
  const root = document.querySelectorAll('collection-tabs')[i];
  const panel = document.getElementById(root.querySelectorAll('[data-collection-tab]')[t].getAttribute('aria-controls'));
  return !panel.hidden && !!panel.dataset.state;
}, [i, t], { timeout: 20000 });

function countCards(page) {
  const list = [];
  page.on('request', (req) => CARDS.test(req.url()) && list.push(new URL(req.url()).pathname));
  return list;
}

const titles = (page, handle) => page.evaluate(async (handle) => {
  const html = await (await fetch(`/collections/${handle}?section_id=collection-tab-cards`)).text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('[data-collection-tab-cards] > li .product-card__title')].slice(0, 8).map((e) => e.textContent.trim());
}, handle);
const shownTitles = (page) => section(page).locator('[data-collection-tabs-panel]:not([hidden]) .product-card__title')
  .evaluateAll((list) => list.map((e) => e.textContent.trim()));

const CASES = {
  async switch(page) {
    await open(page);
    const wanted = await titles(page, 'bags');
    const requests = countCards(page);
    const url = page.url();
    await tabAt(page, 0, 1).click();
    await waitShown(page, 0, 1);
    let s = await read(page);
    check('N1 bags cards, same URL, view all', s.cards > 0 && s.cards <= 8 && page.url() === url && s.viewAll === '/collections/bags', s);
    const got = await shownTitles(page);
    check('N1 the cards are those of bags', JSON.stringify(got) === JSON.stringify(wanted), { got: got.length, wanted: wanted.length });
    await tabAt(page, 0, 0).click();
    await tabAt(page, 0, 1).click();
    await sleep(800);
    check('N1 back to sale then bags: no new request', requests.length === 1, requests);
    await tabAt(page, 0, 2).hover();
    await sleep(700);
    await tabAt(page, 0, 2).click();
    await waitShown(page, 0, 2);
    check('N1 hover then press: one request', requests.filter((p) => p.endsWith('/sandals')).length === 1, requests);
    await tabAt(page, 0, 2).click();
    s = await read(page);
    check('press the selected ready tab again: unchanged', s.selected === 2 && s.shownFor === 2 && requests.length === 2, s);
  },

  async modified(page, context) {
    await open(page);
    const requests = countCards(page);
    const isWebkit = BROWSER === 'webkit';
    if (isWebkit) console.log('SKIP modified: Meta and middle click (Playwright WebKit on Windows navigates the same tab, plain links too)');
    for (const how of isWebkit ? ['Shift'] : ['Control', 'Shift', 'middle']) {
      const popup = context.waitForEvent('page', { timeout: 6000 }).catch(() => null);
      await tabAt(page, 0, 1).click(how === 'middle' ? { button: 'middle' } : { modifiers: [how] });
      const opened = await popup;
      const s = await read(page);
      check(`N1 ${how} click: browser opens a page, tab unchanged`, !!opened && s.selected === 0, { opened: !!opened, selected: s.selected });
      await opened?.close();
      if (new URL(page.url()).search !== new URL(PATH, page.url()).search) await open(page);
    }
    // The pointer rests on the tab, so the request on hover intent may go out: one at most.
    check('modified clicks ask for no cards of their own', requests.length <= 1, requests);
  },

  async slow(page) {
    await delay(page, 2000);
    await open(page);
    const requests = countCards(page);
    await page.evaluate(() => {
      window.frames_ = { min: 9, max: 0, n: 0 };
      const root = document.querySelector('collection-tabs');
      const tick = () => {
        const seen = [...root.querySelectorAll('[data-collection-tabs-panel]')].filter((p) => p.offsetHeight > 50).length;
        window.frames_.min = Math.min(window.frames_.min, seen);
        window.frames_.max = Math.max(window.frames_.max, seen);
        window.frames_.n += 1;
        requestAnimationFrame(tick);
      };
      tick();
    });
    await tabAt(page, 0, 1).click();
    await sleep(150);
    let s = await read(page);
    check('N2 loading: old panel shown, busy, view all new, silent', s.shownFor === 0 && s.busy === 1 && s.viewAll === '/collections/bags' && s.status === '', s);
    await sleep(600);
    s = await read(page);
    check('A2 status after 500 ms', /Loading/.test(s.status), s.status);
    await tabAt(page, 0, 1).click();
    await tabAt(page, 0, 1).click();
    await waitShown(page, 0, 1);
    s = await read(page);
    check('N2 three presses: one request; loaded announced', requests.length === 1 && /loaded/i.test(s.status) && s.busy === 0, { requests, s });
    const frames = await page.evaluate(() => window.frames_);
    check('N2 exactly one panel on screen in every frame', frames.n > 10 && frames.min === 1 && frames.max === 1, frames);
    await open(page);
    requests.length = 0;
    await tabAt(page, 0, 1).click();
    await sleep(200);
    await tabAt(page, 0, 2).click();
    await sleep(3500);
    s = await read(page);
    check('N2 bags then sandals: sandals only, no error', s.shownFor === 2 && s.state === 'ready' && s.message === null && s.busy === 0 && !/could|couldn/i.test(s.status), s);
    const bagsState = await page.evaluate(() => {
      const root = document.querySelector('collection-tabs');
      return document.getElementById(root.querySelectorAll('[data-collection-tab]')[1].getAttribute('aria-controls')).dataset.state ?? null;
    });
    check('N2 the dropped tab stays not loaded', bagsState === null, bagsState);
    await tabAt(page, 0, 1).click();
    await sleep(200);
    await tabAt(page, 0, 0).click();
    await sleep(3000);
    s = await read(page);
    check('N2 back to a ready tab while loading: stays there, silent', s.shownFor === 0 && s.busy === 0 && s.status === '', s);
  },

  async error(page) {
    await open(page);
    const unhandled = [];
    // Shopify's own web components report their failed imports too: not the theme's.
    page.on('pageerror', (e) => /cdn\.shopify\.com\/storefront/.test(e.message) || unhandled.push(e.message));
    const modes = {
      offline: (r) => r.abort('internetdisconnected'),
      500: (r) => r.fulfill({ status: 500, body: 'x' }),
      200: (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<form action="/password"><input type="password"></form>' }),
      429: (r) => r.fulfill({ status: 429, body: 'slow down' }),
    };
    let t = 0;
    for (const [mode, handler] of Object.entries(modes)) {
      await open(page);
      const requests = countCards(page);
      const off = await route(page, mode, CARDS, handler);
      await tabAt(page, 0, 1).click();
      await waitShown(page, 0, 1);
      let s = await read(page);
      check(`N3 ${mode}: error text, link, view all hidden`, s.state === 'error' && !!s.message && s.messageLink === '/collections/bags' && s.status === s.message && !s.viewAllSeen, s);
      await sleep(5000);
      check(`N3 ${mode}: no retry by itself`, requests.length === 1, requests.length);
      if (mode === '429') {
        await tabAt(page, 0, 2).hover();
        await sleep(800);
        check('N3 after 429 hover asks nothing', requests.length === 1, requests.length);
      }
      await off();
      if (t++ % 2) {
        await tabAt(page, 0, 1).focus();
        await page.keyboard.press('Enter');
      } else await tabAt(page, 0, 1).click();
      await page.waitForFunction(() => document.querySelector('collection-tabs [data-collection-tabs-panel]:not([hidden])').dataset.state === 'ready', null, { timeout: 15000 });
      s = await read(page);
      check(`N3 ${mode}: press again gives cards and view all`, s.cards > 0 && s.viewAllSeen, s);
    }
    check('N3 no uncaught error', unhandled.length === 0, unhandled);
    await open(page);
    await route(page, 'empty', CARDS, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<div><ul data-collection-tab-cards></ul></div>' }));
    await tabAt(page, 0, 1).click();
    await waitShown(page, 0, 1);
    const s = await read(page);
    check('empty collection: text, link, announced, view all hidden', s.state === 'empty' && s.messageLink === '/collections/bags' && s.status === s.message && !s.viewAllSeen, s);
  },

  async fallback(page) {
    const off = await route(page, 'block product-tabs.js', /product-tabs\.js/, (r) => r.abort());
    await open(page, { wait: false });
    await sleep(1500);
    const isPlain = await section(page).evaluate((root) => !root.hasAttribute('data-upgraded') && !root.querySelector('[role="tab"]'));
    await tabAt(page, 0, 1).click();
    await page.waitForURL(/\/collections\/bags/, { timeout: 20000 });
    check('N5 product-tabs.js blocked: tabs stay links', isPlain, new URL(page.url()).pathname);
    await off();
    await delay(page, 4000);
    await open(page);
    await tabAt(page, 0, 1).click();
    await sleep(500);
    await page.goto(new URL('/collections/all', page.url()).href, { waitUntil: 'load' });
    await page.goBack({ waitUntil: 'load' });
    await sleep(6000);
    let s = await read(page);
    check('N5 leave while loading, Back: no error, selected tab has cards', s.state === 'ready' && s.message === null && s.shownFor === s.selected, s);
    await open(page);
    const requests = countCards(page);
    await tabAt(page, 0, 1).click();
    await sleep(500);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    s = await read(page);
    check('N5 pagehide drops the request silently', s.busy === 0 && s.status === '' && s.shownFor === 0, s);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await waitShown(page, 0, 1);
    s = await read(page);
    check('N5 pageshow loads the selected tab again', s.state === 'ready' && requests.length === 2, { s, n: requests.length });
  },

  async ids(page) {
    await open(page);
    await tabAt(page, 3, 1).click();
    await waitShown(page, 3, 1);
    await sleep(1500);
    const t4 = section(page, 3).locator('[data-collection-tabs-panel]:not([hidden])');
    await t4.scrollIntoViewIfNeeded();
    const next = t4.locator('[data-row-next]');
    const before = await t4.locator('[data-row-list]').evaluate((l) => l.scrollLeft);
    await next.click();
    await sleep(1200);
    const after = await t4.locator('[data-row-list]').evaluate((l) => l.scrollLeft);
    check('N4 empty-first section: row arrow scrolls', after > before, { before, after });
    const js = await page.evaluate(() => ({ card: !!window.productCardQuickAdd, row: !!customElements.get('scroll-row') }));
    check('N4 card and row scripts run', js.card && js.row, js);
    for (const s of [0, 1]) {
      for (const t of [1, 2]) {
        await tabAt(page, s, t).click();
        await waitShown(page, s, t);
      }
    }
    const dup = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('collection-tabs [id]')].map((e) => e.id);
      const groups = {};
      document.querySelectorAll('collection-tabs input[type="radio"][name]').forEach((r) => (groups[r.name] ??= new Set()).add(r.closest('[data-product-card]')));
      return { ids: ids.filter((id, i) => ids.indexOf(id) !== i).slice(0, 5), shared: Object.values(groups).filter((g) => g.size > 1).length, radios: Object.keys(groups).length, sizes: [...new Set([...document.querySelectorAll('collection-tabs')[0].querySelectorAll('img[sizes]')].map((i) => i.sizes))] };
    });
    check('N4 no repeated id or radio name', dup.ids.length === 0 && dup.shared === 0, dup);
    check('card image sizes follow the section', dup.sizes.length === 1, dup.sizes);
  },

  async editor(page) {
    await open(page);
    const requests = countCards(page);
    const errors_ = [];
    page.on('pageerror', (e) => /cdn\.shopify\.com\/storefront/.test(e.message) || errors_.push(e.message));
    // Each replaced element leaves with tab 2 selected: a window listener that survived it would ask for those cards.
    for (let i = 0; i < 3; i++) {
      await tabAt(page, 0, 1).click();
      await waitShown(page, 0, 1);
      await page.mouse.move(0, 0);
      await section(page).evaluate(async (root) => {
        const doc = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
        root.outerHTML = doc.querySelector('collection-tabs').outerHTML;
      });
      await page.waitForFunction(() => document.querySelector('collection-tabs').hasAttribute('data-upgraded'));
    }
    requests.length = 0;
    await page.evaluate(() => {
      for (const type of ['pagehide', 'pageshow']) window.dispatchEvent(new PageTransitionEvent(type, { persisted: true }));
    });
    await sleep(1500);
    check('N6 replaced elements keep no window listener: no request, no error', requests.length === 0 && errors_.length === 0, { requests, errors: errors_ });
    requests.length = 0;
    await tabAt(page, 0, 1).click();
    await waitShown(page, 0, 1);
    check('N6 replaced 3 times: one press, one request', requests.length === 1, requests);
    await section(page).evaluate((root) => root.parentElement.append(root));
    await sleep(500);
    await tabAt(page, 0, 0).click();
    await tabAt(page, 0, 1).click();
    const moved = await read(page);
    check('N6 moved element keeps its panels and cards', moved.shownFor === 1 && moved.cards > 0 && requests.length === 1, moved);
    const select = () => tabAt(page, 0, 2).evaluate((tab) => tab.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true })));
    await select();
    await waitShown(page, 0, 2);
    let s = await read(page);
    check('N6 block select after upgrade opens tab 3', s.selected === 2 && s.shownFor === 2, s);
    await route(page, 'slow product-tabs.js', /product-tabs\.js/, async (r) => {
      await sleep(2000);
      await r.continue();
    });
    // Not 'load': Firefox holds it back until the import() of the delayed file has finished.
    await open(page, { wait: false, waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!customElements.get('collection-tabs'));
    const isEarly = await section(page).evaluate((root) => !root.hasAttribute('data-upgraded'));
    check('N6 the select below happens before the upgrade', isEarly);
    await select();
    await page.waitForSelector('collection-tabs[data-upgraded]', { state: 'attached' });
    await waitShown(page, 0, 2);
    s = await read(page);
    check('N6 block select before upgrade opens tab 3', s.selected === 2 && s.shownFor === 2, s);
  },

  async keyboard(page) {
    await open(page);
    const step = async (key, wanted) => {
      await page.keyboard.press(key);
      await sleep(150);
      const s = await read(page, 2);
      check(`A1 ${key} selects tab ${wanted}`, s.selected === wanted && s.focus === 'tab' + wanted, { selected: s.selected, focus: s.focus });
    };
    await tabAt(page, 2, 0).focus();
    await page.evaluate(() => (window.y0 = scrollY));
    await step('ArrowRight', 1);
    await step('ArrowLeft', 0);
    await step('ArrowLeft', 5);
    await step('Home', 0);
    await step('End', 5);
    const inRow = () => page.evaluate(() => {
      const tab = document.activeElement.getBoundingClientRect();
      const row = document.activeElement.parentElement.getBoundingClientRect();
      return tab.left >= row.left - 1 && tab.right <= row.right + 1;
    });
    check('focused tab is fully in the tab row', await inRow());
    await step('Home', 0);
    await tabAt(page, 2, 1).focus();
    const y = await page.evaluate(() => scrollY);
    await page.keyboard.press(' ');
    await waitShown(page, 2, 1);
    let s = await read(page, 2);
    check('A1 Space selects, page does not scroll', s.selected === 1 && s.focus === 'tab1' && (await page.evaluate(() => scrollY)) === y, s);
    await tabAt(page, 2, 2).focus();
    await page.keyboard.press('Enter');
    await waitShown(page, 2, 2);
    check('A1 Enter selects', (await read(page, 2)).selected === 2);
    await page.keyboard.press('Tab');
    const next = await page.evaluate(() => ({ inPanel: !!document.activeElement.closest('[data-collection-tabs-panel]:not([hidden])') }));
    check('A1 Tab goes from the tab into the shown panel', next.inPanel, next);
    await page.keyboard.press('Shift+Tab');
    await sleep(100);
    s = await read(page, 2);
    check('A1 Shift+Tab returns to the selected tab, in view', s.focus === 'tab2' && (await inRow()), s.focus);
    const box = await section(page, 2).locator('[data-collection-tabs-list]').evaluate((l) => ({ role: l.getAttribute('role'), tabindex: l.getAttribute('tabindex') }));
    // The attribute, not the property: a div without tabindex also reads -1, and Firefox would still stop on it.
    check('tablist is not a Tab stop', box.role === 'tablist' && box.tabindex === '-1', box);
  },

  async reattach(page) {
    await delay(page, 2000);
    const requests = countCards(page);
    await open(page);
    check('first upgrade asks for no cards', requests.length === 0, requests);
    const move = () => section(page).evaluate((root) => root.parentElement.append(root));
    await tabAt(page, 0, 1).click();
    await sleep(300);
    await move();
    await sleep(4000);
    let s = await read(page);
    check('moved while loading: tab, panel and view all are one collection', s.selected === 1 && s.shownFor === 1 && s.state === 'ready' && s.viewAll === '/collections/bags' && s.busy === 0, s);
    await tabAt(page, 0, 2).evaluate((tab) => tab.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true })));
    await waitShown(page, 0, 2);
    await tabAt(page, 0, 0).click();
    await move();
    await sleep(800);
    s = await read(page);
    check('a block select already used does not jump the tab on the next move', s.selected === 0 && s.shownFor === 0, s);
    await open(page);
    const off = await route(page, 'fail once', CARDS, (r) => r.fulfill({ status: 500, body: 'x' }));
    await tabAt(page, 0, 1).click();
    await waitShown(page, 0, 1);
    await off();
    await section(page).locator('[data-collection-tabs-message-link]').focus();
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await sleep(300);
    s = await read(page);
    check('pageshow with focus on the error link: focus does not drop to body', s.focus !== 'body', s);
    await sleep(3500);
    s = await read(page);
    check('then the cards arrive and focus is on the selected tab', s.state === 'ready' && s.focus === 'tab1', s);
  },

  async focus(page) {
    await delay(page, 1500);
    await open(page);
    await tabAt(page, 0, 1).click();
    const card = section(page).locator('[data-collection-tabs-panel]:not([hidden]) a.product-card__title').first();
    await card.focus();
    await waitShown(page, 0, 1);
    await sleep(100);
    let s = await read(page);
    check('A1 focus on an old card that gets hidden moves to the selected tab', s.focus === 'tab1', s.focus);
    await tabAt(page, 0, 2).click();
    await section(page).locator('[data-collection-tabs-view-all]').focus();
    await waitShown(page, 0, 2);
    s = await read(page);
    check('focus on View all stays when it stays visible', s.focus === 'A', s.focus);
    await open(page);
    await tabAt(page, 0, 1).click();
    await page.evaluate(() => {
      const root = document.querySelector('collection-tabs');
      const dialog = document.body.appendChild(document.createElement('dialog'));
      dialog.id = 'qa-dialog';
      dialog.innerHTML = '<button>close</button>';
      root.querySelector('[data-collection-tabs-panel]:not([hidden]) a.product-card__title').focus();
      dialog.showModal();
    });
    await waitShown(page, 0, 1);
    await page.evaluate(() => document.getElementById('qa-dialog').close());
    await sleep(300);
    s = await read(page);
    check('A5 dialog opened from an old card: closing it gives focus to the tab', s.focus === 'tab1', s.focus);
  },

  // K1: theme assets on another origin than the page, as in the theme editor. Served from assets/ on disk.
  async cross(page) {
    const themeJs = /(?:https?:)?(?:\/\/[^"'\s/]+)?\/cdn\/shop\/t\/\d+\/assets\/([a-z0-9._-]+\.js)(\?[^"'\s]*)?/g;
    const served = [];
    await route(page, 'rewrite document', /view=qa-home-h2-tabs/, async (r) => {
      const response = await r.fetch();
      const body = (await response.text()).replace(themeJs, (match, name) => '//cdn.shopify.com/s/files/qa-cross/assets/' + name);
      await r.fulfill({ response, body });
    });
    await route(page, 'fake cdn', /s\/files\/qa-cross\/assets\//, async (r) => {
      const name = path.basename(new URL(r.request().url()).pathname);
      served.push(name);
      const body = fs.readFileSync(path.join(__dirname, '..', '..', 'assets', name));
      await r.fulfill({ headers: { 'access-control-allow-origin': '*', 'content-type': 'application/javascript' }, body });
    });
    await open(page);
    await tabAt(page, 3, 1).click();
    await waitShown(page, 3, 1);
    await sleep(2000);
    const js = await page.evaluate(() => ({ card: !!window.productCardQuickAdd, row: !!customElements.get('scroll-row') }));
    const wanted = ['collection-tabs.js', 'product-tabs.js', 'product-card.js', 'scroll-row.js'];
    check('N6 cross origin assets: upgrade, cards, lazy files', wanted.every((n) => served.includes(n)) && js.card && js.row, { ...js, served: [...new Set(served)] });
  },

  async cls(page) {
    if (BROWSER !== 'chromium') return console.log('SKIP cls: layout-shift is Chromium only');
    await route(page, 'block fonts', /\.woff2?(\?|$)/, (r) => r.abort());
    await delay(page, 2000);
    await open(page);
    await page.evaluate(() => {
      const panels = document.querySelector('collection-tabs [data-collection-tabs-panels]');
      scrollTo(0, panels.getBoundingClientRect().bottom + scrollY - innerHeight * 0.6);
      window.shift = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => (window.shift += e.value))).observe({ type: 'layout-shift' });
    });
    await sleep(1500);
    let tallest = 0;
    const move = async (t, label) => {
      const before = await page.evaluate(() => {
        window.shift = 0;
        return document.querySelector('collection-tabs [data-collection-tabs-panels]').offsetHeight;
      });
      tallest = Math.max(tallest, before);
      await tabAt(page, 0, t).evaluate((tab) => tab.click());
      await waitShown(page, 0, t);
      await settle(page);
      await sleep(400);
      const after = await page.evaluate(() => ({ shift: window.shift, h: document.querySelector('collection-tabs [data-collection-tabs-panels]').offsetHeight }));
      const isTaller = after.h > tallest + 0.5;
      const detail = { cls: +after.shift.toFixed(4), before, after: after.h, taller: isTaller };
      if (isTaller) console.log('INFO', `P1 ${label}: new panel taller than all before`, JSON.stringify(detail));
      else check(`P1 CLS ${label}`, after.shift <= 0.01, detail);
    };
    await move(1, 'sale > bags');
    await move(2, 'bags > sandals');
    await move(0, 'sandals > sale (cached)');
    await open(page);
    tallest = 0;
    await page.evaluate(() => {
      const panels = document.querySelector('collection-tabs [data-collection-tabs-panels]');
      scrollTo(0, panels.getBoundingClientRect().bottom + scrollY - innerHeight * 0.6);
      window.shift = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => (window.shift += e.value))).observe({ type: 'layout-shift' });
    });
    await sleep(1500);
    await route(page, 'fail', CARDS, async (r) => {
      await sleep(2000);
      await r.fulfill({ status: 500, body: 'x' });
    });
    await move(1, 'sale > error tab');
    await move(0, 'error tab > sale');
    await page.setViewportSize({ width: WIDTH - 40, height: 900 });
    await sleep(500);
    const hold = await section(page).locator('[data-collection-tabs-panels]').evaluate((p) => p.style.getPropertyValue('--stf-local-s-collection-tabs-hold'));
    check('held height is dropped when the width changes', hold === '', hold);
  },
};

(async () => {
  const names = argv.filter((a) => CASES[a]);
  if (!names.length) throw new Error('give a case: ' + Object.keys(CASES).join(' '));
  const { browser, context, page } = await openPreview({ path: '/cart.js', browserName: BROWSER, viewport: { width: WIDTH, height: 900 }, noPopup: true });
  const home = page.url();
  for (const name of names) {
    const tab = await context.newPage();
    await tab.goto(home);
    console.log(`-- ${name} ${BROWSER} ${WIDTH}${BREAK ? ' break=' + BREAK : ''}`);
    if (BREAK) {
      const [from, to] = BREAKS[BREAK];
      const source = fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'collection-tabs.js'), 'utf8').replace(/\r\n/g, '\n');
      if (!source.includes(from)) throw new Error('break does not match the source: ' + BREAK);
      await route(tab, 'broken js', /assets\/collection-tabs\.js/, (r) => r.fulfill({ contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: source.replace(from, to) }));
    }
    try {
      await CASES[name](tab, context);
    } catch (error) {
      notMeasured += 1;
      console.log('ERROR', name, error.message.split('\n')[0]);
    }
    await tab.close();
  }
  await browser.close();
  for (const r of routes) console.log(`route "${r.label}" matched ${r.hits}`);
  const isDead = routes.some((r) => !r.hits);
  console.log(`FAIL=${failed} ERROR=${notMeasured}${isDead ? ' (a route matched nothing)' : ''}`);
  process.exit(failed ? 1 : notMeasured || isDead ? 2 : 0);
})().catch((error) => {
  console.error('NOT MEASURED: ' + error.message);
  process.exit(2);
});
