// menu-drawer-dom-count.cjs — PRD-05b AC-T06-P2: đếm phần tử DOM của drawer SAU JS nâng cấp (data-enhanced) và so trần 15 + 4×mục + 10×panel.
// Chạy (từ tools/): STORE_PASSWORD=… [PREVIEW_THEME_ID=…] MSYS_NO_PATHCONV=1 node qa/menu-drawer-dom-count.cjs ["/?view=qa-menu-drawer"] [width=375]
// In: số phần tử trong dialog (gồm dialog), trong <menu-drawer>, số mục (li cấp 1 của nav chính + mọi li), số panel, trần, đạt/không.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [p = '/?view=qa-menu-drawer', w = '375'] = process.argv.slice(2);
  const { browser, page } = await openPreview({ path: p, viewport: { width: +w, height: 812 } });
  await page.waitForFunction(() => document.querySelector('menu-drawer')?.hasAttribute('data-enhanced'), null, { timeout: 8000 }).catch(() => {});
  const r = await page.evaluate(() => {
    const dlg = document.querySelector('dialog[id^="MenuDrawer-"]');
    const md = dlg.querySelector("menu-drawer");
    const lvl1 = dlg.querySelectorAll('nav:first-of-type .menu-drawer__list > li').length;
    const allLi = dlg.querySelectorAll("li").length;
    const panels = dlg.querySelectorAll('.menu-drawer__panel').length;
    return { enhanced: md.hasAttribute('data-enhanced'), style: md.dataset.style, domDialog: 1 + dlg.querySelectorAll('*').length, domMenuDrawer: 1 + md.querySelectorAll('*').length, lvl1, allLi, panels };
  });
  r.ceilingByLvl1 = 15 + 4 * r.lvl1 + 10 * r.panels;
  r.ceilingByAllLi = 15 + 4 * r.allLi + 10 * r.panels;
  console.log(JSON.stringify(r));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
