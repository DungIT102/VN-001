// Product zoom follow-mode loop: open the zoom dialog many times with repeating source slides and
// compare the dialog carousel index / aria-current dot / status / scrollLeft against the source slide.
// Run (from tools/): STORE_PASSWORD=... node qa/product-media-follow.cjs [chromium|firefox] [rounds=36]
const { openPreview, settle } = require('./preview.cjs');
(async () => {
  const bn = process.argv[2] || 'chromium';
  const rounds = parseInt(process.argv[3], 10) || 36;
  const { browser, page } = await openPreview({ path: '/products/short-sequinned-strappy-dress?view=qa-main-product', browserName: bn, viewport: { width: 1440, height: 900 } });
  const dots = page.locator('.product-media__frame .carousel__dot');
  const total = await dots.count();
  const seq = [2, 0, 2, 0, 1, 0, total - 1, 0, total - 1, 0, 2, 2, 5, 0, 3, 0];
  const read = () => page.evaluate(() => {
    const d = document.querySelector('dialog[open]');
    const c = d.querySelector('carousel-slider');
    const cur = [...c.querySelectorAll('.carousel__dot')].findIndex((x) => x.getAttribute('aria-current') === 'true');
    const nearest = c.slides.map((s) => Math.abs(s.offsetLeft - c.track.offsetLeft - c.track.scrollLeft)).reduce((m, v, i, a) => (v < a[m] ? i : m), 0);
    return { idx: c.index, dot: cur, nearest, status: d.querySelector('[data-carousel-status]')?.textContent };
  });
  let bad = 0;
  for (let i = 0; i < rounds; i++) {
    const n = seq[i % seq.length];
    await page.locator('.product-media__frame carousel-slider').first().scrollIntoViewIfNeeded();
    if (i % 5 !== 4) { await dots.nth(n).click(); await settle(page, 'body'); await page.waitForTimeout(250); }
    const want = await page.evaluate(() => document.querySelector('.product-media__frame carousel-slider').index);
    await page.locator('.product-media__zoom').click();
    await page.waitForSelector('dialog[open]'); await settle(page, 'dialog[open]'); await page.waitForTimeout(300);
    const r = await read();
    const ok = r.idx === want && (r.dot === want || r.dot === -1) &&r.nearest === want && (!r.status || r.status.includes(String(want + 1)));
    if (!ok) { bad++; console.log('MISMATCH', i, { want, ...r }); }
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  }
  console.log(JSON.stringify({ browser: bn, rounds, bad }));
  await browser.close();
})();
