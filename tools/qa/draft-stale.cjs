// Theme files that differ between the main folder and a draft folder, and which of them were committed on the main side after the
// draft was made. Read only. Run before copying anything from a draft (gốc repo):
//   node tools/qa/draft-stale.cjs [blog|product|<tên>] [file …]     thư mục nháp ../VN-003-<tên>, mặc định blog; kèm file thì chỉ xét các file đó
// "committed on main side" hoặc "dirty in main": đọc diff và GHÉP, không chép đè.
// The base is the merge base with the draft's own HEAD: until 2026-12-28 the script only knew ../VN-003-product.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const MAIN = path.resolve(__dirname, '../..');
const [name = 'blog', ...only] = process.argv.slice(2);
const DRAFT = `${MAIN}-${name}`;
if (!/^[\w-]+$/.test(name) || !fs.existsSync(DRAFT)) { console.error(`Không có thư mục nháp ${DRAFT}`); process.exit(2); }

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const base = git(MAIN, 'merge-base', 'HEAD', git(DRAFT, 'rev-parse', 'HEAD'));
const later = new Set(git(MAIN, 'diff', '--name-only', base, 'HEAD').split('\n'));
const dirty = new Set(git(MAIN, 'diff', '--name-only').split('\n'));
const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

console.log(`nháp ${DRAFT}, merge-base ${base.slice(0, 8)}`);
for (const dir of ['assets', 'blocks', 'sections', 'snippets', 'layout', 'locales', 'templates']) {
  const names = new Set([MAIN, DRAFT].flatMap((root) => fs.readdirSync(path.join(root, dir))));
  for (const item of [...names].sort()) {
    const file = `${dir}/${item}`;
    if (item.startsWith('qa-') || item.includes('.qa') || (only.length && !only.includes(file))) continue;
    const [main, draft] = [path.join(MAIN, file), path.join(DRAFT, file)];
    const [inMain, inDraft] = [fs.existsSync(main), fs.existsSync(draft)];
    if (!fs.statSync(inMain ? main : draft).isFile()) continue;
    if (inMain && inDraft && read(main) === read(draft)) continue;
    console.log(file, !inMain ? 'DRAFT ONLY' : !inDraft ? 'MAIN ONLY' : 'DIFF', later.has(file) ? '| committed on main side' : '', dirty.has(file) ? '| dirty in main' : '');
  }
}
