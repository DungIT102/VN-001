/**
 * pch-t06-jssize.cjs — AC-T06-P2: byte JS (min + gzip, cách đo của js-size.cjs) của từng file theme,
 * bản git REV (mặc định 9bfb29d, thẻ cũ) so với cây làm việc. Không cần trình duyệt.
 * Chạy (từ tools/): node qa/pch-t06-jssize.cjs [REV] [file1.js,file2.js,...]
 *   file list = file nạp lúc tải trang cần so (mặc định: danh sách của /collections/all).
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const esbuild = require('esbuild');
const repo = path.resolve(__dirname, '..', '..');
const rev = process.argv[2] || '9bfb29d';
const load = (process.argv[3] || 'menu-drawer,site-header,product-card,footer-accordion,overlay-dialog,cart-drawer,search-drawer,cart-drawer-update,quick-view,search-drawer-results').split(',').map((s) => s.replace(/\.js$/, ''));
const size = (src) => {
  const mod = /^\s*(import|export)\b/m.test(src);
  const out = esbuild.transformSync(src, { minify: true, loader: 'js', ...(mod ? { format: 'esm' } : {}) }).code;
  return { min: Buffer.byteLength(out), gzip: zlib.gzipSync(out, { level: 9 }).length };
};
const gitFiles = execFileSync('git', ['-C', repo, 'ls-tree', '--name-only', rev, 'assets/'], { encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('.js'));
const res = { rev, files: {}, totalAll: { A: { min: 0, gzip: 0 }, B: { min: 0, gzip: 0 } } };
const all = new Set([...gitFiles.map((f) => path.basename(f, '.js')), ...fs.readdirSync(path.join(repo, 'assets')).filter((f) => f.endsWith('.js')).map((f) => path.basename(f, '.js'))]);
for (const n of all) {
  let a = null, b = null;
  if (gitFiles.includes('assets/' + n + '.js')) a = size(execFileSync('git', ['-C', repo, 'show', rev + ':assets/' + n + '.js'], { encoding: 'utf8', maxBuffer: 1 << 24 }));
  const p = path.join(repo, 'assets', n + '.js');
  if (fs.existsSync(p)) b = size(fs.readFileSync(p, 'utf8'));
  res.files[n] = { A: a, B: b };
  for (const [k, v] of [['A', a], ['B', b]]) if (v) { res.totalAll[k].min += v.min; res.totalAll[k].gzip += v.gzip; }
}
const sum = (k, names) => names.reduce((t, n) => { const v = res.files[n] && res.files[n][k]; return v ? { min: t.min + v.min, gzip: t.gzip + v.gzip } : t; }, { min: 0, gzip: 0 });
res.loadList = load;
res.loadA = sum('A', [...load, 'carousel-slider']);
res.loadB = sum('B', load);
console.log(JSON.stringify(res, null, 1));
