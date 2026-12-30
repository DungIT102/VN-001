/**
 * lighthouse-replay.mjs: Lighthouse trên trang ĐÃ GHI LẠI, nhiều biến thể HTML đo xen kẽ; ghi một lần, các lượt sau không gọi cửa hàng.
 * Chạy (từ tools/): MSYS_NO_PATHCONV=1 node qa/lighthouse-replay.mjs <biến thể.mjs> <outDir tuyệt đối> [path=/] [mobile|desktop] [số vòng=5]
 *   Biến thể: export default { base: { html: (h) => h }, ten: { html: (h) => …, files: { 'ten-file.js': (text) => … } } }; mục đầu là gốc so sánh.
 * Cần theme dev 9239 cho lần ghi đầu (lưu ở <outDir>/cache; xóa thư mục đó để ghi lại sau khi code đổi) và .state/proxy-*.pem.
 * BLOCK=none: giữ script nền tảng Shopify (mặc định chặn, để thấy phần của theme). TTFB HTML giả 300 ms.
 * Số đo chỉ để SO biến thể, không phải điểm của cửa hàng. Máy phải rảnh.
 */
import fs from 'fs';
import path from 'path';
import http2 from 'http2';
import zlib from 'zlib';
import { createHash, X509Certificate } from 'crypto';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const pw = createRequire(import.meta.url)('@playwright/test');
const lighthouse = (await import('lighthouse')).default;
const desktopConfig = (await import('lighthouse/core/config/desktop-config.js')).default;

const [, , variantFile, outDir, page = '/', form = 'mobile', rounds = '5'] = process.argv;
if (!outDir) throw new Error('Dùng: lighthouse-replay.mjs <biến thể.mjs> <outDir> [path] [mobile|desktop] [vòng]');
const variants = (await import(pathToFileURL(path.resolve(variantFile)))).default;
const names = Object.keys(variants);
const UP = process.env.UPSTREAM || 'http://127.0.0.1:9239';
const PORT = 9245;
const SELF = `https://127.0.0.1:${PORT}`;
const TTFB_MS = 300;
const cacheDir = path.join(outDir, 'cache');
fs.mkdirSync(cacheDir, { recursive: true });
const pem = (n) => fs.readFileSync(new URL(`./.state/proxy-${n}.pem`, import.meta.url));
const PLATFORM = ['*theme-hot-reload*', '*/cdn/wpm/*', '*web-pixels*', '*perf-kit*', '*shop-js*', '*/checkouts/*preload*', '*privacy-banner*', '*webmcp*', '*standard-actions*', '*shop_events_listener*', '*load_feature*', '*origin_trials*', '*product_model_events*', '*/web-components/account.js*'];

let current = names[0];
let live = 0;
async function resource(url) {
  const key = path.join(cacheDir, createHash('sha1').update(url).digest('hex'));
  if (fs.existsSync(key + '.json')) return { ...JSON.parse(fs.readFileSync(key + '.json', 'utf8')), body: fs.readFileSync(key) };
  live += 1;
  const r = await fetch(UP + url, { redirect: 'manual', headers: { 'accept-encoding': 'identity', accept: 'text/html,image/avif,image/webp,*/*' } });
  const body = Buffer.from(await r.arrayBuffer());
  const meta = { url, status: r.status, type: r.headers.get('content-type') || 'application/octet-stream' };
  if (r.status === 200) { fs.writeFileSync(key, body); fs.writeFileSync(key + '.json', JSON.stringify(meta)); }
  return { ...meta, body };
}
const server = http2.createSecureServer({ key: pem('key'), cert: pem('cert'), allowHTTP1: true }, async (req, res) => {
  try {
    if (req.method !== 'GET') { res.writeHead(204); return res.end(); }
    const started = Date.now();
    const hit = await resource(req.url);
    let { body } = hit;
    const own = variants[current];
    const file = req.url.split('?')[0].split('/').pop();
    if (req.url === page && hit.type.startsWith('text/html')) {
      const html = body.toString('utf8').replaceAll(UP, SELF).replaceAll(new URL(UP).host, `127.0.0.1:${PORT}`);
      const changed = own.html ? own.html(html) : html;
      if (current !== names[0] && own.html && changed === html) console.log('CẢNH BÁO biến thể không đổi gì trong HTML:', current);
      body = Buffer.from(changed);
      await new Promise((ok) => setTimeout(ok, Math.max(0, TTFB_MS - (Date.now() - started))));
    } else if (own.files?.[file]) body = Buffer.from(own.files[file](body.toString('utf8')));
    const headers = { 'content-type': hit.type, 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
    if (/^(text\/|application\/(javascript|json)|image\/svg)/.test(hit.type)) { body = zlib.gzipSync(body); headers['content-encoding'] = 'gzip'; }
    res.writeHead(hit.status, headers);
    res.end(body);
  } catch (e) { res.writeHead(502); res.end(String(e.message)); }
}).listen(PORT, '127.0.0.1');

const DEBUG = 9335;
const spki = createHash('sha256').update(new X509Certificate(pem('cert')).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
const profile = fs.mkdtempSync(path.join(process.env.TEMP || '.', 'lhreplay-'));
const ctx = await pw.chromium.launchPersistentContext(profile, { args: [`--remote-debugging-port=${DEBUG}`, `--ignore-certificate-errors-spki-list=${spki}`] });
const measure = async () => {
  const flags = { port: DEBUG, output: 'json', onlyCategories: ['performance'], logLevel: 'error', blockedUrlPatterns: process.env.BLOCK === 'none' ? ['*theme-hot-reload*'] : PLATFORM };
  const { lhr } = await lighthouse(SELF + page, flags, form === 'desktop' ? desktopConfig : undefined);
  if (lhr.runtimeError) throw new Error(`${lhr.runtimeError.code}: ${lhr.runtimeError.message}`);
  const v = (id) => lhr.audits[id].numericValue;
  fs.writeFileSync(path.join(outDir, `last-${current}.json`), JSON.stringify(lhr)); // lượt cuối của mỗi biến thể, để soi LCP và mạng
  const work = Object.fromEntries(lhr.audits['mainthread-work-breakdown'].details.items.map((i) => [i.group, Math.round(i.duration)]));
  return { perf: Math.round(lhr.categories.performance.score * 100), lcp: Math.round(v('largest-contentful-paint')), fcp: Math.round(v('first-contentful-paint')), tbt: Math.round(v('total-blocking-time')), si: Math.round(v('speed-index')),
    cls: +v('cumulative-layout-shift').toFixed(3), layout: work.styleLayout, script: work.scriptEvaluation, bench: Math.round(lhr.environment.benchmarkIndex) };
};
const median = (list) => { const s = [...list].sort((a, b) => a - b); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const rows = Object.fromEntries(names.map((n) => [n, []]));
try {
  for (current of names) { const r = await measure(); console.log('làm nóng', current, JSON.stringify(r), 'gọi upstream', live); } // ghi cache, bỏ số
  live = 0;
  for (let round = 1; round <= +rounds; round += 1) {
    for (const name of round % 2 ? names : [...names].reverse()) {
      current = name;
      const row = await measure();
      rows[name].push(row);
      fs.appendFileSync(path.join(outDir, 'rows.jsonl'), JSON.stringify({ at: new Date().toISOString(), form, round, name, ...row }) + '\n');
    }
  }
  const keys = Object.keys(rows[names[0]][0]);
  console.log('gọi upstream khi đo:', live);
  for (const name of names) console.log(name.padEnd(12), keys.map((k) => { const l = rows[name].map((r) => r[k]); return `${k} ${median(l)} [${Math.min(...l)}..${Math.max(...l)}]`; }).join(' · '));
} catch (error) {
  // finally thoát ngay: không in ở đây thì thiếu vòng mà vẫn thoát 0, tưởng đã đo xong (29-12)
  console.error('DỪNG GIỮA CHỪNG, chưa đủ vòng:', error.stack || error);
  process.exitCode = 1;
} finally { await ctx.close().catch(() => {}); server.close(); process.exit(); }
