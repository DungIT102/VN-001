/**
 * fix18-t03-a11y.cjs - FIX-18 Task.03 AC-T03-A1/A2: quick view -> Add bang ban phim -> focus/Esc/live + axe drawer; quick add tren the.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/fix18-t03-a11y.cjs <outDir> [1440|375]
 * Moi viewport: ca quick view; ca quick add tren the chi o 1440. Don gio truoc/sau, in item_count cuoi.
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PATH = '/collections/all?view=qa-quick-view&page=3';
const H = 'short-sequinned-strappy-dress';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const clean = (page) => page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner,.shopify-pc__banner__dialog').forEach((e) => e.remove()));
const clearCart = (page) => page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); return (await (await fetch('/cart.js')).json()).item_count; });
const act = () => { const e = document.activeElement; if (!e) return null; return { tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 50), name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), type: e.type || null, inDrawer: !!e.closest('cart-drawer dialog'), inQV: !!e.closest('[data-quick-view-root] dialog'), href: (e.getAttribute('href') || '').slice(0, 60), qvAttr: e.hasAttribute('data-quick-view'), connected: e.isConnected }; };
const HOOK = () => { window.__live = []; const go = () => { const l = document.querySelector('#CartDrawer-Live'); if (!l || l.__o) return; l.__o = 1; new MutationObserver(() => window.__live.push(l.textContent.trim())).observe(l, { childList: true, characterData: true, subtree: true }); }; go(); setInterval(go, 200); };
async function axeRun(page, shot) {
  await page.evaluate(() => { const d = document.querySelector('cart-drawer dialog[open]'); d && d.scrollIntoView({ block: 'center' }); });
  await settle(page, 'cart-drawer'); await sleep(500); await settle(page, 'cart-drawer');
  const f = async (inc) => { let b = new AxeBuilder({ page }).withTags(TAGS); if (inc) b = b.include(inc); const r = await b.analyze(); return { n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 140)) })) }; };
  let dlg = await f('cart-drawer dialog[open]');
  if (dlg.n) { await settle(page, 'cart-drawer'); dlg = { first: dlg, retry: await f('cart-drawer dialog[open]') }; }
  const full = await f(null);
  if (shot) await page.screenshot({ path: shot });
  return { dialog: dlg, fullPage: full };
}
async function qvCase(vw, vh, dir) {
  const R = { vw };
  const { browser, page } = await openPreview({ path: PATH, viewport: { width: vw, height: vh } });
  try {
    R.start = await clearCart(page);
    await page.reload({ waitUntil: 'load' }); await sleep(1500); await clean(page); await page.evaluate(HOOK);
    const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
    await icon.scrollIntoViewIfNeeded(); await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {});
    await sleep(600); await clean(page);
    await icon.evaluate((e) => { e.setAttribute('data-qa-opener', ''); e.focus(); });
    await page.keyboard.press('Enter');
    await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 15000 });
    await settle(page, '[data-quick-view-root]'); await sleep(800);
    R.qvFocus = await page.evaluate(act);
    let found = false; const seq = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab'); const d = await page.evaluate(act); seq.push(d.tag + ':' + d.name);
      if (d.tag === 'BUTTON' && d.type === 'submit' && d.inQV) { found = true; break; }
    }
    R.tabToAdd = { found, steps: seq.length, seq };
    await page.evaluate(HOOK);
    await page.keyboard.press('Enter');
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
    await settle(page, 'cart-drawer'); await sleep(1500);
    R.afterAdd = await page.evaluate(act);
    R.qvClosed = await page.evaluate(() => !document.querySelector('[data-quick-view-root] dialog[open]'));
    R.liveText = await page.evaluate(() => document.querySelector('#CartDrawer-Live')?.textContent.trim());
    R.liveMutations = await page.evaluate(() => window.__live);
    R.axe = await axeRun(page, dir + '/a1-qv-drawer-' + vw + '.png');
    await page.keyboard.press('Escape'); await sleep(600); await settle(page, 'body');
    R.drawerClosed = await page.evaluate(() => !document.querySelector('cart-drawer dialog[open]'));
    R.afterEsc = await page.evaluate(act);
    R.openerIsActive = await page.evaluate(() => document.activeElement === document.querySelector('[data-qa-opener]'));
    R.openerInDom = await page.evaluate(() => !!document.querySelector('[data-qa-opener]'));
    await page.screenshot({ path: dir + '/a1-qv-esc-' + vw + '.png' });
    if (vw === 1440) {
      await page.reload({ waitUntil: 'load' }); await sleep(1500); await clean(page); await page.evaluate(HOOK);
      const pick = await page.evaluate(() => { const b = document.querySelector('.product-card__sizes form [type=submit], form[data-product-card-form] [type=submit]'); if (!b) return null; b.setAttribute('data-qa-size', ''); b.scrollIntoView({ block: 'center' }); return { name: (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 40), cls: String(b.className).slice(0, 50) }; });
      R.cardPick = pick;
      if (pick) {
        await page.locator('[data-qa-size]').locator("xpath=ancestor::*[@data-product-card][1]").hover().catch(() => {}); await sleep(1200); await clean(page);
        await page.evaluate(() => document.querySelector('[data-qa-size]').focus());
        R.cardFocusBefore = await page.evaluate(act);
        await page.keyboard.press('Enter');
        await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
        await settle(page, 'cart-drawer'); await sleep(1500);
        R.cardAfterAdd = await page.evaluate(act);
        R.cardLive = await page.evaluate(() => ({ drawerLive: document.querySelector('#CartDrawer-Live')?.textContent.trim(), mut: window.__live, cardStatus: [...document.querySelectorAll('.product-card__status')].map((e) => e.textContent.trim()).filter(Boolean) }));
        R.cardAxe = await axeRun(page, dir + '/a1-card-drawer-1440.png');
        await page.keyboard.press('Escape'); await sleep(600); await settle(page, 'body');
        R.cardDrawerClosed = await page.evaluate(() => !document.querySelector('cart-drawer dialog[open]'));
        R.cardAfterEsc = await page.evaluate(act);
        R.cardSizeIsActive = await page.evaluate(() => document.activeElement === document.querySelector('[data-qa-size]'));
      }
    }
  } catch (e) { R.error = String((e && e.stack) || e).slice(0, 500); }
  R.finalItemCount = await clearCart(page).catch(() => 'err');
  await browser.close();
  return R;
}
(async () => {
  const dir = process.argv[2]; fs.mkdirSync(dir, { recursive: true });
  const vws = process.argv[3] ? [+process.argv[3]] : [1440, 375];
  for (const vw of vws) {
    const R = await qvCase(vw, vw === 1440 ? 900 : 700, dir);
    fs.writeFileSync(dir + '/t03-a11y-' + vw + '.json', JSON.stringify(R, null, 1));
    console.log(JSON.stringify(R, null, 1));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
