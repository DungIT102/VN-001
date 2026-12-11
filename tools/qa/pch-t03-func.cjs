/** PRD-08c T03 AC-N1 (hover zones inject, 1440) + AC-N3 (size grid add.js, swatch grid swap). Chạy từ tools/: STORE_PASSWORD=… QA_BASE=… MSYS_NO_PATHCONV=1 node qa/pch-t03-func.cjs <out.json> [thư-mục-ảnh] */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const path = require('path');
(async () => {
  const outFile = process.argv[2]; const shotDir = process.argv[3] || path.dirname(outFile);
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  const out = { console: [], addJs: [], n1: {}, n3: {} };
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => out.console.push('pageerror: ' + e.message));
  page.on('request', (r) => { if (/\/cart\/add/.test(r.url()) && r.method() === 'POST') out.addJs.push({ url: r.url(), body: r.postData() }); });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  const imgCount = (i) => page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].querySelectorAll('.product-card__zone-image img').length, i);
  // ---- N1
  const cards = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, z: c.querySelectorAll('.product-card__zone').length })));
  const best = cards.reduce((a, b) => (b.z > a.z ? b : a));
  const idx = best.i; out.n1.cardIndex = idx; out.n1.zones = best.z;
  await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), idx);
  await settle(page);
  const card = page.locator('[data-product-card]').nth(idx);
  out.n1.imgsBefore = await imgCount(idx);
  out.n1.templatesBefore = await card.locator('.product-card__zone-image template').count();
  const zones = await card.locator('.product-card__zone').all();
  const box = async (z) => z.boundingBox();
  const b1 = await box(zones[0]);
  await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height - 3);
  await page.waitForTimeout(300); await settle(page, '[data-product-card]');
  out.n1.imgsAfterHover = await imgCount(idx);
  out.n1.templatesAfter = await card.locator('.product-card__zone-image template').count();
  const z3 = Math.min(2, zones.length - 1);
  const b3 = await box(zones[z3]);
  await page.mouse.move(b3.x + b3.width / 2, b3.y + b3.height - 3);
  await page.waitForTimeout(200); await settle(page, '[data-product-card]');
  out.n1.opacities = await card.evaluate((c) => [...c.querySelectorAll('.product-card__zone')].map((z, i) => { const im = z.querySelector('.product-card__zone-image img'); const w = z.querySelector('.product-card__zone-image'); return { zone: i + 1, img: im ? getComputedStyle(im).opacity : null, wrap: getComputedStyle(w).opacity }; }));
  await card.screenshot({ path: path.join(shotDir, 'n1-zone3-hover.png') });
  await page.mouse.move(5, 5); await settle(page, '[data-product-card]');
  await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height - 3);
  await page.waitForTimeout(300); await settle(page, '[data-product-card]');
  out.n1.imgsAfterRehover = await imgCount(idx);
  await page.mouse.move(b3.x + b3.width / 2, b3.y + b3.height - 3);
  await page.waitForTimeout(150);
  const before = page.url();
  await Promise.all([page.waitForURL(/\/products\//, { timeout: 8000 }).catch(() => {}), page.mouse.down().then(() => page.mouse.up())]);
  out.n1.urlAfterClick = page.url(); out.n1.urlBefore = before;
  // ---- N3
  await page.goto(process.env.QA_BASE + '/collections/all', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  const clear = () => page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
  out.n3.clear1 = await clear();
  const sz = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, n: c.querySelectorAll('.product-card__size').length, sw: !!c.querySelector('template[data-swatch-sizes]') })));
  const si = sz.find((c) => c.n > 0 && !c.sw) || sz.find((c) => c.n > 0);
  out.n3.sizeCard = si;
  if (si) {
    await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), si.i);
    await settle(page);
    const c = page.locator('[data-product-card]').nth(si.i);
    const cell = c.locator('.product-card__size:not(:disabled)').nth(1).or(c.locator('.product-card__size:not(:disabled)').first()).first();
    const cells = c.locator('.product-card__size:not(:disabled)');
    const target = (await cells.count()) > 1 ? cells.nth(1) : cells.first();
    out.n3.cellText = await target.textContent(); out.n3.cellValue = await target.getAttribute('value');
    const cb = await target.boundingBox();
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await page.waitForTimeout(400);
    const n0 = out.addJs.length;
    await page.mouse.click(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.locator('cart-drawer dialog[open], cart-drawer[open], dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
    out.n3.posts = out.addJs.slice(n0);
    out.n3.drawerOpen = await page.evaluate(() => !!document.querySelector('dialog[open], cart-drawer[open]'));
    await page.screenshot({ path: path.join(shotDir, 'n3-drawer.png') });
    await page.keyboard.press('Escape'); await settle(page);
    out.n3.drawerClosed = await page.evaluate(() => !document.querySelector('dialog[open]'));
  }
  // swatch + grid
  out.n3.clear2 = await clear();
  const sw = sz.find((c) => c.sw && c.n > 0);
  out.n3.swatchCard = sw || null;
  const sw2 = sw || sz.find((c) => c.sw);
  if (sw2) {
    const c = page.locator('[data-product-card]').nth(sw2.i);
    await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), sw2.i);
    await settle(page);
    const gridVals = () => c.evaluate((el) => [...el.querySelectorAll('.product-card__size')].map((b) => b.value + (b.disabled ? '(x)' : '')));
    out.n3.gridBefore = await gridVals();
    const radios = c.locator('input[type=radio]');
    out.n3.radioCount = await radios.count();
    const r2 = radios.nth(1); const rid = await r2.getAttribute('id');
    await c.locator('label[for="' + rid + '"]').first().click({ force: true });
    await page.waitForTimeout(300); await settle(page, '[data-product-card]');
    out.n3.gridAfter = await gridVals();
    out.n3.gridChanged = JSON.stringify(out.n3.gridBefore) !== JSON.stringify(out.n3.gridAfter);
    out.n3.handle = await c.evaluate((el) => (el.querySelector('a[href*="/products/"]').getAttribute('href').match(/\/products\/([^?#]+)/) || [])[1]);
    out.n3.product = await page.evaluate((h) => fetch('/products/' + h + '.js').then((r) => r.json()).then((p) => ({ options: p.options, variants: p.variants.map((v) => ({ id: v.id, o: v.options, a: v.available })) })), out.n3.handle);
    out.n3.radioValue = await r2.getAttribute('value');
    const cells = c.locator('.product-card__size:not(:disabled)');
    if (await cells.count()) {
      const t = cells.first(); out.n3.swCellValue = await t.getAttribute('value');
      const tb = await t.boundingBox(); const n0 = out.addJs.length;
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.waitForTimeout(400);
      await page.mouse.click(tb.x + tb.width / 2, tb.y + tb.height / 2);
      await page.locator('dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
      out.n3.swPosts = out.addJs.slice(n0);
      await page.screenshot({ path: path.join(shotDir, 'n3-swatch.png') });
    }
    out.n3.clear3 = await clear();
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
