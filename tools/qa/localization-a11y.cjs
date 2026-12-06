/**
 * localization-a11y.cjs — PRD-06 AC-T01-A1/A2: cây AX nút bộ chọn, dialog (tên, danh sách, aria-current),
 * id trùng, axe (cụm + dialog), Tab/Esc/focus trả về (header 1440; drawer 375 lồng dialog).
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-a11y.cjs <outFile.json> [chromium|firefox|webkit] ["/?view=qa-localization"]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];

const desc = () => { const a = document.activeElement; if (!a) return 'null'; return a.tagName.toLowerCase() + (a.className ? '.' + String(a.className).split(' ')[0] : '') + ' "' + (a.getAttribute('aria-label') || a.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)) + '"' + (a.closest('dialog[open]') ? ' [in:' + a.closest('dialog[open]').id + ']' : ''); };

async function axeRun(page, include) {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include); else for (const e of EXC) b = b.exclude(e);
  const r = await b.analyze();
  return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) }));
}

async function axName(page, selector) {
  // tên truy cập qua CDP (chromium) hoặc null
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Accessibility.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
    const n = nodes[0];
    return { role: n.role?.value, name: n.name?.value, props: (n.properties || []).map(p => p.name + '=' + JSON.stringify(p.value.value)) };
  } catch (e) { return { err: e.message }; }
}

(async () => {
  const out = process.argv[2];
  const eng = process.argv[3] || 'chromium';
  const url = process.argv[4] || '/?view=qa-localization';
  const R = { engine: eng };
  const clean = p => p.evaluate(() => document.querySelectorAll('[id*=cookie],[class*=cookie],#shopify-pc__banner').forEach(e => e.remove())).catch(() => {});

  // ---- Header 1440
  {
    const { browser, page, status } = await openPreview({ path: url, browserName: eng, viewport: { width: 1440, height: 900 } });
    await clean(page);
    const H = { status };
    H.dupIds = await page.evaluate(() => { const c = {}; document.querySelectorAll('[id]').forEach(e => c[e.id] = (c[e.id] || 0) + 1); return Object.entries(c).filter(([, n]) => n > 1); });
    H.dialogs = await page.evaluate(() => [...document.querySelectorAll('dialog')].map(d => d.id + (d.closest('site-header') ? ' [IN site-header]' : '') + (d.parentElement.closest('dialog') ? ' [IN dialog]' : '')));
    const btn = page.locator('site-header .localization-form__toggle').first();
    H.btnCount = await page.locator('.localization-form__toggle').count();
    H.btnAttrs = await btn.evaluate(b => ({ haspopup: b.getAttribute('aria-haspopup'), command: b.getAttribute('command'), commandfor: b.getAttribute('commandfor'), flagAlt: [...b.querySelectorAll('img')].map(i => i.getAttribute('alt')), inAriaHidden: !!b.querySelector('[aria-hidden=true]') }));
    H.btnSnapshot = await btn.ariaSnapshot();
    await btn.focus();
    H.btnAX = eng === 'chromium' ? await axName(page, 'site-header .localization-form__toggle') : 'n/a (non-chromium)';
    H.axeCluster = await axeRun(page, '.site-header__icons');
    H.axePageClosed = await axeRun(page);
    await btn.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(700);
    const dlg = page.locator('dialog[open]');
    H.openCount = await dlg.count();
    H.dialog = await dlg.first().evaluate(d => ({ id: d.id, modal: d.matches(':modal'), labelledby: d.getAttribute('aria-labelledby'), label: d.getAttribute('aria-label'), title: (document.getElementById(d.getAttribute('aria-labelledby') || '') || {}).textContent?.trim() }));
    H.focusAfterOpen = await page.evaluate(desc);
    H.dialogSnapshot = await dlg.first().ariaSnapshot();
    H.optionAttrs = await dlg.first().evaluate(d => [...d.querySelectorAll('.localization-form__option')].map(b => ({ name: b.textContent.trim().replace(/\s+/g, ' '), current: b.getAttribute('aria-current'), imgAlt: [...b.querySelectorAll('img')].map(i => i.getAttribute('alt')) })));
    H.optCount = H.optionAttrs.length;
    H.axeDialog = await axeRun(page, 'dialog[open]');
    H.axePageOpen = await axeRun(page);
    const tabs = [];
    for (let i = 0; i < Math.min(H.optCount + 4, 40); i++) { await page.keyboard.press('Tab'); tabs.push(await page.evaluate(desc)); }
    H.tabs = tabs;
    H.tabOutside = tabs.filter(t => !t.includes('[in:'));
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    H.afterEsc = { openCount: await page.locator('dialog[open]').count(), focus: await page.evaluate(desc) };
    // lần 2 bằng chuột rồi Esc
    await btn.click(); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    H.afterClickEsc = { openCount: await page.locator('dialog[open]').count(), focus: await page.evaluate(desc) };
    R.header = H;
    await browser.close();
  }

  // ---- Drawer 375
  {
    const { browser, page } = await openPreview({ path: url, browserName: eng, viewport: { width: 375, height: 812 } });
    await clean(page);
    const D = {};
    const menu = page.locator('.site-header__menu').first();
    await menu.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(700);
    D.drawerOpen = await page.locator('dialog[open]').count();
    D.focusAfterMenu = await page.evaluate(desc);
    const dbtn = page.locator('menu-drawer .localization-form__toggle').first();
    D.drawerBtnCount = await dbtn.count();
    D.drawerBtnAttrs = await dbtn.evaluate(b => ({ haspopup: b.getAttribute('aria-haspopup'), commandfor: b.getAttribute('commandfor'), flagAlt: [...b.querySelectorAll('img')].map(i => i.getAttribute('alt')) }));
    D.drawerBtnSnapshot = await dbtn.ariaSnapshot();
    D.drawerBtnAX = eng === 'chromium' ? await axName(page, 'menu-drawer .localization-form__toggle') : 'n/a';
    D.axeDrawerOpen = await axeRun(page, 'dialog[open]');
    await dbtn.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(700);
    D.afterOpenLoc = { open: await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className)), focus: await page.evaluate(desc) };
    D.topModalIsLoc = await page.evaluate(() => { const d = document.querySelector('dialog.localization-dialog[open]'); return d ? d.matches(':modal') : null; });
    D.axeLocNested = await axeRun(page, 'dialog.localization-dialog[open]');
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    D.esc1 = { open: await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className)), focus: await page.evaluate(desc) };
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    D.esc2 = { open: await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className)), focus: await page.evaluate(desc) };
    R.drawer = D;
    await browser.close();
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 2));
  console.log(JSON.stringify(R, null, 2));
})().catch(e => { console.error(e.stack); process.exit(1); });
