// Dem request anh + thuoc tinh <img> media sp (luc tai + 2 s, cache tat, khong cuon), roi mo zoom va dem anh dialog.
// Chay: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=*** node tools/qa/product-media-requests.cjs <path> <out.json> [imgSel] [zoomBtnSel]
// imgSel mac dinh '.product-media__slide img.product-media__image'; zoomBtnSel mac dinh '.product-media__zoom'.
// Viewport: 375x812 DPR3 mobile va 1440x900 DPR1. Ghi JSON + in "ok".
const pv = require('./preview.cjs');
const fs = require('fs'); const zlib = require('zlib');
const path = process.argv[2]; const out = process.argv[3];
const IMG = process.argv[4] || '.product-media__slide img.product-media__image';
const ZOOM = process.argv[5] || '.product-media__zoom';
(async () => {
  const res = { path, runs: {} };
  for (const vp of [{ width: 375, height: 812, dpr: 3, mobile: true }, { width: 1440, height: 900, dpr: 1, mobile: false }]) {
    const { browser, page, context } = await pv.openPreview({ path: '/', viewport: { width: vp.width, height: vp.height }, contextOptions: { deviceScaleFactor: vp.dpr, isMobile: vp.mobile, hasTouch: vp.mobile } });
    await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const imgs = [], scripts = []; let phase = 'load';
    page.on('request', (r) => { const u = r.url(); if (r.resourceType() === 'image' && /\/cdn\/shop\/|\/products\//.test(u)) imgs.push({ url: u, phase }); });
    page.on('response', async (r) => { if (r.request().resourceType() === 'script') { let gz = null, raw = null; try { const b = await r.body(); raw = b.length; gz = zlib.gzipSync(b, { level: 9 }).length; } catch (e) {} scripts.push({ url: r.url().split('?')[0], phase, raw, gz }); } });
    await pv.safeGoto(page, pv.QA_BASE + path, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const dom = await page.evaluate((sel) => {
      const info = (i) => { const r = i.getBoundingClientRect(); return { src: i.currentSrc, w: +r.width.toFixed(1), h: +r.height.toFixed(1), nat: i.naturalWidth, loading: i.loading, fp: i.getAttribute('fetchpriority'), sizes: i.sizes, inDialog: !!i.closest('dialog') }; };
      const first = document.querySelector(sel);
      return { first: first && info(first), all: [...document.querySelectorAll('img')].map(info), dpr: devicePixelRatio };
    }, IMG);
    const loadImgs = imgs.slice();
    phase = 'zoom';
    const btn = page.locator(ZOOM).first();
    const zc = await btn.count();
    if (zc) { await btn.evaluate((e) => e.click()); await page.waitForTimeout(2500); }
    res.runs[vp.width] = { dpr: vp.dpr, loadImgs, zoomImgs: imgs.slice(loadImgs.length), zoomBtn: zc, scripts, dom };
    await browser.close();
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log('ok');
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
