/** PRD-08c C1 AC-C1-INT1: quick view qua icon kinh lup the moi (short-sequinned-strappy-dress), mau 1 + mau 2, doi size, add, /cart.js, console.
 * Chay tu tools/: STORE_PASSWORD=.. QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-c1-int1.cjs <out.json> */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outFile = process.argv[2];
const DLG = '[data-quick-view-root] dialog';
const HANDLE = 'short-sequinned-strappy-dress';
const out = { console: [], bad: [] };
const flush = () => fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
const drawerOpen = () => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d ? d.open : null; };
(async () => {
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 250)); });
  page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 250)));
  page.on('response', (r) => { if (r.status() >= 400) out.bad.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
  await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  out.clear = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
  const getCard = () => page.locator('[data-product-card]').filter({ has: page.locator('a[href*="/products/' + HANDLE + '"]') }).first();
  let card = getCard();
  out.cardFound = await card.count();
  if (!out.cardFound) { flush(); await browser.close(); return; }
  out.product = await page.evaluate((h) => fetch('/products/' + h + '.js').then((r) => r.json()).then((p) => ({ title: p.title, variants: p.variants.map((v) => ({ id: v.id, o: v.options, a: v.available })) })), HANDLE);
  out.card = await card.evaluate((c) => ({ sizes: c.querySelectorAll('.product-card__size').length, radios: [...c.querySelectorAll('input[type=radio]')].map((r) => ({ id: r.id, v: r.value, checked: r.checked })), qv: c.querySelector('a[data-quick-view]')?.getAttribute('href') }));
  const radios = out.card.radios;
  async function runColor(k, radioIdx) {
    const r = out['color' + k] = {};
    card = getCard();
    await card.evaluate((c) => c.scrollIntoView({ block: 'center' }));
    await settle(page);
    if (radioIdx != null) {
      await card.hover(); await sleep(400);
      await card.locator('label[for="' + radios[radioIdx].id + '"]').first().click({ force: true });
      await sleep(400); await settle(page, '[data-product-card]');
    }
    r.cardColor = await card.evaluate((c) => c.querySelector('input[type=radio]:checked')?.value || null);
    r.qvHref = await card.locator('a[data-quick-view]').getAttribute('href');
    await card.hover(); await sleep(500);
    const b = await card.locator('a[data-quick-view]').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await sleep(200);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForSelector(DLG + '[open]', { timeout: 15000 });
    await settle(page, DLG); await sleep(400);
    r.title = (await page.locator(DLG + ' .quick-view__title').first().textContent()).trim();
    r.checkedLabels = await page.$$eval(DLG + ' input[type=radio]:checked', (rs) => rs.map((x) => (x.closest('label') || document.querySelector('label[for="' + x.id + '"]'))?.textContent.trim()));
    r.idBefore = await page.evaluate((d) => document.querySelector(d + ' input[name=id]')?.value, DLG);
    r.variantBefore = out.product.variants.find((v) => v.id == r.idBefore)?.o;
    await page.screenshot({ path: outFile.replace(/\.json$/, '-color' + k + '-qv.png') });
    flush();
  }
  async function sizeAdd(k) {
    const r = out['color' + k];
    const rads = await page.$$eval(DLG + ' input[type=radio]', (rs) => rs.map((x) => ({ id: x.id, name: x.name, value: x.value, checked: x.checked, disabled: x.disabled })));
    const sizeRadio = rads.filter((x) => x.name === 'quick-view-option-2' && !x.checked && !x.disabled)[1];
    r.pickedSizeId = sizeRadio.id;
    await page.locator(DLG + ' label[for="' + sizeRadio.id + '"]').click({ force: true });
    await page.waitForFunction(([d, b]) => { const e = document.querySelector(d + ' input[name=id]'); return e && e.value !== b; }, [DLG, r.idBefore], { timeout: 15000 }).catch(() => {});
    await settle(page, DLG); await sleep(600);
    r.idAfter = await page.evaluate((d) => document.querySelector(d + ' input[name=id]')?.value, DLG);
    r.variantAfter = out.product.variants.find((v) => v.id == r.idAfter);
    const add = page.locator(DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])').first();
    r.addDisabled = await add.isDisabled();
    await add.click();
    await page.waitForFunction(drawerOpen, null, { timeout: 15000 }).catch(() => {});
    await settle(page); await sleep(500);
    r.cartDrawerOpen = await page.evaluate(drawerOpen);
    r.qvOpenAfter = await page.evaluate((d) => document.querySelector(d).open, DLG);
    const cart = await page.evaluate(() => fetch('/cart.js').then((x) => x.json()));
    r.cart = cart.items.map((x) => ({ variant: x.variant_id, qty: x.quantity, vt: x.variant_title }));
    r.match = cart.items.length === 1 && String(cart.items[0].variant_id) === String(r.idAfter);
    await page.screenshot({ path: outFile.replace(/\.json$/, '-color' + k + '-cart.png') });
    flush();
  }
  await runColor(1, null);
  await sizeAdd(1);
  await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); });
  await sleep(500); await settle(page);
  out.clear2 = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((x) => x.status));
  if (radios.length > 1) { await runColor(2, 1); await sizeAdd(2); } else out.color2 = 'khong co mau thu 2';
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  flush();
  await browser.close();
})().catch((e) => { out.fatal = String(e).slice(0, 400); flush(); console.error(e); process.exit(1); });
