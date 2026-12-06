/**
 * search-drawer-t04-fidelity.cjs - PRD-09 T04-N1: 5 trang thai (empty, tai, ket qua, khong ket qua, loi) x 1440/375: rect Results/tab/luoi, dong tai/loi/khong ket qua, hover/focus.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t04-fidelity.cjs <outDir> <real.html luu san>
 * Co ket qua = phan hoi luu san (route); khong ket qua = 1 goi that q=zzzzqx; tai = tre 3 s; loi = status 500.
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const outDir = process.argv[2] || '.'; fs.mkdirSync(outDir, { recursive: true });
const realHtml = fs.readFileSync(process.argv[3], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const measure = () => page_eval;
let page_eval;
(async () => {
  const out = {};
  for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: w, height: 900 } });
    let mode = 'ok';
    await page.route(/search\/suggest/, async (route) => {
      const q = new URL(route.request().url()).searchParams.get('q');
      if (mode === 'slow') { await sleep(3000); return route.fulfill({ status: 200, contentType: 'text/html', body: realHtml }).catch(() => 0); }
      if (mode === '500') return route.fulfill({ status: 500, body: 'x' }).catch(() => 0);
      if (q === 'zzzzqx') return route.continue().catch(() => 0);
      return route.fulfill({ status: 200, contentType: 'text/html', body: realHtml }).catch(() => 0);
    });
    await page.locator('[data-search-drawer-trigger]').first().click();
    const inp = page.locator('#SearchDrawer-Input'); await inp.waitFor({ state: 'visible' }); await sleep(700);
    const snap = (name) => page.evaluate(() => {
      const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), h: +r.height.toFixed(1), w: +r.width.toFixed(1) }; };
      const q = (s) => document.querySelector(s);
      const form = q('#SearchDrawer-Input').closest('form');
      const res = q('#SearchDrawer-Results'); const f = form.getBoundingClientRect();
      const o = { form: R(form), results: R(res), resGapFromForm: +(res.getBoundingClientRect().top - f.bottom).toFixed(1), ariaBusy: res.getAttribute('aria-busy'), resOpacity: getComputedStyle(res).opacity };
      const tabs = q('.predictive-search__tabs'); if (tabs) {
        const tl = [...tabs.querySelectorAll('[role=tab]')]; o.tabsRow = R(tabs); o.tab0 = R(tl[0]);
        const sel = tl.find((t) => t.getAttribute('aria-selected') === 'true') || tl[0];
        const ul = sel.getBoundingClientRect(); const g = q('.predictive-search__grid'); o.grid = R(g);
        if (g) o.underlineToGrid = +(g.getBoundingClientRect().top - ul.bottom).toFixed(1);
        o.tabCount = tl.length;
      }
      for (const id of ['Loading', 'Message', 'Empty']) {
        const e = document.getElementById('SearchDrawer-' + id); if (!e || e.hidden) continue;
        const s = getComputedStyle(e); const b = e.getBoundingClientRect(); const lh = parseFloat(s.lineHeight);
        const rg = document.createRange(); rg.selectNodeContents(e); const rects = [...rg.getClientRects()];
        const lines = new Set(rects.map((r) => Math.round(r.top))).size;
        o[id] = { text: e.textContent.trim().slice(0, 60), top: +b.top.toFixed(1), h: +b.height.toFixed(1), toFormBottom: +(b.top - f.bottom).toFixed(1), toResultsTop: +(res.getBoundingClientRect().top - b.bottom).toFixed(1), lines, fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, color: s.color, opacity: s.opacity, textTransform: s.textTransform, animation: s.animationName, hasSvg: !!e.querySelector('svg,img') };
      }
      const nr = q('#SearchDrawer-Results'); const nrText = nr.textContent.trim();
      o.resultsText = nrText.slice(0, 80);
      const body = getComputedStyle(document.body); o.bodyMd = (() => { const t = document.createElement('p'); t.className = 'body-md'; document.body.append(t); const s = getComputedStyle(t); const v = { fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, color: s.color }; t.remove(); return v; })();
      o.textColor = getComputedStyle(q('#SearchDrawer-Input')).color; o.docScrollW = [document.documentElement.scrollWidth, innerWidth];
      return o;
    });
    const R = {};
    R.empty = await snap(); await page.screenshot({ path: path.join(outDir, w + '-1-empty.png') });
    mode = 'slow'; await inp.click(); await page.keyboard.type('a'); await sleep(900);
    R.loading = await snap(); await page.screenshot({ path: path.join(outDir, w + '-2-loading.png') });
    await sleep(3000); R.results = await snap(); await page.screenshot({ path: path.join(outDir, w + '-3-results.png') });
    // hover / focus on results
    const card = page.locator('.search-result-card__link').first();
    const hv = async (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return { color: s.color, textDecoration: s.textDecorationLine, bg: s.backgroundColor, opacity: s.opacity, transform: s.transform }; });
    if (await card.count()) {
      const before = await hv(card); await card.hover(); await sleep(300); const after = await hv(card);
      const tb = page.locator('.predictive-search__tab').nth(1);
      const tb0 = await hv(tb); await tb.hover(); await sleep(300); const tb1 = await hv(tb);
      R.hover = { card: { before, after }, tab: { before: tb0, after: tb1 } };
      await page.mouse.move(5, 5); await page.screenshot({ path: path.join(outDir, w + '-3b-hover-card.png') });
    }
    mode = 'ok'; await inp.fill(''); await sleep(500); await inp.click(); await page.keyboard.type('zzzzqx'); await sleep(2500);
    R.noResults = await snap(); await page.screenshot({ path: path.join(outDir, w + '-4-noresults.png') });
    mode = '500'; await inp.fill(''); await sleep(500); await page.keyboard.type('abc'); await sleep(1500);
    R.error = await snap(); await page.screenshot({ path: path.join(outDir, w + '-5-error.png') });
    // focus-visible
    const fv = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return { focusVisible: e.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, offset: s.outlineOffset, boxShadow: s.boxShadow }; });
    mode = 'ok'; await inp.fill('a'); await sleep(1200);
    await page.keyboard.press('Tab'); R.focusAfterInputTab = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { el: e.tagName + '.' + e.className + '[' + (e.id || '') + ']', fv: e.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor }; });
    await page.screenshot({ path: path.join(outDir, w + '-6-focus-next.png') });
    await inp.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); R.focusInput = await fv(inp);
    const tab0 = page.locator('.predictive-search__tab').first();
    if (await tab0.count()) { await tab0.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft'); R.focusTab = await fv(tab0); await page.screenshot({ path: path.join(outDir, w + '-7-focus-tab.png') }); }
    out[w] = R; await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
