/**
 * search-drawer-t04-stale-busy.cjs - PRD-09: busy khi con ket qua cu: dai Loading phai che tron hang tab.
 * Chay (tu tools/): QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t04-stale-busy.cjs <outDir> <real.html>
 * Lan goi 1 tra ngay, lan 2 tre 3 s. Chup + do rect Loading / tab / Results.
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true });
const html = fs.readFileSync(process.argv[3], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const out = {};
  for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: w, height: 900 } });
    let n = 0;
    await page.route(/search\/suggest/, async (route) => {
      n++; if (n > 1) await sleep(3000);
      return route.fulfill({ status: 200, contentType: 'text/html', body: html }).catch(() => 0);
    });
    await page.locator('[data-search-drawer-trigger]').first().click();
    const inp = page.locator('#SearchDrawer-Input'); await inp.waitFor({ state: 'visible' }); await sleep(700);
    await page.keyboard.type('a'); await sleep(1500);
    const m = () => page.evaluate(() => {
      const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { top: +r.top.toFixed(1), h: +r.height.toFixed(1) }; };
      const l = document.getElementById('SearchDrawer-Loading');
      return { loadingHidden: l.hidden, loading: R(l), tabs: R(document.querySelector('.predictive-search__tabs')), tab0: R(document.querySelector('.predictive-search__tab')), results: R(document.getElementById('SearchDrawer-Results')), scrollW: [document.documentElement.scrollWidth, innerWidth] };
    });
    const before = await m();
    await page.keyboard.type('b'); await sleep(1200);
    const busy = await m();
    await page.screenshot({ path: path.join(outDir, w + '-busy-stale.png') });
    out[w] = { before, busy }; await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
