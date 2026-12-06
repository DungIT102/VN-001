/**
 * overlay-dialog-t03.cjs — Task.03 functional QA (AC-T03-N1..N4), all dialogs qa-od-1..6.
 * Run from tools/:
 *   STORE_PASSWORD=... node qa/overlay-dialog-t03.cjs "/?view=qa-overlay-dialog" [chromium|firefox|webkit] [native|fallback|strict] [ids csv] [touch]
 * Modes: native = as shipped; fallback = delete HTMLButtonElement.prototype.command (native activation may still run);
 *        strict = fallback + window capture click listener that preventDefault()s [command] buttons so ONLY the JS path can open/close.
 * Output: JSON (rows per dialog, N4 block, console errors split theme/third-party).
 */
const { openPreview, STORE } = require('./preview.cjs');

(async () => {
  const [path = '/?view=qa-overlay-dialog', engine = 'chromium', mode = 'native', idsCsv = 'qa-od-1,qa-od-2,qa-od-3,qa-od-4,qa-od-5,qa-od-6', touch] = process.argv.slice(2);
  const ids = idsCsv.split(',');
  const { browser, context, page } = await openPreview({
    path, browserName: engine, viewport: touch ? { width: 390, height: 800 } : { width: 1440, height: 900 },
    contextOptions: touch ? { hasTouch: true, isMobile: engine !== 'firefox' } : {},
  });
  if (mode !== 'native') {
    await context.addInitScript(({ strict, noToggle }) => {
      delete HTMLButtonElement.prototype.command;
      if (noToggle) window.addEventListener('toggle', (e) => e.stopImmediatePropagation(), true);
      if (strict) window.addEventListener('click', (e) => {
        const b = e.target instanceof Element && e.target.closest('button[command]');
        if (b) e.preventDefault();
      }, true);
    }, { strict: mode === 'strict', noToggle: !!process.env.NOTOGGLE });
  }
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push({ t: m.type(), text: m.text(), url: m.location().url }); });
  page.on('pageerror', (e) => errors.push({ t: 'pageerror', text: String(e), url: '' }));
  const failed = [];
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
  await page.reload({ waitUntil: 'load' });
  const hasCommand = await page.evaluate(() => 'command' in HTMLButtonElement.prototype);
  const protoDeleted = await page.evaluate(() => !Object.getOwnPropertyDescriptor(HTMLButtonElement.prototype, 'command') && !('command' in document.createElement('button')));
  await page.evaluate(() => {
    window.__ev = [];
    document.addEventListener('overlay:open', (e) => window.__ev.push(`open:${e.detail.id}:${e.bubbles}:${e.target.id === e.detail.id}`));
    document.addEventListener('overlay:close', (e) => window.__ev.push(`close:${e.detail.id}:${e.bubbles}:${e.target.id === e.detail.id}`));
  });
  const res = { engine, mode, touch: !!touch, hasCommand, protoDeleted, rows: [] };
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))));
  const st = (id) => page.evaluate((i) => {
    const d = document.getElementById(i);
    return { open: d.open, modal: d.matches(':modal'), inside: d.contains(document.activeElement) };
  }, id);
  const evs = () => page.evaluate(() => { const e = window.__ev; window.__ev = []; return e.join(','); });
  const focusOpener = (id) => page.evaluate((i) => document.activeElement && document.activeElement.getAttribute('commandfor') === i, id);
  const focusOnBody = () => page.evaluate(() => document.activeElement === document.body ? 'body' : document.activeElement.tagName);
  const backdropPoint = (id) => page.evaluate((i) => {
    const d = document.getElementById(i);
    const w = innerWidth, h = innerHeight;
    for (const [x, y] of [[w - 8, h / 2], [8, h / 2], [8, 8], [w - 8, 8], [w / 2, 8], [w / 2, h - 8]]) if (document.elementFromPoint(x, y) === d) return [x, y];
    return null;
  }, id);

  for (const id of ids) {
    const btn = page.locator(`button[command="show-modal"][commandfor="${id}"]`).first();
    const row = { id };
    await btn.scrollIntoViewIfNeeded();
    // 1 click open
    await (touch ? btn.tap() : btn.click()); await settle();
    row.click_open = await st(id); row.ev_open = await evs();
    // N2 click inside panel (center) stays open
    const pb = await page.locator(`#${id} .overlay-dialog__panel`).boundingBox();
    await page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2); await settle();
    row.panelClick_open = (await st(id)).open; row.ev_panelClick = await evs();
    // N2 drag select from body text to backdrop
    const bp = await backdropPoint(id); row.backdropPoint = bp;
    if (bp) {
      const textPt = await page.evaluate((i) => {
        const body = document.querySelector(`#${i} .overlay-dialog__body`) || document.querySelector(`#${i} .overlay-dialog__panel`);
        const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        let n; while ((n = w.nextNode())) { if (n.textContent.trim().length > 5) { const r = document.createRange(); r.setStart(n, 0); r.setEnd(n, Math.min(5, n.length)); const b = r.getBoundingClientRect(); if (b.width && b.top >= 0 && b.bottom <= innerHeight) return [b.left + 2, b.top + b.height / 2, n.textContent.trim().slice(0, 12)]; } }
        return null;
      }, id);
      row.dragStart = textPt;
      const [sx, sy] = textPt || [pb.x + pb.width / 2, pb.y + pb.height / 2];
      await page.mouse.move(sx, sy); await page.mouse.down();
      await page.mouse.move((sx + bp[0]) / 2, (sy + bp[1]) / 2, { steps: 4 });
      await page.mouse.move(bp[0], bp[1], { steps: 4 }); await page.mouse.up(); await settle();
      row.afterDrag_open = (await st(id)).open; row.ev_drag = await evs();
      row.selection = await page.evaluate(() => getSelection().toString().length);
      // Backdrop click closes
      await page.mouse.click(bp[0], bp[1]); await settle();
      row.backdrop_closed = !(await st(id)).open; row.ev_backdrop = await evs();
    }
    // Esc path
    if ((await st(id)).open) { row.backdrop_na = true; await page.keyboard.press("Escape"); await settle(); await evs(); }
    { await btn.focus(); await page.keyboard.press('Enter'); await settle(); row.enter_state = await st(id); row.enter_ev = await evs(); }
    await page.keyboard.press('Escape'); await settle();
    row.esc_closed = !(await st(id)).open; row.ev_esc = await evs();
    row.focus_after_esc_kbd = await focusOpener(id) ? 'opener' : await focusOnBody();
    // Space open (keyboard) then close button via keyboard
    await btn.focus(); await page.keyboard.press('Space'); await settle();
    row.space_state = await st(id); row.space_ev = await evs();
    await page.locator(`#${id} .overlay-dialog__close`).focus(); await page.keyboard.press('Enter'); await settle();
    row.closeBtn_kbd_closed = !(await st(id)).open; row.ev_closeBtn = await evs();
    row.focus_after_closeBtn_kbd = await focusOpener(id) ? 'opener' : await focusOnBody();
    // Mouse open + mouse close button (WebKit native recorded separately)
    await (touch ? btn.tap() : btn.click()); await settle(); await evs();
    await page.locator(`#${id} .overlay-dialog__close`).click(); await settle();
    row.closeBtn_mouse_closed = !(await st(id)).open; row.ev_closeBtn_mouse = await evs();
    row.focus_after_closeBtn_mouse = await focusOpener(id) ? 'opener' : await focusOnBody();
    // Enter open then backdrop close focus
    res.rows.push(row);
  }

  // N4
  const n4 = {};
  const [a, b] = [ids.includes('qa-od-1') ? 'qa-od-1' : ids[0], ids.includes('qa-od-6') ? 'qa-od-6' : ids[ids.length - 1]];
  const open = async (id) => { await page.locator(`button[command="show-modal"][commandfor="${id}"]`).first().click(); await settle(); };
  await open(a); n4.openA = [(await st(a)).open, (await st(b)).open, await evs()];
  await page.keyboard.press('Escape'); await settle(); await evs();
  await open(b); n4.openB = [(await st(a)).open, (await st(b)).open, await evs()];
  await page.keyboard.press('Escape'); await settle(); n4.closeB = [(await st(b)).open, await evs()];
  n4.uniqueIds = await page.evaluate(() => { const i = [...document.querySelectorAll('[id]')].map((e) => e.id); return i.length === new Set(i).size; });
  n4.commandforTargetsExist = await page.evaluate(() => [...document.querySelectorAll('[commandfor]')].every((b) => document.getElementById(b.getAttribute('commandfor'))));
  if (engine === 'chromium') {
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOMDebugger.enable').catch(() => {});
    const count = async () => {
      const out = {};
      for (const [name, expr] of [['document', 'document'], ['window', 'window'], ['body', 'document.body']]) {
        const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
        const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
        out[name] = listeners.length; out[name + 'Types'] = listeners.map((l) => l.type + (l.useCapture ? '(c)' : '')).sort().join(',');
      }
      return out;
    };
    n4.listenersBefore = await count();
    for (let k = 0; k < 3; k++) {
      await page.evaluate(() => document.querySelectorAll('.shopify-section:has(dialog[data-overlay-dialog])').forEach((s) => { s.outerHTML = s.outerHTML; }));
    }
    n4.listenersAfter3Swaps = await count();
  } else {
    await page.evaluate(() => document.querySelectorAll('.shopify-section:has(dialog[data-overlay-dialog])').forEach((s) => { s.outerHTML = s.outerHTML; }));
  }
  // second layer of swap: section unload/load events + clone-replace via a fetched section HTML
  await page.evaluate(() => document.querySelectorAll('.shopify-section:has(dialog[data-overlay-dialog])').forEach((s) => {
    s.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
    const t = document.createElement('template'); t.innerHTML = s.outerHTML; s.replaceWith(t.content.firstElementChild);
    document.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
  }));
  n4.afterSwap = {};
  for (const id of ids) {
    await open(id);
    const s1 = await st(id); const e1 = await evs();
    await page.keyboard.press('Escape'); await settle();
    n4.afterSwap[id] = { open: s1.open, inside: s1.inside, ev_open: e1, closed: !(await st(id)).open, ev_close: await evs() };
    // backdrop after swap
    await open(id); const bp = await backdropPoint(id);
    if (bp) { await page.mouse.click(bp[0], bp[1]); await settle(); n4.afterSwap[id].backdrop_closed = !(await st(id)).open; n4.afterSwap[id].ev_backdrop = await evs(); }
  }
  res.n4 = n4;
  const one = (e, t, id) => e === `${t}:${id}:true:true`;
  res.verdict = res.rows.map((r) => {
    const id = r.id; const f = [];
    if (!(r.click_open.open && r.click_open.modal && r.click_open.inside && one(r.ev_open, "open", id))) f.push("click_open");
    if (!(r.enter_state.open && r.enter_state.inside && one(r.enter_ev, "open", id))) f.push("enter");
    if (!(r.space_state.open && r.space_state.inside && one(r.space_ev, "open", id))) f.push("space");
    if (!(r.esc_closed && one(r.ev_esc, "close", id))) f.push("esc");
    if (!(r.closeBtn_kbd_closed && one(r.ev_closeBtn, "close", id))) f.push("closeBtn_kbd");
    if (!(r.closeBtn_mouse_closed && one(r.ev_closeBtn_mouse, "close", id))) f.push("closeBtn_mouse");
    if (!r.backdrop_na && !(r.backdrop_closed && one(r.ev_backdrop, "close", id))) f.push("backdrop");
    if (!(r.panelClick_open && r.ev_panelClick === "" && (r.backdropPoint ? r.afterDrag_open && r.ev_drag === "" : true))) f.push("N2");
    if (r.focus_after_esc_kbd !== "opener") f.push("focus_esc:" + r.focus_after_esc_kbd);
    if (r.focus_after_closeBtn_kbd !== "opener") f.push("focus_closeBtn_kbd:" + r.focus_after_closeBtn_kbd);
    const m = r.focus_after_closeBtn_mouse !== "opener" ? " (mouse-focus:" + r.focus_after_closeBtn_mouse + ")" : "";
    const a = n4.afterSwap[id];
    if (!(a.open && a.inside && one(a.ev_open, "open", id) && a.closed && one(a.ev_close, "close", id) && a.backdrop_closed !== false)) f.push("N4swap");
    return id + ": " + (f.length ? "FAIL " + f.join(",") : "ok") + m;
  });
  const isTheme = (e) => e.url.startsWith(STORE) || e.url === '' ;
  res.errors = errors.filter((e) => e.url.includes('overlay-dialog') || e.t === 'pageerror' || /overlay|dialog/i.test(e.text));
  res.otherConsole = errors.filter((e) => !res.errors.includes(e)).map((e) => `${e.t} ${e.url.slice(0, 80)} ${e.text.slice(0, 100)}`);
  res.failedRequests = failed;
  console.log(JSON.stringify(process.env.FULL ? res : { engine, mode, touch: res.touch, hasCommand, protoDeleted, verdict: res.verdict, n4: { ...n4, afterSwap: undefined }, errors: res.errors, otherConsole: res.otherConsole, failedRequests: failed }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
