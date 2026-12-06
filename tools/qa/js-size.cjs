// Đo byte JS minified + gzip, không ghi file. Chạy từ tools/:
//   node qa/js-size.cjs ../assets/a.js [../assets/b.js ...]
// Tự nhận dạng: file có `import`/`export` cấp đỉnh → format esm; còn lại → script cổ điển (không --format).
// Đây là cách đo chuẩn của dự án cho ngân sách JS (CLAUDE.md mục 1, AC nhóm P).
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const esbuild = require('esbuild');
const files = process.argv.slice(2);
if (!files.length) { console.error('usage: node qa/js-size.cjs <file.js> [...]'); process.exit(2); }
let total = 0, totalGz = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const isModule = /^\s*(import|export)\b/m.test(src);
  const out = esbuild.transformSync(src, { minify: true, loader: 'js', ...(isModule ? { format: 'esm' } : {}) }).code;
  const min = Buffer.byteLength(out);
  const gz = zlib.gzipSync(out, { level: 9 }).length;
  total += min; totalGz += gz;
  console.log(JSON.stringify({ file: path.basename(f), type: isModule ? 'module' : 'classic', raw: Buffer.byteLength(src), min, gzip: gz }));
}
if (files.length > 1) console.log(JSON.stringify({ total: { min: total, gzip: totalGz } }));
