/**
 * product-recommendations-behavior.cjs — PRD-17d T03-04 AC-N1/N2 (tai lười gợi ý sản phẩm).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-recommendations-behavior.cjs <outDir> [n1|n2|all]
 * n1: fixture /products/qa-three-options?view=qa-product-recommendations ở 1440 và 375, cuộn bằng mouse.wheel, đếm thẻ/heading/hidden/request.
 * (FIX-01: chờ thành công = có .product-recommendations__grid; gốc không còn hidden lúc tải)
 * n2: route **\/recommendations/products** trả 404, 422, abort, 0 gợi ý; kiểm hidden, cao 0, 0 heading, console/pageerror.
 * Kết quả: <outDir>/result.json + ảnh.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const FIXTURE = '/products/qa-three-options?view=qa-product-recommendations';
const ROOT = '[data-product-recommendations]';
const [outDir = '.', mode = 'all'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

function watch(page, log) {
  const t0 = Date.now();
  page.on('console', (m) => log.console.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => log.pageerror.push(String(e)));
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('/recommendations/')) log.rec.push({ ms: Date.now() - t0, url: u.replace(STORE, '') });
    if (u.includes('product-card.js')) log.card.push({ ms: Date.now() - t0, url: u.replace(STORE, ''), init: r.frame() === page.mainFrame() ? 'main-frame' : 'other', type: r.resourceType() });
  });
  page.on('requestfailed', (r) => log.failed.push({ url: r.url().replace(STORE, ''), err: r.failure() && r.failure().errorText }));
}

const state = (page) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((r) => ({
  id: r.id, hidden: r.hidden, h: r.getBoundingClientRect().height,
  items: r.querySelectorAll('.product-recommendations__grid li').length,
  headings: [...r.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.textContent.trim()).filter(Boolean),
  cards: r.querySelectorAll('product-card').length,
})), ROOT);

async function scrollTo(page) {
  // cuộn từng nấc bằng wheel cho tới khi chạm đáy trang
  await page.mouse.move(200, 300);
  for (let i = 0; i < 60; i++) {
    const done = await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2);
    if (done) break;
    await page.mouse.wheel(0, 600);
    await page.waitForFunction((y) => scrollY > y, await page.evaluate(() => scrollY) - 1, { timeout: 2000 }).catch(() => {});
  }
}

async function n1(out) {
  for (const [name, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
    const log = { console: [], pageerror: [], rec: [], card: [], failed: [] };
    const { browser, page } = await openPreview({ path: FIXTURE, viewport: vp, contextOptions: vp.width < 500 ? { isMobile: true, hasTouch: false } : {} });
    watch(page, log);
    await safeGoto(page, STORE + FIXTURE, { waitUntil: 'load' });
    const before = await state(page);
    const recBefore = log.rec.length;
    // trước khi cuộn: nếu section đã nằm trong 100% viewport thì IO bắn sớm; ghi lại vị trí
    const pos = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((r) => r.closest('.shopify-section').getBoundingClientRect().top), ROOT);
    await scrollTo(page);
    await page.waitForFunction((sel) => [...document.querySelectorAll(sel)].every((r) => r.querySelector(".product-recommendations__grid")), ROOT, { timeout: 8000 }).catch(() => {});
    await settle(page);
    const after = await state(page);
    for (const id of after.map((a) => a.id)) {
      await page.locator('#' + id).scrollIntoViewIfNeeded().catch(() => {});
      await settle(page);
      await page.locator('#' + id).screenshot({ path: path.join(outDir, `n1-${name}-${id.split('__').pop()}.png`) }).catch(() => {});
    }
    out['n1-' + name] = { before, topBeforeScroll: pos, recRequestsBeforeScroll: recBefore, after, rec: log.rec, card: log.card, failed: log.failed, console: log.console, pageerror: log.pageerror };
    await browser.close();
  }
}

async function n2(out) {
  const cases = {
    '404': (route) => route.fulfill({ status: 404, contentType: 'text/html', body: 'not found' }),
    '422': (route) => route.fulfill({ status: 422, contentType: 'text/html', body: 'unprocessable' }),
    abort: (route) => route.abort('failed'),
    zero: (route) => {
      const id = new URL(route.request().url()).searchParams.get('section_id');
      return route.fulfill({ status: 200, contentType: 'text/html', body: `<section id="shopify-section-${id}" class="shopify-section"><div data-product-recommendations id="${id}"></div></section>` });
    },
  };
  for (const [name, handler] of Object.entries(cases)) {
    const log = { console: [], pageerror: [], rec: [], card: [], failed: [] };
    const vp = { width: 1440, height: 900 };
    const { browser, context, page } = await openPreview({ path: '/', viewport: vp });
    await context.route('**/recommendations/products**', handler);
    watch(page, log);
    await safeGoto(page, STORE + FIXTURE, { waitUntil: 'load' });
    await scrollTo(page);
    await page.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/recommendations/')).length >= 2, null, { timeout: 8000 }).catch(() => {});
    await settle(page);
    const s = await state(page);
    await page.screenshot({ path: path.join(outDir, `n2-${name}.png`), fullPage: true });
    out['n2-' + name] = { state: s, rec: log.rec, card: log.card, failed: log.failed, console: log.console, pageerror: log.pageerror };
    await browser.close();
  }
}

(async () => {
  const out = {};
  try {
    if (mode === 'n1' || mode === 'all') await n1(out);
    if (mode === 'n2' || mode === 'all') await n2(out);
  } finally {
    fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out, null, 1));
  }
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
