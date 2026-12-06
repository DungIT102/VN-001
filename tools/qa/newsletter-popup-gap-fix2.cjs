/**
 * newsletter-popup-gap-fix2.cjs — PRD-10 T02: do dem/khe popup newsletter + header/body padding cart/search drawer o 1440.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-gap-fix2.cjs <out.json>
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const out = {};
  const { browser, page } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  try {
    await sleep(800);
    await page.evaluate(() => document.getElementById('NewsletterPopup').showModal()); await sleep(600);
    out.popup = await page.evaluate(() => {
      const d = document.getElementById('NewsletterPopup'); const r = (e) => e.getBoundingClientRect();
      const cs = (e) => getComputedStyle(e);
      const hd = d.querySelector('.overlay-dialog__header'), bd = d.querySelector('.overlay-dialog__body');
      const h2 = d.querySelector('h2'); const inp = d.querySelector('input');
      const kids = [...bd.querySelectorAll('*')].filter((e) => e.children.length === 0 || ['P', 'FORM'].includes(e.tagName)).map((e) => ({ t: e.tagName + '.' + e.className, top: r(e).top, bottom: r(e).bottom, text: e.textContent.trim().slice(0, 30) }));
      const p = (e) => { const s = cs(e); return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(' '); };
      return { dialogH: r(d).height, dialogW: r(d).width, dialogPad: p(d), headerPad: p(hd), bodyPad: p(bd), h2: { top: r(h2).top, bottom: r(h2).bottom }, inputTop: r(inp).top, kids, dialogTop: r(d).top, dialogBottom: r(d).bottom };
    });
    await page.evaluate(() => document.getElementById('NewsletterPopup').close());
    for (const sel of ['[data-cart-drawer-trigger]', '[data-search-drawer-trigger]']) {
      try {
        await page.locator(sel).first().click({ timeout: 4000 }); await sleep(900);
        out[sel] = await page.evaluate(() => {
          const d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d) return null;
          const p = (e) => { const s = getComputedStyle(e); return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(' '); };
          return { id: d.id, header: p(d.querySelector('.overlay-dialog__header')), body: p(d.querySelector('.overlay-dialog__body')) };
        });
        await page.keyboard.press('Escape'); await sleep(500);
      } catch (e) { out[sel] = 'ERR ' + e.message.split('\n')[0]; }
    }
  } finally { await browser.close(); }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
})();
