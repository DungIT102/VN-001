// PRD-03 Task.04: can giua doc cum chu (hop dong cua <p.announcement-bar__item>, tuc line box) trong slide, va chieu cao thanh khong doi khi chuyen slide.
// Chay tu tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/announcement-bar-center.cjs "/?view=qa-announcement-bar" [chromium|firefox|webkit] [width=1440,768,375]
// Thanh carousel thu 1 (3 slide, slide 2 chu dai). Moi viewport: toi tung slide bang carousel.go(k,'instant') (nut prev/next an o mobile), do slideH, itemH, lech tam item/chevron so voi tam slide, chieu cao thanh.
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const [path = '/?view=qa-announcement-bar', browserName = 'chromium', widths = '1440,768,375'] = process.argv.slice(2);
  const res = { engine: browserName, widths: {} };
  for (const w of widths.split(',').map(Number)) {
    const { browser, page } = await openPreview({ path, browserName, viewport: { width: w, height: 900 } });
    await page.waitForSelector('.announcement-bar carousel-slider');
    const bar = page.locator('.announcement-bar:has(carousel-slider)').first();
    await bar.scrollIntoViewIfNeeded(); await page.mouse.move(w / 2, 450);
    const rows = [];
    for (let k = 0; k < 3; k++) {
      await bar.locator('carousel-slider').evaluate((e, k) => e.go(k, 'instant'), k);
      await sleep(600);
      rows.push(await bar.evaluate((bb) => {
        const hs = [...bb.querySelectorAll('.announcement-bar__slide')].map((s) => {
          const r = s.getBoundingClientRect(); const it = s.querySelector('.announcement-bar__item').getBoundingClientRect(); const ch = s.querySelector('.announcement-bar__more').getBoundingClientRect();
          const mid = r.top + r.height / 2;
          return { slideH: +r.height.toFixed(2), itemH: +it.height.toFixed(2), dItem: +(it.top + it.height / 2 - mid).toFixed(2), dChev: +(ch.top + ch.height / 2 - mid).toFixed(2) };
        });
        return { index: bb.querySelector('carousel-slider').index, barH: +bb.getBoundingClientRect().height.toFixed(2), slides: hs };
      }));
    }
    const flat = rows.flatMap((r) => r.slides);
    res.widths[w] = {
      barHeights: rows.map((r) => r.barH),
      barHeightConstant: new Set(rows.map((r) => r.barH)).size === 1,
      itemHeights: rows[0].slides.map((s) => s.itemH), slideHeights: rows[0].slides.map((s) => s.slideH),
      slideWraps: rows[0].slides[1].itemH > rows[0].slides[0].itemH + 1,
      maxAbsDItem: Math.max(...flat.map((s) => Math.abs(s.dItem))), maxAbsDChev: Math.max(...flat.map((s) => Math.abs(s.dChev))),
      dItemPerSlide: rows[0].slides.map((s) => s.dItem),
    };
    await browser.close();
  }
  console.log(JSON.stringify(res));
})().catch((e) => { console.error('FATAL', String(e).slice(0, 300)); process.exit(1); });
