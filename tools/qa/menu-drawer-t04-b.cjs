/**
 * menu-drawer-t04-b.cjs — AC-T04-A1 (c)(d): CDP AX tree (expanded) + axe sau khi rời chuột, cấp con mở.
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-b.cjs
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
(async () => {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: w, height: h } });
    const p = o.page;
    await p.evaluate(() => document.querySelectorAll('[id*=cookie],#shopify-pc__banner').forEach(e => e.remove())).catch(() => {});
    await p.locator('.site-header__menu').first().click(); await p.waitForTimeout(600);
    const dl = p.locator('dialog[open]').first();
    const cdp = await p.context().newCDPSession(p);
    const ax = async () => {
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      return nodes.filter(n => n.role && /disclosure|button/i.test(n.role.value) && n.name && n.name.value && /Collections|News/.test(n.name.value))
        .map(n => n.role.value + ' "' + n.name.value + '" expanded=' + JSON.stringify((n.properties.find(x => x.name === 'expanded') || { value: {} }).value.value));
    };
    const out = { w };
    out.closed = await ax();
    await dl.locator('summary').first().click(); out.l1 = await ax();
    await dl.locator('.menu-drawer__sublist summary').first().click(); out.l2 = await ax();
    await p.mouse.move(5, 5); await p.waitForTimeout(500);
    const r = await new AxeBuilder({ page: p }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    out.axe = r.violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).join('|'));
    out.axeIncomplete = r.incomplete.map(v => v.id);
    out.opened = await p.evaluate(() => [...document.querySelectorAll('dialog[open] details')].map(d => d.open));
    console.log(JSON.stringify(out));
    await o.browser.close();
  }
})().catch(e => { console.error(e.message); process.exit(1); });
