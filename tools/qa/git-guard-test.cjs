/**
 * git-guard-test.cjs: thử hook .claude/hooks/git-guard.mjs, phần chuyển hướng ">" (người dùng "Đồng ý" 2026-12-28). Không chạy lệnh nào trong các ca.
 * Chạy: node tools/qa/git-guard-test.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const hook = path.join(__dirname, '..', '..', '.claude', 'hooks', 'git-guard.mjs');
const session = path.join(os.tmpdir(), 'claude', 'git-guard-test');
const pad = path.join(session, 'scratchpad');
fs.mkdirSync(pad, { recursive: true });
const S = pad.replace(/\\/g, '/');
const bashStyle = S.replace(/^([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}`);
const PASS = 0;
const BLOCK = 2;

const cases = [
  ['ghi vào scratchpad', `git show HEAD:a.txt > "${S}/a.txt"`, PASS],
  ['nối thêm vào scratchpad', `ls >> "${S}/a.txt"`, PASS],
  ['đường dẫn kiểu Git Bash', `ls > "${bashStyle}/a.txt"`, PASS],
  ['cả stderr', `node x.cjs > "${S}/a.txt" 2> "${S}/b.txt"`, PASS],
  ['2>&1 sau đích hợp lệ', `node x.cjs > "${S}/a.txt" 2>&1`, PASS],
  ['thư mục con tạo ngay trong lệnh', `mkdir -p "${S}/new/sub" && ls > "${S}/new/sub/a.txt"`, PASS],
  ['thư mục chưa có, ngoài scratchpad', `ls > "${S}/../new/a.txt"`, BLOCK],
  ['không chuyển hướng', 'git status --short', PASS],
  ['bỏ kết quả vào /dev/null', 'ls > /dev/null', PASS],
  ['ghi vào repo', 'ls > docs/a.txt', BLOCK],
  ['ghi vào repo, đường dẫn đầy đủ', `ls > "${__dirname.replace(/\\/g, '/')}/a.txt"`, BLOCK],
  ['có ..', `ls > "${S}/../../a.txt"`, BLOCK],
  ['chính thư mục scratchpad', `ls > "${S}"`, BLOCK],
  ['thư mục tên gần giống', `ls > "${S}-2/a.txt"`, BLOCK],
  ['thư mục scratchpad ở nơi khác', 'ls > C:/x/scratchpad/a.txt', BLOCK],
  ['biến chưa rõ', 'ls > "$OUT/a.txt"', BLOCK],
  ['biến sau scratchpad', `ls > "${S}/$X/a.txt"`, BLOCK],
  ['ký tự đại diện', `ls > ${S.replace(/ /g, '\\ ')}/*.txt`, BLOCK],
  ['hai đích, một ở repo', `ls > "${S}/a.txt" 2> docs/b.txt`, BLOCK],
  ['hai lệnh, lệnh sau ghi repo', `ls > "${S}/a.txt" && ls > docs/b.txt`, BLOCK],
  ['đọc vào bằng <', `node x.cjs < "${S}/a.txt"`, BLOCK],
  ['heredoc', `cat > "${S}/a.txt" <<EOF\nx\nEOF`, BLOCK],
  ['$()', `echo $(ls) > "${S}/a.txt"`, BLOCK],
  ['backtick', `echo \`ls\` > "${S}/a.txt"`, BLOCK],
  ['sed -i', `sed -i s/a/b/ "${S}/a.txt"`, BLOCK],
  ['git push giấu sau chuyển hướng', `git > "${S}/a.txt" push`, BLOCK],
  ['git push giấu sau 2>', `git 2> "${S}/a.txt" push`, BLOCK],
  ['git push sau lệnh ghi scratchpad', `ls > "${S}/a.txt"; git push`, BLOCK],
  ['agent git-branch-manager', `git log > "${S}/a.txt"`, BLOCK, 'git-branch-manager'],
];

let failed = 0;
for (const [name, command, expected, agent_type] of cases) {
  const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command }, agent_type });
  const { status } = spawnSync(process.execPath, [hook, '--global'], { input });
  if (status !== expected) failed += 1;
  console.log(status === expected ? 'PASS' : 'FAIL', name, `(${status}, cần ${expected})`);
}
fs.rmSync(session, { recursive: true, force: true });
console.log(`FAIL=${failed}`);
process.exit(failed ? 1 : 0);
