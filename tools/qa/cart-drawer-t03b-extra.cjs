/** cart-drawer-t03b-extra.cjs — T03b A1 bo sung: dau - (Shift+Tab tu o so), 422 lap lai (tieu de khong doi). Chay nhu cart-drawer-t03b-a11y.cjs, in ra console. */
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: 1440, height: 900 } });
  const st = () => page.evaluate(() => { const a = document.activeElement; const l = window.__live.splice(0); const e = [...document.querySelectorAll('cart-drawer .cart-line-item__error')].map((x) => x.textContent).filter(Boolean); return { act: a.dataset.quantityAction || (a.hasAttribute('data-quantity-field') ? 'field' : a.tagName), line: [...document.querySelectorAll('cart-drawer [data-key]')].indexOf(a.closest('[data-key]')), val: a.value, live: l, err: e }; });
  try {
    await seedCart(page, { lines: 1, qty: 3 }); await page.reload({ waitUntil: 'load' }); await sleep(800);
    await page.evaluate(() => { window.__live = []; new MutationObserver(() => window.__live.push(document.querySelector('#CartDrawer-Live').textContent)).observe(document.querySelector('#CartDrawer-Live'), { childList: true, characterData: true, subtree: true }); });
    await page.locator('[data-cart-drawer-trigger]').first().focus(); await page.keyboard.press('Enter'); await sleep(1200); await st();
    await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').focus());
    await page.keyboard.press('Shift+Tab'); console.log('shift-tab ->', JSON.stringify(await st()));
    await page.keyboard.press('Space'); await sleep(1800); console.log('minus', JSON.stringify(await st()));
    for (let i = 1; i <= 3; i++) {
      await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').focus());
      await page.keyboard.press('Control+A'); await page.keyboard.type('99999'); await page.keyboard.press('Enter'); await sleep(2200);
      console.log('422 #' + i, JSON.stringify(await st()));
    }
  } catch (e) { console.error(e); }
  await browser.close();
})();
