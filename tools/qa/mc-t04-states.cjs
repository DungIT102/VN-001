/**
 * mc-t04-states.cjs — PRD-16 main-collection T04: N1 chip loc, N2 rong, X1 giu view qua form.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-t04-states.cjs <outDir>
 */
const { openPreview, settle, safeGoto, QA_BASE } = require('./preview.cjs');
const fs = require('fs'), nodePath = require('path');
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const C = '/collections/all-dresses';
const L = (k, v) => console.log(k, JSON.stringify(v));
const st = page => page.evaluate(() => ({
  url: location.pathname + location.search,
  chips: [...document.querySelectorAll('.main-collection__chip')].map(a => ({ label: a.getAttribute('aria-label'), href: a.getAttribute('href') })),
  clearAll: document.querySelectorAll('.main-collection__active-clear').length,
  cards: document.querySelectorAll('.main-collection__grid > li').length,
  grid: document.querySelectorAll('.main-collection__grid').length,
  empty: document.querySelectorAll('.main-collection__empty').length,
  emptyClear: document.querySelectorAll('.main-collection__empty-clear').length,
  emptyText: (document.querySelector('.main-collection__empty-text') || {}).textContent,
  pagLinks: document.querySelectorAll('.main-collection nav[aria-label*="agination" i] a, .main-collection .pagination a, .main-collection [class*="pagination"] a').length,
  filterBtn: document.querySelectorAll('.main-collection__filter-button').length,
}));
(async () => {
  const { browser, page } = await openPreview({ path: C + '?view=qa-main-collection', viewport: { width: 1440, height: 900 } });
  const errs = [], bad = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  const go = u => safeGoto(page, QA_BASE + u, { waitUntil: 'load' });
  const U1 = C + '?view=qa-main-collection&sort_by=price-ascending&filter.v.availability=1&filter.v.price.gte=100000&filter.v.price.lte=5000000';
  // N1
  await go(U1); await settle(page);
  L('N1 start', await st(page));
  await page.screenshot({ path: nodePath.join(out, 'n1-start.png') });
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('.main-collection__chip').first().click()]);
  const b = await st(page); L('N1 after remove chip1', b);
  if (b.chips.length) { await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('.main-collection__chip').first().click()]); L('N1 after remove chip2', await st(page)); }
  await go(U1);
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('.main-collection__active-clear').click()]);
  L('N1 clear all', await st(page));
  // N2
  await go(C + '?view=qa-main-collection&filter.v.price.gte=999999999'); await settle(page);
  L('N2 gte>max 1440', await st(page));
  await page.screenshot({ path: nodePath.join(out, 'n2-1440.png'), fullPage: true });
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('.main-collection__empty-clear').click()]);
  L('N2 empty-clear', await st(page));
  await page.setViewportSize({ width: 375, height: 812 });
  await go(C + '?view=qa-main-collection&filter.v.price.gte=999999999'); await settle(page);
  L('N2 gte>max 375', await st(page));
  await page.screenshot({ path: nodePath.join(out, 'n2-375.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  // X1
  await go(C + '?view=qa-main-collection'); await settle(page);
  await page.locator('.main-collection__filter-button').first().click();
  await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
  L('X1 hidden', await page.evaluate(() => [...document.querySelectorAll('dialog[open] input[type=hidden]')].map(i => i.name + '=' + i.value)));
  await page.locator('dialog[open] details[data-filter="filter.v.availability"] > summary').click();
  await page.locator('dialog[open] input[name="filter.v.availability"]').first().check();
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('dialog[open] .main-collection__apply').click()]);
  await settle(page);
  L('X1 result', await st(page));
  L('console', errs); L('bad', bad);
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
