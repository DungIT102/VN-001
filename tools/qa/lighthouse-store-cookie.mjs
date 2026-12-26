// lighthouse-store-cookie.mjs — như lighthouse-store.mjs nhưng đẩy cookie đăng nhập qua extraHeaders (proxy theme dev cục bộ: Lighthouse mất cookie dù KEEP_STORAGE=1).
// Đăng nhập bằng fetch (form POST + 1 request khởi động phiên, vì request đầu sau đăng nhập luôn 302). Chạy (từ tools/): STORE_URL=http://127.0.0.1:9239 STORE_PASSWORD=… BLOCK="…" PACE_MS=3000 MSYS_NO_PATHCONV=1 node qa/lighthouse-store-cookie.mjs "<path>" <mobile|desktop> <runs> <outDir>
// 12-16: STORE_URL=http://127.0.0.1:9240 (qa/gzip-proxy.mjs) để có nén. CART_VARIANT_IDS=a,b seed giỏ qua cùng cookie (cho /cart). Mỗi lượt ghi cached (phải 0), ttfb, fcp, a11yFails, lcpEl.
import { createRequire } from 'module';
import { createHash, X509Certificate } from 'crypto';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const pw = require('@playwright/test');
const lighthouse = (await import('lighthouse')).default;
const desktopConfig = (await import('lighthouse/core/config/desktop-config.js')).default;

const [, , p = '/', form = 'mobile', runsArg = '3', outDir = '.'] = process.argv;
const STORE = process.env.STORE_URL || 'https://dev-somehow.myshopify.com';
// 12-18 (Lỗi lặp "thiếu STORE_PASSWORD", lần 7): không có STORE_PASSWORD thì dùng phiên đã lưu của preview.cjs (qa/.auth/storefront-<host>.json).
const pass = process.env.STORE_PASSWORD;
const authFile = new URL('./.auth/storefront-' + new URL(STORE).host.replace(/[^a-z0-9.-]/gi, '_') + '.json', import.meta.url);
if (!pass && !fs.existsSync(authFile)) throw new Error('Thiếu STORE_PASSWORD và chưa có phiên đã lưu ' + authFile.pathname + ' (chạy một script dùng preview.cjs với QA_BASE=' + STORE + ' trước)');
fs.mkdirSync(outDir, { recursive: true });
const PORT = 9334;
// https://127.0.0.1 = gzip-proxy H2: Chromium chỉ bỏ qua lỗi cert cho đúng khóa của proxy cục bộ; Node cần NODE_EXTRA_CA_CERTS=qa/.state/proxy-cert.pem.
const localCert = new URL('./.state/proxy-cert.pem', import.meta.url);
const trust = STORE.startsWith('https://127.0.0.1') ? ['--ignore-certificate-errors-spki-list=' + createHash('sha256').update(new X509Certificate(fs.readFileSync(localCert)).publicKey.export({ type: 'spki', format: 'der' })).digest('base64')] : [];
const udd = fs.mkdtempSync(path.join(process.env.TEMP || '.', 'lhprof-'));
const ctx = await pw.chromium.launchPersistentContext(udd, { args: [`--remote-debugging-port=${PORT}`, ...trust] });
const page = await ctx.newPage();
// BLOCK=theme → chặn script nền tảng Shopify (cổng Perf, CLAUDE §1, chốt 12-11); BLOCK=near → chỉ theme-hot-reload ("gần store thật", số THAM KHẢO); chuỗi khác = danh sách mẫu tùy ý, phân tách bằng dấu phẩy.
const BLOCK_PRESETS = {
  theme: ['*theme-hot-reload*', '*/cdn/wpm/*', '*web-pixels*', '*perf-kit*', '*shop-js*', '*/checkouts/*preload*', '*privacy-banner*', '*webmcp*', '*standard-actions*', '*shop_events_listener*', '*load_feature*', '*origin_trials*'],
  near: ['*theme-hot-reload*'],
};
const BLOCK = BLOCK_PRESETS[process.env.BLOCK] || (process.env.BLOCK || '').split(',').map((x) => x.trim()).filter(Boolean);
const PACE_MS = +(process.env.PACE_MS ?? 3000);
const url = `${STORE}${p}${p.includes('?') ? '&' : '?'}pb=0`;
async function login() {
  const jar = {};
  const take = (r) => { for (const c of r.headers.getSetCookie()) { const kv = c.split(';')[0]; const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1); } };
  const ck = () => Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ');
  if (pass) {
    take(await fetch(STORE + '/password', { redirect: 'manual' }));
    take(await fetch(STORE + '/password', { method: 'POST', redirect: 'manual', headers: { Cookie: ck(), 'content-type': 'application/x-www-form-urlencoded' }, body: 'form_type=storefront_password&utf8=%E2%9C%93&password=' + encodeURIComponent(pass) }));
  } else {
    for (const c of JSON.parse(fs.readFileSync(authFile, 'utf8')).cookies) jar[c.name] = c.value;
  }
  // PREVIEW_THEME=<id>: xem theme chưa phát hành trên tên miền thật; cookie giữ theme nên URL đo không cần preview_theme_id
  if (process.env.PREVIEW_THEME) take(await fetch(STORE + '/?preview_theme_id=' + process.env.PREVIEW_THEME, { redirect: 'manual', headers: { Cookie: ck() } }));
  let status = 0;
  for (let k = 0; k < 3; k++) { const r = await fetch(url, { redirect: 'manual', headers: { Cookie: ck() } }); take(r); status = r.status; if (status === 404 && process.env.IGNORE_STATUS === '1') status = 200; if (status === 200) break; }
  if (status !== 200) throw new Error('Không vào được ' + url + ' (HTTP ' + status + '): ' + (pass ? 'mật khẩu sai?' : 'phiên đã lưu hết hạn — chạy lại một script preview.cjs hoặc đặt STORE_PASSWORD'));
  if (process.env.CART_VARIANT_IDS) {
    if (!pass) take(await fetch(STORE + '/cart/clear.js', { method: 'POST', headers: { Cookie: ck() } })); // phiên dùng lại: xóa giỏ lượt trước

    const items = process.env.CART_VARIANT_IDS.split(',').map((id) => ({ id: Number(id.trim()), quantity: 1 }));
    const add = await fetch(STORE + '/cart/add.js', { method: 'POST', headers: { Cookie: ck(), 'content-type': 'application/json' }, body: JSON.stringify({ items }) });
    take(add);
    const cart = await (await fetch(STORE + '/cart.js', { headers: { Cookie: ck() } })).json();
    console.log('seed cart', add.status, 'count', cart.item_count);
    if (add.status !== 200 || cart.item_count !== items.length) throw new Error('Seed giỏ lỗi');
  }
  return ck();
}
let cookie = await login();
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const res = [];
for (let i = 0; i < +runsArg; i++) {
  if (i > 0 && PACE_MS > 0) await sleep(PACE_MS);
  if (i > 0 && process.env.CART_VARIANT_IDS) cookie = await login(); // phiên + giỏ mới mỗi lượt
  await ctx.clearCookies(); // cookie giỏ của lượt trước trong profile đè header Cookie → lượt 2+ đo nhầm giỏ rỗng (12-16)
  const flags = { port: PORT, output: 'json', onlyCategories: ['performance', 'accessibility'], logLevel: 'error', extraHeaders: { Cookie: cookie }, ...(process.env.IGNORE_STATUS === '1' ? { ignoreStatusCode: true } : {}), ...(BLOCK.length ? { blockedUrlPatterns: BLOCK } : {}) };
  let lhr = null;
  try {
    lhr = (await lighthouse(url, flags, form === 'desktop' ? desktopConfig : undefined)).lhr;
  } catch (e) {
    res.push({ run: i + 1, error: String(e.message || e).slice(0, 200) });
    continue;
  }
  if (lhr.runtimeError || lhr.categories.performance.score == null) { res.push({ run: i + 1, error: lhr.runtimeError?.code || 'no-score', finalUrl: lhr.finalDisplayedUrl }); continue; }
  if (process.env.CART_VARIANT_IDS && JSON.stringify(lhr.audits).includes('main-cart__empty')) { res.push({ run: i + 1, error: 'GIO_RONG' }); continue; }
  fs.writeFileSync(path.join(outDir, `lh-${form}-${i + 1}.json`), JSON.stringify(lhr));
  const js = lhr.audits['network-requests'].details.items.filter((x) => /\.js(\?|$)/.test(x.url) && x.url.includes('/assets/')).map((x) => x.url.split('?')[0].split('/').pop());
  res.push({
    finalUrl: lhr.finalDisplayedUrl,
    perf: Math.round(lhr.categories.performance.score * 100), a11y: Math.round(lhr.categories.accessibility.score * 100),
    lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue), cls: lhr.audits['cumulative-layout-shift'].numericValue,
    fcp: Math.round(lhr.audits['first-contentful-paint'].numericValue), ttfb: Math.round(lhr.audits['server-response-time']?.numericValue || 0),
    cached: lhr.audits['network-requests'].details.items.filter((x) => /^http/.test(x.url) && x.statusCode === 200 && x.transferSize === 0).length,
    doc: lhr.audits['network-requests'].details.items[0]?.statusCode,
    a11yFails: lhr.categories.accessibility.auditRefs.filter((y) => y.weight > 0 && lhr.audits[y.id].score === 0).map((y) => y.id),
    lcpEl: (JSON.stringify(lhr.audits['lcp-breakdown-insight']?.details || {}).match(/"selector":"([^"]+)/) || [])[1],
    tbt: Math.round(lhr.audits['total-blocking-time'].numericValue), themeJs: js,
    env: i === 0 ? { lh: lhr.lighthouseVersion, form: lhr.configSettings.formFactor, ua: lhr.environment.hostUserAgent } : undefined,
  });
}
const ok = res.filter((x) => x.perf != null);
const median = (key) => {
  const v = ok.map((x) => x[key]).sort((a, b) => a - b);
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null;
};
const range = (key) => { const v = ok.map((x) => x[key]); return [Math.min(...v), Math.max(...v)]; };
const summary = { path: p, form, runs: +runsArg, blockPreset: BLOCK_PRESETS[process.env.BLOCK] ? process.env.BLOCK : null, blocked: BLOCK, auth: pass ? 'password' : 'saved-session', valid: ok.length,
  median: { perf: median('perf'), a11y: median('a11y'), lcp: median('lcp'), tbt: median('tbt'), cls: median('cls') },
  range: { perf: range('perf'), lcp: range('lcp') }, res };
fs.writeFileSync(path.join(outDir, 'summary-' + form + '.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ median: summary.median, range: summary.range, valid: summary.valid, runs: ok.map((x) => [x.perf, x.lcp, x.fcp, x.tbt, +x.cls.toFixed(3), x.ttfb, x.cached, x.doc].join('/')), a11yFails: [...new Set(ok.flatMap((x) => x.a11yFails))], lcpEl: [...new Set(ok.map((x) => x.lcpEl))], finals: [...new Set(ok.map((x) => x.finalUrl))], errors: res.filter((x) => x.error) }));
await ctx.close();
