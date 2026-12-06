// Repro: Esc closes cart drawer / menu drawer? Run from tools/: node <this> [chromium|firefox]
const path = require('path');
const { openPreview } = require(path.resolve('qa/preview.cjs'));
(async () => {
  const browserName = process.argv[2] || 'chromium';
  const out = [];
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, page } = await openPreview({ path: '/', browserName, viewport: vp });
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.waitForTimeout(1500);
    const st = () => page.evaluate(() => [...document.querySelectorAll('dialog')].map((d) => d.id + ':' + d.open).join(' '));
    const r = { vp: vp.width, browserName };
    // cart: mouse click open, Esc
    await page.click('[data-cart-drawer-trigger]');
    await page.waitForTimeout(800);
    r.cartOpen = await st();
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    r.cartAfterEsc1 = await st();
    // reopen, click inside panel body (not a control), Esc
    await page.click('[data-cart-drawer-trigger]'); await page.waitForTimeout(800);
    await page.mouse.click(vp.width - 40, vp.height / 2); await page.waitForTimeout(200);
    r.activeAfterInsideClick = await page.evaluate(() => document.activeElement && (document.activeElement.tagName + '.' + document.activeElement.className));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    r.cartAfterEsc2 = await st();
    if (await page.evaluate(() => document.querySelector('#CartDrawer-Dialog')?.open)) await page.evaluate(() => document.querySelector('#CartDrawer-Dialog').close());
    // menu (mobile only visible)
    const menuBtn = await page.$('.site-header__menu');
    if (menuBtn && await menuBtn.isVisible()) {
      await menuBtn.click(); await page.waitForTimeout(800);
      r.menuOpen = await st();
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      r.menuAfterEsc = await st();
    }
    r.errors = errs.slice(0, 5);
    out.push(r);
    await browser.close();
  }
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
