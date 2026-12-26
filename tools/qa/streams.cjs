// streams.cjs: sổ đăng ký luồng của theme-lead. Từ chối luồng trùng file, và chỉ cho MỘT luồng gửi request lên Shopify.
// Chạy (từ gốc repo), TRƯỚC mỗi lần giao agent:
//   node tools/qa/streams.cjs claim <tên> --dir main|draft|none [--files a.liquid,locales/] [--reads b.js] [--shopify] [--browser|--measure]
//   node tools/qa/streams.cjs release <tên>     khi agent trả về
//   node tools/qa/streams.cjs pause <tên>       nhường lượt trang thật (đang sửa code, phân tích), vẫn giữ file
//   node tools/qa/streams.cjs turn <tên>        xin lượt trang thật; thoát 1 = người khác đang dùng
//   node tools/qa/streams.cjs list
// --files: file được sửa (thư mục thì kết thúc bằng "/"). --reads: file phải đứng yên trong lúc đọc hoặc rà.
// So theo đường dẫn, KHÔNG phân biệt thư mục chính hay nháp: sửa hai bản của một file cũng là xung đột khi ghép.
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

const fail = (code, text) => { console.error(text); process.exit(code); };
const load = () => (fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {});
const save = (streams) => {
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(streams, null, 2));
};
const overlaps = (a, b) => a === b || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
const shared = (left, right) => left.filter((a) => right.some((b) => overlaps(a, b)));

function parse(args) {
  const stream = { dir: '', files: [], reads: [], shopify: false, browser: '' };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === '--shopify') { stream.shopify = true; continue; }
    if (flag === '--browser') { stream.browser = stream.browser || 'use'; continue; }
    if (flag === '--measure') { stream.browser = 'measure'; continue; }
    if (!['--dir', '--files', '--reads'].includes(flag)) fail(2, `Không hiểu tham số: ${flag}`);
    const value = args[++i];
    if (!value || value.startsWith('--')) fail(2, `Thiếu giá trị cho ${flag}`);
    if (flag === '--dir') stream.dir = value;
    else stream[flag.slice(2)] = value.split(',').map((f) => f.trim().replace(/\\/g, '/').replace(/^\.\//, '')).filter(Boolean);
  }
  if (!['main', 'draft', 'none'].includes(stream.dir)) fail(2, 'Cần --dir main|draft|none');
  if (stream.files.length && stream.dir === 'none') fail(2, 'Có --files thì --dir phải là main hoặc draft');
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
    if (disturbs(next, other)) found.push(`"${name}" ${other.browser === 'measure' ? 'đang đo, máy phải rảnh' : 'đang mở trình duyệt, chưa đo được'}`);
  }
  return found;
}

const label = (s) => `${s.shopify ? ' SHOPIFY' : ''}${s.browser === 'measure' ? ' ĐANG-ĐO' : s.browser ? ' TRÌNH-DUYỆT' : ''}`;

function selftest() {
  const base = { files: [], reads: [], shopify: false, browser: '' };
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
    'file theme ở thư mục chính tự tính là Shopify': parse(['--dir', 'main', '--files', 'assets/a.js']).shopify === true,
  };
  const wrong = Object.values(cases).filter((passed) => !passed).length;
  Object.entries(cases).forEach(([title, passed]) => console.log(`${passed ? 'ĐÚNG' : 'SAI '} ${title}`));
  console.log(`SAI ${wrong}`);
  process.exit(wrong ? 1 : 0);
}

const [, , command, name, ...rest] = process.argv;
if (command === 'selftest') selftest();
const streams = load();
if (command === 'list') {
  for (const [id, s] of Object.entries(streams)) console.log(`${id} [${s.dir}]${label(s)} từ ${s.since}\n  sửa: ${s.files.join(', ') || '-'}\n  đọc: ${s.reads.join(', ') || '-'}`);
  console.log(`tổng=${Object.keys(streams).length} shopify=${Object.values(streams).filter((s) => s.shopify).length}`);
} else if (command === 'claim' && name) {
  if (streams[name]) fail(1, `XUNG ĐỘT: "${name}" đã đăng ký từ ${streams[name].since}`);
  const next = parse(rest);
  const found = conflicts(next, streams);
  if (found.length) fail(1, `XUNG ĐỘT, KHÔNG giao "${name}":\n  ${found.join('\n  ')}`);
  save({ ...streams, [name]: { ...next, since: new Date().toLocaleString('sv-SE') } });
  console.log(`ĐƯỢC GIAO "${name}"${label(next)}`);
  if (!next.browser) console.log('  Có mở trình duyệt thì trả rồi đăng ký lại kèm --browser; có đo Lighthouse, LCP, CLS thì --measure.');
} else if (command === 'release' && name) {
  if (!streams[name]) fail(1, `Không có luồng "${name}"`);
  delete streams[name];
  save(streams);
  console.log(`ĐÃ TRẢ "${name}"`);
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
} else fail(2, 'Lệnh: claim <tên> … | release <tên> | pause <tên> | turn <tên> | list');
