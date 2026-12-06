/**
 * cart-drawer-t03b-a11y.cjs — PRD-07 AC-T03b-A1: focus sau thao tac (+/-/o so/xoa/xoa dong cuoi/422), #CartDrawer-Live (MutationObserver),
 * axe trong dialog sau cap nhat va o trang thai rong, blur bang chuot khong keo focus.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... CART_VARIANT_IDS=a,b,c MSYS_NO_PATHCONV=1 node qa/cart-drawer-t03b-a11y.cjs <out.json>
 * Chi chromium.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axeDlg = async (page) => { const r = await new AxeBuilder({ page }).withTags(TAGS).include('cart-drawer dialog').analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) })); };
const ae = (page) => page.evaluate(() => { const a = document.activeElement; const d = document.querySelector('cart-drawer dialog'); const line = a.closest && a.closest('[data-key]'); const li = line ? [...document.querySelectorAll('cart-drawer [data-key]')].indexOf(line) : -1;
  return { tag: a.tagName, id: a.id || null, cls: (typeof a.className === 'string' ? a.className : '').slice(0, 40), act: a.dataset && (a.dataset.quantityAction || (a.hasAttribute('data-quantity-field') ? 'field' : null)), lineIdx: li, name: a.getAttribute('aria-label') || (a.textContent || '').trim().slice(0, 50), inDialog: !!(d && d.contains(a)), open: !!(d && d.open), body: a === document.body }; });
const live = (page) => page.evaluate(() => window.__live.splice(0));
(async () => {
  const out = { steps: [] }; const log = (s, v) => { out.steps.push({ s, ...v }); console.log(s, JSON.stringify(v)); };
  const { browser, page } = await openPreview({ path: '/?view=qa-cart-drawer', viewport: { width: 1440, height: 900 } });
  const prep = async (lines, qty) => { await seedCart(page, { lines, qty: qty || 1 }); await page.reload({ waitUntil: 'load' }); await sleep(800);
    await page.evaluate(() => { window.__live = []; const l = document.querySelector('#CartDrawer-Live'); new MutationObserver(() => window.__live.push(document.querySelector('#CartDrawer-Live').textContent)).observe(l, { childList: true, characterData: true, subtree: true }); });
    await page.locator('[data-cart-drawer-trigger]').first().focus(); await page.keyboard.press('Enter'); await sleep(1200); await live(page); };
  const tabTo = async (pred, max = 40) => { for (let i = 0; i < max; i++) { await page.keyboard.press('Tab'); const a = await ae(page); if (pred(a)) return a; } return null; };
  const step = async (name, fn, wait = 1500) => { await fn(); await sleep(wait); const a = await ae(page); const l = await live(page); log(name, { active: a, liveCount: l.length, live: l }); return { a, l }; };
  try {
    await prep(3, 1);
    out.initialLive = await page.evaluate(() => document.querySelector('#CartDrawer-Live').textContent);
    const p1 = await tabTo((a) => a.act === 'increase' && a.lineIdx === 0); log('tab-to-plus-line1', { found: !!p1, a: p1 });
    await step('plus-Space', () => page.keyboard.press('Space'));
    await step('plus-Enter', () => page.keyboard.press('Enter'));
    await tabTo((a) => a.act === 'decrease' && a.lineIdx === 0, 4);
    await step('minus-Space', () => page.keyboard.press('Space'));
    await page.evaluate(() => { document.querySelector('cart-drawer [data-key] [data-quantity-action=increase]').focus(); });
    await sleep(100);
    const t0 = await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').value);
    for (let i = 0; i < 5; i++) await page.keyboard.press('Space');
    await sleep(3000); const a5 = await ae(page); const l5 = await live(page);
    log('plus-x5-fast', { from: t0, to: await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-field]').value), active: a5, liveCount: l5.length, live: l5 });
    out.axeAfterUpdate = await axeDlg(page); console.log('axe after update', JSON.stringify(out.axeAfterUpdate));
    await page.evaluate(() => document.querySelector('cart-drawer [data-key] [data-quantity-field]').focus());
    await page.keyboard.press('Control+A'); await page.keyboard.type('4');
    await step('field-4-Enter', () => page.keyboard.press('Enter'));
    await page.evaluate(() => document.querySelector('cart-drawer [data-key] [data-quantity-field]').focus());
    await page.keyboard.press('Control+A'); await page.keyboard.type('99999');
    await step('field-99999-Enter(422?)', () => page.keyboard.press('Enter'), 2500);
    out.err422 = await page.evaluate(() => [...document.querySelectorAll('cart-drawer .cart-line-item__error')].map((e) => ({ id: e.id, role: e.getAttribute('role'), text: e.textContent })));
    console.log('err422', JSON.stringify(out.err422));
    await page.evaluate(() => document.querySelectorAll('cart-drawer [data-quantity-field]')[1].focus());
    await page.keyboard.press('Control+A'); await page.keyboard.type('2');
    await page.locator('cart-drawer #CartDrawer-Dialog-title').click(); await sleep(2000);
    log('mouse-blur-field', { active: await ae(page), live: await live(page) });
    await page.evaluate(() => document.querySelector('cart-drawer [data-key] .cart-line-item__remove').focus());
    out.removedName = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    await step('remove-Enter(line1)', () => page.keyboard.press('Enter'));
    out.itemsLabel = await page.evaluate(() => { const i = document.querySelector('#CartDrawer-Items'); return i && i.getAttribute('aria-label'); });
    await step('remove-mouse-click', () => page.locator('cart-drawer .cart-line-item__remove').first().click());
    await page.evaluate(() => document.querySelector('cart-drawer [data-key] .cart-line-item__remove').focus());
    const lastN = await page.evaluate(() => document.querySelectorAll('cart-drawer [data-key]').length);
    await step('remove-last-Enter(lines before=' + lastN + ')', () => page.keyboard.press('Enter'), 2000);
    out.empty = await page.evaluate(() => { const e = document.querySelector('.cart-drawer__empty-message'); const d = document.querySelector('cart-drawer dialog'); return { exists: !!e, tabindex: e && e.getAttribute('tabindex'), focused: document.activeElement === e, dialogOpen: d.open }; }); console.log('empty', JSON.stringify(out.empty));
    out.axeEmpty = await axeDlg(page); console.log('axe empty', JSON.stringify(out.axeEmpty));
    const tabSeq = []; for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); const a = await ae(page); tabSeq.push(a.inDialog ? a.tag + ':' + a.name : 'OUT:' + a.tag); } log('tab-after-empty', { tabSeq });
    await prep(1, 1);
    await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-action=increase]').focus());
    await page.keyboard.press('Space'); await sleep(1800); const la = await live(page);
    await page.evaluate(() => document.querySelector('cart-drawer [data-quantity-action=decrease]').focus()); await page.keyboard.press('Space'); await sleep(2000); const lb = await live(page);
    log('plus-then-minus', { liveAfterPlus: la, liveAfterMinus: lb, active: await ae(page) });
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(process.argv[2] || 'cart-drawer-t03b.json', JSON.stringify(out, null, 1));
  await browser.close();
})();
