/**
 * search-drawer-t03a-a11y.cjs — PRD-09 AC-T03a-A1: AX icon tim kiem (CDP), mo bang Enter/Space/click, focus vao input,
 * focus trap, Esc tra focus ve icon, axe (dong/mo), id trung, icon khi JS chua nang cap (chan search-drawer.js).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t03a-a11y.cjs <out.json> [chromium|firefox]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const axe = async (page) => { let b = new AxeBuilder({ page }).withTags(TAGS); EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
const ae = (page) => page.evaluate(() => { const a = document.activeElement; const d = document.querySelector('search-drawer dialog'); return { tag: a.tagName, id: a.id, label: a.getAttribute('aria-label'), trigger: a.hasAttribute('data-search-drawer-trigger'), inDialog: !!(d && d.contains(a)), open: !!(d && d.open), fv: a.matches(':focus-visible') }; });
(async () => {
  const out = { steps: [] }; const log = (s, v) => { out.steps.push({ s, ...v }); console.log(s, JSON.stringify(v)); };
  const bn = process.argv[3] || 'chromium';
  const { browser, context, page } = await openPreview({ path: '/', browserName: bn, viewport: { width: 1440, height: 900 } });
  try {
    await sleep(800);
    const trig = page.locator('[data-search-drawer-trigger]').first();
    out.attrs = await trig.evaluate((e) => ({ tag: e.tagName, role: e.getAttribute('role'), hp: e.getAttribute('aria-haspopup'), html: e.outerHTML.slice(0, 300) }));
    if (bn === 'chromium') {
      const cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable');
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      out.ax = nodes.filter((n) => n.name && /search/i.test(n.name.value || '') && n.role && !['StaticText', 'InlineTextBox'].includes(n.role.value)).slice(0, 5).map((n) => ({ role: n.role.value, name: n.name.value, props: (n.properties || []).map((p) => p.name + '=' + JSON.stringify(p.value.value)) }));
      console.log('AX', JSON.stringify(out.ax));
    }
    out.ariaSnap = await trig.ariaSnapshot();
    out.dupIds = await page.evaluate(() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => (m[e.id] = (m[e.id] || 0) + 1)); return Object.entries(m).filter(([, c]) => c > 1); });
    out.axeClosed = await axe(page); console.log('axe closed', JSON.stringify(out.axeClosed));
    await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
    const tabs = []; let reached = false;
    for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const a = await ae(page); tabs.push(a.trigger ? 'TRIGGER' : a.tag + (a.label ? '[' + a.label + ']' : '')); if (a.trigger) { reached = true; break; } }
    log('tab-to-icon', { reached, tabs });
    await page.keyboard.press('Enter'); await sleep(900); log('enter-open', await ae(page));
    out.inputName = await page.evaluate(() => { const i = document.getElementById('SearchDrawer-Input'); return i && { label: i.labels && [...i.labels].map((l) => l.textContent.trim()), aria: i.getAttribute('aria-label'), type: i.type }; });
    out.axeOpen = await axe(page); console.log('axe open', JSON.stringify(out.axeOpen));
    out.dupIdsOpen = await page.evaluate(() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => (m[e.id] = (m[e.id] || 0) + 1)); return Object.entries(m).filter(([, c]) => c > 1); });
    const seq = []; for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const a = await ae(page); seq.push(a.inDialog ? 'in:' + a.tag + '#' + a.id + (a.label ? '[' + a.label + ']' : '') : 'OUT:' + a.tag); }
    log('tab-forward', { seq, escaped: seq.some((x) => x.startsWith('OUT')) });
    const seq2 = []; for (let i = 0; i < 25; i++) { await page.keyboard.press('Shift+Tab'); const a = await ae(page); seq2.push(a.inDialog ? 'in' : 'OUT:' + a.tag); }
    log('tab-backward', { escaped: seq2.some((x) => x.startsWith('OUT')) });
    await page.keyboard.press('Escape'); await sleep(600); log('esc-close(kbd)', await ae(page));
    await page.keyboard.press('Space'); await sleep(900); log('space-open', await ae(page));
    await page.keyboard.press('Escape'); await sleep(600); log('esc-close(space)', await ae(page));
    await page.evaluate(() => document.activeElement.blur());
    await trig.click(); await sleep(900); log('click-open', await ae(page));
    await page.keyboard.press('Escape'); await sleep(600); log('esc-close(mouse)', await ae(page));
    const p2 = await context.newPage();
    await p2.route(/search-drawer(-results)?\.js/, (r) => r.abort());
    await p2.goto(page.url(), { waitUntil: 'load' }); await sleep(800);
    out.noJs = await p2.evaluate(() => { const e = document.querySelector('[data-search-drawer-trigger]'); return { tag: e.tagName, href: e.getAttribute('href'), role: e.getAttribute('role'), hp: e.getAttribute('aria-haspopup'), label: e.getAttribute('aria-label') }; });
    if (bn === 'chromium') { const c2 = await context.newCDPSession(p2); await c2.send('Accessibility.enable'); const { nodes } = await c2.send('Accessibility.getFullAXTree'); out.noJsAx = nodes.filter((n) => n.name && /^search$/i.test(n.name.value || '') && ['link', 'button'].includes(n.role.value)).map((n) => ({ role: n.role.value, name: n.name.value })); }
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await browser.close();
})();
