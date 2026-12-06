/**
 * search-drawer-t01-a11y.cjs — PRD-09 AC-T01-A1: id trung, ten dialog (CDP AX), label input, showModal() + AX tree,
 * chen HTML /search/suggest vao #SearchDrawer-Results (tablist/tab/panel), axe (trang chu, dialog mo, sau chen), /search?q=a (h1, heading).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t01-a11y.cjs <outDir>
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const OUT = process.argv[2] || '.'; fs.mkdirSync(OUT, { recursive: true });
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v).slice(0, 1500)); fs.writeFileSync(OUT + '/result.json', JSON.stringify(R, null, 1)); };
const axe = async (page, inc) => { let b = new AxeBuilder({ page }).withTags(TAGS); if (inc) b = b.include(inc); EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
const dup = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[id]').forEach((e) => (c[e.id] = (c[e.id] || 0) + 1)); return { total: document.querySelectorAll('[id]').length, dups: Object.entries(c).filter(([, n]) => n > 1).map(([k, n]) => k + 'x' + n) }; });
const heads = (page) => page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.tagName + ':' + h.textContent.trim().slice(0, 40) + (h.closest('dialog') ? ' [dialog]' : '')));
const axTree = async (page, sel) => {
  const c = await page.context().newCDPSession(page); await c.send('Accessibility.enable');
  const { nodes } = await c.send('Accessibility.getFullAXTree');
  const dom = await c.send('DOM.getDocument', { depth: 0 }); const q = await c.send('DOM.querySelector', { nodeId: dom.root.nodeId, selector: sel });
  const d = await c.send('DOM.describeNode', { nodeId: q.nodeId });
  const own = nodes.find((n) => n.backendDOMNodeId === d.node.backendNodeId);
  return { own: own && { role: own.role && own.role.value, name: own.name && own.name.value, ignored: own.ignored }, nodes };
};
(async () => {
  const o = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  const { page, context } = o; await page.waitForTimeout(800);
  log('home:id', await dup(page));
  log('home:counts', await page.evaluate(() => ({ dialogs: [...document.querySelectorAll('dialog')].map((d) => d.id), searchDrawer: document.querySelectorAll('search-drawer').length, formsSearch: document.querySelectorAll('form[role=search]').length })));
  log('home:labelInfo', await page.evaluate(() => { const i = document.querySelector('#SearchDrawer-Input'); const l = document.querySelector('label[for=SearchDrawer-Input]'); const d = document.querySelector('#SearchDrawer-Dialog'); return { input: !!i, label: l && l.textContent.trim(), labelsProp: i && [...i.labels].map((x) => x.textContent.trim()), type: i && i.type, form: i && i.form && i.form.id, formRole: i && i.form && i.form.getAttribute('role'), dlgLabelledby: d && d.getAttribute('aria-labelledby'), dlgAriaLabel: d && d.getAttribute('aria-label'), title: d && d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby')) && document.getElementById(d.getAttribute('aria-labelledby')).outerHTML.slice(0, 200) }; }));
  await page.evaluate(() => document.querySelector('#SearchDrawer-Dialog').showModal()); await page.waitForTimeout(500);
  const ax = await axTree(page, '#SearchDrawer-Dialog');
  log('dialog:AX-own', ax.own);
  log('dialog:ariaSnapshot', await page.locator('#SearchDrawer-Dialog').ariaSnapshot());
  log('dialog:headings', await page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Dialog :is(h1,h2,h3,h4,h5,h6)')].map((h) => h.tagName + ':' + h.textContent.trim())));
  log('axe:dialogOpen:page', await axe(page));
  log('axe:dialogOpen:dialog', await axe(page, '#SearchDrawer-Dialog'));
  const url = new URL('/search/suggest?q=a&section_id=predictive-search&resources[type]=product,collection,page&resources[limit]=8&resources[limit_scope]=each', page.url()).href;
  const resp = await context.request.get(url); const html = await resp.text();
  fs.writeFileSync(OUT + '/suggest.html', html);
  log('suggest:status', { status: resp.status(), len: html.length });
  await page.evaluate((h) => { const d = document.createElement('div'); d.innerHTML = h; const sec = d.querySelector('#shopify-section-predictive-search') || d; document.querySelector('#SearchDrawer-Results').innerHTML = sec.innerHTML; }, html);
  log('suggest:structure', await page.evaluate(() => {
    const r = document.querySelector('#SearchDrawer-Results'); const tl = r.querySelector('[role=tablist]');
    const tabs = [...r.querySelectorAll('[role=tab]')].map((t) => { const p = document.getElementById(t.getAttribute('aria-controls')); return { id: t.id, selected: t.getAttribute('aria-selected'), tabindex: t.getAttribute('tabindex'), controls: t.getAttribute('aria-controls'), panelExists: !!p, panelRole: p && p.getAttribute('role'), panelLabelledby: p && p.getAttribute('aria-labelledby'), labelledbyMatches: !!p && p.getAttribute('aria-labelledby') === t.id, panelHidden: p && p.hidden }; });
    const m = r.querySelector('.predictive-search__message');
    return { hasTablist: !!tl, tablistName: tl && tl.getAttribute('aria-label'), tabs, panels: [...r.querySelectorAll('[role=tabpanel]')].map((p) => p.id + (p.hidden ? '[hidden]' : '')), message: m && m.textContent, count: r.querySelector('[data-results-count]') && r.querySelector('[data-results-count]').dataset.resultsCount };
  }));
  log('suggest:id', await dup(page));
  log('suggest:headings', await heads(page));
  log('suggest:ariaSnapshot', await page.locator('#SearchDrawer-Results').ariaSnapshot());
  log('axe:afterInsert:page', await axe(page));
  await page.goto(new URL('/search?q=a', page.url()).href, { waitUntil: 'load' }); await page.waitForTimeout(900);
  log('search:id', await dup(page));
  log('search:headings', await heads(page));
  log('search:h1', await page.evaluate(() => document.querySelectorAll('h1').length));
  log('search:forms', await page.evaluate(() => [...document.querySelectorAll('form')].map((f) => ({ id: f.id, role: f.getAttribute('role'), inputs: [...f.querySelectorAll('input:not([type=hidden])')].map((i) => ({ id: i.id, labels: [...i.labels].map((l) => l.textContent.trim()), aria: i.getAttribute('aria-label') })) }))));
  log('search:mains', await page.evaluate(() => document.querySelectorAll('main,[role=main]').length));
  log('axe:search', await axe(page));
  await o.browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
