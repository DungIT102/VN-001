// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/dialog-states.cjs "/?view=qa-<id>" "id1,id2" "<thư-mục-ảnh>"
// Ba trạng thái: (1) CLS khi mở/đóng mỗi dialog ở 1440 và 375 (layout-shift không hadRecentInput, 3 lần);
// (2) reducedMotion: transition-duration của dialog; (3) forcedColors: computed border dialog/nút đóng + ảnh;
// (4) 320px: scrollWidth <= clientWidth khi mở; tương phản nút đóng; in JSON.
const { openPreview } = require('./preview.cjs');

(async () => {
  const [, , path = '/', ids = '', outDir = '.'] = process.argv;
  const list = ids.split(',').filter(Boolean);
  const out = { cls: [], reduced: [], forced: [], w320: [] };
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, page } = await openPreview({ path, viewport });
    await page.evaluate(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    for (const id of list) {
      const runs = [];
      for (let i = 0; i < 3; i++) {
        const base = await page.evaluate(() => window.__cls);
        await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
        await page.waitForTimeout(500);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        runs.push(+((await page.evaluate(() => window.__cls)) - base).toFixed(5));
      }
      out.cls.push({ vw: viewport.width, id, runs });
    }
    await browser.close();
  }
  {
    const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce' } });
    for (const id of list) {
      await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
      await page.waitForTimeout(200);
      out.reduced.push(await page.$eval('#' + id, (d) => ({ id: d.id, dur: getComputedStyle(d).transitionDuration, backdropDur: getComputedStyle(d, '::backdrop').transitionDuration })));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }
    await browser.close();
  }
  {
    const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 }, contextOptions: { forcedColors: 'active' } });
    for (const id of list) {
      await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
      await page.waitForTimeout(500);
      out.forced.push(await page.$eval('#' + id, (d) => ({ id: d.id, dialogBorder: getComputedStyle(d).borderTopWidth + ' ' + getComputedStyle(d).borderTopColor, closeBorder: getComputedStyle(d.querySelector('.overlay-dialog__close')).borderTopWidth + ' ' + getComputedStyle(d.querySelector('.overlay-dialog__close')).borderTopColor })));
      await page.screenshot({ path: `${outDir}/${id}-forced.png` });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }
    await browser.close();
  }
  {
    const { browser, page } = await openPreview({ path, viewport: { width: 320, height: 700 } });
    for (const id of list) {
      await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
      await page.waitForTimeout(500);
      out.w320.push(await page.evaluate((i) => { const d = document.getElementById(i); const b = d.querySelector('.overlay-dialog__body'); return { id: i, docOverflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth, dialogOverflowX: d.scrollWidth > d.clientWidth, bodyOverflowX: b.scrollWidth > b.clientWidth, w: d.getBoundingClientRect().width }; }, id));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }
    await browser.close();
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
