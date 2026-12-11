/**
 * quick-view-t03b-a11y.cjs — PRD-14 AC-T03b-A1: sau doi bien the (mui ten -> , <- , click) activeElement la radio vua chon (id+checked), con trong dialog;
 * stepper +/- bang Enter/Space (tang/giam 1, khong duoi min, focus giu o nut); bo sung: axe dialog[open] sau doi + aria-live o so luong.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t03b-a11y.cjs <out.json> [chromium|firefox] [width=1440] [handleSubstr=heeled-sandals]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [, , outFile, engine = 'chromium', width = '1440', handle = 'heeled-sandals'] = process.argv;
const DLG = '[data-quick-view-root] dialog';
const QTY = '[data-quantity-field]';
(async () => {
  const out = { engine, width, at: new Date().toString(), steps: [] };
  const w = +width;
  const { browser, page } = await openPreview({ path: '/collections/all?view=qa-quick-view&page=2', browserName: engine, viewport: { width: w, height: 900 } });
  const ae = () => page.evaluate((sel) => { const a = document.activeElement; const d = document.querySelector(sel); return { tag: a.tagName, id: a.id || null, type: a.type || null, name: a.name || null, value: a.value || null, checked: a.checked === undefined ? null : a.checked, inDialog: !!(d && d.contains(a)), action: a.dataset && a.dataset.quantityAction || null }; }, DLG);
  const qty = () => page.evaluate((s) => document.querySelector(s + ' ' + '[data-quantity-field]').value, DLG);
  const log = (s, v) => { out.steps.push({ s, ...v }); console.log(s, JSON.stringify(v)); };
  const idle = async () => { await sleep(1800); await settle(page, DLG); await page.waitForFunction((s) => !document.querySelector(s).querySelector('[aria-busy="true"]'), DLG).catch(() => {}); await sleep(200); };
  try {
    await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
    await sleep(1500);
    const btn = page.locator('.product-card__button--options[data-quick-view][href*="' + handle + '"]').first();
    await btn.scrollIntoViewIfNeeded(); await btn.focus(); await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 8000 }); await settle(page, DLG); await sleep(400);
    // tab to the Size group (first radio-group whose legend mentions size, else first radio group)
    const groups = await page.$$eval(DLG + ' fieldset', (fs) => fs.map((f) => ({ legend: (f.querySelector('legend') || {}).textContent.trim().replace(/\s+/g, ' '), radios: f.querySelectorAll('input[type=radio]').length })));
    out.groups = groups;
    const sizeIdx = Math.max(0, groups.findIndex((g) => /size/i.test(g.legend)));
    const sizeRadioSel = DLG + ' fieldset:nth-of-type(' + (sizeIdx + 1) + ') input[type=radio]';
    out.sizeRadios = await page.$$eval(sizeRadioSel, (rs) => rs.map((r) => r.id + '=' + r.value + (r.checked ? '*' : '') + (r.disabled ? '(dis)' : '')));
    let reached = false;
    for (let i = 0; i < 25 && !reached; i++) { await page.keyboard.press('Tab'); const a = await ae(); if (a.type === 'radio' && a.name === (await page.$eval(sizeRadioSel, (r) => r.name))) reached = true; }
    log('tab-to-size', { reached, ...(await ae()) });
    // (1a) arrows: Right, Right, Left
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) {
      const before = await ae();
      await page.keyboard.press(key); await idle();
      const after = await ae();
      const expectedChecked = await page.evaluate((id) => { const e = document.getElementById(id); return e && e.checked; }, after.id);
      log('arrow ' + key, { before: before.id + '=' + before.value, after, activeIsCheckedRadio: after.type === 'radio' && after.checked === true, inDialog: after.inDialog, changedFromBefore: after.id !== before.id });
    }
    // (1b) click once on another size label
    const cur = await ae();
    const target = await page.$$eval(sizeRadioSel, (rs, c) => { const r = rs.find((x) => x.id !== c && !x.disabled); return r && r.id; }, cur.id);
    await page.locator(DLG + ' label[for="' + target + '"]').click(); await idle();
    const afterClick = await ae();
    log('click ' + target, { after: afterClick, activeIsClicked: afterClick.id === target && afterClick.checked === true, inDialog: afterClick.inDialog });
    // (3) axe at rest after variant change
    const r = await new AxeBuilder({ page }).include(DLG).withTags(TAGS).analyze();
    out.axe = r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) }));
    console.log('axe', JSON.stringify(out.axe));
    out.qtyField = await page.evaluate((s) => { const f = document.querySelector(s + ' [data-quantity-field]'); const live = f.closest('[aria-live]'); return { aria: f.getAttribute('aria-label'), labelFor: !!document.querySelector('label[for="' + f.id + '"]'), liveAncestor: live && live.getAttribute('aria-live'), min: f.min, max: f.max, role: f.getAttribute('role') }; }, DLG);
    // (2) stepper
    const plus = DLG + ' [data-quantity-action="increase"]'; const minus = DLG + ' [data-quantity-action="decrease"]';
    out.stepperBtns = await page.evaluate((s) => Array.from(document.querySelectorAll(s + ' [data-quantity-action]'), (b) => b.tagName + ':' + b.dataset.quantityAction + ':' + (b.getAttribute('aria-label') || b.textContent.trim())), DLG);
    const tabTo = async (sel) => { for (let i = 0; i < 30; i++) { const hit = await page.evaluate((s) => document.activeElement.matches(s), sel); if (hit) return true; await page.keyboard.press('Tab'); } for (let i = 0; i < 30; i++) { const hit = await page.evaluate((s) => document.activeElement.matches(s), sel); if (hit) return true; await page.keyboard.press('Shift+Tab'); } return false; };
    const stepTest = async (selBtn, key, label) => {
      const ok = await tabTo(selBtn); const b = await qty(); await page.keyboard.press(key); await sleep(150); await settle(page, DLG);
      const a = await qty(); const fa = await ae();
      log(label, { reachedByTab: ok, before: b, after: a, focusStill: fa.action, tag: fa.tag, inDialog: fa.inDialog });
    };
    await stepTest(plus, 'Enter', 'plus Enter');
    await stepTest(plus, 'Space', 'plus Space');
    await stepTest(minus, 'Enter', 'minus Enter');
    await stepTest(minus, 'Space', 'minus Space');
    await stepTest(minus, 'Enter', 'minus Enter at min');
    out.finalQty = await qty();
  } catch (e) { out.error = String(e); console.error(e); }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  await browser.close();
})();
