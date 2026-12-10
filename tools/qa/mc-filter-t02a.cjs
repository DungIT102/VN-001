/**
 * mc-filter-t02a.cjs — PRD-16 main-collection T02a: loc/sap xep form GET (khong JS), N1 + N2.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-filter-t02a.cjs <outDir> [chromium]
 */
const { openPreview, settle, safeGoto, QA_BASE } = require('./preview.cjs');
const fs = require('fs'), nodePath = require('path');
const out = process.argv[2] || '.';
const engine = process.argv[3] || 'chromium';
const P = '/collections/all-dresses?view=qa-main-collection';
fs.mkdirSync(out, { recursive: true });
const log = [];
const L = (k, v) => { log.push({ k, v }); console.log(k, JSON.stringify(v)); };

async function state(page) {
  return page.evaluate(() => ({
    url: location.pathname + location.search,
    count: (document.querySelector('.main-collection__count') || {}).textContent?.trim(),
    items: document.querySelectorAll('.main-collection li').length,
    cards: document.querySelectorAll('.main-collection__grid > li, .main-collection ul li.product-card, .main-collection [class*="grid"] > li').length,
    first: (document.querySelector('.main-collection a[href*="/products/"]') || {}).href,
    pag: [...document.querySelectorAll('.main-collection nav a, .main-collection [class*="pagination"] a')].map(a => a.getAttribute('href')),
  }));
}
async function openDrawer(page) {
  await page.locator('.main-collection__filter-button').first().click();
  await page.locator('dialog[open]').waitFor();
  await settle(page, 'dialog[open]');
}
async function expand(page, name) { await page.locator('dialog[open] details[data-filter="'+name+'"] > summary').click(); }
async function submit(page) {
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('dialog[open] button[type=submit][form^="FacetForm"], dialog[open] [type=submit]').last().click()]);
  await settle(page);
}

(async () => {
  for (const [w, h, full] of [[1440, 900, true], [375, 812, false]]) {
    const { browser, page } = await openPreview({ path: P, browserName: engine, viewport: { width: w, height: h } });
    const errs = [], bad = [];
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
    page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
    L(`${w} base`, await state(page));
    await openDrawer(page);
    await page.screenshot({ path: nodePath.join(out, `drawer-${w}.png`) });
    await expand(page,'filter.v.availability'); await page.locator('dialog[open] input[name="filter.v.availability"]').first().check();
    await submit(page);
    L(`${w} instock`, await state(page));
    await page.screenshot({ path: nodePath.join(out, `instock-${w}.png`) });
    if (full) {
      await openDrawer(page);
      await expand(page,'filter.v.price'); await page.locator('dialog[open] input[name="filter.v.price.lte"]').fill('50');
      await submit(page);
      L(`${w} price<=50`, await state(page));
      await openDrawer(page);
      await page.locator('dialog[open] select[name=sort_by]').selectOption('price-ascending');
      await submit(page);
      L(`${w} sort`, await state(page));
      await page.screenshot({ path: nodePath.join(out, `sort-${w}.png`) });
      // N2
      await safeGoto(page, QA_BASE + P + '&sort_by=price-ascending&filter.v.availability=1', { waitUntil: 'load' });
      const s = await state(page);
      L('N2 page1', s);
      const href = s.pag.find(h => /page=2/.test(h || ''));
      L('N2 page2 href', href);
      if (href) {
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator(`.main-collection a[href="${href}"]`).first().click()]);
        L('N2 page2 state', await state(page));
      }
    }
    L(`${w} console`, errs); L(`${w} bad`, bad);
    await browser.close();
  }
  fs.writeFileSync(nodePath.join(out, 'result.json'), JSON.stringify(log, null, 1));
})().catch(e => { console.error(e.message); process.exit(1); });
