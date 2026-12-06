/**
 * cart-drawer-t02-line.cjs — PRD-07 T02: dong hang voi ten/bien the NGAN nhu thiet ke (DOM tam), do offset text block so voi anh, 1440.
 * Gia sU gio da co >=2 dong (chay cart-drawer-t02-measure.cjs truoc). QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=.. MSYS_NO_PATHCONV=1 node qa/cart-drawer-t02-line.cjs <outDir>
 */
const path = require('path');
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const out = process.argv[2];
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  await require('./cart-drawer-seed.cjs').seedCart(page, { lines: 2 }); await page.reload({ waitUntil: 'load' }); await sleep(1000); await page.evaluate(() => document.querySelector('dialog#CartDrawer-Dialog').showModal()); await sleep(700);
  await page.evaluate(() => { const l = document.querySelectorAll('dialog[open] .cart-line-item'); l[0].querySelector('.cart-line-item__name').textContent = 'Pleated midi dress (new)'; l[0].querySelector('.cart-line-item__variant').textContent = 'Emerald green / XS'; l[1].querySelector('.cart-line-item__name').textContent = 'Field jacket (variant image beyond first 6)'; l[1].querySelector('.cart-line-item__variant').textContent = 'Yellow / S'; });
  const m = await page.evaluate(() => [...document.querySelectorAll('dialog[open] .cart-line-item')].slice(0, 2).map((li) => {
    const q = (s) => { const b = li.querySelector(s).getBoundingClientRect(); return { top: +b.top.toFixed(1), bottom: +b.bottom.toFixed(1), left: +b.left.toFixed(1), right: +b.right.toFixed(1), h: +b.height.toFixed(1) }; };
    const img = q('img'); const info = q('.cart-line-item__name'); const st = q('.quantity-input'); const v = q('.cart-line-item__variant'); const price = q('.cart-line-item__price');
    return { img, nameTopRelImg: +(info.top - img.top).toFixed(1), nameH: info.h, variantTopRelNameBottom: +(v.top - info.bottom).toFixed(1), stepperTopRelVariantBottom: +(st.top - v.bottom).toFixed(1), stepperBottomRelImgBottom: +(img.bottom - st.bottom).toFixed(1), blockTop: info.top, blockBottom: st.bottom, blockCenterRelImgCenter: +(((info.top + st.bottom) / 2) - ((img.top + img.bottom) / 2)).toFixed(1), priceTopRelImg: +(price.top - img.top).toFixed(1), stepperW: st.right - st.left, nameLeft: info.left, priceRight: price.right };
  }));
  console.log(JSON.stringify(m, null, 1));
  await page.screenshot({ path: path.join(out, 'two-short-1440.png'), clip: { x: 825, y: 0, w: 600, h: 520 } }).catch(async () => page.screenshot({ path: path.join(out, 'two-short-1440.png'), clip: { x: 825, y: 0, width: 600, height: 520 } }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
