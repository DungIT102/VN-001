/**
 * menu-drawer-t07-esc.cjs — PRD-05b AC-T07-A1: Esc o cap 1 dong dialog va tra focus ve nut Menu (mo bang Enter va bang Space,
 * va sau khi vao cap 2 -> Back -> Esc), 1440 + 375. Kieu lay tu header-group.json.
 * Chay ca 2 kieu: STORE_PASSWORD=... node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-t07-esc.cjs
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const [outDir, tag, url = '/?view=qa-menu-drawer'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
(async () => {
  const res = { tag };
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500; const r = res['w' + w] = {};
    const o = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const p = o.page; await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
    const btn = p.locator('.site-header__menu').first();
    const st = () => p.evaluate(s => ({ open: document.querySelector(s).open, focusIsMenu: document.activeElement.classList.contains('site-header__menu'), active: document.activeElement.tagName + '.' + document.activeElement.className.toString().slice(0, 40) }), D);
    r.menuBtnAttrs = await btn.evaluate(e => ({ tag: e.tagName, ariaHaspopup: e.getAttribute('aria-haspopup'), ariaExpanded: e.getAttribute('aria-expanded'), command: e.getAttribute('command'), name: e.getAttribute('aria-label') || e.textContent.replace(/\s+/g, ' ').trim() }));
    for (const key of ['Enter', 'Space']) {
      await btn.focus(); await p.keyboard.press(key); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(800);
      await p.keyboard.press('Escape'); await p.waitForTimeout(800); r['escL1_' + key] = await st();
    }
    // vao cap 2 -> Back -> Esc
    await btn.focus(); await p.keyboard.press('Enter'); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(800);
    await p.locator(D + ' .menu-drawer__open').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    await p.locator(D + ' .menu-drawer__panel:not([hidden]) .menu-drawer__back').last().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800); r.escAfterBack = await st();
    // Esc 2 lan tu cap 2: cap 2 -> cap 1 -> dong
    await btn.focus(); await p.keyboard.press('Enter'); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(800);
    await p.locator(D + ' .menu-drawer__open').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800); r.esc1of2 = await st();
    await p.keyboard.press('Escape'); await p.waitForTimeout(800); r.esc2of2 = await st();
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 2)); console.log('ok', tag);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
