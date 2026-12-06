/**
 * img-requests.cjs — đếm request ảnh /cdn/shop/files/ từ lúc mở trang đến load + 2 s, không cuộn; cache tắt.
 * Chạy (từ thư mục tools/): STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 node qa/img-requests.cjs "/?view=qa-hero-4" [outFile.json] [--next]
 * --next: sau phép đo, bấm nút Next của carousel và báo ảnh mới tải. Cũng đếm node DOM của .shopify-section chứa carousel-slider (không tính svg.slide__placeholder).
 * Đã giới hạn selector vào .slideshow (announcement bar cũng là carousel-slider). R06 2026-12-05.
 */
const pv = require('./preview.cjs');
const fs = require('fs');
const path = process.argv[2] || '/';
const out = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : null;
const doNext = process.argv.includes('--next');
(async () => {
  const res = { path, runs: {} };
  for (const vp of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
    const { browser, page } = await pv.openPreview({ path: '/', viewport: vp });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    let t0 = Date.now();
    const reqs = [];
    let phase = 'load';
    page.on('request', (r) => {
      if (/\/cdn\/shop\/files\//.test(r.url())) reqs.push({ file: r.url().split('?')[0].split('/').pop(), t: Date.now() - t0, phase, type: r.resourceType() });
    });
    t0 = Date.now();
    await pv.safeGoto(page, (pv.QA_BASE || pv.STORE) + path + (pv.QA_BASE ? '' : (path.includes('?') ? '&' : '?') + 'preview_theme_id=' + pv.THEME_ID), { waitUntil: 'load' });
    const tLoad = Date.now() - t0;
    await page.waitForTimeout(2000);
    const loadReqs = reqs.slice();
    const dom = await page.evaluate(() => {
      const s = (document.querySelector('.slideshow carousel-slider')||document.querySelector('.slideshow')).closest('.shopify-section');
      const tags = {};
      s.querySelectorAll('*').forEach((e) => { const t = e.tagName.toLowerCase(); tags[t] = (tags[t] || 0) + 1; });
      return { id: s.id, nodes: s.querySelectorAll('*').length + 1, slides: s.querySelectorAll('.slide').length, placeholderNodes: s.querySelectorAll('svg.slide__placeholder, svg.slide__placeholder *').length, tags };
    });
    const imgs = await page.evaluate(() => [...document.querySelectorAll('.slideshow carousel-slider img, .slideshow img')].map((i) => ({ file: (i.currentSrc || i.src).split('?')[0].split('/').pop(), loading: i.loading, complete: i.complete && i.naturalWidth > 0 })));
    const r = { tLoad, loadReqs, dom, imgs };
    if (doNext) {
      phase = 'next';
      const before = reqs.length;
      const btn = page.locator('.slideshow carousel-slider [aria-label*="ext" i], carousel-slider button[name=next], .carousel__next').first();
      r.nextBtnFound = await btn.count();
      if (r.nextBtnFound) { await btn.evaluate((e) => e.click()); /* popup/banner che nút: click qua DOM */ await page.waitForTimeout(2500); }
      r.nextReqs = reqs.slice(before);
      r.imgsAfter = await page.evaluate(() => [...document.querySelectorAll('.slideshow carousel-slider img, .slideshow img')].map((i) => ({ file: (i.currentSrc || i.src).split('?')[0].split('/').pop(), complete: i.complete && i.naturalWidth > 0 })));
    }
    res.runs[vp.width + 'x' + vp.height] = r;
    await browser.close();
  }
  const s = JSON.stringify(res, null, 1);
  if (out) fs.writeFileSync(out, s);
  console.log(s);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
