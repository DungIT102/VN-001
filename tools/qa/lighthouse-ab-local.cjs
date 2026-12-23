// lighthouse-ab-local.cjs — so Lighthouse trước/sau, đo xen kẽ hai theme dev trên máy (A 9250 -> proxy 9243, B 9239 -> proxy 9242); tự bật và tắt hai proxy.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/lighthouse-ab-local.cjs "/cart" mobile,desktop 5 <outDir tuyệt đối>; giỏ: env CART_VARIANT_IDS=a,b. In từng lượt và trung vị; gặp 429 thì dừng.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const TOOLS = require('path').join(__dirname, '..');
const [, , PAGE = '/', FORMS = 'mobile,desktop', RUNS = '5', S] = process.argv;
if (!S) throw new Error('Thiếu outDir');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const proxy = (port, upstream) => spawn(process.execPath, ['qa/gzip-proxy.mjs', String(port), upstream], { cwd: TOOLS, env: { ...process.env, H2: '1' }, stdio: 'ignore' });
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const LEGS = { A: 'https://127.0.0.1:9243', B: 'https://127.0.0.1:9242' };

(async () => {
  const proxies = [proxy(9243, 'http://127.0.0.1:9250'), proxy(9242, 'http://127.0.0.1:9239')];
  await pause(3000);
  try {
    for (const form of FORMS.split(',')) {
      const rows = { A: [], B: [] };
      for (let run = 1; run <= +RUNS; run++) {
        for (const leg of ['A', 'B']) {
          const out = `${S}/${form}-${leg}-${run}`;
          const child = spawnSync(process.execPath, ['qa/lighthouse-store-cookie.mjs', PAGE, form, '1', out], {
            cwd: TOOLS, encoding: 'utf8', timeout: 170000,
            env: { ...process.env, STORE_URL: LEGS[leg], NODE_EXTRA_CA_CERTS: `${TOOLS}/qa/.state/proxy-cert.pem`, BLOCK: 'theme', MSYS_NO_PATHCONV: '1' },
          });
          const file = fs.existsSync(out) && fs.readdirSync(out).find((name) => name.startsWith('lh-'));
          if (child.status !== 0 || !file) {
            console.log('FAIL', form, leg, run, child.status, (child.stderr || '').slice(-400), (child.stdout || '').slice(-400));
            if (/429/.test(child.stderr + child.stdout)) return;
            continue;
          }
          const lhr = JSON.parse(fs.readFileSync(`${out}/${file}`, 'utf8'));
          const network = lhr.audits['network-requests'].details.items;
          const doc = network.find((item) => item.resourceType === 'Document');
          const row = {
            perf: Math.round(lhr.categories.performance.score * 100),
            a11y: Math.round(lhr.categories.accessibility.score * 100),
            lcp: Math.round(lhr.audits['largest-contentful-paint'].numericValue),
            fcp: Math.round(lhr.audits['first-contentful-paint'].numericValue),
            cls: +lhr.audits['cumulative-layout-shift'].numericValue.toFixed(3),
            status: doc.statusCode,
            docKB: Math.round(doc.resourceSize / 1024),
            ttfb: Math.round(lhr.audits['server-response-time']?.numericValue || 0),
            requests: network.length,
          };
          rows[leg].push(row);
          console.log(form, leg, run, JSON.stringify(row));
          await pause(5000);
        }
      }
      for (const key of ['perf', 'a11y', 'lcp', 'fcp', 'cls', 'ttfb', 'requests']) console.log('MEDIAN', form, key, 'A', median(rows.A.map((r) => r[key])), 'B', median(rows.B.map((r) => r[key])));
    }
  } finally {
    proxies.forEach((p) => p.kill());
  }
})();
