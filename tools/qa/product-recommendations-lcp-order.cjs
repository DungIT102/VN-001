// AC-T03-04-P2 ve 4: request /recommendations/ dau phai bat dau SAU loadEventStart VA SAU responseEnd cua anh LCP.
// Chay (tu tools/): MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:<port> STORE_PASSWORD=<mk> node qa/product-recommendations-lcp-order.cjs [runs=3] [path]
// Moi lan 1 context moi (khong cache), 375 va 1440. Tham so 1: so lan moi co (mac dinh 3). Tham so 2: duong dan fixture.
const { openPreview, safeGoto, STORE } = require('./preview.cjs');
const RUNS = Number(process.argv[2] || 3);
const F = process.argv[3] || '/products/qa-three-options?view=qa-product-recommendations&pb=0';
(async () => {
  let fail = 0;
  for (const w of [375, 1440]) for (let i = 0; i < RUNS; i++) {
    const vp = w === 1440 ? { width: 1440, height: 900 } : { width: 375, height: 812 };
    const { browser, page } = await openPreview({ path: '/', viewport: vp, contextOptions: w < 500 ? { isMobile: true } : {} });
    await page.addInitScript(() => {
      window.__l = null;
      new PerformanceObserver(l => {
        const e = l.getEntries().pop();
        window.__l = { paint: Math.round(e.startTime), url: e.url || null, el: e.element ? e.element.tagName : null };
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await safeGoto(page, STORE + F, { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    const r = await page.evaluate(() => {
      const res = performance.getEntriesByType('resource');
      const l = window.__l;
      const img = l && l.url ? res.filter(e => e.name === l.url).pop() : null;
      const reqs = res.filter(e => e.name.includes('/recommendations/')).map(e => Math.round(e.startTime));
      return { lcp: l, load: Math.round(performance.getEntriesByType('navigation')[0].loadEventStart),
        imgEnd: img ? Math.round(img.responseEnd) : null, req: reqs.length ? Math.min(...reqs) : null };
    });
    let verdict;
    if (!r.lcp || !r.lcp.url || r.imgEnd === null) verdict = 'CHUA_KIEM (LCP khong co url/khong khop resource)';
    else if (r.req === null) verdict = 'CHUA_KIEM (khong thay request /recommendations/)';
    else if (r.req > r.load && r.req > r.imgEnd) verdict = 'DAT';
    else { verdict = 'KHONG_DAT'; fail++; }
    console.log(w, i + 1, JSON.stringify(r), verdict);
    await browser.close();
  }
  process.exit(fail ? 1 : 0);
})();
