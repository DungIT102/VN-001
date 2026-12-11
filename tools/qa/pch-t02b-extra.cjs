// PRD-08c T02b VS2-c + ca dac biet: nen moi .product-card__action tren /collections/all va fixture qa-product-card-hover (1440 hover / 375), size dai (ellipsis), anh.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/pch-t02b-extra.cjs <outDir>
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const vp of [{ w: 1440, h: 900, touch: false }, { w: 375, h: 812, touch: true }]) {
    for (const p of ['/collections/all', '/?view=qa-product-card-hover']) {
      const { browser, page } = await openPreview({ path: p, viewport: { width: vp.w, height: vp.h }, contextOptions: vp.touch ? { hasTouch: true, isMobile: true } : {} });
      await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner,[id*=newsletter],[class*=newsletter]').forEach((e) => e.remove())).catch(() => {});
      const info = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => {
        const a = c.querySelector('.product-card__action'); const s = c.querySelector('.product-card__sizes');
        const cells = [...c.querySelectorAll('.product-card__size')];
        const trunc = cells.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent.trim());
        return { i, action: a ? getComputedStyle(a).backgroundColor + '|' + getComputedStyle(a).backgroundImage : null, sizes: s ? getComputedStyle(s).backgroundColor : null, n: cells.length, trunc, sold: cells.filter((e) => e.disabled).map((e) => e.textContent.trim() + ':' + getComputedStyle(e).textDecorationLine) };
      }));
      const bad = info.filter((x) => x.action && !/^rgba\(0, 0, 0, 0\)\|none$/.test(x.action));
      console.log(vp.w, p, 'cards', info.length, 'withAction', info.filter((x) => x.action).length, 'actionBgNotTransparent', bad.length, JSON.stringify(bad.slice(0, 3)));
      console.log('  trunc', JSON.stringify(info.filter((x) => x.trunc.length).map((x) => [x.i, x.trunc])), 'sold', JSON.stringify(info.filter((x) => x.sold.length).map((x) => [x.i, x.sold])));
      if (p.includes('qa-product')) {
        const first = page.locator('[data-product-card]');
        const n = await first.count();
        for (let i = 0; i < Math.min(n, 12); i++) {
          const c = first.nth(i); if (!(await c.locator('.product-card__action').count())) continue;
          await c.scrollIntoViewIfNeeded();
          if (!vp.touch) { const b = await c.locator('.product-card__media').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 3); }
          await settle(page);
          await c.screenshot({ path: path.join(out, 'fixture-' + vp.w + '-' + i + '.png') });
        }
      }
      await browser.close();
    }
  }
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
