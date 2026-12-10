// PRD-08b FIX-A D-S4: Firefox, Tab vao nut .carousel__prev cua S4 tu cuoi S3 (hoac tu probe truoc S4): rect + scrollY sau 0/1000 ms, header bottom, elementFromPoint tai tam nut.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-card-swatch-fixA-ff-focus.cjs [engine=firefox] [width=1440]
const { openPreview, settle } = require('./preview.cjs');
const engine = process.argv[2] || 'firefox'; const W = +(process.argv[3] || 1440);
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: engine, viewport: { width: W, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup,[id*=newsletter]').forEach(e => e.remove())).catch(() => {});
  const m = (tag) => page.evaluate((tag) => { const b = document.querySelector('[data-qa-case="s4"] .carousel__prev'); const r = b.getBoundingClientRect(); const h = document.querySelector('header,.site-header'); const hb = h.getBoundingClientRect(); const e = document.elementFromPoint(r.left + 18, Math.max(r.top + 18, 0)); const sticky = [...document.querySelectorAll('*')].filter(x => getComputedStyle(x).position === 'sticky' || getComputedStyle(x).position === 'fixed').slice(0, 5).map(x => { const q = x.getBoundingClientRect(); return x.tagName.toLowerCase() + '.' + (x.className + '').split(' ')[0] + ':' + [q.top, q.bottom].map(Math.round); }); return { tag, scrollY: Math.round(scrollY), prevTop: Math.round(r.top), prevBottom: Math.round(r.bottom), active: document.activeElement === b, headerBottom: Math.round(hb.bottom), centerEl: e && e.tagName.toLowerCase() + '.' + (e.className + '').split(' ')[0], sticky }; }, tag);
  for (const mode of ['probeBeforeS4', 'chainFromS3']) {
    await page.evaluate((mode) => { document.getElementById('qa-probe')?.remove(); const li = document.querySelector('[data-qa-case="' + (mode === 'probeBeforeS4' ? 's4' : 's3') + '"]'); const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p'; li.parentElement.insertBefore(p, li); li.scrollIntoView({ block: 'center' }); p.focus(); }, mode);
    await settle(page, 'body');
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); const on = await page.evaluate(() => document.activeElement.classList.contains('carousel__prev') && !!document.activeElement.closest('[data-qa-case="s4"]')); if (on) break; }
    console.log(mode, JSON.stringify(await m('t0')));
    await page.waitForTimeout(1000); console.log(mode, JSON.stringify(await m('t1000')));
  }
  await browser.close();
})().catch(e => { console.error(e.stack); process.exit(1); });
