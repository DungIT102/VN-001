#!/usr/bin/env node
/*
 * theme-dev-resync.cjs — gỡ lỗi "Failed to upload" của `shopify theme dev` sau git switch/merge.
 *
 * Vấn đề (Lỗi lặp, 7 lần tới 2026-12-06): CLI đồng bộ file không theo thứ tự phụ thuộc, nên
 * template/group/section được tải lên TRƯỚC block/section mà nó tham chiếu → "does not refer to an
 * existing section file" / "invalid block type" → mọi trang 500.
 *
 * Cách làm: đọc log theme dev (phần MỚI kể từ lần chạy trước, offset lưu ở .state/theme-dev-resync.json),
 * gom file "Failed to upload file" + file được tham chiếu trong thông báo lỗi (section type '<x>',
 * block type "<x>"), rồi `touch` (đổi mtime) theo thứ tự: blocks → snippets → sections/*.liquid →
 * templates → sections/*.json (group) → còn lại; chờ giữa các nhóm; cuối cùng probe các URL.
 *
 * Chạy (từ thư mục tools/):
 *   node qa/theme-dev-resync.cjs --log <đường dẫn log theme dev> [--root ..] [--wait 8000]
 *        [--urls "/,/?view=qa-menu-drawer"] [--all] [--dry]
 *   --all  : đọc cả log (bỏ qua offset đã lưu)     --dry : chỉ in kế hoạch, không touch
 *   QA_BASE (mặc định http://127.0.0.1:9239) dùng cho probe.
 * Mã thoát: 0 = mọi URL 200 (hoặc 3xx); 1 = còn URL lỗi; 2 = sai tham số / không đọc được log.
 * Không ghi gì vào theme ngoài mtime; không đụng git.
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};
const flag = (name) => args.includes(`--${name}`);

const logPath = opt('log');
if (!logPath || !fs.existsSync(logPath)) {
  console.error('Thiếu hoặc không đọc được --log <file log theme dev>');
  process.exit(2);
}
const root = path.resolve(opt('root', path.join(__dirname, '..', '..')));
const wait = Number(opt('wait', '8000'));
const urls = opt('urls', '/').split(',').map((s) => s.trim()).filter(Boolean);
const base = process.env.QA_BASE || 'http://127.0.0.1:9239';
const dry = flag('dry');

const stateDir = path.join(__dirname, '.state');
const stateFile = path.join(stateDir, 'theme-dev-resync.json');
let state = {};
try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch {}
const key = path.resolve(logPath);
const size = fs.statSync(logPath).size;
let from = flag('all') ? 0 : (state[key] || 0);
if (from > size) from = 0; // log mới / bị cắt

const buf = Buffer.alloc(size - from);
const fd = fs.openSync(logPath, 'r');
fs.readSync(fd, buf, 0, buf.length, from);
fs.closeSync(fd);
// bỏ khung hộp │ ╭ ╰ và nối các dòng của một hộp lỗi
const text = buf.toString('utf8').replace(/[│╭╮╰╯─]/g, ' ');

const files = new Set();
for (const m of text.matchAll(/Failed to upload file "([^"]+)"/g)) files.add(m[1]);
for (const m of text.matchAll(/Section type '([^']+)'/g)) files.add(`sections/${m[1]}.liquid`);
for (const m of text.matchAll(/block type "([^"]+)"/g)) {
  if (!m[1].startsWith('@')) files.add(`blocks/${m[1]}.liquid`);
}
for (const m of text.matchAll(/snippet '([^']+)'/g)) files.add(`snippets/${m[1]}.liquid`);

const rank = (f) => {
  if (f.startsWith('blocks/')) return 0;
  if (f.startsWith('snippets/')) return 1;
  if (f.startsWith('sections/') && f.endsWith('.liquid')) return 2;
  if (f.startsWith('templates/')) return 3;
  if (f.startsWith('sections/') && f.endsWith('.json')) return 4;
  return 5;
};
const groups = [];
for (const f of [...files].filter((f) => fs.existsSync(path.join(root, f)))) {
  (groups[rank(f)] ||= []).push(f);
}
const missing = [...files].filter((f) => !fs.existsSync(path.join(root, f)));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const probe = (u) => new Promise((resolve) => {
  const url = new URL(u, base);
  (url.protocol === 'https:' ? https : http)
    .get(url, (res) => { res.resume(); resolve(res.statusCode); })
    .on('error', (e) => resolve(`ERR ${e.code || e.message}`));
});

(async () => {
  console.log(`log: ${logPath} (đọc ${from}→${size} byte)`);
  if (missing.length) console.log(`bỏ qua (không có trong cây): ${missing.join(', ')}`);
  const plan = groups.filter(Boolean);
  if (!plan.length) console.log('Không có lỗi upload mới trong log.');
  for (const g of plan) {
    console.log(`${dry ? '[dry] ' : ''}touch: ${g.join(', ')}`);
    if (!dry) {
      const now = new Date();
      for (const f of g) fs.utimesSync(path.join(root, f), now, now);
      await sleep(wait);
    }
  }
  if (!dry) {
    fs.mkdirSync(stateDir, { recursive: true });
    state[key] = size;
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
  }
  let bad = 0;
  for (const u of urls) {
    const code = await probe(u);
    const ok = typeof code === 'number' && code < 400;
    if (!ok) bad++;
    console.log(`${code} ${u}`);
  }
  // nhắc nếu log có lỗi upload MỚI phát sinh sau khi touch
  const after = fs.statSync(logPath).size;
  if (!dry && after > size) {
    const tail = fs.readFileSync(logPath, 'utf8').slice(-(after - size));
    const again = [...tail.matchAll(/Failed to upload file "([^"]+)"/g)].map((m) => m[1]);
    if (again.length) { console.log(`VẪN LỖI sau touch: ${[...new Set(again)].join(', ')} — chạy lại script hoặc khởi động lại theme dev`); bad++; }
  }
  process.exit(bad ? 1 : 0);
})();
