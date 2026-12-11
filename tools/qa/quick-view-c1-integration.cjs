/**
 * quick-view-c1-integration.cjs — PRD-14 C1: I1 (template collection that, 2 the, Esc tra focus, doi bien the + add), I2 (the 1 bien the add), I3 (tai: 0 req truoc tuong tac, 1+1 sau hover).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-c1-integration.cjs <outFile.json> [i1|i2|i3|all]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outFile, mode = 'all'] = process.argv;
const PATH = '/collections/all';
const DLG = '[data-quick-view-root] dialog';
const BTN = 'a[data-quick-view]';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';
const out = { at: new Date().toString() };
const flush = () => fs.writeFileSync(outFile, JSON.stringify(out, null, 1));

async function open(extra = {}) {
  const s = await openPreview({ path: PATH + (extra.q || ''), viewport: { width: 1440, height: 900 } });
  s.errs = []; s.bad = []; s.reqs = [];
  s.page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) s.errs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  s.page.on('pageerror', (e) => s.errs.push('pageerror: ' + String(e).slice(0, 200)));
  s.page.on('response', (r) => { if (r.status() >= 400) s.bad.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
  s.page.on('request', (r) => { const u = r.url(); if (/quick-view\.js/.test(u)) s.reqs.push('module'); else if (/section_id=quick-view/.test(u)) s.reqs.push('html'); });
  return s;
}
const hov = async (page, loc) => {
  await loc.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' }));
  await loc.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," product-card ")][1]').hover();
  await sleep(500);
  const b = await loc.boundingBox();
  return b;
};
const clickBtn = async (page, loc) => { const b = await hov(page, loc); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };

(async () => {
  let s = await open();
  const { page } = s;
  // clear cart once
  out.clear = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
  flush();
  await page.addStyleTag({ content: hide });
  if (mode === 'all' || mode === 'i3') {
    // I3 needs a fresh load with no interaction: reload
    s.reqs.length = 0;
    await page.reload({ waitUntil: 'load' });
    await page.addStyleTag({ content: hide });
    await sleep(3000);
    out.i3 = { idleRequests: s.reqs.slice() };
    const b = await hov(page, page.locator(BTN).nth(0));
    await sleep(1500);
    out.i3.afterHover = s.reqs.slice();
    await page.mouse.move(5, 5); await sleep(300);
    flush();
    await page.reload({ waitUntil: 'load' }); await page.addStyleTag({ content: hide }); await sleep(800);
  }
  if (mode === 'all' || mode === 'i1') {
    const i1 = out.i1 = {};
    i1.buttons = await page.locator('[data-quick-view]').count();
    i1.anchorButtons = await page.locator(BTN).count();
    i1.dialogs = await page.locator('#quick-view-dialog').count();
    i1.dialogsAny = await page.locator(DLG).count();
    const infos = await page.$$eval(BTN, (bs) => bs.map((b) => ({ href: b.getAttribute('href'), label: b.getAttribute('aria-label') })));
    i1.firstButtons = infos.slice(0, 3);
    const idxs = [0, Math.min(infos.length - 1, 8)]; // 2nd opened card: lower row
    i1.opened = [];
    for (const i of idxs) {
      const btn = page.locator(BTN).nth(i);
      const handle = await btn.elementHandle();
      const cardName = await btn.evaluate((e) => { const c = e.closest('.product-card'); const l = c.querySelector('.product-card__title, h3, h2, .product-card__name'); return l ? l.textContent.trim() : null; });
      await clickBtn(page, btn);
      await page.waitForSelector(DLG + '[open]', { timeout: 15000 });
      await settle(page, DLG); await sleep(300);
      const title = await page.locator(DLG + ' .quick-view__title').first().textContent();
      const dlgInfo = await page.evaluate((d) => { const e = document.querySelector(d); return { open: e.open, labelledby: e.getAttribute('aria-labelledby'), id: e.id }; }, DLG);
      await page.keyboard.press('Escape'); await sleep(500); await settle(page);
      const focus = await page.evaluate((el) => ({ same: document.activeElement === el, tag: document.activeElement.tagName, href: document.activeElement.getAttribute('href') }), handle);
      i1.opened.push({ index: i, href: infos[i].href, cardName, title: title.trim(), dlgInfo, focus, closed: !(await page.evaluate((d) => document.querySelector(d).open, DLG)) });
    }
    flush();
    // (c) card 2: choose another variant then add
    const i = idxs[1];
    const btn = page.locator(BTN).nth(i);
    await clickBtn(page, btn);
    await page.waitForSelector(DLG + '[open]', { timeout: 15000 }); await settle(page, DLG);
    const radios = await page.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, name: r.name, value: r.value, checked: r.checked, disabled: r.disabled })));
    i1.radios = radios;
    const before = await page.evaluate((d) => (document.querySelector(d + ' input[name=id]') || {}).value, DLG);
    const target = radios.find((r) => !r.checked && !r.disabled);
    if (target) {
      await page.evaluate(([d, id]) => document.getElementById(id).closest('label')?.scrollIntoView({ block: 'center' }), [DLG, target.id]);
      await page.locator(DLG + ' label[for="' + target.id + '"]').click({ force: true });
      await page.waitForFunction(([d, b]) => { const e = document.querySelector(d + ' input[name=id]'); const busy = document.querySelector(d)?.closest('[data-quick-view-root]')?.querySelector('[aria-busy="true"]'); return e && e.value !== b && !busy; }, [DLG, before], { timeout: 15000 }).catch(() => {});
      await settle(page, DLG); await sleep(500);
    }
    i1.variantBefore = before;
    i1.variantAfter = await page.evaluate((d) => (document.querySelector(d + ' input[name=id]') || {}).value, DLG);
    const add = page.locator(DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])').first();
    i1.addDisabled = await add.isDisabled();
    await add.click();
    await page.waitForFunction(() => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d && d.open; }, null, { timeout: 15000 }).catch(() => {});
    await settle(page); await sleep(500);
    i1.cartDrawerOpen = await page.evaluate(() => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d ? d.open : null; });
    i1.quickViewOpenAfter = await page.evaluate((d) => document.querySelector(d).open, DLG);
    const cart = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()));
    i1.cart = cart.items.map((x) => ({ variant: x.variant_id, qty: x.quantity, title: x.product_title, variantTitle: x.variant_title }));
    await page.screenshot({ path: outFile.replace(/\.json$/, '-i1-cart.png') });
    flush();
  }
  out.console1 = s.errs.slice(); out.bad1 = s.bad.slice();
  await s.browser.close();
  flush();

  if (mode === 'all' || mode === 'i2') {
    s = await open();
    const p2 = s.page;
    await p2.addStyleTag({ content: hide });
    await p2.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    // find single-variant cards with Add button across pages 1..3
    out.i2 = { pagesTried: [] };
    let found = null;
    for (const pg of ['', '?page=2', '?page=3']) {
      await p2.goto(new URL(PATH + pg, p2.url()).href, { waitUntil: 'load' }); await p2.addStyleTag({ content: hide }); await sleep(800);
      const n = await p2.locator('.product-card__button--add').count();
      out.i2.pagesTried.push({ page: pg || '1', addButtons: n });
      if (n) { found = pg || '1'; break; }
    }
    out.i2.page = found;
    if (found) {
      const add = p2.locator('.product-card__button--add').first();
      out.i2.card = await add.evaluate((e) => e.getAttribute('aria-label'));
      const st = await add.evaluate((e) => { const f = e.closest('form'); return f ? { id: (f.querySelector('[name=id]') || {}).value } : null; });
      out.i2.variantId = st && st.id;
      await add.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' }));
      await add.evaluate((e) => e.closest('.product-card')).catch(() => {});
      await p2.locator('.product-card').filter({ has: p2.locator('.product-card__button--add') }).first().hover(); await sleep(500);
      const states = [];
      const obs = p2.evaluate(() => { window.__st = []; const b = document.querySelector('.product-card__button--add'); new MutationObserver(() => window.__st.push({ busy: b.getAttribute('aria-busy'), dis: b.disabled, cls: b.className.match(/is-[\w-]+|--[\w-]+/g), txt: b.textContent.trim() })).observe(b, { attributes: true, childList: true, subtree: true, characterData: true }); });
      await obs;
      const bb = await add.boundingBox();
      await p2.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await p2.waitForFunction(() => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d && d.open; }, null, { timeout: 15000 }).catch(() => {});
      await settle(p2); await sleep(500);
      out.i2.states = await p2.evaluate(() => window.__st);
      out.i2.cartDrawerOpen = await p2.evaluate(() => { const c = document.querySelector('cart-drawer'); const d = c && (c.matches('dialog') ? c : c.querySelector('dialog')); return d ? d.open : null; });
      out.i2.drawerText = await p2.evaluate(() => { const c = document.querySelector('cart-drawer'); return c ? c.textContent.replace(/\s+/g, ' ').trim().slice(0, 250) : null; });
      const cart = await p2.evaluate(() => fetch('/cart.js').then((r) => r.json()));
      out.i2.cart = cart.items.map((x) => ({ variant: x.variant_id, qty: x.quantity, title: x.product_title }));
      await p2.screenshot({ path: outFile.replace(/\.json$/, '-i2-cart.png') });
    }
    out.console2 = s.errs.slice(); out.bad2 = s.bad.slice();
    await s.browser.close();
    flush();
  }
})().catch((e) => { out.fatal = String(e).slice(0, 400); flush(); console.error(e); process.exit(1); });
