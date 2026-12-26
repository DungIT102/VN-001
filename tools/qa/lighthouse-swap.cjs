/**
 * lighthouse-swap.cjs — so Lighthouse trước và sau MỘT file theme, trên MỘT theme dev: đổi file qua lại, đo xen kẽ A, B, A, B…
 *
 * A = bản ở git HEAD, B = bản đang có trong cây làm việc. Luôn trả lại bản B khi xong, lỗi hay Ctrl+C.
 * Cần: theme dev ở 9239, proxy ở 9242 (từ tools/: H2=1 node qa/gzip-proxy.mjs 9242), máy rảnh (streams.cjs claim … --measure).
 * Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/lighthouse-swap.cjs sections/slideshow.liquid "/" mobile,desktop 5 <outDir tuyệt đối> "<chuỗi chỉ có ở bản B>"
 * Chuỗi cuối dùng để chắc theme dev đã gửi đúng bản: tìm trong CSS gộp của trang. In từng lượt và trung vị.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const TOOLS = path.join(__dirname, '..');
const ROOT = path.join(TOOLS, '..');
const [file, page, forms, runs, outDir, marker] = process.argv.slice(2);
if (!marker) { console.error('Dùng: lighthouse-swap.cjs <file> <path> <mobile,desktop> <số lượt> <outDir> "<chuỗi chỉ có ở bản B>"'); process.exit(2); }
const target = path.join(ROOT, file);
const versions = {
  A: Buffer.from(spawnSync('git', ['show', `HEAD:${file}`], { cwd: ROOT }).stdout),
  B: fs.readFileSync(target),
};
if (!versions.A.length || versions.A.includes(marker) || !versions.B.includes(marker)) { console.error('Bản HEAD phải có và không chứa chuỗi; bản đang sửa phải chứa chuỗi'); process.exit(2); }

const BASE = 'http://127.0.0.1:9239';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function median(list) {
  const sorted = [...list].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
const restore = () => fs.writeFileSync(target, versions.B);
process.on('SIGINT', () => { restore(); process.exit(1); });

async function use(leg) {
  fs.writeFileSync(target, versions[leg]);
  const squeeze = (text) => text.replace(/\s+/g, '');
  for (let attempt = 0; attempt < 30; attempt++) {
    await sleep(2000);
    const html = await (await fetch(BASE + page)).text();
    const sheets = [...html.matchAll(/(?:href|src)="([^"]*compiled_assets\/[^"]*\.css[^"]*)"/g)].map(([, url]) => new URL(url.replace(/&amp;/g, '&'), BASE).href);
    const css = html + (await Promise.all(sheets.map(async (url) => (await fetch(url)).text()))).join('');
    if (squeeze(css).includes(squeeze(marker)) === (leg === 'B')) return;
  }
  throw new Error(`theme dev không gửi bản ${leg} sau 60 s`);
}

(async () => {
  try {
    for (const form of forms.split(',')) {
      const rows = { A: [], B: [] };
      for (let run = 1; run <= Number(runs); run++) {
        // B first on even rounds, so a slow drift of the machine does not favor one side
        for (const leg of run % 2 ? ['A', 'B'] : ['B', 'A']) {
          await use(leg);
          const out = `${outDir}/${form}-${leg}-${run}`;
          const child = spawnSync(process.execPath, ['qa/lighthouse-store-cookie.mjs', page, form, '1', out], {
            cwd: TOOLS, encoding: 'utf8', timeout: 170000,
            env: { ...process.env, STORE_URL: 'https://127.0.0.1:9242', NODE_EXTRA_CA_CERTS: `${TOOLS}/qa/.state/proxy-cert.pem`, BLOCK: 'theme', MSYS_NO_PATHCONV: '1' },
          });
          const report = fs.existsSync(out) && fs.readdirSync(out).find((name) => name.startsWith('lh-'));
          if (child.status !== 0 || !report) {
            console.log('FAIL', form, leg, run, child.status, `${child.stderr || ''}${child.stdout || ''}`.slice(-400));
            if (/429/.test(child.stderr + child.stdout)) return;
            continue;
          }
          const lhr = JSON.parse(fs.readFileSync(`${out}/${report}`, 'utf8'));
          const row = {
            perf: Math.round(lhr.categories.performance.score * 100), a11y: Math.round(lhr.categories.accessibility.score * 100),
            lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue), cls: +lhr.audits['cumulative-layout-shift'].numericValue.toFixed(4),
          };
          rows[leg].push(row);
          console.log(form, leg, run, JSON.stringify(row));
        }
      }
      for (const key of ['perf', 'a11y', 'lcp', 'cls']) console.log('TRUNG VỊ', form, key, 'A', median(rows.A.map((row) => row[key])), 'B', median(rows.B.map((row) => row[key])), `(${rows.A.length}/${rows.B.length} lượt)`);
    }
  } finally {
    restore();
  }
})().catch((error) => { console.error(error.message); process.exitCode = 2; });
