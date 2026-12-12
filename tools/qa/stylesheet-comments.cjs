#!/usr/bin/env node
/*
 * Kiểm chú thích trong khối {% stylesheet %} (FIX-12, CLAUDE.md §3). Chỉ ĐỌC, không sửa file theme.
 *
 * Chạy từ thư mục nào cũng được: gốc theme = hai cấp trên file này, hoặc --root <dir>.
 *   node tools/qa/stylesheet-comments.cjs --root <dir>    quét gốc theme khác
 *   node tools/qa/stylesheet-comments.cjs                 đếm "/*" trong mọi khối stylesheet
 *   node tools/qa/stylesheet-comments.cjs --compare dev   thêm: so CSS chuẩn hóa (bỏ chú thích,
 *                                                         gộp khoảng trắng) với bản git <ref>,
 *                                                         đếm khối comment liền thẻ và dấu MOVE→
 * Mã thoát: 0 = sạch; 1 = quét 0 file (sai gốc), còn chú thích, CSS lệch, khối comment sai hoặc mất dấu MOVE→.
 * Giới hạn: chỉ kiểm khối {% stylesheet %} ĐẦU TIÊN mỗi file (Shopify cho tối đa MỘT thẻ mỗi file, CLAUDE.md §3).
 * Module cũng xuất findComments/extractStylesheets cho script chuyển đổi dùng lại.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DIRS = ['sections', 'blocks', 'snippets'];
const STYLESHEET_RE = /\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/;
const OPEN_TAG_RE = /\{%-?\s*stylesheet\s*-?%\}/;
const BLOCK_END_RE = /\{%-?\s*endcomment\s*-?%\}\s*$/;
const BLOCK_START_RE = /\{%-?\s*comment\s*-?%\}/g;
const MOVE_MARK = 'MOVE→';

/** Vị trí [start, end) của mọi `/* … *\/` trong css, bỏ qua chuỗi "…" '…' và url(…). */
function findComments(css) {
  const found = [];
  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      i = skipString(css, i);
    } else if (css.startsWith('url(', i)) {
      const close = css.indexOf(')', i);
      i = close === -1 ? css.length : close + 1;
    } else if (ch === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      const end = close === -1 ? css.length : close + 2;
      found.push({ start: i, end });
      i = end;
    } else {
      i += 1;
    }
  }
  return found;
}

function skipString(css, from) {
  const quote = css[from];
  let i = from + 1;
  while (i < css.length && css[i] !== quote) i += css[i] === '\\' ? 2 : 1;
  return i + 1;
}

/** Trả về { css, index } của khối stylesheet đầu tiên, hoặc null. */
function extractStylesheets(source) {
  const match = STYLESHEET_RE.exec(source);
  return match ? { css: match[1], index: match.index } : null;
}

function normalizeCss(css) {
  let out = '';
  let last = 0;
  for (const { start, end } of findComments(css)) {
    out += css.slice(last, start);
    last = end;
  }
  return (out + css.slice(last)).replace(/\s+/g, ' ').trim();
}

/** Đếm khối {% comment %} (không tính {% doc %}) nằm liền ngay trên thẻ stylesheet (chỉ cách nhau khoảng trắng). */
function describeAdjacentBlock(source, tagIndex) {
  let before = source.slice(0, tagIndex);
  let count = 0;
  let nonEmpty = true;
  while (BLOCK_END_RE.test(before)) {
    const endMatch = BLOCK_END_RE.exec(before);
    const upToEnd = before.slice(0, endMatch.index);
    let startMatch = null;
    for (const m of upToEnd.matchAll(BLOCK_START_RE)) startMatch = m;
    if (!startMatch) break;
    const body = upToEnd.slice(startMatch.index + startMatch[0].length);
    if (!body.trim()) nonEmpty = false;
    count += 1;
    before = upToEnd.slice(0, startMatch.index);
  }
  return { count, nonEmpty };
}

function countMoves(text) {
  return text.split(MOVE_MARK).length - 1;
}

function listThemeFiles(root) {
  const files = [];
  for (const dir of DIRS) {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs)) {
      if (name.endsWith('.liquid')) files.push(`${dir}/${name}`);
    }
  }
  return files.sort();
}

function readOldVersion(root, ref, rel) {
  try {
    return execFileSync('git', ['-C', root, 'show', `${ref}:${rel}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

function inspectFile(root, rel, ref) {
  const source = fs.readFileSync(path.join(root, rel), 'utf8');
  const sheet = extractStylesheets(source);
  if (!sheet) return null;
  const row = { rel, comments: findComments(sheet.css).length, problems: [] };
  if (row.comments > 0) row.problems.push('còn chú thích');
  if (!ref) return row;
  const adjacent = describeAdjacentBlock(source, sheet.index);
  row.blocks = adjacent.count;
  row.moveNew = countMoves(source);
  if (adjacent.count > 1 || !adjacent.nonEmpty) row.problems.push('khối comment sai');
  const old = readOldVersion(root, ref, rel);
  const oldSheet = old && extractStylesheets(old);
  if (!oldSheet) {
    row.problems.push(`không có bản ${ref}`);
    return row;
  }
  row.moveOld = countMoves(old);
  row.match = normalizeCss(oldSheet.css) === normalizeCss(sheet.css);
  if (!row.match) row.problems.push('CSS lệch');
  if (row.moveOld !== row.moveNew) row.problems.push('MOVE lệch');
  return row;
}

function printTable(rows, ref) {
  for (const r of rows) {
    const cells = [r.rel.padEnd(36), `cmt=${r.comments}`];
    if (ref) cells.push(`khối=${r.blocks}`, `MOVE ${r.moveOld}→${r.moveNew}`, r.match ? 'khớp' : 'LỆCH');
    if (r.problems.length) cells.push(`!! ${r.problems.join(', ')}`);
    console.log(cells.join('  '));
  }
}

function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--compare');
  const ref = at === -1 ? null : args[at + 1];
  const rootAt = args.indexOf('--root');
  const root = rootAt === -1 ? path.resolve(__dirname, '..', '..') : path.resolve(args[rootAt + 1] || '');
  const rows = listThemeFiles(root).map((rel) => inspectFile(root, rel, ref)).filter(Boolean);
  if (rows.length === 0) {
    console.error('LOI: quet 0 file stylesheet tai goc "' + root + '" (sai goc theme? dung --root <dir>).');
    process.exit(1);
  }
  printTable(rows, ref);
  const total = rows.reduce((sum, r) => sum + r.comments, 0);
  const bad = rows.filter((r) => r.problems.length).length;
  const matched = rows.filter((r) => r.match).length;
  console.log(`files=${rows.length} chu_thich_tong=${total} loi=${bad}` + (ref ? ` khop=${matched}/${rows.length}` : ''));
  process.exit(bad ? 1 : 0);
}

if (require.main === module) main();
module.exports = { findComments, extractStylesheets, normalizeCss, listThemeFiles };
