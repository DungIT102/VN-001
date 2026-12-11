/**
 * quick-view-t07-a11y.cjs — PRD-14 AC-T07-A1 (modal): axe, ban phim mo -> radio -> stepper -> Add -> drawer -> Esc,
 * focus visible/khong bi che, 320px reflow, forced-colors (anh).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t07-a11y.cjs <outDir> [chromium|firefox] [width=1440]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [, , outDir, engine = 'chromium', widthArg = '1440'] = process.argv;
const W = +widthArg;
fs.mkdirSync(outDir, { recursive: true });
const DLG = '[data-quick-view-root] dialog';
const BTN = '.product-card__button--options[data-quick-view]';
const CONTENT = DLG + ' [data-quick-view-content]';
const PATH = '/collections/all?view=qa-quick-view&page=2';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';
const out = { engine, width: W, at: new Date().toString(), steps: {} };

const open = (w, h) => openPreview({ path: PATH, browserName: engine, viewport: { width: w, height: h }, contextOptions: w < 500 && w > 330 ? { isMobile: true, hasTouch: false } : {} });
const axe = async (page, scope) => { const r = await new AxeBuilder({ page }).include(scope).withTags(TAGS).analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };
// Describe focus: element, inside dialog/drawer, outline, obscured-by-other test, sticky header overlap
const ae = (page) => page.evaluate(({ dlg }) => {
  const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
  const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
  const top = document.elementFromPoint(cx, cy);
  const lab = a.id && document.querySelector('label[for="' + a.id + '"]');
  const hdr = document.querySelector('header, .site-header'); const hr = hdr && getComputedStyle(hdr).position !== 'static' ? hdr.getBoundingClientRect() : null;
  // radio inputs may be visually hidden: judge visibility on their label too
  const lr = lab ? lab.getBoundingClientRect() : null; const lcs = lab ? getComputedStyle(lab) : null;
  const probeEl = lab && r.width < 4 ? lab : a; const probeRect = lab && r.width < 4 ? lr : r;
  const px = probeRect.left + probeRect.width / 2, py = probeRect.top + probeRect.height / 2;
  const pt = document.elementFromPoint(Math.min(Math.max(px, 0), innerWidth - 1), Math.min(Math.max(py, 0), innerHeight - 1));
  return {
    el: a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + (a.type ? '[' + a.type + ']' : '') + ':' + (a.getAttribute('aria-label') || (lab && lab.textContent.trim()) || a.textContent.trim().slice(0, 24)),
    inDlg: !!a.closest(dlg), inDrawer: !!a.closest('cart-drawer'), checked: a.checked, id: a.id, action: a.dataset && a.dataset.quantityAction,
    rect: { t: Math.round(probeRect.top), b: Math.round(probeRect.bottom), w: Math.round(probeRect.width), h: Math.round(probeRect.height) },
    inViewport: probeRect.bottom > 0 && probeRect.top < innerHeight, obscured: !(pt && (probeEl.contains(pt) || pt.contains(probeEl))), coveredBy: pt && !(probeEl.contains(pt) || pt.contains(probeEl)) ? pt.tagName + '.' + String(pt.className).slice(0, 40) : null,
    focusVisible: a.matches(':focus-visible'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, boxShadow: cs.boxShadow === 'none' ? null : cs.boxShadow.slice(0, 60),
    labelOutline: lcs ? lcs.outlineStyle + ' ' + lcs.outlineWidth : null, headerOverlap: hr && probeRect.top < hr.bottom && probeRect.bottom > hr.top && !a.closest(dlg) ? true : false,
  };
}, { dlg: DLG });
const tabUntil = async (page, test, sel, max = 60, key = 'Tab') => { for (let i = 0; i < max; i++) { if (await page.evaluate(test, sel)) return i; await page.keyboard.press(key); await sleep(40); } return -1; };
const idleContent = async (page) => { await page.waitForFunction((c) => !document.querySelector(c).hasAttribute('aria-busy'), CONTENT, { timeout: 8000 }).catch(() => {}); await settle(page, DLG); await sleep(300); };

async function openByKeyboard(page) {
  await page.evaluate((b) => document.querySelector(b).closest('.product-card').scrollIntoView({ block: 'center' }), BTN);
  await page.evaluate(() => { document.activeElement.blur(); window.getSelection().removeAllRanges(); });
  // reach button by Tab from the top of the document
  await page.evaluate(() => { document.body.setAttribute('tabindex', '-1'); document.body.focus(); document.body.removeAttribute('tabindex'); });
  const n = await tabUntil(page, (b) => document.activeElement.matches(b), BTN, 200, 'Tab');
  return n;
}

(async () => {
  let s;
  try {
    s = await open(W, W < 500 ? 812 : 900); let page = s.page;
    await page.addStyleTag({ content: hide }); await sleep(1200);
    // --- Esc on modal returns focus to the Choose options button
    const tabs = await openByKeyboard(page);
    out.steps.tabsToButton = tabs;
    const btnId = await page.evaluate(() => { const a = document.activeElement; a.setAttribute('data-qa-origin', '1'); return a.textContent.trim(); });
    await ae(page).then((x) => { out.steps.buttonFocus = x; });
    await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await idleContent(page);
    out.steps.afterEnter = await ae(page);
    await page.screenshot({ path: path.join(outDir, `open-${engine}-${W}.png`) });
    await page.keyboard.press('Escape'); await sleep(500); await settle(page, 'body');
    out.steps.afterEscNoAdd = await ae(page);
    out.steps.afterEscNoAdd.isOriginButton = await page.evaluate(() => document.activeElement.hasAttribute('data-qa-origin'));
    out.steps.dialogClosed = await page.evaluate((d) => !document.querySelector(d).hasAttribute('open'), DLG);
    // --- reopen via Enter, full flow
    await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await idleContent(page);
    out.axeOpen = await axe(page, DLG); out.axePage = null;
    // tab order walk inside dialog
    const walk = [];
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); await sleep(60); await settle(page, DLG); const x = await ae(page); walk.push(x); if (!x.inDlg) break; }
    out.tabWalk = walk;
    out.tabWalkSummary = { stepsInDialog: walk.filter((x) => x.inDlg).length, leaked: walk.some((x) => !x.inDlg), obscured: walk.filter((x) => x.obscured && x.inViewport).map((x) => x.el + ' by ' + x.coveredBy), noVisibleIndicator: walk.filter((x) => x.inDlg && x.outline.startsWith('none') && !x.boxShadow && !(x.labelOutline || '').match(/solid|auto/)).map((x) => x.el) };
    // back to a radio group via Shift+Tab/Tab
    const groups = await page.$$eval(DLG + ' fieldset', (fs) => fs.map((f) => ({ legend: (f.querySelector('legend') || {}).textContent.trim().replace(/\s+/g, ' '), n: f.querySelectorAll('input[type=radio]').length, dis: f.querySelectorAll('input[type=radio]:disabled').length })));
    out.groups = groups;
    await page.evaluate((d) => { const r = Array.from(document.querySelectorAll(d + ' fieldset input[type=radio]:checked')).pop(); r.focus(); }, DLG);
    const arrows = [];
    for (const key of ['ArrowRight', 'ArrowLeft']) {
      const before = await ae(page); await page.keyboard.press(key); await sleep(150); await idleContent(page); const after = await ae(page);
      arrows.push({ key, before: before.el, after: after.el, afterIsChecked: after.checked === true, inDlg: after.inDlg, outline: after.outline, labelOutline: after.labelOutline, obscured: after.obscured });
    }
    out.arrows = arrows;
    await page.screenshot({ path: path.join(outDir, `radio-focus-${engine}-${W}.png`) });
    // stepper
    const plus = DLG + ' [data-quantity-action="increase"]', minus = DLG + ' [data-quantity-action="decrease"]';
    const qty = () => page.evaluate((d) => document.querySelector(d + ' [data-quantity-field]').value, DLG);
    out.stepper = [];
    for (const [sel, key] of [[plus, 'Enter'], [plus, 'Space'], [minus, 'Enter']]) {
      let ok = false;
      for (const dir of ['Tab', 'Shift+Tab']) { for (let i = 0; i < 30 && !ok; i++) { ok = await page.evaluate((x) => document.activeElement.matches(x), sel); if (!ok) { await page.keyboard.press(dir); await sleep(40); } } if (ok) break; }
      const b = await qty(); await page.keyboard.press(key); await sleep(150); await settle(page, DLG);
      const a = await qty(); const f = await ae(page);
      out.stepper.push({ key, btn: sel.split(' ').pop(), reachedByKeyboard: ok, before: b, after: a, focusAction: f.action, inDlg: f.inDlg, outline: f.outline, obscured: f.obscured });
    }
    // Add to cart by keyboard
    const ADD = DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])';
    await page.evaluate((x) => document.querySelector(x).scrollIntoView({ block: 'center' }), ADD);
    let okAdd = false;
    for (let i = 0; i < 30 && !okAdd; i++) { okAdd = await page.evaluate((x) => document.activeElement.matches(x), ADD); if (!okAdd) { await page.keyboard.press('Tab'); await sleep(40); } }
    out.addFocus = await ae(page); out.addReachedByTab = okAdd;
    await page.screenshot({ path: path.join(outDir, `add-focus-${engine}-${W}.png`) });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => { const d = document.querySelector('cart-drawer'); return d && (d.querySelector('dialog[open]') || d.hasAttribute('open') || d.matches('[open]')) ; }, null, { timeout: 8000 }).catch(() => {});
    await sleep(600); await settle(page, 'body');
    out.afterAdd = await ae(page);
    out.afterAdd.quickViewDialogOpen = await page.evaluate((d) => document.querySelector(d).hasAttribute('open'), DLG);
    out.afterAdd.drawerHtml = await page.evaluate(() => { const d = document.querySelector('cart-drawer'); const o = d && d.querySelector('[open]'); return o ? o.tagName + '#' + o.id + '.' + o.className : (d ? 'cart-drawer present, no [open]' : 'no cart-drawer'); });
    await page.screenshot({ path: path.join(outDir, `drawer-${engine}-${W}.png`) });
    out.axeDrawer = await axe(page, 'cart-drawer').catch((e) => String(e).slice(0, 200));
    await page.keyboard.press('Escape'); await sleep(600); await settle(page, 'body');
    out.afterEscDrawer = await ae(page);
    out.afterEscDrawer.drawerStillOpen = await page.evaluate(() => !!document.querySelector('cart-drawer [open]'));
    out.afterEscDrawer.bodyScrollY = await page.evaluate(() => scrollY);
    await page.screenshot({ path: path.join(outDir, `after-esc-${engine}-${W}.png`) });
    await s.browser.close();

    // --- forced colors (+ simulated disabled radio), fresh page
    s = await open(W, W < 500 ? 812 : 900); page = s.page;
    await page.addStyleTag({ content: hide }); await sleep(1000);
    await page.emulateMedia({ forcedColors: 'active' });
    const loc = page.locator(BTN).nth(0);
    await loc.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' })); await sleep(300);
    await loc.focus(); await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await idleContent(page);
    const fcStyles = (sel) => page.evaluate((x) => Array.from(document.querySelectorAll(x), (e) => { const cs = getComputedStyle(e); return { id: e.id, checked: e.checked, disabled: e.disabled, border: cs.borderTopStyle + ' ' + cs.borderTopWidth + ' ' + cs.borderTopColor, bg: cs.backgroundColor, color: cs.color, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, td: cs.textDecorationLine, op: cs.opacity }; }), sel);
    out.fc = { labels: await fcStyles(DLG + ' fieldset label'), forcedColorsMatches: await page.evaluate(() => matchMedia('(forced-colors: active)').matches) };
    // simulate disabled on the last radio of first group
    out.fc.simulatedDisabledOn = await page.evaluate((d) => { const rs = document.querySelectorAll(d + ' fieldset input[type=radio]'); const r = rs[rs.length - 1]; if (!r) return null; const mark = (x) => { x.disabled = true; const l = document.querySelector('label[for="' + x.id + '"]'); l.classList.add('quick-view__radio-label--sold-out'); }; mark(r); const sw = document.querySelector(d + ' .quick-view__radio-label--swatch'); if (sw) { sw.classList.add('quick-view__radio-label--sold-out'); } return r.id + ' + swatch label (class sold-out)'; }, DLG);
    await settle(page, DLG); await sleep(200);
    await page.screenshot({ path: path.join(outDir, `forced-colors-state-${engine}-${W}.png`) });
    // focus ring on radio (keyboard) and Add
    await page.evaluate((d) => { const r = Array.from(document.querySelectorAll(d + ' fieldset input[type=radio]:checked')).pop(); r.focus(); }, DLG);
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page, DLG);
    out.fc.radioFocus = await ae(page);
    await page.screenshot({ path: path.join(outDir, `forced-colors-radio-focus-${engine}-${W}.png`) });
    for (const sel of [DLG + ' [data-quantity-action="increase"]', DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])']) {
      await page.evaluate((x) => { const e = document.querySelector(x); e.scrollIntoView({ block: 'center' }); }, sel);
      await page.keyboard.press('Tab'); // ensure keyboard modality
      await page.evaluate((x) => document.querySelector(x).focus(), sel); await sleep(100); await settle(page, DLG);
      (out.fc.focusSamples = out.fc.focusSamples || []).push(await ae(page));
      await page.screenshot({ path: path.join(outDir, `forced-colors-focus-${sel.includes('quantity') ? 'plus' : 'add'}-${engine}-${W}.png`) });
    }
    out.fc.axe = await axe(page, DLG);
    await s.browser.close();

    // --- 320 reflow (400% of 1280)
    s = await open(320, 800); page = s.page;
    await page.addStyleTag({ content: hide }); await sleep(1000);
    const l2 = page.locator(BTN).nth(0); await l2.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' })); await sleep(300);
    await l2.focus(); await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await idleContent(page);
    out.reflow320 = await page.evaluate((d) => { const dlg = document.querySelector(d); const over = []; dlg.querySelectorAll('*').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1 && !e.closest('[data-carousel-track],.carousel__track,[role=region][tabindex]')) over.push(e.tagName + '.' + String(e.className).slice(0, 40) + ' r=' + Math.round(r.right)); }); return { innerWidth, docScrollWidth: document.documentElement.scrollWidth, dlgScrollWidth: dlg.scrollWidth, dlgClientWidth: dlg.clientWidth, dlgRect: JSON.stringify(dlg.getBoundingClientRect()), overflowers: over.slice(0, 8), controlsFit: Array.from(dlg.querySelectorAll('button,input,a')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1); }).length }; }, DLG);
    await page.screenshot({ path: path.join(outDir, `reflow-320-${engine}.png`) });
    await page.evaluate((d) => { const dlg = document.querySelector(d); dlg.querySelectorAll('*').forEach((e) => { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight; }); }, DLG);
    await sleep(300);
    await page.screenshot({ path: path.join(outDir, `reflow-320-bottom-${engine}.png`) });
    out.reflow320.axe = await axe(page, DLG);
    await s.browser.close();
  } catch (e) { out.error = String(e).slice(0, 800); try { await s.browser.close(); } catch (_) {} }
  fs.writeFileSync(path.join(outDir, `result-${engine}-${W}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})();
