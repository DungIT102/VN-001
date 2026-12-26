/* Does Shopify accept a theme file with a <script src> tag now? (12-25: "Invalid request", CLI and admin alike)
   node tools/qa/upload-probe.cjs <theme id> [minutes between tries = 0: one try] [max tries = 16]
   Pushes one unused section to the development theme only; the preview keeps working. Exit 0 = accepted, 1 = refused. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [themeId, minutes = '0', max = '16'] = process.argv.slice(2);
if (!/^\d+$/.test(themeId || '')) throw new Error('Missing theme id');
const FILE = 'sections/qa-upload-probe.liquid';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upload-probe-'));
fs.mkdirSync(path.join(dir, 'sections'));
fs.writeFileSync(path.join(dir, FILE), `<script src="{{ 'product-card.js' | asset_url }}" defer></script>\n`);

const tries = Number(minutes) > 0 ? Number(max) : 1;
for (let i = 1; i <= tries; i += 1) {
  const run = spawnSync(
    `shopify theme push --path "${dir}" --store dev-somehow.myshopify.com --theme ${themeId} --only "${FILE}" --nodelete --json`,
    { shell: true, encoding: 'utf8' },
  );
  const output = `${run.stdout}${run.stderr}`;
  const isRefused = output.includes('Invalid request');
  const isAccepted = !isRefused && output.includes('"status": "success"');
  console.log(new Date().toLocaleTimeString(), isAccepted ? 'ACCEPTED' : isRefused ? 'REFUSED' : `UNCLEAR ${output.slice(-400)}`);
  if (isAccepted) process.exit(0);
  if (!isRefused) process.exit(2);
  if (i < tries) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(minutes) * 60000);
}
process.exit(1);
