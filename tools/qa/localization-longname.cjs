/**
 * localization-longname.cjs — PRD-06 T02-N1: chèn tên nước dài vào nút (sửa DOM tạm) ở 768 header và 375 drawer; đo tràn/ellipsis.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/localization-longname.cjs <outDir>
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const out = process.argv[2];
const inject = () => {
  document.querySelectorAll('.localization-form__toggle-content').forEach((c) => {
    if (c.querySelector('.localization-form__country-name')) return;
    const s = document.createElement('span');
    s.className = 'localization-form__country-name';
    s.textContent = 'Bosnia and Herzegovina';
    c.querySelector('.localization-form__currency').before(s);
  });
};
const m = () => [...document.querySelectorAll('.localization-form__trigger')].map((t) => {
  const n = t.querySelector('.localization-form__country-name');
  const r = (e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => +v.toFixed(1)); };
  const cs = n && getComputedStyle(n);
  return { cls: t.className, disp: getComputedStyle(t).display, trigger: r(t), name: n && r(n), nameScroll: n && [n.scrollWidth, n.clientWidth], ellipsis: cs && [cs.textOverflow, cs.overflow, cs.whiteSpace, cs.maxWidth], currency: r(t.querySelector('.localization-form__currency')), chev: r(t.querySelector('.localization-form__chevron')), docScroll: document.documentElement.scrollWidth };
});
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const res = {};
  let { browser, page } = await openPreview({ path: '/', viewport: { width: 768, height: 900 } });
  await page.waitForTimeout(1200);
  await page.evaluate(inject);
  res.h768 = await page.evaluate(m);
  await page.screenshot({ path: out + '/long768.png', clip: { x: 0, y: 0, width: 768, height: 120 } });
  await browser.close();
  ({ browser, page } = await openPreview({ path: '/', viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true } }));
  await page.waitForTimeout(1200);
  await page.evaluate(inject);
  try { await page.locator('button:has-text("Menu"), button[aria-label*="enu" i]').first().click({ timeout: 3000 }); await page.waitForTimeout(800); } catch (e) { res.err = e.message.slice(0, 80); }
  res.d375 = await page.evaluate(m);
  await page.screenshot({ path: out + '/long375-drawer.png' });
  await browser.close();
  fs.writeFileSync(out + '/long.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
})().catch((e) => { console.error(e); process.exit(1); });
