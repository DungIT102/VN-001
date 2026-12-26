// Naming report for CSS custom properties and classes (read only, no storefront).
// Run from tools/:  node qa/naming.cjs            summary
//                   node qa/naming.cjs vars       every local variable: where declared, where read
//                   node qa/naming.cjs classes    every class whose block name differs from its file name
//                   node qa/naming.cjs shared     classes styled in more than one file
//                   node qa/naming.cjs check [part of path ...]   test CLAUDE.md section 5.1, exit 1 on failure
// REVIEW lines (too many words, possible abbreviation) need a person: they never change the exit code.
// Words already decided are in docs/naming-glossary.md. Set NAMING_ROOT to test another theme folder.
// "Global" = declared in base.css, css-variables or text-style-presets. Everything else is local.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.env.NAMING_ROOT || path.join(__dirname, '../..'));
const DIRS = ['assets', 'layout', 'sections', 'blocks', 'snippets'];
const GLOBAL_FILES = new Set(['assets/base.css', 'snippets/css-variables.liquid', 'snippets/text-style-presets.liquid']);

const files = DIRS.filter((dir) => fs.existsSync(path.join(ROOT, dir))).flatMap((dir) =>
  fs.readdirSync(path.join(ROOT, dir))
    .filter((name) => /\.(liquid|css|js)$/.test(name) && !name.startsWith('qa-'))
    .map((name) => `${dir}/${name}`)
);

const add = (map, key, file) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(file);
};
const stripComments = (text) =>
  text
    .replace(/\{%-?\s*(comment|doc)\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
const stylesheetOf = (file, text) =>
  file.endsWith('.css')
    ? text
    : [...text.matchAll(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet/g)].map((m) => m[1]).join('\n');

const declared = new Map();
const read = new Map();
const styled = new Map();
for (const file of files) {
  const text = stripComments(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  for (const m of text.matchAll(/(?<![\w}-])(--_?[a-z][\w-]*)['"]?\s*[:,]\s*(?!\s*\))/gi)) {
    const before = text.slice(Math.max(0, m.index - 5), m.index);
    const isQuotedText = /['"]\s*[:,]/.test(m[0]) && !file.endsWith('.js');
    if (!isQuotedText && !/var\(\s*$/.test(before)) add(declared, m[1], file);
  }
  for (const m of text.matchAll(/var\(\s*(--_?[a-z][\w-]*)/gi)) add(read, m[1], file);
  for (const rule of stylesheetOf(file, text).matchAll(/([^{};]+)\{/g)) {
    if (rule[1].trim().startsWith('@')) continue;
    for (const m of rule[1].matchAll(/\.(-?[a-z_][\w-]*)/gi)) add(styled, m[1], file);
  }
}

const list = (set) => [...(set || [])].map((f) => f.replace('.liquid', '')).join(', ') || '-';
const isGlobal = (name) => [...declared.get(name)].some((f) => GLOBAL_FILES.has(f));
const locals = [...declared.keys()].filter((name) => !isGlobal(name)).sort();
const globals = [...declared.keys()].filter(isGlobal);
const rootOf = (cls) => cls.split(/__|--/)[0];
const baseName = (file) => path.basename(file).replace(/\.\w+$/, '').replace(/^_/, '');
const shared = [...styled].filter(([, set]) => set.size > 1);
const foreign = new Map();
for (const [cls, set] of styled) {
  for (const file of set) {
    if (file !== 'assets/base.css' && rootOf(cls) !== baseName(file)) add(foreign, `${file} => ${rootOf(cls)}`, cls);
  }
}

// Section 5.1: one identity per file, shared by its classes and its variables.
const PREFIX = { sections: 's', blocks: 'b', snippets: 'sn' };
const identities = new Map();
for (const file of files) {
  const prefix = PREFIX[path.dirname(file)];
  if (prefix && !GLOBAL_FILES.has(file)) identities.set(`${prefix}-${baseName(file)}`, file);
}
const byLength = [...identities.keys()].sort((a, b) => b.length - a.length);
// Longest match wins: sn-product-card-sizes-dot belongs to product-card-sizes, not product-card.
const ownerOf = (name) => {
  const id = byLength.find((key) => name === key || name.startsWith(key + '-') || name.startsWith(key + '__'));
  return id && identities.get(id);
};

// --stf-sn-carousel-height and --stf-local-sn-carousel-from both belong to sn-carousel.
const localPart = (name) => name.replace(/^--stf-(local-)?/, '');

const MAX_SUFFIX_WORDS = 3;
const glossary = new Map();
for (const row of fs.readFileSync(path.join(__dirname, '../../docs/naming-glossary.md'), 'utf8').matchAll(/^\| ([a-z0-9, ]+) \| ([^|]+) \|/gm)) {
  for (const word of row[1].split(',')) glossary.set(word.trim(), row[2].trim());
}
// A guess only: three letters or fewer, or no vowel. The reader decides from the context.
const looksShort = (word) => /^[a-z]+$/.test(word) && (word.length <= 3 || !/[aeiouy]/.test(word));

// What to ask about the part of a name that follows the file identity.
function questionsFor(name) {
  const owner = ownerOf(name);
  if (!owner) return {};
  const identity = `${PREFIX[path.dirname(owner)]}-${baseName(owner)}`;
  const words = name.slice(identity.length).split(/[-_]+/).filter(Boolean);
  const questions = words
    .filter((word) => glossary.get(word) !== 'dùng' && (glossary.has(word) || looksShort(word)))
    .map((word) => (glossary.has(word) ? `"${word}": ${glossary.get(word)}` : `"${word}" may be an abbreviation`));
  return { words, questions };
}

// Shared contract set by any parent and read by header-text / header-button (alignment "inherit").
// --stf-icon-size is the public size knob of snippets/icon.liquid.
// --stf-scroll-row-* are the public knobs of snippets/scroll-row.liquid, set by every calling section.
// All are older than CLAUDE.md 5.1; to be renamed in the refactor, with all their readers at once.
const PARENT_CONTRACT = new Set(['--stf-parent-align', '--stf-icon-size', '--stf-scroll-row-item', '--stf-scroll-row-gap', '--stf-scroll-row-media-ratio', '--stf-scroll-row-justify', '--stf-scroll-row-inset', '--stf-scroll-row-clip']);

function check(filters) {
  const wanted = (file) => !filters.length || filters.some((part) => file.includes(part));
  const problems = [];
  const report = (file, rule, text) => wanted(file) && problems.push(`${file} | ${rule} | ${text}`);
  for (const [cls, set] of styled) {
    if (cls.startsWith('shopify-') || set.has('assets/base.css')) continue;
    for (const file of set) {
      const owner = ownerOf(cls);
      if (owner === file) continue;
      report(file, owner ? 'N2 styles a class of another file' : 'N1 class without the file identity', `.${cls}${owner ? ` (${owner})` : ''}`);
    }
  }
  for (const [name, set] of declared) {
    if (name.startsWith('--shopify-') || PARENT_CONTRACT.has(name)) continue;
    const isPrivate = name.startsWith('--stf-local-');
    const owner = ownerOf(localPart(name));
    for (const file of set) {
      if (GLOBAL_FILES.has(file)) {
        if (!name.startsWith('--stf-')) report(file, 'N3 variable without --stf-', name);
      } else if (!name.startsWith('--stf-')) {
        report(file, 'N3 variable without --stf-', name);
      } else if (!owner) {
        report(file, 'N4 no file identity, or a global variable set outside the global files', name);
      } else if (isPrivate && file !== owner && !file.endsWith('.js')) {
        report(file, 'N5 sets a private variable of another file', `${name} (${owner})`);
      } else if (!isPrivate && file !== owner && !read.get(name)?.has(owner)) {
        report(file, 'N5 sets a variable its owner never reads', `${name} (${owner})`);
      }
    }
  }
  for (const [name, set] of read) {
    const owner = ownerOf(localPart(name));
    for (const file of set) if (owner && file !== owner) report(file, 'N6 reads a variable of another file', `${name} (${owner})`);
  }
  const reviews = [];
  const review = (map, clean, isVariable) => {
    for (const [name, set] of map) {
      const { words = [], questions = [] } = questionsFor(clean(name));
      if (isVariable && words.length > MAX_SUFFIX_WORDS) questions.push(`${words.length} words after the file name`);
      for (const file of set) if (wanted(file) && questions.length) reviews.push(`REVIEW ${file} | ${name} | ${questions.join('; ')}`);
    }
  };
  review(styled, (name) => name, false);
  review(declared, localPart, true);
  reviews.sort().forEach((line) => console.log(line));
  problems.sort().forEach((line) => console.log(line));
  const perRule = {};
  for (const line of problems) {
    const rule = line.split(' | ')[1].slice(0, 2);
    perRule[rule] = (perRule[rule] || 0) + 1;
  }
  console.log(`FAIL=${problems.length}`, JSON.stringify(perRule), `REVIEW=${reviews.length}`);
  process.exitCode = problems.length ? 1 : 0;
}

const mode = process.argv[2] || 'summary';
if (mode === 'check') {
  const missing = process.argv.slice(3).filter((file) => !fs.existsSync(path.join(ROOT, file)));
  if (missing.length) {
    console.log('FAIL: not found in ' + ROOT + ': ' + missing.join(', '));
    process.exit(1);
  }
  check(process.argv.slice(3));
} else if (mode === 'vars') {
  for (const name of locals) {
    const outside = [...(read.get(name) || [])].filter((f) => !declared.get(name).has(f));
    console.log(`${name} | ${list(declared.get(name))} | read elsewhere: ${list(outside)}`);
  }
} else if (mode === 'classes') {
  for (const [key, set] of [...foreign].sort()) console.log(`${key} (${set.size})`);
} else if (mode === 'shared') {
  for (const [cls, set] of shared.sort()) console.log(`${cls} | ${list(set)}`);
} else {
  const groups = {};
  for (const name of globals) {
    const group = name.split('-').slice(2, 4).join('-');
    groups[group] = (groups[group] || 0) + 1;
  }
  console.log(`files ${files.length} | global vars ${globals.length} | local vars ${locals.length} | classes ${styled.size}`);
  console.log('global groups:', Object.entries(groups).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('without --stf-:', [...declared.keys()].filter((n) => !n.startsWith('--stf-')).join(', ') || 'none');
  console.log('read but never declared:', [...read.keys()].filter((n) => !declared.has(n)).join(', ') || 'none');
  console.log(`classes styled in more than one file: ${shared.length}`);
  console.log(`file/block-name mismatches: ${foreign.size}`);
}
