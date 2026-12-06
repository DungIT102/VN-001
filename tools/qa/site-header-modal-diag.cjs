// site-header-modal-diag.cjs — chẩn đoán shift khi mở modal thanh thông báo: nút nào được bấm (trong header group hay không), scrollY, vị trí trước/sau, entry layout-shift kèm hadRecentInput.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/site-header-modal-diag.cjs "/?view=qa-announcement-bar" 375 812
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/', w = '375', h = '812'] = process.argv;
  const { browser, page } = await openPreview({ path: p, viewport: { width: +w, height: +h }, contextOptions: {} });
  await page.addInitScript(() => { window.__ls = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), input: e.hadRecentInput }); }).observe({ type: 'layout-shift', buffered: true }); });
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2000);
  const btn = page.locator('.announcement-bar__more:visible').first();
  const where = await btn.evaluate((b) => ({ inHeaderGroup: !!b.closest('.shopify-section-group-header-group'), section: b.closest('.shopify-section')?.id, y: Math.round(b.getBoundingClientRect().top + scrollY) }));
  const out = [];
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(() => ({ sy: scrollY, sh: document.documentElement.scrollHeight, bodyPos: getComputedStyle(document.body).position, ov: getComputedStyle(document.documentElement).overflow }));
    const n0 = await page.evaluate(() => window.__ls.length);
    await btn.click(); await page.waitForTimeout(600);
    const open = await page.evaluate(() => ({ open: !!document.querySelector('dialog[open]'), sy: scrollY, sh: document.documentElement.scrollHeight, bodyPos: getComputedStyle(document.body).position, ov: getComputedStyle(document.documentElement).overflow }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    const shifts = await page.evaluate((n) => window.__ls.slice(n), n0);
    out.push({ i, before, open, shifts });
  }
  console.log(JSON.stringify({ viewport: w + 'x' + h, where, out }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
