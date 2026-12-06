/**
 * overlay-dialog-behavior.cjs — Task.03 smoke test: native vs fallback (command removed), 3 engines.
 * Run from tools/:  STORE_PASSWORD=... node qa/overlay-dialog-behavior.cjs "/?view=qa-overlay-dialog" [chromium|firefox|webkit] [native|fallback]
 * Checks per dialog qa-od-1..4: click open, Esc, close button, backdrop click, drag-select to backdrop (no close),
 * keyboard Enter/Space open, focus return, event counts, console errors, section outerHTML swap.
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [path = '/?view=qa-overlay-dialog', engine = 'chromium', mode = 'native'] = process.argv.slice(2);
  const { browser, context, page } = await openPreview({ path, browserName: engine, viewport: { width: 1440, height: 900 } });
  if (mode === 'fallback') await context.addInitScript(() => { delete HTMLButtonElement.prototype.command; });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.reload({ waitUntil: 'load' });
  const hasCmd = await page.evaluate(() => 'command' in HTMLButtonElement.prototype);
  await page.evaluate(() => {
    window.__ev = [];
    document.addEventListener('overlay:open', (e) => window.__ev.push(['open', e.detail.id, e.bubbles]));
    document.addEventListener('overlay:close', (e) => window.__ev.push(['close', e.detail.id]));
  });
  const res = { engine, mode, hasCommand: hasCmd, rows: [] };
  const wait = () => page.waitForTimeout(450);
  const state = (id) => page.evaluate((i) => {
    const d = document.getElementById(i);
    return { open: d.open, modal: d.matches(':modal'), focusInside: d.contains(document.activeElement), active: document.activeElement.tagName + '#' + (document.activeElement.id || '') };
  }, id);
  const evs = () => page.evaluate(() => { const e = window.__ev; window.__ev = []; return e.map((x) => x.join(':')).join(','); });

  for (const n of [1, 2, 3, 4]) {
    const id = `qa-od-${n}`;
    const btn = page.locator(`button[command="show-modal"][commandfor="${id}"]`);
    const row = { id };
    await btn.click(); await wait();
    row.click_open = await state(id); row.ev_open = await evs();
    await page.keyboard.press('Escape'); await wait();
    row.esc = await state(id); row.ev_esc = await evs();
    row.focusAfterEsc = await page.evaluate(() => document.activeElement.getAttribute('commandfor'));
    // keyboard open
    await btn.focus(); await page.keyboard.press('Enter'); await wait();
    row.enter_open = (await state(id)).open; row.ev_enter = await evs();
    await page.locator(`#${id} .overlay-dialog__close`).click(); await wait();
    row.closeBtn = (await state(id)).open; row.ev_closeBtn = await evs();
    row.focusAfterBtn = await page.evaluate(() => document.activeElement.getAttribute('commandfor'));
    await btn.focus(); await page.keyboard.press('Space'); await wait();
    row.space_open = (await state(id)).open; await evs();
    // click inside panel: stays open
    await page.locator(`#${id} .overlay-dialog__title`).click(); await wait();
    row.afterPanelClick = (await state(id)).open;
    // drag from body text to backdrop: stays open
    const pb = await page.locator(`#${id} .overlay-dialog__panel`).boundingBox();
    const bx = pb.x > 40 ? 10 : pb.x + pb.width + 10 < 1430 ? pb.x + pb.width + 10 : 10;
    const by = 450;
    await page.mouse.move(pb.x + 20, pb.y + pb.height / 2); await page.mouse.down();
    await page.mouse.move(bx, by, { steps: 5 }); await page.mouse.up(); await wait();
    row.afterDrag = (await state(id)).open; await evs();
    // backdrop click
    await page.mouse.click(bx, by); await wait();
    row.backdropClosed = !(await state(id)).open; row.ev_backdrop = await evs();
    res.rows.push(row);
  }
  // N4: replace section HTML then open/close
  await page.evaluate(() => { const s = document.querySelector('.shopify-section:has(dialog[data-overlay-dialog])'); s.outerHTML = s.outerHTML; });
  await page.locator('button[command="show-modal"][commandfor="qa-od-6"]').click(); await wait();
  res.afterReplace = { st: await state('qa-od-6'), ev: await evs() };
  await page.keyboard.press('Escape'); await wait();
  res.afterReplaceClose = { st: await state('qa-od-6'), ev: await evs() };
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
