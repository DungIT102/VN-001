// Đo byte CSS minified + gzip của thẻ {% stylesheet %} trong file .liquid (hoặc file .css), không ghi file. Chạy từ tools/:
//   node qa/css-size.cjs ../sections/cart-drawer.liquid ../snippets/cart-line-item.liquid [...]
// Cách đo chuẩn của dự án cho ngân sách CSS tầng 3/4 (AC nhóm P/R). In từng file + tổng.
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const esbuild = require('esbuild');
const files = process.argv.slice(2);
if (!files.length) { console.error('usage: node qa/css-size.cjs <file.liquid|file.css> [...]'); process.exit(2); }
let total = 0, totalGz = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  let css = src;
  if (f.endsWith('.liquid')) {
    const m = src.match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/);
    css = m ? m[1] : '';
  }
  const out = css.trim() ? esbuild.transformSync(css, { loader: 'css', minify: true }).code : '';
  const min = Buffer.byteLength(out);
  const gz = out ? zlib.gzipSync(out, { level: 9 }).length : 0;
  total += min; totalGz += gz;
  console.log(JSON.stringify({ file: path.basename(f), min, gzip: gz }));
}
if (files.length > 1) console.log(JSON.stringify({ total: { min: total, gzip: totalGz } }));
