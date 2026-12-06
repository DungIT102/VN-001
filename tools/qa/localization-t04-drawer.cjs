// localization-t04-drawer.cjs: rect chan drawer (short/drill/long menu 1440+375). Chay tu tools/: STORE_PASSWORD=.. node qa/localization-t04-drawer.cjs <outDir> <tag>  (hoac qua menu-drawer-t04-a11y2-both.cjs)
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const [outDir, tag] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
const rm = p => p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
const measure = p => p.evaluate(s => {
  const d = document.querySelector(s), b = d.querySelector('.overlay-dialog__body'), t = d.querySelector('.localization-form__trigger--drawer');
  const last = [...d.querySelectorAll('.menu-drawer__content > :not(template):not(.localization-form__trigger)')].filter(e => e.offsetParent).pop();
  const R = e => e && (r => ({ t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), w: Math.round(r.width) }))(e.getBoundingClientRect());
  const cs = getComputedStyle(b);
  return { dialog: R(d), body: R(b), bodyPadB: cs.paddingBottom, scrollH: b.scrollHeight, clientH: b.clientHeight, scrollW: b.scrollWidth, clientW: b.clientWidth, trigger: R(t), lastBlock: R(last), gapLastToTrigger: t && last ? Math.round(t.getBoundingClientRect().top - last.getBoundingClientRect().bottom) : null };
}, D);
(async () => {
  const res = { tag };
  for (const vw of [1440, 375]) {
    const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: vw, height: 900 } });
    const p = o.page; const k = res['v' + vw] = {};
    await rm(p); await p.locator('.site-header__menu').first().click();
    await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
    k.short = await measure(p);
    await p.screenshot({ path: pth.join(outDir, `${tag}-${vw}-short.png`) });
    // drill-down panel (first summary)
    const sm = p.locator(D + ' summary, ' + D + ' .menu-drawer__open').first();
    if (await sm.count()) { await sm.click(); await p.waitForTimeout(700); k.drill = await measure(p); await p.screenshot({ path: pth.join(outDir, `${tag}-${vw}-drill.png`) });
      const back = p.locator(D + ' .menu-drawer__back').first(); if (await back.isVisible().catch(() => false)) { await back.click(); await p.waitForTimeout(500); } }
    // long menu
    await p.evaluate(s => { const ul = document.querySelector(s + ' .menu-drawer__nav > ul, ' + s + ' .menu-drawer__nav > .menu-drawer__list'); const tpl = ul && ul.querySelector('li:last-child'); if (!tpl) return; for (let i = 0; i < 20; i++) { const c = tpl.cloneNode(true); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); ul.appendChild(c); } }, D);
    await p.waitForTimeout(300);
    k.long = await measure(p);
    await p.screenshot({ path: pth.join(outDir, `${tag}-${vw}-long-top.png`) });
    await p.evaluate(s => { const b = document.querySelector(s + ' .overlay-dialog__body'); b.scrollTop = b.scrollHeight; }, D); await p.waitForTimeout(300);
    k.longEnd = await measure(p);
    await p.screenshot({ path: pth.join(outDir, `${tag}-${vw}-long-end.png`) });
    if (vw === 1440) {
      // hover on footer toggle
      await p.evaluate(s => { document.querySelector(s + ' .overlay-dialog__body').scrollTop = 1e5; }, D);
      const tg = p.locator(D + ' .localization-form__toggle'); await tg.hover(); await p.waitForTimeout(300);
      k.hoverDeco = await tg.locator('.localization-form__currency, .localization-form__language-name').first().evaluate(e => getComputedStyle(e).textDecorationLine);
      await p.screenshot({ path: pth.join(outDir, `${tag}-1440-toggle-hover.png`) });
    }
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
})().catch(e => { console.error(e); process.exit(1); });
