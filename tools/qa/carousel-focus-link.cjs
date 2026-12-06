// AC-T03-A1: focus() link/input ở slide ẩn (WebKit không Tab tới <a> mặc định) -> cuộn track + chấm aria-current. Từng carousel, slide 1..n-1, rồi quay về slide 0.
// Chạy từ tools/: STORE_PASSWORD=… node qa/carousel-focus-link.cjs "/?view=qa-carousel" [chromium|webkit] [width]
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , path = '/', browserName = 'webkit', w = '1440'] = process.argv;
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: +w, height: 900 } });
  const n = await page.evaluate(() => document.querySelectorAll('carousel-slider').length);
  const st = (k) => page.evaluate((k) => { const el = document.querySelectorAll('carousel-slider')[k]; const t = el.querySelector('.carousel__track'); return { l: Math.round(t.scrollLeft), t: Math.round(t.scrollTop), cur: [...el.querySelectorAll('.carousel__dot')].map((d) => (d.getAttribute('aria-current') === 'true' ? 1 : 0)).join('') }; }, k);
  const out = {};
  for (let k = 0; k < n; k++) {
    const slides = await page.evaluate((k) => document.querySelectorAll('carousel-slider')[k].querySelectorAll('.carousel__slide').length, k);
    const id = await page.evaluate((k) => document.querySelectorAll('carousel-slider')[k].id, k);
    const rows = [];
    for (const s of [...Array(slides).keys()].slice(1).concat([0])) {
      await page.evaluate((k) => { document.querySelectorAll('carousel-slider')[k].scrollIntoView({ block: 'center' }); }, k);
      const before = await st(k);
      await page.evaluate(([k, s]) => { const sl = document.querySelectorAll('carousel-slider')[k].querySelectorAll('.carousel__slide')[s]; const a = sl.querySelector('a[href]'); if (a) a.focus(); }, [k, s]);
      const t0 = Date.now(); let after = await st(k);
      const want = (a) => a.cur === '' || a.cur[s] === '1';
      while (Date.now() - t0 < 1500 && !want(after)) { await page.waitForTimeout(50); after = await st(k); }
      await page.waitForTimeout(700); const settled = await st(k);
      const inView = await page.evaluate(([k, s]) => { const el = document.querySelectorAll('carousel-slider')[k]; const t = el.querySelector('.carousel__track').getBoundingClientRect(); const r = el.querySelectorAll('.carousel__slide')[s].getBoundingClientRect(); return r.left >= t.left - 2 && r.right <= t.right + 2 && r.top >= t.top - 2 && r.bottom <= t.bottom + 2; }, [k, s]);
      rows.push({ slide: s, before, dotMs: Date.now() - t0 - 700, settled, inView });
    }
    out[id] = rows;
  }
  console.log(JSON.stringify(out));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
