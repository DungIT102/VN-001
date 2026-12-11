/**
 * quick-view-t03b-race.cjs — PRD-14 FIX1-a (submit blocked while option_values is pending; Buy it now too) + FIX1-c (double click Add -> 1 POST).
 * option_values requests are held by a gate (released by the script), so "immediately after changing size" is deterministic.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t03b-race.cjs <out.json> [chromium] [width=1440]
 */
const fs = require('fs');
const { openPreview, settle, safeRequest } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, engine = 'chromium', width = '1440'] = process.argv;
const DLG = '[data-quick-view-root] dialog';
const ADD = DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to])';
const BUY = DLG + ' [data-quick-view-form] button[name=return_to]';
(async () => {
  const out = { engine, width, at: new Date().toString() };
  const { browser, context, page } = await openPreview({ path: '/collections/all?view=qa-quick-view&page=2', browserName: engine, viewport: { width: +width, height: 900 } });
  const consoleErrs = []; let reqs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleErrs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consoleErrs.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('request', (r) => { if (/\/cart\/add/.test(r.url())) reqs.push({ m: r.method(), url: r.url().replace(/^https?:\/\/[^/]+/, ''), body: (r.postData() || '').replace(/\r?\n/g, ' ').slice(0, 300) }); });
  const clearCart = async () => { await safeRequest(context.request, 'post', new URL('/cart/clear.js', page.url()).href); };
  try {
    await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
    await sleep(1500);
    const cards = await page.$$eval('.product-card__button--options[data-quick-view]', (bs) => bs.map((b) => b.getAttribute('href')));
    let pick = null;
    for (let i = 0; i < Math.min(cards.length, 14) && !pick; i++) {
      const h = cards[i].split('?')[0];
      const j = await page.evaluate((u) => fetch(u + '.js').then((r) => r.json()), h);
      if (j.variants.length < 2) continue;
      // default selection = first available variant; target = same but option 0 changed to another value, available
      const base = j.variants.find((v) => v.available); if (!base) continue;
      const diff = (v) => v.options.map((o, n) => (o !== base.options[n] ? n : -1)).filter((n) => n >= 0);
      const target = j.variants.find((v) => v.available && diff(v).length === 1); if (target) target.k = diff(target)[0];
      if (target) pick = { i, h, j, base, target };
    }
    if (!pick) throw new Error('no product with available variant pair differing in one option');
    out.product = { href: pick.h, base: pick.base.id, target: pick.target.id, targetOptions: pick.target.options };
    const btn = page.locator('.product-card__button--options[data-quick-view]').nth(pick.i);
    const open = async () => { await btn.scrollIntoViewIfNeeded(); await btn.focus(); await page.keyboard.press('Enter'); await page.waitForSelector(DLG + '[open]', { timeout: 8000 }); await settle(page, DLG); await sleep(300); };
    const dlgState = () => page.evaluate((s) => { const d = document.querySelector(s); const id = d.querySelector('[name=id]'); return { open: d.open, id: id && id.value, qty: (d.querySelector('[data-quantity-field]') || {}).value }; }, DLG);

    // ---------- FIX1-a
    await clearCart(); await page.reload(); await sleep(1500);
    await open();
    out.a_initial = await dlgState();
    let release; const gate = new Promise((r) => (release = r));
    let held = 0;
    await page.route(/option_values=/, async (route) => { held++; await gate; try { await route.continue(); } catch (e) { /* aborted */ } });
    const labId = await page.evaluate(([d, k, v]) => { const r = Array.from(document.querySelectorAll(d + ' input[name="quick-view-option-' + (k + 1) + '"]')).find((x) => { const l = x.labels[0]; return l && l.textContent.trim() === v; }); return r && r.id; }, [DLG, pick.target.k, pick.target.options[pick.target.k]]);
    out.a_clickedRadioId = labId;
    const lab = page.locator(DLG + ' label[for="' + labId + '"]').first();
    await lab.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    reqs = []; const url0 = page.url();
    await lab.click(); // no settle on purpose
    await page.locator(ADD).first().click({ timeout: 3000 });
    const addOnly = reqs.slice();
    await page.locator(BUY).first().click({ timeout: 3000, noWaitAfter: true });
    await sleep(700); // still gated: nothing may have left
    out.a_gatedHeld = held;
    out.a_whileGated = { addRequests: addOnly.length, allCartAddRequests: reqs.length, urlUnchanged: page.url() === url0, url: page.url(), dialog: await dlgState() };
    release();
    await page.waitForFunction(([s, id]) => document.querySelector(s).querySelector('[name=id]').value === String(id), [DLG, pick.target.id], { timeout: 8000 });
    await settle(page, DLG); await sleep(300);
    out.a_afterResponse = await dlgState();
    await page.unroute(/option_values=/);
    reqs = [];
    await page.locator(ADD).first().click();
    await page.waitForFunction((s) => !document.querySelector(s).open, DLG, { timeout: 8000 }).catch(() => {});
    await sleep(800); await settle(page);
    out.a_posts = reqs;
    out.a_postIdMatch = reqs.length === 1 && new RegExp('name="id"\\s+' + pick.target.id).test(reqs[0].body) || reqs.length === 1 && reqs[0].body.includes(String(pick.target.id));
    const cartA = await (await safeRequest(context.request, 'get', new URL('/cart.js', page.url()).href)).json();
    out.a_cart = cartA.items.map((i) => ({ variant: i.variant_id, qty: i.quantity }));
    await page.keyboard.press('Escape'); await sleep(500);

    // ---------- FIX1-c (two modes)
    for (const mode of ['dblclick', 'sync2']) {
      await clearCart(); await page.reload(); await sleep(1500);
      await open();
      const st = await dlgState(); reqs = [];
      if (mode === 'dblclick') await page.locator(ADD).first().dblclick({ timeout: 3000 }).catch((e) => { out['c_' + mode + '_note'] = String(e).slice(0, 150); });
      else await page.locator(ADD).first().evaluate((b) => { b.click(); b.click(); });
      await sleep(1500); await settle(page);
      const cart = await (await safeRequest(context.request, 'get', new URL('/cart.js', page.url()).href)).json();
      out['c_' + mode] = { before: st, posts: reqs.map((r) => r.m + ' ' + r.url), count: reqs.length, cart: cart.items.map((i) => ({ variant: i.variant_id, qty: i.quantity })) };
      await page.keyboard.press('Escape'); await sleep(500);
    }
    await clearCart();
  } catch (e) { out.error = String(e); console.error(e); }
  out.console = consoleErrs;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
