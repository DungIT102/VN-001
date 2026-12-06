/** FIX-06 T02-04 N3 (header không sticky, cuộn khỏi khung) + N4 (resize khi mở). Chạy từ tools/: ENGINE=chromium STORE_PASSWORD=… QA_BASE=… node qa/menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-fix06-below-n3n4.cjs
 * N3 dùng page.evaluate gỡ data-sticky trên site-header trước khi cuộn. */
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const fs = require('fs');
const measure = () => {
  const d = document.querySelector('dialog[id^="MenuDrawer-"]'); const r = d.getBoundingClientRect();
  const h = document.querySelector('site-header').getBoundingClientRect();
  const bd = getComputedStyle(d, '::backdrop');
  return { style: d.querySelector('menu-drawer')?.dataset.style, open: d.open, top: r.top, bottom: r.bottom, hdrTop: h.top, hdrBottom: h.bottom, bdTop: bd.top, bdIns: bd.insetBlockStart,
    mdTop: d.style.getPropertyValue('--stf-md-top'), mdBottom: d.style.getPropertyValue('--stf-md-bottom'), sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight, sy: scrollY,
    topEl: (() => { const e = document.elementFromPoint(innerWidth / 2, 0); return e && (e.tagName + '.' + e.className); })() };
};
const clean = p => p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe, #NewsletterPopup').forEach(e => e.remove()));
const raf2 = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
(async () => {
  const [out, tag] = process.argv.slice(2); const engine = process.env.ENGINE || 'chromium';
  const res = {};
  // N3
  for (const w of [1440, 375]) {
    const h = w === 1440 ? 900 : 812;
    const { browser, page } = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: w, height: h }, browserName: engine });
    await clean(page);
    await page.evaluate(() => document.querySelector('site-header').removeAttribute('data-sticky'));
    await page.evaluate(() => scrollTo(0, 800)); await page.waitForTimeout(800);
    const pre = await page.evaluate(() => ({ hdrTop: document.querySelector('site-header').getBoundingClientRect().top, hdrBottom: document.querySelector('site-header').getBoundingClientRect().bottom, sy: scrollY, docH: document.documentElement.scrollHeight }));
    await page.evaluate(() => document.querySelector('.site-header__menu').click());
    await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open); await page.waitForTimeout(800);
    res['N3-' + w] = { pre, ...(await page.evaluate(measure)) };
    await page.screenshot({ path: out + '/' + tag + '-n3-' + w + '.png' });
    await browser.close();
  }
  // N4
  {
    const { browser, page } = await openPreview({ path: '/?view=qa-menu-drawer', viewport: { width: 1440, height: 900 }, browserName: engine });
    await clean(page);
    await page.locator('.site-header__menu').first().click();
    await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open); await page.waitForTimeout(600);
    res['N4-1440'] = await page.evaluate(measure);
    for (const [w, h] of [[375, 812], [320, 640]]) {
      await page.setViewportSize({ width: w, height: h }); await raf2(page); await page.waitForTimeout(400); await raf2(page);
      res['N4-' + w] = await page.evaluate(measure);
      await page.screenshot({ path: out + '/' + tag + '-n4-' + w + '.png' });
    }
    await browser.close();
  }
  fs.writeFileSync(out + '/' + tag + '-n3n4-' + engine + '.json', JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
