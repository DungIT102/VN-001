/** PRD-08c T04 AC-N1 (trễ 2 s: loading, 3 lần bấm = 1 POST) + AC-N2 (422 giả → data-error, bấm lại được). Chạy từ tools/: STORE_PASSWORD=… QA_BASE=… MSYS_NO_PATHCONV=1 node qa/pch-t04-func.cjs <out.json> <thư-mục-ảnh> */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const path = require('path');
(async () => {
  const outFile = process.argv[2]; const shotDir = process.argv[3] || path.dirname(outFile);
  fs.mkdirSync(shotDir, { recursive: true });
  const out = { console: [], bad: [], n1: {}, n2: {} };
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  const track = (p, tag) => {
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(tag + ' ' + m.type() + ': ' + m.text()); });
    p.on('pageerror', (e) => out.console.push(tag + ' pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400) out.bad.push(tag + ' ' + r.status() + ' ' + r.url()); });
  };
  track(page, '[1440]');
  const posts = [];
  page.on('request', (r) => { if (/\/cart\/add/.test(r.url()) && r.method() === 'POST') posts.push(r.url()); });
  const prep = async (p) => {
    await p.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {}); /* banner cookie che thẻ ở 375 */
    await p.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
  };
  const pickCard = (p) => p.evaluate(() => { const l = [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, n: c.querySelectorAll('.product-card__size:not(:disabled)').length, sw: !!c.querySelector('template[data-swatch-sizes]') })); return (l.find((c) => c.n > 2 && !c.sw) || l.find((c) => c.n > 0)).i; });
  const cellState = (cell) => cell.evaluate((b) => {
    const cs = getComputedStyle(b); const bf = getComputedStyle(b, '::before'); const af = getComputedStyle(b, '::after');
    const act = b.closest('.product-card__action');
    return { loading: b.hasAttribute('data-loading'), ariaDisabled: b.getAttribute('aria-disabled'), text: b.textContent.trim(), color: cs.color, fontSize: cs.fontSize, beforeContent: bf.content, beforeAnim: bf.animationName, afterContent: af.content, afterAnim: af.animationName, status: act.querySelector('.product-card__status').textContent, dataError: act.hasAttribute('data-error') };
  });
  const hoverCell = async (idx, k) => {
    await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), idx);
    await settle(page);
    const card = page.locator('[data-product-card]').nth(idx);
    const cells = card.locator('.product-card__size:not(:disabled)');
    const cell = cells.nth(k);
    const media = await card.locator('.product-card__media').first().boundingBox();
    await page.mouse.move(media.x + media.width / 2, media.y + media.height / 2);
    await page.waitForTimeout(300); await settle(page, '[data-product-card]');
    return { card, cells, cell };
  };
  const clickAt = async (cell) => { const b = await cell.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); return b; };

  await prep(page);
  const idx = await pickCard(page); out.cardIndex = idx;
  // ---- N1
  {
    let hits = 0;
    await page.route('**/cart/add.js', async (route) => { hits++; await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
    const { card, cells, cell } = await hoverCell(idx, 1);
    out.n1.cellValue = await cell.getAttribute('value'); out.n1.cellCount = await cells.count();
    out.n1.before = await cellState(cell);
    const n0 = posts.length;
    const b = await cell.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.locator('[data-product-card]').nth(idx).locator('.product-card__size[data-loading]').first().waitFor({ timeout: 3000 }).catch(() => {});
    await settle(page, '[data-product-card]');
    out.n1.during = await cellState(cell);
    out.n1.othersDuring = await card.evaluate((c, v) => [...c.querySelectorAll('.product-card__size')].filter((b) => b.value !== v).map((b) => ({ v: b.value, loading: b.hasAttribute('data-loading'), aria: b.getAttribute('aria-disabled'), text: b.textContent.trim() })), out.n1.cellValue);
    await page.waitForTimeout(150);
    await card.locator('.product-card__action').first().screenshot({ path: path.join(shotDir, 'n1-loading-1440.png') }).catch(() => {});
    await page.screenshot({ path: path.join(shotDir, 'n1-loading-1440-full.png') });
    await page.locator('dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
    out.n1.drawerOpen = await page.evaluate(() => !!document.querySelector('dialog[open], cart-drawer[open]'));
    out.n1.posts = posts.length - n0; out.n1.routeHits = hits;
    out.n1.after = await cellState(cell);
    out.n1.cart = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()).then((c) => c.items.map((i) => ({ id: i.variant_id, q: i.quantity }))));
    await page.screenshot({ path: path.join(shotDir, 'n1-after-drawer.png') });
    await page.unroute('**/cart/add.js');
    await page.keyboard.press('Escape'); await settle(page);
  }
  // ---- N2 (1440)
  await prep(page);
  const probeErr = async (p, w) => {
    const desc = 'Thu nghiem: khong du ton kho (QA ' + w + ')';
    let hits = 0;
    await p.route('**/cart/add.js', (route) => { hits++; route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: desc }) }); });
    const { card, cell } = await hoverCell(idx, 1);
    const r = { desc };
    const n0 = posts.length;
    await clickAt(cell);
    await card.locator('.product-card__action[data-error]').first().waitFor({ timeout: 5000 }).catch(() => {});
    await settle(p, '[data-product-card]');
    r.err = await cellState(cell); r.postsErr = posts.length - n0; r.routeHits = hits;
    r.drawerOpenAfterErr = await p.evaluate(() => !!document.querySelector('dialog[open]'));
    r.statusBox = await card.locator('.product-card__status').boundingBox();
    r.cardBox = await card.boundingBox();
    r.iconsBox = await card.locator('.product-card__icons').first().boundingBox().catch(() => null);
    r.statusStyle = await card.locator('.product-card__status').evaluate((s) => { const c = getComputedStyle(s); return { pos: c.position, left: c.left, right: c.right, bottom: c.bottom, color: c.color, font: c.fontSize }; });
    await p.screenshot({ path: path.join(shotDir, 'n2-error-' + w + '.png') });
    await card.screenshot({ path: path.join(shotDir, 'n2-error-card-' + w + '.png') });
    return { r, card, cell };
  };
  {
    const { r, card, cell } = await probeErr(page, '1440');
    out.n2.at1440 = r;
    await page.unroute('**/cart/add.js');
    const n0 = posts.length;
    await clickAt(cell);
    await page.locator('dialog[open]').first().waitFor({ timeout: 8000 }).catch(() => {});
    out.n2.retryPosts = posts.length - n0;
    out.n2.retry = await cellState(cell);
    out.n2.retryDrawerOpen = await page.evaluate(() => !!document.querySelector('dialog[open]'));
    await page.keyboard.press('Escape'); await settle(page);
  }
  await prep(page);
  // ---- 375 (chỉ ảnh/quan sát)
  {
    const m = await openPreview({ path: '/collections/all', viewport: { width: 375, height: 800 } });
    track(m.page, '[375]');
    const p = m.page;
    await prep(p);
    const i2 = await pickCard(p);
    let hits = 0;
    await p.route('**/cart/add.js', (route) => { hits++; route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'Thu nghiem: khong du ton kho (QA 375)' }) }); });
    await p.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), i2);
    await settle(p);
    const card = p.locator('[data-product-card]').nth(i2);
    const media = await card.locator('.product-card__media').first().boundingBox();
    await p.mouse.move(media.x + media.width / 2, media.y + media.height / 2);
    await p.waitForTimeout(300); await settle(p, '[data-product-card]');
    const cell = card.locator('.product-card__size:not(:disabled)').nth(1);
    const vis = await cell.isVisible();
    out.n2.at375 = { cellVisible: vis };
    if (vis) {
      const b = await cell.boundingBox();
      await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await card.locator('.product-card__action[data-error]').first().waitFor({ timeout: 5000 }).catch(() => {});
      await settle(p, '[data-product-card]');
      out.n2.at375.err = await cell.evaluate((b) => ({ dataError: b.closest('.product-card__action').hasAttribute('data-error'), status: b.closest('.product-card__action').querySelector('.product-card__status').textContent }));
      out.n2.at375.statusBox = await card.locator('.product-card__status').boundingBox();
      out.n2.at375.cardBox = await card.boundingBox();
      out.n2.at375.hits = hits;
    }
    await p.screenshot({ path: path.join(shotDir, 'n2-error-375.png') });
    await card.screenshot({ path: path.join(shotDir, 'n2-error-card-375.png') });
    await m.browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
