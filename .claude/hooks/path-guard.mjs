#!/usr/bin/env node
// path-guard.mjs — hook PreToolUse cho công cụ Write / Edit / MultiEdit.
// Chặn (exit 2, lý do ở stderr) khi một file theme bị tạo/sửa SAI THƯ MỤC theo cấu trúc theme Shopify:
//   layout/ sections/ blocks/ snippets/ templates/ config/ locales/ assets/  (phẳng, không thư mục con;
//   riêng templates/ cho phép thêm customers/ và metaobject/).
// Chỉ kiểm vị trí, đuôi file và tên locale; KHÔNG hiểu nội dung (không biết file là block hay section).
// Với file MỚI còn kiểm quy ước tên (kebab-case; tiền tố "_" chỉ cho blocks/).
// Fail-open: không đọc được dữ liệu hoặc đường dẫn không thuộc thư mục theme nào thì cho qua (hàng rào chống nhầm, không phải sandbox).
// Tắt tạm: tạo file rỗng `.claude/path-guard.off`.
import process from 'node:process';
import path from 'node:path';
import fs from 'node:fs';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let input = null;
try { input = JSON.parse(raw); } catch { process.exit(0); }
const file = input?.tool_input?.file_path;
if (!file || typeof file !== 'string') process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
if (fs.existsSync(path.join(root, '.claude', 'path-guard.off'))) process.exit(0);

const abs = path.resolve(root, file);
// Thư mục theme nằm ngoài dự án (worktree nháp, thư mục refactor): nhận ra bằng layout/theme.liquid,
// hoặc bằng file rỗng .theme-root khi thư mục còn trống.
const isOutside = (base) => { const r = path.relative(base, abs); return r.startsWith('..') || path.isAbsolute(r); };
let base = root;
if (isOutside(root)) {
  let dir = path.dirname(abs);
  const isTheme = (d) => fs.existsSync(path.join(d, '.theme-root')) || fs.existsSync(path.join(d, 'layout', 'theme.liquid'));
  while (!isTheme(dir) && path.dirname(dir) !== dir) dir = path.dirname(dir);
  if (!isTheme(dir)) process.exit(0);
  base = dir;
}
const relNative = path.relative(base, abs);
if (!relNative || relNative.startsWith('..') || path.isAbsolute(relNative)) process.exit(0);
const parts = relNative.split(path.sep);
const rel = parts.join('/');
if (parts.includes('node_modules') || parts[0] === '.git') process.exit(0);

const THEME_DIRS = ['layout', 'sections', 'blocks', 'snippets', 'templates', 'config', 'locales', 'assets'];
const top = parts[0];
const name = parts[parts.length - 1];
const ext = path.extname(name).toLowerCase();
const isNew = !fs.existsSync(abs);

const WHERE = [
  'Vị trí đúng theo cấu trúc theme Shopify:',
  '  block (theme block)  → blocks/<tên>.liquid   (block riêng tư: blocks/_<tên>.liquid)',
  '  section              → sections/<tên>.liquid (section group: sections/<tên>-group.json)',
  '  snippet              → snippets/<tên>.liquid',
  '  layout               → layout/<tên>.liquid',
  '  template             → templates/<tên>.json',
  '  cài đặt toàn cục     → config/settings_schema.json, config/settings_data.json',
  '  chuỗi dịch           → locales/<ngôn-ngữ>.default.json và locales/<ngôn-ngữ>.default.schema.json',
  '  JS / CSS / ảnh / SVG → assets/<tên>.js | .css | .svg',
  '  tài liệu             → docs/',
  'Các thư mục theme là PHẲNG (không thư mục con; templates/ chỉ có thêm customers/ và metaobject/).',
].join('\n');

const block = (msg) => {
  process.stderr.write(`[path-guard] CHẶN: ${msg}\nĐường dẫn: ${rel}\n${WHERE}\nSai vị trí do kế hoạch ghi nhầm thì báo lead; không tự đặt chỗ khác.\n`);
  process.exit(2);
};

// 1) Mọi file .liquid phải nằm trong thư mục theme cho phép.
if (ext === '.liquid' && !['layout', 'sections', 'blocks', 'snippets', 'templates'].includes(top)) {
  block('file .liquid chỉ được nằm trong layout/, sections/, blocks/, snippets/ hoặc templates/.');
}

// 2) Quy tắc theo thư mục theme.
if (THEME_DIRS.includes(top)) {
  if (parts.length === 1) block(`"${top}" là thư mục, không phải file.`);
  const depth = parts.length;
  const sub = parts[1];
  const okTemplateSub = top === 'templates' && depth === 3 && ['customers', 'metaobject'].includes(sub);
  if (depth > 2 && !okTemplateSub) block(`thư mục "${top}/" phải phẳng, không được có thư mục con ("${parts.slice(1, -1).join('/')}").`);

  const need = (exts, hint) => { if (!exts.includes(ext)) block(`"${top}/" chỉ chứa ${exts.join(', ')}. ${hint}`); };
  if (top === 'layout') need(['.liquid'], 'Layout là file .liquid.');
  if (top === 'blocks') need(['.liquid'], 'JS/CSS vào assets/; section vào sections/.');
  if (top === 'snippets') need(['.liquid'], 'JS/CSS vào assets/.');
  if (top === 'sections') need(['.liquid', '.json'], 'JS/CSS vào assets/; theme block vào blocks/.');
  if (top === 'templates') need(['.json', '.liquid'], 'JS/CSS vào assets/.');
  if (top === 'config') need(['.json'], 'Chỉ file cấu hình JSON (settings_schema.json, settings_data.json).');
  if (top === 'locales') {
    need(['.json'], 'Chuỗi dịch là file .json.');
    if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*(\.default)?(\.schema)?\.json$/.test(name)) {
      block('tên file locale sai. Đúng: <ngôn-ngữ>.default.json, <ngôn-ngữ>.default.schema.json, fr.json, fr.schema.json, es-ES.json (KHÔNG phải schema.en.default.json).');
    }
  }

  if (isNew && ['sections', 'blocks', 'snippets'].includes(top) && ext === '.liquid') {
    const re = top === 'blocks' ? /^_?[a-z0-9]+(-[a-z0-9]+)*\.liquid$/ : /^[a-z0-9]+(-[a-z0-9]+)*\.liquid$/;
    if (!re.test(name)) block(`tên file mới phải là kebab-case chữ thường${top === 'blocks' ? ' (block riêng tư mới được bắt đầu bằng "_")' : ''}, ví dụ "product-price.liquid".`);
  }
  if (isNew && top === 'assets' && ['.js', '.css'].includes(ext) && !/^[a-z0-9][a-z0-9.-]*\.(js|css)$/.test(name)) {
    block('tên file JS/CSS mới trong assets/ phải chữ thường, kebab-case, không khoảng trắng hay gạch dưới (JS trùng tên custom element).');
  }
}
process.exit(0);
