/**
 * menu-drawer-a11y.cjs — PRD-05 AC-T01-A1: mở drawer, axe giới hạn dialog[open], ariaSnapshot, Tab order.
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/menu-drawer-a11y.cjs <outDir> ["/?view=qa-menu-drawer"]
 */
const fs = require('fs');
const path = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

(async () => {
  const out = process.argv[2];
  const url = process.argv[3] || '/?view=qa-menu-drawer';
  fs.mkdirSync(out, { recursive: true });
  const res = {};
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const { browser, page, status } = await openPreview({ path: url, viewport: { width: w, height: h } });
    await page.evaluate(() => { document.querySelectorAll('[id*=cookie],[class*=cookie],#shopify-pc__banner').forEach(e => e.remove()); }).catch(() => {});
    const r = { status, navCount: await page.locator('nav').count(), dialogs: await page.locator('dialog').count() };
    const btn = page.locator('.site-header__menu').first();
    r.btnCount = await page.locator('.site-header__menu').count();
    await btn.click();
    await page.waitForTimeout(600);
    const dlg = page.locator('dialog[open]');
    r.openCount = await dlg.count();
    r.dialog = await dlg.first().evaluate(d => ({
      id: d.id, role: d.getAttribute('role'), ariaModal: d.getAttribute('aria-modal'), labelledby: d.getAttribute('aria-labelledby'), label: d.getAttribute('aria-label'),
      titleText: (document.getElementById(d.getAttribute('aria-labelledby') || '') || {}).textContent,
      navs: [...d.querySelectorAll('nav')].map(n => n.getAttribute('aria-label')),
      uls: [...d.querySelectorAll('ul')].map(u => u.getAttribute('role')),
      modalOpen: d.matches(':modal'),
    }));
    r.activeFirst = await page.evaluate(() => { const a = document.activeElement; return a && (a.tagName + '.' + a.className + ' | ' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 30))); });
    const axe = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    r.axe = axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 160)), help: v.help }));
    r.axeIncomplete = axe.incomplete.map(v => v.id);
    r.snapshot = await dlg.first().ariaSnapshot();
    const tabs = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      tabs.push(await page.evaluate(() => { const a = document.activeElement; return a.tagName + (a.className ? '.' + String(a.className).split(' ')[0] : '') + ' "' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 25)) + '"' + (a.closest('dialog[open]') ? '' : ' [OUTSIDE]'); }));
    }
    r.tabs = tabs;
    await page.screenshot({ path: path.join(out, `drawer-${w}.png`) });
    res[w] = r;
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2));
})().catch(e => { console.error(e.message); process.exit(1); });
