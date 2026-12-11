/**
 * quick-view-t03a-a11y.cjs — PRD-14 AC-T03a-A1: ten dialog = tieu de san pham (CDP AX), focus vao dialog, Tab/Shift+Tab 25 lan khong thoat,
 * Esc -> focus dung nut mo (so href), aria-labelledby tra ve <id>-title sau dong, axe gioi han dialog[open] sau settle().
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t03a-a11y.cjs <out.json> <chromium|firefox> <width> [btnIndex=0]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [, , outFile, engine = 'chromium', width = '1440', idx = '0'] = process.argv;
const DLG = '[data-quick-view-root] dialog';
const ae = (page) => page.evaluate((sel) => { const a = document.activeElement; const d = document.querySelector(sel); return { tag: a.tagName, cls: (typeof a.className === 'string' ? a.className : '').slice(0, 60), href: a.getAttribute('href'), qv: a.hasAttribute('data-quick-view'), inDialog: !!(d && d.contains(a)), open: !!(d && d.open) }; }, DLG);
(async () => {
  const out = { engine, width, steps: [] };
  const log = (s, v) => { out.steps.push({ s, ...v }); console.log(s, JSON.stringify(v)); };
  const w = +width;
  const { browser, context, page } = await openPreview({ path: '/collections/all?view=qa-quick-view&page=2', browserName: engine, viewport: { width: w, height: w < 500 ? 812 : 900 }, contextOptions: w < 500 ? { isMobile: true, hasTouch: false } : {} });
  try {
    await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
    await page.evaluate(() => document.querySelector('#NewsletterPopup, newsletter-popup')?.remove());
    await sleep(1500);
    const btn = page.locator('.product-card__button--options[data-quick-view]').nth(+idx);
    await btn.scrollIntoViewIfNeeded();
    const openHref = await btn.getAttribute('href'); out.openHref = openHref;
    out.productTitleOnCard = await btn.evaluate((b) => { const c = b.closest('.product-card, li, article'); const t = c && c.querySelector('.product-card__title, h3, h2, a'); return t && t.textContent.trim(); });
    out.labelledbyBefore = await page.evaluate((s) => document.querySelector(s).getAttribute('aria-labelledby'), DLG);
    await btn.focus(); await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 8000 });
    await settle(page, DLG); await sleep(300);
    log('open', await ae(page));
    out.labelledbyOpen = await page.evaluate((s) => document.querySelector(s).getAttribute('aria-labelledby'), DLG);
    out.h2 = await page.evaluate(() => { const d = document.querySelector('[data-quick-view-root] dialog'); const e = document.getElementById(d.getAttribute('aria-labelledby')); return e && { tag: e.tagName, text: e.textContent.trim(), id: e.id }; });
    if (engine === 'chromium') {
      const cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable'); await cdp.send('DOM.enable');
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: DLG });
      const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
      out.ax = nodes.slice(0, 1).map((n) => ({ role: n.role && n.role.value, name: n.name && n.name.value }));
    } else {
      out.ariaSnapshot = (await page.locator(DLG).ariaSnapshot()).slice(0, 600);
    }
    console.log('title', JSON.stringify(out.h2), 'ax', JSON.stringify(out.ax));
    // axe
    let b = new AxeBuilder({ page }).include(DLG).withTags(TAGS);
    const r = await b.analyze();
    out.axe = r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) }));
    console.log('axe', JSON.stringify(out.axe));
    // Tab
    const stops = []; const seq = [];
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const a = await ae(page); seq.push(a.inDialog ? 'in' : 'OUT:' + a.tag); stops.push(a.tag + '.' + a.cls.split(' ')[0] + (a.href ? '[' + a.href.slice(0, 30) + ']' : '')); }
    log('tab-forward', { escaped: seq.some((x) => x.startsWith('OUT')), stops: [...new Set(stops)] });
    const seq2 = []; const stops2 = [];
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Shift+Tab'); const a = await ae(page); seq2.push(a.inDialog ? 'in' : 'OUT:' + a.tag); stops2.push(a.tag + '.' + a.cls.split(' ')[0]); }
    log('tab-backward', { escaped: seq2.some((x) => x.startsWith('OUT')), stops: [...new Set(stops2)] });
    out.bodyStop = await page.evaluate(() => { const b = document.querySelector('[data-quick-view-root] .overlay-dialog__body'); return b && { tabindex: b.getAttribute('tabindex'), scrollable: b.scrollHeight > b.clientHeight, sh: b.scrollHeight, ch: b.clientHeight }; });
    await page.keyboard.press('Escape'); await sleep(500); await settle(page);
    const closed = await ae(page);
    log('esc', { ...closed, sameHref: closed.href === openHref, labelledbyAfter: await page.evaluate((s) => document.querySelector(s).getAttribute('aria-labelledby'), DLG) });
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  await browser.close();
})();
