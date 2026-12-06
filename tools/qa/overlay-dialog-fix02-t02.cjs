/**
 * overlay-dialog-fix02-t02.cjs — FIX-02 Task.02: overlay:close handler preventDefault / focus move, blocked-open opener cleanup.
 * Run from tools/:  STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/overlay-dialog-fix02-t02.cjs "/?view=qa-overlay-dialog" [chromium|firefox|webkit] [native|fallback]
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [path = '/?view=qa-overlay-dialog', engine = 'chromium', mode = 'native'] = process.argv.slice(2);
  const { browser, context, page } = await openPreview({ path, browserName: engine, viewport: { width: 1440, height: 900 } });
  if (mode === 'fallback') await context.addInitScript(() => { delete HTMLButtonElement.prototype.command; });
  await page.reload({ waitUntil: 'load' });
  const sel = await page.evaluate(() => {
    const b = document.querySelector('[commandfor][command="show-modal"]');
    return { id: b.getAttribute('commandfor') };
  });
  const opener = `[commandfor="${sel.id}"][command="show-modal"]`;
  const wait = (ms) => page.waitForTimeout(ms);
  const active = () => page.evaluate(() => (document.activeElement.id || document.activeElement.tagName));
  const res = {};

  // baseline: focus returns to opener
  await page.click(opener); await wait(200);
  await page.keyboard.press('Escape'); await wait(200);
  res.baselineReturned = await page.evaluate((s) => document.activeElement === document.querySelector(s), opener);

  // handler moves focus to #probe
  await page.evaluate(() => {
    const p = document.createElement('button'); p.id = 'probe'; document.body.append(p);
    window.__h = () => p.focus();
    document.addEventListener('overlay:close', window.__h);
  });
  await page.click(opener); await wait(200);
  await page.keyboard.press('Escape'); await wait(200);
  res.handlerMovedFocusKept = (await active()) === 'probe';
  await page.evaluate(() => document.removeEventListener('overlay:close', window.__h));

  // handler preventDefault
  await page.evaluate(() => {
    window.__p = (e) => e.preventDefault();
    document.addEventListener('overlay:close', window.__p);
  });
  // spy on focus(): Chromium natively restores focus on close, so compare script-driven focus calls
  await page.evaluate((s) => {
    const b = document.querySelector(s); window.__fc = 0;
    window.__of = b.focus; b.focus = function (...a) { window.__fc++; return window.__of.apply(this, a); };
  }, opener);
  await page.click(opener); await wait(200);
  await page.keyboard.press('Escape'); await wait(200);
  res.preventedNoReturn = (await page.evaluate(() => window.__fc)) === 0;
  await page.evaluate((s) => { document.querySelector(s).focus = window.__of; }, opener);
  await page.evaluate(() => document.removeEventListener('overlay:close', window.__p));

  // blocked open: preventDefault on click (capture, before delegated listener sees it? use bubbling on button)
  await page.evaluate((s) => {
    const b = document.querySelector(s);
    window.__blk = (e) => { e.preventDefault(); };
    b.addEventListener('click', window.__blk);
  }, opener);
  await page.click(opener); await wait(200);
  res.blockedStayedClosed = await page.evaluate((id) => !document.getElementById(id).open, sel.id);
  await page.evaluate((s) => document.querySelector(s).removeEventListener('click', window.__blk), opener);
  // stale opener check: programmatic open + close must not pull focus to the blocked opener
  await page.evaluate((id) => { document.activeElement.blur(); const d = document.getElementById(id); d.showModal(); d.close(); }, sel.id);
  await wait(200);
  res.noStaleOpenerFocus = !(await page.evaluate((s) => document.activeElement === document.querySelector(s), opener));
  // other (unrelated) focus then open+close another way: close an unrelated dialog should not restore blocked opener
  // opening again after block works and returns focus
  await page.click(opener); await wait(200);
  await page.keyboard.press('Escape'); await wait(200);
  res.validOpenAfterBlockReturned = await page.evaluate((s) => document.activeElement === document.querySelector(s), opener);

  console.log(engine, mode, JSON.stringify(res));
  await browser.close();
})();
