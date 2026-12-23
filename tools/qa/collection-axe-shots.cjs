// collection-axe-shots.cjs: axe toan trang va anh chup /collections/all (dong, mo bang loc). Chay tu tools/: QA_BASE=... STORE_PASSWORD=... node qa/collection-axe-shots.cjs <1440|768|375> <outDir>
const path = require('path');
const qa = require(path.join(process.cwd(), 'qa', 'preview.cjs'));
const AxeBuilder = require(path.join(process.cwd(), 'node_modules', '@axe-core', 'playwright')).default;
const OUT = path.resolve(process.argv[3] || '.');

async function axe(page, label, width) {
  await qa.settle(page);
  const r = await new AxeBuilder({ page }).analyze();
  const rows = r.violations.map((v) => ({
    id: v.id, impact: v.impact, bestPractice: v.tags.includes('best-practice'),
    nodes: v.nodes.length, targets: v.nodes.slice(0, 4).map((n) => n.target.join(' '))
  }));
  console.log('AXE', width, label, 'violations=' + rows.length, JSON.stringify(rows));
}

(async () => {
  const width = Number(process.argv[2]);
  const { browser, page } = await qa.openPreview({ path: '/collections/all', viewport: { width, height: width < 768 ? 812 : 900 } });
  await page.waitForLoadState('networkidle');
  if (width !== 768) await axe(page, 'closed', width);
  const toolbar = page.locator('.main-collection__toolbar').first();
  await toolbar.scrollIntoViewIfNeeded();
  await toolbar.screenshot({ path: path.join(OUT, `toolbar-${width}.png`) });
  await page.screenshot({ path: path.join(OUT, `page-top-${width}.png`) });
  await toolbar.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  // load lazy images before the grid shot
  for (let y = 0; y < await page.evaluate(() => document.body.scrollHeight); y += 600) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForFunction(() => [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }).every((i) => i.complete), null, { timeout: 5000 }).catch(() => {});
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await qa.settle(page);
  await page.screenshot({ path: path.join(OUT, `full-${width}.png`), fullPage: true });
  const button = page.locator('[commandfor^="FacetDrawer-"][command="show-modal"]').first();
  await button.click();
  await page.locator('dialog[id^="FacetDrawer-"][open]').waitFor({ timeout: 5000 });
  await qa.settle(page);
  await page.screenshot({ path: path.join(OUT, `drawer-${width}.png`) });
  if (width !== 768) await axe(page, 'drawer-open', width);
  const groups = page.locator('dialog[id^="FacetDrawer-"] details:not([open]) > summary');
  for (let i = await groups.count(); i > 0; i -= 1) await groups.first().click();
  await qa.settle(page);
  await page.screenshot({ path: path.join(OUT, `drawer-groups-open-${width}.png`) });
  await browser.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(2); });
