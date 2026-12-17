/**
 * FIX-22 AC-T02-03-N3: bóng header khi hide_on_scroll TẮT + đổi chiều cao announcement bar. Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-shadow-n3.cjs [--browser=chromium]
 * Tắt hide_on_scroll: page.route sửa HTML tài liệu (bỏ data-hide-on-scroll) rồi reload, nên element kết nối khi đã không có thuộc tính.
 * Không sửa theme. Trang /collections/all.
 */
const { openPreview, settle } = require('./preview.cjs');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('=');
const BROWSER = arg('browser', 'chromium');
const VPS = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
const read = (page) => page.evaluate(() => {
  const h = document.querySelector('site-header');
  const wrap = h.closest('.shopify-section');
  let A = 0;
  for (let s = wrap.previousElementSibling; s; s = s.previousElementSibling) if (s.classList.contains('shopify-section')) A += s.offsetHeight;
  const bar = h.querySelector('.site-header__bar');
  return { y: Math.round(scrollY), A, stuck: h.hasAttribute('data-stuck'), hidden: h.hasAttribute('data-hidden'), hos: h.hasAttribute('data-hide-on-scroll'), sh: getComputedStyle(bar).boxShadow };
});
async function scrollTo(page, y) {
  await page.evaluate((t) => scrollTo({ top: t + 400, behavior: 'instant' }), y);
  await page.waitForFunction(() => true);
  const cur = await page.evaluate(() => scrollY);
  if (cur > y) await page.mouse.wheel(0, -(cur - y));
  await page.waitForFunction((t) => Math.abs(scrollY - t) < 1, y, { timeout: 3000 }).catch(() => {});
  await settle(page, 'site-header');
}
(async () => {
  const out = [];
  for (const vp of VPS) {
    const errs = [];
    const { browser, page } = await openPreview({ path: '/collections/all', browserName: BROWSER, viewport: vp, noPopup: true });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    let stripped = 0;
    await page.route('**/collections/all*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch(); let body = await res.text();
      body = body.replace(/\sdata-hide-on-scroll(="[^"]*")?/g, () => { stripped++; return ''; });
      route.fulfill({ response: res, body });
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('site-header .site-header__bar'); await settle(page, 'site-header');
    const tag = `${vp.width}`;
    const push = async (ac, extra = {}) => out.push({ tag, ac, ...(await read(page)), ...extra });
    await push('load', { stripped });
    const A = (await read(page)).A;
    const run = async (A0, label) => {
      await scrollTo(page, Math.max(A0 - 10, 1)); await push(`${label} A-10`);
      await scrollTo(page, A0 + 200); await push(`${label} A+200`);
      await scrollTo(page, 0); await push(`${label} back0`);
    };
    await run(A, '(a)');
    await scrollTo(page, 3000); await push('(a) deep3000 (never hidden?)');
    await scrollTo(page, 0);
    // (b) đổi chiều cao announcement bar
    await page.evaluate(() => { const w = document.querySelector('site-header').closest('.shopify-section'); const s = w.previousElementSibling; s.style.minHeight = '120px'; });
    const A2 = (await read(page)).A; out.push({ tag, ac: '(b) A mới', A_old: A, A2 });
    await scrollTo(page, A2 - 3); await push('(b) A2-3');
    await scrollTo(page, A2 + 3); await push('(b) A2+3');
    await scrollTo(page, 0); await push('(b) back0');
    // editor reload x3
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const h = document.querySelector('site-header'); const p = h.parentNode, n = h.nextSibling; h.remove(); p.insertBefore(h, n); });
    await scrollTo(page, A2 + 200); await push('reattach3 A2+200');
    await scrollTo(page, 0); await push('reattach3 back0');
    out.push({ tag, ac: 'console', errs });
    await browser.close();
  }
  for (const o of out) console.log(JSON.stringify(o));
})().catch((e) => { console.error(e); process.exit(1); });
