/**
 * preflight.cjs — kiểm điều kiện TRƯỚC khi viết code và trước mỗi lượt cửa hàng (người dùng "Đồng ý" 2026-12-27, 12-28). Chỉ đọc.
 *
 * Chạy (gốc repo):
 *   node tools/qa/preflight.cjs <id>              giấy tờ của docs/tasks/<id>.md, KHÔNG gọi mạng. Chạy trước khi giao builder.
 *   node tools/qa/preflight.cjs <id|-> --live …   thêm điều kiện trên trang, gọi theme dev trên máy (tính là luồng Shopify). "-": bỏ phần giấy tờ.
 *     --view <hậu tố>[@/đường/dẫn]     template ?view= có thật (Shopify trả 200 cả khi không có); mặc định ở "/"
 *     --search "<từ khóa>=<n>"         số kết quả: 0, 12, hoặc ">12" (lặp được)
 *     --setting <id>                   theme setting khác trống trong config/settings_data.json (lặp được)
 *     --code assets/<file>             bản trên trang trùng bản trên máy (lặp được; file .liquid: xem "Bỏ qua" của theme-dev-start)
 *     --page <đường/dẫn>               trang trả 200, không phải /password (lặp được)
 *     Luôn kèm: lessons-check scan không có phát hiện mới trong file theme chưa commit.
 *   node tools/qa/preflight.cjs selftest
 * Git Bash: đặt MSYS_NO_PATHCONV=1 khi có đường dẫn. QA_BASE đổi địa chỉ (mặc định http://127.0.0.1:9239). Không dùng, không in mật khẩu.
 *
 * Giấy tờ, FAIL khi:
 *   - AC so với mốc có tên ("không kém mốc T00-P1") mà task thiếu dòng  Mốc AC-T00-P1: `đường/dẫn`  hoặc đường dẫn đó không có dữ liệu
 *   - AC đặt trần byte cho JS (bỏ 2026-12-17), Performance dưới 91, Accessibility dưới 100, LCP trên 2,5 s, CLS trên 0,1 (CLAUDE.md §1)
 *   - task sửa file trong bảng shared-fixtures.cjs mà phần trước "## Lịch sử" không nêu tên một trang thử của file đó
 *     (nêu để thử, hoặc nêu kèm lý do bỏ), hoặc trang thử trong bảng không còn file. File sửa đọc từ dòng "File:", "File được sửa:", "Sửa: … · Đọc:".
 * NHẮC: AC "không kém" mà không nêu tên mốc: phải là phép đo xen kẽ hai bản. Không thấy dòng nào ghi file sửa: tự tra bảng trang thử.
 * KHÔNG bắt được: AC thiếu, AC hiểu hai cách, mốc đo sai điều kiện. Những thứ đó phải đọc.
 * Thoát 0 sạch hoặc chỉ NHẮC · 1 có FAIL · 2 gọi sai, không đọc được.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const SHARED_FIXTURES = require('./shared-fixtures.cjs');

const ROOT = path.resolve(__dirname, '../..');
const BASE = process.env.QA_BASE || 'http://127.0.0.1:9239';
const PAGE_TIMEOUT = 45000;
const AC_ROW = /^\|\s*AC-T\w+-[NPAR]\d+/;
const LIVE_FLAGS = ['--view', '--search', '--setting', '--code', '--page'];

const number = (text) => Number(text.replace(',', '.'));

// Each rule: the first captured number, and whether it breaks CLAUDE.md §1
const THRESHOLDS = [
  { name: 'Performance dưới 91', find: /\bPerf(?:ormance)?\s*(?:≥|>=)\s*(\d{2,3})(?!\d)/g, isWrong: (value) => value < 91 },
  { name: 'Accessibility dưới 100', find: /\b(?:A11y|Accessibility)\s*(?:≥|>=|=)\s*(\d{2,3})(?!\d)/g, isWrong: (value) => value < 100 },
  { name: 'LCP trên 2,5 s', find: /\bLCP\s*(?:≤|<=|<)\s*(\d+(?:[.,]\d+)?)\s*s\b/g, isWrong: (value) => value > 2.5 },
  { name: 'CLS trên 0,1', find: /\bCLS\s*(?:≤|<=|<)\s*(\d+(?:[.,]\d+)?)/g, isWrong: (value) => value > 0.1 },
];
const JS_CAP = /(?:\bJS\b|\.js\b)[^|;.]{0,40}(?:≤|<=|\+≤)\s*[\d.,]+\s*K?B\b/;

function checkPaper(text, hasData) {
  const fails = [];
  const notes = [];
  const baselines = Object.fromEntries([...text.matchAll(/Mốc AC-(T\w+-[NPAR]\d+):\s*`([^`]+)`/g)].map((match) => [match[1], match[2]]));
  text.split(/\r?\n/).forEach((line, index) => {
    if (!AC_ROW.test(line)) return;
    const where = `dòng ${index + 1} ${line.match(/AC-T\w+-[NPAR]\d+/)[0]}`;
    const named = [...line.matchAll(/mốc (?:AC-)?(T\w+-[NPAR]\d+)/gi)].map((match) => match[1]);
    for (const code of new Set(named)) {
      if (!baselines[code]) fails.push(`${where}: thiếu mốc ${code}, task chưa có dòng "Mốc AC-${code}: \`đường/dẫn\`"`);
      else if (!hasData(baselines[code])) fails.push(`${where}: thiếu mốc ${code}, ${baselines[code]} không có dữ liệu`);
    }
    if (!named.length && /không kém/i.test(line)) notes.push(`${where}: "không kém" mà không nêu tên mốc, phải đo xen kẽ hai bản`);
    if (JS_CAP.test(line)) fails.push(`${where}: đặt trần byte JS, đã bỏ từ 2026-12-17`);
    for (const { name, find, isWrong } of THRESHOLDS) {
      for (const match of line.matchAll(find)) if (isWrong(number(match[1]))) fails.push(`${where}: ${name} (${match[0]})`);
    }
  });
  return { fails, notes };
}

// Files the task says it edits, without the "Đọc:" part of the same line
function editedFiles(text) {
  const files = new Set();
  for (const line of text.split(/\r?\n/)) {
    const list = (line.match(/^\W*(?:File(?: được sửa)?|Điều phối[^:]*:[*\s`]*Sửa)\s*:(.*)/) || [])[1];
    if (!list) continue;
    for (const [file] of list.split(/·\s*Đọc/)[0].matchAll(/\b(?:assets|blocks|layout|sections|snippets)\/[\w.-]+\.\w+/g)) files.add(file);
  }
  return [...files];
}

function checkFixtures(text, table, hasTemplate) {
  const plan = text.split(/^## Lịch sử/m)[0];
  const files = editedFiles(plan);
  const missing = {};
  const fails = [];
  for (const file of files) {
    for (const [template, situation] of Object.entries(table[file] || {})) {
      const name = template.slice(template.indexOf('.') + 1);
      if (!hasTemplate(template)) fails.push(`bảng trang thử: ${template}.json của ${file} không còn, sửa shared-fixtures.cjs`);
      if (!new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(plan)) (missing[`${template} (${situation})`] ||= []).push(file);
    }
  }
  for (const [template, users] of Object.entries(missing)) fails.push(`task chưa nêu trang thử ${template}, cần vì sửa ${users.join(', ')}: ghi ca thử hoặc lý do bỏ`);
  return { fails, notes: files.length ? [] : ['không thấy dòng ghi file sửa: tự tra tools/qa/shared-fixtures.cjs'] };
}

const hasTemplate = (template) => fs.existsSync(path.join(ROOT, 'templates', `${template}.json`));

const hasData = (file) => {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) return false;
  return fs.statSync(full).isDirectory() ? fs.readdirSync(full).length > 0 : fs.statSync(full).size > 0;
};

async function getPage(url) {
  const response = await fetch(BASE + url, { signal: AbortSignal.timeout(PAGE_TIMEOUT) });
  const text = await response.text();
  if (new URL(response.url).pathname === '/password') throw new Error('bị đẩy về /password: bật lại theme dev');
  if (response.status !== 200) throw new Error(`trả ${response.status}`);
  return text;
}

const templateOf = (html) => (html.match(/shopify-section-template--(\d+)__/) || [])[1];
const withView = (url, view) => `${url}${url.includes('?') ? '&' : '?'}view=${encodeURIComponent(view)}`;

// Every check returns '' when the condition holds, else what is missing
const LIVE = {
  async '--view'(value) {
    const [view, url = '/'] = value.split('@');
    const [plain, viewed] = [templateOf(await getPage(url)), templateOf(await getPage(withView(url, view)))];
    if (!viewed) return 'trang không có section của template nào: không kết luận được, mở xem tay';
    return viewed === plain ? `không có template "${view}": trang đang hiện template mặc định` : '';
  },
  async '--search'(value) {
    const at = value.lastIndexOf('=');
    const [terms, wanted] = [value.slice(0, at), value.slice(at + 1)];
    const limit = Number(wanted.replace('>', ''));
    if (at < 1 || !/^>?\d+$/.test(wanted)) return 'khuôn phải là "<từ khóa>=<n>" hoặc "<từ khóa>=>n"';
    const html = await getPage(`/search?q=${encodeURIComponent(terms)}`);
    const main = (html.match(/<main[\s\S]*<\/main>/) || [html])[0].replace(/<[^>]+>/g, ' ');
    const found = /No results for/i.test(main) ? 0 : Number((main.match(/(\d+)\s+results?\s+for/i) || [])[1] ?? NaN);
    if (Number.isNaN(found)) return 'không đọc được số kết quả trên trang';
    return (wanted.startsWith('>') ? found > limit : found === limit) ? '' : `có ${found} kết quả, cần ${wanted}`;
  },
  async '--setting'(id) {
    const file = fs.readFileSync(path.join(ROOT, 'config/settings_data.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, '');
    const data = JSON.parse(file);
    const current = typeof data.current === 'string' ? data.presets[data.current] : data.current;
    return [undefined, null, ''].includes(current[id]) ? 'đang trống' : '';
  },
  async '--code'(file) {
    if (!/^assets\/[\w.-]+$/.test(file)) return 'chỉ so được file trong assets/';
    const local = path.join(ROOT, file);
    if (!fs.existsSync(local)) return 'không có trên máy';
    const html = await getPage('/');
    const folder = (html.match(/(\/cdn\/shop\/t\/\d+\/assets\/)/) || [])[1];
    if (!folder) return 'không thấy đường dẫn assets trên trang';
    const served = await getPage(`${folder}${path.basename(file)}?preflight=${Date.now()}`);
    const lines = (text) => text.replace(/\r\n/g, '\n').trim();
    return lines(served) === lines(fs.readFileSync(local, 'utf8')) ? '' : 'bản trên trang KHÁC bản trên máy';
  },
  async '--page'(url) {
    await getPage(url);
    return '';
  },
};

// New findings of lessons-check in files not committed yet: known mistakes must not wait for a store run to show up
function checkLessons(scanText, statusText) {
  const dirty = new Set(statusText.split(/\r?\n/).filter(Boolean).map((line) => line.slice(3).replace(/"/g, '')));
  return scanText.split(/\r?\n/).filter((line) => dirty.has((line.match(/^[A-Z]\d+ (\S+?):\d+ /) || [])[1]));
}

function runLessons() {
  const scan = spawnSync(process.execPath, [path.join(__dirname, 'lessons-check.cjs'), 'scan'], { cwd: ROOT, encoding: 'utf8' });
  const status = spawnSync('git', ['status', '--porcelain', '-uall'], { cwd: ROOT, encoding: 'utf8' });
  if (![0, 1].includes(scan.status) || status.status !== 0) return { fails: ['lessons-check hoặc git status không chạy được'], passes: [] };
  const found = checkLessons(scan.stdout, status.stdout).map((line) => `lỗi đã biết trong file chưa commit: ${line.slice(0, 200)}`);
  return found.length ? { fails: found, passes: [] } : { fails: [], passes: ['lessons-check: file chưa commit không có phát hiện mới'] };
}

async function checkLive(args) {
  const { fails, passes } = runLessons();
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = [args[i], args[i + 1]];
    let problem;
    try {
      problem = await LIVE[flag](value);
    } catch (error) {
      problem = error.cause?.code === 'ECONNREFUSED' ? `theme dev chưa chạy ở ${BASE}` : error.message;
    }
    if (problem) fails.push(`${flag} ${value}: ${problem}`);
    else passes.push(`${flag} ${value}`);
  }
  return { fails, passes };
}

function selftest() {
  const run = (text, data = () => true) => { const { fails, notes } = checkPaper(text, data); return [fails.length, notes.length].join(); };
  const row = (body) => `|AC-T06-P1|${body}|lệnh|PA|`;
  const table = { 'snippets/a.liquid': { 'index.qa-video': 'có video' } };
  const pages = (text, exists = true) => { const { fails, notes } = checkFixtures(text, table, () => exists); return [fails.length, notes.length].join(); };
  const cases = {
    'trang thử: chưa nêu: FAIL': pages('File: `snippets/a.liquid`.') === '1,0',
    'trang thử: đã nêu: sạch': pages('**File được sửa:** `snippets/a.liquid`\nThử `qa-video`') === '0,0',
    'trang thử: chỉ nêu trang tên gần giống: FAIL': pages('File: `snippets/a.liquid`\nThử `qa-video-2`') === '1,0',
    'trang thử: chỉ nêu trong Lịch sử: FAIL': pages('File: `snippets/a.liquid`\n## Lịch sử\nqa-video') === '1,0',
    'trang thử: file chỉ đọc thì không xét': pages('**Điều phối (viết):** Sửa: `sections/b.liquid` · Đọc: `snippets/a.liquid`') === '0,0',
    'trang thử: dòng Điều phối, không còn template: 2 FAIL': pages('**Điều phối:** Sửa: `snippets/a.liquid` · Đọc: -', false) === '2,0',
    'trang thử: không có dòng ghi file: NHẮC': pages('Sửa gì đó') === '0,1',
    'mốc có tên, thiếu dòng Mốc: FAIL': run(row('LCP không kém mốc T00-P1')) === '1,0',
    'mốc có dòng nhưng thư mục trống: FAIL': run(row('không kém mốc T00-P1') + '\nMốc AC-T00-P1: `docs/perf/x`', () => false) === '1,0',
    'mốc đủ: sạch': run(row('không kém mốc T00-P1') + '\nMốc AC-T00-P1: `docs/perf/x`') === '0,0',
    'không kém bản trước: NHẮC': run(row('LCP không kém bản trước')) === '0,1',
    'trần byte JS: FAIL': run(row('JS ≤ 3 KB min')) === '1,0',
    'trần byte của một file .js: FAIL': run(row('`a.js` ≤ 1.280 B gzip')) === '1,0',
    'trần byte CSS: sạch': run(row('CSS ≤ 3 KB min')) === '0,0',
    'đo byte JS, không trần: sạch': run(row('JS: ghi số byte gzip')) === '0,0',
    'ngưỡng đúng: sạch': run(row('Perf ≥ 91, A11y = 100, LCP ≤ 2,5 s, CLS ≤ 0,1')) === '0,0',
    'ngưỡng chặt hơn: sạch': run(row('CLS ≤ 0,01, LCP < 2.0 s')) === '0,0',
    'bốn ngưỡng sai: 4 FAIL': run(row('Perf ≥ 90, A11y ≥ 95, LCP ≤ 2,85 s, CLS ≤ 0,25')) === '4,0',
    'bài học: file chưa commit thì báo, file đã commit thì không': checkLessons('L4 snippets/a.liquid:58 x\nL4 snippets/b.liquid:2 y\nmoi=2', ' M snippets/a.liquid\n?? snippets/c.liquid').length === 1,
    'ngoài bảng AC thì không xét': run('Trước đây JS ≤ 3 KB, LCP ≤ 4 s') === '0,0',
  };
  const wrong = Object.values(cases).filter((passed) => !passed).length;
  Object.entries(cases).forEach(([title, passed]) => console.log(`${passed ? 'ĐÚNG' : 'SAI '} ${title}`));
  console.log(`SAI ${wrong}`);
  process.exit(wrong ? 1 : 0);
}

const usage = (text) => { console.error(text); process.exit(2); };

(async () => {
  const [id, mode, ...rest] = process.argv.slice(2);
  if (id === 'selftest') selftest();
  if (!id || (mode && mode !== '--live')) usage('Gọi: preflight.cjs <id> | <id|-> --live [--view|--search|--setting|--code|--page <giá trị>]…');
  if (rest.length % 2 || rest.some((item, index) => index % 2 === 0 && !LIVE_FLAGS.includes(item))) usage(`--live nhận từng cặp: ${LIVE_FLAGS.join(', ')} <giá trị>`);
  if (id === '-' && !rest.length) usage('"-" thì phải có --live kèm ít nhất một điều kiện');
  const fails = [];
  if (id !== '-') {
    const file = path.join(ROOT, 'docs/tasks', `${id}.md`);
    if (!fs.existsSync(file)) usage(`Không có docs/tasks/${id}.md`);
    const text = fs.readFileSync(file, 'utf8');
    for (const { fails: found, notes } of [checkPaper(text, hasData), checkFixtures(text, SHARED_FIXTURES, hasTemplate)]) {
      notes.forEach((line) => console.log(`NHẮC ${line}`));
      fails.push(...found);
    }
  }
  const live = mode ? await checkLive(rest) : { fails: [], passes: [] };
  live.passes.forEach((line) => console.log(`ĐỦ   ${line}`));
  fails.push(...live.fails);
  fails.forEach((line) => console.log(`FAIL ${line}`));
  console.log(`FAIL=${fails.length}`);
  process.exitCode = fails.length ? 1 : 0;
})();
