/**
 * product-card-t06a-imgmap.cjs — PRD-08: sau khi tải (cache tắt), liệt kê từng ảnh trong mỗi thẻ: thứ tự, loading, đã request hay chưa (theo currentSrc).
 * Chạy từ tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239; node qa/product-card-t06a-imgmap.cjs ["/?view=qa-product-card"]
 */
const { openPreview } = require('./preview.cjs');
const P = process.argv[2] || '/?view=qa-product-card';
(async () => {
  for (const [w, h, m] of [[375, 812, true], [1440, 900, false]]) {
    const { browser, context, page } = await openPreview({ path: P, viewport: { width: w, height: h }, contextOptions: m ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {} });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const rq = [];
    page.on('request', (q) => { if (q.resourceType() === 'image' && /\/cdn\//.test(q.url())) rq.push(q.url().split('?')[0].split('/').pop()); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const out = await page.evaluate((list) => [...document.querySelectorAll('.product-card')].map((c) => [...c.querySelectorAll('img')].map((i, ii) => ({ ii, l: i.getAttribute('loading'), req: list.includes((i.currentSrc || i.src).split('?')[0].split('/').pop()) }))), rq);
    const beyond2 = out.flatMap((c, ci) => c.filter((x) => x.ii >= 2 && x.req).map((x) => (ci + 1) + '/' + (x.ii + 1)));
    const cur = await page.evaluate(() => [...document.querySelectorAll('.product-card img')].map((i) => (i.currentSrc || i.src).split('?')[0].split('/').pop())); console.log(w, 'reqs not matching any card img (e.g. non-card images):', rq.filter((x) => !cur.includes(x)).join(' ') || 'none', '| unique reqs', new Set(rq).size, '| duplicates', rq.length - new Set(rq).size);
    console.log(w, 'cdn image reqs', rq.length, 'ii>=3 requested:', beyond2.join(' ') || 'none');
    console.log(out.map((c, ci) => (ci + 1) + ': ' + c.map((x) => (x.ii + 1) + String(x.l)[0] + (x.req ? '+' : '-')).join(',')).join('\n'));
    await browser.close();
  }
})();
