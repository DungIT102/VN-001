// localization-t04-cfg.cjs: PRD-06 T04 N4 + hoi quy PRD-05b: sua TAM sections/header-group.json (site-header settings), luon tra ban goc trong finally.
//  cfg A: bo chon bat + secondary/account menu; cfg B: ca 2 bo chon TAT + cung menu (khoang cach khoi drawer, display content, ::after);
//  cfg C: 4 menu rong (khong drawer): nut header 375/320 (rect, cuon ngang, Tab+Enter mo dialog, Esc dong); cfg D: ban goc (nut header an < 48em).
// Chay tu tools/: STORE_PASSWORD=.. MSYS_NO_PATHCONV=1 node qa/localization-t04-cfg.cjs <outDir>
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true });
const hg = pth.resolve(__dirname, '../../sections/header-group.json');
const orig = fs.readFileSync(hg); const txt = orig.toString('utf8');
const re = /"settings": \{\}(\s*\}\s*\},\s*"order")/;
const setCfg = s => fs.writeFileSync(hg, s ? txt.replace(re, '"settings": ' + JSON.stringify(s) + '$1') : orig);
const D = 'dialog[id^="MenuDrawer-"]';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(cond, vw = 375) { // poll until the page HTML satisfies cond (theme dev sync)
  for (let i = 0; i < 12; i++) { const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: vw, height: 900 } }); const ok = await o.page.evaluate(cond).catch(() => false); await o.browser.close(); if (ok) return i; await sleep(8000); }
  return -1;
}
const R = e => e && (r => ({ t: +r.top.toFixed(1), b: +r.bottom.toFixed(1), l: +r.left.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }))(e.getBoundingClientRect());
(async () => {
  const res = {};
  try {
    const menus = { secondary_menu: 'footer', customer_account_menu: 'customer-account-main-menu' };
    for (const [name, s, cond] of [
      ['A_on', menus, () => !!document.querySelector('.menu-drawer__secondary') && !!document.querySelector('.localization-form__trigger--drawer')],
      ['B_off', { ...menus, show_country_selector: false, show_language_selector: false }, () => !!document.querySelector('.menu-drawer__secondary') && !document.querySelector('.localization-form__trigger--drawer')]]) {
      setCfg(s); res[name + '_sync'] = await waitFor(cond);
      const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: 375, height: 900 } }); const p = o.page;
      await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
      await p.locator('.site-header__menu').first().click(); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
      res[name] = await p.evaluate(s => {
        const d = document.querySelector(s), c = d.querySelector('.menu-drawer__content'); const q = x => d.querySelector(x);
        const r = e => e && (b => ({ t: +b.top.toFixed(1), b: +b.bottom.toFixed(1), h: +b.height.toFixed(1) }))(e.getBoundingClientRect());
        const nav = r(q('.menu-drawer__nav')), sec = r(q('.menu-drawer__secondary')), acc = r(q('.menu-drawer__account')), cc = getComputedStyle(c);
        return { display: cc.display, flexDirection: cc.flexDirection, afterContent: getComputedStyle(c, '::after').content, afterDisplay: getComputedStyle(c, '::after').display, nav, sec, acc, gapNavSec: sec && +(sec.t - nav.b).toFixed(1), gapSecAcc: sec && acc && +(acc.t - sec.b).toFixed(1), contentH: r(c).h, hasTrigger: !!q('.localization-form__trigger--drawer') };
      }, D);
      await p.screenshot({ path: pth.join(outDir, name + '-375.png') }); await o.browser.close();
    }
    // cfg C: no drawer
    setCfg({ menu: '', drawer_menu: '', secondary_menu: '', customer_account_menu: '' });
    res.C_sync = await waitFor(() => !document.querySelector('.site-header__menu') && !!document.querySelector('.localization-form__trigger--header'));
    for (const vw of [375, 320]) {
      const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: vw, height: 900 }, contextOptions: { hasTouch: false } }); const p = o.page; const k = res['C_' + vw] = {};
      await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
      k.menuBtn = await p.locator('.site-header__menu').count();
      const T = p.locator('.localization-form__trigger--header .localization-form__toggle').first();
      k.visible = await T.isVisible(); k.triggerDisplay = await p.locator('.localization-form__trigger--header').first().evaluate(e => getComputedStyle(e).display);
      k.rect = await T.evaluate(R); k.headerOverflow = await p.evaluate(() => { const h = document.querySelector('.site-header'); return { hdrScrollW: h.scrollWidth, hdrClientW: h.clientWidth, docScrollW: document.documentElement.scrollWidth, docClientW: document.documentElement.clientWidth }; });
      k.inViewport = await T.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
      await p.screenshot({ path: pth.join(outDir, 'C-' + vw + '-header.png'), clip: { x: 0, y: 0, width: vw, height: 200 } });
      let hit = false; for (let i = 0; i < 40 && !hit; i++) { await p.keyboard.press('Tab'); hit = await p.evaluate(() => !!document.activeElement.closest('.localization-form__trigger--header')); }
      k.tabReached = hit;
      if (hit) { await p.keyboard.press('Enter'); await p.waitForTimeout(800); k.dialogOpen = await p.evaluate(() => { const d = document.querySelector('dialog.localization-dialog'); return !!d && d.open; });
        await p.screenshot({ path: pth.join(outDir, 'C-' + vw + '-dialog.png') });
        await p.keyboard.press('Escape'); await p.waitForTimeout(600); k.dialogOpenAfterEsc = await p.evaluate(() => { const d = document.querySelector('dialog.localization-dialog'); return !!d && d.open; });
        k.focusBack = await p.evaluate(() => !!document.activeElement.closest('.localization-form__trigger--header')); }
      await o.browser.close();
    }
  } finally { fs.writeFileSync(hg, orig); }
  // cfg D: restored, drawer present -> header button hidden < 48em
  res.D_sync = await waitFor(() => !!document.querySelector('.site-header__menu') && !!document.querySelector('.localization-form__trigger--header'));
  for (const vw of [375, 320, 1440]) {
    const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: vw, height: 900 } }); const p = o.page;
    res['D_' + vw] = await p.evaluate(() => { const e = document.querySelector('.localization-form__trigger--header'); return { display: getComputedStyle(e).display, always: e.classList.contains('localization-form__trigger--always') }; });
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, 'cfg.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
