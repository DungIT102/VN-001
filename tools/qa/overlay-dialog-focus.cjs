/**
 * overlay-dialog-focus.cjs — AC-T03-A1: Tab/Shift+Tab x N trong dialog modal, trả focus, axe khi mở.
 * Run from tools/:  STORE_PASSWORD=... node qa/overlay-dialog-focus.cjs "/?view=qa-overlay-dialog" "qa-od-1,qa-od-2" [chromium|firefox|webkit] [native|fallback] [N=15]
 * Mỗi dialog: focus nút mở, Enter, Tab xN, Shift+Tab xN (ghi phần tử focus + trong dialog? + body?), axe khi mở,
 * đóng bằng Esc rồi bằng nút đóng (focus về nút mở), kiểm nền inert (:modal, phần tử focus được ngoài dialog).
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

(async () => {
  const [path = '/?view=qa-overlay-dialog', ids = 'qa-od-1', engine = 'chromium', mode = 'native', nArg = '15'] = process.argv.slice(2);
  const N = +nArg;
  const { browser, context, page } = await openPreview({ path, browserName: engine, viewport: { width: 1440, height: 900 } });
  if (mode === 'fallback') await context.addInitScript(() => { delete HTMLButtonElement.prototype.command; });
  await page.reload({ waitUntil: 'load' });
  const hasCommand = await page.evaluate(() => 'command' in HTMLButtonElement.prototype);
  const scriptLoaded = await page.evaluate(() => [...document.scripts].some((s) => /overlay-dialog\.js/.test(s.src)));
  const out = { engine, mode, hasCommand, scriptLoaded, dialogs: [] };
  const wait = () => page.waitForTimeout(400);
  const snap = (id) => page.evaluate((i) => {
    const d = document.getElementById(i), a = document.activeElement;
    const inDlg = d.contains(a);
    const isBody = a === document.body || a === document.documentElement;
    const label = a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + (a.className && typeof a.className === 'string' ? '.' + a.className.split(' ')[0] : '') + (a.getAttribute('commandfor') ? '[commandfor=' + a.getAttribute('commandfor') + ']' : '');
    return { el: label, inDlg, isBody, docHasFocus: document.hasFocus() };
  }, id);
  for (const id of ids.split(',').filter(Boolean)) {
    const r = { id };
    const btn = page.locator(`button[command="show-modal"][commandfor="${id}"]`).first();
    await btn.focus(); await page.keyboard.press('Enter'); await wait();
    r.openState = await page.evaluate((i) => { const d = document.getElementById(i); return { open: d.open, modal: d.matches(':modal') }; }, id);
    r.afterOpen = await snap(id);
    r.tab = []; r.shiftTab = [];
    for (let i = 0; i < N; i++) { await page.keyboard.press('Tab'); r.tab.push(await snap(id)); }
    for (let i = 0; i < N; i++) { await page.keyboard.press('Shift+Tab'); r.shiftTab.push(await snap(id)); }
    const leaks = [...r.tab, ...r.shiftTab].filter((s) => !s.inDlg);
    r.leaks = leaks.length; r.leakKinds = [...new Set(leaks.map((s) => s.el + '|docHasFocus=' + s.docHasFocus))];
    // nền inert: phần tử focus được ngoài dialog có "inert" hiệu lực? (chỉ thông tin; :modal chặn)
    r.bgFocusableOutside = await page.evaluate((i) => {
      const d = document.getElementById(i);
      return [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter((e) => !d.contains(e) && !e.closest('dialog[open]') && e.tabIndex >= 0).length;
    }, id);
    const ax = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    r.axeFullPage = ax.violations.map((v) => v.id + ':' + v.impact + ':' + v.nodes.length + ':' + v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(' | '));
    const ax2 = await new AxeBuilder({ page }).include('#' + id).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    r.axeDialog = ax2.violations.map((v) => v.id + ':' + v.impact + ':' + v.nodes.length);
    // đóng bằng Esc
    await page.keyboard.press('Escape'); await wait();
    r.escClosed = await page.evaluate((i) => !document.getElementById(i).open, id);
    r.focusAfterEsc = await page.evaluate(() => { const a = document.activeElement; return a.tagName.toLowerCase() + '[commandfor=' + a.getAttribute('commandfor') + ']'; });
    // đóng bằng nút đóng (bàn phím: Tab tới nút đóng + Enter)
    await btn.focus(); await page.keyboard.press('Enter'); await wait();
    await page.locator(`#${id} .overlay-dialog__close`).focus(); await page.keyboard.press('Enter'); await wait();
    r.closeBtnClosed = await page.evaluate((i) => !document.getElementById(i).open, id);
    r.focusAfterClose = await page.evaluate(() => { const a = document.activeElement; return a.tagName.toLowerCase() + '[commandfor=' + a.getAttribute('commandfor') + ']'; });
    out.dialogs.push(r);
  }
  const txt = JSON.stringify(out, null, 1); if (process.env.OUT_FILE) require("fs").writeFileSync(process.env.OUT_FILE, txt); else console.log(txt);
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
