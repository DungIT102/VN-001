/**
 * search-drawer-t03b-a11y.cjs — PRD-09 AC-T03b-A1: focus o o nhap khi ket qua thay, tab roving/mui ten/Home/End, aria-selected,
 * panel hidden, Tab vao panel, CDP AX, axe (tab 1/2/3), id trung, Esc trong o co chu.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t03b-a11y.cjs <real.html> <out.json> [chromium|firefox]
 * Phan hoi suggest lay tu <real.html> qua page.route (khong goi that).
 */
const fs = require('fs');
const { openPreview } = require(__dirname + '/preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const axe = async (page) => { let b = new AxeBuilder({ page }).withTags(TAGS); EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
const ae = (page) => page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, id: a.id, role: a.getAttribute('role'), href: a.getAttribute('href'), caret: a.selectionStart, val: a.value }; });
const tabsState = (page) => page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Results [role=tab]')].map((t) => { const p = document.getElementById(t.getAttribute('aria-controls')); return { id: t.id, sel: t.getAttribute('aria-selected'), ti: t.getAttribute('tabindex'), ctrl: !!p, panelHidden: p && p.hidden, panelLbl: p && p.getAttribute('aria-labelledby'), panelRole: p && p.getAttribute('role') }; }));
const dups = (page) => page.evaluate(() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => (m[e.id] = (m[e.id] || 0) + 1)); return Object.entries(m).filter(([, c]) => c > 1); });
const res = (page) => page.waitForFunction(() => document.querySelector('search-drawer').dataset.state === 'results', null, { timeout: 8000 }).catch(() => 0);
(async () => {
  const [realFile, outFile, bn = 'chromium'] = process.argv.slice(2);
  const real = fs.readFileSync(realFile, 'utf8');
  const out = { bn, at: new Date().toISOString() };
  const { browser, context, page } = await openPreview({ path: '/', browserName: bn, viewport: { width: 1440, height: 900 } });
  try {
    await page.route(/search\/suggest/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: real }));
    await sleep(800);
    await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
    for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.hasAttribute('data-search-drawer-trigger'))) break; }
    await page.keyboard.press('Enter'); await sleep(1000);
    out.afterOpen = await ae(page);
    await page.keyboard.type('a'); await res(page); await sleep(400);
    out.afterA = await ae(page);
    out.tabs0 = await tabsState(page);
    await page.evaluate(() => { window.__rep = 0; new MutationObserver(() => window.__rep++).observe(document.getElementById('SearchDrawer-Results'), { childList: true }); });
    await page.keyboard.type('b'); await page.waitForFunction(() => window.__rep > 0, null, { timeout: 8000 }).catch(() => 0); await res(page); await sleep(500);
    out.replacedCount = await page.evaluate(() => window.__rep);
    out.afterAB = await ae(page); out.tabsAB = await tabsState(page);
    out.dupIds = await dups(page);
    const seq = []; for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); const a = await ae(page); seq.push(a.tag + '#' + a.id + (a.role ? '[' + a.role + ']' : '') + (a.href ? ' href' : '')); if (a.role === 'tab') break; }
    out.tabFromInput = seq;
    out.tabbableTabs = await page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Results [role=tab]')].filter((t) => t.tabIndex >= 0).map((t) => t.id));
    out.keys = [];
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'End', 'Home', 'ArrowLeft']) { await page.keyboard.press(k); const a = await ae(page); const st = await tabsState(page); out.keys.push({ k, focus: a.id, st: st.map((s) => s.sel + '/' + s.ti + '/' + (s.panelHidden ? 'H' : 'V')).join(' ') }); }
    await page.keyboard.press('Home'); await page.keyboard.press('Tab'); out.tabIntoPanel = await ae(page);
    out.panelOfFocus = await page.evaluate(() => { const p = document.activeElement.closest('[role=tabpanel]'); return p && p.id; });
    if (bn === 'chromium') {
      const cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable');
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      out.ax = nodes.filter((n) => n.role && ['tablist', 'tab', 'tabpanel'].includes(n.role.value)).map((n) => ({ role: n.role.value, name: n.name && n.name.value, props: (n.properties || []).filter((p) => ['selected', 'hidden'].includes(p.name)).map((p) => p.name + '=' + JSON.stringify(p.value.value)) }));
    }
    out.axe = {};
    for (const i of [0, 1, 2]) { await page.locator('#SearchDrawer-Results [role=tab]').nth(i).click(); await sleep(250); out.axe['tab' + (i + 1)] = await axe(page); }
    out.dupIds2 = await dups(page);
    await page.locator('#SearchDrawer-Input').focus();
    const st = () => page.evaluate(() => ({ v: document.getElementById('SearchDrawer-Input').value, open: document.querySelector('search-drawer dialog').open }));
    out.escBefore = await st();
    await page.keyboard.press('Escape'); await sleep(500); out.esc1 = await st();
    if (out.esc1.open) { await page.keyboard.press('Escape'); await sleep(500); out.esc2 = await st(); }
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  await browser.close();
})();
