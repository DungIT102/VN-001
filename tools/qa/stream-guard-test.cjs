/**
 * stream-guard-test.cjs: thử hook .claude/hooks/stream-guard.mjs với sổ luồng giả; không chạm sổ thật.
 * Chạy: node tools/qa/stream-guard-test.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const hook = path.join(__dirname, '..', '..', '.claude', 'hooks', 'stream-guard.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stream-guard-'));
const state = path.join(dir, 'streams.json');
fs.writeFileSync(state, JSON.stringify({ 'v4-css': {}, 'fix-85': {} }));
const broken = path.join(dir, 'broken.json');
fs.writeFileSync(broken, '{');

const call = (subagent_type, prompt) => JSON.stringify({ tool_name: 'Agent', tool_input: { subagent_type, prompt } });
const cases = [
  ['luồng đã đăng ký', call('css-builder', 'Luồng `v4-css`. Làm Task.02'), state, 0],
  ['có dấu hai chấm, chữ thường', call('css-builder', 'Việc này thuộc luồng: `fix-85`'), state, 0],
  ['chữ tổ hợp (NFD)', call('css-builder', 'Luồng `v4-css`'.normalize('NFD')), state, 0],
  ['luồng chưa đăng ký', call('git-branch-manager', 'Luồng `merge-v23`. Merge'), state, 2],
  ['không ghi luồng', call('git-branch-manager', 'Merge vào dev'), state, 2],
  ['chỉ nhắc tên, không phải khai báo', call('css-builder', 'Xem `v4-css` để biết'), state, 2],
  ['chưa có sổ luồng', call('css-builder', 'Luồng `v4-css`'), path.join(dir, 'none.json'), 2],
  ['agent ngoài dự án', call('web-fetch', 'Đọc trang này'), state, 0],
  ['sổ hỏng thì cho qua', call('css-builder', 'x'), broken, 0],
  ['dữ liệu hook hỏng thì cho qua', 'không phải JSON', state, 0],
];

let failed = 0;
for (const [name, input, file, expected] of cases) {
  const { status } = spawnSync(process.execPath, [hook], { input, env: { ...process.env, STREAMS_STATE: file } });
  if (status !== expected) failed += 1;
  console.log(status === expected ? 'PASS' : 'FAIL', name, `(${status}, cần ${expected})`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`FAIL=${failed}`);
process.exit(failed ? 1 : 0);
