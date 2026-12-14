/**
 * quick-view-t03b-func.cjs — PRD-14 AC-T03b-N1 (doi option nhanh 3 lan, request cu bi abort, DOM cuoi khop .js) + AC-T03b-N2 (qty 2 -> 1 POST add.js, dialog dong, drawer mo, Esc -> focus nut mo).
 * Tuy chon: QV_PATH=<duong dan trang> (mac dinh /collections/all?view=qa-quick-view&page=2), vd QV_PATH="/collections/qa-test?view=qa-quick-view". Ket qua them out.productFormReqs (request product-form.js).
 *   QV_SEL=<selector nut mo quick view> (mac dinh .product-card__button--options[data-quick-view]; qa-test dung "[data-quick-view]"), QV_HANDLE=<handle san pham ep chon>.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t03b-func.cjs <out.json> [chromium] [width=1440]
 */
const fs = require('fs');
const { openPreview, settle, safeRequest } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, engine = 'chromium', width = '1440'] = process.argv;
const CARD_SEL = process.env.QV_SEL || '.product-card__button--options[data-quick-view]';
const DLG = '[data-quick-view-root] dialog';
(async () => {
  const out = { engine, width, at: new Date().toString() };
  const w = +width;
  const { browser, context, page } = await openPreview({ path: process.env.QV_PATH || '/collections/all?view=qa-quick-view&page=2', browserName: engine, viewport: { width: w, height: w < 500 ? 812 : 900 }, contextOptions: w < 500 ? { isMobile: true, hasTouch: false } : {} });
  const consoleErrs = []; const pfReqs = []; const posts = []; const optReqs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleErrs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consoleErrs.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('request', (r) => { if (r.method() === 'POST') posts.push({ url: r.url(), body: (r.postData() || '').slice(0, 200), hasOpt: /quick-view-option-/.test(r.postData() || '') || /quick-view-option-/.test(String(r.postDataBuffer && r.postDataBuffer() || '')) }); if (/option_values=/.test(r.url())) optReqs.push({ url: r.url(), t: Date.now(), state: 'sent' }); });
  page.on('request', (r) => { if (/product-form\.js/.test(r.url())) pfReqs.push(r.url()); });
  page.on('requestfailed', (r) => { const o = optReqs.find((x) => x.url === r.url() && x.state === 'sent'); if (o) o.state = 'failed:' + (r.failure() && r.failure().errorText); });
  page.on('requestfinished', (r) => { const o = optReqs.find((x) => x.url === r.url() && x.state === 'sent'); if (o) o.state = 'finished'; });
  const snap = () => page.evaluate((sel) => {
    const d = document.querySelector(sel); const q = d.querySelector('.quick-view') || d;
    const pr = q.querySelector('[class*="price"]'); const img = q.querySelector('img'); const id = q.querySelector('[name=id]');
    const link = Array.from(q.querySelectorAll('a[href*="/products/"]')).map((a) => a.getAttribute('href'));
    return { price: pr && pr.textContent.replace(/\s+/g, ' ').trim().slice(0, 80), img: img && (img.currentSrc || img.src), id: id && id.value, links: link, checked: Array.from(q.querySelectorAll('input[name^="quick-view-option-"]:checked'), (r) => r.value), open: d.open, qty: (q.querySelector('[data-quantity-field]') || {}).value };
  }, DLG);
  try {
    await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
    await sleep(1500);
    // pick a card whose product has >= 2 options
    const cards = await page.$$eval(CARD_SEL, (bs) => bs.map((b) => b.getAttribute('href')));
    let pick = null;
    for (let i = 0; i < Math.min(cards.length, 14) && !pick; i++) {
      const h = cards[i].split('?')[0];
      const j = await page.evaluate((u) => fetch(u + '.js').then((r) => r.json()), h);
      if ((!process.env.QV_HANDLE || h.endsWith("/" + process.env.QV_HANDLE)) && j.options.length >= 2 && j.variants.length >= 4 && j.options.some((o) => o.values.length >= 4)) pick = { i, h, j };
    }
    if (!pick) { out.error = 'no product with >=2 options x >=2 values among first 14 cards'; throw new Error(out.error); }
    out.product = { index: pick.i, href: pick.h, options: pick.j.options.map((o) => o.name + ':' + o.values.join('|')), variants: pick.j.variants.length };
    const btn = page.locator(CARD_SEL).nth(pick.i);
    const open = async () => { await btn.scrollIntoViewIfNeeded(); await btn.focus(); await page.keyboard.press('Enter'); await page.waitForSelector(DLG + '[open]', { timeout: 8000 }); await settle(page, DLG); await sleep(300); };
    // listener-duplication probe: open/close twice first
    await open(); await page.keyboard.press('Escape'); await sleep(500); await settle(page);
    await open(); await page.keyboard.press('Escape'); await sleep(500); await settle(page);
    // ---------- N1
    await open();
    out.n1_initial = await snap();
    await page.route(/option_values=/, async (route) => { await sleep(1000); try { await route.continue(); } catch (e) { /* aborted */ } });
    const radios = await page.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, name: r.name, value: r.value, checked: r.checked, off: r.disabled || !!(r.labels[0] && r.labels[0].classList.contains("variant-options__label--sold-out")) })));
    out.radios = radios;
    const sel = {}; radios.filter((r) => r.checked).forEach((r) => (sel[r.name] = r.value));
    const names = Object.keys(sel);
    const other = (n) => radios.find((r) => r.name === n && r.value !== sel[n]);
    // change 1: option A -> other, change 2: option B -> other, change 3: option A -> third value if any else back to original
    const multi = names.find((n) => radios.filter((r) => r.name === n).length >= 4);
    const vals = radios.filter((r) => r.name === multi && r.value !== sel[multi] && !r.off);
    const c1 = vals[0], c2 = vals[1], c3 = vals[2];
    const finalSel = { ...sel, [multi]: c3.value };
    out.clicks = [c1, c2, c3].map((r) => r.name + '=' + r.value); out.expectedSel = finalSel;
    const clickRadio = async (r) => { const el = page.locator(DLG + ' #' + r.id); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); const lab = page.locator(DLG + ' label[for="' + r.id + '"]'); if (await lab.count()) await lab.first().click({ timeout: 3000 }); else await el.check(); };
    const t0 = Date.now(); optReqs.length = 0;
    await clickRadio(c1); await clickRadio(c2); await clickRadio(c3);
    out.n1_clicksMs = Date.now() - t0;
    out.n1_immediate = await snap();
    await sleep(2500); await settle(page, DLG);
    await page.waitForFunction((s) => !document.querySelector(s).closest('[data-quick-view-root]').querySelector('[aria-busy="true"]'), DLG).catch(() => {});
    out.n1_final = await snap();
    out.optReqs = optReqs.map((o) => ({ ov: decodeURIComponent((o.url.match(/option_values=([^&]*)/) || [])[1] || ''), state: o.state }));
    const want = pick.j.variants.find((v) => v.options.join(",") === pick.j.options.map((o, i) => finalSel["quick-view-option-" + i]).join(","));
    out.expectedVariant = want && { id: want.id, price: want.price, options: want.options, featured: want.featured_image && want.featured_image.src, firstProductImage: pick.j.images[0] };
    out.n1_checks = want && {
      idMatch: String(out.n1_final.id) === String(want.id),
      checkedMatch: JSON.stringify(out.n1_final.checked) === JSON.stringify(want.options),
      priceDigits: out.n1_final.price + ' vs ' + want.price,
      linkHasVariant: out.n1_final.links.some((l) => l.includes('variant=' + want.id)),
      imgBase: (out.n1_final.img || '').split('/').pop().split('?')[0] + ' vs ' + String((want.featured_image && want.featured_image.src) || pick.j.images[0]).split('/').pop().split('?')[0]
    };
    await page.unroute(/option_values=/);
    // ---------- N2
    await page.keyboard.press('Escape'); await sleep(500); await settle(page);
    await safeRequest(context.request, 'post', new URL('/cart/clear.js', page.url()).href);
    await page.reload(); await sleep(1500);
    posts.length = 0;
    await open();
    const before = await snap(); out.n2_before = before;
    await page.locator(DLG + ' [data-quantity-action="increase"]').first().click();
    out.n2_qtyAfterPlus = (await snap()).qty;
    const addBtn = page.locator(DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]), ' + DLG + ' [data-product-form] button[type=submit][name=add]').first();
    await addBtn.click();
    await page.waitForFunction((s) => !document.querySelector(s).open, DLG, { timeout: 8000 }).catch(() => {});
    await sleep(800); await settle(page);
    out.n2_posts = posts.map((p) => ({ url: p.url.replace(/^https?:\/\/[^/]+/, ''), hasQuickViewOption: p.hasOpt, body: p.body }));
    out.n2_addPostCount = posts.filter((p) => /\/cart\/add(\.js)?$/.test(p.url.split('?')[0])).length;
    out.n2_dialogOpen = await page.evaluate((s) => document.querySelector(s).open, DLG);
    out.n2_drawer = await page.evaluate(() => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return { exists: !!c, dialogOpen: d ? d.open : null, attrOpen: c && c.hasAttribute('open'), lines: Array.from((c || document).querySelectorAll('[data-cart-line], .cart-line, .cart-drawer__item')).length }; });
    const cart = await (await safeRequest(context.request, 'get', new URL('/cart.js', page.url()).href)).json();
    out.n2_cart = cart.items.map((i) => ({ variant: i.variant_id, qty: i.quantity, title: i.product_title }));
    out.n2_expectedVariant = before.id;
    await page.keyboard.press('Escape'); await sleep(600); await settle(page);
    out.n2_afterEsc = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, qv: a.hasAttribute('data-quick-view'), href: a.getAttribute('href') }; });
    out.n2_openHref = await btn.getAttribute('href');
    out.n2_drawerAfterEsc = await page.evaluate(() => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d ? d.open : null; });
  } catch (e) { out.error = String(e); console.error(e); }
  out.productFormReqs = pfReqs; out.console = consoleErrs;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
