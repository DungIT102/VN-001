/**
 * cart-drawer-t03a-n1.cjs — PRD-07 AC-T03a-N1 (mo/dong x3 vong moi cach, activeElement, Ctrl/Meta/giua khong mo, console, mang)
 * (R1 CDP o cart-drawer-t03a-r1.cjs)
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03a-n1.cjs <out.json> [chromium|firefox]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';
const ae = (page) => page.evaluate(() => { const a = document.activeElement; const d = document.querySelector('cart-drawer dialog'); return { tag: a.tagName, trigger: a.hasAttribute('data-cart-drawer-trigger'), inDialog: !!(d && d.contains(a)), open: !!(d && d.open), url: location.pathname + location.search }; });
(async () => {
  const out = { engine, cycles: [], mods: [], console: [], net: [] };
  const { browser, context, page } = await openPreview({ path: '/?view=qa-cart-drawer', browserName: engine, viewport: { width: 1440, height: 900 } });
  try {
    await seedCart(page, { lines: 2 });
    await page.reload({ waitUntil: 'load' }); await sleep(800);
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    let phase = 'pre-click';
    page.on('request', (r) => out.net.push({ phase, m: r.method(), u: r.url().slice(0, 120) }));
    page.on('response', (r) => { if (r.status() >= 400) out.net.push({ phase, status: r.status(), u: r.url().slice(0, 120) }); });
    await sleep(1000);
    const trig = page.locator('[data-cart-drawer-trigger]').first();
    const startUrl = page.url();
    const open = { click: async () => { await trig.click(); }, Enter: async () => { await trig.focus(); await page.keyboard.press('Enter'); }, Space: async () => { await trig.focus(); await page.keyboard.press('Space'); } };
    const close = {
      Esc: async () => { await page.keyboard.press('Escape'); },
      X: async () => { await page.locator('cart-drawer dialog[open] .overlay-dialog__close').click(); },
      backdrop: async () => { await page.mouse.click(30, 450); },
    };
    const names = ['click', 'Enter', 'Space'];
    let first = true;
    for (const c of Object.keys(close)) for (let i = 0; i < 3; i++) {
      const o = names[i];
      await open[o](); if (first) { phase = 'post-click'; first = false; }
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 3000 }).catch(() => {});
      const a = await ae(page); const opened = a.open && a.url === '/?view=qa-cart-drawer';
      await close[c](); await page.waitForFunction(() => !document.querySelector('cart-drawer dialog').open, null, { timeout: 3000 }).catch(() => {});
      await sleep(150); const b = await ae(page);
      out.cycles.push({ open: o, close: c, round: i + 1, opened, urlSame: a.url === '/?view=qa-cart-drawer', afterClose: b.tag + (b.trigger ? '(icon)' : ''), closed: !b.open, ok: opened && !b.open && b.trigger });
    }
    // modified clicks
    const countOpens = () => page.evaluate(() => window.__opens || 0);
    await page.evaluate(() => { const p = customElements.get('cart-drawer').prototype; const o = p.open; window.__opens = 0; p.open = function (t) { window.__opens++; return o.call(this, t); }; });
    const extra = []; context.on('page', (p) => extra.push(p));
    for (const [name, opts] of [['Ctrl+click', { modifiers: ['Control'] }], ['Meta+click', { modifiers: ['Meta'] }], ['middle', { button: 'middle' }], ['Shift+click', { modifiers: ['Shift'] }]]) {
      await page.evaluate(() => (window.__opens = 0));
      await trig.click(opts).catch((e) => out.console.push('click-err ' + name + ' ' + String(e).slice(0, 80)));
      await sleep(700);
      const d = await page.evaluate(() => ({ open: document.querySelector('cart-drawer dialog').open, url: location.pathname + location.search }));
      out.mods.push({ name, drawerOpen: d.open, openCalls: await countOpens(), url: d.url, newPages: extra.length });
      for (const p of extra.splice(0)) await p.close().catch(() => {});
      if (d.open) await page.keyboard.press('Escape');
      if (d.url !== '/?view=qa-cart-drawer') { await page.goto(startUrl, { waitUntil: 'load' }); await page.evaluate(() => { const p = customElements.get('cart-drawer').prototype; const o = p.open; window.__opens = 0; p.open = function (t) { window.__opens++; return o.call(this, t); }; }); }
    }
    out.finalUrl = page.url();
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'cart-drawer-t03a-n1.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ cycles: out.cycles, mods: out.mods, console: out.console, netPre: out.net.filter((n) => n.phase === 'pre-click'), netErr: out.net.filter((n) => n.status), error: out.error, finalUrl: out.finalUrl }, null, 1));
  await browser.close();
})();
