// Cách chạy (từ tools/): node qa/minify-stylesheet.cjs ../snippets/<file>.liquid [thư-mục-ra]
// Trích nội dung {% stylesheet %}, minify bằng esbuild (loader css), in số byte (minified, và gzip).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const esbuild = require('esbuild');

const [, , file, outDir] = process.argv;
const src = fs.readFileSync(file, 'utf8');
const m = src.match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/);
if (!m) { console.error('Không thấy thẻ stylesheet'); process.exit(1); }
const min = esbuild.transformSync(m[1], { loader: 'css', minify: true }).code;
if (outDir) fs.writeFileSync(path.join(outDir, path.basename(file, '.liquid') + '.min.css'), min);
console.log(JSON.stringify({ rawBytes: Buffer.byteLength(m[1]), minBytes: Buffer.byteLength(min), gzipBytes: zlib.gzipSync(min).length }));
