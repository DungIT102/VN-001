/**
 * FIX-15: đối chiếu dữ liệu sản phẩm (/products/<h>.js) với radio checked khi tải: ảnh đầu, featured_image biến thể mặc định (biến thể đầu còn hàng), màu, alt/tên file ảnh đầu.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-swatch-default-fix15-data.cjs <out.json> [path=/collections/all]
 * Một request mỗi sản phẩm cách 1,5 s; gặp 429 thì dừng.
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const [, , out, path = '/collections/all'] = process.argv;
(async () => {
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  const hs = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].filter((c) => c.querySelector('.product-card__swatch')).map((c) => c.querySelector('a[href*="/products/"]').getAttribute('href').split('/products/')[1].split('?')[0]));
  const res = [];
  for (const h of hs) {
    const r = await page.evaluate(async (h) => { const x = await fetch('/products/' + h + '.js'); if (x.status !== 200) return { status: x.status }; const p = await x.json(); const v = p.variants.find((v) => v.available) || p.variants[0]; return { status: 200, options: p.options.map((o) => o.name || o), first: p.images[0] && p.images[0].split('/').pop().split('?')[0], firstAlt: p.media[0] && p.media[0].alt, defOptions: v.options, defFeatured: v.featured_image && v.featured_image.src.split('/').pop().split('?')[0], defFeaturedPos: v.featured_image && v.featured_image.position, nVariants: p.variants.length, nImages: p.images.length }; }, h);
    res.push({ h, ...r });
    if (r.status === 429) break;
    await page.waitForTimeout(1500);
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
