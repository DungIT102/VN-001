/** PRD-08c T03 FX4: ảnh thẻ 0 và 17 lúc nghỉ + hover vùng 3, rồi so pixel.
 * Chụp: node qa/pch-t03-fx4.cjs shot <outDir>   So: node qa/pch-t03-fx4.cjs diff <dirA> <dirB>
 * Env như các script preview khác (STORE_PASSWORD, QA_BASE, MSYS_NO_PATHCONV=1). */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
const [mode, A, B] = process.argv.slice(2);
(async () => {
  if (mode === 'shot') {
    fs.mkdirSync(A, { recursive: true });
    const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
    for (const i of [0, 17]) {
      const card = page.locator('[data-product-card]').nth(i);
      await card.scrollIntoViewIfNeeded();
      await page.mouse.move(5, 5);
      await page.waitForTimeout(600); await settle(page, '[data-product-card]');
      await card.screenshot({ path: path.join(A, 'card' + i + '-rest.png') });
      const zones = await card.locator('.product-card__zone:visible').all();
      if (zones.length) {
        const z = zones[Math.min(2, zones.length - 1)];
        const b = await z.boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height - 3, { steps: 4 });
        await page.waitForTimeout(1500); await settle(page, '[data-product-card]');
        await card.screenshot({ path: path.join(A, 'card' + i + '-hover3.png') });
      }
      console.log('card', i, 'zones', zones.length);
    }
    await browser.close();
    return;
  }
  const { chromium } = require('@playwright/test');
  const br = await chromium.launch(); const page = await br.newPage();
  await page.setContent('<canvas></canvas>');
  for (const f of fs.readdirSync(A).filter((x) => x.endsWith('.png') && fs.existsSync(path.join(B, x)))) {
    const a = fs.readFileSync(path.join(A, f)).toString('base64'), b = fs.readFileSync(path.join(B, f)).toString('base64');
    const r = await page.evaluate(async ([a, b]) => {
      const load = (s) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: [ia.width, ia.height, ib.width, ib.height] };
      const px = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
      const da = px(ia), db = px(ib); let d = 0; const n = da.length / 4;
      for (let k = 0; k < n; k++) { const o = k * 4; if (Math.abs(da[o] - db[o]) > 16 || Math.abs(da[o + 1] - db[o + 1]) > 16 || Math.abs(da[o + 2] - db[o + 2]) > 16) d++; }
      return { diffPct: +(100 * d / n).toFixed(3) };
    }, [a, b]);
    console.log(f, JSON.stringify(r));
  }
  await br.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
