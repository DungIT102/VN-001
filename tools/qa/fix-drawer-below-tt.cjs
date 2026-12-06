/** FIX-06 T02-04 N7/N8: text-transform (setting --stf-tt-menu) + backdrop blur của menu-drawer. Chạy qua wrapper (Sidebar rồi Below):
 *  ENGINE=chromium STORE_PASSWORD=… QA_BASE=… node qa/menu-drawer-t04-a11y2-both.cjs <outDir> fix-drawer-below-tt.cjs   (script con nhận <outDir> <tag>)
 *  Ghi <outDir>/<tag>-<engine>.json + ảnh <tag>-<engine>-<w>-*.png. Env PAGE_PATH mặc định "/". */
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const fs = require('fs');
const SEL = {
  label: '.site-header__menu-label',
  l1link: '.menu-drawer__list > .menu-drawer__item > .menu-drawer__link',
  l1sum: '.menu-drawer__list > .menu-drawer__item > .menu-drawer__details > .menu-drawer__summary',
  l1open: '.menu-drawer__list > .menu-drawer__item > .menu-drawer__open',
  title: '.menu-drawer--below .overlay-dialog__title',
  secondary: '.menu-drawer__secondary .menu-drawer__link',
  back: '.menu-drawer__panel:not([hidden]) .menu-drawer__back',
  panelItem: '.menu-drawer__panel:not([hidden]) :is(.menu-drawer__link, .menu-drawer__open)',
  panelTitle: '.menu-drawer__panel:not([hidden]) .menu-drawer__panel-title',
};
const measure = SEL => {
  const o = {};
  for (const [k, s] of Object.entries(SEL)) {
    const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length) || document.querySelector(s);
    o[k] = e ? getComputedStyle(e).textTransform + ' | ' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20) + (e.getClientRects().length ? '' : ' [hidden]') : null;
  }
  return o;
};
(async () => {
  const [out, tag] = process.argv.slice(2); const engine = process.env.ENGINE || 'chromium';
  const pth = process.env.PAGE_PATH || '/';
  const res = [];
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const { browser, page } = await openPreview({ path: pth, viewport: { width: w, height: h }, browserName: engine });
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe, #NewsletterPopup').forEach(e => e.remove()));
    const r = { w, tag, engine, varHtml: await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--stf-tt-menu').trim()) };
    r.blurVar = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--stf-overlay-backdrop-filter').trim());
    r.closedShot = `${out}/${tag}-${engine}-${w}-closed.png`; await page.screenshot({ path: r.closedShot });
    r.closedLabel = await page.evaluate(measure, SEL);
    await page.locator('.site-header__menu').first().click();
    await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
    await page.waitForTimeout(800);
    r.openOn = await page.evaluate(measure, SEL);
    // Phép thử tiêm DOM (chứng minh selector, không phải dữ liệu menu thật)
    await page.evaluate(() => { const c = document.querySelector('menu-drawer'); const h = '<nav class="menu-drawer__secondary"><ul class="menu-drawer__list" role="list"><li class="menu-drawer__item"><a class="menu-drawer__link" href="#">Inj secondary</a></li></ul></nav><nav class="menu-drawer__account"><ul class="menu-drawer__list" role="list"><li class="menu-drawer__item"><a class="menu-drawer__link" href="#">Inj account</a></li></ul></nav>'; c.insertAdjacentHTML('beforeend', h); });
    const INJ = { secondary: '.menu-drawer__secondary .menu-drawer__link', account: '.menu-drawer__account .menu-drawer__link' };
    r.injOn = await page.evaluate(measure, INJ);
    await page.evaluate(() => document.documentElement.style.setProperty('--stf-tt-menu', 'none'));
    r.injNone = await page.evaluate(measure, INJ);
    await page.evaluate(() => document.documentElement.style.removeProperty('--stf-tt-menu'));
    r.backdrop = await page.evaluate(() => { const d = document.querySelector('dialog[id^="MenuDrawer-"]'); const b = getComputedStyle(d, '::backdrop'); return { backdropFilter: b.backdropFilter, webkit: b.webkitBackdropFilter, bg: b.backgroundColor }; });
    r.openShot = `${out}/${tag}-${engine}-${w}-open.png`; await page.screenshot({ path: r.openShot });
    await page.evaluate(() => document.documentElement.style.setProperty('--stf-tt-menu', 'none'));
    r.openNone = await page.evaluate(measure, SEL);
    await page.evaluate(() => document.documentElement.style.removeProperty('--stf-tt-menu'));
    // panel cấp 2
    const sum = page.locator(SEL.l1open).first();
    if (await sum.count()) {
      r.panelOpenedFrom = (await sum.textContent()).trim();
      await sum.click(); await page.waitForTimeout(900);
      r.panelOn = await page.evaluate(measure, SEL);
      r.panelShot = `${out}/${tag}-${engine}-${w}-panel.png`; await page.screenshot({ path: r.panelShot });
      await page.evaluate(() => document.documentElement.style.setProperty('--stf-tt-menu', 'none'));
      r.panelNone = await page.evaluate(measure, SEL);
    }
    res.push(r); await browser.close();
  }
  fs.writeFileSync(`${out}/${tag}-${engine}.json`, JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
