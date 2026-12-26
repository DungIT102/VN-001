/* Looks up a test script in README-detail.md, so nobody has to read the whole file.
   node tools/qa/find.cjs                 every script (long: prefer words)
   node tools/qa/find.cjs cart focus      entries containing ALL the words (name or description), short
   node tools/qa/find.cjs outfits-a11y.cjs --full   full entries (parameters, env, control cases)
   Exits 0 when something matched, 1 when nothing did. */
const fs = require('fs');
const path = require('path');

const SHORT_LENGTH = 150;
const args = process.argv.slice(2);
const isFull = args.includes('--full');
const words = args.filter((arg) => arg !== '--full').map((word) => word.toLowerCase());

const detail = fs.readFileSync(path.join(__dirname, 'README-detail.md'), 'utf8');
// An entry is a list item or a table row that starts with a script name (in backticks or not).
const entries = detail.split(/\r?\n/).filter((line) => /^(- |\| )(`[^`]*|[\w-]+)\.(cjs|mjs|js)/.test(line));
const found = entries.filter((line) => words.every((word) => line.toLowerCase().includes(word)));

for (const line of found) {
  const text = line.replace(/^(- |\| )/, '').replace(/ \|$/, '');
  console.log(isFull || text.length <= SHORT_LENGTH ? text : `${text.slice(0, SHORT_LENGTH)}…`);
}
console.log(`\n${found.length} / ${entries.length} entries${isFull ? '' : ' (add --full for parameters)'}`);
process.exit(found.length ? 0 : 1);
