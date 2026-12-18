/**
 * PRD-08d T07 AC-T07-A1: Tab toi "+N" cua the qa-over-250 -> Enter mo quick view -> Esc tra focus -> Tab tiep khong bay; reflow 320.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-t07-a11y.cjs <outDir>
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const desc = () => {
  const e = document.activeElement; if (!e) return null; const r = e.getBoundingClientRect();
  return {
    tag: e.tagName.toLowerCase(), cls: String(typeof e.className === 'string' ? e.className : '').slice(0, 60),
    href: e.getAttribute('href'), text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40),
    isMore: e.matches('a.product-card__swatch-more[data-quick-view]') && /qa-over-250/.test(e.getAttribute('href') || ''),
    inDialog: !!e.closest('dialog[open]'), y: Math.round(r.y),
  };
};
(async () => {
  const log = {};
  let { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 }, noPopup: true });
  await settle(page, 'body');
  await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0); });
  const trail = []; let found = -1;
  for (let i = 1; i <= 400; i++) {
    await page.keyboard.press('Tab');
    const d = await page.evaluate(desc); trail.push(d);
    if (d && d.isMore) { found = i; break; }
  }
  log.tabCount = found; log.before5 = trail.slice(Math.max(0, trail.length - 6), trail.length - 1);
  if (found < 0) { log.result = 'KHONG toi duoc'; fs.writeFileSync(out + '/a1-focus.json', JSON.stringify(log, null, 1)); console.log(JSON.stringify(log)); await browser.close(); return; }
  await settle(page, 'body');
  log.focusStyle = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return { focusVisible: document.activeElement.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, outlineOffset: c.outlineOffset, boxShadow: c.boxShadow }; });
  await page.screenshot({ path: out + '/a1-focus.png' });
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog[open]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500); await settle(page, 'body');
  log.afterEnter = { dialogOpen: await page.evaluate(() => !!document.querySelector('dialog[open]')), active: await page.evaluate(desc) };
  await page.screenshot({ path: out + '/a1-dialog.png' });
  await page.keyboard.press('Escape'); await page.waitForTimeout(600); await settle(page, 'body');
  log.afterEsc = { dialogOpen: await page.evaluate(() => !!document.querySelector('dialog[open]')), active: await page.evaluate(desc) };
  log.tabAfter = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); log.tabAfter.push(await page.evaluate(desc)); }
  await page.keyboard.press('Shift+Tab'); log.shiftBack = await page.evaluate(desc);
  log.pass = { reach: found > 0, dialogOpen: log.afterEnter.dialogOpen, focusInDialog: !!(log.afterEnter.active && log.afterEnter.active.inDialog), escRestore: !!(log.afterEsc.active && log.afterEsc.active.isMore && !log.afterEsc.dialogOpen) };
  fs.writeFileSync(out + '/a1-focus.json', JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1));
  await browser.close();
  ({ browser, page } = await openPreview({ path: '/collections/qa-test', viewport: { width: 320, height: 800 }, noPopup: true }));
  await settle(page, 'body');
  const rf = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, bodySW: document.body.scrollWidth }));
  await page.screenshot({ path: out + '/a1-reflow-320.png', fullPage: true });
  fs.writeFileSync(out + '/a1-reflow.json', JSON.stringify(rf)); console.log('reflow', JSON.stringify(rf));
  await browser.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
