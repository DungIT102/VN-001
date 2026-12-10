// PRD-08b T02 AC-T02-A1/A2: bước/vùng bấm 24px (3 cỡ mô phỏng), thông số ring, ghi JSON.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t02-a11y.cjs <outDir>
const { openPreview } = require('./preview.cjs');
const fs = require('fs'); const path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const SEL = (c) => '[data-qa-swatch-cases] [data-qa-case="' + c + '"]';
(async () => {
  const R = { date: new Date().toISOString() };
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => document.querySelector('newsletter-popup, #NewsletterPopup')?.remove());
  R.a1 = [];
  for (const c of ['s1', 's2', 's3', 's4', 's5', 's6']) {
    if (!(await page.locator(SEL(c)).count())) continue;
    const el = page.locator(SEL(c)); await el.scrollIntoViewIfNeeded();
    for (const sz of [16, 24, 40]) {
      const r = await el.evaluate((li, sz) => {
        const sw = li.querySelector('.product-card__swatches'); if (!sw) return null;
        const labels = [...sw.querySelectorAll('label.product-card__swatch')];
        [li, sw, ...labels].forEach((n) => { n.style.setProperty('--stf-card-swatch-width', sz + 'px'); n.style.setProperty('--stf-card-swatch-height', sz + 'px'); });
        const rects = labels.map((l) => l.getBoundingClientRect());
        const ctr = rects.map((r) => [r.x + r.width / 2, r.y + r.height / 2]);
        let minStep = Infinity;
        for (let i = 0; i < ctr.length; i++) for (let j = i + 1; j < ctr.length; j++) minStep = Math.min(minStep, Math.hypot(ctr[i][0] - ctr[j][0], ctr[i][1] - ctr[j][1]));
        let bad = 0, tot = 0, none = 0;
        labels.forEach((l, i) => {
          const [cx, cy] = ctr[i];
          for (let dx = -12; dx < 12; dx += 1.5) for (let dy = -12; dy < 12; dy += 1.5) {
            const e = document.elementFromPoint(cx + dx + 0.5, cy + dy + 0.5); tot++;
            const own = e && (e === l || e.closest('label') === l);
            if (!own) { const o = e && e.closest('label.product-card__swatch'); if (o && o !== l) bad++; else none++; }
          }
        });
        let overlap = 0;
        for (let i = 0; i < ctr.length; i++) for (let j = i + 1; j < ctr.length; j++) if (Math.abs(ctr[i][0] - ctr[j][0]) < 24 && Math.abs(ctr[i][1] - ctr[j][1]) < 24) overlap++;
        const cs = getComputedStyle(sw);
        return { n: labels.length, w: +rects[0].width.toFixed(1), h: +rects[0].height.toFixed(1), minCenterStep: isFinite(minStep) ? +minStep.toFixed(1) : null, gap: cs.gap, pos: sw.className.replace('product-card__swatches', '').trim(), samples: tot, hitOtherSwatch: bad, hitNotOwn: none, pairsUnder24: overlap };
      }, sz);
      R.a1.push({ case: c, sim: sz, ...r });
    }
  }
  console.table(R.a1);
  R.style = await page.evaluate(() => {
    const res = [];
    for (const c of ['s1', 's2', 's3', 's4', 's5', 's6']) {
      const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="' + c + '"]'); if (!li) continue;
      const lab = li.querySelector('label.product-card__swatch'); if (!lab) continue;
      const sw = li.querySelector('.product-card__swatches');
      const card = li.querySelector('.product-card') || li;
      const cc = getComputedStyle(card);
      const ov = []; let e = sw.parentElement; while (e && e !== li.parentElement) { const s = getComputedStyle(e); if (s.overflow !== 'visible') ov.push(e.className + ':' + s.overflow); e = e.parentElement; }
      const inp = lab.previousElementSibling; const was = inp.checked; inp.checked = true;
      const cs = getComputedStyle(lab);
      res.push({ case: c, cls: sw.className, border: cs.borderTopWidth + ' ' + cs.borderTopColor, shadow: cs.boxShadow, outline: cs.outlineStyle + ' ' + cs.outlineColor, schemeText: cc.getPropertyValue('--stf-scheme-text'), schemeBg: cc.getPropertyValue('--stf-scheme-bg'), cardBg: cc.backgroundColor, overflowAncestors: ov });
      inp.checked = was;
    }
    return res;
  });
  console.log(JSON.stringify(R.style, null, 1));
  fs.writeFileSync(path.join(out, 't02-a1.json'), JSON.stringify(R, null, 2));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
