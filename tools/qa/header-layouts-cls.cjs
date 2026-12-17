// header-layouts-cls.cjs — PRD-04c AC-T06-P2: layout-shift có nguồn trong header hoặc main (kể cả hadRecentInput), font bị chặn:
// lúc tải và khi mở/đóng dropdown ×3 (chỉ 1440, F1–F3), F0–F3 × S (đặc) × H (trong suốt) × 375/1440. Cuối cùng: menu 14 mục ở 1200, chỉ ghi số.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/header-layouts-cls.cjs [S|H]
const { openLayout } = require('./header-layouts-fixture.cjs');
const { settle } = require('./preview.cjs');

const PAGES = { S: '/?view=qa-site-header-solid', H: '/?view=qa-site-header' };
const TOGGLE_ROUNDS = 3;
let failed = 0;

async function measure({ key, pageName, width, items }) {
  const isMobile = width < 768;
  const { browser, page } = await openLayout({
    key, path: PAGES[pageName], synth: !items, items, viewport: { width, height: isMobile ? 812 : 900 },
    contextOptions: isMobile ? { isMobile: true, hasTouch: true } : {},
  });
  try {
    await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort());
    await page.addInitScript(() => {
      window.__shifts = [];
      const name = (node) => node?.nodeType === 1 ? node.localName + '.' + String(node.className).split(' ')[0] : '?';
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const sources = entry.sources.filter(({ node }) => (node?.nodeType === 1 ? node : node?.parentElement)?.closest('site-header, .site-header, main'));
          if (sources.length) window.__shifts.push({ value: entry.value, sources: sources.map(({ node }) => name(node)) });
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const total = () => page.evaluate(() => [window.__shifts.reduce((sum, s) => sum + s.value, 0), window.__shifts.slice(0, 3)]);
    const [load, loadSources] = await total();
    let toggled = load;
    let sources = loadSources;
    const canToggle = width >= 1200 && key !== 'f0' && !items;
    if (canToggle) {
      const summary = page.locator('header-nav summary').first();
      for (let round = 0; round < TOGGLE_ROUNDS; round++) {
        await summary.focus();
        await page.keyboard.press('Enter');
        await settle(page, 'header-nav');
        const isOpen = await page.evaluate(() => document.querySelectorAll('header-nav details[open]').length);
        if (isOpen !== 1) throw new Error('dropdown không mở');
        await page.keyboard.press('Escape');
        await settle(page, 'header-nav');
        await page.waitForTimeout(100);
      }
      [toggled, sources] = await total();
    }
    const ok = toggled === 0;
    if (!ok && !items) failed++;
    console.log(`${items ? 'GHI SỐ' : ok ? 'PASS' : 'FAIL'} ${key} ${pageName} ${width}${items ? ' ' + items + ' mục' : ''} tải=${load.toFixed(4)} mở/đóng=${canToggle ? (toggled - load).toFixed(4) : '-'}${ok ? '' : ' ' + JSON.stringify(sources)}`);
  } finally {
    await browser.close();
  }
}

(async () => {
  const names = process.argv[2] ? [process.argv[2]] : Object.keys(PAGES);
  for (const pageName of names) {
    for (const key of ['f0', 'f1', 'f2', 'f3']) for (const width of [375, 1440]) await measure({ key, pageName, width });
    await measure({ key: 'f1', pageName, width: 1200, items: 14 });
  }
  process.exit(failed ? 1 : 0);
})();
