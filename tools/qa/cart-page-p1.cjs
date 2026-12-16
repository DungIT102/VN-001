// T03b-P1: /cart khong tuong tac -> request module + JS theme luc tai. Chay tu tools/:
//   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=id1,id2 node qa/cart-page-p1.cjs <outDir>
const fs = require('fs'), zlib = require('zlib'), path = require('path'), esbuild = require('esbuild');
const { openPreview, QA_BASE } = require('./preview.cjs');
const out = process.argv[2] || '.';
const VIEWS = { desktop: { viewport: { width: 1440, height: 900 } }, mobile: { viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } } };
(async () => {
  const res = {};
  for (const [name, v] of Object.entries(VIEWS)) {
    const { browser, page } = await openPreview({ path: '/cart', viewport: v.viewport, contextOptions: v.contextOptions, noPopup: true });
    const items = process.env.CART_VARIANT_IDS.split(',').map((id) => ({ id: Number(id), quantity: 1 }));
    await page.request.post(QA_BASE + '/cart/clear.js');
    await page.request.post(QA_BASE + '/cart/add.js', { data: { items } });
    const reqs = [];
    page.on('request', (r) => reqs.push({ url: r.url(), type: r.resourceType() }));
    await page.goto(QA_BASE + '/cart', { waitUntil: 'load' });
    await page.waitForTimeout(5000);
    const lines = await page.locator('.cart-line-item').count();
    const scriptTags = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => ({ src: s.src.split('?')[0].split('/').pop(), defer: s.defer, async: s.async, type: s.type, inHead: !!s.closest('head') })));
    const js = reqs.filter((r) => /\/assets\/[^?]+\.js/.test(r.url)).map((r) => r.url.split('?')[0].split('/').pop());
    const gz = (f) => { const p = path.join(__dirname, '..', '..', 'assets', f); if (!fs.existsSync(p)) return null; const s = fs.readFileSync(p, 'utf8'); const m = /^\s*(import|export)\b/m.test(s); const o = esbuild.transformSync(s, { minify: true, ...(m ? { format: 'esm' } : {}) }).code; return zlib.gzipSync(o, { level: 9 }).length; };
    const table = [...new Set(js)].map((f) => ({ file: f, gzip: gz(f) }));
    res[name] = { lines, updateModuleReqs: reqs.filter((r) => /cart-drawer-update/.test(r.url)).length, drawerReqs: reqs.filter((r) => /cart-drawer\.js/.test(r.url)).length, cartPageScript: scriptTags.filter((s) => s.src === 'cart-page.js'), themeJs: table, themeJsGz: table.reduce((a, b) => a + (b.gzip || 0), 0), requests: reqs.map((r) => r.type + ' ' + r.url) };
    await page.request.post(QA_BASE + '/cart/clear.js');
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'cart-page-p1.json'), JSON.stringify(res, null, 1));
  for (const [k, r] of Object.entries(res)) console.log(k, JSON.stringify({ ...r, requests: r.requests.length }));
})().catch((e) => { console.error(e.message); process.exit(1); });
