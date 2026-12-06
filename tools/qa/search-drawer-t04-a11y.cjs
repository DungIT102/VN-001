/**
 * search-drawer-t04-a11y.cjs - PRD-09 AC-T04-A1: #SearchDrawer-Status live (MutationObserver) theo kich ban, aria-busy, focus giu o o nhap,
 * tuong phan dong tai/loi scheme 1-7, forced-colors (anh), axe dialog tung trang thai. Suggest gia lap bang page.route.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t04-a11y.cjs <outDir> <real.html> <noresults.html> [chromium|firefox]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const [OUT, realFile, noFile, engine = 'chromium'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const real = fs.readFileSync(realFile, 'utf8'); const none = fs.readFileSync(noFile, 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v).slice(0, 1800)); fs.writeFileSync(OUT + '/result-' + engine + '.json', JSON.stringify(R, null, 1)); };
const axe = async (page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('#SearchDrawer-Dialog').analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ')) }));
const ST = (page) => page.evaluate(() => ({ state: document.getElementById('SearchDrawer').dataset.state, busy: document.getElementById('SearchDrawer-Results').getAttribute('aria-busy'), status: document.getElementById('SearchDrawer-Status').textContent, focus: document.activeElement && (document.activeElement.id || document.activeElement.tagName), loadingHidden: document.getElementById('SearchDrawer-Loading').hidden, msg: document.getElementById('SearchDrawer-Message').hidden ? '' : document.getElementById('SearchDrawer-Message').textContent }));
(async () => {
  const { browser, page } = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
  const S = { mode: 'ok', body: real, delay: 0, reqs: 0 };
  await page.route(/search\/suggest/, async (route) => {
    S.reqs++; if (S.delay) await sleep(S.delay);
    if (S.mode === '500') return route.fulfill({ status: 500, contentType: 'text/html', body: 'err' }).catch(() => 0);
    return route.fulfill({ status: 200, contentType: 'text/html', body: S.body }).catch(() => 0);
  });
  await page.locator('[data-search-drawer-trigger]').first().click();
  await page.locator('#SearchDrawer-Input').waitFor({ state: 'visible' });
  await page.evaluate(() => {
    window.__live = []; window.__t0 = performance.now(); window.__busyLog = []; window.__focusLost = 0;
    const s = document.getElementById('SearchDrawer-Status'); const r = document.getElementById('SearchDrawer-Results');
    new MutationObserver(() => { if (s.textContent) window.__live.push({ t: Math.round(performance.now() - window.__t0), v: s.textContent }); }).observe(s, { childList: true, characterData: true, subtree: true });
    new MutationObserver(() => window.__busyLog.push({ t: Math.round(performance.now() - window.__t0), busy: r.getAttribute('aria-busy') })).observe(r, { attributes: true, attributeFilter: ['aria-busy'] });
    document.addEventListener('focusout', (e) => { if (e.target.id === 'SearchDrawer-Input') window.__focusLost++; });
  });
  const inp = page.locator('#SearchDrawer-Input'); await inp.click();
  const live = async () => page.evaluate(() => window.__live.splice(0));
  const step = async (name, fn, wait = 1500) => { await fn(); await sleep(wait); const l = await live(); const st = await ST(page); log('step:' + name, { liveWrites: l, nonEmpty: l.length, state: st }); return st; };

  // 1: "ab" -> 11 results
  S.mode = 'ok'; S.body = real;
  await step('type ab (results)', async () => { await page.keyboard.type('ab'); });
  const axeRes = await axe(page); log('axe:results', axeRes);
  await page.screenshot({ path: OUT + '/results.png' });
  // 2: "abc" same count
  await step('type c (same count, repeat)', async () => { await page.keyboard.type('c'); });
  // 3: busy snapshot (slow response) + 4 no results
  S.body = none; S.delay = 2500;
  await page.keyboard.type('d'); await sleep(900);
  const busySt = await ST(page); log('busy:state', busySt);
  log('axe:busy', await axe(page)); await page.screenshot({ path: OUT + '/busy.png' });
  await sleep(2500); const l3 = await live(); log('step:no results', { liveWrites: l3, state: await ST(page) });
  S.delay = 0;
  log('axe:noresults', await axe(page)); await page.screenshot({ path: OUT + '/noresults.png' });
  // 5: 500 error
  S.mode = '500';
  await step('type e (500 error)', async () => { await page.keyboard.type('e'); });
  log('axe:error', await axe(page)); await page.screenshot({ path: OUT + '/error.png' });
  // forced colors in error and busy
  await page.emulateMedia({ forcedColors: 'active' }); await sleep(200);
  await page.screenshot({ path: OUT + '/forced-error.png' });
  log('forced:error', await page.evaluate(() => { const m = document.getElementById('SearchDrawer-Message'); const s = getComputedStyle(m); return { color: s.color, bg: s.backgroundColor, visible: !m.hidden, rect: m.getBoundingClientRect().height }; }));
  // 5b: error again (repeat) -> announced once more
  await step('type f (500 again, repeat text)', async () => { await page.keyboard.type('f'); });
  await page.emulateMedia({ forcedColors: 'none' });
  // 6: clear all
  await step('clear all (Status empty)', async () => { await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); }, 800);
  log('axe:empty', await axe(page));
  // busy with old results under forced colors
  S.mode = 'ok'; S.body = real; S.delay = 0;
  await page.keyboard.type('ab'); await sleep(1500); await live();
  S.delay = 3000; await page.keyboard.type('c'); await sleep(900);
  await page.emulateMedia({ forcedColors: 'active' }); await sleep(200);
  log('forced:busy', await page.evaluate(() => { const m = document.getElementById('SearchDrawer-Loading'); const s = getComputedStyle(m); return { color: s.color, bg: s.backgroundColor, visible: !m.hidden, text: m.textContent }; }));
  await page.screenshot({ path: OUT + '/forced-busy.png' });
  await sleep(3000);
  log('forced:results', await page.evaluate(() => [...document.querySelectorAll('.predictive-search__tab')].map((t) => { const s = getComputedStyle(t); return t.getAttribute('aria-selected') + ' ' + s.textDecorationLine + ' ' + s.textDecorationColor + ' ' + s.textDecorationThickness; })));
  await page.screenshot({ path: OUT + '/forced-results.png' });
  await page.evaluate(() => document.querySelector('.predictive-search__tab').focus()); await sleep(100);
  log('forced:tab-focus', await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor; }));
  await page.screenshot({ path: OUT + '/forced-tabfocus.png' });
  await page.emulateMedia({ forcedColors: 'none' });
  await page.evaluate(() => document.getElementById('SearchDrawer-Input').focus());
  log('busyLog', await page.evaluate(() => window.__busyLog));
  log('focusLost', await page.evaluate(() => window.__focusLost));
  // 7: contrast loading/error per scheme (computed; opaque bg)
  const rows = await page.evaluate(() => {
    const cv = document.createElement('canvas').getContext('2d');
    const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const cr = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
    const d = document.getElementById('SearchDrawer-Dialog'); const out = [];
    const l = document.getElementById('SearchDrawer-Loading'); const m = document.getElementById('SearchDrawer-Message');
    const oh = [l.hidden, m.hidden]; l.hidden = false; m.hidden = false; if (!m.textContent) m.textContent = 'Sample error';
    for (let n = 1; n <= 7; n++) {
      [d, ...d.querySelectorAll('[class*="color-scheme-"]')].forEach((e) => { e.className = e.className.replace(/color-scheme-\d+/g, 'color-scheme-' + n); });
      const row = { scheme: n };
      for (const [k, el] of [['loading', l], ['error', m]]) { const s = getComputedStyle(el); let op = 1, e = el; while (e) { op *= +getComputedStyle(e).opacity; e = e.parentElement; } row[k] = { color: s.color, bg: s.backgroundColor, opacity: op, ratio: cr(rgba(s.color), rgba(s.backgroundColor)) }; }
      out.push(row);
    }
    l.hidden = oh[0]; m.hidden = oh[1];
    return out;
  });
  log('contrast', rows.map((r) => 's' + r.scheme + ' loading ' + r.loading.ratio + ' (' + r.loading.color + ' on ' + r.loading.bg + ', op ' + r.loading.opacity + ') error ' + r.error.ratio + ' (op ' + r.error.opacity + ')'));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
