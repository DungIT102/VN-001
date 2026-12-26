/**
 * agents-lint.cjs — soát file luật (CLAUDE.md, .claude/agents, .claude/knowledge). Chỉ đọc, không cần trang thật.
 *
 *   node tools/qa/agents-lint.cjs [--root <thư mục chứa CLAUDE.md và .claude>]
 * In: FAIL <phép kiểm> <file:dòng> <chi tiết>; cuối: FAIL=n. Thoát 0 sạch · 1 có FAIL · 2 không đọc được.
 * Kiểm: script được nhắc có thật · file knowledge được nhắc có thật · mục CLAUDE.md được trỏ có thật (ở CLAUDE.md, cột "Mục" của nó, hoặc workflow.md) · trần ký tự · frontmatter đủ · "Bước 0" giống nhau.
 * KHÔNG bắt được: hai luật trái nghĩa nhau, luật lỗi thời mà câu chữ vẫn hợp lệ. Hai thứ đó phải đọc.
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '../..');
const SCRIPT_DIRS = ['tools/qa', 'tools', '.claude/hooks'];
// Trần ký tự: vượt thì rút gọn hoặc tách, không nâng số cho qua.
const CAPS = { 'CLAUDE.md': 10500, 'task-planner.md': 14500, 'lead-session.md': 7000, 'theme-lead.md': 19000, 'lessons.md': 30000 };
const DEFAULT_CAP = 18000;
const REQUIRED_KEYS = ['name', 'description', 'tools', 'model', 'effort'];
const STEP_ZERO = /## Bước 0[\s\S]*?"Đầu vào: đủ" trong báo cáo/;
const NO_STEP_ZERO = ['theme-lead.md'];

const rootFlag = process.argv.indexOf('--root');
const root = rootFlag > 0 ? path.resolve(process.argv[rootFlag + 1] || '.') : REPO;
const fails = [];
const fail = (check, where, detail) => fails.push(`FAIL ${check} ${where} ${detail}`);

function loadDocs() {
  const list = ['CLAUDE.md'];
  for (const dir of ['.claude/agents', '.claude/knowledge', '.claude/knowledge/rules'].filter((name) => fs.existsSync(path.join(root, name)))) {
    for (const name of fs.readdirSync(path.join(root, dir))) if (name.endsWith('.md')) list.push(`${dir}/${name}`);
  }
  return list.map((file) => ({ file, name: path.basename(file), text: fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n') }));
}

function checkReferences({ file, text }) {
  text.split('\n').forEach((line, index) => {
    const where = `${file}:${index + 1}`;
    for (const [ref] of line.matchAll(/[\w.<>*/-]+\.(?:cjs|mjs)\b/g)) {
      if (/[<>*]/.test(ref)) continue;
      const base = path.basename(ref);
      if (!SCRIPT_DIRS.some((dir) => fs.existsSync(path.join(REPO, dir, base)))) fail('script', where, `${ref} không tồn tại`);
    }
    for (const [, name] of line.matchAll(/\.claude\/knowledge\/((?:rules\/)?[\w-]+\.md)/g)) {
      if (!fs.existsSync(path.join(root, '.claude/knowledge', name))) fail('knowledge', where, `${name} không tồn tại`);
    }
  });
}

// Sections moved out of CLAUDE.md stay reachable through the "Mục" column of its section 2, or in workflow.md
function loadSections() {
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const claude = read('CLAUDE.md');
  const headings = [claude, read('.claude/knowledge/workflow.md')].flatMap((text) => [...text.matchAll(/^#{2,3} (\d+(?:\.\d+)?)/gm)]);
  const table = [...claude.matchAll(/^\| `[\w-]+\.md` \| ([^|]+)\|/gm)].flatMap(([, cell]) => [...cell.matchAll(/\b(\d+(?:\.\d+)?)\b/g)]);
  return new Set([...headings, ...table].map(([, number]) => number));
}

function checkSections({ file, text }, sections) {
  text.split('\n').forEach((line, index) => {
    for (const [, number] of line.matchAll(/CLAUDE\.md`?,? \(?(?:§|mục )?(\d{1,2}(?:\.\d+)?)(?!\d|\.\d)/g)) {
      if (!sections.has(number)) fail('muc', `${file}:${index + 1}`, `CLAUDE.md mục ${number} không còn`);
    }
  });
}

function checkSize({ file, name, text }) {
  const cap = CAPS[name] || DEFAULT_CAP;
  if (text.length > cap) fail('size', file, `${text.length} ký tự > trần ${cap}`);
}

function checkFrontmatter({ file, name, text }) {
  const front = (text.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  for (const key of REQUIRED_KEYS) if (!new RegExp(`^${key}: *\\S`, 'm').test(front)) fail('frontmatter', file, `thiếu ${key}`);
  const declared = (front.match(/^name: *(\S+)/m) || [])[1];
  if (declared && `${declared}.md` !== name) fail('frontmatter', file, `name "${declared}" khác tên file`);
}

function checkStepZero(agents) {
  const groups = new Map();
  for (const { file, name, text } of agents) {
    if (NO_STEP_ZERO.includes(name)) continue;
    const block = (text.match(STEP_ZERO) || [])[0];
    if (!block) fail('buoc0', file, 'thiếu mục Bước 0');
    else groups.set(block, [...(groups.get(block) || []), file]);
  }
  const [, ...others] = [...groups.values()].sort((a, b) => b.length - a.length);
  for (const file of others.flat()) fail('buoc0', file, 'khác bản của đa số agent');
}

try {
  const docs = loadDocs();
  const agents = docs.filter(({ file }) => file.startsWith('.claude/agents/'));
  const sections = loadSections();
  docs.forEach((doc) => { checkReferences(doc); checkSections(doc, sections); checkSize(doc); });
  agents.forEach(checkFrontmatter);
  checkStepZero(agents);
  fails.forEach((line) => console.log(line));
  console.log(`Đã soát ${docs.length} file. FAIL=${fails.length}`);
  process.exitCode = fails.length ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
