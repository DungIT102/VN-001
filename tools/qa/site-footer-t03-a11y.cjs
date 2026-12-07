// PRD-12b T03 AC-T03-A1 (a11y-auditor): AX CDP, Tab, axe, focus, forced-colors.
// Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-t03-a11y.cjs <outDir>
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
(async () => {
  const dir = process.argv[2];
  fs.mkdirSync(dir, { recursive: true });
  const { page, browser } = await openPreview({ path: '/?view=qa-site-footer', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { localStorage['stf-newsletter-dismissed'] = '1'; document.querySelector('newsletter-popup')?.remove(); });
  const AxeBuilder = require('@axe-core/playwright').default;
  const tags = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
  const cdp = await page.context().newCDPSession(page);
  const out = {};
  async function ax(tag) {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const prop = (n, k) => (n.properties || []).find((p) => p.name === k)?.value.value;
    out[tag] = nodes
      .filter((n) => !n.ignored && ['heading', 'DisclosureTriangle'].includes(n.role?.value))
      .map((n) => ({ role: n.role.value, name: n.name?.value, level: prop(n, 'level'), expanded: prop(n, 'expanded'), focusable: prop(n, 'focusable') }));
  }
  const info = () => page.evaluate(() => {
    const fa = [...document.querySelectorAll('footer-accordion')];
    return {
      total: fa.length,
      h2inAcc: fa.map((f) => f.querySelectorAll('h2').length),
      details: fa.map((f) => { const d = f.querySelector('details'); const s = f.querySelector('summary'); return { open: d.open, tabindex: s.getAttribute('tabindex'), role: s.getAttribute('role'), ariaExp: s.getAttribute('aria-expanded') }; }),
      h2total: document.querySelectorAll('.site-footer h2').length,
    };
  });
  const axeRun = async () => (await new AxeBuilder({ page }).include('.site-footer').withTags(tags).analyze()).violations.map((v) => v.id + ':' + v.nodes.length);
  const act = () => page.evaluate(() => { const a = document.activeElement; return a.tagName + (a.closest('summary') ? ':SUMMARY' : '') + (a.closest('.site-footer') ? '' : '[outside]') + ':' + (a.textContent || '').trim().slice(0, 18); });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  out.d1440 = await info();
  await ax('ax1440');
  await page.evaluate(() => { document.querySelector('.site-footer').scrollIntoView(); });
  await page.mouse.click(5, 5);
  const seen = [];
  for (let i = 0; i < 80; i++) { await page.keyboard.press('Tab'); seen.push(await act()); }
  out.tab1440 = { summaryFocusCount: seen.filter((s) => s.includes(':SUMMARY')).length, tail: seen.slice(-4) };
  const s0 = await page.$('footer-accordion summary');
  await s0.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await s0.click({ force: true });
  out.openAfterClick1440 = (await info()).details[0].open;
  out.axe1440 = await axeRun();

  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(400);
  out.d375 = await info();
  await ax('ax375closed');
  const sm = (await page.$$('footer-accordion summary'))[0];
  await sm.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.keyboard.press('Tab');
  await sm.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await page.screenshot({ path: dir + '/focus375.png' });
  out.focus375 = await sm.evaluate((e) => { const c = getComputedStyle(e); return { focused: document.activeElement === e, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, fv: e.matches(':focus-visible') }; });
  await page.keyboard.press('Enter');
  out.afterEnter = (await info()).details[0].open;
  await page.keyboard.press('Space');
  out.afterSpace = (await info()).details[0].open;
  await page.keyboard.press('Space');
  out.afterSpace2 = (await info()).details[0].open;
  await ax('ax375open');
  out.axe375open = await axeRun();
  const path = [];
  await sm.focus();
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); path.push(await act()); }
  out.tab375 = path;
  await page.emulateMedia({ forcedColors: 'active' });
  await sm.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: dir + '/forced375.png' });
  out.chevron = await sm.evaluate((e) => { const a = getComputedStyle(e, '::after'); const b = getComputedStyle(e, '::before'); return { after: [a.content, a.display, a.borderTopColor, a.backgroundColor, a.width, a.height].join('|'), before: [b.content, b.display].join('|') }; });
  fs.writeFileSync(dir + '/a11y.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
