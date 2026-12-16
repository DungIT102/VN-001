/**
 * main-cart-longtask.cjs - PRD-18 main-cart T06-P2: long task (>50 ms) khi bam nut + dong 1 tren /cart F1 (gio 2 dong), Chromium 1440x900, CPU x4 (CDP).
 * Hai che do (first: cache HTTP tat bang CDP de module nap lai moi lan): "first" = lan dau (module cart-drawer-update nap lazy theo y dinh) va "warm" = sau mot thao tac lam am. Moi che do lap N lan, tai lai trang giua cac lan,
 * giu gio ve F1 bang cart/clear.js + add.js. Observer longtask (buffered:false) dang ky ngay TRUOC thao tac; ghi task dai nhat moi lan + attribution; trung vi.
 * Cho: response /cart/change.js, aria-busy tren [data-cart-content] go, +1 s yen. Thoat 0 neu ca hai trung vi <= 50 ms, 1 neu khong, 3 neu loi.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=id1,id2 MSYS_NO_PATHCONV=1 node qa/main-cart-longtask.cjs <out.json> [runs=5] [cpu=4]
 */
const fs = require('fs');
const { openPreview, settle, QA_BASE } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2) + (s.length % 2 ? 0 : 0)] : null; };

async function seed(page) {
  const items = process.env.CART_VARIANT_IDS.split(',').map((id) => ({ id: Number(id), quantity: 1 }));
  await page.request.post(QA_BASE + '/cart/clear.js');
  await page.request.post(QA_BASE + '/cart/add.js', { data: { items } });
}

async function plus(page) {
  const btn = page.locator('.cart-line-item').first().locator('[data-quantity-action="increase"]').first();
  const resp = page.waitForResponse((r) => /cart\/change/.test(r.url()), { timeout: 15000 }).catch(() => null);
  await btn.click();
  const r = await resp;
  await page.waitForFunction(() => !document.querySelector('[data-cart-content]').hasAttribute('aria-busy'), null, { timeout: 15000 }).catch(() => {});
  await sleep(1000);
  return r && r.status();
}

async function oneRun(context, page, cdp, cpu, warm) {
  await seed(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: !warm }); // first: moi lan module phai di qua mang
  await page.goto(QA_BASE + '/cart', { waitUntil: 'load' });
  await page.waitForSelector('.cart-line-item');
  await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  let warmStatus = null;
  if (warm) { warmStatus = await plus(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: false }); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.cart-line-item'); await sleep(500); }
  await page.evaluate(() => {
    window.__lt = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ start: Math.round(e.startTime), dur: Math.round(e.duration), attr: (e.attribution || []).map((a) => a.containerType + ':' + (a.containerSrc || a.name)) }); }).observe({ type: 'longtask', buffered: false });
  });
  const status = await plus(page);
  const lt = await page.evaluate(() => window.__lt);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return { status, warmStatus, longtasks: lt, maxMs: lt.reduce((a, e) => Math.max(a, e.dur), 0) };
}

(async () => {
  const outFile = process.argv[2] || '';
  const runs = +(process.argv[3] || 5);
  const cpu = +(process.argv[4] || 4);
  const { browser, context, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 }, noPopup: true });
  const res = { cpu, runs, first: [], warm: [], errors: [] };
  try {
    const cdp = await context.newCDPSession(page);
    for (const mode of ['first', 'warm']) {
      for (let i = 0; i < runs; i++) {
        // "warm": lam am module trong cung phien trang (thao tac 1 lan) roi tai lai: module da o cache HTTP.
        res[mode].push(await oneRun(context, page, cdp, cpu, mode === 'warm'));
      }
      res[mode + 'Median'] = median(res[mode].map((r) => r.maxMs));
    }
  } catch (e) { res.errors.push(String(e).slice(0, 400)); }
  try { await page.request.post(QA_BASE + '/cart/clear.js'); } catch (e) { /* don gio */ }
  await browser.close();
  res.pass = res.errors.length === 0 && res.firstMedian <= 50 && res.warmMedian <= 50;
  const s = JSON.stringify(res, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
  console.log('firstMedian', res.firstMedian, 'warmMedian', res.warmMedian, res.pass ? 'PASS' : 'FAIL');
  process.exit(res.errors.length ? 3 : res.pass ? 0 : 1);
})().catch((e) => { console.error(e.message); process.exit(3); });
