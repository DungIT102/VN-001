/** PRD-08c T03 lượt 2: AC-N2 (quick view icon, "+" thêm giỏ, swatch->quick view variant), AC-N4 (gỡ vùng/icon/lưới -> 0 lỗi), chẩn đoán 404. Chạy từ tools/: STORE_PASSWORD=… QA_BASE=… MSYS_NO_PATHCONV=1 node qa/pch-t03-func2.cjs <out.json> <thư-mục-ảnh> */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const path = require('path');
(async () => {
  const outFile = process.argv[2]; const shotDir = process.argv[3] || path.dirname(outFile);
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  const out = { step: 'init', console: [], bad: [], n2: {}, n4: {} };
  let step = 'init';
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push({ step, t: m.type(), text: m.text(), loc: m.location().url }); });
  page.on('pageerror', (e) => out.console.push({ step, t: 'pageerror', text: e.message }));
  page.on('response', (r) => { if (r.status() >= 400) out.bad.push({ step, status: r.status(), url: r.url(), method: r.request().method() }); });
  const addPosts = [];
  page.on('request', (r) => { if (/\/cart\/add/.test(r.url()) && r.method() === 'POST') addPosts.push(r.url()); });
  const prep = () => page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  const clear = () => page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
  const center = async (i) => { await page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].scrollIntoView({ block: 'center' }), i); await settle(page); };
  await prep();
  // ---------- N2a quick view icon
  step = 'n2-qv';
  const qvIdx = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].findIndex((c) => c.querySelector('a[data-quick-view]')));
  out.n2.qvCardIndex = qvIdx;
  if (qvIdx >= 0) {
    await center(qvIdx);
    const card = page.locator('[data-product-card]').nth(qvIdx);
    out.n2.cardName = await card.evaluate((c) => (c.querySelector('a[href*="/products/"]') || {}).textContent.trim().slice(0, 80));
    const cb = await card.boundingBox();
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await page.waitForTimeout(300); await settle(page, '[data-product-card]');
    const icon = card.locator('a[data-quick-view]').first();
    const ib = await icon.boundingBox();
    out.n2.iconBox = ib;
    await page.mouse.move(ib.x + ib.width / 2, ib.y + ib.height / 2); await page.waitForTimeout(200);
    await page.mouse.click(ib.x + ib.width / 2, ib.y + ib.height / 2);
    await page.locator('dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
    await settle(page);
    out.n2.qvOpen = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); return d ? { text: d.innerText.slice(0, 200), h: [...d.querySelectorAll('h1,h2,h3')].map((h) => h.textContent.trim()) } : null; });
    await page.screenshot({ path: path.join(shotDir, 'n2-qv-run2.png') });
    await page.keyboard.press('Escape'); await settle(page);
    out.n2.qvClosed = await page.evaluate(() => !document.querySelector('dialog[open]'));
    out.n2.focusAfterClose = await page.evaluate(() => { const a = document.activeElement; return a ? { tag: a.tagName, qv: a.hasAttribute('data-quick-view'), cls: a.className && String(a.className).slice(0, 60) } : null; });
  }
  // ---------- N2b "+" button
  step = 'n2-plus';
  out.n2.clear1 = await clear();
  const plusIdx = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].findIndex((c) => { const a = c.querySelector('.product-card__action'); return a && !a.querySelector('.product-card__sizes') && a.querySelector('button[type=submit]') && !a.querySelector('button[type=submit]').disabled; }));
  out.n2.plusIndex = plusIdx;
  if (plusIdx >= 0) {
    await center(plusIdx);
    const card = page.locator('[data-product-card]').nth(plusIdx);
    const cb = await card.boundingBox();
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await page.waitForTimeout(300); await settle(page, '[data-product-card]');
    const btn = card.locator('.product-card__action button[type=submit]').first();
    const bb = await btn.boundingBox();
    out.n2.plusBox = bb;
    const n0 = addPosts.length;
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(200);
    await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.locator('dialog[open], cart-drawer[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
    await settle(page);
    out.n2.plusPosts = addPosts.slice(n0);
    out.n2.drawerOpen = await page.evaluate(() => !!document.querySelector('dialog[open], cart-drawer[open]'));
    await page.screenshot({ path: path.join(shotDir, 'n2-plus-drawer-run2.png') });
    out.n2.cart = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()).then((c) => ({ count: c.item_count, items: c.items.map((i) => ({ id: i.variant_id, t: i.title })) })));
    await page.keyboard.press('Escape'); await settle(page);
    const cartPage = await page.evaluate(() => fetch('/cart').then((r) => r.text()).then((h) => h.includes('/cart/change') || /cart-item|cart__item|data-line/.test(h)));
    out.n2.cartPageHasLine = cartPage;
  }
  // ---------- N2c swatch -> quick view variant
  step = 'n2-swatch-qv';
  const swIdx = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].findIndex((c) => c.querySelectorAll('input[type=radio]').length >= 2 && c.querySelector('a[data-quick-view]')));
  out.n2.swatchIndex = swIdx;
  if (swIdx >= 0) {
    await center(swIdx);
    const card = page.locator('[data-product-card]').nth(swIdx);
    const radios = card.locator('input[type=radio]');
    const r2 = radios.nth(1); const rid = await r2.getAttribute('id');
    out.n2.radioValue = await r2.getAttribute('value');
    await card.locator('label[for="' + rid + '"]').first().click({ force: true });
    await page.waitForTimeout(300); await settle(page, '[data-product-card]');
    const cb = await card.boundingBox();
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await page.waitForTimeout(300);
    out.n2.qvHref = await card.locator('a[data-quick-view]').first().getAttribute('href');
    const handle = await card.evaluate((el) => (el.querySelector('a[href*="/products/"]').getAttribute('href').match(/\/products\/([^?#]+)/) || [])[1]);
    const p = await page.evaluate((h) => fetch('/products/' + h + '.js').then((r) => r.json()).then((p) => ({ options: p.options.map((o) => o.name || o), variants: p.variants.map((v) => ({ id: v.id, o: v.options })) })), handle);
    out.n2.product = p;
    const vid = (out.n2.qvHref.match(/variant=(\d+)/) || [])[1];
    out.n2.hrefVariantOptions = (p.variants.find((v) => String(v.id) === vid) || {}).o || null;
    const icon = card.locator('a[data-quick-view]').first(); const ib = await icon.boundingBox();
    await page.mouse.click(ib.x + ib.width / 2, ib.y + ib.height / 2);
    await page.locator('dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
    await settle(page);
    out.n2.qvChecked = await page.evaluate(() => [...document.querySelectorAll('dialog[open] input:checked, dialog[open] select')].map((i) => i.value));
    out.n2.qvUrlOrSelected = await page.evaluate(() => document.querySelector('dialog[open]') ? document.querySelector('dialog[open]').innerText.slice(0, 250) : null);
    await page.screenshot({ path: path.join(shotDir, 'n2-swatch-qv-run2.png') });
    await page.keyboard.press('Escape'); await settle(page);
  }
  out.n2.clear2 = await clear();
  // ---------- N4
  const interact = async (label) => {
    step = 'n4-' + label;
    const n = await page.evaluate(() => document.querySelectorAll('[data-product-card]').length);
    for (const i of [0, 1, 2].map((k) => Math.min(k * 3, n - 1))) {
      await center(i);
      const b = await page.locator('[data-product-card]').nth(i).boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(150);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height - 4); await page.waitForTimeout(150);
    }
    await page.evaluate(() => { const c = document.querySelector('[data-product-card]'); const a = c && c.querySelector('a,button'); if (a) a.focus(); });
    for (let k = 0; k < 10; k++) await page.keyboard.press('Tab');
    const sw = page.locator('[data-product-card] input[type=radio]');
    let swatchDone = false;
    const total = await sw.count();
    for (let k = 0; k < total && !swatchDone; k++) {
      const rd = sw.nth(k); const id = await rd.getAttribute('id');
      const lab = page.locator('label[for="' + id + '"]').first();
      if ((await rd.isChecked()) || !(await lab.count())) continue;
      await lab.click({ force: true, timeout: 3000 }).catch(() => {}); swatchDone = true;
    }
    await settle(page);
    const forms = page.locator('[data-product-card] form');
    const nf = await forms.count(); let sub = 'no-form';
    if (nf) { sub = await page.evaluate(() => { const f = document.querySelector('[data-product-card] form'); const b = f.querySelector('button[type=submit],button:not([type])'); try { b ? b.click() : f.requestSubmit(); return 'clicked'; } catch (e) { return 'err ' + e.message; } }); await page.waitForTimeout(800); await settle(page); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close && d.close())); }
    out.n4[label] = { swatchDone, forms: nf, submit: sub };
  };
  await interact('baseline');
  const removals = [['a-zones', '.product-card__zones'], ['b-icons', '.product-card__icons'], ['c-sizes-action', '.product-card__sizes, .product-card__action']];
  for (const [label, sel] of removals) {
    const removed = await page.evaluate((s) => { const els = document.querySelectorAll(s); els.forEach((e) => e.remove()); return els.length; }, sel);
    await interact(label); out.n4[label].removed = removed;
  }
  step = 'end';
  await clear();
  out.themeBad = out.bad.filter((b) => !/shop_events_listener|monorail|\/\/cdn\.shopify\.com\/shopifycloud|shopify\.com\/(web-pixels|wpm)/.test(b.url));
  out.consoleTheme = out.console.filter((c) => !/shop_events_listener/.test(c.text));
  out.consoleShopify = out.console.filter((c) => /shop_events_listener/.test(c.text));
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
