// localization-t04-forced.cjs: PRD-06 AC-T04-A1 forced-colors anh + axe header/dialog.
// STORE_PASSWORD=.. MSYS_NO_PATHCONV=1 node qa/localization-t04-forced.cjs <outDir> [path]
const fs = require('fs'), pth = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [outDir, path = '/'] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]', DLG = 'dialog.localization-dialog[open]';
const st = (p, sel) => p.locator(sel).first().evaluate(e => { const c = getComputedStyle(e); return { deco: c.textDecorationLine, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, border: c.borderTopStyle + ' ' + c.borderTopWidth + ' ' + c.borderTopColor, bg: c.backgroundColor }; }).catch(e => ({ err: String(e).slice(0, 80) }));
const axe = async (p, inc) => { let b = new AxeBuilder({ page: p }).withTags(TAGS); for (const i of inc) b = b.include(i); const r = await b.analyze(); return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) })); };
(async () => {
  const res = {};
  for (const vw of [1440, 375]) {
    const o = await openPreview({ path, viewport: { width: vw, height: 900 }, contextOptions: { forcedColors: 'active', isMobile: vw < 500 } });
    const p = o.page; const k = res['v' + vw] = {};
    await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
    k.forced = await p.evaluate(() => matchMedia('(forced-colors: active)').matches);
    const shot = (n, sel) => (sel ? p.locator(sel).first() : p).screenshot({ path: pth.join(outDir, 'forced-' + vw + '-' + n + '.png') }).catch(e => { k['shotErr_' + n] = String(e).slice(0, 80); });
    let tg;
    if (vw >= 768) {
      const T = '.localization-form__trigger--header .localization-form__toggle';
      k.hdrBase = await st(p, T); k.divider = await st(p, '.localization-form__divider');
      await shot('hdr-base', '.localization-form__trigger--header'); await shot('hdr-full', '.shopify-section-group-header-group');
      await p.locator(T).first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      k.hdrFocus = await st(p, T); await shot('hdr-focus', '.localization-form__trigger--header');
      k.axeHeader = await axe(p, ['header']).catch(e => String(e).slice(0, 100));
      tg = T;
    } else {
      await p.locator('.site-header__menu').first().click();
      await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
      tg = D + ' .localization-form__toggle';
      k.drvBase = await st(p, tg); await shot('drawer-footer-base', D + ' .localization-form__trigger--drawer');
      await p.locator(tg).focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      k.drvFocus = await st(p, tg); await shot('drawer-footer-focus', D + ' .localization-form__trigger--drawer');
      k.axeDrawer = await axe(p, [D]);
    }
    await p.locator(tg).first().click(); await p.waitForTimeout(800);
    k.dlgOpen = await p.locator(DLG).count();
    if (k.dlgOpen) {
      const cur = DLG + ' .localization-form__option[aria-current="true"]';
      k.curCount = await p.locator(cur).count();
      k.cur = await st(p, cur + ' .localization-form__option-name');
      const non = DLG + ' .localization-form__option:not([aria-current="true"])';
      k.non = await st(p, non + ' .localization-form__option-name');
      await shot('dialog'); await shot('dialog-cur', cur);
      await p.locator(non).first().hover(); await p.waitForTimeout(200);
      k.nonHover = await st(p, non + ' .localization-form__option-name'); await shot('dialog-hover-other');
      await p.mouse.move(0, 0);
      await p.locator(non).first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      k.optFocus = await st(p, non); await shot('dialog-opt-focus');
      await p.locator(cur).first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      k.curFocus = await st(p, cur); await shot('dialog-cur-focus');
      k.axeDialog = await axe(p, [DLG]);
    }
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, 'forced.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
