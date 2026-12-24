// lighthouse-interleave.cjs: measure several pages in turns so machine drift hits all of them equally, then print pooled medians.
// Run from tools/, same env as lighthouse-store-cookie.mjs (STORE_URL, NODE_EXTRA_CA_CERTS, STORE_PASSWORD, BLOCK, MSYS_NO_PATHCONV=1):
//   node qa/lighthouse-interleave.cjs <outDir> <mobile,desktop> <rounds> <runsPerRound> <name=path> [<name=path> ...]
// The first page is the base: every other page prints its LCP difference to it. Nothing else that uses a browser may run meanwhile.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const [outDir, forms, rounds, runs, ...pages] = process.argv.slice(2);
if (!pages.length) {
  console.log('Usage: node qa/lighthouse-interleave.cjs <outDir> <mobile,desktop> <rounds> <runsPerRound> <name=path> ...');
  process.exit(2);
}
const targets = pages.map((p) => ({ name: p.slice(0, p.indexOf('=')), path: p.slice(p.indexOf('=') + 1) }));
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
};

let incomplete = false;
for (const form of forms.split(',')) {
  const pool = new Map(targets.map((t) => [t.name, []]));
  for (let round = 1; round <= +rounds; round += 1) {
    for (const target of targets) {
      const dir = path.join(outDir, `${target.name}-r${round}`);
      const child = spawnSync(process.execPath, [path.join(__dirname, 'lighthouse-store-cookie.mjs'), target.path, form, runs, dir], { encoding: 'utf8', env: process.env });
      const file = path.join(dir, `summary-${form}.json`);
      if (child.status !== 0 || !fs.existsSync(file)) {
        console.log(`ERR ${form} ${target.name} r${round}: ${(child.stderr || '').trim().split('\n').slice(-3).join(' ').slice(0, 300)}`);
        continue;
      }
      pool.get(target.name).push(...JSON.parse(fs.readFileSync(file, 'utf8')).res.filter((r) => r.perf != null));
    }
  }
  const baseLcp = median(pool.get(targets[0].name).map((r) => r.lcp));
  for (const { name } of targets) {
    const rows = pool.get(name);
    if (rows.length < rounds * runs) incomplete = true;
    const lcps = rows.map((r) => r.lcp);
    console.log(JSON.stringify({
      form, name, valid: `${rows.length}/${rounds * runs}`,
      perf: median(rows.map((r) => r.perf)), a11y: Math.min(...rows.map((r) => r.a11y)),
      lcp: median(lcps), lcpRange: [Math.min(...lcps), Math.max(...lcps)], vsBase: median(lcps) - baseLcp,
      fcp: median(rows.map((r) => r.fcp)), tbt: median(rows.map((r) => r.tbt)),
      clsMax: +Math.max(...rows.map((r) => r.cls)).toFixed(4),
      lcpEl: [...new Set(rows.map((r) => r.lcpEl))], a11yFails: [...new Set(rows.flatMap((r) => r.a11yFails))],
      status: [...new Set(rows.map((r) => r.doc))], js: [...new Set(rows.map((r) => r.themeJs.length))],
    }));
  }
}
process.exit(incomplete ? 1 : 0);
