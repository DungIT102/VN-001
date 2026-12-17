/**
 * FIX-22 AC-T02-03-N4 (hide_on_scroll bật: ẩn/hiện/hero trong suốt) + N5 (sticky tắt, giả lập bằng page.route). Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-shadow-n45.cjs [--shots=<thư mục>]
 * N5: route sửa HTML tài liệu: bỏ data-sticky khỏi <site-header> và bỏ thẻ script site-header.js. Không sửa theme.
 */
const { openPreview, settle } = require('./preview.cjs');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('=');
const SHOTS = arg('shots', '.');
const VPS = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
const read = (page) => page.evaluate(() => {
  const h = document.querySelector('site-header');
  const bar = h.querySelector('.site-header__bar');
  const p = document.createElement('div'); p.style.boxShadow = 'var(--stf-shadow-sm)'; document.body.append(p);
  const ref = getComputedStyle(p).boxShadow; p.remove();
  const r = h.getBoundingClientRect();
  return { y: Math.round(scrollY), stuck: h.hasAttribute('data-stuck'), hidden: h.hasAttribute('data-hidden'), solid: h.hasAttribute('data-stuck'), sticky: h.hasAttribute('data-sticky'), top: Math.round(r.top), sh: getComputedStyle(bar).boxShadow, isSm: getComputedStyle(bar).boxShadow === ref, ref };
});
async function wheelTo(page, y) {
  const cur = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, y - cur);
  await page.waitForFunction((t) => Math.abs(scrollY - t) < 2, y, { timeout: 3000 }).catch(() => {});
  await settle(page, 'site-header');
}
(async () => {
  const out = [];
  for (const vp of VPS) {
    const tag = `${vp.width}`;
    // N4a
    let { browser, page } = await openPreview({ path: '/collections/all', viewport: vp, noPopup: true });
    await page.waitForSelector('site-header .site-header__bar'); await settle(page, 'site-header');
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await wheelTo(page, 600); out.push({ tag, ac: 'N4a down600', ...(await read(page)) });
    await page.screenshot({ path: `${SHOTS}/n4a-hidden-${tag}.png` });
    await wheelTo(page, 500); out.push({ tag, ac: 'N4a up to 500', ...(await read(page)) });
    await page.screenshot({ path: `${SHOTS}/n4a-shown-${tag}.png` });
    await browser.close();
    // N4b
    ({ browser, page } = await openPreview({ path: '/', viewport: vp, noPopup: true }));
    await page.waitForSelector('site-header .site-header__bar'); await settle(page, 'site-header');
    await page.mouse.move(vp.width / 2, vp.height / 2);
    out.push({ tag, ac: 'N4b load', ...(await read(page)) });
    await wheelTo(page, 400); await wheelTo(page, 300); out.push({ tag, ac: 'N4b y300 after up', ...(await read(page)) });
    await page.screenshot({ path: `${SHOTS}/n4b-hero-${tag}.png` });
    await browser.close();
    // N5
    const errs = []; const errsOn = [];
    ({ browser, page } = await openPreview({ path: '/collections/all', viewport: vp, noPopup: true }));
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errsOn.push(m.text()); });
    await page.reload({ waitUntil: 'load' }); await settle(page, 'site-header');
    await browser.close();
    ({ browser, page } = await openPreview({ path: '/collections/all', viewport: vp, noPopup: true }));
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    let stripped = 0, scriptStripped = 0;
    await page.route('**/collections/all*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch(); let body = await res.text();
      body = body.replace(/(<site-header[^>]*?)\sdata-sticky(="[^"]*")?/, (m, a) => { stripped++; return a; });
      body = body.replace(/<script[^>]*site-header\.js[^>]*><\/script>/g, () => { scriptStripped++; return ''; });
      route.fulfill({ response: res, body });
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('site-header .site-header__bar'); await settle(page, 'site-header');
    await page.mouse.move(vp.width / 2, vp.height / 2);
    const A = await page.evaluate(() => { const w = document.querySelector('site-header').closest('.shopify-section'); let a = 0; for (let s = w.previousElementSibling; s; s = s.previousElementSibling) if (s.classList.contains('shopify-section')) a += s.offsetHeight; return a; });
    out.push({ tag, ac: 'N5 setup', stripped, scriptStripped, A });
    for (const y of [0, A + 50, 600, 1500]) { await wheelTo(page, y); out.push({ tag, ac: `N5 y=${y}`, ...(await read(page)) }); }
    out.push({ tag, ac: 'N5 console', errs, errsOn });
    await browser.close();
  }
  for (const o of out) console.log(JSON.stringify(o));
})().catch((e) => { console.error(e); process.exit(1); });
