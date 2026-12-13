/**
 * fix19-a11y.cjs - FIX-19 AC-T01-A1/A2: quick view + the -> Add bang ban phim; mốc t(dialog open) vs t(live "Added"), focus, Esc, axe.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/fix19-a11y.cjs <outDir> [1440|375]
 * Moi viewport: ca quick view + ca nut size tren the. Don gio truoc/sau, in item_count cuoi.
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
const act = () => { const e = document.activeElement; if (!e) return null; return { tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 50), name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), type: e.type || null, inDrawer: !!e.closest('cart-drawer dialog'), inQV: !!e.closest('[data-quick-view-root] dialog'), qvAttr: e.hasAttribute('data-quick-view'), connected: e.isConnected }; };
const HOOK = () => {
  window.__live = []; window.__t = { open: null, added: null }; const P = performance.now.bind(performance);
  const go = () => {
    const l = document.querySelector('#CartDrawer-Live');
    if (l && !l.__o) { l.__o = 1; new MutationObserver(() => { const tx = l.textContent.trim(); window.__live.push({ t: P(), tx }); if (/^Added/i.test(tx) && window.__t.added == null) window.__t.added = P(); }).observe(l, { childList: true, characterData: true, subtree: true }); }
    const d = document.querySelector('cart-drawer dialog');
    if (d && !d.__o) { d.__o = 1; new MutationObserver(() => { if (d.open && window.__t.open == null) window.__t.open = P(); }).observe(d, { attributes: true, attributeFilter: ['open'] }); }
  };
  go(); setInterval(go, 100);
};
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
const collect = async (page) => ({
  afterAdd: await page.evaluate(act),
  times: await page.evaluate(() => ({ ...window.__t, deltaMs: window.__t.added != null && window.__t.open != null ? +(window.__t.added - window.__t.open).toFixed(1) : null })),
  liveFinal: await page.evaluate(() => document.querySelector('#CartDrawer-Live')?.textContent.trim()),
  liveMutations: await page.evaluate(() => window.__live),
});
async function qvCase(vw, vh, dir) {
  const R = { vw };
  const { browser, page } = await openPreview({ path: PATH, viewport: { width: vw, height: vh } });
  try {
    R.start = await clearCart(page);
    await page.reload({ waitUntil: 'load' }); await sleep(1500); await clean(page);
    const icon = page.locator('a[data-quick-view][href*="/products/' + H + '"]').first();
    await icon.scrollIntoViewIfNeeded(); await icon.locator("xpath=ancestor::div[contains(concat(' ',@class,' '),' product-card ')][1]").hover().catch(() => {});
    await sleep(600); await clean(page);
    await icon.evaluate((e) => { e.setAttribute('data-qa-opener', ''); e.focus(); });
    await page.keyboard.press('Enter');
    await page.locator('[data-quick-view-root] dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 15000 });
    await settle(page, '[data-quick-view-root]'); await sleep(800);
    let found = false; const seq = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab'); const d = await page.evaluate(act); seq.push(d.tag + ':' + d.name);
      if (d.tag === 'BUTTON' && d.type === 'submit' && d.inQV) { found = true; break; }
    }
    R.tabToAdd = { found, steps: seq.length };
    await page.evaluate(HOOK);
    await page.keyboard.press('Enter');
    await page.locator('cart-drawer dialog[open]').waitFor({ state: 'visible', timeout: 20000 });
    await settle(page, 'cart-drawer'); await sleep(1500);
    Object.assign(R, await collect(page));
    R.qvClosed = await page.evaluate(() => !document.querySelector('[data-quick-view-root] dialog[open]'));
    R.axe = await axeRun(page, dir + '/f19-qv-drawer-' + vw + '.png');
    await page.keyboard.press('Escape'); await sleep(600); await settle(page, 'body');
    R.drawerClosed = await page.evaluate(() => !document.querySelector('cart-drawer dialog[open]'));
    R.afterEsc = await page.evaluate(act);
    R.openerIsActive = await page.evaluate(() => document.activeElement === document.querySelector('[data-qa-opener]'));
    R.openerInDom = await page.evaluate(() => !!document.querySelector('[data-qa-opener]'));
    R.itemCountAfterQv = await clearCart(page);
    // ca nut size tren the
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
      R.card = await collect(page);
      R.cardAxe = await axeRun(page, dir + '/f19-card-drawer-' + vw + '.png');
      await page.keyboard.press('Escape'); await sleep(600); await settle(page, 'body');
      R.cardDrawerClosed = await page.evaluate(() => !document.querySelector('cart-drawer dialog[open]'));
      R.cardAfterEsc = await page.evaluate(act);
      R.cardSizeIsActive = await page.evaluate(() => document.activeElement === document.querySelector('[data-qa-size]'));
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
    fs.writeFileSync(dir + '/f19-a11y-' + vw + '.json', JSON.stringify(R, null, 1));
    console.log(JSON.stringify(R, null, 1));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
