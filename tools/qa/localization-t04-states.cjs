// localization-t04-states.cjs: PRD-06 T04 N1/N3. Trang thai nut/dong danh sach (hover, focus-visible, aria-current, co tat/ten bat) trong header (>=768), chan drawer, dialog; menu 20 muc o 320.
// Chay tu tools/ qua wrapper (Sidebar+Below): STORE_PASSWORD=.. MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2-both.cjs <outDir> localization-t04-states.cjs
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const [outDir, tag] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
const rm = p => p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
const st = (p, sel) => p.locator(sel).first().evaluate(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return { deco: c.textDecorationLine, off: c.textUnderlineOffset, op: c.opacity, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, w: +r.width.toFixed(1), h: +r.height.toFixed(1), color: c.color }; }).catch(e => ({ err: String(e).slice(0, 80) }));
(async () => {
  const res = { tag };
  for (const vw of [1440, 375, 320]) {
    const o = await openPreview({ path: '/?view=qa-localization', viewport: { width: vw, height: 900 } });
    const p = o.page; const k = res['v' + vw] = {}; await rm(p);
    const shot = (n, sel) => (sel ? p.locator(sel).first().screenshot({ path: pth.join(outDir, `${tag}-${vw}-${n}.png`) }) : p.screenshot({ path: pth.join(outDir, `${tag}-${vw}-${n}.png`) })).catch(e => { k['shotErr_' + n] = String(e).slice(0, 80); });
    if (vw >= 768) {
      const T = '.localization-form__trigger--header .localization-form__toggle', C = '.localization-form__trigger--header .localization-form__currency';
      k.hdrBase = await st(p, T); k.hdrBaseText = await st(p, C);
      await p.locator(T).first().hover(); k.hdrHover = await st(p, C); k.hdrHoverBox = await st(p, T); await shot('hdr-hover', '.localization-form__trigger--header');
      await p.mouse.move(0, 400); await p.keyboard.press('Tab'); await p.locator(T).first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      k.hdrFocus = await st(p, T); await shot('hdr-focus', '.localization-form__trigger--header');
    }
    // drawer
    await p.locator('.site-header__menu').first().click();
    await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
    const DT = D + ' .localization-form__toggle', DC = D + ' .localization-form__currency';
    k.drvBase = await st(p, DT); await shot('drawer-footer-base', D + ' .localization-form__trigger--drawer');
    await p.locator(DT).hover(); k.drvHover = await st(p, DC); k.drvHoverBox = await st(p, DT); await shot('drawer-footer-hover', D + ' .localization-form__trigger--drawer');
    await p.mouse.move(vw - 5, 300); await p.locator(DT).focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
    k.drvFocus = await st(p, DT); await shot('drawer-footer-focus', D + ' .localization-form__trigger--drawer');
    // flag off + country name on (DOM tam)
    await p.evaluate(s => { const c = document.querySelector(s + ' .localization-form__toggle-content'); c.querySelector('.localization-form__flag')?.remove(); if (!c.querySelector('.localization-form__country-name')) { const sp = document.createElement('span'); sp.className = 'localization-form__country-name'; sp.textContent = 'Bosnia and Herzegovina'; c.prepend(sp); } }, D);
    k.drvNameNoFlag = await st(p, DT); await shot('drawer-footer-noflag-name', D + ' .localization-form__trigger--drawer');
    // dialog
    await p.locator(DT).click(); await p.waitForTimeout(800);
    const dlg = 'dialog.localization-dialog[open]';
    k.dlgOpen = await p.locator(dlg).count();
    if (k.dlgOpen) {
      await shot('dialog');
      const cur = dlg + ' .localization-form__option[aria-current="true"] .localization-form__option-name';
      const opts = p.locator(dlg + ' .localization-form__option');
      k.optCount = await opts.count();
      k.curDeco = await st(p, cur);
      const nonCur = dlg + ' .localization-form__option:not([aria-current="true"])';
      k.optBase = await st(p, nonCur + ' .localization-form__option-name'); k.optBaseBox = await st(p, nonCur);
      await p.locator(nonCur).first().hover(); await p.waitForTimeout(150);
      k.optHover = await st(p, nonCur + ' .localization-form__option-name'); k.optHoverBox = await st(p, nonCur); await shot('dialog-opt-hover');
      await p.mouse.move(0, 0); await p.locator(nonCur).first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      k.optFocus = await st(p, nonCur); await shot('dialog-opt-focus');
      k.dlgOverflowX = await p.locator(dlg).first().evaluate(e => { const b = e.querySelector('.overlay-dialog__body') || e; return [b.scrollWidth, b.clientWidth]; });
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    }
    // N3 320: menu dai 20 muc
    await p.evaluate(s => { const d = document.querySelector(s); if (!d.open) d.showModal(); const ul = d.querySelector('.menu-drawer__nav > ul, .menu-drawer__nav > .menu-drawer__list'); const tpl = ul && ul.querySelector('li:last-child'); if (!tpl) return; for (let i = 0; i < 20; i++) { const c = tpl.cloneNode(true); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); ul.appendChild(c); } }, D);
    await p.waitForTimeout(400);
    const m = () => p.evaluate(s => { const d = document.querySelector(s), b = d.querySelector('.overlay-dialog__body'), t = d.querySelector('.localization-form__trigger--drawer'); const items = [...d.querySelectorAll('.menu-drawer__nav li')].filter(e => e.offsetParent); const last = items.pop(); const lr = last.getBoundingClientRect(), tr = t.getBoundingClientRect(), br = b.getBoundingClientRect(); return { dlgW: Math.round(d.getBoundingClientRect().width), scrollH: b.scrollHeight, clientH: b.clientHeight, scrollTop: b.scrollTop, scrollW: b.scrollWidth, clientW: b.clientWidth, trigTop: Math.round(tr.top), trigBottom: Math.round(tr.bottom), bodyBottom: Math.round(br.bottom), lastBottom: Math.round(lr.bottom), gap: Math.round(tr.top - lr.bottom), docScrollW: document.documentElement.scrollWidth }; }, D);
    k.longTop = await m(); await shot('long-top');
    await p.evaluate(s => { const b = document.querySelector(s + ' .overlay-dialog__body'); b.scrollTop = b.scrollHeight; }, D); await p.waitForTimeout(300);
    k.longEnd = await m(); await shot('long-end');
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 1)); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
