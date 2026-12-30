/**
 * ledger-check.cjs — so sổ docs/progress.md và docs/queue.md với git, để "tin sổ" là có căn cứ (người dùng duyệt 2026-12-26). Chỉ đọc.
 *
 * Chạy (gốc repo), đầu phiên và sau mỗi merge:  node tools/qa/ledger-check.cjs
 * Tự thử:                                      node tools/qa/ledger-check.cjs selftest
 * FAIL (sửa sổ ngay): ghi "chưa merge" cho commit đã ở trong dev · hash dev hoặc nhánh ở Điểm dừng khác git · hash không có thật ·
 *   sổ vượt 15 KB · thiếu docs/queue.md · dòng ngoài bảng của docs/queue.md quá 220 ký tự · docs/handoff.md mục 4 quá 15 dòng.
 * NHẮC (lead xét): ghi "CHƯA commit" cho file đã commit và không còn sửa · bản đồ codebase cũ hơn 50 file theme.
 * KHÔNG bắt được: việc đã xong mà sổ quên ghi, số đo sai, lý do sai. Những thứ đó phải đọc.
 * Thoát 0 sạch hoặc chỉ có NHẮC · 1 có FAIL · 2 không đọc được.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const LEDGER = 'docs/progress.md';
const QUEUE = 'docs/queue.md';
const HANDOFF = 'docs/handoff.md';
const MAX_HANDOFF_LINES = 15;
const MAX_QUEUE_LINE = 220;
const MAP = 'docs/codebase-map.md';
const MAX_BYTES = 15 * 1024;
const MAX_MAP_AGE = 50;
const THEME_DIRS = ['assets', 'blocks', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates'];
const HASH = /\b(?=[0-9a-f]*\d)[0-9a-f]{8}\b/g;

const git = (...args) => {
  const run = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return { ok: run.status === 0, out: (run.stdout || '').trim() };
};

const repo = {
  devHash: () => git('rev-parse', 'dev').out,
  branch: () => git('branch', '--show-current').out,
  exists: (hash) => git('cat-file', '-e', `${hash}^{commit}`).ok,
  inDev: (hash) => git('merge-base', '--is-ancestor', hash, 'dev').ok,
  isCommitted: (file) => git('ls-files', '--error-unmatch', '--', file).ok && !git('status', '--porcelain', '--', file).out,
};

// Only the words around "chưa merge" count: a row may also list commits that did reach dev
function notMergedHashes(line) {
  const found = [];
  for (const part of line.split(/[;|]|\. /)) if (/chưa merge/i.test(part)) found.push(...(part.match(HASH) || []));
  return found;
}

function checkLedger(text, bytes, source, file = LEDGER) {
  const fails = [];
  const notes = [];
  if (bytes > MAX_BYTES) fails.push(`sổ ${bytes} byte, trần ${MAX_BYTES}: chuyển block đã XONG sang docs/reports/progress-history-<ngày>.md`);
  text.split(/\r?\n/).forEach((line, index) => {
    const where = `${file}:${index + 1}`;
    for (const hash of notMergedHashes(line)) {
      if (!source.exists(hash)) fails.push(`${where} ${hash} không có trong git`);
      else if (source.inDev(hash)) fails.push(`${where} ghi "chưa merge" nhưng ${hash} đã ở trong dev`);
    }
    if (line.includes('ĐIỂM DỪNG')) {
      const dev = (line.match(/\bdev = ([0-9a-f]{7,40})/) || [])[1];
      if (dev && !source.devHash().startsWith(dev)) fails.push(`${where} ghi dev = ${dev}, git là ${source.devHash().slice(0, 8)}`);
      const branch = (line.match(/Đứng ở `?([\w./-]*[\w-])/) || [])[1];
      if (branch && branch !== source.branch()) fails.push(`${where} ghi đứng ở ${branch}, git là ${source.branch()}`);
    }
    if (/CHƯA commit/.test(line)) {
      for (const [, file] of line.matchAll(/`((?:docs|tools|\.claude|assets|blocks|config|layout|locales|sections|snippets|templates)\/[\w./-]+\.\w+)`/g)) {
        if (source.isCommitted(file)) notes.push(`${where} ghi "CHƯA commit", nhưng ${file} đã commit và không còn sửa`);
      }
    }
  });
  return { fails, notes };
}

// Outside the tables, a queue entry is one short line that points to the file holding the detail
function longQueueLines(text) {
  return text.split(/\r?\n/).flatMap((line, index) => (!/^[|>#]/.test(line) && line.length > MAX_QUEUE_LINE
    ? [`${QUEUE}:${index + 1} dài ${line.length} ký tự, trần ${MAX_QUEUE_LINE}: chuyển chi tiết sang file task hoặc kế hoạch, để lại một dòng trỏ tới`] : []));
}

// Section 4 only points to where the state is kept: a copy there goes stale
function handoffLines(text) {
  const section = text.split(/^## /m).find((part) => part.startsWith('4.')) || '';
  return section.split(/\r?\n/).slice(1).filter((line) => line.trim()).length;
}

function mapAge() {
  const file = path.join(ROOT, MAP);
  if (!fs.existsSync(file)) return `chưa có ${MAP}: gọi codebase-mapper`;
  const base = (fs.readFileSync(file, 'utf8').match(/Commit khảo sát: ([0-9a-f]{7,40})/) || [])[1];
  if (!base || !repo.exists(base)) return `${MAP}: không thấy commit khảo sát trong git, gọi codebase-mapper chế độ cập nhật`;
  const changed = git('diff', '--name-only', `${base}..HEAD`, '--', ...THEME_DIRS).out.split('\n').filter(Boolean).length;
  return changed > MAX_MAP_AGE ? `${MAP} cũ ${changed} file theme (từ ${base}): gọi codebase-mapper chế độ cập nhật` : '';
}

function selftest() {
  const source = { devHash: () => 'aaaa1111ffff', branch: () => 'fix/x', exists: (hash) => hash !== 'dead0000', inDev: (hash) => hash === 'aaaa1111', isCommitted: (file) => file === 'docs/done.md' };
  const count = (text, bytes = 10) => { const { fails, notes } = checkLedger(text, bytes, source); return [fails.length, notes.length].join(); };
  const cases = {
    'chưa merge nhưng đã ở dev: FAIL': count('| PRD | 1234, aaaa1111, chưa merge |') === '1,0',
    'chưa merge thật: sạch': count('**Chưa merge vào `dev`:** bbbb2222') === '0,0',
    'commit khác trong cùng dòng không bị lẫn': count('merge aaaa1111; bbbb2222 chưa merge') === '0,0',
    'hash không có thật: FAIL': count('dead0000 chưa merge') === '1,0',
    'dev và nhánh khớp: sạch': count('**ĐIỂM DỪNG:** dev = aaaa1111 (x). Đứng ở fix/x (y).') === '0,0',
    'dev và nhánh lệch: 2 FAIL': count('**ĐIỂM DỪNG:** dev = cccc3333. Đứng ở fix/y.') === '2,0',
    'CHƯA commit mà đã commit: NHẮC': count('`docs/done.md`, `docs/open.md`, CHƯA commit') === '0,1',
    'handoff: đếm dòng mục 4, không tính dòng trống': handoffLines('## 3. a\nx\n## 4. b\ny\n\nz\n## 5. c\nt') === 2,
    'queue: dòng dài FAIL, dòng vừa đủ và hàng bảng thì không': longQueueLines(['x'.repeat(MAX_QUEUE_LINE + 1), 'x'.repeat(MAX_QUEUE_LINE), `|${'x'.repeat(500)}|`].join('\n')).length === 1,
    'quá 15 KB: FAIL': count('x', MAX_BYTES + 1) === '1,0',
  };
  const wrong = Object.values(cases).filter((passed) => !passed).length;
  Object.entries(cases).forEach(([title, passed]) => console.log(`${passed ? 'ĐÚNG' : 'SAI '} ${title}`));
  console.log(`SAI ${wrong}`);
  process.exit(wrong ? 1 : 0);
}

if (process.argv[2] === 'selftest') selftest();
try {
  const buffer = fs.readFileSync(path.join(ROOT, LEDGER));
  const { fails, notes } = checkLedger(buffer.toString('utf8'), buffer.length, repo);
  const queueText = fs.readFileSync(path.join(ROOT, QUEUE), 'utf8');
  const queue = checkLedger(queueText, 0, repo, QUEUE);
  fails.push(...queue.fails, ...longQueueLines(queueText));
  notes.push(...queue.notes);
  const handoff = handoffLines(fs.readFileSync(path.join(ROOT, HANDOFF), 'utf8'));
  if (handoff > MAX_HANDOFF_LINES) fails.push(`${HANDOFF} mục 4 có ${handoff} dòng, trần ${MAX_HANDOFF_LINES}: trỏ tới nơi giữ trạng thái, không chép lại`);
  const age = mapAge();
  if (age) notes.push(age);
  fails.forEach((line) => console.log(`FAIL ${line}`));
  notes.forEach((line) => console.log(`NHẮC ${line}`));
  console.log(`FAIL=${fails.length} NHẮC=${notes.length}`);
  process.exitCode = fails.length ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
