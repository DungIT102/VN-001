// lighthouse-store.mjs — Lighthouse qua storefront có mật khẩu (cookie đăng nhập từ Chromium Playwright).
// Chạy (từ tools/): STORE_PASSWORD=… node qa/lighthouse-store.mjs "<path>" <mobile|desktop> <runs> <outDir> [fileMatch=overlay-dialog.js]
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
const res = [];
for (let i = 0; i < +runsArg; i++) {
  const flags = { port: PORT, output: 'json', onlyCategories: ['performance', 'accessibility'], logLevel: 'error' };
  const r = await lighthouse(url, flags, form === 'desktop' ? desktopConfig : undefined);
  const lhr = r.lhr;
  fs.writeFileSync(path.join(outDir, `lh-${form}-${i + 1}.json`), JSON.stringify(lhr));
  const reqs = lhr.audits['network-requests'].details.items.filter((x) => x.url.includes(match));
  const rb = ((lhr.audits['render-blocking-insight'] || lhr.audits['render-blocking-resources'])?.details?.items || []).map((x) => x.url);
  res.push({
    finalUrl: lhr.finalDisplayedUrl, runtimeError: lhr.runtimeError?.code,
    perf: Math.round(lhr.categories.performance.score * 100), a11y: Math.round(lhr.categories.accessibility.score * 100),
    lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue), cls: lhr.audits['cumulative-layout-shift'].numericValue,
    tbt: Math.round(lhr.audits['total-blocking-time'].numericValue),
    matchReq: reqs.map((x) => ({ url: x.url.split('?')[0], transfer: x.transferSize, resource: x.resourceSize, status: x.statusCode, prio: x.priority })),
    matchRenderBlocking: rb.filter((u) => u.includes(match)).length, renderBlockingAll: rb.map((u) => u.split('?')[0].split('/').pop()),
    env: i === 0 ? { ua: lhr.environment.hostUserAgent, form: lhr.configSettings.formFactor, thr: lhr.configSettings.throttling, lh: lhr.lighthouseVersion } : undefined,
  });
}
console.log(JSON.stringify(res, null, 1));
await browser.close();
