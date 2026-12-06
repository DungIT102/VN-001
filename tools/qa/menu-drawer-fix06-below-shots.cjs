/** FIX-06 T02-04 (kèm ảnh chụp + bottom): đo dialog/backdrop Below. Chạy từ tools/: ENGINE=chromium STORE_PASSWORD=… QA_BASE=… node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-fix06-below-shots.cjs */
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const fs = require('fs'); (async () => {
  const [out, tag] = process.argv.slice(2); const engine = process.env.ENGINE || 'chromium';
  const res = [];
  for (const [w, h, sy] of [[1440, 900, 0], [1440, 900, 600], [375, 812, 0], [375, 812, 600]]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: w, height: h }, browserName: engine });
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe, #NewsletterPopup').forEach(e => e.remove()));
    if (sy) { await page.evaluate(y => scrollTo(0, y), sy); await page.waitForTimeout(600); await page.evaluate(() => scrollBy(0, -10)); await page.waitForTimeout(800); }
    await page.locator('.site-header__menu').first().click();
    await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
    await page.waitForTimeout(800);
    const m = await page.evaluate(() => {
      const d = document.querySelector('dialog[id^="MenuDrawer-"]'); const r = d.getBoundingClientRect();
      const h = document.querySelector('site-header').getBoundingClientRect();
      const bd = getComputedStyle(d, '::backdrop'); const hb = d.querySelector('.overlay-dialog__header').getBoundingClientRect();
      return { style: d.querySelector('menu-drawer')?.dataset.style, top: r.top, bottom: r.bottom, h: r.height, hdrTop: h.top, hdrBottom: h.bottom, barMidY: hb.top + hb.height / 2, hdrMidY: h.top + h.height / 2,
        mdTop: d.style.getPropertyValue('--stf-md-top'), mdBottom: d.style.getPropertyValue('--stf-md-bottom'), bdVar: bd.getPropertyValue('--stf-md-bottom'), bdTop: bd.top, bdIns: bd.insetBlockStart, bdH: bd.height, sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight };
    });
    await page.screenshot({ path: out + '/' + tag + '-' + w + '-' + sy + '.png' });
    res.push({ w, sy, ...m });
    await browser.close();
  }
  fs.writeFileSync(out + '/' + tag + '-' + engine + '.json', JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
