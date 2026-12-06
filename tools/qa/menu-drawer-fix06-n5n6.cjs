/** FIX-06 T02-04 N5 (chặn menu-drawer.js, Below) + N6 (Sidebar rect). Chạy từ tools/: ENGINE=chromium STORE_PASSWORD=… QA_BASE=… node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-fix06-n5n6.cjs
 * Mỗi lượt (tag sidebar|below) đo 1440x900 và 375x812: có/không chặn menu-drawer.js. */
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const fs = require('fs');
const measure = () => {
  const d = document.querySelector('dialog[id^="MenuDrawer-"]'); const r = d.getBoundingClientRect();
  const bd = getComputedStyle(d, '::backdrop');
  return { style: d.querySelector('menu-drawer')?.dataset.style, open: d.open, top: r.top, left: r.left, w: r.width, h: r.height, bottom: r.bottom,
    bdTop: bd.top, bdIns: bd.insetBlockStart, bdH: bd.height, bdPos: bd.position, mdTopAttr: d.style.getPropertyValue('--stf-md-top'), mdBottomAttr: d.style.getPropertyValue('--stf-md-bottom'),
    mdTopComp: getComputedStyle(d).getPropertyValue('--stf-md-top'), mdBotComp: getComputedStyle(d).getPropertyValue('--stf-md-bottom'), vh: innerHeight, sy: scrollY };
};
(async () => {
  const [out, tag] = process.argv.slice(2); const engine = process.env.ENGINE || 'chromium';
  const res = {};
  for (const block of [false, true]) for (const [w, h] of [[1440, 900], [375, 812]]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: w, height: h }, browserName: engine });
    const logs = []; const reqs = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', e => logs.push('pageerror: ' + e.message));
    page.on('requestfailed', r => reqs.push('failed: ' + r.url().slice(0, 120)));
    if (block) { await page.route(/menu-drawer\.js/, r => r.abort()); await page.reload(); }
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe, #NewsletterPopup').forEach(e => e.remove()));
    await page.waitForTimeout(500);
    let how = 'click';
    await page.locator('.site-header__menu').first().click().catch(() => {});
    await page.waitForTimeout(800);
    const opened = await page.evaluate(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
    if (!opened) { how = 'showModal'; await page.evaluate(() => document.querySelector('dialog[id^="MenuDrawer-"]').showModal()); await page.waitForTimeout(500); }
    const m = await page.evaluate(measure);
    const defined = await page.evaluate(() => !!customElements.get('menu-drawer'));
    res[(block ? 'blocked-' : 'normal-') + w] = { how, menuDrawerDefined: defined, ...m, logs, reqs };
    await page.screenshot({ path: out + '/' + tag + '-' + (block ? 'blocked' : 'normal') + '-' + w + '.png' });
    await browser.close();
  }
  fs.writeFileSync(out + '/' + tag + '-n5n6-' + engine + '.json', JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
