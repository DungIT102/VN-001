// localization-t04-footer.cjs: PRD-06 T04 N1(b)/N3: khoang vach chan (border-top cua chan bo chon) -> day panel (dialog) + day body, menu ngan va dai (20 muc chen tam), 1440/375/320, anh.
// Chay tu tools/ qua wrapper: STORE_PASSWORD=.. MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2-both.cjs <outDir> localization-t04-footer.cjs
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const [outDir, tag] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
const m = p => p.evaluate(s => {
  const d = document.querySelector(s), b = d.querySelector('.overlay-dialog__body'), t = d.querySelector('.localization-form__trigger--drawer'), c = d.querySelector('.menu-drawer__content');
  const items = [...d.querySelectorAll('.menu-drawer__nav li, .menu-drawer__secondary a, .menu-drawer__account a')].filter(e => e.offsetParent); const last = items.pop();
  const dr = d.getBoundingClientRect(), br = b.getBoundingClientRect(), tr = t.getBoundingClientRect(), tg = t.querySelector('.localization-form__toggle').getBoundingClientRect(), lr = last.getBoundingClientRect(), cc = getComputedStyle(c);
  const R = x => +x.toFixed(1);
  return { dlgTop: R(dr.top), dlgBottom: R(dr.bottom), bodyBottom: R(br.bottom), ruleY: R(tr.top), ruleToDlgBottom: R(dr.bottom - tr.top), ruleToBodyBottom: R(br.bottom - tr.top), toggleH: R(tg.height), toggleW: R(tg.width), gapLastToRule: R(tr.top - lr.bottom), scrollH: b.scrollHeight, clientH: b.clientHeight, scrollTop: Math.round(b.scrollTop), bodyScrollW: b.scrollWidth, bodyClientW: b.clientWidth, docScrollW: document.documentElement.scrollWidth, docClientW: document.documentElement.clientWidth, contentDisplay: cc.display, afterContent: getComputedStyle(c, '::after').content };
}, D);
(async () => {
  const res = { tag };
  for (const vw of [1440, 375, 320]) {
    const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: vw, height: 900 } });
    const p = o.page; const k = res['v' + vw] = {};
    await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
    await p.locator('.site-header__menu').first().click();
    await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
    k.short = await m(p); await p.screenshot({ path: pth.join(outDir, tag + '-' + vw + '-short.png') });
    await p.evaluate(s => { const ul = document.querySelector(s + ' .menu-drawer__nav > ul, ' + s + ' .menu-drawer__nav > .menu-drawer__list'); const tpl = ul.querySelector('li:last-child'); for (let i = 0; i < 20; i++) { const c = tpl.cloneNode(true); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); ul.appendChild(c); } }, D);
    await p.waitForTimeout(300);
    k.longTop = await m(p); await p.screenshot({ path: pth.join(outDir, tag + '-' + vw + '-long-top.png') });
    await p.evaluate(s => { const b = document.querySelector(s + ' .overlay-dialog__body'); b.scrollTop = b.scrollHeight; }, D); await p.waitForTimeout(300);
    k.longEnd = await m(p); await p.screenshot({ path: pth.join(outDir, tag + '-' + vw + '-long-end.png') });
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 1)); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
