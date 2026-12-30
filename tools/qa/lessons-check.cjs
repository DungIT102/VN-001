#!/usr/bin/env node
/*
 * lessons-check.cjs - máy kiểm cho .claude/knowledge/lessons.md. Không mạng; chỉ ĐỌC file, trừ --update-baseline.
 *
 * Chạy (từ gốc repo hoặc từ tools/; đường dẫn file tính từ thư mục hiện tại, không có thì từ gốc repo):
 *   node tools/qa/lessons-check.cjs for <file...>   bài nào áp dụng cho file (khối ```triggers``` mục 0b)
 *   node tools/qa/lessons-check.cjs scan            quét tĩnh toàn theme (bỏ fixture qa-*); chỉ in chi tiết
 *                                                   phát hiện MỚI, phần thuộc mốc chỉ in số tổng
 *   node tools/qa/lessons-check.cjs scan --all      in mọi phát hiện, cả phần thuộc mốc
 *   node tools/qa/lessons-check.cjs scan --update-baseline   ghi lại mốc lessons-baseline.cjs, in số thêm / bớt
 *   node tools/qa/lessons-check.cjs --self-test     mẫu lỗi phải báo, mẫu đúng phải im
 * Mốc: mỗi mục = mã bài + file + nội dung dòng (đã gộp khoảng trắng) + số lần; số dòng không tính.
 *   Mục mốc không còn khớp code chỉ in "đã hết: n", không làm trượt.
 * Mã thoát: 0 = không có phát hiện mới / in xong; 1 = scan có phát hiện mới hoặc self-test trượt;
 *   2 = script không làm được việc (file không tồn tại, 0 file, 0 dấu hiệu, không lập được bảng cách nạp,
 *       script con hỏng, mốc hỏng). Không bao giờ báo sạch khi chưa quét được gì (bài K3).
 *
 * Thêm phép quét: viết hàm (theme) -> [finding] rồi thêm một dòng vào SCANS và một cặp mẫu vào SAMPLES.
 *
 * Giới hạn (phân tích chữ, không phải parser):
 *   J1  chỉ file được thẻ <script ... asset_url> nạp KHÔNG có type="module" (kể cả khi nơi khác nạp module).
 *       Thẻ script tạo bằng JS hoặc src qua biến không được tính.
 *   J2  chú thích được tính khi nằm ở dòng trên, cùng dòng hoặc trong thân catch; không chấm nội dung
 *       chú thích. Đường lui đặt tên (.catch(noop)) và `return []` / `return false` không bị báo.
 *   J3  chỉ dòng bắt đầu ở cột 0.
 *   L1  chỉ ca chắc chắn: dấu nháy đóng thuộc tính dính tên thuộc tính qua thẻ Liquid. KHÔNG thấy: thuộc tính
 *       không nháy, giá trị in bằng {{ }} / render / echo đứng ở chỗ nối. Thuộc tính nằm TRONG một nhánh chỉ
 *       bị báo khi MỌI đường đi đều dính (hai điều kiện có thể liên quan nhau, không suy được từ chữ).
 *   L2  chỉ filter append/prepend '?...'; không thấy `{{ x.url }}?a=`. Bỏ qua gốc routes.* và chỗ có
 *       `contains '?'` trong 5 dòng phía trên.
 *   L4  chỉ khóa viết thẳng và biểu thức trên một dòng.
 *   C3  chỉ tìm trần trong CÙNG khối luật; trần đặt ở luật khác hoặc trong @media vẫn bị báo.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { findComments } = require('./stylesheet-comments.cjs');

const ROOT = path.resolve(__dirname, '../..');
const LESSONS = '.claude/knowledge/lessons.md';
const THEME_DIRS = { assets: /\.(js|css)$/, sections: /\.liquid$/, blocks: /\.liquid$/, snippets: /\.liquid$/, layout: /\.liquid$/ };
const IDS_WITHOUT_TRIGGER = ['K4'];
const EXCERPT_LENGTH = 160;
const GUARD_LINES = 5;
const BASELINE = path.join(__dirname, 'lessons-baseline.cjs');

class CheckError extends Error {}

// ---------- chung ----------

const lineAt = (text, index) => text.slice(0, index).split('\n').length;
const lineText = (text, line) => (text.split('\n')[line - 1] || '').trim();
const blank = (s) => s.replace(/[^\n]/g, ' ');
const collapseSpaces = (s) => s.trim().replace(/\s+/g, ' ');
/** Dòng chứa `index`; dòng quá dài thì cắt quanh chỗ khớp để còn thấy lỗi. */
function finding(id, file, text, index) {
  const line = lineAt(text, index);
  const raw = text.split('\n')[line - 1] || '';
  const code = raw.trim();
  const column = index - (text.lastIndexOf('\n', index - 1) + 1) - (raw.length - raw.trimStart().length);
  const from = code.length > EXCERPT_LENGTH ? Math.max(0, column - EXCERPT_LENGTH / 2) : 0;
  return { id, file, line, code: (from ? '…' : '') + code.slice(from, from + EXCERPT_LENGTH), text: collapseSpaces(raw) };
}
const filesOf = (theme, re) => [...theme.files].filter(([rel]) => re.test(rel));

function listTheme() {
  const files = new Map();
  for (const [dir, ext] of Object.entries(THEME_DIRS)) {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs).sort()) {
      if (!ext.test(name) || /^_?qa-/.test(name)) continue;
      files.set(`${dir}/${name}`, fs.readFileSync(path.join(abs, name), 'utf8').replace(/\r\n/g, '\n'));
    }
  }
  if (!files.size) throw new CheckError(`quét 0 file tại ${ROOT}`);
  return { files };
}

// ---------- bảng cách nạp JS ----------

function loadModes(theme) {
  const modes = new Map();
  const add = (name, mode) => modes.set(name, (modes.get(name) || new Set()).add(mode));
  for (const [, text] of filesOf(theme, /\.liquid$/)) {
    const source = stripLiquidBlocks(text, ['comment', 'doc', 'schema', 'stylesheet']);
    for (const tag of source.matchAll(/<script\b(?:\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|[^>])*>/g)) {
      const asset = tag[0].match(/['"]([\w.-]+\.js)['"]\s*\|\s*asset_url/);
      if (asset) add(asset[1], /type\s*=\s*["']module["']/.test(tag[0]) ? 'module' : 'classic');
    }
    for (const tag of source.matchAll(/['"]([\w.-]+\.js)['"]\s*\|\s*asset_url\s*\|\s*script_tag/g)) add(tag[1], 'classic');
  }
  if (!modes.size) throw new CheckError('không lập được bảng cách nạp JS (không thấy thẻ <script … asset_url>)');
  return modes;
}

function classicScripts(theme) {
  const modes = loadModes(theme);
  return filesOf(theme, /^assets\/.*\.js$/).filter(([rel]) => modes.get(path.basename(rel))?.has('classic'));
}

// ---------- JavaScript ----------

const REGEX_PREFIX = /(?:^|[(,=:[!&|?{};+\-*<>~^%]|\breturn|\btypeof)\s*$/;

/** Vị trí ngay sau dấu đóng của chuỗi / template / regex bắt đầu tại `from`. */
function endOfLiteral(src, from) {
  const quote = src[from];
  let inClass = false;
  for (let i = from + 1; i < src.length; i += 1) {
    if (src[i] === '\\') i += 1;
    else if (quote === '/' && src[i] === '[') inClass = true;
    else if (inClass) inClass = src[i] !== ']';
    else if (src[i] === quote) return i + 1;
    else if (src[i] === '\n' && quote !== '`') return i;
  }
  return src.length;
}

function endOfComment(src, from) {
  if (src[from + 1] === '/') return (src.indexOf('\n', from) + 1 || src.length + 1) - 1;
  const close = src.indexOf('*/', from + 2);
  return close === -1 ? src.length : close + 2;
}

/** code = mã đã xóa chú thích và ruột chuỗi (giữ nguyên vị trí); commented = các dòng có chú thích. */
function maskJs(src) {
  let code = '';
  const commented = new Set();
  for (let i = 0; i < src.length;) {
    const isComment = src[i] === '/' && (src[i + 1] === '/' || src[i + 1] === '*');
    if (isComment) {
      const end = endOfComment(src, i);
      for (let l = lineAt(src, i); l <= lineAt(src, end); l += 1) commented.add(l);
      code += blank(src.slice(i, end));
      i = end;
    } else if (/['"`]/.test(src[i]) || (src[i] === '/' && REGEX_PREFIX.test(code.slice(-12)))) {
      const end = endOfLiteral(src, i);
      code += src[i] + blank(src.slice(i + 1, end - 1)) + (end - i > 1 ? src[end - 1] : '');
      i = end;
    } else {
      code += src[i];
      i += 1;
    }
  }
  return { code, commented };
}

/** Vị trí của dấu đóng khớp với dấu mở tại `open`. */
function closingAt(code, open) {
  const pair = { '(': ')', '{': '}' }[code[open]];
  let depth = 0;
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === code[open]) depth += 1;
    else if (code[i] === pair && (depth -= 1) === 0) return i;
  }
  return code.length;
}

const isSafeImportArg = (arg, original) =>
  /^new\s+URL\s*\(/.test(arg) || (/^(['"`])\s*\1$/.test(arg.replace(/\n/g, ' ')) && !original.includes('${'));

function scanJ1(theme) {
  const found = [];
  for (const [rel, text] of classicScripts(theme)) {
    const { code } = maskJs(text);
    for (const m of code.matchAll(/(?<![\w$.])import\s*\(/g)) {
      const open = m.index + m[0].length - 1;
      const close = closingAt(code, open);
      const arg = code.slice(open + 1, close).trim();
      if (!isSafeImportArg(arg, text.slice(open + 1, close))) found.push(finding('J1', rel, text, m.index));
    }
  }
  return found;
}

const EMPTY_VALUE = String.raw`(?:null|0|undefined|\{\s*\})`;
const EMPTY_BODY = String.raw`(?:return(?:\s+${EMPTY_VALUE})?\s*;?)?`;
const SWALLOW_HANDLER = new RegExp(
  String.raw`^(?:async\s+)?(?:(?:(?:\([^()]*\)|[\w$]+)\s*=>|function\s*[\w$]*\s*\([^()]*\))\s*` +
  String.raw`(?:\{\s*${EMPTY_BODY}\s*\}|null|0|undefined|\(\s*\{\s*\}\s*\)))\s*,?$`,
);
const SWALLOW_BLOCK = new RegExp(String.raw`^${EMPTY_BODY}$`);

/** Mọi catch bỏ qua lỗi: { index, end } trong mã đã che. */
function swallowingCatches(code) {
  const found = [];
  for (const m of code.matchAll(/\bcatch\b\s*(\([^()]*\))?\s*\{|\.catch\s*\(/g)) {
    const open = m.index + m[0].length - 1;
    const end = closingAt(code, open);
    const inner = code.slice(open + 1, end).trim();
    const rule = m[0].startsWith('.') ? SWALLOW_HANDLER : SWALLOW_BLOCK;
    if (rule.test(inner)) found.push({ index: m.index, end });
  }
  return found;
}

function scanJ2(theme) {
  const found = [];
  for (const [rel, text] of filesOf(theme, /^assets\/.*\.js$/)) {
    const { code, commented } = maskJs(text);
    for (const { index, end } of swallowingCatches(code)) {
      let isExplained = false;
      for (let l = lineAt(text, index) - 1; l <= lineAt(text, end); l += 1) isExplained ||= commented.has(l);
      if (!isExplained) found.push(finding('J2', rel, text, index));
    }
  }
  return found;
}

function scanJ3(theme) {
  return classicScripts(theme).flatMap(([rel, text]) =>
    [...maskJs(text).code.matchAll(/^(?:const|let|class)\s/gm)].map((m) => finding('J3', rel, text, m.index)));
}

// ---------- Liquid ----------

function stripLiquidBlocks(text, names) {
  const re = new RegExp(String.raw`\{%-?\s*(${names.join('|')})\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}`, 'g');
  return text.replace(re, blank);
}

const OPENERS = new Set(['if', 'unless', 'for', 'case', 'tablerow']);
const MIDDLES = new Set(['else', 'elsif', 'when']);
const EMITTERS = new Set(['render', 'include', 'content_for', 'section', 'sections', 'echo', 'form', 'endform', 'layout', 'increment', 'decrement', 'cycle']);

function tokenize(source) {
  const tokens = [];
  let last = 0;
  let trimNext = false;
  const pushText = (end, trimEnd) => {
    let value = source.slice(last, end);
    let start = last;
    if (trimNext) { start += value.length - value.trimStart().length; value = value.trimStart(); }
    if (trimEnd) value = value.trimEnd();
    tokens.push({ kind: 'text', value, start });
  };
  for (const m of source.matchAll(/\{%(-?)\s*([\s\S]*?)(-?)%\}|\{\{(-?)[\s\S]*?(-?)\}\}/g)) {
    const isTag = m[2] !== undefined;
    pushText(m.index, (isTag ? m[1] : m[4]) === '-');
    const name = isTag ? (m[2].match(/^(#|\w+)/) || [''])[0] : '';
    const emits = !isTag || EMITTERS.has(name) || (name === 'liquid' && /\b(echo|render)\b/.test(m[2]));
    tokens.push({ kind: emits ? 'emit' : 'tag', name });
    trimNext = (isTag ? m[3] : m[5]) === '-';
    last = m.index + m[0].length;
  }
  pushText(source.length, false);
  return tokens;
}

/** Ghép else/end* với thẻ mở của nó. */
function linkBlocks(tokens) {
  const stack = [];
  tokens.forEach((t, i) => {
    if (t.kind !== 'tag') return;
    if (OPENERS.has(t.name) || t.name === 'capture') {
      t.middles = [];
      stack.push(i);
    } else if (stack.length && (MIDDLES.has(t.name) || t.name.startsWith('end'))) {
      const opener = tokens[stack[stack.length - 1]];
      if (MIDDLES.has(t.name)) { t.opener = stack[stack.length - 1]; opener.middles.push(i); }
      else if (t.name === `end${opener.name}`) t.opener = stack.pop();
    }
  });
}

/** before[j] = các đoạn chữ (chỉ số token) có thể được in NGAY TRƯỚC token j, tùy nhánh chạy. */
function predecessors(tokens) {
  const before = [new Set()];
  const stepOver = (j) => {
    const t = tokens[j];
    if (t.kind === 'text') return t.value ? new Set([j]) : before[j];
    if (t.kind === 'emit' || t.name === 'capture') return new Set();
    if (t.opener === undefined) return before[j];
    const opener = tokens[t.opener];
    if (MIDDLES.has(t.name) || opener.name === 'capture') return before[t.opener];
    const paths = [before[j], ...opener.middles.map((m) => before[m])];
    if (!opener.middles.some((m) => tokens[m].name === 'else')) paths.push(before[t.opener]);
    return new Set(paths.flatMap((set) => [...set]));
  };
  for (let j = 0; j < tokens.length; j += 1) before[j + 1] = stepOver(j);
  return before;
}

const ATTRIBUTE_START = /^[A-Za-z_:][\w:.-]*(?=\s|=|\/?>|$)/;

/** Với mỗi token: có nằm trong khối if/unless/for/case nào không. */
function insideBlocks(tokens) {
  let depth = 0;
  return tokens.map((t) => {
    if (t.kind === 'tag' && OPENERS.has(t.name)) depth += 1;
    else if (t.kind === 'tag' && OPENERS.has(t.name.replace(/^end/, ''))) depth -= 1;
    return depth > 0;
  });
}

/** Chỉ số các đoạn chữ kết thúc bằng dấu nháy ĐÓNG trong một thẻ HTML còn mở. */
function closedQuoteTexts(tokens) {
  const ends = new Set();
  let isInTag = false;
  tokens.forEach((t, i) => {
    if (t.kind !== 'text') return;
    const open = t.value.lastIndexOf('<');
    const close = t.value.lastIndexOf('>');
    if (open !== close) isInTag = open > close;
    if (isInTag && /["']$/.test(t.value) && !/=\s*["']$/.test(t.value)) ends.add(i);
  });
  return ends;
}

function scanL1(theme) {
  const found = [];
  for (const [rel, text] of filesOf(theme, /\.liquid$/)) {
    const source = stripLiquidBlocks(text, ['comment', 'doc', 'schema', 'stylesheet', 'javascript', 'style']);
    const tokens = tokenize(source);
    linkBlocks(tokens);
    const before = predecessors(tokens);
    const quoted = closedQuoteTexts(tokens);
    const conditional = insideBlocks(tokens);
    tokens.forEach((t, i) => {
      const isAttribute = t.kind === 'text' && ATTRIBUTE_START.test(t.value);
      if (!isAttribute) return;
      const paths = [...before[i]];
      const glued = paths.filter((j) => quoted.has(j)).length;
      // Inside a branch, a path that also skips an earlier block may be impossible: conditions can be linked
      if (glued > 0 && (!conditional[i] || glued === paths.length)) found.push(finding('L1', rel, text, t.start));
    });
  }
  return found;
}

const isGuarded = (source, index) =>
  source.slice(0, index).split('\n').slice(-GUARD_LINES).some((l) => /contains\s+['"]\?['"]/.test(l));

function scanL2(theme) {
  const found = [];
  for (const [rel, text] of filesOf(theme, /\.liquid$/)) {
    const source = stripLiquidBlocks(text, ['comment', 'doc', 'schema', 'stylesheet']);
    for (const m of source.matchAll(/\|\s*(?:append|prepend):\s*['"]\?/g)) {
      const line = source.slice(source.lastIndexOf('\n', m.index) + 1, m.index);
      const head = line.match(/.*(?:=|\{\{-?|\becho\b)\s*(['"][^'"]*['"]|[\w.[\]-]+)/)?.[1] || '';
      const isSafeHead = head.startsWith('routes.') || /^['"][^?]*['"]$/.test(head);
      if (!isSafeHead && !isGuarded(source, m.index)) found.push(finding('L2', rel, text, m.index));
    }
  }
  return found;
}

function scanL4(theme) {
  const re = /(['"])([\w.]+)\1\s*\|\s*t\b(?:(?!%\}|\}\})[^\n])*?\|\s*escape(?![_\w])/g;
  return filesOf(theme, /\.liquid$/).flatMap(([rel, text]) =>
    [...stripLiquidBlocks(text, ['comment', 'doc', 'schema', 'stylesheet']).matchAll(re)]
      .filter((m) => !m[2].endsWith('_html'))
      .map((m) => finding('L4', rel, text, m.index)));
}

function runScript(name, args) {
  const run = spawnSync(process.execPath, [path.join(__dirname, name), ...args], { cwd: ROOT, encoding: 'utf8' });
  if (run.error || run.status === null) throw new CheckError(`${name} không chạy được: ${run.error?.message}`);
  return `${run.stdout}\n${run.stderr}`;
}

function scanL3(theme) {
  const targets = filesOf(theme, /^(sections|blocks)\/.*\.liquid$/).map(([rel]) => rel);
  const out = runScript('preset-dupes.cjs', targets);
  if (!targets.length || !/^Preset trung default: \d+/m.test(out) || /JSON loi|khong co file/.test(out)) {
    throw new CheckError(`preset-dupes.cjs không cho kết quả tin được:\n${out.trim()}`);
  }
  return [...out.matchAll(/^DUP (\S+) (.+) \(default (?:(\S+) )?dong (\d+|\?)\)$/gm)].map((m) => ({
    id: 'L3',
    file: m[1],
    line: m[3] ? 0 : Number(m[4]) || 0,
    code: m[2] + (m[3] ? ` (default ở ${m[3]}:${m[4]})` : ''),
    text: collapseSpaces(m[2] + (m[3] ? ` (default ở ${m[3]})` : '')),
  }));
}

// ---------- CSS ----------

/** Các khối CSS của một file: { css, index }, giữ nguyên vị trí trong file. */
function cssBlocks(rel, text) {
  if (rel.endsWith('.css')) return [{ css: text, index: 0 }];
  if (!rel.endsWith('.liquid')) return [];
  const source = stripLiquidBlocks(text, ['comment', 'doc', 'schema']);
  const re = /(\{%-?\s*(stylesheet|style)\s*-?%\})([\s\S]*?)\{%-?\s*end\2\s*-?%\}/g;
  return [...source.matchAll(re)].map((m) => ({ css: m[3].replace(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g, blank), index: m.index + m[1].length }));
}

function withoutCssNoise(css) {
  let out = css;
  for (const { start, end } of findComments(css)) out = out.slice(0, start) + blank(out.slice(start, end)) + out.slice(end);
  return out.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, blank);
}

function eachCss(theme, re, id) {
  return [...theme.files].flatMap(([rel, text]) => cssBlocks(rel, text).flatMap(({ css, index }) => {
    const clean = withoutCssNoise(css);
    return [...clean.matchAll(re.pattern)]
      .filter((m) => re.accept(clean, m.index))
      .map((m) => finding(id, rel, text, index + m.index));
  }));
}

const scanStrayClose = (theme) => eachCss(theme, { pattern: /\*\//g, accept: () => true }, 'C2');

function scanC2(theme) {
  const out = runScript('stylesheet-comments.cjs', ['--root', ROOT]);
  if (!/^files=[1-9]\d* /m.test(out)) throw new CheckError(`stylesheet-comments.cjs không quét được file nào:\n${out.trim()}`);
  const comments = [...out.matchAll(/^(\S+)\s+cmt=([1-9]\d*)/gm)]
    .filter((m) => theme.files.has(m[1]))
    .map((m) => {
      const code = `${m[2]} chú thích trong {% stylesheet %}`;
      return { id: 'C2', file: m[1], line: 0, code, text: code };
    });
  return [...comments, ...scanStrayClose(theme)];
}

/** Khai báo trực tiếp của khối luật chứa vị trí `at` (bỏ khối lồng). */
function ruleAround(css, at) {
  let start = at;
  for (let depth = 0; start > 0 && !(css[start] === '{' && depth === 0); start -= 1) {
    if (css[start] === '}') depth += 1;
    else if (css[start] === '{') depth -= 1;
  }
  let body = css.slice(start + 1, closingAt(css, start));
  for (let previous = ''; previous !== body;) { previous = body; body = body.replace(/\{[^{}]*\}/g, ''); }
  return body;
}

const scanC3 = (theme) => eachCss(theme, {
  pattern: /(?<![-\w])(?:width|inline-size)\s*:\s*max-content/g,
  accept: (css, at) => !/(?<![-\w])max-(?:width|inline-size)\s*:/.test(ruleAround(css, at)),
}, 'C3');

/** Safari cũ bỏ qua "safe": khung cuộn canh giữa làm mục đầu nằm ngoài vùng cuộn. */
const scanC18 = (theme) => eachCss(theme, {
  pattern: /:[^;{}]*\bsafe\s+(?:center|end|flex-end)\b/g,
  accept: () => true,
}, 'C18');

const SCANS = { J1: scanJ1, J2: scanJ2, J3: scanJ3, L1: scanL1, L2: scanL2, L3: scanL3, L4: scanL4, C2: scanC2, C3: scanC3, C18: scanC18 };

// ---------- lessons.md ----------

function expandBraces(glob) {
  const open = glob.indexOf('{');
  if (open === -1) return [glob];
  const close = closingAt(glob, open);
  const options = [''];
  for (let i = open + 1, depth = 0; i < close; i += 1) {
    if (glob[i] === ',' && depth === 0) { options.push(''); continue; }
    depth += glob[i] === '{' ? 1 : glob[i] === '}' ? -1 : 0;
    options[options.length - 1] += glob[i];
  }
  return options.flatMap((option) => expandBraces(glob.slice(0, open) + option + glob.slice(close + 1)));
}

const globToRegex = (glob) =>
  new RegExp(`^(?:${expandBraces(glob).map((g) => g.replace(/[.+^$()|[\]\\?]/g, '\\$&').replace(/\*/g, '[^/]*')).join('|')})$`, 'i');

function parseTriggers(lessons) {
  const block = lessons.match(/^```triggers\n([\s\S]*?)^```/m)?.[1] || '';
  const triggers = block.split('\n').filter((l) => l.trim()).map((l) => {
    const m = l.match(/^\s*([A-Z]\d+)\s*;\s*([^;]+?)\s*;\s*(.+?)\s*$/);
    if (!m) throw new CheckError(`dòng dấu hiệu sai dạng: ${l}`);
    try {
      return { id: m[1], glob: globToRegex(m[2]), pattern: new RegExp(m[3], 'im') };
    } catch (error) {
      throw new CheckError(`dấu hiệu ${m[1]} có regex lỗi: ${error.message}`);
    }
  });
  if (!triggers.length) throw new CheckError(`đọc được 0 dấu hiệu từ ${LESSONS}`);
  return triggers;
}

/** ID -> luật, đọc từ mọi bảng có cột "ID" và "Luật". */
function parseRules(lessons) {
  const rules = new Map();
  let columns = null;
  for (const line of lessons.split('\n')) {
    if (!line.startsWith('|')) { columns = null; continue; }
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim().replace(/\\\|/g, '|'));
    if (cells.includes('ID') && cells.includes('Luật')) columns = { id: cells.indexOf('ID'), rule: cells.indexOf('Luật') };
    else if (columns && /^[A-Z]\d+$/.test(cells[columns.id])) rules.set(cells[columns.id], cells[columns.rule]);
  }
  if (!rules.size) throw new CheckError(`không đọc được bảng bài học nào trong ${LESSONS}`);
  return rules;
}

function readLessons() {
  const abs = path.join(ROOT, LESSONS);
  if (!fs.existsSync(abs)) throw new CheckError(`không có ${LESSONS}`);
  const text = fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n');
  return { triggers: parseTriggers(text), rules: parseRules(text) };
}

// ---------- chế độ ----------

function resolveArg(arg) {
  const abs = [path.resolve(arg), path.resolve(ROOT, arg)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!abs) throw new CheckError(`không có file: ${arg}`);
  return { abs, rel: path.relative(ROOT, abs).replace(/\\/g, '/') };
}

function matchesFor(triggers, rel, text) {
  return triggers.filter((t) => t.glob.test(rel)).flatMap((t) => {
    const m = t.pattern.exec(text);
    if (!m) return [];
    const line = lineAt(text, m.index);
    return [{ id: t.id, line, code: lineText(text, line).slice(0, EXCERPT_LENGTH) }];
  });
}

function runFor(args) {
  if (!args.length) throw new CheckError('thiếu tên file: for <file…>');
  const { triggers, rules } = readLessons();
  const files = args.map(resolveArg);
  const applied = new Set();
  for (const { abs, rel } of files) {
    console.log(rel);
    const hits = matchesFor(triggers, rel, fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n'));
    for (const h of hits) { applied.add(h.id); console.log(`  ${h.id}  dòng ${h.line}: ${h.code}`); }
    if (!hits.length) console.log('  không bài nào');
  }
  console.log(`\nBài học áp dụng: ${[...applied].join(', ') || 'không bài nào'}`);
  for (const id of applied) console.log(`  ${id}: ${rules.get(id) || '(không có trong bảng của lessons.md)'}`);
  const covered = new Set([...triggers.map((t) => t.id), ...IDS_WITHOUT_TRIGGER]);
  for (const id of rules.keys()) if (!covered.has(id)) console.log(`CẢNH BÁO: bài ${id} có trong bảng nhưng thiếu dòng dấu hiệu ở mục 0b`);
  return 0;
}

// ---------- mốc phát hiện có từ trước ----------

const keyOf = (f) => JSON.stringify([f.id, f.file, f.text]);

/** Gộp phát hiện cùng khóa: khóa -> { id, file, text, count }. */
function countByKey(findings) {
  const entries = new Map();
  for (const f of findings) {
    const entry = entries.get(keyOf(f)) || { id: f.id, file: f.file, text: f.text, count: 0 };
    entry.count += f.count || 1;
    entries.set(keyOf(f), entry);
  }
  return entries;
}

/** fresh = phát hiện vượt số lần trong mốc; stale = số lần trong mốc không còn khớp code. */
function diffBaseline(findings, baseline) {
  const remaining = countByKey(baseline);
  const fresh = findings.filter((f) => {
    const entry = remaining.get(keyOf(f));
    if (!entry || !entry.count) return true;
    entry.count -= 1;
    return false;
  });
  const stale = [...remaining.values()].reduce((sum, entry) => sum + entry.count, 0);
  return { fresh, stale };
}

function readBaseline() {
  if (!fs.existsSync(BASELINE)) return [];
  let entries;
  try {
    entries = require(BASELINE);
  } catch (error) {
    throw new CheckError(`mốc hỏng (${BASELINE}): ${error.message}`);
  }
  if (!Array.isArray(entries)) throw new CheckError(`mốc hỏng (${BASELINE}): không phải mảng`);
  return entries;
}

function writeBaseline(findings) {
  const rows = [...countByKey(findings).values()].map((entry) => `  ${JSON.stringify(entry)},`);
  const header = '// Sinh bởi: node tools/qa/lessons-check.cjs scan --update-baseline. Không sửa tay.';
  fs.writeFileSync(BASELINE, `${header}\nmodule.exports = [\n${rows.join('\n')}\n];\n`);
}

const printFinding = (f) => console.log(`${f.id} ${f.file}${f.line ? `:${f.line}` : ''} ${f.code}`);
const countsById = (findings) =>
  Object.keys(SCANS).map((id) => `${id}=${findings.filter((f) => f.id === id).length}`).join(' ') + ` tong=${findings.length}`;

function updateBaseline(findings) {
  const previous = readBaseline();
  const { fresh, stale } = diffBaseline(findings, previous);
  writeBaseline(findings);
  console.log(`đã ghi mốc: ${findings.length} phát hiện (thêm ${fresh.length}, bớt ${stale})`);
  return 0;
}

function runScan(args) {
  const unknown = args.filter((a) => a !== '--all' && a !== '--update-baseline');
  if (unknown.length) throw new CheckError(`tham số lạ: ${unknown.join(' ')}`);
  readLessons();
  const theme = listTheme();
  const modes = loadModes(theme);
  const classic = [...modes].filter(([, set]) => set.has('classic')).length;
  const all = Object.values(SCANS).flatMap((scan) => scan(theme));
  if (args.includes('--update-baseline')) return updateBaseline(all);
  const { fresh, stale } = diffBaseline(all, readBaseline());
  (args.includes('--all') ? all : fresh).forEach(printFinding);
  console.log(`\nfiles=${theme.files.size} js_nap_boi_the_script=${modes.size} (thuong=${classic})`);
  console.log(countsById(all));
  console.log(`moi=${fresh.length} thuoc_moc=${all.length - fresh.length}${stale ? ` · đã hết: ${stale} (dọn bằng --update-baseline)` : ''}`);
  return fresh.length ? 1 : 0;
}

// ---------- tự kiểm ----------

const tag = (file, type = '') => ({ 'layout/theme.liquid': `<script src="{{ '${file}' | asset_url }}" ${type || 'defer'}></script>` });
const js = (body, type) => ({ ...tag('x.js', type), 'assets/x.js': body });
const liquid = (body) => ({ 'snippets/x.liquid': body });
const css = (body) => liquid(`{% stylesheet %}\n${body}\n{% endstylesheet %}`);

/** [id, hàm quét, [mẫu phải báo], [mẫu không được báo]] */
const SAMPLES = [
  ['J1', scanJ1, [
    js('          ? import(src).then((mod) => (signal.aborted ? null : mod.attach(this, signal))).catch(() => null)'),
    js("import('./a/' + name);"), js('import(`${base}/a.js`);'),
  ], [
    js('          ? import(new URL(src, location.href)).then((mod) => mod.attach(this))'),
    js("import('./a.js'); // import(src)\nconst s = 'import(src)';"), js('import(src);', 'type="module"'),
  ]],
  ['J2', scanJ2, [
    js('a().catch(() => null);'), js('a().catch(() => {});'), js('a().catch((e) => ({}));'), js('try { a(); } catch {}'),
    js('try {\n  a();\n} catch (e) {\n  return undefined;\n}'),
  ], [
    js('// safe: the native form still posts\na().catch(() => null);'), js('try { a(); } catch {\n  // nothing to remove\n}'),
    js('a().catch(() => showError());'), js('try { a(); } catch { location.assign(url); }'),
  ]],
  ['J3', scanJ3, [js('const A = 1;'), js('class A {}')], [js('if (x) {\n  const A = 1;\n}'), js('const A = 1;', 'type="module"'), js('/*\nconst A\n*/')]],
  ['L1', scanL1, [
    liquid('<input class="a"{%- if b %}type="text"{% endif %}>'),
    liquid('<input {% if b %}class="a"{% endif -%}\n  type="text">'),
    liquid('<a href="{{ u }}"{%- if b -%} rel="x"{%- endif %}>'),
    liquid('<a x="1"{% if b %} y="2"{% else %}{% endif %}{%- if c %}z="3"{% endif %}>'),
  ], [
    liquid('<input class="a"{%- if b %} type="text"{% endif %}>'),
    liquid('<input class="{%- if b -%}active{%- endif -%}">'),
    liquid('<p>He said "yes"{%- if b -%}loudly{%- endif -%}</p>'),
    liquid('<a x="1"\n  {%- if b %} y="2"{% endif %}\n>'),
    liquid('<a c="1"{% if has %} href="u"\n{% endif -%}\n{%- if tab -%}target="t"{% endif %}>'),
  ]],
  ['L2', scanL2, [liquid("{% assign u = product.url | append: '?variant=' | append: v.id %}"), liquid("{{ link | prepend: '?a=' }}")], [
    liquid("{% assign u = routes.search_url | append: '?q=' %}"),
    liquid("{% if u contains '?' %}\n{% else %}\n{% assign u = u | append: '?v=1' %}\n{% endif %}"),
    liquid("{% assign u = product.url | append: '&v=1' %}"),
  ]],
  ['L4', scanL4, [liquid("{{ 'a.b' | t | escape }}"), liquid("{{ 'a.b' | t: n: 1 | escape }}")], [
    liquid("{{ 'a.b_html' | t | escape }}"), liquid("{{ 'a.b' | t }}{{ title | escape }}"), liquid("{{ 'a.b' | t | escape_once }}"),
  ]],
  ['C2', scanStrayClose, [css('.a {\n  p */\n  margin: 0;\n}')], [css('/* fine */\n.a::after { content: "*/"; }')]],
  ['C3', scanC3, [css('.a {\n  width: max-content;\n}'), css('.a { inline-size: max-content; .b { max-width: 1px; } }')], [
    css('.a { width: max-content; max-inline-size: 100%; }'), css('.a { height: max-content; min-width: max-content; }'),
    css('.a { grid-template-columns: minmax(max-content, 1fr); }'),
  ]],
  ['C18', scanC18, [css('.a { justify-content: safe center; }'), css('.a { --x: safe center; }')], [
    css('.a { justify-content: center; }'), css('.safe-center { margin-inline: auto; }'),
  ]],
];

const OLD_CATCH = 'a().catch(() => null);';
const scanCatches = (body) => scanJ1({ files: new Map(Object.entries(js(body))) })
  .concat(scanJ2({ files: new Map(Object.entries(js(body))) }));

/** [tên, mã sau khi sửa, số mới mong đợi, số đã hết mong đợi]; mốc lấy từ OLD_CATCH. */
const BASELINE_SAMPLES = [
  ['giữ nguyên', OLD_CATCH, 0, 0],
  ['dòng trôi xuống', `\n\n${OLD_CATCH}`, 0, 0],
  ['đổi thụt lề', `  a().catch(() =>   null);`, 0, 0],
  ['chép thêm dòng cũ + thêm J1', `${OLD_CATCH}\n${OLD_CATCH}\nimport(src);`, 2, 0],
  ['đã sửa', 'a().catch(() => showError());', 0, 1],
];

function selfTestBaseline() {
  const baseline = [...countByKey(scanCatches(OLD_CATCH)).values()];
  let failed = 0;
  for (const [name, body, wantFresh, wantStale] of BASELINE_SAMPLES) {
    const { fresh, stale } = diffBaseline(scanCatches(body), baseline);
    const isOk = baseline.length === 1 && fresh.length === wantFresh && stale === wantStale;
    failed += isOk ? 0 : 1;
    console.log(`mốc: ${name}  mới ${fresh.length}/${wantFresh}  đã hết ${stale}/${wantStale}  ${isOk ? 'PASS' : 'FAIL'}`);
  }
  return failed;
}

function runSelfTest() {
  let failed = selfTestBaseline();
  for (const [id, scan, bad, good] of SAMPLES) {
    const count = (files) => scan({ files: new Map(Object.entries({ ...tag('other.js'), ...files })) }).length;
    const caught = bad.filter((s) => count(s) > 0).length;
    const quiet = good.filter((s) => count(s) === 0).length;
    const isOk = caught === bad.length && quiet === good.length;
    failed += isOk ? 0 : 1;
    console.log(`${id}  mẫu lỗi báo ${caught}/${bad.length}  mẫu đúng im ${quiet}/${good.length}  ${isOk ? 'PASS' : 'FAIL'}`);
  }
  return failed ? 1 : 0;
}

function main([mode, ...args]) {
  if (mode === 'for') return runFor(args);
  if (mode === 'scan') return runScan(args);
  if (mode === '--self-test') return runSelfTest();
  throw new CheckError('cách chạy: for <file…> | scan [--all | --update-baseline] | --self-test');
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`LOI: ${error instanceof CheckError ? error.message : error.stack}`);
    process.exitCode = 2;
  }
}

module.exports = { SCANS, maskJs };
