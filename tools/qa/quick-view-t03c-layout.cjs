/**
 * quick-view-t03c-layout.cjs — PRD-14 AC-T03c-N2: modal giua man hinh, 1440 = 2 cot (media trai, info phai), 375 = 1 cot.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t03c-layout.cjs <outDir> [chromium]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outDir, engine = 'chromium'] = process.argv;
const DLG = 'dialog#quick-view-dialog';
(async () => {
  const results = {};
  for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/collections/all?view=qa-quick-view&page=2', browserName: engine, viewport: { width: w, height: w < 500 ? 812 : 900 }, contextOptions: w < 500 ? { isMobile: true, hasTouch: false } : {} });
    const errs = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 200)));
    try {
      await page.addStyleTag({ content: '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}' });
      await sleep(1500);
      const btn = page.locator('.product-card__button--options[data-quick-view]').first();
      await btn.scrollIntoViewIfNeeded(); await btn.focus(); await page.keyboard.press('Enter');
      await page.waitForSelector(DLG + '[open] .quick-view__info', { timeout: 10000 });
      await settle(page, DLG); await sleep(400);
      results[w] = await page.evaluate((sel) => {
        const d = document.querySelector(sel); const r = (e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, w: b.width, h: b.height }; };
        const p = d.querySelector('.overlay-dialog__panel'); const pr = r(p);
        return { cls: d.className, vw: innerWidth, vh: innerHeight, panel: pr, dx: (pr.left + pr.right) / 2 - innerWidth / 2, dy: (pr.top + pr.bottom) / 2 - innerHeight / 2, media: r(d.querySelector('.quick-view__media')), info: r(d.querySelector('.quick-view__info')) };
      }, DLG);
      results[w].shot = path.join(outDir, 'quick-view-t03c-' + w + '.png');
      await page.screenshot({ path: results[w].shot });
    } catch (e) { results[w] = { error: String(e).slice(0, 300) }; }
    results[w].console = errs;
    await browser.close();
  }
  const o = results[1440], m = results[375];
  results.verdict = o && m && !o.error && !m.error && {
    modalClass: /overlay-dialog--modal/.test(o.cls),
    centered: Math.abs(o.dx) <= 2 && Math.abs(o.dy) <= 2,
    twoCol: o.media.right <= o.info.left + 1 && Math.abs(o.media.top - o.info.top) <= 2,
    oneCol375: m.media.bottom <= m.info.top + 1,
    noConsole: !o.console.length && !m.console.length
  };
  fs.writeFileSync(path.join(outDir, 'quick-view-t03c-layout.json'), JSON.stringify(results, null, 1));
  console.log(JSON.stringify(results, null, 1));
})();
