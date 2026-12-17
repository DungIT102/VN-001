/** site-header-edgecases.cjs — vòng 2: (a) announcement cao hơn -> ngưỡng ẩn tăng; (b) gỡ section ready -> bỏ data-transparent/solid.
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-edgecases.cjs */
const { openPreview } = require('./preview.cjs');
const sf = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const hid = (p) => p.evaluate(() => document.querySelector('site-header').hasAttribute('data-hidden'));
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-site-header', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  const res = {}; const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const wheel = async (y) => { for (let i = 0; i < 80; i++) { const c = await page.evaluate(() => scrollY); if (Math.abs(c - y) < 2) break; await page.mouse.wheel(0, Math.sign(y - c) * Math.min(Math.abs(y - c), 200)); await sf(page); } await sf(page); await sf(page); };
  res.before = await page.evaluate(() => { const h = document.querySelector('site-header'), a = document.querySelector('.announcement-bar'); return { hasAnn: !!a, annH: a && a.offsetHeight, origin: h.getBoundingClientRect().top + scrollY, h: h.offsetHeight }; });
  await page.evaluate(() => { document.querySelector('.announcement-bar').style.paddingBlock = '100px'; });
  await sf(page);
  const after = await page.evaluate(() => { const h = document.querySelector('site-header'), a = document.querySelector('.announcement-bar'); return { annH: a.offsetHeight, origin: h.getBoundingClientRect().top + scrollY, h: h.offsetHeight }; });
  res.after = after; const lim = after.origin + after.h; res.limit = lim;
  await page.evaluate(() => scrollTo(0, 0)); await sf(page);
  await wheel(Math.max(0, lim - 20)); res.a_belowNewLimit_notHidden = !(await hid(page)); res.a_y1 = await page.evaluate(() => scrollY);
  await wheel(lim + 300);
  await page.waitForFunction(() => document.querySelector('site-header').hasAttribute('data-hidden'), null, { timeout: 4000 }).catch(() => {});
  res.a_aboveNewLimit_hidden = await hid(page); res.a_y2 = await page.evaluate(() => scrollY);
  await page.evaluate(() => scrollTo(0, 0)); await sf(page);
  res.b_pre = await page.evaluate(() => { const h = document.querySelector('site-header'); return { t: (!h.hasAttribute('data-stuck') && !!document.querySelector('[data-transparent-header-ready]')), s: h.hasAttribute('data-stuck') }; });
  res.b_post = await page.evaluate(async () => {
    const main = document.querySelector('main'); const first = main.querySelector('.shopify-section') || main.firstElementChild;
    const id = first.id;
    first.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true, detail: { sectionId: id } }));
    first.remove();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const h = document.querySelector('site-header'); return { t: (!h.hasAttribute('data-stuck') && !!document.querySelector('[data-transparent-header-ready]')), s: h.hasAttribute('data-stuck'), removed: id };
  });
  await page.mouse.wheel(0, 600); await sf(page); await sf(page);
  res.b_postScroll = await page.evaluate(() => { const h = document.querySelector('site-header'); return { t: (!h.hasAttribute('data-stuck') && !!document.querySelector('[data-transparent-header-ready]')), s: h.hasAttribute('data-stuck') }; });
  res.errs = errs.filter((e) => !/bugsnag|_shopify_test|preview-bar/.test(e));
  console.log(JSON.stringify(res, null, 1)); await browser.close();
})();
