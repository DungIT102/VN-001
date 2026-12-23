// CẢNH BÁO: script này gọi thẳng store, hay bị 429. Cách chuẩn để so trước/sau: hai theme dev trên máy (docs/progress.md, Lỗi lặp, "Preview online").
// lighthouse-ab.mjs — A/B Lighthouse XEN KẼ (A,B,A,B…) giữa 2 theme cùng store, Mann–Whitney U (hai phía, xấp xỉ chuẩn có hiệu chỉnh hạng đồng).
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/lighthouse-ab.mjs "<path>" <mobile|desktop> <runs> <outDir> <themeA> <themeB>
// Ghi lh-<A|B>-<form>-<i>.json + summary.json vào outDir; in trung vị perf/LCP/TBT/CLS/JS KB mỗi chân và p-value.
// Env: PACE_MS (nghỉ giữa lượt, mặc định 30000), ABORT_AFTER (lỗi liền nhau thì dừng, mặc định 2), START (chạy tiếp từ lượt n, gộp lượt cũ trong outDir).
// BLOCK=theme → chặn script nền tảng Shopify như cổng Perf (CLAUDE §1); chuỗi khác = danh sách mẫu, phân tách bằng dấu phẩy. Mỗi lượt ghi docKB và lcpEl để biết hai chân đo cùng nội dung.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const pw = require('@playwright/test');
const lighthouse = (await import('lighthouse')).default;
const desktopConfig = (await import('lighthouse/core/config/desktop-config.js')).default;
const [, , p = '/', form = 'mobile', runsArg = '10', outDir = '.', idA, idB] = process.argv;
const STORE = process.env.STORE_URL || 'https://dev-somehow.myshopify.com';
const pass = process.env.STORE_PASSWORD;
if (!pass || !idA || !idB) throw new Error('Thiếu STORE_PASSWORD/themeA/themeB');
fs.mkdirSync(outDir, { recursive: true });
const PORT = 9334;
const udd = fs.mkdtempSync(path.join(process.env.TEMP || '.', 'lhab-'));
const ctx = await pw.chromium.launchPersistentContext(udd, { args: [`--remote-debugging-port=${PORT}`] });
const page = await ctx.newPage();
await page.goto(`${STORE}/password`);
const inp = await page.$('input[type=password]');
if (inp) { await inp.fill(pass); await Promise.all([page.waitForNavigation(), inp.press('Enter')]); }
// Tùy chọn: CART_VARIANT_IDS=a,b,c → seed giỏ MỘT request add.js (cookie giỏ dùng chung mọi theme của store, cả hai chân cùng giỏ). CLAUDE.md §13.
if (process.env.CART_VARIANT_IDS) {
  const items = process.env.CART_VARIANT_IDS.split(',').map((id) => ({ id: Number(id.trim()), quantity: 1 }));
  await page.goto(`${STORE}/?pb=0`);
  const r = await page.evaluate(async (items) => { await fetch('/cart/clear.js', { method: 'POST' }); const x = await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) }); const cr = await fetch('/cart.js'); const t = await cr.text(); let count = null; try { count = JSON.parse(t).item_count; } catch { } return { status: x.status, cartStatus: cr.status, url: cr.url, count, head: count === null ? t.slice(0, 120) : '' }; }, items);
  console.log('seed cart', JSON.stringify(r));
  if (r.status !== 200 || r.count === null) throw new Error('Seed giỏ lỗi ' + JSON.stringify(r));
}
const urlOf = (id) => `${STORE}${p}${p.includes('?') ? '&' : '?'}preview_theme_id=${id}&pb=0`;
const med = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
function mw(a, b) {
  const all = [...a.map((v) => [v, 0]), ...b.map((v) => [v, 1])].sort((x, y) => x[0] - y[0]);
  const ranks = new Array(all.length); let tieTerm = 0;
  for (let i = 0; i < all.length;) { let j = i; while (j + 1 < all.length && all[j + 1][0] === all[i][0]) j++; const r = (i + j) / 2 + 1; for (let k = i; k <= j; k++) ranks[k] = r; const t = j - i + 1; tieTerm += t ** 3 - t; i = j + 1; }
  const n1 = a.length, n2 = b.length, N = n1 + n2;
  let R1 = 0; all.forEach((x, i) => { if (x[1] === 0) R1 += ranks[i]; });
  const U1 = R1 - n1 * (n1 + 1) / 2; const mu = n1 * n2 / 2;
  const sd = Math.sqrt(n1 * n2 / 12 * ((N + 1) - tieTerm / (N * (N - 1))));
  if (sd === 0) return { U: U1, p: 1 };
  const z = (Math.abs(U1 - mu) - 0.5) / sd;
  const erfc = (x) => { const t = 1 / (1 + 0.3275911 * x); const y = ((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592; return y * t * Math.exp(-x * x); };
  return { U: U1, p: Math.min(1, erfc(Math.max(0, z) / Math.SQRT2)) };
}
const data = { A: [], B: [] };
const skipped = [];
const legs = [['A', idA], ['B', idB]];
// Chống chặn 403/429 của storefront online (lỗi lặp 5 lần, người dùng duyệt 12-11):
// PACE_MS (mặc định 30000) nghỉ giữa hai lượt; ABORT_AFTER (mặc định 2) lỗi LIỀN NHAU thì dừng, không đốt lượt;
// START=n chạy tiếp từ lượt n và nạp lại các lh-*.json hợp lệ của lượt 1..n-1 trong outDir để thống kê gộp.
const THEME_BLOCK = ['*theme-hot-reload*', '*/cdn/wpm/*', '*web-pixels*', '*perf-kit*', '*shop-js*', '*/checkouts/*preload*', '*privacy-banner*', '*webmcp*', '*standard-actions*', '*shop_events_listener*', '*load_feature*', '*origin_trials*'];
const BLOCK = process.env.BLOCK === 'theme' ? THEME_BLOCK : (process.env.BLOCK || '').split(',').map((x) => x.trim()).filter(Boolean);
const PACE_MS = +(process.env.PACE_MS ?? 30000);
const ABORT_AFTER = +(process.env.ABORT_AFTER ?? 2);
const START = Math.max(1, +(process.env.START ?? 1));
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const fileOf = (leg, run) => path.join(outDir, `lh-${leg}-${form}-${run}.json`);
function record(lhr, leg, run) {
  // Lượt lỗi (403, ERRORED_DOCUMENT_REQUEST…) không có network-requests: ghi lại và loại khỏi thống kê thay vì làm script chết.
  if (lhr.runtimeError || !lhr.audits?.['network-requests']?.details) {
    skipped.push({ leg, run, err: lhr.runtimeError?.code || 'NO_NETWORK_REQUESTS' });
    console.error(`${leg} #${run} LOẠI: ${skipped.at(-1).err}`);
    return false;
  }
  const items = lhr.audits['network-requests'].details.items;
  const js = items.filter((x) => x.resourceType === 'Script' && x.url.includes('cdn.shopify.com') && !/\/\/cdn\.shopify\.com\/(shopifycloud|extensions)/.test(x.url));
  data[leg].push({
    run, perf: Math.round(lhr.categories.performance.score * 100), a11y: Math.round(lhr.categories.accessibility.score * 100),
    lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue), tbt: Math.round(lhr.audits['total-blocking-time'].numericValue), cls: lhr.audits['cumulative-layout-shift'].numericValue,
    jsKB: +(items.filter((x) => x.resourceType === 'Script').reduce((s, x) => s + (x.transferSize || 0), 0) / 1024).toFixed(1),
    docKB: +(((items.find((x) => x.resourceType === 'Document') || {}).resourceSize || 0) / 1024).toFixed(1),
    lcpEl: (JSON.stringify(lhr.audits).match(/cart-line-item__image|main-cart__title|main-cart__empty[a-z-]*/) || [null])[0],
    themeJsKB: +(js.reduce((s, x) => s + (x.transferSize || 0), 0) / 1024).toFixed(1),
    env: data.A.length === 0 && leg === 'A' ? { ua: lhr.environment.hostUserAgent, form: lhr.configSettings.formFactor, thr: lhr.configSettings.throttling, lh: lhr.lighthouseVersion, finalUrl: lhr.finalDisplayedUrl } : undefined,
  });
  console.error(`${leg} #${run} perf=${data[leg].at(-1).perf}`);
  return true;
}
for (let run = 1; run < START; run++) {
  for (const [leg] of legs) if (fs.existsSync(fileOf(leg, run))) record(JSON.parse(fs.readFileSync(fileOf(leg, run), 'utf8')), leg, run);
}
let errStreak = 0;
let aborted = null;
let first = true;
outer: for (let run = START; run < START + +runsArg; run++) {
  for (const [leg, id] of legs) {
    if (!first && PACE_MS > 0) await sleep(PACE_MS);
    first = false;
    const { lhr } = await lighthouse(urlOf(id), { port: PORT, output: 'json', onlyCategories: ['performance', 'accessibility'], logLevel: 'error', ...(BLOCK.length ? { blockedUrlPatterns: BLOCK } : {}) }, form === 'desktop' ? desktopConfig : undefined);
    fs.writeFileSync(fileOf(leg, run), JSON.stringify(lhr));
    errStreak = record(lhr, leg, run) ? 0 : errStreak + 1;
    if (errStreak >= ABORT_AFTER) { aborted = { leg, run, at: new Date().toISOString() }; console.error(`DỪNG: ${ABORT_AFTER} lượt lỗi liền nhau (cầu dao)`); break outer; }
  }
}
const sum = {};
for (const k of ['perf', 'a11y', 'lcp', 'tbt', 'cls', 'jsKB', 'themeJsKB']) {
  const a = data.A.map((x) => x[k]), b = data.B.map((x) => x[k]);
  sum[k] = { medA: med(a), medB: med(b), rangeA: [Math.min(...a), Math.max(...a)], rangeB: [Math.min(...b), Math.max(...b)], ...mw(a, b) };
}
const out = { blocked: BLOCK, form, path: p, themes: { A: idA, B: idB }, runs: +runsArg, start: START, paceMs: PACE_MS, aborted, valid: { A: data.A.length, B: data.B.length }, skipped, sum, data };
fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(sum, null, 1));
await ctx.close();
