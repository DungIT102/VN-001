/**
 * search-drawer-t02-fidelity.cjs - PRD-09 T02-N1: do rect/computed drawer tim kiem 1440/375/320 (ket qua "a" chen tu /search/suggest).
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t02-fidelity.cjs <outDir>
 */
const fs = require('fs'); const path = require('path');
const { openPreview, STORE, safeRequest } = require('./preview.cjs');
const outDir = process.argv[2] || '.'; fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const { browser, context, page } = await openPreview({ path: '/', browserName: 'chromium' });
  const url = STORE + '/search/suggest?q=a&section_id=predictive-search&resources%5Btype%5D=product,collection,page&resources%5Blimit%5D=8&resources%5Blimit_scope%5D=each';
  const html = await (await safeRequest(context.request, 'get', url)).text();
  const out = {};
  for (const [w, h] of [[1440, 900], [375, 812], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((html) => {
      const d = document.querySelector('#SearchDrawer-Dialog');
      if (!d.open) d.showModal();
      const tmp = document.createElement('div'); tmp.innerHTML = html;
      const sec = tmp.querySelector('#shopify-section-predictive-search') || tmp;
      document.querySelector('#SearchDrawer-Results').innerHTML = sec.innerHTML;
    }, html);
    await page.waitForTimeout(800);
    out[w] = await page.evaluate(() => {
      const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
      const C = (el, ps) => { if (!el) return null; const s = getComputedStyle(el); const o = {}; ps.forEach((p) => { o[p] = s[p]; }); return o; };
      const dlg = document.querySelector('#SearchDrawer-Dialog');
      const q = (s) => dlg.querySelector(s);
      const panel = q('.overlay-dialog__panel') || dlg.firstElementChild;
      const cards = [...dlg.querySelectorAll('.search-result-card')];
      const tabs = [...dlg.querySelectorAll('.predictive-search__tab')];
      const res = q('#SearchDrawer-Results');
      const sel = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
      const grid = q('.predictive-search__grid');
      return {
        dlg: R(dlg), panel: R(panel), docScrollW: [document.documentElement.scrollWidth, innerWidth], panelScrollW: panel && [panel.scrollWidth, panel.clientWidth],
        form: R(q('.search-drawer__form')), icon: R(q('.search-drawer__icon')), input: R(q('.search-drawer__input')),
        inputC: C(q('.search-drawer__input'), ['fontSize', 'lineHeight', 'color', 'textTransform']),
        close: R(q('.overlay-dialog__close') || q('button')), results: R(res), tabs: tabs.map(R),
        tabSel: C(sel, ['fontSize', 'color', 'textDecorationLine', 'textDecorationThickness', 'textUnderlineOffset']),
        tabUnsel: C(tabs.find((t) => t !== sel), ['color']), tabsRow: R(q('.predictive-search__tabs')), grid: R(grid),
        gridC: C(grid, ['columnGap', 'rowGap', 'gridTemplateColumns']),
        cards: cards.slice(0, 4).map((c) => ({ card: R(c), media: R(c.querySelector('.search-result-card__media')), body: R(c.querySelector('.search-result-card__body')) })), nCards: cards.length,
        bodyC: C(q('.search-result-card__body'), ['backgroundColor', 'paddingLeft', 'paddingTop', 'borderRadius', 'boxShadow']),
        titleC: C(q('.search-result-card__title'), ['fontSize', 'lineHeight', 'color', 'textTransform']), priceC: C(q('.search-result-card__price'), ['fontSize', 'color']),
        resScroll: res && [res.scrollWidth, res.clientWidth],
      };
    });
    await page.screenshot({ path: path.join(outDir, 'render-' + w + '.png') });
    await page.evaluate(() => document.querySelector('#SearchDrawer-Dialog').close());
  }
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
