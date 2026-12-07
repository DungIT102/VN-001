const { execFileSync } = require('child_process');
const [themeId, url = '/', runsArg = '5'] = process.argv.slice(2);
const rows = [];
for (let r = 0; r < +runsArg; r++) {
  const out = execFileSync('shopify', ['theme', 'profile', '--url', url, '--theme', themeId, '--store', 'dev-somehow.myshopify.com', '--json'], { encoding: 'utf8', shell: true, maxBuffer: 1 << 28 });
  const sp = JSON.parse(out.split('\n').find((l) => l.startsWith('{"$schema"')));
  const frames = sp.shared.frames;
  const res = { footerSection: 0, 'loc:toggle+dialog(in footer)': 0, newsletter: 0, social: 0, other: 0, locAll: 0 };
  for (const prof of sp.profiles) {
    const k = prof.unit === 'microseconds' ? 1000 : prof.unit === 'seconds' ? 1e-3 : prof.unit === 'nanoseconds' ? 1e6 : 1;
    const stack = [];
    for (const e of prof.events) {
      if (e.type === 'O') stack.push(e);
      else {
        const o = stack.pop(); const f = frames[o.frame]; const d = (e.at - o.at) / k;
        const inFooter = stack.some((s) => /site-footer/.test(frames[s.frame].file || '') && frames[s.frame].name === 'section');
        const isFooterSec = /site-footer/.test(f.file || '') && f.name === 'section';
        if (isFooterSec) res.footerSection += d;
        if (/localization-form/.test(f.file || '') && f.name === 'liquid_template') { res.locAll += d; if (inFooter) res['loc:toggle+dialog(in footer)'] += d; }
        if (inFooter && /newsletter-form/.test(f.file || '') && f.name === 'liquid_template') res.newsletter += d;
        if (inFooter && /social-icons/.test(f.file || '') && f.name === 'liquid_template') res.social += d;
      }
    }
  }
  res.other = res.footerSection - res['loc:toggle+dialog(in footer)'] - res.newsletter - res.social;
  rows.push(Object.fromEntries(Object.entries(res).map(([a, b]) => [a, +b.toFixed(2)])));
  console.log(JSON.stringify({ run: r + 1, ...rows[r] }));
}
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log('MEDIAN', JSON.stringify(Object.fromEntries(Object.keys(rows[0]).map((k) => [k, med(rows.map((x) => x[k]))]))));
