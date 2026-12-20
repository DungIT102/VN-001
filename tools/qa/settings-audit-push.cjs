/**
 * settings-audit-push.cjs — FIX-32 settings-audit: đẩy config/settings_data.json THỬ lên theme UNPUBLISHED, không đụng repo.
 * Chạy từ thư mục tools/:
 *   MSYS_NO_PATHCONV=1 node qa/settings-audit-push.cjs <audit-theme dir> <overrides.json | reset> [themeId=193039761704]
 *   - overrides.json: object phẳng {"icon_thickness":"bold",...}; gộp vào "current" của bản base rồi đẩy.
 *   - reset: ghi lại bản base nguyên văn rồi đẩy.
 * Bản base = <audit-theme dir>/../audit-theme-base-settings_data.json (chép từ audit-theme/config/settings_data.json trước khi đổi gì;
 * thiếu thì script tự chép lần đầu từ file hiện có, CHỈ khi chưa có). Store: dev-somehow.myshopify.com (env AUDIT_STORE ghi đè).
 * In: theme id, các khóa đã đổi, status push (success / lỗi). Thoát 0 chỉ khi push success.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const [dirArg, modeArg, themeArg] = process.argv.slice(2);
if (!dirArg || !modeArg) { console.error('Dùng: node qa/settings-audit-push.cjs <audit-theme dir> <overrides.json|reset> [themeId]'); process.exit(2); }
const dir = path.resolve(dirArg);
const themeId = themeArg || '193039761704';
const store = process.env.AUDIT_STORE || 'dev-somehow.myshopify.com';
const target = path.join(dir, 'config', 'settings_data.json');
const basePath = path.join(path.dirname(dir), 'audit-theme-base-settings_data.json');

if (!fs.existsSync(target)) { console.error('Không thấy ' + target); process.exit(2); }
if (!fs.existsSync(basePath)) fs.copyFileSync(target, basePath);
const baseText = fs.readFileSync(basePath, 'utf8');

let applied = [];
if (modeArg === 'reset') {
  fs.writeFileSync(target, baseText);
} else {
  const overrides = JSON.parse(fs.readFileSync(path.resolve(modeArg), 'utf8'));
  const cut = baseText.trimStart().startsWith('/*') ? baseText.indexOf('*/') + 2 : 0; // settings_data.json mở đầu bằng khối chú thích của Shopify
  const header = baseText.slice(0, cut);
  const data = JSON.parse(baseText.slice(cut));
  data.current = Object.assign({}, data.current, overrides);
  applied = Object.keys(overrides);
  fs.writeFileSync(target, header + "\n" + JSON.stringify(data, null, 2));
}

const args = ['theme', 'push', '--theme', themeId, '--store', store, '--path', JSON.stringify(dir), '--only', 'config/settings_data.json', '--no-color', '--json'];
const r = spawnSync('shopify', args, { encoding: 'utf8', shell: true });
const out = (r.stdout || '').trim();
let status = 'unknown';
try { const j = JSON.parse(out.slice(out.indexOf('{'))); if (j.error) throw new Error('push error: ' + j.error.message); status = (j.theme && (j.theme.id + ' ' + (j.theme.name || ''))) || JSON.stringify(j).slice(0, 200); status = 'success ' + status; }
catch (e) { status = (r.status === 0 && !/push error/.test(e.message)) ? 'success (stdout không phải JSON) ' + out.slice(0, 200) : 'FAIL ' + e.message + ' ' + out.slice(0, 300) + (r.stderr || '').slice(0, 300); }
console.log(JSON.stringify({ themeId, mode: modeArg === 'reset' ? 'reset' : 'overrides', keys: applied, exit: r.status, status }));
process.exit(/^success/.test(status) ? 0 : 1);
