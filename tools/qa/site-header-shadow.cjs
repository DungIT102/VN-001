/**
 * Kiểm bóng header dính (FIX-22). Chạy từ thư mục tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-shadow.cjs [--ac=n1,n2] [--shots=<thư mục>] [--browser=chromium] [--hide=on|off]
 * --ac: tập con cần chạy (hiện có n1, n2; N3-N5 thêm ở lượt sau). --hide=off chỉ ghi chú: cần bật/tắt data-hide-on-scroll trong theme (script không sửa theme).
 * Trang đặc = /collections/all (xác nhận không có data-transparent-header-ready), trang hero = /.
 * Cuộn: xuống quá mục tiêu rồi mouse.wheel ngược lên để header HIỆN (CLAUDE §13).
 */
const { openPreview, settle } = require('./preview.cjs');
const path = require('path');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('=');
const ACS = arg('ac', 'n1,n2').split(',');
const SHOTS = arg('shots', '');
const BROWSER = arg('browser', 'chromium');
const VPS = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
const PAGES = [{ name: 'solid', path: '/collections/all' }, { name: 'hero', path: '/' }];

const read = (page) => page.evaluate(() => {
  const h = document.querySelector('site-header');
  const bar = h.querySelector('.site-header__bar');
  const cs = getComputedStyle(bar);
  const wrap = h.closest('.shopify-section');
  let A = 0;
  for (let s = wrap && wrap.previousElementSibling; s; s = s.previousElementSibling) if (s.classList.contains('shopify-section')) A += s.offsetHeight;
  return {
    y: Math.round(scrollY), A, stuck: h.hasAttribute('data-stuck'), hidden: h.hasAttribute('data-hidden'), solid: h.hasAttribute('data-solid'),
    hideOnScroll: h.hasAttribute('data-hide-on-scroll'), ready: document.documentElement.outerHTML.includes('data-transparent-header-ready') || !!document.querySelector('[data-transparent-header-ready]'),
    bb: cs.borderBottomWidth, sh: cs.boxShadow, token: getComputedStyle(bar).getPropertyValue('--stf-shadow-sm').trim(),
  };
});
async function scrollTo(page, y) { // xuống quá rồi wheel ngược lên tới y
  await page.evaluate((t) => scrollTo({ top: t + 400, behavior: 'instant' }), y);
  await page.waitForTimeout(150);
  const cur = await page.evaluate(() => scrollY);
  if (cur > y) await page.mouse.wheel(0, -(cur - y));
  await page.waitForFunction((t) => Math.abs(scrollY - t) < 3, y, { timeout: 3000 }).catch(() => {});
  await settle(page, 'site-header');
}
(async () => {
  const out = [];
  for (const vp of VPS) for (const pg of PAGES) {
    const errs = [];
    const { browser, page } = await openPreview({ path: pg.path, browserName: BROWSER, viewport: vp, noPopup: true });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    const tag = `${vp.width}/${pg.name}`;
    await page.waitForSelector('site-header .site-header__bar');
    await settle(page);
    const r0 = await read(page);
    if (ACS.includes('n1')) out.push({ tag, ac: 'N1', ...r0 });
    if (SHOTS && ACS.includes('n1') && vp.width === 1440 && pg.name === 'solid') await page.screenshot({ path: path.join(SHOTS, 'top-solid-1440.png'), clip: { x: 0, y: 0, width: 1440, height: 300 } });
    if (ACS.includes('n2')) {
      const A = r0.A;
      await scrollTo(page, Math.max(A - 10, 1)); out.push({ tag, ac: 'N2 A-10', ...(await read(page)) });
      await scrollTo(page, A + 200);
      if (pg.name === 'hero') { await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' })); await page.waitForTimeout(200); await scrollTo(page, A + 3000 > 0 ? 3000 : A + 200); }
      const y = pg.name === 'hero' ? 3000 : A + 200;
      out.push({ tag, ac: `N2 y=${y}`, ...(await read(page)) });
      if (SHOTS && vp.width === 1440 && pg.name === 'solid') await page.screenshot({ path: path.join(SHOTS, 'stuck-solid-1440.png'), clip: { x: 0, y: 0, width: 1440, height: 300 } });
      // tải lại tại vị trí đã cuộn, không cuộn thêm
      await page.reload({ waitUntil: 'load' }); await page.waitForSelector('site-header .site-header__bar'); await settle(page, 'site-header');
      out.push({ tag, ac: 'N2 reload', ...(await read(page)) });
      await scrollTo(page, 0); out.push({ tag, ac: 'N2 back0', ...(await read(page)) });
    }
    out.push({ tag, ac: 'console', errs });
    await browser.close();
  }
  for (const o of out) console.log(JSON.stringify(o));
})().catch((e) => { console.error(e); process.exit(1); });
