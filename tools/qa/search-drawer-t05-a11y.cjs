/**
 * search-drawer-t05-a11y.cjs - PRD-09 AC-T05-A1: chuoi dai 1,5x o viewport 320: 0 cuon ngang, ten truy cap dung chuoi moi, Results khong bi day, axe.
 * Hai bien the: "spaced" (chuoi + 1/2 chuoi, co dau cach) va "word" (1 tu dai khong dau cach, 1,5x do dai). Suggest gia lap bang page.route.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t05-a11y.cjs <outDir> <real.html> <noresults.html> [chromium]
 */
const fs = require('fs');
const { openPreview, safeGoto } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const [OUT, realFile, noFile, engine = 'chromium'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const real = fs.readFileSync(realFile, 'utf8'); const none = fs.readFileSync(noFile, 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v).slice(0, 2500)); fs.writeFileSync(OUT + '/result-' + engine + '.json', JSON.stringify(R, null, 1)); };
const axe = async (page, inc) => { let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']); b = inc ? b.include(inc) : b.exclude('#preview-bar-iframe'); return (await b.analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ')) })); };

// Browser-side: lengthen texts/attrs. mode: spaced|word. Returns map of expected strings.
const LONGIFY = ({ mode, items }) => {
  const L = (s) => { s = (s || '').trim() || 'Text'; const n = Math.ceil(s.length * 1.5); return mode === 'word' ? 'W'.repeat(n) : (s + ' ' + s).slice(0, n + 0); };
  const exp = {};
  for (const [name, sel, attr] of items) {
    const els = [...document.querySelectorAll(sel)].filter((e) => attr || e.getClientRects().length || e.hidden);
    els.slice(0, 3).forEach((el, i) => {
      if (attr) { const v = el.getAttribute(attr) || ''; if (!el.dataset.orig_ + attr) el.dataset['o' + attr.replace(/\W/g, '')] = el.dataset['o' + attr.replace(/\W/g, '')] || v; const o = el.dataset['o' + attr.replace(/\W/g, '')] || v; const nv = L(o); el.setAttribute(attr, nv); exp[name + i] = nv; }
      else {
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const ts = []; while (w.nextNode()) if (w.currentNode.nodeValue.trim()) ts.push(w.currentNode);
        if (!el.dataset.otext) el.dataset.otext = JSON.stringify(ts.map((t) => t.nodeValue)); const orig = JSON.parse(el.dataset.otext);
        ts.forEach((t, k) => { t.nodeValue = L(orig[k] !== undefined ? orig[k] : t.nodeValue); });
        exp[name + i] = el.textContent.trim().replace(/\s+/g, ' ');
      }
    });
  }
  return exp;
};
const DRAWER_ITEMS = [
  ['dialogTitle', '#SearchDrawer-Dialog-title'], ['label', 'label[for=SearchDrawer-Input]'], ['placeholder', '#SearchDrawer-Input', 'placeholder'],
  ['formAria', '#SearchDrawer-Form', 'aria-label'], ['closeAria', '#SearchDrawer-Dialog .overlay-dialog__close', 'aria-label'],
  ['heading', '.search-drawer__heading'], ['popLink', '.search-drawer__link'], ['cardTitle', '#SearchDrawer-Empty .search-result-card__title'], ['cardPrice', '#SearchDrawer-Empty .search-result-card__price'],
  ['tab', '.predictive-search__tab'], ['tablistAria', '.predictive-search__tabs', 'aria-label'], ['rLink', '.predictive-search__link'],
  ['rCardTitle', '.predictive-search__panel:not([hidden]) .search-result-card__title'], ['rCardPrice', '.predictive-search__panel:not([hidden]) .search-result-card__price'],
  ['noRes', '.predictive-search__message'],
];
const MEASURE = (extra) => {
  const w = (el) => el ? { sw: el.scrollWidth, cw: el.clientWidth, over: el.scrollWidth > el.clientWidth } : null;
  const top = (id) => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null; };
  const d = document.getElementById('SearchDrawer-Dialog');
  const out = { vw: innerWidth, doc: w(document.documentElement), body: w(document.body), panel: w(d && d.querySelector('.overlay-dialog__panel')), body2: w(d && d.querySelector('.overlay-dialog__body')), results: w(document.getElementById('SearchDrawer-Results')), dialog: w(d), resultsTop: top('SearchDrawer-Results') };
  // any descendant of dialog overflowing the panel horizontally
  const p = d && d.querySelector('.overlay-dialog__panel'); const pr = p && p.getBoundingClientRect();
  out.escapees = p ? [...d.querySelectorAll('*')].filter((e) => { if (!e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > pr.right + 1 || r.left < pr.left - 1); }).slice(0, 6).map((e) => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right) + '>' + Math.round(pr.right)) : [];
  // clipped text: element with own text whose scrollHeight > clientHeight with overflow hidden, or overflow-hidden ancestors
  out.clipped = [...document.querySelectorAll('#SearchDrawer-Dialog *')].filter((e) => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return (s.overflowX !== 'visible' || s.overflowY !== 'visible') && e.className && !/overlay-dialog__(body|panel)|dialog$/.test(e.className) && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) && s.overflow !== 'auto'; }).slice(0, 6).map((e) => e.className + ' ' + e.scrollWidth + 'x' + e.scrollHeight + ' vs ' + e.clientWidth + 'x' + e.clientHeight);
  for (const id of ['SearchDrawer-Loading', 'SearchDrawer-Message']) { const e = document.getElementById(id); if (e && !e.hidden) { const r = e.getBoundingClientRect(); out[id] = { h: Math.round(r.height), w: Math.round(r.width), sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, ov: getComputedStyle(e).overflow }; } }
  return out;
};
(async () => {
  const { browser, page } = await openPreview({ path: '/', browserName: engine, viewport: { width: 320, height: 700 } });
  const S = { mode: 'ok', body: real, delay: 0 };
  await page.route(/search\/suggest/, async (route) => {
    if (S.delay) await sleep(S.delay);
    if (S.mode === '500') return route.fulfill({ status: 500, contentType: 'text/html', body: 'err' }).catch(() => 0);
    return route.fulfill({ status: 200, contentType: 'text/html', body: S.body }).catch(() => 0);
  });
  const trig = page.locator('[data-search-drawer-trigger]').first();
  const AXN = async (sel, idx = 0) => page.evaluate(async ([s, i]) => ({ s, i }), [sel, idx]).then(async () => {
    const c = await page.context().newCDPSession(page);
    const { root } = await c.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await c.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: sel });
    if (!nodeIds[idx]) { await c.detach(); return null; }
    const { nodes } = await c.send('Accessibility.getPartialAXTree', { nodeId: nodeIds[idx], fetchRelatives: false });
    await c.detach(); const n = nodes[0]; return n && { role: n.role && n.role.value, name: n.name && n.name.value };
  });
  const names = async (exp) => ({
    trigger: await AXN('[data-search-drawer-trigger]'), close: await AXN('#SearchDrawer-Dialog .overlay-dialog__close'), input: await AXN('#SearchDrawer-Input'),
    dialog: await AXN('#SearchDrawer-Dialog'), formSearch: await AXN('#SearchDrawer-Form'),
    tab0: await AXN('.predictive-search__tab', 0), tab1: await AXN('.predictive-search__tab', 1), tab2: await AXN('.predictive-search__tab', 2),
    panel0: await AXN('.predictive-search__panel', 0), tablist: await AXN('.predictive-search__tabs'),
  });

  // baseline names
  await trig.click(); await page.locator('#SearchDrawer-Input').waitFor({ state: 'visible' }); await sleep(500);
  log('base:empty', await page.evaluate(MEASURE)); const baseTop = (await page.evaluate(MEASURE)).resultsTop;
  const trigItem = [['trigAria', '[data-search-drawer-trigger]', 'aria-label']];
  const trigHasAria = await page.evaluate(() => !!document.querySelector('[data-search-drawer-trigger]').getAttribute('aria-label'));
  log('trigger:hasAriaLabel', trigHasAria);
  await page.locator('#SearchDrawer-Input').click(); await page.keyboard.type('ab'); await sleep(1800);
  log('base:results', await page.evaluate(MEASURE)); const baseNames = await names(); log('base:names', baseNames);

  for (const mode of ['spaced', 'word']) {
    // restore results (fresh) each variant: retype
    const exp = await page.evaluate(LONGIFY, { mode, items: DRAWER_ITEMS.concat(trigItem) });
    await sleep(200);
    log(mode + ':expected', exp);
    const m = await page.evaluate(MEASURE); log(mode + ':measure:results', m);
    await page.screenshot({ path: OUT + '/' + mode + '-results.png' });
    const nm = await names(); log(mode + ':names', nm);
    // compare to expected strings
    const cmp = {
      trigger: [nm.trigger && nm.trigger.name, exp.trigAria0], close: [nm.close.name, exp.closeAria0], dialog: [nm.dialog.name, exp.dialogTitle0],
      form: [nm.formSearch.name, exp.formAria0], tab0: [nm.tab0.name, exp.tab0], tab1: [nm.tab1.name, exp.tab1], tab2: [nm.tab2.name, exp.tab2], panel0: [nm.panel0.name, exp.tab0], tablist: [nm.tablist.name, exp.tablistAria0],
      input: [nm.input.name, exp.label0],
    };
    log(mode + ':nameMatch', Object.fromEntries(Object.entries(cmp).map(([k, [a, b]]) => [k, { ok: a === b, ax: (a || '').slice(0, 40), exp: (b || '').slice(0, 40) }])));
    log(mode + ':axe:results', await axe(page, '#SearchDrawer-Dialog'));
    // empty-state view: clear input (restore empty), measure
    await page.locator('#SearchDrawer-Input').fill(''); await sleep(700); log(mode + ':measure:empty', await page.evaluate(MEASURE));
    await page.screenshot({ path: OUT + '/' + mode + '-empty.png' });
    // loading + message in stack: results shown, force strip with long text
    await page.locator('#SearchDrawer-Input').fill('abc'); await sleep(1800);
    const t0 = (await page.evaluate(MEASURE)).resultsTop;
    const strip = await page.evaluate(({ mode }) => {
      const L = document.getElementById('SearchDrawer-Loading'); const M = document.getElementById('SearchDrawer-Message');
      const mk = (s) => { const n = Math.ceil(s.length * 1.5); return mode === 'word' ? 'W'.repeat(n) : (s + ' ' + s).slice(0, n); };
      const top = () => Math.round(document.getElementById('SearchDrawer-Results').getBoundingClientRect().top * 10) / 10;
      const o = {}; o.before = top();
      L.dataset.o = L.dataset.o || L.textContent; L.textContent = mk(L.dataset.o) + ' ' + mk('Searching more words for the user please wait'); L.hidden = false; o.loadingShown = top();
      const lr = L.getBoundingClientRect(); o.loading = { h: Math.round(lr.height), sw: L.scrollWidth, cw: L.clientWidth, sh: L.scrollHeight, ch: L.clientHeight };
      L.hidden = true; M.textContent = mk('Something went wrong. Please try again.'); M.hidden = false; o.messageShown = top();
      const mr = M.getBoundingClientRect(); o.message = { h: Math.round(mr.height), sw: M.scrollWidth, cw: M.clientWidth, sh: M.scrollHeight, ch: M.clientHeight };
      o.doc = document.documentElement.scrollWidth; o.panelSW = document.querySelector('#SearchDrawer-Dialog .overlay-dialog__panel').scrollWidth; o.panelCW = document.querySelector('#SearchDrawer-Dialog .overlay-dialog__panel').clientWidth;
      return o;
    }, { mode });
    log(mode + ':strip', Object.assign({ resultsTopBaseline: t0 }, strip));
    await page.screenshot({ path: OUT + '/' + mode + '-strip.png' });
    log(mode + ':axe:strip', await axe(page, '#SearchDrawer-Dialog'));
    await page.evaluate(() => { document.getElementById('SearchDrawer-Message').hidden = true; });
    // reload fresh drawer content for next variant
    if (mode === 'spaced') { await page.locator('#SearchDrawer-Input').fill('ab'); await sleep(1800); }
  }
  // no-results and real 500 with long text via real code paths
  S.body = none; await page.locator('#SearchDrawer-Input').fill('zz'); await sleep(1800);
  await page.evaluate(LONGIFY, { mode: 'word', items: [['noRes', '.predictive-search__message']] });
  log('noresults:word', await page.evaluate(MEASURE)); await page.screenshot({ path: OUT + '/word-noresults.png' });
  log('axe:noresults', await axe(page, '#SearchDrawer-Dialog'));
  S.mode = '500'; await page.locator('#SearchDrawer-Input').fill('zzz'); await sleep(1800);
  await page.evaluate(() => { const M = document.getElementById('SearchDrawer-Message'); M.textContent = 'W'.repeat(Math.ceil(M.textContent.length * 1.5)); });
  log('error500:word', await page.evaluate(MEASURE)); await page.screenshot({ path: OUT + '/word-error.png' });
  log('axe:error', await axe(page, '#SearchDrawer-Dialog'));

  // /search page
  await safeGoto(page, (process.env.QA_BASE || 'http://127.0.0.1:9239') + '/search?q=a');
  await sleep(900);
  const sMeasure = () => page.evaluate(() => ({ vw: innerWidth, doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, main: (document.querySelector('main') || {}).scrollWidth, mainCW: (document.querySelector('main') || {}).clientWidth, overflowers: [...document.querySelectorAll('main *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map((e) => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right)) }));
  log('search:base', await sMeasure());
  const SI = [['title', '.main-search__title'], ['submit', '.main-search__form button[type=submit]'], ['count', '.main-search__count'], ['pageLink', '.main-search__page-link'], ['pageStatus', '.main-search__page-status'], ['formAria', '.main-search__form', 'aria-label'], ['navAria', '.main-search__pagination', 'aria-label'], ['label', '.main-search__form label'], ['ph', '.main-search__input', 'placeholder'], ['cardTitle', '.main-search .search-result-card__title'], ['cardPrice', '.main-search .search-result-card__price'], ['link', '.main-search__link']];
  for (const mode of ['spaced', 'word']) {
    const exp = await page.evaluate(LONGIFY, { mode, items: SI }); await sleep(200);
    log('search:' + mode, await sMeasure());
    const nm = { form: await AXN('.main-search__form'), submit: await AXN('.main-search__form button[type=submit]'), input: await AXN('.main-search__input'), nav: await AXN('.main-search__pagination'), pl: await AXN('.main-search__page-link') };
    log('search:' + mode + ':names', { nm, ok: { form: nm.form.name === exp.formAria0, submit: nm.submit.name === exp.submit0, input: nm.input.name === exp.label0, nav: nm.nav && nm.nav.name === exp.navAria0, pl: nm.pl && nm.pl.name === exp.pageLink0 } });
    await page.screenshot({ path: OUT + '/search-' + mode + '.png', fullPage: true });
    log('search:' + mode + ':axe', await axe(page));
  }
  await browser.close();
})().catch((e) => { console.error('ERR', e.message, e.stack); process.exit(1); });
