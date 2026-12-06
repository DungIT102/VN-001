// PRD-11 AC-T02-A1: click chuột thật vào link ảnh (3 điểm) + CTA, hit-test nút carousel, hit-test khi forced-colors + link focus. Ẩn preview bar/cookie banner để không che.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/slideshow-click-hit.cjs [path=/?view=qa-slideshow]
const { openPreview } = require('./preview.cjs');
const PATHQ = process.argv[2] || '/?view=qa-slideshow';
const inject = '(' + function () {
  const mk = (c) => { const k = document.createElement('canvas'); k.width = 1600; k.height = 800; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1600, 800); return k.toDataURL('image/png'); };
  const imgs = ['#ffffff', '#000000', '#808080'];
  document.querySelectorAll('.slideshow .slide').forEach((s, i) => {
    if (i > 2) return; const m = s.querySelector('.slide__media'); if (m.querySelector('.slide__link')) return;
    m.innerHTML = '<a class="slide__link" href="/collections/all" aria-label="Slide ' + (i + 1) + ' link"><picture class="slide__picture"><img class="slide__image" alt="" src="' + mk(imgs[i]) + '"></picture></a>';
  });
}.toString() + ')()';
(async () => {
  const R = {};
  for (const [w, h] of [[1440, 900], [375, 700]]) {
    const { browser, page } = await openPreview({ path: PATHQ, browserName: 'chromium', viewport: { width: w, height: h } });
    await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
    await page.reload(); await page.waitForTimeout(800);
    await page.addStyleTag({ content: '.shopify-pc__banner__dialog,#shopify-pc__banner,#preview-bar-iframe,#PBarNextFrameWrapper,iframe[id*=preview]{display:none!important}' });
    const hideIframes = await page.evaluate(() => { let n = 0; document.querySelectorAll('iframe').forEach(f => { if (!f.closest('.slideshow')) { f.style.display = 'none'; n++; } }); return n; });
    await page.evaluate(inject); await page.waitForTimeout(300);
    const r = (R['w' + w] = { hiddenIframes: hideIframes, links: [], cta: null, controls: [] });
    await page.evaluate(() => { window.__clicks = []; document.addEventListener('click', (e) => { const a = e.target.closest('a,button'); window.__clicks.push(a ? (a.className.toString().split(' ')[0] + '|' + (a.getAttribute('href') || a.getAttribute('aria-label') || '')) : 'none'); e.preventDefault(); }, true); });
    for (const i of [0, 1, 2]) {
      await page.evaluate((i) => document.querySelectorAll('.slideshow .slide')[i].scrollIntoView({ block: 'start', inline: 'center' }), i); await page.waitForTimeout(800);
      const pts = await page.evaluate((i) => { const b = document.querySelectorAll('.slideshow .slide')[i].querySelector('.slide__link').getBoundingClientRect(); const cl = (v, m) => Math.min(Math.max(v, 4), m - 4); return [[0.15, 0.2], [0.5, 0.15], [0.85, 0.3]].map(([fx, fy]) => [cl(b.x + b.width * fx, innerWidth), cl(b.y + b.height * fy, innerHeight)]); }, i);
      const rec = { slide: i + 1, hit: [], clickLog: [] };
      for (const [x, y] of pts) {
        rec.hit.push(await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.className.toString().slice(0, 30) + ' inLink=' + !!e.closest('.slide__link') : 'NULL'; }, [x, y]));
        const n0 = await page.evaluate(() => window.__clicks.length); await page.mouse.click(x, y);
        rec.clickLog.push(await page.evaluate((n0) => window.__clicks.slice(n0).join(','), n0));
      }
      r.links.push(rec);
    }
    await page.evaluate(() => document.querySelectorAll('.slideshow .slide')[0].scrollIntoView({ block: 'start', inline: 'center' })); await page.waitForTimeout(700);
    const c = await page.evaluate(() => { const b = document.querySelector('.slideshow .slide .slide__content a, .slideshow .slide .slide__content button'); const q = b.getBoundingClientRect(); const e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return { x: q.x + q.width / 2, y: q.y + q.height / 2, hit: e === b || b.contains(e), top: e.className.toString().slice(0, 30) }; });
    const n0 = await page.evaluate(() => window.__clicks.length); await page.mouse.click(c.x, c.y);
    r.cta = { hit: c.hit, top: c.top, click: await page.evaluate((n0) => window.__clicks.slice(n0).join(','), n0) };
    await page.evaluate(() => document.querySelector('.slideshow .carousel__controls').scrollIntoView({ block: 'nearest' })); await page.waitForTimeout(400);
    r.controls = await page.evaluate(() => [...document.querySelectorAll('.slideshow button')].map(x => { const q = x.getBoundingClientRect(); const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return (x.getAttribute('aria-label')) + ': hit=' + (t === x || x.contains(t)) + ' top=' + (t && t.className.toString().slice(0, 24)) + ' inView=' + (q.bottom <= innerHeight && q.top >= 0); }));
    // forced-colors + link focus: hit-test
    await page.emulateMedia({ forcedColors: 'active' });
    await page.keyboard.press('Shift'); await page.evaluate(() => document.querySelector('.slide__link').focus()); await page.waitForTimeout(250);
    r.forcedFocusedHit = await page.evaluate(() => { const b = document.querySelector('.slide__link').getBoundingClientRect(); const e = document.elementFromPoint(Math.min(b.x + b.width * 0.5, innerWidth - 4), Math.min(b.y + b.height * 0.15 + 4, innerHeight - 4)); return e.className.toString().slice(0, 30) + ' inLink=' + !!e.closest('.slide__link'); });
    await browser.close();
  }
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
