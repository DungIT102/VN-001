/**
 * search-drawer-t03a-r1.cjs — PRD-07 AC-T03a-R1 CDP: dem listener cua search-drawer.js tren document + dialog
 * (connected / remove / append lai / outerHTML thay the) va kiem mo bang click chi goi open() 1 lan. Chi chromium.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b MSYS_NO_PATHCONV=1 node qa/search-drawer-t03a-r1.cjs <out.json>
 */
const fs = require('fs');
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const out = { r1: [], opens: [], console: [] };
  const { browser, context, page } = await openPreview({ path: '/?view=qa-search-drawer', viewport: { width: 1440, height: 900 } });
  try {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Debugger.enable');
    const scripts = {}; cdp.on('Debugger.scriptParsed', (s) => { scripts[s.scriptId] = s.url; });
    await page.reload({ waitUntil: 'load' }); await sleep(1200);
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => out.console.push('pageerror: ' + e));
    await page.evaluate(() => {
      const p = customElements.get('search-drawer').prototype;  window.__opens = 0;
      const dp=HTMLDialogElement.prototype;const os=dp.showModal;dp.showModal=function(){window.__opens++;return os.call(this)};
      window.__cd = document.querySelector('search-drawer'); window.__par = window.__cd.parentNode; window.__next = window.__cd.nextSibling;
    });
    const count = async (expr) => {
      const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
      if (!result.objectId) return null;
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
      const mine = listeners.filter((l) => /search-drawer\.js/.test(scripts[l.scriptId] || ''));
      const by = {}; mine.forEach((l) => (by[l.type] = (by[l.type] || 0) + 1));
      return { total: listeners.length, cartDrawerJs: mine.length, by };
    };
    const snap = async (label, dlgExpr) => out.r1.push({ label, document: await count('document'), dialog: await count(dlgExpr) });
    const dlgRef = '(window.__cd.querySelector("dialog"))';
    const dlgLive = '(document.querySelector("search-drawer dialog"))';
    const openOnce = async (label) => {
      await page.evaluate(() => (window.__opens = 0));
      await page.locator('[data-search-drawer-trigger]').first().click();
      await page.locator('search-drawer dialog[open]').waitFor({ timeout: 3000 }).catch(() => {});
      const o = await page.evaluate(() => ({ calls: window.__opens, open: document.querySelector('search-drawer dialog').open, modalCount: document.querySelectorAll('dialog[open]').length }));
      out.opens.push({ label, ...o });
      await page.keyboard.press('Escape'); await sleep(300);
    };
    await snap('1 connected', dlgRef); await openOnce('connected');
    await page.evaluate(() => window.__cd.remove());
    await snap('2 removed (dialog = detached)', dlgRef);
    await page.evaluate(() => window.__par.insertBefore(window.__cd, window.__next));
    await snap('3 re-appended same element', dlgRef); await openOnce('re-appended');
    // simulate section load: outerHTML replace
    await page.evaluate(() => { const el = document.querySelector('search-drawer'); window.__old = el; el.outerHTML = el.outerHTML; });
    await sleep(500);
    await snap('4 old element (after outerHTML)', '(window.__old.querySelector("dialog"))');
    await snap('4b new element via outerHTML', dlgLive);
    await openOnce('outerHTML');
    out.cartDrawerCount = await page.evaluate(() => document.querySelectorAll('search-drawer').length);
    // remove + append a second time (x3)
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const el = document.querySelector('search-drawer'); const p = el.parentNode, n = el.nextSibling; el.remove(); p.insertBefore(el, n); });
    await snap('5 after 3 more remove/append', dlgLive); await openOnce('after-3x');
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'search-drawer-t03a-r1.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
