/**
 * search-drawer-t07-a11y.cjs - PRD-09 AC-T07-A1: ma tran trang thai {Empty co noi dung, Empty khong noi dung (xoa noi dung #SearchDrawer-Empty bang evaluate),
 * ket qua tab 1/2/3, khong ket qua, loi 500} x {1440, 375} tren "/" + "/search?q=a": axe TOAN TRANG (wcag2a/2aa/21aa/22aa), id trung,
 * Tab/Shift+Tab vong trong dialog (2.1.2), Esc tra focus ve icon (2.4.3), thu tu Tab tu o nhap (P2 cu), chuoi search -> cart -> (375) menu -> localization.
 * Suggest gia lap bang page.route.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t07-a11y.cjs <outDir> <real.html> <noresults.html> [chromium|firefox]
 */
const fs = require('fs');
const { openPreview, safeGoto } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const [OUT, realFile, noFile, engine = 'chromium'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const real = fs.readFileSync(realFile, 'utf8'); const none = fs.readFileSync(noFile, 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.QA_BASE || 'http://127.0.0.1:9239';
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v).slice(0, 1200)); fs.writeFileSync(OUT + '/result-' + engine + '.json', JSON.stringify(R, null, 1)); };
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const axe = async (page) => (await new AxeBuilder({ page }).withTags(TAGS).exclude('#preview-bar-iframe').exclude('#PBarNextFrameWrapper').analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ') + ' :: ' + x.html.slice(0, 90)) }));
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[id]').forEach((e) => (c[e.id] = (c[e.id] || 0) + 1)); return Object.entries(c).filter(([, n]) => n > 1).map(([k, n]) => k + 'x' + n); });
const desc = (page) => page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, cls: String(a.className).slice(0, 40), id: a.id, role: a.getAttribute('role'), ti: a.getAttribute('tabindex'), aria: (a.getAttribute('aria-label') || '').slice(0, 30), inSearch: !!a.closest('#SearchDrawer-Dialog'), inAnyDialog: !!a.closest('dialog[open]') }; });
const openDialogs = (page) => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id || d.className.toString().slice(0, 30)));
const isVisibleTrig = async (page, sel) => { const l = page.locator(sel); const n = await l.count(); for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return l.nth(i); return null; };

(async () => {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500;
    const { browser, page } = await openPreview({ path: '/', browserName: engine, viewport: { width: w, height: h }, contextOptions: mobile && engine === 'chromium' ? { isMobile: true, hasTouch: true } : {} });
    const T = `${engine}-${w}`;
    const S = { mode: 'ok', body: real };
    await page.route(/search\/suggest/, (route) => {
      if (S.mode === '500') return route.fulfill({ status: 500, contentType: 'text/html', body: 'err' }).catch(() => 0);
      return route.fulfill({ status: 200, contentType: 'text/html', body: S.body }).catch(() => 0);
    });
    try {
      const home = async () => { await safeGoto(page, BASE + '/'); await sleep(900); };
      const trig = () => isVisibleTrig(page, '[data-search-drawer-trigger]');
      const openS = async () => { const t = await trig(); await t.focus(); await page.keyboard.press('Enter'); await page.locator('#SearchDrawer-Input').waitFor({ state: 'visible', timeout: 5000 }); await sleep(500); };
      const esc = async (label, sel = '[data-search-drawer-trigger]') => {
        await page.keyboard.press('Escape'); await sleep(700);
        const r = await page.evaluate((s) => ({ openDialogs: [...document.querySelectorAll('dialog[open]')].length, focusIsOpener: document.activeElement.matches(s), el: document.activeElement.tagName + '.' + String(document.activeElement.className).slice(0, 40) }), sel);
        log(`${T}:${label}:esc`, r);
      };
      const tabLoop = async (label) => {
        const n = await page.evaluate(() => document.querySelectorAll('#SearchDrawer-Dialog :is(a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])):not([hidden])').length);
        let esc1 = 0, esc2 = 0; const seq = [];
        for (let i = 0; i < n + 4; i++) { await page.keyboard.press('Tab'); const d = await desc(page); if (!d.inSearch) esc1++; seq.push(d.tag + '.' + d.cls.split(' ')[0] + (d.ti ? '[ti=' + d.ti + ']' : '')); }
        for (let i = 0; i < n + 4; i++) { await page.keyboard.press('Shift+Tab'); const d = await desc(page); if (!d.inSearch) esc2++; }
        log(`${T}:${label}:tab`, { candidates: n, tabEscaped: esc1, shiftTabEscaped: esc2, seq });
      };
      const check = async (label) => {
        const a = await axe(page); const d = await dupIds(page);
        log(`${T}:${label}`, { axePage: a, dupIds: d, dialogsOpen: await openDialogs(page) });
        await page.screenshot({ path: `${OUT}/${T}-${label.replace(/[^\w-]/g, '_')}.png` });
      };
      const type = async (q) => { await page.locator('#SearchDrawer-Input').fill(''); await page.locator('#SearchDrawer-Input').click(); await page.keyboard.type(q); await sleep(1800); };

      // Empty co noi dung
      await home(); await openS();
      log(`${T}:empty-content:info`, await page.evaluate(() => ({ links: document.querySelectorAll('#SearchDrawer-Empty .search-drawer__link').length, cards: document.querySelectorAll('#SearchDrawer-Empty .search-result-card').length })));
      await check('empty-content'); await tabLoop('empty-content');
      await page.locator('#SearchDrawer-Input').focus();
      await esc('empty-content');
      // Empty khong noi dung (xoa noi dung bang evaluate)
      await openS(); await page.evaluate(() => { document.getElementById('SearchDrawer-Empty').replaceChildren(); });
      await check('empty-nocontent'); await esc('empty-nocontent');
      // Ket qua tab 1/2/3
      await home(); await openS(); S.mode = 'ok'; S.body = real; await type('ab');
      const nTabs = await page.locator('.predictive-search__tab').count(); log(`${T}:tabs:count`, nTabs);
      for (let i = 0; i < Math.min(3, nTabs); i++) { await page.locator('.predictive-search__tab').nth(i).click(); await sleep(300); await check(`results-tab${i + 1}`); }
      // thu tu Tab tu o nhap (P2 cu): ket qua tab 1
      await page.locator('.predictive-search__tab').nth(0).click(); await page.locator('#SearchDrawer-Input').focus();
      const order = []; for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); const d = await desc(page); order.push(`${d.tag}.${d.cls.split(' ')[0]}${d.role ? '[role=' + d.role + ']' : ''}${d.ti ? '[ti=' + d.ti + ']' : ''}${d.aria ? '[' + d.aria + ']' : ''}`); }
      log(`${T}:tab-order-from-input`, order);
      await page.locator('#SearchDrawer-Input').focus(); await tabLoop('results');
      // Khong ket qua
      S.body = none; await page.locator('#SearchDrawer-Input').focus(); await type('zz'); await check('noresults');
      // Loi
      S.mode = '500'; await type('zzz'); await check('error');
      await page.locator('#SearchDrawer-Input').focus(); await page.keyboard.press('Escape'); await sleep(500); log(T+':error:esc1', await page.evaluate(() => ({ value: document.getElementById('SearchDrawer-Input').value, open: document.querySelectorAll('dialog[open]').length, msgHidden: document.getElementById('SearchDrawer-Message').hidden }))); await esc('error-esc2');

      // Chuoi search -> cart -> menu (375) -> localization tren "/"
      S.mode = 'ok'; S.body = real; await home();
      const chain = [];
      const cycle = async (name, trigSel, dlgSel, openKey = 'Enter') => {
        const t = await isVisibleTrig(page, trigSel);
        if (!t) { chain.push({ name, skipped: 'trigger not visible' }); return; }
        await t.focus(); await page.keyboard.press(openKey); await sleep(1200);
        const open = await openDialogs(page); const inside = await page.evaluate((s) => { const d = document.querySelector(s); return !!(d && d.contains(document.activeElement)); }, dlgSel);
        await page.keyboard.press('Escape'); await sleep(900);
        const back = await page.evaluate((s) => { const a = document.activeElement; return { openAfter: document.querySelectorAll('dialog[open]').length, focusIsOpener: a.matches(s) || !!a.closest(s), el: a.tagName + '.' + String(a.className).slice(0, 40) }; }, trigSel);
        chain.push({ name, openWhileOpen: open, focusInside: inside, ...back });
      };
      await cycle('search', '[data-search-drawer-trigger]', '#SearchDrawer-Dialog');
      await cycle('cart', '[data-cart-drawer-trigger]', 'cart-drawer dialog');
      if (mobile) await cycle('menu', '.site-header__menu', 'dialog[id^="MenuDrawer-"]');
      await cycle('localization', '.localization-form__toggle', 'dialog[open]');
      await cycle('search-again', '[data-search-drawer-trigger]', '#SearchDrawer-Dialog');
      log(`${T}:chain`, { chain, dupIds: await dupIds(page) });

      // /search?q=a
      await safeGoto(page, BASE + '/search?q=a'); await sleep(900);
      await check('searchpage');
      await openS(); await check('searchpage-drawer-open'); await tabLoop('searchpage'); await page.locator('#SearchDrawer-Input').focus(); await esc('searchpage');
    } catch (e) { R[T + ':error'] = String(e); console.error(T, e); fs.writeFileSync(OUT + '/result-' + engine + '.json', JSON.stringify(R, null, 1)); }
    await browser.close();
  }
})();
