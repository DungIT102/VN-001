// PRD-03 Task.07 AC-T07-A1: luong ban phim thanh thong bao + axe thanh/modal mo + focus ro + 2.4.11.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/announcement-bar-t07-flow.cjs "<urlPath>" [chromium|webkit] [1440|375] [bars csv suffix, vd three,five | home]
// home: Tab tu dau trang qua thanh (khong carousel), axe toan trang tach theo thanh/ngoai.
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const fmt = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 90)) }));
const DESC = `(()=>{const a=document.activeElement;if(!a)return 'null';const r=a.getBoundingClientRect();const cs=getComputedStyle(a);
 const cx=Math.min(Math.max(r.x+r.width/2,0),innerWidth-1),cy=Math.min(Math.max(r.y+r.height/2,0),innerHeight-1);const top=document.elementFromPoint(cx,cy);
 return {t:a.tagName+'.'+String(a.className).slice(0,40),n:(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,30),inDlg:!!a.closest('dialog'),
 outline:cs.outlineStyle+' '+cs.outlineWidth+' '+cs.outlineColor+' off '+cs.outlineOffset,boxShadow:cs.boxShadow.slice(0,60),size:Math.round(r.width)+'x'+Math.round(r.height),
 visible:r.width>0&&r.height>0,covered:!(top===a||a.contains(top)||(top&&top.contains(a)))}})()`;
(async () => {
  const [, , path = '/', browserName = 'chromium', vw = '1440', ids = 'home'] = process.argv;
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: +vw, height: 900 } });
  const out = { path, browserName, vw, flows: [] };
  const desc = () => page.evaluate(DESC);
  if (ids === 'home') {
    out.barHtml = await page.locator('.announcement-bar').first().evaluate((e) => e.outerHTML.slice(0, 600));
    out.landmarks = await page.evaluate(() => [...document.querySelectorAll('[role=region],[role=banner],header,nav,main,footer')].map((e) => e.tagName + '|' + (e.getAttribute('role') || '') + '|' + (e.getAttribute('aria-label') || '')));
    const tabs = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); tabs.push(await desc()); }
    out.tabs = tabs;
    const bar = await new AxeBuilder({ page }).withTags(TAGS).include('.announcement-bar').analyze();
    out.axeBar = fmt(bar);
    const all = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    out.axePage = fmt(all).map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => (n.includes('PBar') ? '[preview-bar] ' : '[THEME?] ') + n.slice(0, 70)) }));
    console.log(JSON.stringify(out, null, 1)); await browser.close(); return;
  }
  for (const suf of ids.split(',')) {
    const f = { id: suf, steps: [] };
    const dlgSel = `dialog[id$="__${suf}"]`;
    const bar = page.locator('.announcement-bar', { has: page.locator(`[commandfor$="__${suf}"]`) }).first();
    await bar.scrollIntoViewIfNeeded();
    const first = bar.locator('.carousel__button:visible, .carousel__track, .announcement-bar__more:visible').first();
    await first.focus();
    f.steps.push(['start', await desc()]);
    // Tab toi chevron cua slide hien tai (toi da 8 lan), ghi chuoi
    let reached = false;
    for (let i = 0; i < 8 && !reached; i++) {
      await page.keyboard.press('Tab');
      const d = await desc(); f.steps.push(['tab', d]);
      if (typeof d === 'object' && d.t.includes('announcement-bar__more') && d.visible) reached = true;
    }
    f.reachedChevron = reached;
    f.chevronBefore = await page.evaluate(() => { const a = document.activeElement; return { id: a.id, cls: a.className, expanded: a.getAttribute('aria-expanded'), haspopup: a.getAttribute('aria-haspopup'), slideOfIndex: a.closest('[role=group]')?.getAttribute('aria-label') }; });
    await page.evaluate(() => { document.activeElement.setAttribute('data-t07-op', '1'); });
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    f.modal = await page.locator(dlgSel).evaluate((d) => ({ open: d.open, modal: d.matches(':modal'), lb: d.getAttribute('aria-labelledby'), title: document.getElementById(d.getAttribute('aria-labelledby'))?.textContent.trim() }));
    f.focusAfterOpen = await desc();
    f.axeBarModalOpen = fmt(await new AxeBuilder({ page }).withTags(TAGS).include(dlgSel).analyze());
    f.axeBarOpenBar = fmt(await new AxeBuilder({ page }).withTags(TAGS).exclude('#PBarNextFrame').analyze()).filter((v) => v.id !== 'landmark-unique');
    // Tab trong modal 8 lan: khong ra ngoai
    f.dlgTabs = [];
    for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); const d = await desc(); f.dlgTabs.push(typeof d === 'object' ? (d.inDlg ? 'IN ' : 'OUT ') + d.t + '[' + d.n + ']' : d); }
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    f.afterEsc = await page.evaluate(() => ({ isOpener: document.activeElement.hasAttribute('data-t07-op'), cls: document.activeElement.className }));
    f.dialogClosedEsc = await page.locator(dlgSel).evaluate((d) => !d.open);
    // dong bang nut Close (Enter) -> ve chevron
    await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    const closeBtn = page.locator(`${dlgSel} button`).first();
    await page.keyboard.press('Tab'); // dummy de dam bao focus o trang
    await page.evaluate(() => document.querySelector('[data-t07-op]').focus());
    await page.keyboard.press('Space'); await page.waitForTimeout(400);
    f.reopenSpace = await page.locator(dlgSel).evaluate((d) => d.open);
    await closeBtn.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    f.afterCloseBtn = await page.evaluate(() => ({ isOpener: document.activeElement.hasAttribute('data-t07-op'), name: document.activeElement.getAttribute('aria-label') }));
    // Tab tiep roi Shift+Tab khong ket
    await page.keyboard.press('Tab'); f.nextAfterChevron = await desc();
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); f.prevBeforeChevron = await desc();
    // thu nho: rect + target-size kem axe tren thanh dong
    f.axeBarClosed = fmt(await new AxeBuilder({ page }).withTags(TAGS).include(`.announcement-bar:has([commandfor$="__${suf}"])`).analyze());
    out.flows.push(f);
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
