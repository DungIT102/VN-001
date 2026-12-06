// localization-t04-deco.cjs: PRD-06 AC-T04-A1 (1.4.1) gach chan dong aria-current vs hover dong khac, + cat ky hieu tien te.
// Chay: STORE_PASSWORD=.. MSYS_NO_PATHCONV=1 node qa/localization-t04-deco.cjs <outDir> [path]
// Moi che do (normal|forced) x viewport (1440|375|320): mo dialog, do thickness 2 dong (hover dong khac), anh phong to vung gach chan, scrollWidth/clientWidth + rect tien te, axe dialog.
const fs = require('fs'), pth = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [outDir, path = '/'] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]', DLG = 'dialog.localization-dialog[open]';
(async () => {
  const res = {};
  for (const mode of ['normal', 'forced']) for (const vw of [1440, 375, 320]) {
    const key = mode + '-' + vw; const k = res[key] = {};
    const o = await openPreview({ path, viewport: { width: vw, height: 900 }, contextOptions: { forcedColors: mode === 'forced' ? 'active' : 'none', isMobile: vw < 500 } });
    const p = o.page;
    await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
    k.forced = await p.evaluate(() => matchMedia('(forced-colors: active)').matches);
    let tg;
    if (vw >= 768) tg = '.localization-form__trigger--header .localization-form__toggle';
    else { await p.locator('.site-header__menu').first().click(); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900); tg = D + ' .localization-form__toggle'; }
    await p.locator(tg).first().click(); await p.waitForTimeout(800);
    k.dlgOpen = await p.locator(DLG).count(); if (!k.dlgOpen) { await o.browser.close(); continue; }
    const cur = DLG + ' .localization-form__option[aria-current="true"]';
    const non = DLG + ' .localization-form__option:not([aria-current="true"])';
    const m = sel => p.locator(sel).first().evaluate(e => { const c = getComputedStyle(e); return { text: e.textContent.trim(), line: c.textDecorationLine, thick: c.textDecorationThickness, color: c.textDecorationColor }; });
    await p.locator(cur).first().scrollIntoViewIfNeeded();
    await p.locator(non).first().hover(); await p.waitForTimeout(250);
    k.cur = await m(cur + ' .localization-form__option-name');
    k.hoverOther = await m(non + ' .localization-form__option-name');
    k.diffPx = parseFloat(k.cur.thick) - parseFloat(k.hoverOther.thick);
    // anh phong to: ca hai dong trong cung khung (neu cung viewport), device scale 3 qua clip
    const bb = async s => p.locator(s).first().boundingBox();
    const a = await bb(cur + ' .localization-form__option-name'), b = await bb(non + ' .localization-form__option-name');
    const x = Math.max(0, Math.min(a.x, b.x) - 8), y = Math.max(0, Math.min(a.y, b.y) - 6);
    const w = Math.min(vw - x, 260), h = Math.max(a.y + a.height, b.y + b.height) - y + 6;
    if (Math.abs(a.y - b.y) < 400) await p.screenshot({ path: pth.join(outDir, key + '-underline.png'), clip: { x, y, width: w, height: Math.min(h, 400) } }).catch(e => k.shotErr = String(e).slice(0, 80));
    await p.locator(cur).first().screenshot({ path: pth.join(outDir, key + '-cur.png') }).catch(() => {});
    await p.screenshot({ path: pth.join(outDir, key + '-dialog-hover.png') }).catch(() => {});
    // currency clip
    k.currency = await p.locator(DLG + ' .localization-form__option').evaluateAll(rows => {
      const out = []; let clipped = 0;
      for (const r of rows) {
        const c = r.querySelector('.localization-form__option-currency'); if (!c) continue;
        const rr = r.getBoundingClientRect(), cr = c.getBoundingClientRect();
        const sw = c.scrollWidth > c.clientWidth, outside = cr.right > rr.right + 0.5 || cr.left < rr.left - 0.5;
        // cat boi tien nhan (overflow hidden/clip) bat ky
        let anc = c.parentElement, clipAnc = false; const range = document.createRange(); range.selectNodeContents(c); const tr = range.getBoundingClientRect();
        while (anc) { const cs = getComputedStyle(anc); if (cs.overflowX !== 'visible') { const ar = anc.getBoundingClientRect(); if (tr.right > ar.right + 0.5 || tr.left < ar.left - 0.5) clipAnc = anc.className || anc.tagName; } anc = anc.parentElement; }
        const bad = sw || outside || clipAnc; if (bad) clipped++;
        if (out.length < 3 || bad) out.push({ text: c.textContent.trim(), sw, cw: c.clientWidth, scw: c.scrollWidth, outside, clipAnc, textRight: Math.round(tr.right), rowRight: Math.round(rr.right) });
      }
      return { rows: rows.length, clipped, sample: out.slice(0, 8) };
    });
    // dialog scroller overflow
    k.dlgOverflow = await p.locator(DLG).evaluate(d => ({ sw: d.scrollWidth, cw: d.clientWidth }));
    await p.locator(DLG + ' .localization-form__option-currency').first().scrollIntoViewIfNeeded();
    await p.screenshot({ path: pth.join(outDir, key + '-currency.png') }).catch(() => {});
    k.axeDialog = (await new AxeBuilder({ page: p }).withTags(TAGS).include(DLG).analyze()).violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length }));
    await o.browser.close();
  }
  fs.writeFileSync(pth.join(outDir, 'deco.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
