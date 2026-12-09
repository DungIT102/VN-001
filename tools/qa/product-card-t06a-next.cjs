/**
 * product-card-t06a-next.cjs — PRD-08 T06a N1(c): bam next x4 tren the dau, in carousel-slider.index sau moi lan bam + naturalWidth slide 5.
 * export STORE_PASSWORD=... && MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-t06a-next.cjs
 */
const { openPreview } = require('./preview.cjs');
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
  const c = page.locator('[data-product-card]').nth(0); await c.scrollIntoViewIfNeeded(); await c.hover();
  const pos = () => page.evaluate(() => {
    const cd = document.querySelector('[data-product-card]'); const el = cd.querySelector('.carousel, carousel-slider, [class*=carousel]');
    const cs = cd.querySelector('carousel-slider') || el;
    const sl = [...cd.querySelectorAll('.carousel__slide')];
    const tr = sl[0].parentElement;
    return { tag: cs && cs.tagName, index: cs && cs.index, trackScroll: [Math.round(tr.scrollLeft), Math.round(tr.scrollTop)], trackSize: [tr.scrollWidth, tr.clientWidth, tr.scrollHeight, tr.clientHeight], slideTops: sl.map((s) => Math.round(s.getBoundingClientRect().left - tr.getBoundingClientRect().left)) };
  });
  const res = [await pos()];
  for (let k = 0; k < 4; k++) { await c.locator('.carousel__next').click(); await page.waitForTimeout(900); res.push(await pos()); }
  const last = await page.evaluate(() => { const im = [...document.querySelector('[data-product-card]').querySelectorAll('.carousel__slide')].pop().querySelector('img'); return { nw: im.naturalWidth, complete: im.complete, src: im.currentSrc.slice(-60) }; });
  console.log(JSON.stringify({ res, last }));
  await browser.close();
})();
