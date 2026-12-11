/** PRD-08c C1 AC-C1-INT2: the moi tren /collections/sale va /collections/all?page=2: dem the/luoi/nut +, hover tai anh vung 2..n, bam o size -> /cart.js dung variant, drawer mo, console, CLS hover + them gio.
 * Chay tu tools/: STORE_PASSWORD=.. QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-c1-int2.cjs <outDir> [path1 path2 ...] */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outDir = process.argv[2];
const paths = process.argv.slice(3).length ? process.argv.slice(3) : ['/collections/sale', '/collections/all?page=2'];
const drawerOpen = () => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d ? d.open : null; };
(async () => {
  const results = [];
  for (const p of paths) {
    const tag = p.replace(/[^a-z0-9]+/gi, '_');
    const out = { path: p, console: [], bad: [], reqs: [] };
    results.push(out);
    const { browser, page } = await openPreview({ path: p, viewport: { width: 1440, height: 900 } });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 250)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 250)));
    page.on('response', (r) => { if (r.status() >= 400) out.bad.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
    page.on('request', (r) => { if (r.resourceType() === 'image' || /\/cart\/add/.test(r.url())) out.reqs.push({ t: Date.now(), type: r.resourceType(), url: r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120) }); });
    await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    out.clear = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
    out.url = page.url().replace(/^https?:\/\/[^/]+/, '');
    out.counts = await page.evaluate(() => ({
      cards: document.querySelectorAll('[data-product-card]').length,
      gridCards: [...document.querySelectorAll('[data-product-card]')].filter((c) => c.querySelector('.product-card__size')).length,
      plusButtons: document.querySelectorAll('.product-card__button--add').length,
      quickViewIcons: document.querySelectorAll('a[data-quick-view]').length,
      zoneCards: [...document.querySelectorAll('[data-product-card]')].filter((c) => c.querySelectorAll('.product-card__zone').length > 1).length,
    }));
    const pick = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('[data-product-card]')];
      const i = cs.findIndex((c) => c.querySelectorAll('.product-card__zone').length > 2 && c.querySelectorAll('.product-card__size:not(:disabled)').length > 1 && c.querySelector('.product-card__zone-image template'));
      const j = i >= 0 ? i : cs.findIndex((c) => c.querySelectorAll('.product-card__size:not(:disabled)').length > 1);
      return { i: j, zones: j >= 0 ? cs[j].querySelectorAll('.product-card__zone').length : 0 };
    });
    out.pick = pick;
    if (pick.i < 0) { out.note = 'khong co the co luoi'; await browser.close(); continue; }
    const card = page.locator('[data-product-card]').nth(pick.i);
    await card.evaluate((c) => c.scrollIntoView({ block: 'center' }));
    await settle(page); await sleep(800);
    out.card = await card.evaluate((c) => ({
      handle: (c.querySelector('a[href*="/products/"]').getAttribute('href').match(/\/products\/([^?#]+)/) || [])[1],
      zoneImgsBefore: c.querySelectorAll('.product-card__zone-image img').length,
      templatesBefore: c.querySelectorAll('.product-card__zone-image template').length,
      checkedColor: c.querySelector('input[type=radio]:checked')?.value || null,
      radios: [...c.querySelectorAll('input[type=radio]')].map((r) => r.value),
    }));
    // CLS observer
    await page.evaluate(() => { window.__cls = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__cls.push({ v: e.value, input: e.hadRecentInput }))).observe({ type: 'layout-shift', buffered: false }); });
    // hover
    const t0 = Date.now(); const nImgReq0 = out.reqs.length;
    const zs = await card.locator('.product-card__zone').all();
    const zb = await zs[0].boundingBox();
    await page.mouse.move(zb.x + zb.width / 2, zb.y + zb.height / 2);
    await sleep(2000); await settle(page, '[data-product-card]');
    out.hover = await card.evaluate((c) => ({ zoneImgsAfter: c.querySelectorAll('.product-card__zone-image img').length, templatesAfter: c.querySelectorAll('.product-card__zone-image template').length }));
    out.hover.imageRequestsAfterHover = out.reqs.slice(nImgReq0).filter((r) => r.type === 'image').length;
    out.hover.imageReqUrls = out.reqs.slice(nImgReq0).filter((r) => r.type === 'image').map((r) => r.url);
    out.clsHover = await page.evaluate(() => window.__cls.filter((e) => !e.input).reduce((a, e) => a + e.v, 0));
    out.clsHoverEntries = await page.evaluate(() => window.__cls.slice());
    // size click
    await page.evaluate(() => { window.__cls = []; });
    const cells = card.locator('.product-card__size:not(:disabled)');
    const target = cells.nth(1);
    out.size = { text: (await target.textContent()).trim(), value: await target.getAttribute('value') };
    const cb = await target.boundingBox();
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await sleep(400);
    const nReq = out.reqs.length;
    await page.mouse.click(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.waitForFunction(drawerOpen, null, { timeout: 10000 }).catch(() => {});
    await settle(page); await sleep(2000);
    out.drawerOpen = await page.evaluate(drawerOpen);
    out.addPosts = out.reqs.slice(nReq).filter((r) => /cart\/add/.test(r.url)).length;
    out.clsAdd = await page.evaluate(() => window.__cls.filter((e) => !e.input).reduce((a, e) => a + e.v, 0));
    out.clsAddEntries = await page.evaluate(() => window.__cls.slice());
    const cart = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()));
    out.cart = cart.items.map((x) => ({ variant: x.variant_id, qty: x.quantity, vt: x.variant_title }));
    const prod = await page.evaluate((h) => fetch('/products/' + h + '.js').then((r) => r.json()).then((q) => ({ options: q.options.map((o) => o.name), variants: q.variants.map((v) => ({ id: v.id, o: v.options, a: v.available })) })), out.card.handle);
    out.product = { options: prod.options, nVariants: prod.variants.length };
    const colorIdx = prod.options.findIndex((n) => /colou?r/i.test(n)); const sizeIdx = prod.options.findIndex((n) => /size/i.test(n));
    const wantColor = out.card.checkedColor || (colorIdx >= 0 ? prod.variants[0].o[colorIdx] : null);
    const exp = prod.variants.filter((v) => (colorIdx < 0 || v.o[colorIdx] === wantColor) && v.o[sizeIdx] === out.size.value);
    out.expected = { color: wantColor, size: out.size.value, variants: exp };
    out.match = cart.items.length === 1 && exp.length === 1 && cart.items[0].variant_id === exp[0].id;
    await page.screenshot({ path: path.join(outDir, 'int2-' + tag + '.png') });
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    await browser.close();
    fs.writeFileSync(path.join(outDir, 'int2.json'), JSON.stringify(results, null, 1));
  }
  fs.writeFileSync(path.join(outDir, 'int2.json'), JSON.stringify(results, null, 1));
  console.log(JSON.stringify(results.map((r) => { const { reqs, ...x } = r; return x; })));
})().catch((e) => { console.error(e); process.exit(1); });
