/**
 * search-empty-collection.cjs — AC-T01 N1 (page), N2 (drawer), N4 (overflow), P2 (cls), A2 (live) của docs/tasks/search-empty-collection.md.
 * Cần: theme đang thử có settings.search_empty_collection trỏ tới collection >= 5 sản phẩm.
 * Chạy: STORE_PASSWORD=... [QA_BASE=...] node tools/qa/search-empty-collection.cjs <page|drawer|overflow|cls|live>
 *        cls --baseline: lượt đo bản TRƯỚC (chưa có gợi ý), bỏ hai phép bắt buộc 4 thẻ + tiêu đề và tiêu đề dưới "Searching…".
 * Env: QA_COLLECTION=<handle> (đối chiếu thứ tự sản phẩm; thiếu thì ca đó CHƯA KIỂM), QA_HIT (từ khóa CÓ kết quả, mặc định "a"),
 *      QA_ENGINES (mặc định chromium,firefox,webkit), QA_OUT (ghi JSON của cls), QA_BASELINE (JSON cls của bản trước).
 * Thoát 1 khi có ca FAIL; dòng tổng in FAIL=n CHUA_KIEM=n. Lệnh page có xóa giỏ của phiên thử.
 */
const fs = require('fs');
const { openPreview, check429 } = require('./preview.cjs');

// The store search is typo tolerant: a bare nonsense word can still return products. A field query never does.
const MISS = 'title:zzzzqx';
const HIT = process.env.QA_HIT || 'a';
const HEADING = 'You may also like';
const NO_RESULTS = `No results for “${MISS}”`;
const LONG_MISS = 'zzzzqx'.repeat(20);
const WIDTHS = [375, 1440];
const NARROW_WIDTHS = [320, 375];
const IS_BASELINE = process.argv.includes('--baseline');
const ENGINES = (process.env.QA_ENGINES || 'chromium,firefox,webkit').split(',');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failed = 0;
const report = (label, isOk, detail) => {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${label}${detail === undefined ? '' : ' | ' + JSON.stringify(detail)}`);
};
let unchecked = 0;
const skip = (label) => {
  unchecked++;
  console.log(`CHƯA KIỂM ${label}`);
};
const pathOf = (href) => new URL(href, 'https://x.invalid').pathname;

const open = async (path, engine, width, options = {}) => {
  const session = await openPreview({ path, browserName: engine, viewport: { width, height: 900 }, noPopup: true, ...options });
  session.page.on('response', (response) => check429(response.status(), response.url()));
  return session;
};
const withPage = async (label, args, run) => {
  const session = await open(...args);
  try {
    await run(session.page, session.context);
  } catch (error) {
    report(label, false, error.message.split('\n')[0]);
  } finally {
    await session.browser.close();
  }
};

const collectionOrder = (page) => page.evaluate(async (handle) => {
  const response = await fetch(`/collections/${handle}/products.json?limit=4`);
  return response.ok ? (await response.json()).products.map((product) => '/products/' + product.handle) : null;
}, process.env.QA_COLLECTION);

const readSuggestions = (page) => page.evaluate(() => {
  const root = document.querySelector('.main-search');
  return {
    heading: root.querySelector('h2')?.textContent.trim() || null,
    links: [...root.querySelectorAll('.product-card .product-card__title')].map((link) => link.getAttribute('href')),
    cards: root.querySelectorAll('.product-card').length,
  };
});

async function quickAdd(page, label) {
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  const button = page.locator('.main-search__results form[data-product-card-form]:not(.product-card__sizes) [type="submit"]').first();
  if (!(await button.count())) return report(label + ' quick add', false, 'không có thẻ một biến thể còn hàng trong 4 thẻ');
  const setting = await page.evaluate(() => document.querySelector('cart-drawer')?.dataset.afterAdd || null);
  await button.locator('xpath=ancestor::li[1]').hover();
  await button.click();
  await sleep(4000);
  const after = await page.evaluate(async () => ({
    count: (await (await fetch('/cart.js')).json()).item_count,
    drawerOpen: !!document.querySelector('#CartDrawer-Dialog[open]'),
    success: !!document.querySelector('.product-card__action[data-success]'),
    path: location.pathname,
  }));
  const responded = { drawer: after.drawerOpen, page: after.path.endsWith('/cart'), checkout: after.path.includes('/checkout'), none: after.success }[setting];
  report(label + ' quick add', after.count === 1 && !!responded, { setting, ...after });
}

async function runPage() {
  for (const engine of ENGINES) {
    for (const width of WIDTHS) {
      for (const isScripted of [true, false]) {
        const label = `page ${engine} ${width} js=${isScripted}`;
        await withPage(label, [`/search?q=${MISS}`, engine, width, { contextOptions: { javaScriptEnabled: isScripted } }], async (page) => {
          const url = page.url();
          const shown = await readSuggestions(page);
          report(label + ' 4 thẻ + tiêu đề', shown.cards === 4 && shown.heading === HEADING, shown);
          if (process.env.QA_COLLECTION) {
            const expected = await collectionOrder(page);
            report(label + ' đúng thứ tự collection', JSON.stringify(shown.links.map(pathOf)) === JSON.stringify(expected), expected);
          } else skip(`${label} thứ tự collection: thiếu QA_COLLECTION`);
          await page.goto(url + (url.includes('?') ? '&' : '?') + 'page=2');
          const second = await readSuggestions(page);
          report(label + ' page=2', second.cards === 4, second.cards);
          if (isScripted) await quickAdd(page, label);
          await page.goto(url);
          const title = page.locator('.main-search .product-card__title').first();
          const target = pathOf(await title.getAttribute('href'));
          await Promise.all([page.waitForURL((next) => next.pathname === target, { timeout: 15000 }), title.click()]);
          report(label + ' bấm thẻ 1', true, target);
        });
      }
    }
  }
}

const openDrawer = async (page) => {
  await page.locator('[data-search-drawer-trigger]:visible').first().click();
  await page.locator('#SearchDrawer-Input').waitFor({ state: 'visible' });
  await sleep(800);
};
const search = async (page, query) => {
  await page.locator('#SearchDrawer-Input').fill(query);
  await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'busy', null, { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => ['results', 'error', 'empty'].includes(document.getElementById('SearchDrawer').dataset.state), null, { timeout: 15000 });
  await sleep(500);
};
const readDrawer = (page) => page.evaluate(() => {
  const results = document.getElementById('SearchDrawer-Results');
  return {
    cards: results.querySelectorAll('.search-result-card').length,
    panelProducts: results.querySelectorAll('#PredictiveSearch-Panel-products .search-result-card').length,
    heading: results.querySelector('h3.search-drawer__heading')?.textContent.trim() || null,
    message: results.querySelector('.predictive-search__message')?.textContent.trim() || null,
    total: Number(results.querySelector('.predictive-search')?.dataset.resultsCount || 0),
    links: results.querySelectorAll('.predictive-search__link').length,
    emptyShown: !document.getElementById('SearchDrawer-Empty').hidden,
    html: results.innerHTML.trim().length,
  };
});

async function runDrawer() {
  for (const engine of ENGINES) {
    for (const width of WIDTHS) {
      for (const path of ['/', '/cart']) {
        const label = `drawer ${engine} ${width} ${path}`;
        await withPage(label, [path, engine, width], async (page) => {
          await openDrawer(page);
          await search(page, MISS);
          const miss = await readDrawer(page);
          report(label + ' không ra: 4 gợi ý', miss.cards === 4 && miss.heading === HEADING && miss.message === NO_RESULTS, miss);
          await search(page, HIT);
          const hit = await readDrawer(page);
          report(label + ' có kết quả: gợi ý mất', hit.total > 0 && hit.cards === hit.panelProducts && hit.cards + hit.links === hit.total && hit.heading === null, hit);
          await search(page, '');
          const cleared = await readDrawer(page);
          report(label + ' xóa hết', cleared.emptyShown && cleared.html === 0, cleared);
          await search(page, MISS);
          const link = page.locator('#SearchDrawer-Results .search-result-card__link').first();
          const target = pathOf(await link.getAttribute('href'));
          await Promise.all([page.waitForURL((next) => next.pathname === target, { timeout: 15000 }), link.click()]);
          report(label + ' bấm thẻ 1', true, target);
        });
      }
    }
  }
}

async function runOverflow() {
  const widthsOf = (page, selector) => page.evaluate((target) => {
    const node = target ? document.querySelector(target) : document.documentElement;
    return { scrollWidth: node.scrollWidth, clientWidth: node.clientWidth };
  }, selector);
  for (const engine of ENGINES) {
    for (const width of NARROW_WIDTHS) {
      const label = `overflow ${engine} ${width}`;
      await withPage(label + ' ngăn', ['/', engine, width], async (page) => {
        await openDrawer(page);
        await search(page, LONG_MISS);
        const shown = await readDrawer(page);
        const size = await widthsOf(page, '#SearchDrawer-Dialog .overlay-dialog__body');
        report(label + ' ngăn', shown.cards === 4 && shown.heading === HEADING && size.scrollWidth <= size.clientWidth, { cards: shown.cards, ...size });
      });
      await withPage(label + ' /search', [`/search?q=${LONG_MISS}`, engine, width], async (page) => {
        const shown = await readSuggestions(page);
        const size = await widthsOf(page, null);
        report(label + ' /search', shown.cards === 4 && shown.heading === HEADING && size.scrollWidth <= size.clientWidth, { cards: shown.cards, ...size });
      });
    }
  }
}

const observeShifts = () => {
  window.__shifts = [];
  new PerformanceObserver((list) => window.__shifts.push(...list.getEntries().map((entry) => entry.value))).observe({ type: 'layout-shift' });
};

async function runCls() {
  const baseline = process.env.QA_BASELINE ? JSON.parse(fs.readFileSync(process.env.QA_BASELINE, 'utf8')) : null;
  const out = {};
  for (const width of WIDTHS) {
    const label = `cls chromium ${width}`;
    await withPage(label, ['/', 'chromium', width], async (page, context) => {
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$|fonts\.shopifycdn\.com/, (route) => route.abort());
      await page.route(/search\/suggest/, async (route) => {
        await sleep(1200);
        await route.continue();
      });
      await page.reload({ waitUntil: 'load' });
      await openDrawer(page);
      await page.evaluate(observeShifts);
      let isAfterMiss = false;
      const step = async (name, query) => {
        await page.evaluate(() => { window.__shifts.length = 0; });
        await page.locator('#SearchDrawer-Input').fill(query);
        await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'busy', null, { timeout: 5000 });
        const busy = await page.evaluate(() => {
          const loading = document.getElementById('SearchDrawer-Loading').getBoundingClientRect();
          const heading = document.querySelector('#SearchDrawer-Results h3.search-drawer__heading');
          return heading && loading.height > 0 ? { loadingBottom: loading.bottom, headingTop: heading.getBoundingClientRect().top } : null;
        });
        await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'results', null, { timeout: 15000 });
        await sleep(1200);
        const total = await page.evaluate(() => window.__shifts.reduce((sum, value) => sum + value, 0));
        const key = `${width} ${name}`;
        out[key] = +total.toFixed(5);
        const before = baseline ? baseline[key] : undefined;
        report(`${label} ${name}`, total <= 0.01 && (before === undefined || total <= before + 0.005), { cls: out[key], before });
        const isMiss = query.startsWith(MISS);
        if (!IS_BASELINE && isMiss) {
          const shown = await readDrawer(page);
          report(`${label} ${name} có 4 gợi ý + tiêu đề`, shown.cards === 4 && shown.heading === HEADING, { cards: shown.cards, heading: shown.heading });
        }
        if (!isMiss) {
          const shown = await readDrawer(page);
          report(`${label} ${name} từ khóa "${query}" có kết quả thật, không còn gợi ý`, shown.total > 0 && !shown.heading, { total: shown.total, heading: shown.heading });
        }
        // while loading, the previous "no results" body stays on screen, so its heading must be measurable
        if (!IS_BASELINE && isAfterMiss) report(`${label} ${name} "Searching…" không phủ tiêu đề`, !!busy && busy.loadingBottom <= busy.headingTop, busy);
        isAfterMiss = isMiss;
        const eager = await page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Results img')].filter((image) => image.loading !== 'lazy').length);
        report(`${label} ${name} ảnh lazy`, eager === 0, eager);
      };
      await step('1 rỗng→không ra', MISS);
      await step('2 không ra→có kết quả', HIT);
      await step('3 có kết quả→không ra', MISS);
      await step('4 không ra→không ra', MISS + 'z');
    });
  }
  if (process.env.QA_OUT) fs.writeFileSync(process.env.QA_OUT, JSON.stringify(out, null, 2));
  if (!baseline && !IS_BASELINE) skip('so bản trước: thiếu QA_BASELINE');
}

async function runLive() {
  for (const engine of ENGINES) {
    for (const width of WIDTHS) {
      const label = `live ${engine} ${width}`;
      await withPage(label, ['/', engine, width], async (page) => {
        await openDrawer(page);
        await page.evaluate(() => {
          const status = document.getElementById('SearchDrawer-Status');
          window.__said = [];
          new MutationObserver(() => { if (status.textContent) window.__said.push(status.textContent); }).observe(status, { childList: true, characterData: true, subtree: true });
        });
        await search(page, MISS);
        await sleep(1000);
        const said = await page.evaluate(() => window.__said);
        const { cards } = await readDrawer(page);
        report(label + ' ngăn: 4 gợi ý, đọc đúng một lần', cards === 4 && said.length === 1 && said[0] === NO_RESULTS, { cards, said });
      });
      await withPage(label, [`/search?q=${MISS}`, engine, width], async (page) => {
        const state = await page.evaluate(() => ({
          status: [...document.querySelectorAll('.main-search [role="status"]:not(.product-card__status)')].map((node) => node.textContent.trim()),
          cardStatus: [...document.querySelectorAll('.main-search .product-card__status')].map((node) => node.textContent.trim()).join(''),
          cards: document.querySelectorAll('.main-search .product-card').length,
        }));
        report(label + ' /search: 4 gợi ý, status chỉ có câu không ra', state.cards === 4 && state.status.length === 1 && state.status[0] === NO_RESULTS && state.cardStatus === '', state);
      });
    }
  }
}

const commands = { page: runPage, drawer: runDrawer, overflow: runOverflow, cls: runCls, live: runLive };
const command = commands[process.argv[2]];
if (!command) {
  console.error('Dùng: node tools/qa/search-empty-collection.cjs <page|drawer|overflow|cls|live>');
  process.exit(2);
}
command()
  .then(() => { console.log(`FAIL=${failed} CHUA_KIEM=${unchecked}`); process.exit(failed ? 1 : 0); })
  .catch((error) => { console.error(error.message); process.exit(1); });
