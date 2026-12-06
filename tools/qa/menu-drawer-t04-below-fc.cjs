/**
 * menu-drawer-t04-below-fc.cjs — đo rect nút X và chữ "Menu" kiểu Below @1440, forced-colors và thường, chụp ảnh.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-t04-below-fc.cjs (chỉ tag below có nghĩa)
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const [outDir, tag] = process.argv.slice(2); const D = 'dialog[id^="MenuDrawer-"]';
(async () => {
  const res = { tag };
  for (const fc of ['active', 'none']) {
    const o = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: 1440, height: 900 }, contextOptions: { forcedColors: fc } });
    const p = o.page;
    await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
    await p.locator('.site-header__menu').first().click();
    await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
    res[fc] = await p.evaluate(s => {
      const d = document.querySelector(s); const b0 = d.querySelector('.overlay-dialog__close').getBoundingClientRect();
      const t = d.querySelector('.overlay-dialog__title'); const rg = document.createRange(); rg.selectNodeContents(t);
      const bb = rg.getBoundingClientRect();
      return { cls: d.className, close: { x: b0.x, r: b0.right, w: b0.width }, title: { x: bb.x, r: bb.right } };
    }, D);
    await p.screenshot({ path: pth.join(outDir, tag + '-below-' + (fc === 'active' ? 'forced' : 'normal') + '.png') });
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, tag + '-below-fc.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
})();
