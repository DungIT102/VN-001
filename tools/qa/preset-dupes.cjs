/*
 * preset-dupes.cjs - tim khoa trong presets[].settings trung voi `default` trong schema.
 * Luat: preset chi khai gia tri KHAC default (liquid-builder.md, code-reviewer.md).
 *
 * Chay (tu goc repo): node tools/qa/preset-dupes.cjs [file...]
 *   Khong tham so = quet moi sections/*.liquid va blocks/*.liquid.
 *
 * Dong ra:
 *   SKIP <file> <ly do>   file khong co / khong parse duoc {% schema %}
 *   DUP <file> presets[i].settings.<k> = <gia tri> (default dong <n>)
 *   DUP <file> presets[i].blocks.<id>.settings.<k> = <gia tri> (default <blocks/type.liquid> dong <n>)
 *   Preset trung default: <tong>
 * Block con: object presets[i].blocks.<id> hoac mang presets[i].blocks[] (co `type`);
 * de quy cho blocks long sau hon; type @app/@theme hoac khong co file thi bo qua.
 * Exit code luon 0.
 */
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const cache = {};

function load(rel) {
  if (cache[rel] !== undefined) return cache[rel];
  const abs = path.resolve(ROOT, rel);
  let r = { err: 'khong co file' };
  if (fs.existsSync(abs)) {
    const text = fs.readFileSync(abs, 'utf8');
    const m = text.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
    if (!m) r = { err: 'khong co {% schema %}' };
    else {
      try { r = { text, schema: JSON.parse(m[1]) }; }
      catch (e) { r = { err: 'JSON loi: ' + e.message }; }
    }
  }
  return (cache[rel] = r);
}

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lineOf = (text, id) => {
  const i = text.search(new RegExp('"id"\\s*:\\s*"' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'));
  return i < 0 ? '?' : text.slice(0, i).split('\n').length;
};
let total = 0;

function compare(file, label, given, defsFile, tag) {
  const def = load(defsFile);
  if (!def.schema) return;
  const map = {};
  for (const s of def.schema.settings || []) if (s && s.id && 'default' in s) map[s.id] = s.default;
  for (const [k, v] of Object.entries(given || {})) {
    if (k in map && eq(map[k], v)) {
      total++;
      console.log(`DUP ${file} ${label}.${k} = ${JSON.stringify(v)} (default ${tag}dong ${lineOf(def.text, k)})`);
    }
  }
}

function walkBlocks(file, prefix, blocks) {
  if (!blocks) return;
  const entries = Array.isArray(blocks)
    ? blocks.map((b, n) => [b && b.id ? b.id : String(n), b])
    : Object.entries(blocks);
  for (const [id, b] of entries) {
    if (!b || typeof b !== 'object') continue;
    const type = b.type;
    const label = `${prefix}.blocks.${id}`;
    if (type && !type.startsWith('@')) {
      const rel = `blocks/${type}.liquid`;
      if (fs.existsSync(path.resolve(ROOT, rel))) compare(file, label + '.settings', b.settings, rel, rel + ' ');
    }
    walkBlocks(file, label, b.blocks);
  }
}

let files = process.argv.slice(2);
if (!files.length) {
  for (const d of ['sections', 'blocks']) {
    const dir = path.resolve(ROOT, d);
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.liquid')) files.push(`${d}/${f}`);
  }
}
for (const f of files) {
  const file = f.replace(/\\/g, '/');
  const r = load(file);
  if (!r.schema) { console.log(`SKIP ${file} ${r.err}`); continue; }
  (r.schema.presets || []).forEach((p, i) => {
    compare(file, `presets[${i}].settings`, p.settings, file, '');
    walkBlocks(file, `presets[${i}]`, p.blocks);
  });
}
console.log(`Preset trung default: ${total}`);
process.exit(0);
