// streams.cjs: sổ đăng ký luồng của theme-lead. Từ chối luồng trùng file, và chỉ cho MỘT luồng gửi request lên Shopify.
// Chạy (từ gốc repo), TRƯỚC mỗi lần giao agent:
//   node tools/qa/streams.cjs claim <tên> --dir main|draft|none [--size S|S+|M|L] [--files a.liquid,locales/] [--reads b.js] [--shopify] [--browser|--measure]
//   node tools/qa/streams.cjs release <tên> [--done]   khi agent trả về; --done: việc đã XONG, xóa luôn hàng của nó khỏi Hàng đợi
//                                               (không có --done thì hàng còn nguyên và next đưa lại việc đó)
//   node tools/qa/streams.cjs pause <tên>       nhường lượt trang thật (đang sửa code, phân tích), vẫn giữ file
//   node tools/qa/streams.cjs turn <tên>        xin lượt trang thật; thoát 1 = người khác đang dùng
//   node tools/qa/streams.cjs list
//   node tools/qa/streams.cjs next              việc trong Hàng đợi giao được NGAY, và lý do việc chưa giao được. release tự chạy lệnh này.
// Trần MAX_STREAMS luồng cùng lúc, tính cả luồng đang pause (người dùng nâng lên 5 tối 2026-12-27, trước đó 3).
// Hàng đợi: bảng có tiêu đề "| Việc | Cỡ | Sửa | Đọc | Trang thật | Chờ việc | Chờ người dùng |" trong docs/queue.md, thứ tự là ưu tiên.
//   Việc: tên trong dấu backtick, dùng đúng tên đó khi claim. Trang thật: không, có, đo. "-" là không có. Chưa biết sửa file nào thì ghi "chưa tra".
//   Việc được chờ coi là xong khi tên đó không còn trong bảng và không còn đang chạy.
// Dở dang: bảng "| Xong code, chưa thử cửa hàng | Còn thiếu |" cùng file, mỗi việc một hàng. next in số việc; từ MAX_UNTESTED việc
//   thì không giao việc code MỚI (người dùng "Đồng ý" 2026-12-28); sửa lỗi của chính các việc đó, rà, đo, ghép, tài liệu vẫn chạy.
// --git: commit hoặc merge, mỗi lúc một luồng.
// --files: file được sửa (thư mục thì kết thúc bằng "/"). --reads: file phải đứng yên trong lúc đọc hoặc rà.
// So theo đường dẫn, KHÔNG phân biệt thư mục chính hay nháp: sửa hai bản của một file cũng là xung đột khi ghép.
// --size: cỡ việc (workflow.md 12.2), BẮT BUỘC khi --files có file theme. S và M bị từ chối nếu có file dùng chung (12.5 mục 1b):
//   lỗi đã tái hiện được thì S+, còn lại là L. locales/ không tính, vì sửa chữ là cỡ S.
// --shopify: mở trang cửa hàng, Playwright/Lighthouse/curl qua 9239, 9242, theme editor, upload-probe, bật lại theme dev.
// Sửa file theme ở thư mục chính tự tính là --shopify: theme dev tải file lên ngay khi lưu.
// --browser: mở trình duyệt, kể cả trang tĩnh (--shopify tự tính là có). Nhiều luồng --browser chạy cùng nhau được.
// --measure: đo Lighthouse, LCP, TBT, CLS: cần máy rảnh, nên không chạy cùng BẤT KỲ luồng nào mở trình duyệt.
// pause nhả cả lượt trang thật lẫn trình duyệt; turn xin lại đúng thứ đã khai lúc claim (không khai gì: xin trang thật).
// Tự thử: node tools/qa/streams.cjs selftest
// Thoát 0 = được giao, 1 = xung đột (in luồng và file trùng), 2 = gọi sai.
const fs = require('fs');
const path = require('path');

const STATE = process.env.STREAMS_STATE || path.join(__dirname, '.state', 'streams.json');
const THEME_FILE = /^(assets|blocks|config|layout|locales|sections|snippets|templates)\//;
// Same list as workflow.md 12.5 item 1b, without locales/
const SHARED_FILES = ['layout/theme.liquid', 'config/settings_schema.json', 'assets/base.css', ...['css-variables', 'text-style-presets', 'icon', 'overlay-dialog', 'button', 'safe-rich-text', 'product-card', 'carousel'].map((name) => `snippets/${name}.liquid`)];
const SIZES = ['S', 'S+', 'M', 'L'];
const MAX_STREAMS = 5;
const QUEUE = process.env.STREAMS_QUEUE || path.join(__dirname, '../../docs/queue.md');
const QUEUE_HEADER = '| Việc | Cỡ | Sửa | Đọc | Trang thật | Chờ việc | Chờ người dùng |';
const UNTESTED_HEADER = '| Xong code, chưa thử cửa hàng | Còn thiếu |';
const MAX_UNTESTED = 3;
const LOCK_WAIT_MS = 5000;
const LOCK_STALE_MS = 30000;

const fail = (code, text) => { console.error(text); process.exit(code); };
const load = () => (fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {});
const save = (streams) => {
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(streams, null, 2));
};
// Two commands at once would each write back their own copy and lose the other's stream
function lock() {
  const file = `${STATE}.lock`;
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      fs.closeSync(fs.openSync(file, 'wx'));
      process.on('exit', () => fs.rmSync(file, { force: true }));
      return;
    } catch (error) {
      // Windows reports EPERM while another process is deleting the lock
      if (!['EEXIST', 'EPERM'].includes(error.code)) throw error;
    }
    const age = fs.existsSync(file) ? Date.now() - (fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? Date.now()) : 0;
    if (age > LOCK_STALE_MS) fs.rmSync(file, { force: true });
    if (Date.now() > deadline) fail(1, 'Sổ đăng ký đang bị lệnh khác giữ quá 5 giây: chạy lại');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
  }
}
const overlaps = (a, b) => a === b || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
const shared = (left, right) => left.filter((a) => right.some((b) => overlaps(a, b)));

// Empty string = the size fits the files
function sizeProblem({ size, files }) {
  if (size && !SIZES.includes(size)) return `--size phải là ${SIZES.join(', ')}`;
  if (!files.some((file) => THEME_FILE.test(file))) return '';
  if (!size) return 'Sửa file theme thì cần --size S|S+|M|L (workflow.md 12.2)';
  const found = shared(SHARED_FILES, files);
  return found.length && ['S', 'M'].includes(size) ? `Cỡ ${size} không được sửa file dùng chung (${found.join(', ')}): lỗi đã tái hiện được thì S+, còn lại là L` : '';
}

function parse(args) {
  const stream = { dir: '', size: '', files: [], reads: [], shopify: false, browser: '', git: false };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === '--shopify') { stream.shopify = true; continue; }
    if (flag === '--browser') { stream.browser = stream.browser || 'use'; continue; }
    if (flag === '--git') { stream.git = true; continue; }
    if (flag === '--measure') { stream.browser = 'measure'; continue; }
    if (!['--dir', '--size', '--files', '--reads'].includes(flag)) fail(2, `Không hiểu tham số: ${flag}`);
    const value = args[++i];
    if (!value || value.startsWith('--')) fail(2, `Thiếu giá trị cho ${flag}`);
    if (flag === '--dir' || flag === '--size') stream[flag.slice(2)] = value;
    else stream[flag.slice(2)] = value.split(',').map((f) => f.trim().replace(/\\/g, '/').replace(/^\.\//, '')).filter(Boolean);
  }
  if (!['main', 'draft', 'none'].includes(stream.dir)) fail(2, 'Cần --dir main|draft|none');
  if (stream.files.length && stream.dir === 'none') fail(2, 'Có --files thì --dir phải là main hoặc draft');
  const problem = sizeProblem(stream);
  if (problem) fail(2, problem);
  if (stream.dir === 'main' && stream.files.some((f) => THEME_FILE.test(f))) stream.shopify = true;
  if (stream.shopify && !stream.browser) stream.browser = 'use';
  stream.wants = { shopify: stream.shopify, browser: stream.browser };
  return stream;
}

// Measuring needs a quiet machine: it shares with nobody who has a browser open
const disturbs = (a, b) => Boolean(a.browser && b.browser) && (a.browser === 'measure' || b.browser === 'measure');

function conflicts(next, streams) {
  const found = [];
  for (const [name, other] of Object.entries(streams)) {
    const files = [...new Set([...shared(next.files, [...other.files, ...other.reads]), ...shared(next.reads, other.files)])];
    if (files.length) found.push(`trùng file với "${name}": ${files.join(', ')}`);
    if (next.shopify && other.shopify) found.push(`"${name}" đang giữ lượt gọi Shopify`);
    if (next.git && other.git) found.push(`"${name}" đang commit hoặc merge`);
    if (disturbs(next, other)) found.push(`"${name}" ${other.browser === 'measure' ? 'đang đo, máy phải rảnh' : 'đang mở trình duyệt, chưa đo được'}`);
  }
  return found;
}

const isFull = (streams) => Object.keys(streams).length >= MAX_STREAMS;

function parseQueue(content) {
  const lines = content.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === QUEUE_HEADER);
  if (start < 0) return null;
  const rows = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith('|')) break;
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    const [task, size, files, reads, site, after, user] = cells;
    const names = (cell = '') => (cell === '-' ? [] : cell.replace(/`/g, '').split(',').map((item) => item.trim()).filter(Boolean));
    const name = (task.match(/`([^`]+)`/) || [])[1];
    const isValid = cells.length === 7 && name && ['không', 'có', 'đo'].includes(site);
    rows.push({
      name: name || task, size, user: user === '-' ? '' : user, after: names(after), files: names(files), reads: names(reads),
      problem: isValid ? (/chưa tra/i.test(files + reads) ? 'chưa tra file sửa, file đọc' : '') : 'hàng sai khuôn (7 cột, tên trong backtick, trang thật: không, có, đo)',
      shopify: site !== 'không', browser: { 'có': 'use', 'đo': 'measure' }[site] || '', git: size === 'git',
    });
  }
  return rows;
}

// null = the task has no row
function removeRow(content, name) {
  const lines = content.split('\n');
  const start = lines.findIndex((line) => line.trim() === QUEUE_HEADER);
  if (start < 0) return null;
  for (let i = start + 2; i < lines.length && lines[i].startsWith('|'); i += 1) {
    if ((lines[i].split('|')[1].match(/`([^`]+)`/) || [])[1] === name) return lines.toSpliced(i, 1).join('\n');
  }
  return null;
}

// null = no such table
function countUntested(content) {
  const lines = content.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === UNTESTED_HEADER);
  if (start < 0) return null;
  const rows = lines.slice(start + 2);
  const end = rows.findIndex((line) => !line.startsWith('|'));
  return end < 0 ? rows.length : end;
}

// Picked tasks count as running, so the list never offers two that clash
function planNext(rows, streams) {
  const taken = { ...streams };
  const ready = [];
  const waiting = [];
  const open = new Set([...rows.map((row) => row.name), ...Object.keys(streams)]);
  for (const row of rows) {
    if (streams[row.name]) continue;
    const reasons = [];
    if (row.problem) reasons.push(row.problem);
    if (row.user) reasons.push(`chờ người dùng: ${row.user}`);
    const pending = row.after.filter((name) => open.has(name));
    if (pending.length) reasons.push(`chờ việc ${pending.join(', ')}`);
    if (!reasons.length) reasons.push(...conflicts(row, taken));
    if (!reasons.length && isFull(taken)) reasons.push(`đã đủ ${MAX_STREAMS} luồng`);
    if (reasons.length) { waiting.push({ row, reasons }); continue; }
    ready.push(row);
    taken[row.name] = row;
  }
  return { ready, waiting };
}

function printNext(streams) {
  const content = fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, 'utf8') : '';
  const rows = parseQueue(content);
  if (!rows) { console.log(`KHÔNG đọc được Hàng đợi: thiếu bảng "${QUEUE_HEADER}"`); return; }
  const { ready, waiting } = planNext(rows, streams);
  console.log(`GIAO ĐƯỢC NGAY (${ready.length}), đang chạy ${Object.keys(streams).length}/${MAX_STREAMS}:`);
  for (const row of ready) console.log(`  ${row.name}${label(row)} cỡ ${row.size}, sửa: ${row.files.join(', ') || '-'}`);
  console.log(`CHƯA (${waiting.length}):`);
  for (const { row, reasons } of waiting) console.log(`  ${row.name}: ${reasons.join('; ')}`);
  const untested = countUntested(content);
  if (untested === null) console.log(`KHÔNG đọc được việc dở dang: thiếu bảng "${UNTESTED_HEADER}"`);
  else console.log(`DỞ DANG ${untested}/${MAX_UNTESTED}${untested >= MAX_UNTESTED ? ': KHÔNG giao việc code mới; ghép và thử trên cửa hàng trước' : ''}`);
}

const label = (s) => `${s.shopify ? ' SHOPIFY' : ''}${s.browser === 'measure' ? ' ĐANG-ĐO' : s.browser ? ' TRÌNH-DUYỆT' : ''}`;

function selftest() {
  const base = { files: [], reads: [], shopify: false, browser: '', git: false };
  const row = (name, more) => ({ ...base, name, size: 'M', user: '', after: [], problem: '', ...more });
  const offered = (rows, streams = {}) => planNext(rows, streams).ready.map((item) => item.name).join();
  const table = (...rows) => parseQueue([QUEUE_HEADER, '|---|---|---|---|---|---|---|', ...rows, ''].join('\n'));
  const count = (a, b) => conflicts({ ...base, ...a }, { x: { ...base, ...b } }).length;
  const cases = {
    'hai trang tĩnh: chạy cùng được': count({ browser: 'use' }, { browser: 'use' }) === 0,
    'đang đo thì không mở trình duyệt': count({ browser: 'use' }, { browser: 'measure' }) === 1,
    'đang mở trình duyệt thì không đo': count({ browser: 'measure' }, { browser: 'use' }) === 1,
    'đang đo vẫn viết code được': count({ files: ['assets/a.js'] }, { browser: 'measure' }) === 0,
    'hai luồng Shopify: chặn': count({ shopify: true, browser: 'use' }, { shopify: true, browser: 'use' }) === 1,
    'trùng file: chặn': count({ files: ['locales/'] }, { files: ['locales/en.json'] }) === 1,
    'luồng ghi trước khi có khóa trình duyệt': count({ browser: 'measure' }, { browser: undefined }) === 0,
    '--shopify tự tính là mở trình duyệt': parse(['--dir', 'none', '--shopify']).browser === 'use',
    'file theme ở thư mục chính tự tính là Shopify': parse(['--dir', 'main', '--size', 'L', '--files', 'assets/a.js']).shopify === true,
    'S với file dùng chung: từ chối': sizeProblem({ size: 'S', files: ['snippets/button.liquid'] }) !== '',
    'M với cả thư mục snippets: từ chối': sizeProblem({ size: 'M', files: ['snippets/'] }) !== '',
    'S+ và L với file dùng chung: nhận': ['S+', 'L'].every((size) => sizeProblem({ size, files: ['snippets/button.liquid'] }) === ''),
    'S với file riêng và locales: nhận': sizeProblem({ size: 'S', files: ['sections/a.liquid', 'locales/en.json'] }) === '',
    'file theme mà không khai cỡ: từ chối': sizeProblem({ size: '', files: ['sections/a.liquid'] }) !== '',
    'hai luồng commit: chặn': count({ git: true }, { git: true }) === 1,
    'đang có 2 luồng thì nhận': isFull({ a: base, b: base }) === false,
    'đủ MAX_STREAMS luồng thì từ chối': isFull(Object.fromEntries(Array.from({ length: MAX_STREAMS }, (_, i) => [i, base]))) === true,
    'next: hai việc không trùng thì đưa ra cả hai': offered([row('a', { files: ['x'] }), row('b', { files: ['y'] })]) === 'a,b',
    'next: hai việc trùng file thì chỉ đưa việc trước': offered([row('a', { files: ['x'] }), row('b', { files: ['x'] })]) === 'a',
    'next: trùng file với luồng đang chạy': offered([row('a', { files: ['x'] })], { z: { ...base, files: ['x'] } }) === '',
    'next: chờ việc còn trong hàng đợi': offered([row('a', { user: 'duyệt' }), row('b', { after: ['a'] })]) === '',
    'next: chờ việc đang chạy': offered([row('b', { after: ['z'] })], { z: base }) === '',
    'next: việc được chờ đã xong': offered([row('b', { after: ['z'] })]) === 'b',
    'next: chờ người dùng': offered([row('a', { user: 'duyệt' })]) === '',
    'next: không đưa quá số chỗ trống': offered(Array.from({ length: MAX_STREAMS + 1 }, (_, i) => row('r' + i)), { z: base }).split(',').length === MAX_STREAMS - 1,
    'next: hai việc trang thật thì chỉ một': offered([row('a', { shopify: true, browser: 'use' }), row('b', { shopify: true, browser: 'use' })]) === 'a',
    'bảng: đọc đủ cột': JSON.stringify(table('| `a` ghi chú | S | `x.md`, y.md | - | đo | b | - |')[0]) === JSON.stringify({ name: 'a', size: 'S', user: '', after: ['b'], files: ['x.md', 'y.md'], reads: [], problem: '', shopify: true, browser: 'measure', git: false }),
    'bảng: thiếu cột thì báo sai khuôn': table('| `a` | S | x | không |')[0].problem !== '',
    'bảng: chưa tra file thì không giao': offered(table('| `a` | S | chưa tra | - | không | - | - |')) === '',
    '--done: xóa đúng hàng, việc chờ nó mở ra': offered(parseQueue(removeRow([QUEUE_HEADER, '|---|', '| `a` | S | x | - | không | - | - |', '| `b` | S | y | - | không | a | - |', ''].join('\n'), 'a'))) === 'b',
    '--done: tên chỉ có ở cột khác thì không xóa': removeRow([QUEUE_HEADER, '|---|', '| `b` | S | y | - | không | `a` | - |', ''].join('\n'), 'a') === null,
    'dở dang: đếm đúng số hàng': countUntested(['x', UNTESTED_HEADER, '|---|---|', '| A | b |', '| C | d |', '', '| ngoài | bảng |'].join('\n')) === 2,
    'dở dang: thiếu bảng thì trả null': countUntested('x') === null,
    'không có bảng thì trả null': parseQueue('| khác |') === null,
    'chỉ docs thì không cần cỡ': sizeProblem({ size: '', files: ['docs/a.md'] }) === '',
  };
  const wrong = Object.values(cases).filter((passed) => !passed).length;
  Object.entries(cases).forEach(([title, passed]) => console.log(`${passed ? 'ĐÚNG' : 'SAI '} ${title}`));
  console.log(`SAI ${wrong}`);
  process.exit(wrong ? 1 : 0);
}

const [, , command, name, ...rest] = process.argv;
if (command === 'selftest') selftest();
if (['claim', 'release', 'pause', 'turn'].includes(command)) lock();
const streams = load();
if (command === 'list') {
  for (const [id, s] of Object.entries(streams)) console.log(`${id} [${s.dir}]${label(s)} từ ${s.since}\n  sửa: ${s.files.join(', ') || '-'}\n  đọc: ${s.reads.join(', ') || '-'}`);
  console.log(`tổng=${Object.keys(streams).length}/${MAX_STREAMS} shopify=${Object.values(streams).filter((s) => s.shopify).length}`);
} else if (command === 'claim' && name) {
  if (streams[name]) fail(1, `XUNG ĐỘT: "${name}" đã đăng ký từ ${streams[name].since}`);
  if (isFull(streams)) fail(1, `ĐỦ ${MAX_STREAMS} LUỒNG, KHÔNG giao "${name}": ${Object.keys(streams).join(', ')}`);
  const next = parse(rest);
  const found = conflicts(next, streams);
  if (found.length) fail(1, `XUNG ĐỘT, KHÔNG giao "${name}":\n  ${found.join('\n  ')}`);
  save({ ...streams, [name]: { ...next, since: new Date().toLocaleString('sv-SE') } });
  console.log(`ĐƯỢC GIAO "${name}"${label(next)}`);
  if (next.size === 'S+') console.log('  Cỡ S+: không cần task-planner, nhưng BẮT BUỘC code-reviewer (rà đủ) và a11y-auditor.');
  if (!next.browser) console.log('  Có mở trình duyệt thì trả rồi đăng ký lại kèm --browser; có đo Lighthouse, LCP, CLS thì --measure.');
} else if (command === 'release' && name) {
  if (!streams[name]) fail(1, `Không có luồng "${name}"`);
  if (rest.some((flag) => flag !== '--done')) fail(2, 'release chỉ nhận --done');
  delete streams[name];
  save(streams);
  console.log(`ĐÃ TRẢ "${name}"`);
  if (rest.includes('--done')) {
    const left = fs.existsSync(QUEUE) ? removeRow(fs.readFileSync(QUEUE, 'utf8'), name) : null;
    if (left === null) console.log(`  Không thấy hàng "${name}" trong Hàng đợi: không xóa gì`);
    else fs.writeFileSync(QUEUE, left);
  }
  printNext(streams);
} else if (command === 'next') {
  printNext(streams);
} else if ((command === 'pause' || command === 'turn') && name) {
  if (!streams[name]) fail(1, `Không có luồng "${name}"`);
  const wants = streams[name].wants?.browser ? streams[name].wants : { shopify: true, browser: 'use' };
  const active = command === 'turn' ? wants : { shopify: false, browser: '' };
  const others = Object.fromEntries(Object.entries(streams).filter(([id]) => id !== name));
  const busy = conflicts({ files: [], reads: [], ...active }, others);
  if (busy.length) fail(1, `BẬN: ${busy.join('; ')}. Làm phần không cần trình duyệt, xin lại sau.`);
  Object.assign(streams[name], active);
  streams[name].turnChanged = new Date().toLocaleString('sv-SE');
  save(streams);
  console.log(command === 'turn' ? `TỚI LƯỢT "${name}"` : `ĐÃ NHƯỜNG "${name}"`);
} else fail(2, 'Lệnh: claim <tên> … | release <tên> [--done] | pause <tên> | turn <tên> | list | next');
