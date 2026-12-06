/**
 * search-drawer-t04-cls.cjs - PRD-09 AC-T04-P1: CLS (rieng hadRecentInput) theo kich ban, chan font, 1440 + 375, Chromium.
 * Kich ban: a mo/dong x3; b empty->tai(tre 600ms)->co ket qua; e busy khi con ket qua cu; f doi tab x3; c ->khong ket qua; d ->loi 500; g loi->ket qua.
 * Chay: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node tools/qa/search-drawer-t04-cls.cjs <outDir> <real.html>
 * Khong-ket-qua: goi that q=zzzzqx 1 lan, luu <outDir>/noresults.html cho lan sau.
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true });
const real = fs.readFileSync(process.argv[3], 'utf8');
const nrFile = path.join(outDir, 'noresults.html');
let none = fs.existsSync(nrFile) ? fs.readFileSync(nrFile, 'utf8') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OBS = () => {
  window.__ls = []; window.__inp = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).join('.') : '') : null);
  for (const t of ['pointerdown', 'click', 'keydown', 'change', 'input']) addEventListener(t, () => window.__inp.push(performance.now()), true);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const prior = window.__inp.filter((x) => x <= e.startTime); const last = prior.length ? prior[prior.length - 1] : null;
    window.__ls.push({ t: +e.startTime.toFixed(0), v: +e.value.toFixed(5), input: e.hadRecentInput, afterInputMs: last === null ? null : +(e.startTime - last).toFixed(0), src: (e.sources || []).map((s) => d(s.node)) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const out = [];
  for (const w of [1440, 375]) {
    const { browser, context, page } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: w, height: 900 } });
    const res = { vw: w, scenarios: {}, errors: [] };
    try {
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
      let mode = 'ok', delay = 0, realCalls = 0;
      await page.route(/search\/suggest/, async (route) => {
        if (delay) await sleep(delay);
        if (mode === '500') return route.fulfill({ status: 500, body: 'x' }).catch(() => 0);
        if (mode === 'none') {
          if (!none) { realCalls++; const r = await route.fetch(); none = await r.text(); fs.writeFileSync(nrFile, none); }
          return route.fulfill({ status: 200, contentType: 'text/html', body: none }).catch(() => 0);
        }
        return route.fulfill({ status: 200, contentType: 'text/html', body: real }).catch(() => 0);
      });
      await page.evaluate(OBS);
      let prev = 0;
      const end = async (name, extra = {}) => {
        const all = await page.evaluate(() => window.__ls); const s = all.slice(prev); prev = all.length;
        const ni = s.filter((e) => !e.input);
        res.scenarios[name] = { cls: +ni.reduce((a, e) => a + e.v, 0).toFixed(5), clsNoExempt: +s.reduce((a, e) => a + e.v, 0).toFixed(5), n: s.length, shiftsNoInput: ni, shiftsWithInput: s.filter((e) => e.input), ...extra };
      };
      const mark = async () => { prev = (await page.evaluate(() => window.__ls)).length; };
      const trig = page.locator('[data-search-drawer-trigger]:visible').first();
      const inp = page.locator('#SearchDrawer-Input');
      const state = () => page.evaluate(() => ({ results: document.getElementById('SearchDrawer-Results').textContent.trim().slice(0, 40), msg: !document.getElementById('SearchDrawer-Message').hidden && document.getElementById('SearchDrawer-Message').textContent.trim(), loading: !document.getElementById('SearchDrawer-Loading').hidden, tabs: document.querySelectorAll('.predictive-search__tab').length }));
      await sleep(1500); await mark();
      const oc = [];
      for (let i = 0; i < 3; i++) { await trig.click(); await inp.waitFor({ state: 'visible' }); await sleep(800); oc.push(await page.evaluate(() => !!document.querySelector('dialog[open] #SearchDrawer-Input'))); await page.keyboard.press('Escape'); await sleep(800); oc.push(await page.evaluate(() => !document.querySelector('dialog[open] #SearchDrawer-Input'))); }
      await end('a_open_close_x3', { ok: oc });
      await trig.click(); await inp.waitFor({ state: 'visible' }); await sleep(800);
      await mark(); mode = 'ok'; delay = 600; await inp.click(); await page.keyboard.type('a'); await sleep(2500);
      await end('b_empty_loading_results', { st: await state() });
      await mark(); delay = 1500; await page.keyboard.type('b'); await sleep(400); const sbusy = await state(); await sleep(3000);
      await end('e_busy_stale_to_results', { st: { during: sbusy, after: await state() } });
      await mark(); for (const i of [1, 2, 0]) { await page.locator('.predictive-search__tab').nth(i).click(); await sleep(500); }
      await end('f_tabs_x3', { st: await state() });
      await mark(); mode = 'none'; delay = 600; await inp.click(); await inp.fill(''); await sleep(400); await page.keyboard.type('zzzzqx'); await sleep(3000);
      await end('c_results_to_none', { st: await state(), realCalls });
      await mark(); mode = '500'; await inp.fill(''); await sleep(400); await page.keyboard.type('abc'); await sleep(3000);
      await end('d_none_to_error', { st: await state() });
      await mark(); mode = 'ok'; await inp.fill(''); await sleep(400); await page.keyboard.type('cde'); await sleep(3000);
      await end('g_error_to_results', { st: await state() });
    } catch (e) { res.errors.push(String(e).slice(0, 300)); }
    out.push(res); await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(out, null, 1));
  const sum = out.map((r) => ({ vw: r.vw, errors: r.errors, sc: Object.fromEntries(Object.entries(r.scenarios).map(([k, v]) => [k, { cls: v.cls, all: v.clsNoExempt, n: v.n, src: [...new Set(v.shiftsNoInput.concat(v.shiftsWithInput).flatMap((e) => e.src))], st: v.st }])) }));
  console.log(JSON.stringify(sum));
})().catch((e) => { console.error(e); process.exit(1); });
