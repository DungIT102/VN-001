/**
 * menu-drawer-t04-a11y3.cjs — PRD-05b AC-T04-A1/A2 bổ sung: ring focus của body cuộn (tabindex=0) và link đầu (Home) ở 1440/375,
 * tên nút Back ở cấp 2 (News, parent=Collections) qua CDP + ariaSnapshot, axe dialog cấp 2, ảnh forced-colors cấp 2 (Back focus).
 * Kiểu drawer lấy từ header-group.json (chạy cả 2 kiểu: menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-t04-a11y3.cjs).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y3.cjs <outDir> <tag> [path]
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [outDir, tag, url = '/?view=qa-menu-drawer'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
const rm = p => p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
async function axBack(p) {
  const c = await p.context().newCDPSession(p); const { nodes } = await c.send('Accessibility.getFullAXTree');
  return nodes.filter(n => !n.ignored && n.role && n.role.value === 'button').map(n => n.name && n.name.value).filter(n => /back/i.test(n || ''));
}
(async () => {
  const res = { tag };
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500; const r = res['w' + w] = {};
    const o = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const p = o.page; await rm(p);
    await p.locator('.site-header__menu').first().click(); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
    const dlg = p.locator(D);
    await p.screenshot({ path: pth.join(outDir, `${tag}-L1-normal-${w}.png`) });
    const meas = () => p.evaluate(s => {
      const a = document.activeElement, c = getComputedStyle(a), d = document.querySelector(s).getBoundingClientRect(), x = a.getBoundingClientRect();
      const pn = document.querySelector(s + ' .overlay-dialog__panel'); const pr = pn.getBoundingClientRect(); const pc = getComputedStyle(pn);
      return { el: a.tagName + '.' + a.className, fv: a.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor + ' off ' + c.outlineOffset, rect: [x.left, x.top, x.right, x.bottom].map(Math.round), dialogRect: [d.left, d.top, d.right, d.bottom], panelOverflow: pc.overflow + '/' + pc.overflowX + '/' + pc.overflowY, panelRect: [pr.left, pr.top, pr.right, pr.bottom] };
    }, D);
    await dlg.locator('.overlay-dialog__close').focus();
    await p.keyboard.press('Tab'); await p.waitForTimeout(250);
    r.tab1 = await meas(); await p.screenshot({ path: pth.join(outDir, `${tag}-tab1-body-${w}.png`) });
    await p.keyboard.press('Tab'); await p.waitForTimeout(250);
    r.tab2 = await meas();
    const b = r.tab2.rect; await p.screenshot({ path: pth.join(outDir, `${tag}-tab2-first-link-${w}.png`), clip: { x: 0, y: Math.max(0, b[1] - 30), width: Math.min(w, 520), height: Math.min(130, h - Math.max(0, b[1] - 30)) } });
    // L2: Collections -> News
    await dlg.locator('.menu-drawer__open').first().click(); await p.waitForTimeout(700);
    r.axL2 = (await new AxeBuilder({ page: p }).include(D).withTags(TAGS).analyze()).violations.map(v => v.id + '/' + v.impact);
    r.backL2 = await axBack(p);
    r.snapL2 = (await dlg.ariaSnapshot()).split('\n').filter(l => /back|heading|button/i.test(l));
    const news = dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__open').first();
    r.newsCount = await news.count();
    if (r.newsCount) {
      await news.click(); await p.waitForTimeout(700);
      r.axL3 = (await new AxeBuilder({ page: p }).include(D).withTags(TAGS).analyze()).violations.map(v => v.id + '/' + v.impact + ': ' + v.nodes.map(n => n.target.join(' ')).join('|'));
      r.backL3 = await axBack(p);
      r.snapL3 = (await dlg.ariaSnapshot()).split('\n').filter(l => /back|heading|button|link/i.test(l));
      r.backL3Html = await dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__back').last().evaluate(e => e.querySelector('.menu-drawer__back-text').textContent.replace(/\s+/g, ' ').trim() + ' | textClass=' + e.querySelector('.menu-drawer__back-text').className).catch(e => 'err ' + e.message);
      r.titleFocus = await p.evaluate(() => document.activeElement.tagName + ':' + document.activeElement.textContent.trim().slice(0, 20));
      if (!mobile) {
        await p.emulateMedia({ forcedColors: 'active' });
        const bk = dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__back').last();
        await bk.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(250);
        await p.screenshot({ path: pth.join(outDir, `${tag}-forced-L3-backfocus-${w}.png`) });
      }
    }
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 2)); console.log(JSON.stringify(res, null, 2));
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
