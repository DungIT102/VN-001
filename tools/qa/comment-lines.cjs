// Rút ghi chú còn ≤ 2 dòng CHỈ cho bản nộp GitHub, Theme Store (người dùng 2026-12-30); push xong thì restore trả ghi chú đầy đủ.
// check <gốc> [file…] | extract <ra.json> <gốc…> | apply <map> <lưu trữ.md> <manifest.json> <gốc> [--write] | restore <manifest.json> <gốc> [--write]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIRS = ['layout', 'sections', 'blocks', 'snippets', 'assets', 'templates'];
const MAX = 2, MAX_CHARS = 170;

const LIQUID = [
  ['doc', /(\{%-?\s*doc\s*-?%\})([\s\S]*?)(\{%-?\s*enddoc\s*-?%\})/g],
  ['comment', /(\{%-?\s*comment\s*-?%\})([\s\S]*?)(\{%-?\s*endcomment\s*-?%\})/g],
  ['inline', /(\{%-?\s*)(#[\s\S]*?)(-?%\})/g],
  ['hash', /()((?:^[ \t]*#(?![\w-]+\s*[{,.:]).*\n){3,})()/gm],
];
const CODE = [
  ['block', /(\/\*+)([\s\S]*?)(\*+\/)/g],
  ['slash', /()((?:^[ \t]*\/\/.*\n){3,})()/gm],
];

const clean = (body, kind) => body.split('\n')
  .map((l) => l.trim().replace(kind === 'block' ? /^\*+\s?/ : kind === 'slash' ? /^\/\/\s?/ : /^#\s?/, ''))
  .filter(Boolean);

function docParts(body) {
  const desc = [], params = [];
  let mode = 'desc';
  for (const raw of body.split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (/^@param\b/.test(l)) { mode = 'param'; params.push(l); continue; }
    if (/^@example\b/.test(l)) { mode = 'example'; continue; }
    if (/^@/.test(l)) { mode = 'desc'; desc.push(l.replace(/^@\w+\s*/, '')); continue; }
    if (mode === 'desc') desc.push(l);
    else if (mode === 'param') params[params.length - 1] += ' ' + l;
  }
  return { desc: desc.filter(Boolean), params, hasExample: /@example\b/.test(body), split: body.split('\n').filter((l) => l.trim()).length };
}

function find(src, file) {
  const out = [];
  for (const [kind, re] of file.endsWith('.liquid') ? [...LIQUID, ...CODE] : CODE) {
    for (const m of src.matchAll(re)) {
      const start = m.index, end = start + m[0].length;
      if (out.some((c) => start < c.end && end > c.start)) continue;
      const c = { kind, start, end, open: m[1], body: m[2], close: m[3], line: src.slice(0, start).split('\n').length };
      if (kind === 'doc') {
        const d = docParts(m[2]);
        c.lines = d.desc; c.params = d.params;
        c.bad = d.desc.length > MAX || d.hasExample || d.split > d.desc.length + d.params.length;
      } else { c.lines = clean(m[2], kind); c.bad = c.lines.length > MAX; }
      c.id = crypto.createHash('sha1').update(kind + '\n' + c.lines.join('\n')).digest('hex').slice(0, 10);
      out.push(c);
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

function* files(root, only) {
  for (const d of DIRS) {
    const dir = path.join(root, d);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir, { recursive: true }).map(String)) {
      const rel = d + '/' + f.replace(/\\/g, '/');
      if (!/\.(liquid|css|js)$/.test(f) || (only.length && !only.includes(rel))) continue;
      yield [rel, path.join(dir, f)];
    }
  }
}
const read = (p) => fs.readFileSync(p, 'utf8');

function render(c, lines, src) {
  const lineStart = src.lastIndexOf('\n', c.start - 1) + 1;
  const pad = src.slice(lineStart, c.start).match(/^[ \t]*/)[0];
  if (c.kind === 'doc') {
    const head = lines.map((l) => pad + '  ' + l), params = c.params.map((l) => pad + '  ' + l);
    return c.open + '\n' + [...head, ...(head.length && params.length ? [''] : []), ...params].join('\n') + '\n' + pad + c.close;
  }
  if (c.kind === 'comment') return c.open + ' ' + lines.join('\n' + pad + '  ') + ' ' + c.close;
  if (c.kind === 'block') return '/* ' + lines.join('\n' + pad + '   ') + ' */';
  const mark = c.kind === 'slash' ? '// ' : '# ';
  if (c.kind === 'inline') return c.open + lines.map((l) => mark + l).join('\n' + pad + '  ') + ' ' + c.close;
  const own = c.body.match(/^[ \t]*/)[0];
  return lines.map((l) => own + mark + l + '\n').join('');
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'check') {
  const [root, ...only] = rest;
  let fail = 0;
  for (const [rel, p] of files(root, only)) for (const c of find(read(p).replace(/\r\n/g, '\n'), rel)) {
    if (!c.bad) continue;
    fail++; console.log(`FAIL ${rel}:${c.line} ${c.kind} ${c.lines.length} dòng`);
  }
  console.log(`FAIL=${fail}`);
  process.exit(fail ? 1 : 0);
} else if (cmd === 'extract') {
  const [out, ...roots] = rest, items = {};
  for (const root of roots) for (const [rel, p] of files(root, [])) {
    for (const c of find(read(p).replace(/\r\n/g, '\n'), rel)) if (c.bad) (items[c.id] ??= { id: c.id, file: rel, kind: c.kind, lines: c.lines });
  }
  fs.writeFileSync(out, JSON.stringify(Object.values(items), null, 1));
  console.log('Số ghi chú cần rút:', Object.keys(items).length);
} else if (cmd === 'apply') {
  const write = rest.includes('--write'), [mapFile, archive, manifest, ...roots] = rest.filter((a) => a !== '--write');
  const map = JSON.parse(read(mapFile)), errors = [], kept = new Map(), jobs = [], pairs = [];
  for (const [id, lines] of Object.entries(map)) {
    if (!Array.isArray(lines) || lines.length > MAX) errors.push(`${id}: quá ${MAX} dòng`);
    else for (const l of lines) if (l.length > MAX_CHARS || /\*\/|\/\*|\{%|%\}|\n|^\s*@/.test(l)) errors.push(`${id}: dòng quá ${MAX_CHARS} ký tự hoặc có ký hiệu cấm: ${l.slice(0, 60)}`);
  }
  let count = 0;
  for (const root of roots) for (const [rel, p] of files(root, [])) {
    const raw = read(p), crlf = raw.includes('\r\n'), src = raw.replace(/\r\n/g, '\n');
    const all = find(src, rel), bad = all.filter((c) => c.bad);
    if (!bad.length) continue;
    let out = '', at = 0;
    for (const c of bad) {
      const lines = map[c.id];
      if (!lines) { errors.push(`${rel}:${c.line} thiếu ${c.id}`); continue; }
      if (!lines.length && c.kind !== 'doc' && c.kind !== 'hash' && c.kind !== 'slash') { errors.push(`${rel}:${c.line} rỗng`); continue; }
      const short = render(c, lines, src);
      out += src.slice(at, c.start) + short;
      pairs.push({ rel, short, full: src.slice(c.start, c.end) });
      at = c.end; count++;
      kept.set(c.id, { rel, text: src.slice(c.start, c.end) });
    }
    out += src.slice(at);
    // Bỏ hết ghi chú ở hai bản rồi so: phần code phải giống từng ký tự.
    const strip = (s) => { let r = '', i = 0; for (const c of find(s, rel)) { r += s.slice(i, c.start) + (c.params || []).join('|'); i = c.end; } return (r + s.slice(i)).replace(/^[ \t]*(#|\/\/).*\n/gm, ''); };
    if (strip(src) !== strip(out)) errors.push(`${rel}: phần code thay đổi`);
    if (find(out, rel).some((c) => c.bad)) errors.push(`${rel}: vẫn còn ghi chú dài`);
    jobs.push([p, crlf ? out.replace(/\n/g, '\r\n') : out]);
  }
  errors.slice(0, 40).forEach((e) => console.log('LỖI', e));
  console.log(`${count} ghi chú, ${jobs.length} file, LỖI=${errors.length}`);
  if (errors.length) process.exit(1);
  if (write) {
    fs.writeFileSync(archive, '# Ghi chú gốc trước khi rút còn 2 dòng (2026-12-30)\n\n' + [...kept.values()].map((k) => `## ${k.rel}\n\n~~~~text\n${k.text.trim()}\n~~~~\n`).join('\n'));
    fs.writeFileSync(manifest, JSON.stringify(pairs, null, 1));
    for (const [p, s] of jobs) fs.writeFileSync(p, s);
    console.log('ĐÃ GHI');
  }
} else if (cmd === 'restore') {
  // Chỉ đổi đúng đoạn ghi chú, nên sửa code sau lúc rút vẫn còn. Ghi chú đã bị sửa tay hay xóa thì báo, không đoán.
  const [manifest, root] = rest, write = rest.includes('--write'), byFile = {}, jobs = [];
  for (const x of JSON.parse(read(manifest))) (byFile[x.rel] ??= []).push(x);
  let done = 0, miss = 0;
  for (const [rel, list] of Object.entries(byFile)) {
    const p = path.join(root, rel);
    if (!fs.existsSync(p)) { miss += list.length; console.log('KHÔNG CÓ FILE', rel); continue; }
    const raw = read(p), crlf = raw.includes('\r\n'), src = raw.replace(/\r\n/g, '\n');
    let out = '', at = 0;
    for (const x of list) {
      const i = src.indexOf(x.short, at);
      if (i < 0) { miss++; console.log('KHÔNG THẤY', rel, x.short.trim().slice(0, 70)); continue; }
      out += src.slice(at, i) + x.full; at = i + x.short.length; done++;
    }
    out += src.slice(at);
    jobs.push([p, crlf ? out.replace(/\n/g, '\r\n') : out]);
  }
  console.log(`${done} ghi chú trả lại, ${jobs.length} file, KHÔNG TRẢ ĐƯỢC=${miss}`);
  if (write) { for (const [p, t] of jobs) fs.writeFileSync(p, t); console.log('ĐÃ GHI'); }
  process.exit(miss ? 1 : 0);
} else { console.log('check | extract | apply | restore'); process.exit(2); }
