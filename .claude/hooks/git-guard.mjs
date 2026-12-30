#!/usr/bin/env node
// git-guard.mjs — hook PreToolUse cho công cụ Bash.
// Đọc JSON từ stdin, chặn bằng exit code 2 (lý do in ra stderr để agent đọc).
// Chạy từ .claude/settings.json cho MỌI agent. Tự chọn chế độ:
//   strict : khi hook báo agent_type = git-branch-manager (hoặc truyền --strict). CHỈ cho phép danh sách lệnh git/đọc cụ thể.
//   global : mọi agent còn lại. Chỉ chặn các lệnh git/gh nguy hiểm (push, pull, merge, rebase, reset...).
// Đây là hàng rào chống nhầm lẫn, KHÔNG phải sandbox: người cố tình vẫn né được.
// Cần Node (Shopify CLI đã yêu cầu Node nên máy bạn có sẵn).
import process from 'node:process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let input = {};
try { input = JSON.parse(raw); } catch { /* xử lý bên dưới */ }
const mode = (process.argv.includes('--strict') || input?.agent_type === 'git-branch-manager') ? 'strict' : 'global';

const block = (msg) => {
  process.stderr.write(`[git-guard/${mode}] CHẶN: ${msg}\n`);
  process.exit(2);
};

if (!input || typeof input !== 'object' || !('tool_input' in input)) block('không đọc được dữ liệu hook; từ chối để an toàn.');
const cmd = input.tool_input?.command ?? '';
if (!cmd.trim()) process.exit(0);

// Bỏ các chuyển hướng vô hại trước khi kiểm tra.
const cleaned = cmd.replace(/\d?>\s*\/dev\/null/g, ' ').replace(/\d>&\d/g, ' ');

// ---- Tách lệnh thành các đoạn, nhận biết dấu nháy ----
let danger = null;
function tokenize(s) {
  const out = []; let cur = ''; let has = false; let q = null;
  const flush = () => { if (has) { out.push({ v: cur, op: false }); cur = ''; has = false; } };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) { q = null; continue; }
      if (q === '"' && c === '\\' && i + 1 < s.length) { cur += s[++i]; continue; }
      if (q === '"' && (c === '`' || (c === '$' && s[i + 1] === '('))) danger = 'command substitution';
      cur += c; continue;
    }
    if (c === '"' || c === "'") { q = c; has = true; continue; }
    if (c === '\\' && i + 1 < s.length) { cur += s[++i]; has = true; continue; }
    if (c === '$' && s[i + 1] === '(') danger = 'command substitution';
    if (c === '`') danger = 'command substitution';
    if (c === ' ' || c === '\t' || c === '\r') { flush(); continue; }
    if (c === '\n' || c === ';' || c === '&' || c === '|' || c === '(' || c === ')') { flush(); out.push({ v: c, op: true }); continue; }
    if (c === '>' || c === '<') {
      if (/^\d+$/.test(cur)) { cur = ''; has = false; } // số hiệu của 2>, không phải tham số
      flush(); out.push({ v: c, op: true, redir: true }); continue;
    }
    cur += c; has = true;
  }
  flush();
  return out;
}

const tokens = tokenize(cleaned);
if (danger) block(`không dùng ${danger} ($(...) hoặc dấu backtick) trong lệnh. Với commit message, viết chuỗi trong dấu nháy kép, không chứa $( hoặc backtick.`);

// Ngoại lệ (người dùng "Đồng ý" 2026-12-28): `>` và `>>` được phép khi MỌI đích là file nằm trong <temp>/claude/…/scratchpad/.
// git-branch-manager vẫn bị chặn hết. Thử: node tools/qa/git-guard-test.cjs
function inScratchpad(word) {
  if (/[$*?[\]{}]|^~/.test(word)) return false;
  const file = word.replace(/\\/g, '/').replace(/^\/([A-Za-z])\//, '$1:/');
  if (!path.isAbsolute(file) || file.split('/').includes('..')) return false;
  try {
    // Đường dẫn thật: TEMP có thể là tên ngắn (LEDUNG~1), và thư mục nối (junction) không được dẫn ra ngoài
    const tempRoot = fs.realpathSync.native(path.join(os.tmpdir(), 'claude'));
    let folder = path.dirname(path.resolve(file));
    while (!fs.existsSync(folder)) folder = path.dirname(folder); // `mkdir -p x && … > x/a`: x chưa có lúc hook chạy
    const rest = path.relative(folder, path.resolve(file));
    const parts = path.relative(tempRoot, path.join(fs.realpathSync.native(folder), rest)).split(path.sep);
    const at = parts.indexOf('scratchpad');
    return !path.isAbsolute(parts[0]) && parts[0] !== '..' && at > 0 && at < parts.length - 1;
  } catch { return false; }
}

// Bỏ phần chuyển hướng hợp lệ khỏi lệnh, để tham số đứng sau nó vẫn được xét cùng lệnh
for (let i = 0; i < tokens.length; i++) {
  if (!tokens[i].redir) continue;
  const width = tokens[i + 1]?.redir ? 2 : 1;
  const operator = tokens.slice(i, i + width).map((t) => t.v).join('');
  const target = tokens[i + width];
  if (mode === 'strict' || !['>', '>>'].includes(operator) || !target || target.op || !inScratchpad(target.v))
    block('chuyển hướng chỉ được dùng > hoặc >> với đích là đường dẫn đầy đủ trong scratchpad của phiên (không biến, không "..", không <). Ghi file trong repo: dùng Edit/Write.');
  tokens.splice(i, width + 1);
  i--;
}

const segments = []; let seg = [];
for (const t of tokens) { if (t.op) { if (seg.length) segments.push(seg); seg = []; } else seg.push(t.v); }
if (seg.length) segments.push(seg);

const base = (w) => w.replace(/\\/g, '/').split('/').pop().replace(/\.exe$/i, '');

// ---- Danh sách ----
const GLOBAL_DENY = new Set(['push', 'pull', 'fetch', 'merge', 'rebase', 'cherry-pick', 'revert', 'reset', 'clean', 'restore',
  'remote', 'filter-branch', 'update-ref', 'gc', 'prune', 'am', 'apply', 'submodule', 'bisect']);
const STRICT_READ = new Set(['status', 'diff', 'log', 'show', 'rev-parse', 'rev-list', 'merge-base', 'merge-tree', 'ls-files', 'ls-tree', 'show-ref',
  'symbolic-ref', 'diff-tree', 'describe', 'name-rev', 'check-ref-format', 'shortlog', 'blame', 'cat-file', 'for-each-ref']);
const STRICT_OTHER = new Set(['branch', 'switch', 'add', 'commit', 'worktree', 'config']);
const STRICT_CMDS = new Set(['git', 'ls', 'pwd', 'wc', 'echo', 'stat']);
const hasShortFlag = (a, letters) => /^-[A-Za-z]+$/.test(a) && [...a.slice(1)].some((ch) => letters.includes(ch));

function currentBranch(args) {
  try {
    let dir = input.cwd || process.cwd();
    const ci = args.indexOf('-C'); if (ci >= 0 && args[ci + 1]) dir = path.resolve(dir, args[ci + 1]);
    const head = fs.readFileSync(path.join(dir, '.git', 'HEAD'), 'utf8').trim();
    const m = head.match(/^ref: refs\/heads\/(.+)$/);
    return m ? m[1] : null;
  } catch { return null; }
}

function checkGit(args) {
  // bỏ qua tùy chọn toàn cục, tìm lệnh con
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    const a = args[i];
    if (a === '-c' || a === '--exec-path' || a.startsWith('--exec-path=') || a.startsWith('--config-env')) block('không dùng git -c / --exec-path (có thể đổi hành vi git).');
    if (a === '-C' || a === '--git-dir' || a === '--work-tree' || a === '--namespace') i += 2; else i += 1;
  }
  const sub = args[i]; const rest = args.slice(i + 1);
  if (!sub) return;
  const hint = 'Nếu thật sự cần, hãy báo người dùng và để họ tự chạy lệnh này.';

  // Ngoại lệ (người dùng duyệt 2026-12-03): git-branch-manager được merge CỤC BỘ vào `dev`,
  // chỉ dạng `git merge --no-ff -m "<msg>" <nhánh>` hoặc `git merge --abort`. Mọi agent khác vẫn bị chặn.
  if (sub === 'merge' && mode === 'strict') {
    if (rest.length === 1 && rest[0] === '--abort') return;
    const head = currentBranch(args);
    if (head !== 'dev') block(`git merge chỉ được chạy khi đang đứng ở nhánh dev (hiện: ${head ?? 'không xác định'}). Không merge vào main/staging/production/release.`);
    let hasNoFf = false; let hasMsg = false; const targets = [];
    for (let k = 0; k < rest.length; k++) {
      const a = rest[k];
      if (a === '--no-ff') { hasNoFf = true; continue; }
      if (a === '-m' || a === '--message') { hasMsg = true; k++; continue; }
      if (a.startsWith('-')) block(`git merge ${a} không được phép (chỉ --no-ff -m "<msg>" <nhánh>).`);
      targets.push(a);
    }
    if (!hasNoFf || !hasMsg || targets.length !== 1) block('git merge phải đúng dạng: git merge --no-ff -m "<msg>" <một nhánh>.');
    if (/^(main|master|staging|production|dev)$|^release\//.test(targets[0]) || targets[0].includes('/') && /^(origin|upstream)\//.test(targets[0]))
      block(`không merge nhánh ${targets[0]} (nhánh nền/bảo vệ hoặc nhánh remote).`);
    return;
  }
  if (GLOBAL_DENY.has(sub)) block(`git ${sub} không được phép (không push/pull/fetch/merge/rebase/reset... tự động). ${hint}`);
  if (rest.some((a) => a === '--no-verify' || a === '--amend')) block('không dùng --no-verify hoặc --amend.');
  if (sub === 'branch' && (rest.some((a) => ['--delete', '--move', '--force', '--copy', '--set-upstream-to', '--unset-upstream', '--edit-description'].includes(a)) || rest.some((a) => hasShortFlag(a, 'dDmMfCcu'))))
    block(`git branch xóa/đổi tên/ép/sao chép/đặt upstream không được phép. ${hint}`);
  if (sub === 'checkout' && mode === 'global' && (rest.includes('--') || rest.includes('.') || rest.includes('-f') || rest.includes('--force')))
    block(`git checkout ghi đè file làm việc không được phép. ${hint}`);
  if (sub === 'stash' && mode === 'global' && rest.some((a) => ['drop', 'clear', 'pop'].includes(a))) block('git stash drop/clear/pop không được phép.');
  if (sub === 'tag' && rest.some((a) => ['-d', '--delete', '-f', '--force'].includes(a))) block('git tag -d/-f không được phép.');
  if (mode !== 'strict') return;

  // ---- Chế độ strict: danh sách cho phép ----
  if (STRICT_READ.has(sub)) {
    if (rest.some((a) => a.startsWith('--output'))) block('không dùng --output (ghi file).');
    return;
  }
  if (!STRICT_OTHER.has(sub)) block(`git ${sub} không nằm trong danh sách cho phép của git-branch-manager. ${hint}`);

  if (sub === 'switch') {
    if (rest.some((a) => ['--force', '--discard-changes', '--force-create', '--orphan', '--detach', '--merge'].includes(a)) || rest.some((a) => hasShortFlag(a, 'fCdm')))
      block(`git switch với -f/-C/-d/-m/--orphan/--detach không được phép. ${hint}`);
  }
  if (sub === 'add') {
    if (rest.some((a) => ['--all', '--update', '--force', '--interactive', '--patch', '--edit', '--intent-to-add'].includes(a) || ['.', '*', ':/', ':/*'].includes(a)) || rest.some((a) => hasShortFlag(a, 'AufipeN')))
      block('git add chỉ nhận ĐƯỜNG DẪN FILE cụ thể (không dùng -A, -u, -f, -p, ., *). Liệt kê từng file thuộc task.');
    if (rest.filter((a) => !a.startsWith('-')).length === 0) block('git add cần ít nhất một đường dẫn file cụ thể.');
  }
  if (sub === 'commit') {
    const valueFlags = new Set(['-m', '-F', '-C', '-c', '-t', '--message', '--file', '--author', '--date', '--trailer', '--cleanup', '--template']);
    for (let k = 0; k < rest.length; k++) {
      const a = rest[k];
      if (valueFlags.has(a)) { k++; continue; }
      if (['--all', '--include', '--only', '--allow-empty', '--allow-empty-message', '--reset-author', '--squash', '--fixup', '--interactive', '--patch'].includes(a))
        block(`git commit ${a} không được phép (chỉ commit những gì đã git add có chủ đích).`);
      if (/^-[A-Za-z]+$/.test(a)) {
        if (hasShortFlag(a, 'aionp')) block('git commit -a/-i/-o/-n/-p không được phép; hãy git add từng file rồi commit -m.');
        if ('mFCct'.includes(a[a.length - 1])) k++;
      }
    }
  }
  if (sub === 'worktree') {
    const op = rest[0];
    if (!['add', 'list'].includes(op)) block('git worktree chỉ cho phép add và list.');
    if (rest.some((a) => a === '--force' || a === '-f' || a === '-B' || a === '-b' || a === '--detach')) block('git worktree add chỉ mở nhánh ĐÃ CÓ, không ép/tạo/detach.');
  }
  if (sub === 'config' && !rest.some((a) => ['--get', '--get-all', '--get-regexp', '--list', '-l'].includes(a))) block('git config chỉ cho phép đọc (--get, --list).');
}

for (const s of segments) {
  let j = 0;
  while (j < s.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(s[j])) {
    if (/^GIT_/.test(s[j])) block('không gán biến môi trường GIT_* trong lệnh.');
    j++;
  }
  const first = s[j]; if (!first) continue;
  const name = base(first);
  if (name === 'gh') {
    if (mode === 'strict') block('gh (GitHub CLI) không dùng trong git-branch-manager.');
    const g = s.slice(j + 1).join(' ');
    if (/^(pr\s+(create|merge|close|ready|review|edit|comment)|release|repo|workflow|secret|api\b)/.test(g)) block('gh pr create/merge/..., release, repo, api không được phép tự động. Hãy để người dùng tự làm.');
    continue;
  }
  if (name === 'git') { checkGit(s.slice(j + 1)); continue; }
  // sed -i / perl -i ghi file tạm (sedXXXX) vào thư mục theme: theme dev upload file rác → mọi trang 500 (lỗi lặp 3 lần, người dùng duyệt chặn 2026-12-12).
  if ((name === 'sed' || name === 'perl') && s.slice(j + 1).some((a) => a === '--in-place' || a.startsWith('--in-place=') || /^-i/.test(a) || hasShortFlag(a, 'i')))
    block(`${name} -i (sửa file tại chỗ) không được phép: dùng công cụ Edit/Write. File tạm của ${name} lọt vào theme làm theme dev trả 500.`);
  // node -e / -p có lệnh ghi file: đi vòng luật "không ghi file bằng shell" (lead lặp 2 lần, người dùng duyệt chặn 2026-12-28).
  // Chỉ xét mã viết ngay trong lệnh; file script chạy bằng `node x.cjs` không bị xét.
  if (name === 'node') {
    const args = s.slice(j + 1);
    const inline = args.some((a) => /^-[a-z]*[ep][a-z]*$/.test(a) || /^--(eval|print)(=|$)/.test(a));
    if (inline && args.some((a) => /\b(writeFile|appendFile|createWriteStream|copyFile|cpSync|rename|truncate|writeSync)/.test(a)))
      block('node -e có lệnh ghi file không được phép: dùng công cụ Edit/Write để sửa file.');
  }
  // python -c, hoặc python đọc mã từ pipe, có lệnh ghi file (người dùng duyệt chặn 2026-12-28). Heredoc đã bị chặn ở phần chuyển hướng.
  // Không có tên file script: mã nằm ở đoạn khác của lệnh nên xét cả lệnh.
  if (/^(python[\d.]*|py)$/i.test(name)) {
    const args = s.slice(j + 1);
    const inline = args.some((a) => /^-[A-Za-z]*c/.test(a));
    const piped = !args.some((a) => !a.startsWith('-')) && !args.some((a) => /^(-V+|-h|--version|--help)$/.test(a));
    const code = inline ? args.join(' ') : piped ? cmd : '';
    if (/\bopen\s*\((?:[^()]|\([^()]*\))*,\s*(?:mode\s*=\s*)?\\?['"][rbt]*[wax+][bt+]*\\?['"]|\.write_(?:text|bytes)\b|\bshutil\.(?:copy|move)|\bos\.(?:rename|replace|truncate)\b/.test(code))
      block('python có lệnh ghi file không được phép: dùng công cụ Edit/Write để sửa file.');
  }
  if (mode === 'strict' && !STRICT_CMDS.has(name)) block(`lệnh "${name}" không được phép: Bash của git-branch-manager chỉ dành cho git và vài lệnh đọc (ls, pwd, wc, echo, stat).`);
}
process.exit(0);
