/**
 * cart-drawer-t07-a11y.cjs — PRD-07 AC-T07-A1: trang "/" va "/cart" x 1440/375 x trang thai (rong, 3 dong, loi 422, loi mang):
 * axe TOAN TRANG (tru preview bar), axe dialog, Tab/Shift+Tab vong trong dialog (khong thoat ra nen), Esc tra focus ve icon gio,
 * id trung (document.querySelectorAll('[id]')), so dialog/landmark, menu-drawer mo->dong->mo cart-drawer (focus, id).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t07-a11y.cjs <outDir> [chromium|firefox] [light]
 * Tham so 3 = "light": chi Tab vong + Esc (dung cho Firefox).
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const OUT = process.argv[2] || '.'; const ENGINE = process.argv[3] || 'chromium'; const LIGHT = process.argv[4] === 'light';
fs.mkdirSync(OUT, { recursive: true });
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)); };
const axe = async (page, inc) => { let b = new AxeBuilder({ page }).withTags(TAGS); if (inc) b = b.include(inc); EXC.forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) })); };
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[id]').forEach((e) => (c[e.id] = (c[e.id] || 0) + 1)); return Object.entries(c).filter(([, n]) => n > 1).map(([k, n]) => k + 'x' + n); });
const info = (page) => page.evaluate(() => ({ dialogs: [...document.querySelectorAll('dialog')].map((d) => d.id + (d.open ? '[open]' : '')), mains: document.querySelectorAll('main,[role=main]').length, banners: document.querySelectorAll('header[role=banner], body > header, .shopify-section-group-header-group header').length, h1: document.querySelectorAll('h1').length }));
const D = 'cart-drawer dialog';
const isOpen = (page) => page.evaluate((s) => { const d = document.querySelector(s); return !!(d && d.open); }, D);
const where = (page) => page.evaluate((s) => { const d = document.querySelector(s); const a = document.activeElement; return { inDialog: !!(d && d.contains(a)), el: a.tagName + '.' + String(a.className).slice(0, 35) + (a.getAttribute('aria-label') ? '[' + a.getAttribute('aria-label').slice(0, 30) + ']' : '') }; }, D);

(async () => {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500;
    for (const pg of ['/', '/cart']) {
      const o = await openPreview({ path: pg, browserName: ENGINE, viewport: { width: w, height: h }, contextOptions: mobile && ENGINE === 'chromium' ? { isMobile: true, hasTouch: true } : {} });
      const page = o.page; const T = `${ENGINE}-${pg === '/' ? 'home' : 'cart'}-${w}`;
      const go = async () => { await page.goto(new URL(pg, page.url()).href, { waitUntil: 'load' }); await sleep(900); await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach((e) => e.remove())).catch(() => {}); };
      const trig = () => page.locator('[data-cart-drawer-trigger]').first();
      const open = async () => { await trig().focus(); await page.keyboard.press('Enter'); await sleep(1500); };
      const tabLoop = async (label) => {
        const n = await page.evaluate((s) => document.querySelectorAll(s + ' :is(a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"]))').length, D);
        const seq = []; let escaped = 0;
        for (let i = 0; i < n + 3; i++) { await page.keyboard.press('Tab'); const x = await where(page); seq.push(x.el); if (!x.inDialog) escaped++; }
        const seqB = []; let escapedB = 0;
        for (let i = 0; i < n + 3; i++) { await page.keyboard.press('Shift+Tab'); const x = await where(page); seqB.push(x.el); if (!x.inDialog) escapedB++; }
        log(`${T}:${label}:tab`, { focusableCandidates: n, tabEscaped: escaped, shiftTabEscaped: escapedB, tabSeq: seq.slice(0, n + 3), });
      };
      const esc = async (label) => {
        await page.keyboard.press('Escape'); await sleep(800);
        const closed = !(await isOpen(page)); const f = await page.evaluate(() => ({ isTrigger: document.activeElement.hasAttribute('data-cart-drawer-trigger'), el: document.activeElement.tagName + '.' + String(document.activeElement.className).slice(0, 40) }));
        log(`${T}:${label}:esc`, { closed, ...f });
      };
      const check = async (label) => {
        const opened = await isOpen(page);
        const rec = { dialogOpen: opened, dupIds: await dupIds(page), info: await info(page) };
        if (!LIGHT) { rec.axePage = await axe(page); if (opened) rec.axeDialog = await axe(page, D); }
        log(`${T}:${label}`, rec);
        if (!LIGHT) await page.screenshot({ path: path.join(OUT, `${T}-${label}.png`) });
      };
      try {
        // RONG
        await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); await go();
        await open(); const opened0 = await isOpen(page); log(`${T}:empty:opens`, opened0);
        if (opened0) { await check('empty'); await tabLoop('empty'); await esc('empty'); }
        else await check('empty-noDrawer');
        // 3 DONG
        await seedCart(page, { lines: 3, qty: 1 }); await go(); await open();
        if (await isOpen(page)) {
          await check('3lines'); await tabLoop('3lines'); await esc('3lines');
          // 422
          await open();
          await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').focus()); await page.keyboard.press('Control+A'); await page.keyboard.type('99999'); await page.keyboard.press('Enter'); await sleep(2400);
          log(`${T}:422:text`, await page.evaluate(() => [...document.querySelectorAll('cart-drawer .cart-line-item__error')].map((e) => e.textContent.trim()).filter(Boolean)));
          await check('422'); await tabLoop('422'); await esc('422');
          // mang
          await go(); await open();
          await page.route('**/cart/change.js', (r) => r.abort());
          await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-action=increase]').focus()); await page.keyboard.press('Space'); await sleep(2000);
          log(`${T}:net:text`, await page.evaluate(() => [...document.querySelectorAll('cart-drawer .cart-line-item__error, cart-drawer [role=alert]')].map((e) => e.textContent.trim()).filter(Boolean)));
          await check('network'); await tabLoop('network'); await esc('network'); await page.unroute('**/cart/change.js');
          // menu-drawer -> dong -> cart-drawer
          if (pg === '/') {
            await go(); const mb = page.locator('.site-header__menu').first();
            if (await mb.isVisible().catch(() => false)) {
              await mb.focus(); await page.keyboard.press('Enter'); await sleep(1000);
              const md = await page.evaluate(() => { const d = document.querySelector('dialog[id^="MenuDrawer-"]'); return d && d.open; });
              await page.keyboard.press('Escape'); await sleep(800);
              const back = await page.evaluate(() => document.activeElement.className.toString().slice(0, 40));
              await open(); const cd = await isOpen(page); const both = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id));
              await tabLoop('after-menu'); await esc('after-menu');
              log(`${T}:menu->cart`, { menuOpened: md, focusAfterMenuEsc: back, cartOpened: cd, openDialogsWhileCart: both, dupIds: await dupIds(page) });
            } else log(`${T}:menu->cart`, 'menu button hidden at this viewport (desktop)');
          }
        } else await check('3lines-noDrawer');
        // lo ra: cuoi cung xoa gio
        await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
      } catch (e) { R[T + ':error'] = String(e); console.error(T, e); }
      await o.browser.close();
    }
  }
  fs.writeFileSync(path.join(OUT, `result-${ENGINE}.json`), JSON.stringify(R, null, 1));
})();
