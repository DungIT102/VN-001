// PRD-12b T03: thu role cho summary desktop: AX role + axe aria-roles. node qa/site-footer-ax-variants.cjs [engine]
const { openPreview } = require('./preview.cjs');
(async () => {
  const { page, browser } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { document.querySelector('newsletter-popup')?.remove(); });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const AxeBuilder = require('@axe-core/playwright').default;
  const res = {};
  for (const role of ['none', 'generic', 'group', 'presentation', 'heading', 'text', 'region', 'listitem', 'link']) {
    await page.evaluate((r) => { const s = document.querySelector('footer-accordion summary'); s.setAttribute('role', r); s.setAttribute('tabindex', '-1'); }, role);
    const d = await cdp.send('DOM.getDocument');
    const q = await cdp.send('DOM.querySelector', { nodeId: d.root.nodeId, selector: 'footer-accordion summary' });
    const { node } = await cdp.send('DOM.describeNode', { nodeId: q.nodeId });
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
    const a = nodes[0];
    const r = await new AxeBuilder({ page }).include('footer-accordion').withRules(['aria-roles', 'aria-allowed-role', 'nested-interactive', 'focus-order-semantics']).analyze();
    res[role] = { ax: a.role?.value, ign: a.ignored, v: r.violations.map((v) => v.id + ':' + v.nodes.length) };
  }
  console.log(JSON.stringify(res));
  await browser.close();
  process.exit(0);
})();
