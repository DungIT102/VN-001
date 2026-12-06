/**
 * menu-drawer-t04.cjs — PRD-05 Task.04: N1 (summary click/Enter/Space đổi open, dialog vẫn mở).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04.cjs <chromium|firefox|webkit> [path]
 * Thêm mode=contrast: đo màu link secondary/account vs nền dialog ở scheme-1/2/3 (cần header-group có 2 nav đó).
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [engine = 'chromium', path = '/?view=qa-menu-drawer', mode = 'n1'] = process.argv.slice(2);
  const { browser, page } = await openPreview({ path, browserName: engine, viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"]').forEach((e) => e.remove()));
  const btn = page.locator('.site-header__menu').first();
  const dlg = page.locator('dialog[id^="MenuDrawer-"]').first();
  await btn.click();
  await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);

  if (mode === 'contrast') {
    const out = await page.evaluate(async () => {
      const d = document.querySelector('dialog[id^="MenuDrawer-"]');
      const parse = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
      const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const bg = (el) => { let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a === 1) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
      const orig = d.className;
      const res = { original: orig, counts: { secondary: d.querySelectorAll('.menu-drawer__secondary a').length, account: d.querySelectorAll('.menu-drawer__account a').length }, rows: [] };
      for (const n of [1, 2, 3]) {
        d.className = d.className.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (const sel of ['.menu-drawer__secondary a', '.menu-drawer__account a']) {
          const a = d.querySelector(sel);
          if (!a) { res.rows.push({ scheme: n, sel, missing: true }); continue; }
          const cs = getComputedStyle(a); const fg = parse(cs.color); const b = bg(a);
          const l1 = lum(fg), l2 = lum(b);
          res.rows.push({ scheme: n, sel, color: cs.color, bg: `rgb(${b.r},${b.g},${b.b})`, ratio: +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2) });
        }
      }
      return res;
    });
    console.log(JSON.stringify(out, null, 1));
    await browser.close();
    return;
  }

  const state = () => page.evaluate(() => {
    const d = document.querySelector('dialog[id^="MenuDrawer-"]');
    const ds = [...d.querySelectorAll('.menu-drawer__details')];
    return { dlg: d.open, opens: ds.map((x) => x.open) };
  });
  const lvl1 = dlg.locator('.menu-drawer__list > .menu-drawer__item > details > summary').first();
  const lvl2 = dlg.locator('details details > summary').first();
  const res = [];
  const snap = async (loc) => { try { return (await loc.ariaSnapshot()).split('\n')[0]; } catch (e) { return 'n/a'; } };
  for (const [name, loc, idx] of [['L1', lvl1, 0], ['L2', lvl2, 1]]) {
    for (const how of ['click', 'Enter', 'Space']) {
      if (name === 'L2' && !(await state()).opens[0]) { await lvl1.click(); }
      const before = (await state()).opens[idx];
      if (how === 'click') await loc.click(); else { await loc.focus(); await page.keyboard.press(how); }
      await page.waitForFunction(([i, b]) => document.querySelectorAll('dialog[id^="MenuDrawer-"] .menu-drawer__details')[i].open !== b, [idx, before]).catch(() => {});
      const s1 = await state();
      const snapA = await snap(loc);
      if (how === 'click') await loc.click(); else { await loc.focus(); await page.keyboard.press(how); }
      await page.waitForFunction(([i, b]) => document.querySelectorAll('dialog[id^="MenuDrawer-"] .menu-drawer__details')[i].open === b, [idx, before]).catch(() => {});
      const s2 = await state();
      res.push({ lvl: name, how, before, afterToggle: s1.opens[idx], afterBack: s2.opens[idx], dialogOpen: s1.dlg && s2.dlg, ok: s1.opens[idx] === !before && s2.opens[idx] === before && s1.dlg && s2.dlg, snapshot: snapA, ariaExpanded: await loc.getAttribute('aria-expanded') });
    }
  }
  console.log(JSON.stringify({ engine, res }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
