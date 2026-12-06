/**
 * menu-drawer-t04-n1-both.cjs — chạy menu-drawer-t04-n1.cjs cho Sidebar rồi Below (sửa TẠM sections/header-group.json, luôn trả về bản gốc).
 * Chạy từ tools/: STORE_PASSWORD=… node qa/menu-drawer-t04-n1-both.cjs <outDir>
 */
const fs = require('fs'); const cp = require('child_process'); const path = require('path');
const out = process.argv[2];
const hg = path.resolve(__dirname, '../../sections/header-group.json');
const orig = fs.readFileSync(hg);
fs.writeFileSync(path.join(out, 'header-group.orig.json'), orig);
const run = (tag) => {
  fs.mkdirSync(path.join(out, tag), { recursive: true });
  try {
    const r = cp.execFileSync('node', [path.join(__dirname, 'menu-drawer-t04-n1.cjs'), path.join(out, tag), tag], { env: { ...process.env, MSYS_NO_PATHCONV: '1' }, encoding: 'utf8', maxBuffer: 1e8, timeout: 280000 });
    fs.writeFileSync(path.join(out, tag + '.json'), r);
  } catch (e) { fs.writeFileSync(path.join(out, tag + '.err'), String(e.stderr || e.message)); }
};
try {
  run('sidebar');
  const txt = orig.toString('utf8');
  const re = /"settings": \{\}(\s*\}\s*\},\s*"order")/;
  if (!re.test(txt)) throw new Error('không tìm thấy settings site-header để sửa');
  fs.writeFileSync(hg, txt.replace(re, '"settings": { "drawer_style": "below" }$1'));
  require('child_process').execSync('node -e "setTimeout(()=>{},15000)"');
  run('below');
} finally {
  fs.writeFileSync(hg, orig);
  fs.writeFileSync(path.join(out, 'finished.txt'), 'done');
}
