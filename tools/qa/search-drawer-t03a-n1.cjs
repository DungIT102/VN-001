/**
 * search-drawer-t03a-n1.cjs — PRD-09 AC-T03a-N1 (mo click/Enter/Space x dong Esc/X/backdrop, focus, lazy module, xung dot cart-drawer, Ctrl+click)
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t03a-n1.cjs <out.json> [chromium|firefox|webkit]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engine = process.argv[3] || 'chromium';
const ae = (page) => page.evaluate(() => { const a = document.activeElement; const d = document.querySelector('#SearchDrawer-Dialog'); return { id: a.id, tag: a.tagName, trigger: a.hasAttribute('data-search-drawer-trigger'), open: !!(d && d.open), url: location.pathname + location.search, nOpen: document.querySelectorAll('dialog[open]').length }; });
(async () => {
  const out = { engine, cycles: [], mods: [], console: [], net: [] };
  const { browser, context, page } = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
  try {
    let phase = 'pre-open';
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('request', (r) => out.net.push({ phase, u: r.url().slice(0, 140) }));
    page.on('response', (r) => { if (r.status() >= 400) out.net.push({ phase, status: r.status(), u: r.url().slice(0, 140) }); });
    await page.reload({ waitUntil: 'load' }); await sleep(1000);
    const startPath = new URL(page.url()).pathname + new URL(page.url()).search;
    const trig = page.locator('[data-search-drawer-trigger]:visible').first();
    out.triggerAttrs = await trig.evaluate((e) => ({ role: e.getAttribute('role'), haspopup: e.getAttribute('aria-haspopup'), tag: e.tagName }));
    const open = { click: async () => { await trig.click(); }, Enter: async () => { await trig.focus(); await page.keyboard.press('Enter'); }, Space: async () => { await trig.focus(); await page.keyboard.press('Space'); } };
    const close = {
      Esc: async () => { await page.keyboard.press('Escape'); },
      X: async () => { await page.locator('#SearchDrawer-Dialog[open] .overlay-dialog__close').click(); },
      backdrop: async () => { await page.mouse.click(30, 450); },
    };
    let first = true;
    for (let round = 1; round <= 3; round++) for (const c of Object.keys(close)) for (const o of Object.keys(open)) {
      if (first) { phase = "post-open"; first = false; } await open[o]();
      await page.locator('#SearchDrawer-Dialog[open]').waitFor({ timeout: 3000 }).catch(() => {});
      await sleep(300);
      const a = await ae(page);
      await close[c](); await page.waitForFunction(() => !document.querySelector('#SearchDrawer-Dialog').open, null, { timeout: 3000 }).catch(() => {});
      await sleep(300); const b = await ae(page);
      out.cycles.push({ round, open: o, close: c, opened: a.open, urlSame: a.url === startPath, focusInput: a.id === 'SearchDrawer-Input', active: a.tag + ':' + a.id, afterClose: b.tag + (b.trigger ? '(icon)' : '') + ':' + b.id, closed: !b.open, ok: a.open && a.id === 'SearchDrawer-Input' && a.url === startPath && !b.open && b.trigger });
    }
    out.moduleReqPre = out.net.filter((n) => n.phase === 'pre-open' && /search-drawer-results\.js/.test(n.u)).length;
    out.moduleReqAll = out.net.filter((n) => /search-drawer-results\.js/.test(n.u)).length;
    out.suggestReq = out.net.filter((n) => /search\/suggest/.test(n.u)).length;
    const cart = page.locator('[data-cart-drawer-trigger]:visible').first();
    if (await cart.count()) {
      await cart.click(); await sleep(700); const c1 = await ae(page);
      await page.keyboard.press('Escape'); await sleep(500);
      await trig.click(); await sleep(700); const c2 = await ae(page);
      out.cartConflict = { dialogsAfterCartOpen: c1.nOpen, dialogsAfterSearchOpen: c2.nOpen, searchOpen: c2.open, focus: c2.id };
      await page.keyboard.press('Escape'); await sleep(400);
    } else out.cartConflict = 'no cart trigger';
    const extra = []; context.on('page', (p) => extra.push(p));
    await trig.click({ modifiers: ['Control'] }).catch((e) => out.console.push('click-err ' + String(e).slice(0, 80)));
    await sleep(800);
    const d = await page.evaluate(() => ({ open: document.querySelector('#SearchDrawer-Dialog').open, url: location.pathname + location.search }));
    out.mods.push({ name: 'Ctrl+click', drawerOpen: d.open, url: d.url, newPages: extra.length });
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'search-drawer-t03a-n1.json', JSON.stringify(out, null, 1));
  const bad = out.cycles.filter((c) => !c.ok);
  console.log(JSON.stringify({ engine, triggerAttrs: out.triggerAttrs, total: out.cycles.length, bad, sample: out.cycles.slice(0, 3), mods: out.mods, cartConflict: out.cartConflict, moduleReqPre: out.moduleReqPre, moduleReqAll: out.moduleReqAll, suggestReq: out.suggestReq, console: out.console, netErr: out.net.filter((n) => n.status), error: out.error }, null, 1));
  await browser.close();
})();
