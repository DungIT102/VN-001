/**
 * menu-drawer-t03.cjs — PRD-05b Task.03 (menu-drawer.js drill-down).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t03.cjs <engine> <mode> [path] [width]
 * mode: n1n2 (drill-down, Back, Esc, mở lại; click/Enter/Space) | n3 (JS ném lỗi -> accordion còn) |
 *       n4 (chromium: thay section header qua Section Rendering API x5 + CDP đếm listener) |
 *       p1 (đếm script, request menu-drawer.js) | axe (cấp 1 + cấp con, wcag2a/2aa/21aa/22aa/best-practice)
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [engine = 'chromium', mode = 'n1n2', path = '/?view=qa-menu-drawer', width = '1440'] = process.argv.slice(2);
  const reqs = [];
  const consoleErrs = [];
  const { browser, context, page } = await (async () => {
    const r = await openPreview({ path, browserName: engine, viewport: { width: +width, height: +width < 500 ? 812 : 900 } });
    return r;
  })();
  page.on('request', (r) => reqs.push(r.url()));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleErrs.push(m.text()); });
  page.on('pageerror', (e) => consoleErrs.push('pageerror ' + e.message));
  if (mode === 'n3') {
    await page.route('**/menu-drawer.js*', async (route) => {
      const res = await route.fetch();
      let body = await res.text();
      body = body.replace('connectedCallback()', 'connectedCallback(){throw new Error("qa-boom")}qaOrig()');
      await route.fulfill({ response: res, body });
    });
  }
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"]').forEach((e) => e.remove()));
  const out = { engine, mode, width: +width };
  const dlg = page.locator('dialog[id^="MenuDrawer-"]').first();
  const menuBtn = page.locator('.site-header__menu').first();
  const open = async () => { await menuBtn.click(); await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open); };
  const st = () => page.evaluate(() => {
    const d = document.querySelector('dialog[id^="MenuDrawer-"]');
    const md = d.querySelector('menu-drawer');
    const a = document.activeElement;
    const vis = [...md.children].filter((c) => !c.hidden && (c.matches('.menu-drawer__panel,.menu-drawer__nav,.menu-drawer__secondary,.menu-drawer__account')));
    return {
      open: d.open, level: md.dataset.level, dir: md.dataset.direction, enh: md.hasAttribute('data-enhanced'),
      visible: vis.map((v) => v.className.split(' ')[0] + (v.id ? '#' + v.id : '')),
      focus: a ? (a.tagName + '.' + (a.className || '').split(' ')[0] + (a.classList.contains('menu-drawer__panel-title') ? '[' + a.textContent.trim() + ']' : (a.getAttribute('aria-controls') ? '->' + a.getAttribute('aria-controls') : ''))) : null,
      focusInHidden: !!(a && a.closest('[hidden]')),
    };
  });

  if (mode === 'p1') {
    out.scripts = await page.evaluate(() => [...document.querySelectorAll('script[src*="menu-drawer.js"]')].map((s) => ({ defer: s.defer, src: s.src.split('?')[0] })));
    out.reqMenuJs = reqs.filter((u) => u.includes('menu-drawer.js')).length;
    out.enhanced = await dlg.locator('menu-drawer[data-enhanced]').count();
    out.dialogs = await page.locator('dialog[id^="MenuDrawer-"]').count();
  }

  if (mode === 'n3') {
    await open();
    out.state = await st();
    out.enhancedCount = await page.locator('[data-enhanced]').count();
    out.rawHtml = await page.evaluate(() => document.querySelector('menu-drawer').outerHTML.slice(0, 700)); out.details = await dlg.locator('details.menu-drawer__details').count();
    console.log(JSON.stringify(out)); const d1 = dlg.locator('details.menu-drawer__details > summary').first();
    await d1.click();
    out.openAfterClick = await dlg.locator('details.menu-drawer__details').first().evaluate((d) => d.open);
    await d1.click();
    out.openAfterClick2 = await dlg.locator('details.menu-drawer__details').first().evaluate((d) => d.open);
    out.errors = consoleErrs.slice(0, 5);
  }

  if (mode === 'n1n2') {
    const log = [];
    const ok = (name, cond, extra) => log.push({ name, ok: !!cond, ...(extra ? { extra } : {}) });
    await open();
    const s0 = await st();
    ok('enhanced', s0.enh && s0.level === '0', s0);
    // trigger: click | Enter | Space
    for (const how of ['click', 'Enter', 'Space']) {
      const L1 = dlg.locator('menu-drawer > .menu-drawer__nav button.menu-drawer__open').first();
      const id1 = await L1.getAttribute('aria-controls');
      if (how === 'click') await L1.click(); else { await L1.focus(); await page.keyboard.press(how === 'Space' ? 'Space' : 'Enter'); }
      const a = await st();
      ok(`${how}:L1 open`, a.level === '1' && a.visible.length === 1 && a.visible[0].endsWith('#' + id1) && a.focus.startsWith('H3.') && a.open, a);
      ok(`${how}:L1 expanded`, (await L1.getAttribute('aria-expanded')) === 'true');
      // Tab không lọt vào view ẩn
      const hid = [];
      for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); const s = await st(); if (s.focusInHidden) hid.push(s.focus); }
      ok(`${how}:Tab not in hidden`, hid.length === 0, hid);
      // L2
      const L2 = dlg.locator(`#${id1} button.menu-drawer__open`).first();
      const id2 = await L2.getAttribute('aria-controls');
      if (how === 'click') await L2.click(); else { await L2.focus(); await page.keyboard.press(how); }
      const b = await st();
      ok(`${how}:L2 open`, b.level === '2' && b.visible.length === 1 && b.visible[0].endsWith('#' + id2) && b.focus.startsWith('H3.') && b.open, b);
      // Back L2 -> L1
      const bk2 = dlg.locator(`#${id2} .menu-drawer__back`);
      if (how === 'click') await bk2.click(); else { await bk2.focus(); await page.keyboard.press(how); }
      const c = await st();
      ok(`${how}:Back->L1`, c.level === '1' && c.visible[0].endsWith('#' + id1) && c.focus.startsWith('BUTTON.') && c.focus.endsWith('->' + id2) && (await L2.getAttribute('aria-expanded')) === 'false', c);
      const bk1 = dlg.locator(`#${id1} .menu-drawer__back`);
      if (how === 'click') await bk1.click(); else { await bk1.focus(); await page.keyboard.press(how); }
      const d = await st();
      ok(`${how}:Back->root`, d.level === '0' && d.focus.startsWith('BUTTON.') && d.focus.endsWith('->' + id1) && d.visible.some((v) => v.startsWith('menu-drawer__nav')), d);
    }
    // N2 Esc
    const L1 = dlg.locator('menu-drawer > .menu-drawer__nav button.menu-drawer__open').first();
    const id1 = await L1.getAttribute('aria-controls');
    await L1.click();
    const L2 = dlg.locator(`#${id1} button.menu-drawer__open`).first();
    await L2.click();
    await page.waitForTimeout(+process.env.ESC_GAP || 150); await page.keyboard.press('Escape');
    let s = await st();
    ok('Esc L2->L1, dialog open', s.level === '1' && s.open, s);
    await page.waitForTimeout(+process.env.ESC_GAP || 150); await page.keyboard.press('Escape');
    s = await st();
    ok('Esc L1->root, dialog open', s.level === '0' && s.open, s);
    await page.waitForTimeout(+process.env.ESC_GAP || 150); await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog[id^="MenuDrawer-"]').open);
    await page.waitForFunction(() => document.activeElement && document.activeElement.classList.contains('site-header__menu'), null, { timeout: 3000 }).catch(() => {});
    s = await st();
    ok('Esc root closes, focus Menu btn', !s.open && s.focus.includes('site-header__menu'), s);
    // đóng ở cấp con rồi mở lại
    await open();
    await L1.click(); await L2.click();
    await page.evaluate(() => document.querySelector('dialog[id^="MenuDrawer-"]').close());
    await page.waitForFunction(() => !document.querySelector('dialog[id^="MenuDrawer-"]').open);
    await open();
    s = await st();
    ok('reopen after close at L3 -> level 0', s.level === '0' && s.visible.some((v) => v.startsWith('menu-drawer__nav')) && !s.visible.some((v) => v.startsWith('menu-drawer__panel')), s);
    out.results = log.map((l) => (l.ok ? 'OK   ' : 'FAIL ') + l.name + (l.ok ? '' : ' ' + JSON.stringify(l.extra)));
    out.fails = log.filter((l) => !l.ok).length;
    out.errors = consoleErrs.slice(0, 5);
  }

  if (mode === 'n4') {
    const cdp = await context.newCDPSession(page);
    const headerId = await page.evaluate(() => document.querySelector('dialog[id^="MenuDrawer-"]').id.replace('MenuDrawer-', ''));
    const sectionSel = '#shopify-section-' + headerId;
    out.headerId = headerId;
    const countOn = async (selector) => {
      const { result } = await cdp.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})`, objectGroup: 'g' });
      if (!result.objectId) return null;
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
      return listeners.filter((l) => !l.useCapture || true).map((l) => l.type).sort().join(',');
    };
    out.initial = { dialog: await countOn('dialog[id^="MenuDrawer-"]'), el: await countOn('menu-drawer') };
    // giữ tham chiếu node cũ để đếm sau khi thay
    await page.evaluate(() => { window.__oldDialog = document.querySelector('dialog[id^="MenuDrawer-"]'); window.__oldEl = document.querySelector('menu-drawer'); });
    const rounds = [];
    for (let i = 0; i < 5; i++) {
      await page.evaluate(async ({ headerId, sectionSel }) => {
        const r = await fetch(`${window.Shopify.routes.root}?sections=${headerId}`);
        const j = await r.json();
        const tmp = document.createElement('div');
        tmp.innerHTML = j[headerId];
        const nw = tmp.firstElementChild;
        document.querySelector(sectionSel).replaceWith(nw);
      }, { headerId, sectionSel });
      await page.waitForFunction(() => document.querySelector('menu-drawer[data-enhanced]'));
      const cdpCounts = await (async () => {
        const { result: r1 } = await cdp.send('Runtime.evaluate', { expression: 'window.__oldDialog', objectGroup: 'g' });
        const { result: r2 } = await cdp.send('Runtime.evaluate', { expression: 'window.__oldEl', objectGroup: 'g' });
        const l1 = (await cdp.send('DOMDebugger.getEventListeners', { objectId: r1.objectId })).listeners.map((l) => l.type);
        const l2 = (await cdp.send('DOMDebugger.getEventListeners', { objectId: r2.objectId })).listeners.map((l) => l.type);
        return { oldDialog: l1, oldEl: l2 };
      })();
      rounds.push({ i, ...cdpCounts, dialogs: await page.locator('dialog[id^="MenuDrawer-"]').count(), els: await page.locator('menu-drawer').count() });
      await page.evaluate(() => { window.__oldDialog = document.querySelector('dialog[id^="MenuDrawer-"]'); window.__oldEl = document.querySelector('menu-drawer'); });
    }
    out.rounds = rounds;
    // listener nhân đôi? so sánh nguyên mới vs ban đầu
    out.final = { dialog: await countOn('dialog[id^="MenuDrawer-"]'), el: await countOn('menu-drawer') };
    // bản mới drill-down được
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"]').forEach((e) => e.remove()));
    await open();
    const L1 = dlg.locator('menu-drawer > .menu-drawer__nav button.menu-drawer__open').first();
    await L1.click();
    out.afterReplaceL1 = await st();
    await page.waitForTimeout(+process.env.ESC_GAP || 150); await page.keyboard.press('Escape');
    out.afterReplaceEsc = await st();
    out.errors = consoleErrs.slice(0, 5);
    // 2 instance
    out.instances = 'xem ghi chú: cần section qa-* thứ hai; kiểm tồn tại ' + await page.evaluate(() => document.querySelectorAll('menu-drawer').length);
  }

  if (mode === 'axe') {
    const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
    await open();
    await page.mouse.move(2, 2);
    const run = async (label) => {
      const r = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      out[label] = r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 2).map((n) => n.target.join(' ')) }));
    };
    await run('axeL1');
    const L1 = dlg.locator('menu-drawer > .menu-drawer__nav button.menu-drawer__open').first();
    const id1 = await L1.getAttribute('aria-controls');
    await L1.click(); await page.mouse.move(2, 2);
    await run('axeL2');
    await dlg.locator(`#${id1} button.menu-drawer__open`).first().click(); await page.mouse.move(2, 2);
    await run('axeL3');
    out.errors = consoleErrs.slice(0, 5);
  }

  out.requests4xx = 'n/a';
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', String(e.stack).slice(0, 400)); process.exit(1); });
