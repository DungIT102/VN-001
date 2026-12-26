// Theme files that differ between the main folder and the draft, and which of them were committed on the main side after the draft point.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const MAIN = 'C:/Users/Le Dung/Desktop/VN-003';
const DRAFT = MAIN + '-product';
const git = (...a) => execFileSync('git', ['-C', MAIN, ...a], { encoding: 'utf8' }).trim();
const base = git('merge-base', 'HEAD', 'e263f87a');
const later = new Set(git('diff', '--name-only', base, 'HEAD').split('\n'));
const dirty = new Set(git('diff', '--name-only').split('\n'));
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
console.log('merge-base', base.slice(0, 8));
for (const dir of ['assets', 'blocks', 'sections', 'snippets', 'layout', 'locales']) {
  const names = new Set([MAIN, DRAFT].flatMap((r) => fs.readdirSync(path.join(r, dir))));
  for (const n of [...names].sort()) {
    if (n.startsWith('qa-')) continue;
    const f = `${dir}/${n}`, a = path.join(MAIN, f), b = path.join(DRAFT, f);
    const hasA = fs.existsSync(a), hasB = fs.existsSync(b);
    if (hasA && hasB && read(a) === read(b)) continue;
    console.log(f, !hasA ? 'DRAFT ONLY' : !hasB ? 'MAIN ONLY' : 'DIFF', later.has(f) ? '| committed on main side' : '', dirty.has(f) ? '| dirty in main' : '');
  }
}
