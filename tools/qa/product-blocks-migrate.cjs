/*
 * PRD-30 (product-blocks): chuyển dữ liệu section main-product trong templates/product*.json
 * từ bốn khối static (info, picker, buy-buttons, description) sang tám khối kéo được.
 * Quy tắc: docs/tasks/product-blocks.md mục 4. Không dùng mạng, không cần gói ngoài.
 *
 *   node tools/qa/product-blocks-migrate.cjs                          chỉ in thay đổi dự kiến
 *   node tools/qa/product-blocks-migrate.cjs --write                  ghi file
 *   node tools/qa/product-blocks-migrate.cjs --verify <bản sao gốc>   so file đã chuyển với bản sao
 *
 *   --root <thư mục chứa templates/>   mặc định gốc repo
 *   <bản sao gốc>                      thư mục chứa thẳng product*.json, hoặc chứa templates/
 *
 * Mã thoát: 0 đạt · 1 có FAIL, hoặc dữ liệu lạ (khi đó không file nào bị ghi) · 2 sai tham số.
 * Tắt theme dev trước khi --write vào theme thật: trình soạn thảo có thể ghi đè ngược.
 */
const fs = require('fs');
const path = require('path');

const SECTION_TYPE = 'main-product';
const INFO = { id: 'info', type: '_product-info' };

/** Năm khối thay _product-info. toggle: setting cũ bật tắt phần đó; settings: setting chép sang. */
const INFO_PARTS = [
  { id: 'vendor', type: '_product-vendor', toggle: 'show_vendor', settings: [] },
  { id: 'badges', type: '_product-badges', toggle: 'show_badges', settings: [] },
  { id: 'title', type: '_product-title', toggle: null, settings: [] },
  { id: 'price', type: '_product-price', toggle: null, settings: ['show_tax_note'] },
  { id: 'stock', type: '_product-stock', toggle: 'show_stock', settings: ['stock_full_at'] },
];

/** Ba khối giữ nguyên file, chỉ thôi static. Id mới chỉ dùng chữ, số, gạch dưới. */
const KEPT_BLOCKS = [
  { oldId: 'picker', id: 'picker', type: '_product-variant-picker' },
  { oldId: 'buy-buttons', id: 'buy_buttons', type: '_product-buy-buttons' },
  { oldId: 'description', id: 'description', type: '_product-description' },
];

const TARGET_BLOCKS = [...INFO_PARTS, ...KEPT_BLOCKS];
const INFO_PART_TYPES = INFO_PARTS.map((part) => part.type);
const KEPT_TYPES = KEPT_BLOCKS.map((kept) => kept.type);
const KNOWN_INFO_SETTINGS = INFO_PARTS.flatMap((part) => [part.toggle, ...part.settings]).filter(Boolean);
const KNOWN_INFO_FIELDS = ['type', 'name', 'static', 'disabled', 'settings', 'blocks', 'block_order'];

// ---------- Đọc và ghi file ----------

/** Bỏ khoảng trắng và cách viết (\/, \u00e0, 1.0) để chỉ còn nội dung. */
function contentTokens(json) {
  return json.replace(/"(?:[^"\\]|\\.)*"|\s+|(\d)\.0+(?![\d.eE])/g, (token, digit) => {
    if (digit) return digit;
    return token.startsWith('"') ? JSON.stringify(JSON.parse(token)) : '';
  });
}

/** Tách file thành chú thích đầu, dữ liệu, phần cuối; nhớ kiểu xuống dòng và thụt lề. */
function parseTemplate(text) {
  const header = text.match(/^(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*)*/)[0];
  const footer = text.slice(header.length).match(/\s*$/)[0];
  const body = text.slice(header.length, text.length - footer.length);
  const indent = body.match(/^\{\r?\n([ \t]+)/);
  return {
    header,
    footer,
    body,
    data: JSON.parse(body),
    eol: body.includes('\r\n') ? '\r\n' : '\n',
    indent: indent ? indent[1] : '  ',
  };
}

function formatBody(template, data) {
  return JSON.stringify(data, null, template.indent).replace(/\n/g, template.eol);
}

function readText(file) {
  const bytes = fs.readFileSync(file);
  const text = bytes.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(bytes)) throw new Error('file không phải UTF-8 hợp lệ');
  return text;
}

function listTemplates(dir) {
  return fs.readdirSync(dir).filter((name) => /^product(\..+)?\.json$/.test(name)).sort();
}

// ---------- Nhận dạng section ----------

function mainSections(data) {
  return Object.entries(data.sections || {}).filter(([, section]) => section.type === SECTION_TYPE);
}

const isOldBlock = (block) => block.type === INFO.type || (KEPT_TYPES.includes(block.type) && block.static === true);
const isNewBlock = (block) => INFO_PART_TYPES.includes(block.type) || (KEPT_TYPES.includes(block.type) && !block.static);

/**
 * 'old' phải chuyển; 'new' đã chuyển. Đã chuyển thì không thêm lại khối vắng mặt: merchant có thể đã xóa.
 * Section không có khối nào trong tám loại là 'old': bản cũ in đủ bốn khối static theo mặc định.
 */
function sectionState(section) {
  const blocks = Object.values(section.blocks || {});
  const hasNew = blocks.some(isNewBlock);
  if (hasNew && blocks.some(isOldBlock)) throw new Error('section lẫn khối cũ (static) và khối mới');
  return hasNew ? 'new' : 'old';
}

/** Dừng khi gặp dữ liệu mà quy tắc chuyển sẽ làm mất. */
function assertConvertible(section) {
  const oldIds = { [INFO.type]: INFO.id };
  KEPT_BLOCKS.forEach((kept) => { oldIds[kept.type] = kept.oldId; });
  for (const [id, block] of Object.entries(section.blocks || {})) {
    if (!isOldBlock(block)) continue;
    if (id !== oldIds[block.type]) throw new Error(`khối ${block.type} có id lạ "${id}"`);
    if ((section.block_order || []).includes(id)) throw new Error(`khối static "${id}" nằm trong block_order`);
  }
  const info = oldBlock(section, INFO.id, INFO.type);
  const unknown = [
    ...Object.keys(info).filter((key) => !KNOWN_INFO_FIELDS.includes(key)),
    ...Object.keys(info.settings || {}).filter((key) => !KNOWN_INFO_SETTINGS.includes(key)),
    ...Object.keys(info.blocks || {}),
  ];
  if (unknown.length) throw new Error(`khối info có dữ liệu không biết chuyển: ${unknown.join(', ')}`);
}

/** Khối vắng mặt đang hiện theo mặc định, nên coi như có với setting trống. */
function oldBlock(section, id, type) {
  const block = (section.blocks || {})[id];
  return block && block.type === type ? block : { type, settings: {} };
}

// ---------- Chuyển ----------

function buildInfoPart(info, part) {
  const oldSettings = info.settings || {};
  const block = { type: part.type };
  if (info.disabled === true || oldSettings[part.toggle] === false) block.disabled = true;
  block.settings = {};
  for (const key of part.settings) {
    if (key in oldSettings) block.settings[key] = oldSettings[key];
  }
  return block;
}

function buildKept(section, kept) {
  const block = { ...oldBlock(section, kept.oldId, kept.type) };
  delete block.static;
  return block;
}

function uniqueId(id, taken) {
  let candidate = id;
  for (let suffix = 2; taken.has(candidate); suffix += 1) candidate = `${id}_${suffix}`;
  taken.add(candidate);
  return candidate;
}

function migrateSection(section) {
  assertConvertible(section);
  const info = oldBlock(section, INFO.id, INFO.type);
  const extras = Object.entries(section.blocks || {}).filter(([, block]) => !isOldBlock(block));
  const oldOrder = section.block_order || [];
  const taken = new Set([...extras.map(([id]) => id), ...oldOrder]);
  const added = TARGET_BLOCKS.map((target) => [
    uniqueId(target.id, taken),
    target.oldId ? buildKept(section, target) : buildInfoPart(info, target),
  ]);
  return {
    ...section,
    blocks: Object.fromEntries([...added, ...extras]),
    block_order: [...added.map(([id]) => id), ...oldOrder],
  };
}

function describeChange(sectionId, before, after) {
  const label = (id) => {
    const block = after.blocks[id];
    return block && block.disabled ? `${id} (ẩn)` : id;
  };
  const statics = [INFO.id, ...KEPT_BLOCKS.map((kept) => kept.oldId)]
    .map((id) => ((before.blocks || {})[id] ? id : `${id} (vắng mặt)`));
  const lines = [
    `  [${sectionId}] cũ : static ${statics.join(', ')} | block_order ${(before.block_order || []).join(', ') || '(trống)'}`,
    `  [${sectionId}] mới: ${after.block_order.map(label).join(', ')}`,
  ];
  const infoName = oldBlock(before, INFO.id, INFO.type).name;
  if (infoName) lines.push(`  [${sectionId}] LƯU Ý: bỏ tên "${infoName}" của khối info (một tên không chia được cho năm khối)`);
  return lines;
}

/** Trả về nội dung mới của một file (bằng bản cũ nếu không có gì để chuyển). */
function migrateText(text) {
  const template = parseTemplate(text);
  if (contentTokens(template.body) !== contentTokens(JSON.stringify(template.data))) {
    throw new Error('JSON không giữ nguyên được khi đọc rồi ghi (khóa trùng, khóa là số, số quá lớn)');
  }
  const lines = [];
  const sections = { ...template.data.sections };
  for (const [id, section] of mainSections(template.data)) {
    if (sectionState(section) === 'new') continue;
    sections[id] = migrateSection(section);
    lines.push(...describeChange(id, section, sections[id]));
  }
  if (!lines.length) return { text, lines };
  if (formatBody(template, template.data) !== template.body) {
    lines.push('  LƯU Ý: file gốc không theo định dạng chuẩn, sẽ được thụt lề lại (giá trị không đổi)');
  }
  const body = formatBody(template, { ...template.data, sections });
  return { text: template.header + body + template.footer, lines };
}

// ---------- Kiểm (viết tách khỏi phần chuyển để không cùng sai một chỗ) ----------

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

/** Mọi thứ ngoài blocks và block_order của main-product: section khác, order, setting của main. */
function outsideBlocks(data) {
  const sections = Object.entries(data.sections || {}).map(([id, section]) => {
    if (section.type !== SECTION_TYPE) return [id, section];
    const { blocks, block_order, ...rest } = section;
    return [id, rest];
  });
  return { ...data, sections };
}

function verifyInfoPart(info, part, block) {
  const oldSettings = info.settings || {};
  const failures = [];
  const expectedSettings = part.settings.filter((key) => key in oldSettings).map((key) => [key, oldSettings[key]]);
  const shouldHide = info.disabled === true || (part.toggle !== null && oldSettings[part.toggle] === false);
  if (!same(Object.entries(block.settings || {}), expectedSettings)) failures.push(`setting của ${part.id} khác bản gốc`);
  if ((block.disabled === true) !== shouldHide) failures.push(`${part.id} ẩn/hiện khác bản gốc`);
  const strayFields = Object.keys(block).filter((key) => !['type', 'disabled', 'settings'].includes(key));
  if (strayFields.length) failures.push(`${part.id} có trường lạ: ${strayFields.join(', ')}`);
  return failures;
}

function verifyKept(before, kept, block) {
  const { static: wasStatic, ...expected } = oldBlock(before, kept.oldId, kept.type);
  return same(block, expected) ? [] : [`khối ${kept.id} khác bản gốc`];
}

function verifySection(before, after) {
  if (sectionState(before) === 'new') return same(before, after) ? [] : ['section đã chuyển từ trước mà vẫn bị đổi'];
  if (sectionState(after) === 'old') return ['section chưa được chuyển'];
  const failures = [];
  const oldOrder = before.block_order || [];
  const newOrder = after.block_order || [];
  const extras = Object.entries(before.blocks || {}).filter(([, block]) => !isOldBlock(block));
  const headIds = newOrder.slice(0, TARGET_BLOCKS.length);
  if (!same(newOrder.slice(TARGET_BLOCKS.length), oldOrder)) failures.push('thứ tự cũ không phải là đuôi của thứ tự mới');
  if (new Set(newOrder).size !== newOrder.length) failures.push('block_order có id trùng');
  if (!same(Object.entries(after.blocks).filter(([id]) => !headIds.includes(id)), extras)) {
    failures.push('khối phụ hoặc media khác bản gốc');
  }
  const info = oldBlock(before, INFO.id, INFO.type);
  TARGET_BLOCKS.forEach((target, index) => {
    const block = after.blocks[headIds[index]];
    if (!block || block.type !== target.type) failures.push(`vị trí ${index + 1} không phải ${target.type}`);
    else failures.push(...(target.oldId ? verifyKept(before, target, block) : verifyInfoPart(info, target, block)));
  });
  return failures;
}

/** So nội dung một file trước và sau; trả về danh sách lỗi. */
function verifyText(beforeText, afterText) {
  const before = parseTemplate(beforeText);
  const after = parseTemplate(afterText);
  const sections = mainSections(before.data);
  if (sections.every(([, section]) => sectionState(section) === 'new')) {
    return beforeText === afterText ? [] : ['file không cần chuyển mà vẫn bị đổi'];
  }
  const failures = [];
  if (before.header !== after.header) failures.push('chú thích đầu file khác bản gốc');
  if (before.footer !== after.footer) failures.push('ký tự cuối file khác bản gốc');
  if (after.body !== formatBody(before, after.data)) failures.push('xuống dòng, thụt lề hoặc cách viết ký tự khác bản gốc');
  if (!same(outsideBlocks(before.data), outsideBlocks(after.data))) {
    failures.push('section khác, order hoặc setting của main khác bản gốc');
  }
  for (const [id, section] of sections) {
    const converted = (after.data.sections || {})[id];
    const problems = converted ? verifySection(section, converted) : ['mất section'];
    failures.push(...problems.map((problem) => `[${id}] ${problem}`));
  }
  return failures;
}

// ---------- Lệnh ----------

/** Tính và tự kiểm mọi file trước, chỉ ghi khi tất cả đều ổn: không để theme ở trạng thái chuyển dở. */
function runMigrate(templatesDir, shouldWrite) {
  const changes = [];
  let failCount = 0;
  const names = listTemplates(templatesDir);
  for (const name of names) {
    try {
      const before = readText(path.join(templatesDir, name));
      const { text, lines } = migrateText(before);
      const failures = verifyText(before, text);
      if (failures.length) throw new Error(`tự kiểm hỏng: ${failures.join('; ')}`);
      if (text !== before) changes.push({ name, text });
      console.log([`${text === before ? 'GIỮ ' : 'ĐỔI '} ${name}`, ...lines].join('\n'));
    } catch (error) {
      failCount += 1;
      console.log(`FAIL ${name}: ${error.message}`);
    }
  }
  const canWrite = shouldWrite && failCount === 0;
  if (canWrite) changes.forEach(({ name, text }) => fs.writeFileSync(path.join(templatesDir, name), text));
  console.log(`\nfile=${names.length} đổi=${changes.length} đã ghi=${canWrite ? changes.length : 0} FAIL=${failCount}`);
  if (shouldWrite && !canWrite) console.log('Không ghi file nào vì còn FAIL.');
  return names.length > 0 && failCount === 0;
}

function verifyFile(templatesDir, backupDir, name) {
  try {
    const after = readText(path.join(templatesDir, name));
    if (fs.existsSync(path.join(backupDir, name))) return verifyText(readText(path.join(backupDir, name)), after);
    const isOld = mainSections(parseTemplate(after).data).some(([, section]) => sectionState(section) === 'old');
    return isOld ? ['không có trong bản sao và chưa được chuyển'] : [];
  } catch (error) {
    return [error.code === 'ENOENT' ? 'có trong bản sao nhưng đã mất' : error.message];
  }
}

function runVerify(templatesDir, backupDir) {
  const backupNames = listTemplates(backupDir);
  const names = [...new Set([...backupNames, ...listTemplates(templatesDir)])].sort();
  let failCount = 0;
  for (const name of names) {
    const failures = verifyFile(templatesDir, backupDir, name);
    failCount += failures.length;
    const note = backupNames.includes(name) ? '' : ' (file mới, không có trong bản sao)';
    console.log(failures.length ? failures.map((failure) => `FAIL ${name}: ${failure}`).join('\n') : `PASS ${name}${note}`);
  }
  // Bản sao rỗng thì không chứng minh được gì
  if (!backupNames.length) {
    failCount += 1;
    console.log('FAIL bản sao không có file product*.json nào');
  }
  console.log(`\nfile=${names.length} FAIL=${failCount}`);
  return failCount === 0;
}

function parseArgs(argv) {
  const options = { root: path.resolve(__dirname, '..', '..'), write: false, verify: null };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === '--write') {
      options.write = true;
      continue;
    }
    const value = argv[index + 1];
    if (!['--root', '--verify'].includes(flag)) throw new Error(`tham số lạ: ${flag}`);
    if (!value || value.startsWith('--')) throw new Error(`${flag} cần một thư mục`);
    options[flag.slice(2)] = path.resolve(value);
    index += 1;
  }
  if (options.write && options.verify) throw new Error('chạy --write và --verify riêng từng lần');
  return options;
}

/** Thư mục chứa product*.json: chính nó, hoặc templates/ bên trong. */
function templatesDirOf(dir) {
  const nested = path.join(dir, 'templates');
  const found = fs.existsSync(nested) ? nested : dir;
  if (!fs.existsSync(found)) throw new Error(`không có thư mục ${found}`);
  return fs.realpathSync(found);
}

function main() {
  let options;
  let templatesDir;
  let backupDir;
  try {
    options = parseArgs(process.argv.slice(2));
    templatesDir = templatesDirOf(options.root);
    backupDir = options.verify && templatesDirOf(options.verify);
    if (backupDir === templatesDir) throw new Error('--verify đang trỏ vào chính thư mục cần kiểm');
  } catch (error) {
    console.error(`LỖI: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  const passed = backupDir ? runVerify(templatesDir, backupDir) : runMigrate(templatesDir, options.write);
  process.exitCode = passed ? 0 : 1;
}

main();
