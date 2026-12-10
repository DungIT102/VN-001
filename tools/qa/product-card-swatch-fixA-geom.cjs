// PRD-08b FIX-A: chieu cao a.product-card__title (AC-FIX-A-1) + delta chieu cao li[data-qa-case] khi bo luat display/min-height (AC-FIX-A-4). Chromium.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-card-swatch-fixA-geom.cjs <out.json>
const { openPreview, settle } = require('./preview.cjs'); const fs = require('fs');
(async () => { const R = {};
  for (const W of [1440, 375]) {
    const mobile = W < 768;
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: W, height: 900 }, contextOptions: mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
    await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup').forEach(e => e.remove())).catch(() => {});
    await settle(page, 'body');
    const m = () => page.evaluate(() => ({ titles: [...document.querySelectorAll('a.product-card__title')].map(a => +a.getBoundingClientRect().height.toFixed(2)), cases: Object.fromEntries([...document.querySelectorAll('li[data-qa-case]')].map(li => [li.dataset.qaCase, +li.getBoundingClientRect().height.toFixed(2)])) }));
    const cur = await m();
    await page.addStyleTag({ content: '.product-card .product-card__title{display:revert;min-height:0}' }); await page.waitForTimeout(300); await settle(page, 'body');
    const old = await m();
    const t = cur.titles; const delta = {}; for (const k in cur.cases) delta[k] = +(cur.cases[k] - old.cases[k]).toFixed(2);
    R[W] = { n: t.length, minTitle: Math.min(...t), maxTitle: Math.max(...t), titles: t, curCases: cur.cases, oldCases: old.cases, delta, maxDelta: Math.max(...Object.values(delta)) };
    await browser.close();
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(R, null, 1));
  for (const W in R) console.log(W, 'n', R[W].n, 'min', R[W].minTitle, 'max', R[W].maxTitle, 'delta', JSON.stringify(R[W].delta));
})().catch(e => { console.error(e.stack); process.exit(1); });
