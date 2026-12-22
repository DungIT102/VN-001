/* theme-graph: dependency graph of the theme, read from the files only (no storefront).
 *   node qa/theme-graph.cjs                 summary: size, cycles, direction, unused files, shared CSS
 *   node qa/theme-graph.cjs file <path>     who uses it, what it uses (e.g. snippets/icon.liquid)
 *   node qa/theme-graph.cjs tree <path>     everything it can render + bytes of {% stylesheet %} in that tree
 *   node qa/theme-graph.cjs ledger          one Markdown row per theme file (skeleton of the audit table)
 *   node qa/theme-graph.cjs coverage <md>   ledger files whose row in that Markdown file is missing or has no "Trách nhiệm" yet
 *   node qa/theme-graph.cjs check           fitness check, exit 1 on a cycle or a wrong direction
 * Only files known to git. Dynamic names (render with a variable, asset names built with append) are listed, not guessed. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const DIRS = ['layout', 'templates', 'sections', 'blocks', 'snippets', 'assets', 'config', 'locales'];
// A file may use files of its own rank or lower, never higher
const RANK = { layout: 5, templates: 5, sections: 4, blocks: 3, snippets: 2, assets: 1, config: 0, locales: 0 };
const [mode = 'summary', arg] = process.argv.slice(2);

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', ...DIRS], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter((f) => f && fs.existsSync(path.join(ROOT, f)));
const known = new Set(files);
const text = Object.fromEntries(files.filter((f) => /\.(liquid|js|css|json)$/.test(f)).map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const dirOf = (f) => f.split('/')[0];
const withoutNotes = (s) => s.replace(/{%-?\s*(comment|doc)\s*-?%}[\s\S]*?{%-?\s*end\1\s*-?%}/g, '').replace(/^\s*#.*$/gm, '');
const all = (s, re) => [...s.matchAll(re)].map((m) => m[1]);
const cssOf = (f) => (text[f]?.match(/{%-?\s*stylesheet\s*-?%}([\s\S]*?){%-?\s*endstylesheet\s*-?%}/) || [])[1] || '';
const schemaOf = (f) => {
  const raw = (text[f]?.match(/{%-?\s*schema\s*-?%}([\s\S]*?){%-?\s*endschema\s*-?%}/) || [])[1];
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
};

const uses = Object.fromEntries(files.map((f) => [f, new Set()]));
const dynamic = [];
const missing = [];
const add = (from, to) => {
  if (from === to) return;
  if (known.has(to)) uses[from].add(to);
  else missing.push(`${from} -> ${to}`);
};
const jsonTypes = (node, visit) => {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') visit(node.type);
  Object.values(node).forEach((child) => jsonTypes(child, visit));
};

for (const f of Object.keys(text)) {
  const dir = dirOf(f);
  if (f.endsWith('.liquid')) {
    const body = withoutNotes(text[f]).replace(/{%-?\s*(schema|stylesheet)\s*-?%}[\s\S]*?{%-?\s*end\1\s*-?%}/g, '');
    all(body, /\b(?:render|include)\s+'([^']+)'/g).forEach((n) => add(f, `snippets/${n}.liquid`));
    all(body, /\bsection\s+'([^']+)'/g).forEach((n) => add(f, `sections/${n}.liquid`));
    all(body, /\bsections\s+'([^']+)'/g).forEach((n) => add(f, `sections/${n}.json`));
    all(body, /content_for\s+'block'[^%]*?type:\s*'([^']+)'/g).forEach((n) => add(f, `blocks/${n}.liquid`));
    all(body, /'([\w.-]+\.(?:js|css|svg|png|jpg|webp))'\s*\|\s*(?:asset_url|asset_img_url|inline_asset_content)/g).forEach((n) => add(f, `assets/${n}`));
    if (/\b(?:render|include)\s+[a-z_]/.test(body) || /(?:append:[^\n]*|\b[a-z_]+\s*)\|\s*(?:inline_asset_content|asset_url)/.test(body.replace(/'[\w.-]+'\s*\|\s*(?:inline_asset_content|asset_url)/g, ''))
      || /append:\s*'\.\w+'\s*\|\s*(?:inline_asset_content|asset_url)/.test(body)) dynamic.push(f);
    const blocks = schemaOf(f)?.blocks || [];
    blocks.forEach((b) => { if (known.has(`blocks/${b.type}.liquid`)) add(f, `blocks/${b.type}.liquid`); });
  } else if (f.endsWith('.js')) {
    all(text[f], /(?:from|import)\s*\(?\s*'\.\/([\w.-]+)'/g).forEach((n) => add(f, `assets/${n}`));
  } else if (f.endsWith('.json') && (dir === 'templates' || dir === 'sections')) {
    let data = null;
    try { data = JSON.parse(text[f].replace(/^\s*\/\*[\s\S]*?\*\//, '')); } catch { console.error(`cannot parse ${f}`); }
    jsonTypes(data, (type) => ['sections', 'blocks'].forEach((d) => { if (known.has(`${d}/${type}.liquid`)) add(f, `${d}/${type}.liquid`); }));
  }
}

const usedBy = Object.fromEntries(files.map((f) => [f, []]));
Object.entries(uses).forEach(([from, set]) => set.forEach((to) => usedBy[to].push(from)));
const bytes = (f) => fs.statSync(path.join(ROOT, f)).size;
const instability = (f) => {
  const out = uses[f].size;
  const total = out + usedBy[f].length;
  return total ? (out / total).toFixed(2) : '-';
};
const tree = (start) => {
  const seen = new Set([start]);
  const walk = (f) => uses[f].forEach((to) => { if (!seen.has(to)) { seen.add(to); walk(to); } });
  walk(start);
  return [...seen];
};
const cycles = () => {
  const found = new Set();
  const walk = (f, trail) => {
    const at = trail.indexOf(f);
    if (at >= 0) { found.add([...trail.slice(at)].sort().join(' <-> ')); return; }
    if (done.has(f)) return;
    uses[f].forEach((to) => walk(to, [...trail, f]));
    done.add(f);
  };
  const done = new Set();
  files.forEach((f) => walk(f, []));
  return [...found];
};
const wrongDirection = () => files.flatMap((f) => [...uses[f]].filter((to) => RANK[dirOf(to)] > RANK[dirOf(f)]).map((to) => `${f} -> ${to}`));
// Entry points nobody has to mention: layout, templates, config, locales, section groups, public blocks, sections with a preset
const isEntry = (f) => ['layout', 'templates', 'config', 'locales'].includes(dirOf(f)) || /-group\.json$/.test(f)
  || (dirOf(f) === 'blocks' && !path.basename(f).startsWith('_')) || (dirOf(f) === 'sections' && Boolean(schemaOf(f)?.presets));
const mentioned = (f) => {
  const name = path.basename(f).replace(/\.(liquid|svg)$/, '');
  return Object.entries(text).some(([g, s]) => g !== f && dirOf(g) !== 'locales' && s.includes(name));
};
const unused = () => files.filter((f) => !isEntry(f) && !usedBy[f].length);
// Subsetting only ships the CSS of rendered files: a class styled in one file and written in a file that does not render it is at risk
const leakedClasses = () => {
  const owners = {};
  files.forEach((f) => new Set(all(cssOf(f), /\.([a-z][\w-]*__?[\w-]+|[a-z]+-[\w-]+)/g)).forEach((c) => { (owners[c] ||= []).push(f); }));
  const rows = {};
  files.filter((f) => f.endsWith('.liquid')).forEach((f) => {
    const body = withoutNotes(text[f]).replace(/{%-?\s*(schema|stylesheet)\s*-?%}[\s\S]*?{%-?\s*end\1\s*-?%}/g, '');
    const reach = new Set(tree(f));
    new Set(all(body, /(?<![\w-])([a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__[a-z0-9-]+)?(?:--[a-z0-9-]+)?)(?![\w-])/g)).forEach((c) => {
      const from = owners[c];
      if (!from || from.some((o) => reach.has(o))) return;
      if (new RegExp(`class(?:es)?[^>\\n]*["'\\s]${c}["'\\s]`).test(body)) (rows[`${f} <- CSS of ${from.join(', ')}`] ||= []).push(c);
    });
  });
  return Object.entries(rows).map(([k, v]) => `${k}: ${v.slice(0, 5).join(' ')}${v.length > 5 ? ` +${v.length - 5}` : ''}`);
};
const list = (title, rows, max = 40) => {
  console.log(`\n${title}: ${rows.length}`);
  rows.slice(0, max).forEach((r) => console.log(`  ${r}`));
  if (rows.length > max) console.log(`  ... ${rows.length - max} more`);
};
// The files an audit has to read: ledger prints them, coverage counts them (images and SVG are not read)
const auditFiles = () => files.filter((f) => !/\.(svg|png|jpg|webp)$/.test(f));
const LEDGER_HEAD = ['File', 'Byte', 'CSS', 'Gọi nó', 'Nó gọi', 'I', 'Trách nhiệm', 'Hợp đồng', 'Vấn đề (file:dòng)', 'Quyết định', 'Lý do'];
const needFile = () => {
  const f = (arg || '').replace(/\\/g, '/');
  if (!known.has(f)) { console.error(`not a theme file: ${arg}`); process.exit(2); }
  return f;
};

if (mode === 'summary') {
  DIRS.forEach((d) => { const own = files.filter((f) => dirOf(f) === d); console.log(`${d.padEnd(10)} ${String(own.length).padStart(4)} files ${String(own.reduce((n, f) => n + bytes(f), 0)).padStart(8)} B`); });
  list('Cycles', cycles());
  list('Wrong direction (a lower layer uses a higher one)', wrongDirection());
  const top = files.filter((f) => /\.(liquid|js)$/.test(f)).sort((a, b) => usedBy[b].length - usedBy[a].length).slice(0, 12);
  list('Most depended on (change with care)', top.map((f) => `${f}  in ${usedBy[f].length} out ${uses[f].size} I ${instability(f)}`));
  list('Unused: named nowhere else', unused().filter((f) => !mentioned(f)));
  list('No static caller, but the name appears elsewhere (dynamic call?)', unused().filter(mentioned), 15);
  list('Missing targets', [...new Set(missing)]);
  list('Class used outside the render tree of the file that styles it', leakedClasses());
  list('Dynamic names: read by hand', [...new Set(dynamic)]);
} else if (mode === 'file') {
  const f = needFile();
  console.log(`${f}  ${bytes(f)} B  css ${Buffer.byteLength(cssOf(f))} B  I ${instability(f)}`);
  list('Used by', usedBy[f]);
  list('Uses', [...uses[f]]);
} else if (mode === 'tree') {
  const own = tree(needFile()).filter((f) => f.endsWith('.liquid')).map((f) => [f, Buffer.byteLength(cssOf(f))]).sort((a, b) => b[1] - a[1]);
  console.log(`${own.length} Liquid files, stylesheet ${own.reduce((n, [, b]) => n + b, 0)} B raw`);
  own.forEach(([f, b]) => console.log(`${String(b).padStart(7)}  ${f}`));
} else if (mode === 'ledger') {
  console.log(`| ${LEDGER_HEAD.join(' | ')} |\n|${'---|'.repeat(LEDGER_HEAD.length)}`);
  auditFiles().forEach((f) => console.log(`| \`${f}\` | ${bytes(f)} | ${Buffer.byteLength(cssOf(f))} | ${usedBy[f].length} | ${uses[f].size} | ${instability(f)} |  |  |  |  |  |`));
} else if (mode === 'coverage') {
  const doc = fs.readFileSync(path.resolve(arg), 'utf8');
  // A file named in passing is not a file read: only a ledger row with the responsibility filled in counts
  const rows = doc.split('\n').map((line) => line.split(/(?<!\\)\|/).map((cell) => cell.trim()));
  const done = new Set(rows.filter((r) => r[1 + LEDGER_HEAD.indexOf('Trách nhiệm')]).map((r) => r[1].replaceAll('`', '')));
  const wanted = auditFiles();
  const left = wanted.filter((f) => !done.has(f));
  console.log(`${wanted.length - left.length}/${wanted.length} files read in ${arg}`);
  list('Not read', left, 60);
  process.exitCode = left.length ? 1 : 0;
} else if (mode === 'check') {
  const bad = [...cycles().map((c) => `cycle: ${c}`), ...wrongDirection().map((w) => `direction: ${w}`)];
  bad.forEach((b) => console.log(b));
  console.log(bad.length ? `FAIL=${bad.length}` : 'FAIL=0');
  process.exitCode = bad.length ? 1 : 0;
} else {
  console.error(`unknown mode: ${mode}`);
  process.exitCode = 2;
}
