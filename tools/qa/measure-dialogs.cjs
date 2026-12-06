// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/measure-dialogs.cjs "/?view=qa-<id>" "qa-od-1,qa-od-2" "<thư-mục-ảnh>" [chromium]
// Với mỗi viewport (1440x900, 375x812) và mỗi dialog id: đo display khi đóng, bấm nút mở (command=show-modal),
// đợi chuyển động, đo rect dialog/panel/header/body/footer/close + computed (display, overflow html, scrollY),
// cuộn body 500px rồi đo lại header/footer, chụp ảnh `<id>-<w>.png`, đóng bằng Escape. In JSON.
const { openPreview } = require('./preview.cjs');

(async () => {
  const [, , path = '/', ids = '', outDir = '.', browserName = 'chromium'] = process.argv;
  const out = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, page } = await openPreview({ path, browserName, viewport });
    for (const id of ids.split(',').filter(Boolean)) {
      const sel = '#' + id;
      const closedDisplay = await page.$eval(sel, (d) => getComputedStyle(d).display);
      const docW0 = await page.evaluate(() => document.documentElement.clientWidth);
      await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
      await page.waitForTimeout(600);
      const m = await page.$eval(sel, (d) => {
        const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
        const q = (c) => d.querySelector('.overlay-dialog__' + c);
        const cs = getComputedStyle(d);
        const body = q('body');
        return {
          dialog: r(d), panel: r(q('panel')), header: r(q('header')), title: r(q('title')), close: r(q('close')), body: r(body), footer: r(q('footer')),
          open: d.open, modal: d.matches(':modal'), display: cs.display, opacity: cs.opacity, transform: cs.transform,
          htmlOverflow: getComputedStyle(document.documentElement).overflow,
          bodyScrollable: body.scrollHeight > body.clientHeight, bodyOverflowY: getComputedStyle(body).overflowY,
          backdrop: (() => { const b = getComputedStyle(d, '::backdrop'); return { bg: b.backgroundColor, filter: b.backdropFilter, blurVar: b.getPropertyValue('--stf-overlay-backdrop-blur') }; })(),
          closeBg: getComputedStyle(q('close')).backgroundColor, closeBorder: getComputedStyle(q('close')).borderTopWidth,
          trans: cs.transitionProperty,
        };
      });
      const before = { header: m.header, footer: m.footer };
      await page.$eval(sel + ' .overlay-dialog__body', (b) => { b.scrollTop = 500; });
      const after = await page.$eval(sel, (d) => {
        const r = (c) => { const e = d.querySelector('.overlay-dialog__' + c); if (!e) return null; const b = e.getBoundingClientRect(); return { y: +b.y.toFixed(1), h: +b.height.toFixed(1) }; };
        return { header: r('header'), footer: r('footer'), scrollTop: d.querySelector('.overlay-dialog__body').scrollTop };
      });
      const sy0 = await page.evaluate(() => scrollY);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(100);
      const sy1 = await page.evaluate(() => scrollY);
      const hscroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      await page.screenshot({ path: `${outDir}/${id}-${viewport.width}.png` });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      const closedAfter = await page.$eval(sel, (d) => ({ open: d.open, display: getComputedStyle(d).display }));
      out.push({ vw: viewport.width, id, closedDisplay, docW0, m, headerFooterDelta: {
        headerY: after.header.y - before.header.y, footerY: after.footer && before.footer ? after.footer.y - before.footer.y : null, scrollTop: after.scrollTop },
        wheel: { sy0, sy1 }, hscroll, closedAfter });
    }
    await browser.close();
  }
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
