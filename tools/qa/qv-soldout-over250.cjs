/** PRD-14 AC-T02a-N1 (ca het hang that, trinh duyet) + PRD-08c ca >250 bien the (the qa-over-250) + doi chung qa-ten-sizes.
 * Chay tu tools/: STORE_PASSWORD=.. QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/qv-soldout-over250.cjs <out.json> [a|b|all]
 *  a = quick view qa-ten-sizes: Black/M -> doi sang Chocolate (M het) -> Sold out disabled; chon L -> bat lai.
 *  b = the qa-over-250 (swatch mau 2: luoi an, kinh lup, quick view mau 2, add -> /cart.js) va doi chung qa-ten-sizes (swatch Black). Don gio o cuoi. */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outFile = process.argv[2];
const mode = process.argv[3] || 'all';
const DLG = '[data-quick-view-root] dialog';
const out = { console: [], bad: [] };
const flush = () => fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
const drawerOpen = () => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d ? d.open : null; };
(async () => {
  const { browser, page } = await openPreview({ path: '/collections/qa-test', viewport: { width: 1440, height: 900 } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 250)); });
  page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 250)));
  page.on('response', (r) => { if (r.status() >= 400) out.bad.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
  await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  const getCard = (h) => page.locator('[data-product-card]').filter({ has: page.locator('a[href*="/products/' + h + '"]') }).first();
  const qvState = () => page.evaluate((d) => {
    const dlg = document.querySelector(d); const q = (s) => dlg.querySelector(s);
    const add = q('[data-quick-view-form] button[name=add]');
    return {
      id: q('input[name=id]')?.value ?? null, addText: add?.textContent.trim(), addDisabled: add?.disabled, ariaDisabled: add?.getAttribute('aria-disabled'),
      buy: dlg.querySelectorAll('.quick-view__buy').length, details: q('.quick-view__details')?.getAttribute('href'), price: q('.quick-view__price')?.textContent.trim(),
      checked: [...dlg.querySelectorAll('input[type=radio]:checked')].map((r) => r.value + (r.disabled ? '(disabled)' : '')),
      legends: [...dlg.querySelectorAll('legend')].map((l) => l.textContent.trim()),
    };
  }, DLG);
  async function openQv(handle) {
    const card = getCard(handle);
    await card.evaluate((c) => c.scrollIntoView({ block: 'center' })); await settle(page);
    await card.hover(); await sleep(500);
    const b = await card.locator('a[data-quick-view]').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await sleep(200);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForSelector(DLG + '[open]', { timeout: 15000 });
    await settle(page, DLG); await sleep(400);
  }
  async function pickLabel(text, name) {
    const lab = page.locator(DLG + ' label.quick-view__radio-label').filter({ hasText: new RegExp('^' + text + '(\\s*\\(Sold out\\))?$') });
    const l = name ? page.locator(DLG + ' input[name="' + name + '"] + label').filter({ hasText: new RegExp('^' + text) }) : lab;
    await l.first().click({ force: true });
    await sleep(1200); await settle(page, DLG);
  }
  const closeAll = async () => { await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await sleep(400); };

  if (mode === 'a' || mode === 'all') {
    const a = out.a = {};
    a.product = await page.evaluate(() => fetch('/products/qa-ten-sizes.js').then((r) => r.json()).then((p) => p.variants.filter((v) => /^(Chocolate Floral Sequin|Black)\/(M|L)$/.test(v.title.replace(' / ', '/'))).map((v) => v.id + ' ' + v.title + ' ' + v.available)));
    await openQv('qa-ten-sizes');
    a.initial = await qvState();
    // thu bam thang M khi dang Chocolate (radio disabled)
    await pickLabel('M', 'quick-view-option-2');
    a.afterClickDisabledM = await qvState();
    // duong thuc te: Black -> M -> Chocolate
    await pickLabel('Black', 'quick-view-option-1').catch(() => {});
    a.black = await qvState();
    await pickLabel('M', 'quick-view-option-2');
    a.blackM = await qvState();
    await page.locator(DLG + ' input[name="quick-view-option-1"] + label').first().click({ force: true });
    await sleep(1500); await settle(page, DLG);
    a.chocolateM = await qvState();
    await page.screenshot({ path: outFile.replace(/\.json$/, '-a-soldout.png') });
    await pickLabel('L', 'quick-view-option-2');
    a.chocolateL = await qvState();
    await page.screenshot({ path: outFile.replace(/\.json$/, '-a-L.png') });
    await closeAll(); flush();
  }

  if (mode === 'b' || mode === 'all') {
    const b = out.b = {};
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    const sizesVisible = (h) => getCard(h).evaluate((c) => [...c.querySelectorAll('form.product-card__sizes')].map((f) => { const r = f.getBoundingClientRect(); const cs = getComputedStyle(f); return { visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none', inputs: f.querySelectorAll('input').length, firstValue: f.querySelector('input')?.value }; }));
    for (const h of ['qa-over-250', 'qa-ten-sizes']) {
      const r = b[h] = {};
      const card = getCard(h);
      r.found = await card.count(); if (!r.found) continue;
      await card.evaluate((c) => c.scrollIntoView({ block: 'center' })); await settle(page);
      r.radios = await card.evaluate((c) => [...c.querySelectorAll('input[type=radio]')].map((x) => ({ id: x.id, v: x.value, checked: x.checked })).slice(0, 4));
      r.radioCount = await card.locator('input[type=radio]').count();
      r.checkedBefore = await card.evaluate((c) => c.querySelector('input[type=radio]:checked')?.value);
      await card.hover(); await sleep(500);
      r.sizesRest = await sizesVisible(h);
      const idx = Number(process.env.SWATCH_IDX || 1);
      await card.locator('label[for="' + r.radios[idx].id + '"]').first().click({ force: true });
      await sleep(600); await settle(page, '[data-product-card]');
      r.checkedAfter = await card.evaluate((c) => c.querySelector('input[type=radio]:checked')?.value);
      r.sizesAfter = await sizesVisible(h);
      await page.screenshot({ path: outFile.replace(/\.json$/, '-b-' + h + '-swatch2.png') });
      if (h === 'qa-ten-sizes') {
        r.sizeM = await card.evaluate((c) => [...c.querySelectorAll('form.product-card__sizes input')].map((i) => ({ v: i.value, disabled: i.disabled })));
        r.sizeLabelsM = await card.evaluate((c) => [...c.querySelectorAll('form.product-card__sizes label, form.product-card__sizes button')].map((l) => l.textContent.trim()).slice(0, 12));
      }
      await card.hover(); await sleep(400);
      r.qvHref = await card.locator('a[data-quick-view]').getAttribute('href');
      await openQv(h);
      r.qv = await qvState();
      r.qvTitle = (await page.locator(DLG + ' .quick-view__title').first().textContent()).trim();
      await page.screenshot({ path: outFile.replace(/\.json$/, '-b-' + h + '-qv.png') });
      if (h === 'qa-over-250') {
        const add = page.locator(DLG + ' [data-quick-view-form] button[name=add]').first();
        r.addDisabled = await add.isDisabled();
        if (!r.addDisabled) {
          await add.click();
          await page.waitForFunction(drawerOpen, null, { timeout: 15000 }).catch(() => {});
          await settle(page); await sleep(500);
          r.cartDrawerOpen = await page.evaluate(drawerOpen);
          const cart = await page.evaluate(() => fetch('/cart.js').then((x) => x.json()));
          r.cart = cart.items.map((x) => ({ variant: x.variant_id, qty: x.quantity, vt: x.variant_title }));
          r.cartMatchQvId = cart.items.length === 1 && String(cart.items[0].variant_id) === String(r.qv.id);
        }
      }
      await closeAll();
      flush();
    }
  }
  out.cartClear = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((x) => x.status));
  flush();
  await browser.close();
})().catch((e) => { out.fatal = String(e).slice(0, 500); flush(); console.error(e); process.exit(1); });
