/**
 * menu-drawer-t07-a11y.cjs — PRD-05b AC-T07-A1: kieu drawer lay tu header-group.json; 1440 va 375 (isMobile).
 * Moi panel (cap 1/2/3): axe (wcag2a/2aa/21aa/22aa + best-practice), Tab vong day du (focus trap, ring moi diem dung),
 * Shift+Tab, Esc lui cap + focus ve nut da mo, Esc cap 1 dong + focus ve nut Menu, Back tra focus. Anh ring body.
 * Chay (ca 2 kieu): STORE_PASSWORD=... node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-t07-a11y.cjs
 * Hoac don le: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/menu-drawer-t07-a11y.cjs <outDir> <tag> [path]
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [outDir, tag, url = '/?view=qa-menu-drawer'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
const rm = p => p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
const desc = p => p.evaluate(s => {
  const d = document.querySelector(s), a = document.activeElement;
  if (!a || a === document.body) return { el: 'BODY', text: '', inside: false };
  const c = getComputedStyle(a), r = a.getBoundingClientRect(), pn = d.querySelector('.overlay-dialog__panel').getBoundingClientRect();
  const ow = parseFloat(c.outlineWidth) || 0, off = parseFloat(c.outlineOffset) || 0;
  const ext = Math.max(0, ow + off);
  return { el: a.tagName.toLowerCase() + (a.className ? '.' + String(a.className).split(' ')[0] : ''), text: (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28),
    inside: d.contains(a), fv: a.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor + ' off ' + c.outlineOffset, shadow: c.boxShadow === 'none' ? '' : c.boxShadow.slice(0, 60),
    ringVisible: (c.outlineStyle !== 'none' && ow >= 2 && c.outlineColor !== 'rgba(0, 0, 0, 0)') || c.boxShadow !== 'none',
    ringInsidePanel: r.left - ext >= pn.left - 0.5 && r.right + ext <= pn.right + 0.5, rect: [r.left, r.top, r.right, r.bottom].map(Math.round) };
}, D);
const axe = async p => (await new AxeBuilder({ page: p }).include(D).withTags(TAGS).analyze()).violations.map(v => v.id + '/' + v.impact + ': ' + v.nodes.map(n => n.target.join(' ')).join('|').slice(0, 200));
const level = p => p.evaluate(s => [...document.querySelectorAll(s + ' .menu-drawer__panel')].filter(x => !x.hidden && x.offsetParent !== null).length, D);
async function tabLoop(p, r, key, shot) {
  const stops = []; const first = await desc(p); stops.push(first);
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press('Tab'); await p.waitForTimeout(120);
    const d = await desc(p); stops.push(d);
    if (!d.inside) break;
    if (shot && d.el.includes('overlay-dialog__body')) await p.screenshot({ path: shot });
    if (d.el === first.el && d.text === first.text) break;
  }
  await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(100); const sh = await desc(p);
  r[key] = { count: stops.length, allInside: stops.every(s => s.inside), noRing: stops.filter(s => !s.ringVisible).map(s => s.el + ':' + s.text), ringOutsidePanel: stops.filter(s => !s.ringInsidePanel).map(s => s.el + ':' + s.text), stops: stops.map(s => [s.el, s.text, 'fv=' + s.fv, s.outline].join('|')), shiftTab: sh.el + '|' + sh.text + '|inside=' + sh.inside };
}
(async () => {
  const res = { tag };
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500; const r = res['w' + w] = {};
    const o = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const p = o.page; await rm(p); const dlg = p.locator(D);
    const menuBtn = p.locator('.site-header__menu').first();
    await menuBtn.focus(); await p.keyboard.press('Enter'); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
    r.openFocus = await desc(p); r.expandedAfterOpen = await menuBtn.getAttribute('aria-expanded');
    r.axL1 = await axe(p); await p.screenshot({ path: pth.join(outDir, `${tag}-L1-${w}.png`) });
    await tabLoop(p, r, 'tabL1', pth.join(outDir, `${tag}-L1-bodyring-${w}.png`));
    const openBtn1 = dlg.locator('.menu-drawer__open').first();
    r.openerL1 = (await openBtn1.textContent()).trim().slice(0, 30);
    await openBtn1.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    r.afterOpenL2 = await desc(p); r.levelL2 = await level(p);
    r.axL2 = await axe(p); await p.screenshot({ path: pth.join(outDir, `${tag}-L2-${w}.png`) });
    const hasL3 = await dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__open').count();
    await tabLoop(p, r, 'tabL2', pth.join(outDir, `${tag}-L2-bodyring-${w}.png`));
    await dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__back').last().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    r.backFromL2 = { focus: await desc(p), level: await level(p) };
    await openBtn1.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    r.escFromL2 = { focus: await desc(p), level: await level(p), open: await p.evaluate(s => document.querySelector(s).open, D) };
    if (hasL3) {
      await openBtn1.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
      const o2 = dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__open').first(); r.openerL2 = (await o2.textContent()).trim().slice(0, 30);
      await o2.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
      r.afterOpenL3 = await desc(p); r.levelL3 = await level(p);
      r.axL3 = await axe(p); await p.screenshot({ path: pth.join(outDir, `${tag}-L3-${w}.png`) });
      await tabLoop(p, r, 'tabL3', pth.join(outDir, `${tag}-L3-bodyring-${w}.png`));
      await dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__back').last().focus(); await p.keyboard.press('Space'); await p.waitForTimeout(800);
      r.backFromL3 = { focus: await desc(p), level: await level(p) };
      await o2.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
      await p.keyboard.press('Escape'); await p.waitForTimeout(800);
      r.escFromL3 = { focus: await desc(p), level: await level(p), open: await p.evaluate(s => document.querySelector(s).open, D) };
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(900);
    r.escFromL1 = { open: await p.evaluate(s => document.querySelector(s).open, D), focus: await p.evaluate(() => { const a = document.activeElement; return a.tagName + '.' + a.className + ' expanded=' + a.getAttribute('aria-expanded'); }) };
    r.docScrollX = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 2)); console.log('ok', tag);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
