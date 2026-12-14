/**
 * quick-view-variant-focus-a11y.cjs — PRD-17b AC-T03b-A1: quick view sau doi bien the.
 * Mo bang ban phim (focus + Enter), doi bien the bang Arrow trong nhom radio va bang click label;
 * sau moi lan doi (cho aria-busy het + settle) document.activeElement phai la radio vua chon (so id, checked);
 * axe (wcag2a/aa/21aa/22aa + best-practice) pham vi dialog, 0 vi pham; 0 pageerror.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-variant-focus-a11y.cjs <outDir> [chromium|firefox] [width=1440]
 * Env tuy chon: QV_PATH (mac dinh /collections/qa-test?view=qa-quick-view), QV_PRODUCT (mac dinh qa-ten-sizes).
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
const PATH = process.env.QV_PATH || '/collections/qa-test?view=qa-quick-view';
const PROD = process.env.QV_PRODUCT || 'qa-ten-sizes';
const DLG = '[data-quick-view-root] dialog';
const CONTENT = DLG + ' [data-quick-view-content]';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';
const out = { engine, width: W, product: PROD, at: new Date().toString(), changes: [] };

const axe = async (page, scope) => {
  const r = await new AxeBuilder({ page }).include(scope).withTags(TAGS).analyze();
  return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) }));
};
const idle = async (page) => {
  await page.waitForFunction((c) => !document.querySelector(c).hasAttribute('aria-busy'), CONTENT, { timeout: 8000 }).catch(() => {});
  await settle(page, DLG); await sleep(400);
};
const state = (page) => page.evaluate((d) => {
  const a = document.activeElement;
  return { id: a.id, value: a.value, type: a.type, checked: a.checked, inDlg: !!a.closest(d), tag: a.tagName };
}, DLG);

(async () => {
  let s;
  const errs = [];
  try {
    s = await openPreview({ path: PATH, browserName: engine, viewport: { width: W, height: 900 } });
    const page = s.page;
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.addStyleTag({ content: hide }); await sleep(1200);
    const btn = '.product-card:has(a[href*="' + PROD + '"]) [data-quick-view]';
    await page.evaluate((b) => { const e = document.querySelector(b); e.closest('.product-card').scrollIntoView({ block: 'center' }); e.focus(); }, btn);
    out.focusOnButton = await page.evaluate((b) => document.activeElement === document.querySelector(b), btn);
    await page.keyboard.press('Enter');
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await idle(page);
    out.groups = await page.$$eval(DLG + ' fieldset', (fs) => fs.map((f) => ({ legend: (f.querySelector('legend') || {}).textContent.trim().replace(/\s+/g, ' '), n: f.querySelectorAll('input[type=radio]').length })));
    out.axeOpen = await axe(page, DLG);
    const record = async (how, expectedId) => {
      await idle(page);
      const st = await state(page);
      const checked = await page.$$eval(DLG + ' fieldset input[type=radio]:checked', (r) => r.map((x) => x.id));
      out.changes.push({ how, expectedId, active: st, checkedIds: checked, focusOk: st.id === expectedId && st.checked === true && st.inDlg, axe: await axe(page, DLG) });
    };
    for (let g = 0; g < out.groups.length; g++) {
      await page.evaluate(({ d, g }) => { const f = document.querySelectorAll(d + ' fieldset')[g]; (f.querySelector('input:checked') || f.querySelector('input')).focus(); }, { d: DLG, g });
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) {
        await page.keyboard.press(key);
        const exp = await page.evaluate(() => document.activeElement.id);
        await record('keyboard ' + key + ' grp' + (g + 1), exp);
        // re-assert focus is in the same group for the next key
        const same = await page.evaluate(({ d, g, exp }) => { const f = document.querySelectorAll(d + ' fieldset')[g]; return !!f.querySelector('#' + CSS.escape(exp)); }, { d: DLG, g, exp });
        if (!same) out.changes[out.changes.length - 1].note = 'activeElement not in group ' + (g + 1);
      }
    }
    for (let g = 0; g < out.groups.length; g++) {
      const target = await page.evaluate(({ d, g }) => { const f = document.querySelectorAll(d + ' fieldset')[g]; const r = Array.from(f.querySelectorAll('input[type=radio]:not(:checked):not(:disabled)'))[1] || f.querySelector('input[type=radio]:not(:checked):not(:disabled)'); return r ? r.id : null; }, { d: DLG, g });
      if (!target) { out.changes.push({ how: 'click label grp' + (g + 1), skipped: 'no unchecked radio' }); continue; }
      await page.evaluate((id) => document.querySelector('label[for="' + id + '"]').scrollIntoView({ block: 'center' }), target);
      await settle(page, DLG);
      await page.locator(DLG + ' label[for="' + target + '"]').click();
      await record('click label grp' + (g + 1), target);
    }
    await page.screenshot({ path: path.join(outDir, 'variant-' + engine + '-' + W + '.png') });
    await s.browser.close();
  } catch (e) { out.error = String(e).slice(0, 800); try { await s.browser.close(); } catch (_) {} }
  out.pageerrors = errs;
  const real = out.changes.filter((c) => !c.skipped);
  out.summary = { changes: real.length, focusOk: real.filter((c) => c.focusOk).length, axeViolations: (out.axeOpen || []).length + real.reduce((n, c) => n + c.axe.length, 0), pageerrors: errs.length };
  out.pass = !out.error && real.length > 0 && real.every((c) => c.focusOk && c.axe.length === 0) && (out.axeOpen || []).length === 0 && errs.length === 0;
  fs.writeFileSync(path.join(outDir, 'result-variant-' + engine + '-' + W + '.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})();
