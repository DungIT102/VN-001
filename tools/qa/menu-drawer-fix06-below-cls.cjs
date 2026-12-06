/** FIX-06 T02-04 P1: CLS mở->đóng Below, 1440x900/375x812 x scroll 0/600; env BLOCKFONT=1 chặn font. Chạy qua wrapper: BLOCKFONT=1 QA_BASE=… STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-fix06-below-cls.cjs (chỉ đo khi tag=below) */
const { openPreview } = require('./preview.cjs'); const fs = require('fs');
(async () => {
  const [out, tag] = process.argv.slice(2); if (tag !== 'below') return;
  const block = process.env.BLOCKFONT === '1'; const res = [];
  for (const [w, h, sy] of [[1440, 900, 0], [1440, 900, 600], [375, 812, 0], [375, 812, 600]]) {
    const { browser, context, page } = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: w, height: h } });
    if (block) { await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, r => r.abort()); await context.route(/fonts\.shopifycdn\.com/, r => r.abort()); await page.reload({ waitUntil: 'load' }); }
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe, #NewsletterPopup').forEach(e => e.remove()));
    await page.evaluate(() => { window.__ls = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map(s => s.node && (s.node.tagName + '#' + s.node.id + '.' + s.node.className)) }); }).observe({ type: 'layout-shift', buffered: true }); });
    if (sy) { await page.evaluate(y => scrollTo(0, y), sy); await page.waitForTimeout(600); await page.evaluate(() => scrollBy(0, -10)); }
    await page.waitForTimeout(1500);
    const base = await page.evaluate(() => window.__ls.length);
    await page.locator('.site-header__menu').first().click();
    await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog[id^="MenuDrawer-"]').open);
    await page.waitForTimeout(1000);
    const all = await page.evaluate(() => window.__ls); const s = all.slice(base);
    res.push({ w, sy, block, sum: s.reduce((a, e) => a + e.v, 0), noInput: s.filter(e => !e.input).reduce((a, e) => a + e.v, 0), n: s.length, entries: s, pre: base });
    await browser.close();
  }
  fs.writeFileSync(out + '/cls-' + (block ? 'blocked' : 'free') + '.json', JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
