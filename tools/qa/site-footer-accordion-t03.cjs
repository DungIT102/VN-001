// PRD-12b T03: footer-accordion hanh vi. Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-accordion-t03.cjs <chromium|firefox>
const { openPreview } = require('./preview.cjs');
(async () => {
  const eng = process.argv[2] || 'chromium';
  const { page, browser } = await openPreview({ path: '/?view=qa-site-footer', browserName: eng, viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
  const st = () => page.evaluate(() => [...document.querySelectorAll('footer-accordion')].map((a) => ({ open: a.querySelector('details').open, role: a.querySelector('summary').getAttribute('role'), ti: a.querySelector('summary').getAttribute('tabindex') })));
  const out = { eng, scripts: await page.evaluate(() => document.querySelectorAll('script[src*="footer-accordion"]').length) };
  out.d1440 = await st();
  if (eng === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Accessibility.enable');
    const ax = async () => {
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const byId = Object.fromEntries(nodes.map((n) => [n.nodeId, n]));
      return nodes.filter((n) => !n.ignored && (n.role?.value === 'DisclosureTriangle' || (n.role?.value === 'heading' && byId[n.parentId]))).map((n) => [n.role.value, n.name?.value, byId[n.parentId]?.role?.value, (n.properties || []).filter((p) => p.name === 'expanded' || p.name === 'level').map((p) => p.name + '=' + p.value.value).join(',')]);
    };
    out.ax1440 = await ax();
    await page.setViewportSize({ width: 375, height: 800 });
    await page.waitForTimeout(300);
    out.d375 = await st();
    out.ax375 = await ax();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);
    out.dBack = await st();
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  // Tab through whole page and count summary focus
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  let hits = 0;
  for (let i = 0; i < 120; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement?.tagName === 'SUMMARY')) hits++; }
  out.summaryTabHits1440 = hits;
  await page.evaluate(() => document.querySelector('footer-accordion summary').click());
  out.afterClick1440 = await st();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  out.d375b = await st();
  const sums = page.locator('footer-accordion summary');
  await sums.nth(0).click();
  out.afterClick = await st();
  await sums.nth(1).focus();
  await page.keyboard.press('Enter');
  out.afterEnter2 = await st();
  await page.keyboard.press('Space');
  out.afterSpace2 = await st();
  await sums.nth(0).click();
  out.close1 = await st();
  out.errs = errs;
  console.log(JSON.stringify(out));
  await browser.close();
  process.exit(0);
})();
