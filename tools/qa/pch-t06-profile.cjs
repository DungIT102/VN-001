/**
 * pch-t06-profile.cjs — AC-T06-P2: thời gian Liquid của snippets/product-card* (A vs B) từ `shopify theme profile --json`.
 * Chạy (từ tools/): STORE_PASSWORD=... node qa/pch-t06-profile.cjs <urlPath> <runs> <out.json> <themeA> <themeB> [store]
 * Env PACE_MS (mặc định 15000): nghỉ giữa mỗi lệnh profile để preview online không chặn.
 * Xen kẽ A/B mỗi vòng. Mỗi file Liquid: tổng thời gian inclusive của các frame ngoài cùng cùng file (ms); cộng cả trang (liquid_template).
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const [urlPath = '/collections/all', runs = '3', out, themeA, themeB, store = 'dev-somehow.myshopify.com'] = process.argv.slice(2);
const FILES = [/^snippets\/product-card$/, /^snippets\/product-card-sizes$/, /^snippets\/responsive-image$/];
const PACE = +(process.env.PACE_MS || 15000);
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
function profile(theme) {
  const raw = execFileSync(process.platform === 'win32' ? 'shopify.cmd' : 'shopify', ['theme', 'profile', '--store', store, '--theme', theme, '--url', urlPath, '--json', '--no-color', '--store-password', process.env.STORE_PASSWORD], { encoding: 'utf8', maxBuffer: 1 << 28, shell: process.platform === 'win32' });
  const line = raw.split('\n').find((l) => l.startsWith('{"$schema"'));
  const sp = JSON.parse(line);
  const frames = sp.shared.frames;
  const res = { total: 0 };
  for (const p of sp.profiles) {
    res.total += (p.endValue - p.startValue) / 1e6;
    const stack = [];
    for (const e of p.events) {
      const f = frames[e.frame];
      if (e.type === 'O') stack.push({ f, at: e.at });
      else {
        const o = stack.pop();
        const file = (f.file || '').replace(/\.liquid$/, '');
        if (!stack.some((s) => (s.f.file || '') === (f.file || ''))) res[file] = (res[file] || 0) + (e.at - o.at) / 1e6;
      }
    }
  }
  const pick = { total: +res.total.toFixed(2) };
  for (const re of FILES) for (const k of Object.keys(res)) if (re.test(k)) pick[k] = +res[k].toFixed(2);
  return pick;
}
(async () => {
  const r = { urlPath, themeA, themeB, A: [], B: [] };
  for (let i = 0; i < +runs; i++) { r.A.push(profile(themeA)); await sleep(PACE); r.B.push(profile(themeB)); await sleep(PACE); }
  const med = (arr, k) => { const v = arr.map((x) => x[k]).filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const keys = new Set([...r.A, ...r.B].flatMap((x) => Object.keys(x)));
  r.median = {}; for (const k of keys) r.median[k] = { A: med(r.A, k), B: med(r.B, k) };
  if (out) fs.writeFileSync(out, JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r.median, null, 1));
})().catch((e) => { console.error('ERR', e.message.slice(0, 400)); process.exit(1); });
