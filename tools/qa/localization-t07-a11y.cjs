/**
 * localization-t07-a11y.cjs — PRD-06 AC-T07-A1: header 1440 + drawer (kieu lay tu header-group.json) x 1440/375, dialog bo chon mo:
 * axe (wcag2a/2aa/21aa/22aa + best-practice), Tab vong trong dialog, Shift+Tab, Esc tra focus (header: nut header; drawer: nut chan drawer, drawer van mo).
 * Chay ca 2 kieu: STORE_PASSWORD=... node qa/menu-drawer-t04-a11y2-both.cjs <outDir> localization-t07-a11y.cjs
 * Tham so tay: node qa/localization-t07-a11y.cjs <outDir> <tag> [path]
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const [outDir, tag, url = '/'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

const desc = () => { const a = document.activeElement; if (!a) return 'null'; const d = a.closest('dialog[open]'); return a.tagName.toLowerCase() + '.' + String(a.className).split(' ')[0] + ' "' + (a.getAttribute('aria-label') || a.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)) + '"' + (d ? ' [in:' + (d.id || d.className.split(' ')[0]) + ']' : ' [OUT]'); };
const openDialogs = p => p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className.split(' ')[0]));
async function axeRun(page, include) {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include); else for (const e of EXC) b = b.exclude(e);
  const r = await b.analyze();
  return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })), passes: r.passes.length };
}
async function tabCycle(p, optCount) {
  const n = optCount + 5; const seq = [];
  for (let i = 0; i < n; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(desc)); }
  const out = seq.filter(s => s.includes('[OUT]'));
  const first = seq[0]; const wrap = seq.indexOf(first, 1);
  await p.keyboard.press('Shift+Tab'); const back = await p.evaluate(desc);
  return { seq, outside: out, cycleLen: wrap > 0 ? wrap : null, shiftTabAfterSeq: back };
}
const L = 'dialog.localization-dialog[open]';

(async () => {
  const res = { tag, url };
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500; const r = res['w' + w] = {};
    // ---------- A. nut o header ----------
    {
      const o = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
      const p = o.page; await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
      const H = r.header = { status: o.status };
      const btn = p.locator('site-header .localization-form__toggle:visible').first();
      H.btnVisible = await btn.count();
      if (H.btnVisible) {
        H.name = await btn.evaluate(b => ({ label: b.getAttribute('aria-label'), text: b.textContent.replace(/\s+/g, ' ').trim() }));
        H.axeClosed = await axeRun(p);
        await btn.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
        H.opened = await openDialogs(p); H.focusOpen = await p.evaluate(desc);
        H.optCount = await p.locator(L + ' .localization-form__option').count();
        H.axeDialog = await axeRun(p, L); H.axePage = await axeRun(p);
        H.tab = await tabCycle(p, H.optCount);
        await p.keyboard.press('Escape'); await p.waitForTimeout(600);
        H.afterEsc = { open: await openDialogs(p), focus: await p.evaluate(desc), isOpener: await p.evaluate(() => document.activeElement.classList.contains('localization-form__toggle') && !!document.activeElement.closest('site-header')) };
      }
      await o.browser.close();
    }
    // ---------- B. nut o chan drawer ----------
    {
      const o = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
      const p = o.page; await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
      const D = r.drawer = {};
      const menu = p.locator('.site-header__menu').first();
      await menu.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
      D.opened = await openDialogs(p);
      const dbtn = p.locator('menu-drawer .localization-form__toggle:visible').first();
      D.btnVisible = await dbtn.count();
      if (D.btnVisible) {
        D.name = await dbtn.evaluate(b => ({ label: b.getAttribute('aria-label'), text: b.textContent.replace(/\s+/g, ' ').trim() }));
        D.axeDrawer = await axeRun(p, 'dialog[open]');
        await dbtn.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
        D.afterOpenLoc = { open: await openDialogs(p), focus: await p.evaluate(desc), locIsModal: await p.evaluate(s => { const d = document.querySelector(s); return d ? d.matches(':modal') : null; }, L) };
        D.optCount = await p.locator(L + ' .localization-form__option').count();
        D.axeNested = await axeRun(p, L);
        D.axePage = await axeRun(p);
        D.tab = await tabCycle(p, D.optCount);
        await p.keyboard.press('Escape'); await p.waitForTimeout(700);
        D.esc1 = { open: await openDialogs(p), focus: await p.evaluate(desc), isDrawerFooterBtn: await p.evaluate(() => { const a = document.activeElement; return a.classList.contains('localization-form__toggle') && !!a.closest('menu-drawer'); }) };
        // drawer van thao tac duoc: Tab 1 lan van trong drawer
        await p.keyboard.press('Tab'); D.tabAfterEsc1 = await p.evaluate(desc);
        await p.keyboard.press('Escape'); await p.waitForTimeout(700);
        D.esc2 = { open: await openDialogs(p), focus: await p.evaluate(desc), isMenuBtn: await p.evaluate(() => document.activeElement.classList.contains('site-header__menu')) };
      }
      await o.browser.close();
    }
  }
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 2)); console.log('ok', tag);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
