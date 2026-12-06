/**
 * menu-drawer-t04-a11y2.cjs — PRD-05b AC-T04-A1/A2: reduced-motion (computed), forced-colors (ảnh: hover, hiện tại, focus, Back, X),
 * cây AX tên nút Back (CDP + ariaSnapshot), ring focus mục đầu ở 1440/375 (kiểm bị cắt bởi overflow-x clip), axe dialog cấp 1/2.
 * Kiểu drawer lấy từ header-group.json (dùng menu-drawer-t04-a11y2-both.cjs để chạy cả 2 kiểu).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2.cjs <outDir> <tag> [path]
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [outDir, tag, url = '/?view=qa-menu-drawer'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
const rm = p => p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
async function open(p) { await rm(p); await p.locator('.site-header__menu').first().click(); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900); }
const axeRun = async p => { const a = await new AxeBuilder({ page: p }).include(D).withTags(TAGS).analyze(); return a.violations.map(v => v.id + '/' + v.impact + ': ' + v.nodes.map(n => n.target.join(' ')).join('|')); };
async function axTree(p) {
  const c = await p.context().newCDPSession(p); const { nodes } = await c.send('Accessibility.getFullAXTree');
  return nodes.filter(n => !n.ignored && n.role && ['button', 'StaticText', 'text'].includes(n.role.value) || false).map(n => ({ role: n.role.value, name: n.name && n.name.value }))
    .filter(n => /back|close/i.test(n.name || ''));
}
(async () => {
  const res = { tag };
  // ---- A1 reduced motion + forced colors @1440 ----
  {
    const o = await openPreview({ path: url, viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce', forcedColors: 'active' } });
    const p = o.page; const r = res.forced = {};
    await p.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
    // sample animation right after click
    await rm(p); await p.locator('.site-header__menu').first().click();
    r.mqs = await p.evaluate(() => ({ rm: matchMedia('(prefers-reduced-motion: reduce)').matches, fc: matchMedia('(forced-colors: active)').matches }));
    await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(500);
    r.dialogClass = await p.evaluate(s => document.querySelector(s).className, D);
    await p.screenshot({ path: pth.join(outDir, tag + '-forced-L1.png') });
    r.motionL1 = await p.evaluate(s => {
      const d = document.querySelector(s); const g = e => { const c = getComputedStyle(e); return { anim: c.animationName + ' ' + c.animationDuration, trans: c.transitionDuration }; };
      return { dialog: g(d), panelOrNav: [...d.querySelectorAll('.menu-drawer__nav, .menu-drawer__panel')].map(g).slice(0, 3), arrows: [...d.querySelectorAll('.menu-drawer__arrow, .menu-drawer__back-icon')].map(g), pseudoBackdrop: getComputedStyle(d, '::backdrop').transitionDuration };
    }, D);
    // hover (mouse real) on a link
    const dlg = p.locator(D);
    const links = dlg.locator('.menu-drawer__link, .menu-drawer__open, summary');
    const hov = links.nth(1); await p.mouse.move(5, 5); await hov.hover(); await p.waitForTimeout(400);
    r.hoverDeco = await hov.evaluate(e => { const c = getComputedStyle(e); return c.textDecorationLine + ' ' + c.textDecorationColor; });
    await p.screenshot({ path: pth.join(outDir, tag + '-forced-hover.png') });
    await p.mouse.move(5, 5);
    // current page
    r.current = await p.evaluate(s => { const e = document.querySelector(s + ' [aria-current=page]'); if (!e) return null; const c = getComputedStyle(e); return { text: e.textContent.trim().slice(0, 30), deco: c.textDecorationLine, off: c.textUnderlineOffset }; }, D);
    // focus ring via keyboard
    await dlg.locator('.overlay-dialog__close').focus(); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
    r.focus1 = await p.evaluate(() => { const a = document.activeElement, c = getComputedStyle(a); return { el: a.tagName + '.' + a.className, fv: a.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor }; });
    await p.screenshot({ path: pth.join(outDir, tag + '-forced-focus.png') });
    // X focus
    await dlg.locator('.overlay-dialog__close').focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
    r.closeFocus = await p.evaluate(() => { const a = document.activeElement, c = getComputedStyle(a); return { el: a.className, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor }; });
    await p.screenshot({ path: pth.join(outDir, tag + '-forced-X.png') });
    // L2 via first summary with sublist
    const s1 = dlg.locator('.menu-drawer__open, summary').first(); const parentName = (await s1.innerText()).trim();
    r.parentName = parentName;
    await s1.click(); await p.waitForTimeout(700);
    r.motionL2 = await p.evaluate(s => { const d = document.querySelector(s); const g = e => { const c = getComputedStyle(e); return { cls: e.className.toString().slice(0, 40), anim: c.animationName + ' ' + c.animationDuration, trans: c.transitionDuration }; }; return [...d.querySelectorAll('details[open] > .menu-drawer__panel, details[open] > .menu-drawer__sublist, .menu-drawer__panel')].filter(e => e.offsetParent).map(g).slice(0, 3); }, D);
    await p.screenshot({ path: pth.join(outDir, tag + '-forced-L2.png') });
    const back = dlg.locator('.menu-drawer__back').first(); r.backCount = await back.count();
    if (r.backCount) {
      await back.hover(); await p.waitForTimeout(400); await p.screenshot({ path: pth.join(outDir, tag + '-forced-back-hover.png') });
      await p.mouse.move(5, 5);
      await back.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
      await p.screenshot({ path: pth.join(outDir, tag + '-forced-back-focus.png') });
      r.backCss = await back.evaluate(e => { const c = getComputedStyle(e); return { outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, border: c.borderTopStyle + ' ' + c.borderTopWidth }; });
    }
    await o.browser.close();
  }
  // ---- normal context: AX, ring, axe ----
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500;
    const o = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const p = o.page; const r = res['n' + w] = {};
    await open(p);
    const dlg = p.locator(D); r.dialogClass = await dlg.evaluate(e => e.className);
    // ring on first focusable item
    await p.evaluate(s => document.querySelector(s + ' .overlay-dialog__body').scrollTop = 0, D);
    await dlg.locator('.overlay-dialog__close').focus(); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
    const ring = async name => {
      const m = await p.evaluate(s => {
        const a = document.activeElement, c = getComputedStyle(a), b = document.querySelector(s + ' .overlay-dialog__body'), br = b.getBoundingClientRect(), ar = a.getBoundingClientRect();
        const ow = parseFloat(c.outlineWidth) || 0, off = parseFloat(c.outlineOffset) || 0, ex = ow + Math.max(off, 0);
        const bc = getComputedStyle(b);
        return { el: a.tagName + '.' + a.className, fv: a.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor + ' off ' + c.outlineOffset, bodyOverflowX: bc.overflowX, bodyRect: [br.left, br.right], elRect: [ar.left, ar.right, ar.top, ar.bottom], leftGapToBody: ar.left - ex - br.left, rightGapToBody: br.right - (ar.right + ex), ringBox: [ar.left - ex, ar.right + ex] };
      }, D);
      const rr = m.ringBox; await p.screenshot({ path: pth.join(outDir, `${tag}-ring-${name}-${w}.png`), clip: { x: Math.max(0, m.bodyRect[0] - 10), y: Math.max(0, m.elRect[2] - 25), width: Math.min(w, m.bodyRect[1] - m.bodyRect[0] + 20), height: 90 } });
      return m;
    };
    r.ringFirst = await ring('first');
    await dlg.locator('.overlay-dialog__close').focus(); await p.keyboard.press('Tab');
    // last-in-row too: arrow icon region of an item with summary (right edge)
    r.axL1 = await axeRun(p);
    r.snapL1 = (await dlg.ariaSnapshot()).split('\n').slice(0, 14);
    const s1 = dlg.locator('.menu-drawer__open, summary').first(); r.parentName = (await s1.innerText()).trim();
    await s1.focus(); r.ringSummary = await ring('summary');
    await s1.click(); await p.waitForTimeout(800);
    r.axL2 = await axeRun(p);
    const back = dlg.locator('.menu-drawer__back').first();
    r.backCount = await back.count();
    if (r.backCount) {
      r.backHtml = await back.evaluate(e => e.outerHTML);
      r.backTextClass = await dlg.locator('.menu-drawer__back-text').first().evaluate(e => e.className).catch(() => null);
      r.backAxName = await p.evaluate(async s => null, D);
      r.backSnap = (await dlg.ariaSnapshot()).split('\n').filter(l => /back/i.test(l));
      r.backAx = await axTree(p);
      r.backRect = await back.evaluate(e => { const x = e.getBoundingClientRect(); return [Math.round(x.width), Math.round(x.height)]; });
      r.backTextBox = await dlg.locator('.menu-drawer__back-text').first().evaluate(e => { const c = getComputedStyle(e), x = e.getBoundingClientRect(); return { pos: c.position, clip: c.clip, w: x.width, h: x.height, display: c.display }; }).catch(() => null);
      r.backTextContent = await back.evaluate(e => JSON.stringify(e.textContent));
      await back.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
      r.ringBack = await ring('back');
    }
    // L2 (deeper) if exists
    const s2 = dlg.locator('details[open] .menu-drawer__sublist .menu-drawer__open, details[open] .menu-drawer__sublist summary').first();
    if (await s2.count() && await s2.isVisible()) {
      r.parentName2 = (await s2.innerText()).trim();
      await s2.click(); await p.waitForTimeout(800);
      r.axL3 = await axeRun(p);
      r.backSnapL3 = (await dlg.ariaSnapshot()).split('\n').filter(l => /back/i.test(l));
      r.backAxL3 = await axTree(p);
    } else r.noL3 = true;
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2));
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
