// PRD-12b T01b AC-A1: a11y khung site-footer (markup, chua CSS/JS).
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-footer-a11y.cjs <out.json>
// Cases: fixture '/?view=qa-site-footer' 1440 (footer thu nhat) va '/' 375. Chi Chromium. Khong sua file theme.
const fs = require('fs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview } = require('./preview.cjs');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
(async () => {
  const out = { date: new Date().toISOString(), cases: [] };
  for (const [path, vw] of [['/?view=qa-site-footer', 1440], ['/', 375]]) {
    const { browser, context, page } = await openPreview({ path, viewport: { width: vw, height: 900 } });
    await page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const c = { path, vw, url: page.url() };
    c.footers = await page.evaluate(() => document.querySelectorAll('.site-footer').length);
    c.structure = await page.evaluate(() => {
      const f = document.querySelector('.site-footer');
      const q = (s) => [...f.querySelectorAll(s)];
      const lab = (el) => { const l = el.labels && [...el.labels].map((x) => x.textContent.trim()); return l; };
      return {
        headings: q('h1,h2,h3,h4,h5,h6').map((h) => ({ tag: h.tagName, text: h.textContent.trim(), inSummary: !!h.closest('summary') })),
        navs: q('nav').map((n) => ({ label: n.getAttribute('aria-label'), labelledby: n.getAttribute('aria-labelledby') })),
        emailInputs: q('input[type=email]').map((i) => ({ id: i.id, name: i.name, labels: lab(i), labelFor: (document.querySelector('label[for="' + i.id + '"]') || {}).textContent, autocomplete: i.autocomplete, ariaLabel: i.getAttribute('aria-label') })),
        buttons: q('button').map((b) => ({ text: b.textContent.trim().slice(0, 40), aria: b.getAttribute('aria-label'), type: b.type, cls: b.className })),
        paymentLists: q('.site-footer__payment').map((u) => ({ ariaLabel: u.getAttribute('aria-label'), items: u.children.length, svgs: [...u.querySelectorAll('svg')].map((s) => ({ role: s.getAttribute('role'), ariaHidden: s.getAttribute('aria-hidden'), title: (s.querySelector('title') || {}).textContent, ariaLabel: s.getAttribute('aria-label'), alt: s.getAttribute('alt') })) })),
        social: q('.social-icons').length,
        dialogs: q('dialog').map((d) => ({ id: d.id, label: d.getAttribute('aria-label'), labelledby: d.getAttribute('aria-labelledby') })),
        details: q('details').map((d) => ({ open: d.open })),
        dupIds: (() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.entries(m).filter(([, n]) => n > 1); })(),
        html: f.outerHTML.length,
      };
    });
    // cay AX qua CDP (footer thu nhat)
    const cdp = await context.newCDPSession(page);
    await cdp.send('Accessibility.enable');
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const byId = new Map(nodes.map((n) => [n.nodeId, n]));
    const root = await page.evaluate(() => 1);
    const handle = page.locator('.site-footer').first();
    c.ariaSnapshot = await handle.ariaSnapshot().catch((e) => 'ERR ' + e.message);
    // toggle localization
    const tog = await page.$('.site-footer button[aria-haspopup], .site-footer .localization-form__trigger, .site-footer [class*=localization] button');
    if (tog) {
      const { node } = await cdp.send('DOM.describeNode', { objectId: (await cdp.send('Runtime.evaluate', { expression: 'document.querySelector(".site-footer button[aria-haspopup], .site-footer .localization-form__trigger, .site-footer [class*=localization] button")' })).result.objectId });
      const ax = await cdp.send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
      c.toggleAX = ax.nodes[0] && { role: ax.nodes[0].role && ax.nodes[0].role.value, name: ax.nodes[0].name && ax.nodes[0].name.value, props: (ax.nodes[0].properties || []).map((p) => p.name + '=' + JSON.stringify(p.value.value)) };
    }
    // AX cua heading trong summary
    const sumH = await page.$('.site-footer summary h2');
    if (sumH) {
      const { node } = await cdp.send('DOM.describeNode', { objectId: (await cdp.send('Runtime.evaluate', { expression: 'document.querySelector(".site-footer summary h2")' })).result.objectId });
      const ax = await cdp.send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: true });
      c.summaryHeadingAX = ax.nodes.slice(0, 6).map((n) => ({ role: n.role && n.role.value, name: n.name && n.name.value, ignored: n.ignored, props: (n.properties || []).map((p) => p.name + '=' + JSON.stringify(p.value.value)) }));
    }
    // axe gioi han .site-footer
    const run = async (label) => {
      const r = await new AxeBuilder({ page }).include('.site-footer').withTags(TAGS).analyze();
      return { label, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target, html: n.html.slice(0, 200), summary: n.failureSummary && n.failureSummary.split('\n').slice(0, 3).join(' | ') })) })), passes: r.passes.length, incomplete: r.incomplete.map((v) => ({ id: v.id, n: v.nodes.length })) };
    };
    c.axe = [await run('closed')];
    // mo details (neu co) roi chay lai
    await page.evaluate(() => document.querySelectorAll('.site-footer details').forEach((d) => { d.open = true; }));
    c.axe.push(await run('details-open'));
    // axe cho ca trang (tham khao)
    const r2 = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    c.axePage = r2.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, targets: v.nodes.slice(0, 4).map((n) => n.target.join(' ')) }));
    // vung chat
    c.targets = await page.evaluate(() => [...document.querySelectorAll('.site-footer a, .site-footer button, .site-footer input, .site-footer summary')].map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, cls: String(e.className).slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) }; }));
    await page.screenshot({ path: require('path').join(require('path').dirname(process.argv[2] || '.'), 'footer-' + vw + '.png'), fullPage: false }).catch(() => {});
    out.cases.push(c);
    await browser.close();
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log('written', process.argv[2]);
})().catch((e) => { console.error(e); process.exit(1); });
