/**
 * lighthouse-swap-set.cjs — như lighthouse-swap.cjs nhưng đổi qua lại CẢ BỘ file, trong bản sao theme mà theme dev đang chạy (--path).
 *
 * A = bộ file cũ (<dirA>), B = bộ file mới (<dirB>, phải gồm mọi file của A; file chỉ có ở B bị XÓA khi chạy A). Luôn trả lại B khi xong, lỗi hay Ctrl+C.
 * KHÔNG chạy trên repo: từ chối khi <root> là gốc repo.
 * Cần: theme dev 9239 chạy từ <root>, proxy 9242 (từ tools/: H2=1 node qa/gzip-proxy.mjs 9242), máy rảnh (streams.cjs claim … --measure).
 * Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/lighthouse-swap-set.cjs <root> <dirA> <dirB> "/" mobile,desktop 5 <outDir> "<chuỗi B 1>;;<chuỗi B 2>"
 * Chuỗi chỉ có ở B, tìm trong HTML và CSS gộp của trang: bản A phải thiếu HẾT, bản B phải có ĐỦ.
 * PREVIEW_THEME=<id theme dev>: đo trên tên miền thật (CDN, nén của Shopify) thay vì proxy 9242. Sau mỗi lần đổi bản chờ 20 s cho theme dev tải lên;
 *   cột css (byte CSS gộp đã nén) phải khác nhau giữa hai bản và giống nhau trong một bản, nếu không là đo nhầm bản.
 * SWAP_CHECK=1: chỉ đổi A rồi B một lần để thử chuỗi, không đo.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const TOOLS = path.join(__dirname, '..');
const [root, dirA, dirB, page, forms, runs, outDir, markerList] = process.argv.slice(2);
if (!markerList) { console.error('Dùng: lighthouse-swap-set.cjs <root> <dirA> <dirB> <path> <mobile,desktop> <số lượt> <outDir> "<chuỗi 1>;;<chuỗi 2>"'); process.exit(2); }
if (path.resolve(root) === path.resolve(TOOLS, '..')) { console.error('<root> là gốc repo: chỉ chạy trên bản sao'); process.exit(2); }
const markers = markerList.split(';;');
const walk = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full, base) : [path.relative(base, full)];
});
const load = (dir) => new Map(walk(dir).map((file) => [file, fs.readFileSync(path.join(dir, file))]));
const sets = { A: load(dirA), B: load(dirB) };
const missing = [...sets.A.keys()].filter((file) => !sets.B.has(file));
if (missing.length) { console.error('B thiếu file của A: ' + missing.join(', ')); process.exit(2); }
const onlyB = [...sets.B.keys()].filter((file) => !sets.A.has(file));

const BASE = 'http://127.0.0.1:9239';
const REMOTE = process.env.PREVIEW_THEME;
const REMOTE_SYNC_MS = 20000;
const site = REMOTE
  ? { STORE_URL: 'https://dev-somehow.myshopify.com' }
  : { STORE_URL: 'https://127.0.0.1:9242', NODE_EXTRA_CA_CERTS: TOOLS + '/qa/.state/proxy-cert.pem' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function median(list) {
  const sorted = [...list].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
// New files go in before the files that render them, and out after
function write(leg) {
  const put = (file) => {
    const target = path.join(root, file);
    const body = sets[leg].get(file);
    if (fs.existsSync(target) && fs.readFileSync(target).equals(body)) return;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  };
  if (leg === 'B') onlyB.forEach(put);
  [...sets.A.keys()].forEach(put);
  if (leg === 'A') onlyB.forEach((file) => fs.rmSync(path.join(root, file), { force: true }));
}
process.on('SIGINT', () => { write('B'); process.exit(1); });

let current = null;
async function use(leg) {
  if (leg === current) return;
  current = null;
  write(leg);
  const squeeze = (text) => text.replace(/\s+/g, '');
  let good = 0;
  for (let attempt = 0; attempt < 45; attempt++) {
    await sleep(2000);
    const response = await fetch(BASE + page);
    if (response.status === 429) throw new Error('429: dừng');
    const html = await response.text();
    const sheets = [...html.matchAll(/(?:href|src)="([^"]*compiled_assets\/[^"]*\.css[^"]*)"/g)].map(([, url]) => new URL(url.replace(/&amp;/g, '&'), BASE).href);
    const text = squeeze(html + (await Promise.all(sheets.map(async (url) => (await fetch(url)).text()))).join(''));
    const found = markers.filter((marker) => text.includes(squeeze(marker))).length;
    // Twice in a row: the files land one by one
    good = response.status === 200 && found === (leg === 'B' ? markers.length : 0) ? good + 1 : 0;
    if (good === 2) { if (REMOTE) await sleep(REMOTE_SYNC_MS); current = leg; return; }
  }
  throw new Error(`theme dev không gửi đủ bản ${leg} sau 90 s`);
}

(async () => {
  try {
    if (process.env.SWAP_CHECK) {
      for (const leg of ['A', 'B']) { await use(leg); console.log(`bản ${leg}: đúng chuỗi`); }
      return;
    }
    fs.mkdirSync(outDir, { recursive: true });
    for (const form of forms.split(',')) {
      const rows = { A: [], B: [] };
      for (let run = 1; run <= Number(runs); run++) {
        // B first on even rounds, so a slow drift of the machine does not favor one side
        for (const leg of run % 2 ? ['A', 'B'] : ['B', 'A']) {
          await use(leg);
          const out = path.join(outDir, `${form}-${leg}-${run}`);
          const child = spawnSync(process.execPath, ['qa/lighthouse-store-cookie.mjs', page, form, '1', out], {
            cwd: TOOLS, encoding: 'utf8', timeout: 170000,
            env: { ...process.env, ...site, BLOCK: 'theme', MSYS_NO_PATHCONV: '1' },
          });
          const report = fs.existsSync(out) && fs.readdirSync(out).find((name) => name.startsWith('lh-'));
          if (child.status !== 0 || !report) {
            console.log('FAIL', form, leg, run, child.status, `${child.stderr || ''}${child.stdout || ''}`.slice(-400));
            process.exitCode = 1;
            if (/429/.test(child.stderr + child.stdout)) return;
            continue;
          }
          const lhr = JSON.parse(fs.readFileSync(path.join(out, report), 'utf8'));
          const row = {
            perf: Math.round(lhr.categories.performance.score * 100), a11y: Math.round(lhr.categories.accessibility.score * 100),
            lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue), tbt: Math.round(lhr.audits['total-blocking-time'].numericValue),
            cls: +lhr.audits['cumulative-layout-shift'].numericValue.toFixed(4),
            css: lhr.audits['network-requests'].details.items.filter(({ url }) => url.includes('compiled_assets/') && url.includes('.css')).reduce((total, { transferSize }) => total + transferSize, 0),
            fcp: Math.round(lhr.audits['first-contentful-paint'].numericValue),
            ttfb: Math.round(lhr.audits['lcp-breakdown-insight']?.details?.items[0].items?.[0]?.duration ?? -1),
          };
          rows[leg].push(row);
          console.log(form, leg, run, JSON.stringify(row));
        }
      }
      for (const key of ['perf', 'a11y', 'lcp', 'tbt', 'cls', 'css', 'ttfb']) console.log('TRUNG VỊ', page, form, key, 'A', median(rows.A.map((row) => row[key])), 'B', median(rows.B.map((row) => row[key])), `(${rows.A.length}/${rows.B.length} lượt)`);
    }
  } finally {
    write('B');
  }
})().catch((error) => { console.error(error.message); process.exitCode = 2; });
