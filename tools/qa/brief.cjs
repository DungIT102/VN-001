/**
 * brief.cjs — gói việc cho MỘT agent: chỉ luật, bài học và phần task mà việc này chạm tới. Dùng thật từ 2026-12-26.
 * Chỉ đọc file (trừ --out). Không cần trang thật.
 *
 *   node tools/qa/brief.cjs <id> [--task 03-04] --agent <tên> [--files a,b] [--out <file>]
 *   node tools/qa/brief.cjs - --agent <tên> --files a,b        việc không có file task: chỉ in luật và bài học
 *   node tools/qa/brief.cjs check      mọi đoạn luật đã được xếp lớp, đúng một lần (FAIL=0 mới đạt)
 *   node tools/qa/brief.cjs table      bảng "luật cũ → lớp mới" dạng Markdown, kèm số ký tự
 *   node tools/qa/brief.cjs audit      chạy thử trên mọi docs/tasks: đọc được bao nhiêu, dòng quyết định nào kẹt ở Lịch sử
 *   node tools/qa/brief.cjs selftest   đầu vào hỏng phải bị báo
 * Thoát: 0 xong · 1 check, selftest trượt · 2 thiếu dữ kiện (task nhiều phần mà không nêu --task, không thấy file được sửa).
 * Không đoán: thiếu gì thì dừng và nói thiếu gì, vì một gói sót luật nguy hiểm hơn không có gói.
 * Bảng lớp ở brief-map.cjs. Bộ lọc AC theo người kiểm chỉ chạy khi đọc được cột "Ai"/"Người kiểm"; không đọc được thì giữ cả dòng.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const MAP = require('./brief-map.cjs');

const ROOT = path.resolve(__dirname, '../..');
const LESSONS = '.claude/knowledge/lessons.md';
const RULES_DIR = '.claude/knowledge/rules/';
const THEME_PATH = /(?:sections|blocks|snippets|assets|layout|locales|config|templates)\/[\w.-]+\.\w+/g;
const HISTORY = /Lịch sử/;
const DECISION = /chốt|quyết định|trần CSS|sửa AC|AC [^.]*(đổi|sửa|thay)/i;
const CODE_AGENTS = /(builder|reviewer|refactor|planner|engineer)$/;

const TEST_AGENTS = /(auditor|qa)$/;
const DRAFT_AGENTS = /(builder|refactor|engineer)$/;
// Rules for running side by side (docs/plans/stream-dispatch.md): kept here once, so no agent file repeats them
const STREAM_RULES = [
  { when: () => true, text: '- Chỉ sửa file có trong lời giao. Cần file khác: dừng phần đó, làm phần còn lại, ghi tên file và lý do ở đầu báo cáo.' },
  { when: (agent) => TEST_AGENTS.test(agent) || DRAFT_AGENTS.test(agent), text: '- Trang thật (9239, 9242, theme editor): chỉ khi lời giao ghi tên luồng. Viết xong script và thử trên trang tĩnh rồi mới `node tools/qa/streams.cjs turn <tên luồng>`; đo xong, gặp lỗi cần sửa code, hoặc bắt đầu đọc code và viết báo cáo thì `pause <tên luồng>` ngay. BẬN thì làm phần khác, không vòng chờ.' },
  { when: (agent) => DRAFT_AGENTS.test(agent), text: '- Mặc định sửa ở thư mục nháp lead ghi trong lời giao, thử trên trang tĩnh. Sửa file theme ở thư mục chính chỉ khi lời giao ghi rõ.' },
  { when: () => true, text: '- Lead đang đo Lighthouse (`streams.cjs list` có ĐANG-ĐO): không mở trình duyệt, không chạy lệnh nặng.' },
  { when: () => true, text: '- Ba dòng cuối báo cáo: **File đã sửa:** … · **Còn cần trang thật:** có (việc gì) hoặc không · **Mở khóa:** việc nào làm tiếp được.' },
];

class Missing extends Error {}
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

/* ---------- Cắt Markdown ---------- */
/** [{ head, level, body }]; không coi "#" trong khối ``` là tiêu đề. */
function sections(text) {
  const list = [{ head: '(đầu file)', level: 0, body: '' }];
  let fenced = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    const heading = !fenced && line.match(/^(#{1,4}) /);
    if (heading) list.push({ head: line, level: heading[1].length, body: '' });
    else list[list.length - 1].body += `${line}\n`;
  }
  return list;
}

/** Đoạn = dòng sát lề và phần thụt vào của nó; bảng và khối ``` là một đoạn. */
function units(body) {
  const list = [];
  let fenced = false;
  let previous = '';
  for (const line of body.split('\n')) {
    const joins = fenced || line === '' || /^\s/.test(line) || (line.startsWith('|') && previous.startsWith('|'));
    if (line.startsWith('```')) fenced = !fenced;
    if (joins && list.length) list[list.length - 1] += `\n${line}`;
    else if (line) list.push(line);
    previous = line;
  }
  return list.map((unit) => unit.trimEnd());
}

/* ---------- Bảng lớp ---------- */
const asList = (layer) => (Array.isArray(layer) ? layer : [layer]);
const matchesTitle = (section, title) => (title.endsWith('\n') ? section.head === title.trimEnd() : section.head.startsWith(title));

/** Trả { rules: [{ source, head, text, layers, note }], problems: [] } */
function classify(source, text, entries) {
  const problems = [];
  const rules = [];
  const known = new Set([...Object.keys(MAP.MODULES), 'core', 'lead', 'gone']);
  for (const entry of entries) {
    for (const layer of [entry.layer, ...Object.values(entry.units)].flatMap(asList)) if (!known.has(layer)) problems.push(`${source}: lớp lạ "${layer}"`);
  }
  const used = new Map();
  for (const section of sections(text)) {
    const found = entries.filter((entry) => matchesTitle(section, entry.title));
    const parts = units(section.body);
    if (found.length !== 1) { if (parts.length) problems.push(`${source}: "${section.head.slice(0, 60)}" khớp ${found.length} dòng trong bảng lớp`); continue; }
    const [entry] = found;
    used.set(entry, (used.get(entry) || 0) + 1);
    const starts = Object.keys(entry.units);
    for (const start of starts) if (parts.filter((part) => part.startsWith(start)).length !== 1) problems.push(`${source}: "${start}" không khớp đúng một đoạn ở "${entry.title.trim()}"`);
    for (const part of parts) {
      const start = starts.find((candidate) => part.startsWith(candidate));
      rules.push({ source, head: section.head, text: part, layers: asList(start ? entry.units[start] : entry.layer), note: start ? '' : entry.note });
    }
  }
  for (const entry of entries) if (!used.has(entry)) problems.push(`${source}: bảng lớp có "${entry.title.trim()}" nhưng file không có`);
  return { rules, problems };
}

function loadRules() {
  const all = Object.entries(MAP.SOURCES).map(([source, entries]) => classify(source, read(source), entries));
  const unlisted = fs.readdirSync(path.join(ROOT, RULES_DIR)).filter((name) => name.endsWith('.md') && !MAP.SOURCES[RULES_DIR + name]);
  const problems = [...all.flatMap((item) => item.problems), ...unlisted.map((name) => `${RULES_DIR}${name}: chưa có trong bảng lớp`)];
  return { rules: all.flatMap(({ rules }) => rules), problems };
}

/* ---------- Đọc task ---------- */
const taskLabel = ({ head }) => (head.match(/Task\.([\w-]+)/) || [])[1];

function pickSections(text, label) {
  const parts = sections(text);
  const history = parts.filter(({ head }) => HISTORY.test(head));
  const live = parts.filter((part) => !history.includes(part));
  const labels = live.map(taskLabel).filter(Boolean);
  if (label && !labels.includes(label)) throw new Missing(`không có Task.${label}; file có: ${labels.join(', ') || 'không chia task'}`);
  if (!label && labels.length > 1) throw new Missing(`file có nhiều task, thêm --task: ${labels.join(', ')}`);
  const chosen = live.filter((part) => !taskLabel(part) || !label || taskLabel(part) === label);
  return { chosen, history };
}

/** File được sửa: đường dẫn trong đoạn hoặc mục có chữ "File"; "locale" không kèm đường dẫn thì lấy hai file mặc định. */
function editableFiles(chosen, given, optional = false) {
  const named = new Map();
  const add = (file, isNew) => named.set(file, { path: file, isNew: isNew || !fs.existsSync(path.join(ROOT, file)) });
  given.forEach((file) => add(file, false));
  if (!given.length) {
    for (const { head, body } of chosen) {
      let listFollows = false; // "**File được phép sửa**" đứng một mình: danh sách nằm ở các đoạn "-" hoặc bảng ngay sau
      for (const unit of units(body)) {
        const opens = /^[-|*\s]*\**File/.test(unit);
        listFollows = opens || (listFollows && /^[-|]/.test(unit));
        if (!/File/.test(head) && !listFollows) continue;
        for (const [file] of unit.matchAll(THEME_PATH)) add(file, false);
        if (/locale/.test(unit)) ['locales/en.default.json', 'locales/en.default.schema.json'].forEach((file) => add(file, false));
      }
    }
  }
  if (!named.size && !optional) throw new Missing('không thấy file được sửa trong task; thêm --files a,b');
  return [...named.values()];
}

/** Bảng AC: agent kiểm chỉ nhận dòng của mình. Trả { text, dropped }. */
function filterCriteria(text, agent) {
  if (/builder$|^refactor$|planner$/.test(agent)) return { text, dropped: [] };
  const codes = new Map([...text.matchAll(/\b([A-Z]{2})\s*=?\s+([a-z0-9]+(?:-[a-z0-9]+)+)/g)].map(([, code, name]) => [name, code]));
  let column = -1; // đếm từ phải: ô tiêu chuẩn có thể chứa dấu "|" trong code
  const dropped = [];
  const kept = text.split('\n').filter((line) => {
    if (!line.startsWith('|')) { column = -1; return true; }
    const cells = line.split('|').map((cell) => cell.trim());
    const header = cells.findIndex((cell) => /^(Ai|Người kiểm)$/.test(cell));
    if (header > 0) { column = cells.length - header; return true; }
    if (column < 0 || /^\|[\s|:-]+$/.test(line)) return true;
    const who = cells[cells.length - column] || '';
    const readable = [...codes.values()].some((code) => who.includes(code)) || /[a-z0-9]+-[a-z]+/.test(who);
    const mine = who.includes(agent) || (codes.has(agent) && who.includes(codes.get(agent)));
    if (!readable || mine) return true;
    dropped.push(line);
    return false;
  });
  return { text: kept.join('\n'), dropped };
}

/* ---------- Bài học ---------- */
function lessonRows(text, files) {
  const ids = new Set();
  for (const line of text.split('\n')) if (/^\*\*Bài học/.test(line)) for (const [id] of line.matchAll(/\b[A-Z]\d{1,2}\b/g)) ids.add(id);
  const existing = files.filter(({ isNew }) => !isNew).map((file) => file.path);
  if (existing.length) {
    const run = spawnSync(process.execPath, [path.join(__dirname, 'lessons-check.cjs'), 'for', ...existing], { cwd: ROOT, encoding: 'utf8' });
    if (run.status !== 0) throw new Missing(`lessons-check hỏng: ${(run.stderr || run.stdout).trim().slice(0, 200)}`);
    for (const [, id] of run.stdout.matchAll(/^\s+([A-Z]\d{1,2})\s{2}/gm)) ids.add(id);
  }
  return read(LESSONS).split('\n').filter((line) => ids.has((line.match(/^\| ([A-Z]\d{1,2}) \|/) || [])[1]));
}

/* ---------- Dựng gói ---------- */
function modulesFor(ctx) {
  const role = MAP.ROLES[ctx.agent] || [];
  const names = Object.keys(MAP.MODULES);
  const hit = names.filter((name) => MAP.MODULES[name].when(ctx));
  return { on: hit.filter((name) => role.includes(name)), outside: hit.filter((name) => !role.includes(name)) };
}

function build({ id, task, agent, files: given }) {
  if (!MAP.ROLES[agent]) throw new Missing(`--agent phải là một trong: ${Object.keys(MAP.ROLES).join(', ')}`);
  const adHoc = id === '-';
  const file = !adHoc && [`docs/tasks/${id}.md`, `docs/plans/${id}.md`].find((name) => fs.existsSync(path.join(ROOT, name)));
  if (!file && !adHoc) throw new Missing(`không có docs/tasks/${id}.md lẫn docs/plans/${id}.md`);
  const { chosen, history } = adHoc ? { chosen: [], history: [] } : pickSections(read(file), task);
  const raw = chosen.map(({ head, body }) => `${head === '(đầu file)' ? '' : `${head}\n`}${body}`).join('');
  const files = editableFiles(chosen, given, !CODE_AGENTS.test(agent)); // agent kiểm không sửa file nên task có thể không ghi
  // Không có chữ của task để dò từ khóa thì nạp rộng: thừa luật rẻ hơn sót luật.
  const { on, outside } = modulesFor({ id, agent, files, text: adHoc ? 'setting ảnh link' : raw });
  const { rules, problems } = loadRules();
  if (problems.length) throw new Missing(`bảng lớp hỏng, chạy "brief.cjs check": ${problems[0]}`);
  // Đoạn còn nằm ở CLAUDE.md hay file agent thì agent đã tự nạp: chỉ in đoạn đã tách.
  const picked = rules.filter(({ source, layers }) => source.startsWith(RULES_DIR) && (MAP.ONLY_FOR[source] || agent) === agent && layers.some((layer) => on.includes(layer)));
  const criteria = filterCriteria(raw, agent);
  const decisions = history.flatMap(({ body }) => units(body)).filter((unit) => DECISION.test(unit));
  const lessons = CODE_AGENTS.test(agent) || on.includes('test') ? lessonRows(raw, files) : [];
  return { id, task, agent, file, files, on, outside, picked, criteria, decisions, lessons, rules };
}

function print(pack) {
  const out = [`# Gói việc: ${pack.id}${pack.task ? ` Task.${pack.task}` : ''} · ${pack.agent}`, `Nguồn: ${pack.file ? `\`${pack.file}\`` : 'lời giao của lead (không có file task)'}. Luật luôn áp dụng nằm ở \`CLAUDE.md\`.`, ''];
  out.push('## 1. Luật theo loại việc');
  for (const name of pack.on) {
    const list = pack.picked.filter(({ layers }) => layers.find((layer) => pack.on.includes(layer)) === name);
    if (!list.length) continue;
    out.push('', `### ${MAP.MODULES[name].title}`, list.map(({ text }) => text).join('\n'));
  }
  if (!pack.picked.length) out.push('', 'Vai này không có nhóm luật riêng: dùng `CLAUDE.md`, file agent và lời giao.');
  out.push('', '## 2. Bài học đã trả giá', ...(pack.lessons.length ? ['| ID | Chuyện đã xảy ra | Vì sao lọt | Luật | Cách rà |', '|---|---|---|---|---|', ...pack.lessons] : ['Không có bài khớp.']));
  if (pack.decisions.length) out.push('', '## 3. Quyết định còn nằm ở Lịch sử (THẮNG AC bên dưới khi khác nhau; lead cần sửa vào AC)', ...pack.decisions);
  out.push('', '## 4. Task', pack.criteria.text.trim() || 'AC nằm trong lời giao của lead.', '', '## 5. Không nạp');
  out.push(`Nhóm khớp nhưng thuộc vai khác: ${pack.outside.map((name) => MAP.MODULES[name].title).join(', ') || 'không'}.`);
  if (pack.criteria.dropped.length) out.push("", "AC của người kiểm khác (chỉ để hiểu khi AC của bạn nhắc tới, KHÔNG kiểm):", ...pack.criteria.dropped, "");
  out.push('Thấy việc chạm tới phần không có luật ở đây: DỪNG và ghi `HỎI LEAD`.');
  out.push('', '## 6. Chạy cùng luồng khác', ...STREAM_RULES.filter(({ when }) => when(pack.agent)).map(({ text }) => text));
  return `${out.join('\n')}\n`;
}

const size = (list) => list.reduce((sum, { text }) => sum + text.length + 1, 0);
const inLayer = (rules, source, name) => rules.filter((rule) => rule.source === source && rule.layers.includes(name));

function measure(pack, text) {
  const now = read('CLAUDE.md').length + (pack.file ? read(pack.file).length : 0);
  const split = new Set(pack.picked.flatMap(({ layers }) => layers));
  return `ĐO ${pack.id}${pack.task ? ` Task.${pack.task}` : ''} ${pack.agent}: CLAUDE.md + cả file task ${now} ký tự; CLAUDE.md + gói ${read('CLAUDE.md').length + text.length} (gói ${text.length}) | nhóm đã tách: ${pack.on.filter((name) => split.has(name)).join(', ') || '-'} | còn ở CLAUDE.md: ${pack.on.filter((name) => !split.has(name)).join(', ') || '-'}`;
}

/* ---------- Lệnh phụ ---------- */
function check() {
  const { problems } = loadRules();
  const agents = fs.readdirSync(path.join(ROOT, '.claude/agents')).filter((name) => name.endsWith('.md')).map((name) => name.slice(0, -3));
  // theme-lead đọc thẳng rules/lead.md, không nhận gói
  agents.filter((name) => name !== 'theme-lead' && !MAP.ROLES[name]).forEach((name) => problems.push(`vai ${name} chưa khai ở ROLES (brief-map.cjs)`));
  problems.forEach((problem) => console.log(`FAIL ${problem}`));
  console.log(`FAIL=${problems.length}`);
  return problems.length ? 1 : 0;
}

function table() {
  const { rules } = loadRules();
  for (const source of Object.keys(MAP.SOURCES)) {
    console.log(`\n### ${source}\n\n| Mục | Đoạn | Lớp mới | Ký tự | Ghi chú |\n|---|---|---|---|---|`);
    const groups = new Map();
    for (const rule of rules.filter((item) => item.source === source)) {
      const key = `${rule.head}\u0000${rule.layers}`;
      groups.set(key, [...(groups.get(key) || []), rule]);
    }
    for (const list of groups.values()) {
      const head = list[0].head.replace(/^#+ /, '').replace(/ \(.*$/, '').slice(0, 60).replace(/\|/g, '\\|');
      console.log(`| ${head} | ${list.length} | ${list[0].layers.join(' + ')} | ${size(list)} | ${list[0].note} |`);
    }
    const layers = ['core', ...Object.keys(MAP.MODULES), 'lead', 'gone'];
    console.log(`\nTổng: ${layers.map((name) => [name, size(inLayer(rules, source, name))]).filter(([, n]) => n).map(([name, n]) => `${name} ${n}`).join(' · ')}`);
  }
  return 0;
}

function audit() {
  const result = { ok: 0, needTask: 0, noFiles: 0, other: [] };
  const stuck = [];
  for (const name of fs.readdirSync(path.join(ROOT, 'docs/tasks')).filter((file) => file.endsWith('.md') && !file.startsWith('_'))) {
    const id = name.slice(0, -3);
    const text = read(`docs/tasks/${name}`);
    const labels = [...new Set(sections(text).filter(({ head }) => !HISTORY.test(head)).map(taskLabel).filter(Boolean))];
    for (const task of labels.length > 1 ? labels : [undefined]) {
      try {
        const pack = build({ id, task, agent: 'code-reviewer', files: [] });
        print(pack);
        result.ok += 1;
        if (pack.decisions.length && task === labels[labels.length > 1 ? 0 : -1]) stuck.push(`${id} (${pack.decisions.length})`);
      } catch (error) {
        if (!(error instanceof Missing)) throw error;
        if (/không thấy file/.test(error.message)) result.noFiles += 1;
        else result.other.push(`${id} ${task || ''}: ${error.message}`);
      }
    }
  }
  console.log(`Dựng được ${result.ok} gói · không thấy file được sửa ${result.noFiles} · lỗi khác ${result.other.length}`);
  result.other.forEach((line) => console.log('  ' + line));
  console.log(`Có quyết định kẹt ở Lịch sử: ${stuck.length} file: ${stuck.join(', ')}`);
  return 0;
}

function selftest() {
  const good = '# A\nx\n## 1. B\n- một\n- hai\n';
  const entries = (extra = {}) => [{ title: '# A', layer: 'core', note: '', units: {} }, { title: '## 1. ', layer: 'css', note: '', units: {}, ...extra }];
  const table2 = '**Ai:** CR code-reviewer; FN functional-qa\n|ID|Đạt khi|Ai|\n|-|-|-|\n|N1|a|FN|\n|R1|b|CR|\n|X1|c|?|';
  const throws = (action) => { try { action(); return false; } catch (error) { return error instanceof Missing; } };
  const cases = {
    'bảng đúng: 0 lỗi': classify('t', good, entries()).problems.length === 0,
    'mục mới chưa khai: báo': classify('t', `${good}## 2. C\nmới\n`, entries()).problems.length === 1,
    'mục đã bị xóa khỏi file: báo': classify('t', '# A\nx\n', entries()).problems.length === 1,
    'đoạn ghi đè không khớp: báo': classify('t', good, entries({ units: { '- ba': 'js' } })).problems.length === 1,
    'lớp gõ sai: báo': classify('t', good, entries({ layer: 'cs' })).problems.length === 1,
    'không mất đoạn nào': classify('t', good, entries()).rules.length === 3,
    '# trong khối code không phải tiêu đề': sections('a\n```\n# b\n```\n').length === 1,
    'nhiều task mà không nêu: dừng': throws(() => pickSections('### Task.01\na\n### Task.02\nb\n')),
    'task không có: dừng': throws(() => pickSections('### Task.01\na\n', '09')),
    'task khác không lọt vào': !pickSections('### Task.01\na\n### Task.02\nb\n', '01').chosen.some(({ body }) => body.includes('b')),
    'không có file được sửa: dừng': throws(() => editableFiles([{ head: '## 1', body: 'chữ\n' }], [])),
    'danh sách file ở đoạn sau vẫn đọc được': editableFiles([{ head: '## 1', body: '**File được phép sửa**\n- `sections/x.liquid`\n\nchữ `blocks/y.liquid`\n' }], []).map((file) => file.path).join() === 'sections/x.liquid',
    'agent kiểm không cần file được sửa': editableFiles([{ head: '## 1', body: 'chữ\n' }], [], true).length === 0,
    'lọc AC: bỏ dòng người khác, giữ dòng không đọc được': (({ text, dropped }) => dropped.length === 1 && dropped[0].includes("|N1|") && text.includes('|R1|') && text.includes('|X1|'))(filterCriteria(table2, 'code-reviewer')),
    'luật chạy song song: agent kiểm có lượt trang thật, doc-writer thì không': STREAM_RULES.filter(({ when }) => when('a11y-auditor')).length === 4 && STREAM_RULES.filter(({ when }) => when('doc-writer')).length === 3,
    'luật chạy song song: builder có thêm thư mục nháp': STREAM_RULES.filter(({ when }) => when('css-builder')).length === 5,
    'builder nhận đủ AC': filterCriteria(table2, 'css-builder').dropped.length === 0,
  };
  const wrong = Object.entries(cases).filter(([, passed]) => !passed);
  Object.entries(cases).forEach(([name, passed]) => console.log(`${passed ? 'ĐÚNG' : 'SAI '} ${name}`));
  console.log(`SAI ${wrong.length}`);
  return wrong.length ? 1 : 0;
}

/* ---------- Dòng lệnh ---------- */
function parse(args) {
  const options = { files: [] };
  for (let i = 0; i < args.length; i += 1) {
    if (!args[i].startsWith('--')) { options.id = args[i]; continue; }
    const key = args[i].slice(2);
    if (!['task', 'agent', 'files', 'out'].includes(key) || !args[i + 1]) throw new Missing(`tham số sai: ${args[i]}`);
    i += 1;
    options[key] = key === 'files' ? args[i].split(',').filter(Boolean) : args[i];
  }
  return options;
}

function main() {
  const [first, ...rest] = process.argv.slice(2);
  const commands = { check, table, audit, selftest };
  if (commands[first]) return commands[first]();
  if (!first) throw new Missing('cách dùng: xem đầu file brief.cjs');
  const options = parse([first, ...rest]);
  const pack = build(options);
  const text = print(pack);
  if (options.out) fs.writeFileSync(path.resolve(options.out), text);
  else process.stdout.write(text);
  console.error(measure(pack, text));
  return 0;
}

try { process.exitCode = main(); } catch (error) {
  if (!(error instanceof Missing)) throw error;
  console.error(`DỪNG: ${error.message}`);
  process.exitCode = 2;
}
