/**
 * search-drawer-t01-n.cjs - PRD-09 Task.01 AC-N1/N2/N3.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 [STORE_PASSWORD=...] MSYS_NO_PATHCONV=1 node qa/search-drawer-t01-n.cjs <n1|n2|n3> [chromium|webkit] [outDir]
 *  n1: GET /search/suggest?...section_id=predictive-search cho q=a, zzqx, <b>x, ao (dau); in so the/tab/link/gia + HTML.
 *  n2: JS TAT: trang chu -> click icon search -> /search; nhap "a" Enter; dem the + phan trang.
 *  n3: lay HTML trang chu (JS tat), in tieu de/muc/the trong #SearchDrawer-Empty (sau khi sua tam group).
 */
const fs = require('fs');
const path = require('path');
const { openPreview, STORE, safeRequest, safeGoto, check429 } = require('./preview.cjs');

const [mode = 'n1', engine = 'chromium', outDir = '.'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const log = (k, v) => console.log(k, JSON.stringify(v));

async function n1() {
  const { browser, context } = await openPreview({ path: '/', browserName: engine });
  for (const [label, q] of [['a', 'a'], ['zzqx', 'zzqx'], ['<b>x', '<b>x'], ['ao', 'áo']]) {
    const url = `${STORE}/search/suggest?q=${encodeURIComponent(q)}&section_id=predictive-search&resources%5Btype%5D=product,collection,page&resources%5Blimit%5D=8&resources%5Blimit_scope%5D=each`;
    const r = await safeRequest(context.request, 'get', url);
    const html = await r.text();
    fs.writeFileSync(path.join(outDir, `suggest-${encodeURIComponent(label)}.html`), html);
    const count = (re) => (html.match(re) || []).length;
    log('q=' + label, {
      status: r.status(), bytes: html.length,
      cards: count(/class="search-result-card"/g),
      tabs: [...html.matchAll(/id="PredictiveSearch-Tab-(\w+)"/g)].map((m) => m[1]),
      collLinks: count(/<a class="predictive-search__link/g),
      prices: [...html.matchAll(/search-result-card__price[^>]*>([^<]*)</g)].map((m) => m[1]).slice(0, 8),
      resultsCountAttr: (html.match(/data-results-count="(\d+)"/) || [])[1],
      message: (html.match(/predictive-search__message[^>]*>([^<]*)</) || [])[1],
      rawLtB: html.includes('<b>x'),
    });
  }
  await browser.close();
}

async function n2() {
  const { browser, context, page } = await openPreview({ path: '/', browserName: engine });
  const state = await context.storageState();
  await browser.close();
  const br = await require('@playwright/test')[engine].launch();
  // proxy HTTPS cục bộ (cert tự ký) cho WebKit: như preview.cjs
  const ctx = await br.newContext({ javaScriptEnabled: false, ...(STORE.startsWith('https://127.0.0.1') ? { ignoreHTTPSErrors: true } : {}), storageState: state, viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const r0 = await safeGoto(p, `${STORE}/`, { waitUntil: 'load' });
  log('home', { status: r0.status(), url: p.url() });
  const trig = p.locator('[data-search-drawer-trigger]').first();
  log('trigger href', await trig.getAttribute('href'));
  await Promise.all([p.waitForURL(/\/search/), trig.click()]);
  log('after click', p.url());
  const input = p.locator('.main-search__input');
  await input.fill('a');
  await Promise.all([p.waitForURL(/\/search\?.*q=a/), input.press('Enter')]);
  log('after enter', p.url());
  log('results', {
    cards: await p.locator('.main-search .search-result-card').count(),
    count: (await p.locator('.main-search__count').textContent() || '').trim(),
    pagination: await p.locator('.main-search__pagination').count(),
  });
  await p.screenshot({ path: path.join(outDir, `n2-${engine}.png`) });
  await br.close();
}

async function n3() {
  const { browser, context } = await openPreview({ path: '/', browserName: engine });
  const r = await safeRequest(context.request, 'get', `${STORE}/`);
  const html = await r.text();
  fs.writeFileSync(path.join(outDir, 'home-n3.html'), html);
  const m = html.match(/<div class="search-drawer__empty" id="SearchDrawer-Empty">([\s\S]*?)<\/div>\s*<p class="search-drawer__message"/);
  const inner = m ? m[1] : '';
  log('n3', {
    status: r.status(), found: !!m, innerLen: inner.length,
    headings: [...inner.matchAll(/<h3[^>]*>([^<]*)</g)].map((x) => x[1]),
    links: [...inner.matchAll(/search-drawer__link[^>]*href="([^"]*)"[^>]*>([^<]*)</g)].map((x) => [x[1], x[2]]),
    cards: (inner.match(/class="search-result-card"/g) || []).length,
    visibleElements: inner.replace(/<[^>]+>/g, '').trim().length,
  });
  // trang thai hien thi that (JS bat) cua #SearchDrawer-Empty
  const pg = await context.newPage();
  await safeGoto(pg, `${STORE}/`, { waitUntil: 'load' });
  log('n3 computed', await pg.evaluate(() => {
    const e = document.getElementById('SearchDrawer-Empty');
    return e ? { children: e.children.length, text: e.textContent.trim().length, h: e.getBoundingClientRect().height } : null;
  }));
  await browser.close();
}

({ n1, n2, n3 })[mode]().catch((e) => { console.error(e.message); process.exit(1); });
