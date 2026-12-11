/** PRD-08c T03 FX2: chọn màu k ảnh (k=5,3,1; k<n mô phỏng bằng cắt template) -> số vùng hiển thị, bề rộng đều, vạch, hover opacity. Chạy: STORE_PASSWORD=… QA_BASE=… MSYS_NO_PATHCONV=1 node qa/pch-t03-fx2.cjs <out.json> [ảnh.png] */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
(async () => {
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  const idx = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].findIndex((c) => c.querySelector('.product-card__zone') && c.querySelector('template[data-swatch-images]')));
  const out = { cardIndex: idx, runs: [] };
  if (idx < 0) { out.error = 'no card with zones + swatch template'; fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); console.log(out.error); await browser.close(); return; }
  await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), idx);
  await settle(page);
  const card = page.locator('[data-product-card]').nth(idx);
  const tplId = await card.evaluate((c) => c.querySelector('template[data-swatch-images]').dataset.swatchImages);
  const total = await card.evaluate((c, id) => c.querySelector('template[data-swatch-images="' + id + '"]').content.children.length, tplId);
  out.templateImages = total;
  for (const k of [total, 3, 1].filter((v, i, a) => v <= total && a.indexOf(v) === i)) {
    // reset: bỏ chọn, dựng lại template đủ ảnh rồi cắt còn k
    await card.evaluate((c, args) => {
      const [id, kk] = args;
      const t = c.querySelector('template[data-swatch-images="' + id + '"]');
      if (!t.dataset.full) t.dataset.full = t.innerHTML; else t.innerHTML = t.dataset.full;
      while (t.content.children.length > kk) t.content.lastElementChild.remove();
      const r = c.querySelector('#' + id); r.checked = false; r.click();
    }, [tplId, k]);
    await page.waitForTimeout(300); await settle(page, '[data-product-card]');
    const m = await card.evaluate((c) => {
      const zs = [...c.querySelectorAll('.product-card__zone')];
      const vis = zs.filter((z) => getComputedStyle(z).display !== 'none');
      return {
        selected: c.hasAttribute('data-swatch-selected'),
        visible: vis.length,
        widths: vis.map((z) => +z.getBoundingClientRect().width.toFixed(2)),
        bars: vis.filter((z) => getComputedStyle(z, '::after').display !== 'none').length,
      };
    });
    m.k = k; m.hover = [];
    const vis = await card.locator('.product-card__zone:visible').all();
    for (let i = 0; i < vis.length; i++) {
      const b = await vis[i].boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height - 3);
      await page.waitForTimeout(150); await settle(page, '[data-product-card]');
      m.hover.push(await vis[i].evaluate((z, n) => {
        const img = z.querySelector('.product-card__image--swatch'); const wrap = z.querySelector('.product-card__zone-image');
        return { zone: n + 1, hasSwatch: !!img, imgOpacity: img && getComputedStyle(img).opacity, wrapOpacity: getComputedStyle(wrap).opacity };
      }, i));
      if (process.argv[3]) await card.screenshot({ path: process.argv[3].replace('.png', '-k' + k + '-z' + (i + 1) + '.png') });
    }
    m.maxWidthDiff = m.widths.length ? +(Math.max(...m.widths) - Math.min(...m.widths)).toFixed(2) : null;
    out.runs.push(m);
  }
  await page.mouse.move(5, 5);
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
