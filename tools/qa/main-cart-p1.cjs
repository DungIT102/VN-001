// PRD-18 main-cart T01b-P1: anh dong 1 eager / dong 2 lazy, width+height, node/dong <= 30, aside <= 60 (khong tinh .payment-icons). Chromium 1440x900, F1 /cart.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... [CART_VARIANT_IDS=a,b,c] MSYS_NO_PATHCONV=1 node qa/main-cart-p1.cjs
// Thieu CART_VARIANT_IDS: seed 4 dong, chon 2 variant, dong 1 la variant co featured_image.
const { openPreview, safeGoto } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
(async () => {
  const { browser, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 } });
  try {
    let ids = process.env.CART_VARIANT_IDS ? process.env.CART_VARIANT_IDS.split(',').map(Number) : null;
    if (!ids) { const c = await seedCart(page, { lines: 4 }); ids = c.items.map((i) => i.variant_id); }
    const probe = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()));
    const imgOf = (id) => probe.items.find((i) => i.variant_id === id)?.featured_image?.url;
    const withImg = ids.filter((id) => imgOf(id));
    const noImg = ids.filter((id) => !imgOf(id));
    const order = withImg.length ? [withImg[0], ...withImg.slice(1).concat(noImg)].slice(0, 2) : ids.slice(0, 2);
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    const cart = await seedCart(page, { lines: 2, variantIds: order });
    await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
    const r = await page.evaluate(() => {
      const lis = [...document.querySelectorAll('[data-cart-items] > li')];
      const aside = document.querySelector('.main-cart aside');
      const piNodes = [...aside.querySelectorAll('.payment-icons')].reduce((n, e) => n + 1 + e.querySelectorAll('*').length, 0);
      const all = aside.querySelectorAll('*').length;
      return {
        lines: lis.map((li) => ({ nodes: li.querySelectorAll('*').length, imgs: [...li.querySelectorAll('img')].map((i) => ({ loading: i.getAttribute('loading'), width: i.getAttribute('width'), height: i.getAttribute('height') })) })),
        asideAll: all, paymentIconsNodes: piNodes, asideWithoutPI: all - piNodes,
      };
    });
    r.cartLines = cart.items.length; r.variantOrder = order;
    const [a, b] = r.lines;
    r.pass = r.cartLines === 2 && a.imgs.length > 0 && a.imgs[0].loading === 'eager' && b.imgs.every((i) => i.loading === 'lazy') && r.lines.every((l) => l.nodes <= 30 && l.imgs.every((i) => i.width && i.height)) && r.asideWithoutPI <= 60;
    console.log(JSON.stringify(r, null, 2));
    process.exitCode = r.pass ? 0 : 1;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(3); });
