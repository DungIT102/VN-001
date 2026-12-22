// Chạy từ tools/: QA_BASE=... QA_NO_POPUP=1 STORE_PASSWORD=... node qa/prd19b-tab.cjs
// T07-A2: QS ở qa-media-grid, 1440x500: Tab hết cột thông tin, thứ tự nhìn, focus không bị che
const { openPreview, settle } = require('./preview.cjs');
(async () => {
  const { browser, page } = await openPreview({ path: '/products/qa-stock-states?view=qa-media-grid&variant=68910976041256', viewport: { width: 1440, height: 500 }, noPopup: true });
  try {
    await page.waitForTimeout(1500);
    // điểm xuất phát: ngay trước cột thông tin
    await page.evaluate(() => {
      const info = document.querySelector('.main-product__info');
      const s = document.createElement('span'); s.tabIndex = -1; s.id = 'qa-start'; s.style.position = 'absolute'; info.before(s); s.focus({ preventScroll: true });
    });
    const rows = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      await settle(page, '.main-product__info');
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const e = document.activeElement; const info = document.querySelector('.main-product__info');
        if (!info.contains(e)) return null;
        const box = (e.matches('input[type=radio]') && e.labels[0]) || e;
        const b = box.getBoundingClientRect(); const ib = info.getBoundingClientRect();
        const pts = [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5], [0.5, 0.15], [0.5, 0.85]].map(([x, y]) => {
          const px = b.left + b.width * x, py = b.top + b.height * y; const t = document.elementFromPoint(px, py);
          return !!t && (box.contains(t) || t.contains(box) && info.contains(t));
        });
        const c = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return { name: (e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 32), tag: e.tagName, top: Math.round(b.top), bottom: Math.round(b.bottom), relTop: Math.round(b.top - ib.top + info.scrollTop), left: Math.round(b.left), w: Math.round(b.width), visiblePts: pts.filter(Boolean).length, over: pts.every(Boolean) ? '' : (c && (c.className || c.tagName) + '').slice(0, 60) };
      });
      if (!r) break;
      rows.push(r);
    }
    let bad = 0;
    rows.forEach((r, i) => {
      const p = rows[i - 1];
      const order = !p || r.relTop > p.relTop - 12 || (Math.abs(r.relTop - p.relTop) <= 40 && r.left > p.left);
      const vis = r.visiblePts > 0;
      if (!order || !vis) bad++;
      console.log(order && vis ? 'PASS' : 'FAIL', JSON.stringify(r));
    });
    console.log('so diem dung', rows.length, 'FAIL=' + bad);
    process.exitCode = bad || !rows.length ? 1 : 0;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(2); });
