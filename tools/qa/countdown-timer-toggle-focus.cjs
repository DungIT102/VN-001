/**
 * countdown-timer-toggle-focus.cjs — PRD-05c: ring focus nút dừng (Tab thật tới nút), cắt/clip, ảnh, tên truy cập, forced-colors.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-toggle-focus.cjs <outDir> [path=/?view=qa-countdown-timer]
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
(async () => {
  const [outDir, path = '/?view=qa-countdown-timer'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  for (const forced of [false, true]) {
    const { browser, context, page } = await openPreview({ path, viewport: { width: 1280, height: 800 }, contextOptions: forced ? { forcedColors: 'active' } : {} });
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove()));
    await page.waitForTimeout(500);
    const sel = '#countdown-template--28667808874792__near';
    const root = page.locator('.countdown-timer').nth(1);
    await root.scrollIntoViewIfNeeded();
    // Tab thật từ link tới nút dừng
    await page.locator('.countdown-timer').nth(1).locator('.countdown-timer__button').focus();
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const e = document.activeElement; const s = getComputedStyle(e); const b = e.getBoundingClientRect();
      const r = e.closest('.countdown-timer').getBoundingClientRect();
      const vis = [...e.querySelectorAll('svg')].find((x) => getComputedStyle(x).display !== 'none');
      const vs = vis && getComputedStyle(vis);
      return { cls: e.className, label: e.getAttribute('aria-label'), pressed: e.getAttribute('aria-pressed'), outline: `${s.outlineWidth} ${s.outlineStyle} off ${s.outlineOffset}`, outlineColor: s.outlineColor, focusVisible: e.matches(':focus-visible'), rect: { w: b.width, h: b.height }, ringInsideRoot: { top: b.top - 4 >= r.top, bottom: b.bottom + 4 <= r.bottom, left: b.left - 4 >= r.left, right: b.right + 4 <= r.right }, rootRect: { top: r.top, bottom: r.bottom }, btnRect: { top: b.top, bottom: b.bottom }, glyph: vs && { stroke: vs.stroke, fill: vs.fill, color: vs.color, w: vis.getBoundingClientRect().width }, border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor, bg: s.backgroundColor };
    });
    const rt = await root.boundingBox();
    const shot = `${outDir}/cd-toggle-focus${forced ? '-forced' : ''}.png`;
    await page.screenshot({ path: shot, clip: { x: Math.max(0, rt.x + rt.width - 500), y: rt.y - 6, width: 500, height: rt.height + 12 } });
    info.shot = shot;
    // Space bật/tắt
    if (!forced) { await page.keyboard.press('Space'); info.afterSpace = await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')); await page.keyboard.press('Space'); }
    out[forced ? 'forced' : 'normal'] = info;
    if (!forced) out.aria = await root.evaluate((e) => e.outerHTML.slice(0, 0));
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/countdown-toggle-focus.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
