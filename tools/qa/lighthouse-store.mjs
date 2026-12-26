// lighthouse-store.mjs — Lighthouse qua storefront có mật khẩu (cookie đăng nhập từ Chromium Playwright).
// Chạy (từ tools/): STORE_PASSWORD=… node qa/lighthouse-store.mjs "<path>" <mobile|desktop> <runs> <outDir> [fileMatch=overlay-dialog.js]
// Env (12-11, lỗi lặp 403/429): PACE_MS nghỉ giữa lượt (mặc định 30000), ABORT_AFTER số lượt lỗi liền thì dừng (mặc định 2). Ghi summary-<form>.json (trung vị). BLOCK="*wpm*,*perf-kit*" chặn URL (blockedUrlPatterns) để chẩn đoán. KEEP_STORAGE=1 bật disableStorageReset (giữ cookie mật khẩu; lỗi lặp ERRORED_DOCUMENT_REQUEST desktop 12-11); lượt lỗi thì đăng nhập lại trước lượt kế.
// 12-16: KEEP_STORAGE=1 khiến Lighthouse bỏ cả xóa cache HTTP (prepare.js: disableStorageReset) → script tự xóa cache qua CDP trước MỖI lượt; mỗi lượt ghi cached (số request lấy từ cache, phải là 0) và kb. Số đo KEEP_STORAGE trước 12-16 từ lượt 2 là lượt NÓNG.
// IGNORE_STATUS=1: đo cả trang trả mã lỗi (trang 404 của theme); chỉ dùng cho URL cố ý 404, vì trang hỏng cũng sẽ có điểm.
// CART_VARIANT_IDS=a,b → seed giỏ trước khi đo (cho /cart), dùng kèm KEEP_STORAGE=1; ghi cartLines từ DOM trang /cart.
// Cách làm: mở Chromium có --remote-debugging-port, đăng nhập /password, cho Lighthouse dùng port đó
// (mỗi lần chạy lạnh: Lighthouse xóa cache HTTP, không xóa cookie). URL thêm preview_theme_id + pb=0. Ghi mỗi lần chạy 1 JSON vào outDir và in tóm tắt.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const pw = require('@playwright/test');
const lighthouse = (await import('lighthouse')).default;
const desktopConfig = (await import('lighthouse/core/config/desktop-config.js')).default;

const [, , p = '/', form = 'mobile', runsArg = '3', outDir = '.', match = 'overlay-dialog.js'] = process.argv;
const STORE = process.env.STORE_URL || 'https://dev-somehow.myshopify.com';
const THEME = process.env.PREVIEW_THEME_ID || '192303628584';
const pass = process.env.STORE_PASSWORD;
if (!pass) throw new Error('Thiếu STORE_PASSWORD');
fs.mkdirSync(outDir, { recursive: true });
const PORT = 9333;
const udd = fs.mkdtempSync(path.join(process.env.TEMP || '.', 'lhprof-'));
const ctx = await pw.chromium.launchPersistentContext(udd, { args: [`--remote-debugging-port=${PORT}`] }); // contexts mặc định: Lighthouse mở tab mới cùng profile nên thấy cookie
const browser = ctx;
const page = await ctx.newPage();
await page.goto(`${STORE}/password`);
const inp = await page.$('input[type=password]');
if (inp) { await inp.fill(pass); await Promise.all([page.waitForNavigation(), inp.press('Enter')]); }
const url = `${STORE}${p}${p.includes('?') ? '&' : '?'}preview_theme_id=${THEME}&pb=0`;
const BLOCK = (process.env.BLOCK || '').split(',').map((x) => x.trim()).filter(Boolean);
const PACE_MS = +(process.env.PACE_MS ?? 30000);
const ABORT_AFTER = +(process.env.ABORT_AFTER ?? 2);
const KEEP_STORAGE = process.env.KEEP_STORAGE === '1';
async function login() {
  await page.goto(`${STORE}/password`);
  const field = await page.$('input[type=password]');
  if (field) { await field.fill(pass); await Promise.all([page.waitForNavigation(), field.press('Enter')]); }
}
const cdp = await ctx.newCDPSession(page);
if (process.env.CART_VARIANT_IDS) {
  const items = process.env.CART_VARIANT_IDS.split(',').map((id) => ({ id: Number(id.trim()), quantity: 1 }));
  await page.goto(`${STORE}/?preview_theme_id=${THEME}&pb=0`);
  const seeded = await page.evaluate(async (list) => { await fetch('/cart/clear.js', { method: 'POST' }); const add = await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: list }) }); const cart = await (await fetch('/cart.js')).json(); return { status: add.status, count: cart.item_count }; }, items);
  console.log('seed cart', JSON.stringify(seeded));
  if (seeded.status !== 200 || seeded.count !== items.length) throw new Error('Seed giỏ lỗi ' + JSON.stringify(seeded));
}
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const res = [];
let errStreak = 0;
let aborted = null;
for (let i = 0; i < +runsArg; i++) {
  if (i > 0 && PACE_MS > 0) await sleep(PACE_MS);
  const flags = { port: PORT, output: 'json', onlyCategories: ['performance', 'accessibility'], logLevel: 'error', ...(KEEP_STORAGE ? { disableStorageReset: true } : {}), ...(BLOCK.length ? { blockedUrlPatterns: BLOCK } : {}), ...(process.env.IGNORE_STATUS === '1' ? { ignoreStatusCode: true } : {}) };
  await page.goto('about:blank');
  await cdp.send('Network.clearBrowserCache');
  let lhr = null;
  try {
    lhr = (await lighthouse(url, flags, form === 'desktop' ? desktopConfig : undefined)).lhr;
  } catch (e) {
    res.push({ run: i + 1, error: String(e.message || e).slice(0, 200) });
  }
  const failed = !lhr || lhr.runtimeError || lhr.categories.performance.score == null;
  if (failed) {
    if (lhr) res.push({ run: i + 1, error: lhr.runtimeError?.code || 'no-score', finalUrl: lhr.finalDisplayedUrl });
    errStreak++;
    await login();
    if (errStreak >= ABORT_AFTER) { aborted = { run: i + 1, at: new Date().toISOString() }; break; }
    continue;
  }
  errStreak = 0;
  fs.writeFileSync(path.join(outDir, `lh-${form}-${i + 1}.json`), JSON.stringify(lhr));
  const reqs = lhr.audits['network-requests'].details.items.filter((x) => x.url.includes(match));
  const rb = ((lhr.audits['render-blocking-insight'] || lhr.audits['render-blocking-resources'])?.details?.items || []).map((x) => x.url);
  res.push({
    finalUrl: lhr.finalDisplayedUrl, runtimeError: lhr.runtimeError?.code,
    perf: Math.round(lhr.categories.performance.score * 100), a11y: Math.round(lhr.categories.accessibility.score * 100),
    lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue), cls: lhr.audits['cumulative-layout-shift'].numericValue,
    fcp: Math.round(lhr.audits['first-contentful-paint'].numericValue),
    cached: lhr.audits['network-requests'].details.items.filter((x) => /^http/.test(x.url) && x.statusCode === 200 && x.transferSize === 0).length,
    kb: Math.round(lhr.audits['network-requests'].details.items.reduce((n, x) => n + (x.transferSize || 0), 0) / 1024),
    a11yFails: Object.values(lhr.audits).filter((x) => x.score === 0 && lhr.categories.accessibility.auditRefs.some((y) => y.id === x.id && y.weight > 0)).map((x) => x.id),
    lcpEl: (JSON.stringify(lhr.audits['lcp-breakdown-insight']?.details || {}).match(/"selector":"([^"]+)/) || [])[1],
    tbt: Math.round(lhr.audits['total-blocking-time'].numericValue),
    matchReq: reqs.map((x) => ({ url: x.url.split('?')[0], transfer: x.transferSize, resource: x.resourceSize, status: x.statusCode, prio: x.priority })),
    matchRenderBlocking: rb.filter((u) => u.includes(match)).length, renderBlockingAll: rb.map((u) => u.split('?')[0].split('/').pop()),
    env: i === 0 ? { ua: lhr.environment.hostUserAgent, form: lhr.configSettings.formFactor, thr: lhr.configSettings.throttling, lh: lhr.lighthouseVersion } : undefined,
  });
}
const ok = res.filter((x) => x.perf != null);
const median = (key) => {
  const v = ok.map((x) => x[key]).sort((a, b) => a - b);
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null;
};
const summary = { path: p, form, theme: THEME, runs: +runsArg, paceMs: PACE_MS, blocked: BLOCK, aborted, valid: ok.length,
  median: { perf: median('perf'), a11y: median('a11y'), lcp: median('lcp'), fcp: median('fcp'), tbt: median('tbt'), cls: median('cls') }, res };
fs.writeFileSync(path.join(outDir, 'summary-' + form + '.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify(summary, null, 1));
await browser.close();
