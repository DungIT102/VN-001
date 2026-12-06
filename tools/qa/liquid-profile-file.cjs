// liquid-profile-file.cjs — chạy `shopify theme profile --json` N lần và tổng hợp thời gian Liquid (ms, inclusive) của các frame theo file.
// Chạy (từ repo root hoặc tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node tools/qa/liquid-profile-file.cjs <themeId> [url=/] [runs=3] [fileRegex=menu-drawer]
// In theo mỗi lần: tổng ms frame "section"/"snippet" có file khớp regex (thời gian inclusive, cộng các instance) và tổng profile.
const { execFileSync } = require('child_process');
const [themeId, url = '/', runsArg = '3', re = 'menu-drawer'] = process.argv.slice(2);
const rx = new RegExp(re);
const store = process.env.STORE_URL_HOST || 'dev-somehow.myshopify.com';
for (let r = 0; r < +runsArg; r++) {
  const out = execFileSync('shopify', ['theme', 'profile', '--url', url, '--theme', themeId, '--store', store, ...(process.env.STORE_PASSWORD ? ['--store-password', process.env.STORE_PASSWORD] : []), '--json'], { encoding: 'utf8', shell: true, maxBuffer: 1 << 28 });
  const jsonLine = out.split('\n').find((l) => l.startsWith('{"$schema"'));
  const sp = JSON.parse(jsonLine);
  const frames = sp.shared.frames;
  const res = {};
  let total = 0;
  for (const prof of sp.profiles) {
    const stack = [];
    const unit = prof.unit; const k = unit === 'microseconds' ? 1000 : unit === 'seconds' ? 1e-3 : unit === 'nanoseconds' ? 1e6 : 1;
    for (const e of prof.events) {
      if (e.type === 'O') stack.push(e);
      else { const o = stack.pop(); const f = frames[o.frame]; const d = (e.at - o.at) / k; if (!stack.length) total += d; if (f.file && rx.test(f.file) && (f.name === 'section' || f.name === 'liquid_template' || f.name === 'render' || f.name === 'snippet')) { const key = f.name + ' ' + f.file; res[key] = (res[key] || 0) + d; } }
    }
  }
  console.log(JSON.stringify({ run: r + 1, totalMs: +total.toFixed(2), matches: Object.fromEntries(Object.entries(res).map(([a, b]) => [a, +b.toFixed(2)])) }));
}
