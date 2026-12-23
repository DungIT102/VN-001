// PRD-18 main-cart Task.02 T02-N1/N2: khop thiet ke 1440 (rect/computed) + 1 cot < 768 (scrollWidth, ten dai xuong dong). Chromium qua proxy.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... [CART_VARIANT_IDS=a,b] MSYS_NO_PATHCONV=1 node qa/main-cart-fidelity.cjs <outDir>
// F1 = /cart gio 2 dong (dong 1 co anh); F2 = /cart?view=qa-main-cart gio 1 dong, ten dai 120 ky tu (thieu du lieu that -> chen vao DOM, ghi longNameInjected).
// Thieu CART_VARIANT_IDS: seed 4 dong (MOT request), in id ra stderr. Ghi <outDir>/fidelity.json + anh. Thoat 0 PASS, 1 FAIL, 3 loi chay.
// So voi so do anh Card-template.png (uoc luong) va gia tri token da quyet (spec 13). Chenh anh chi la thong tin.
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const OUT = process.argv[2] || path.join(__dirname, '.state', 'main-cart-fidelity');
fs.mkdirSync(OUT, { recursive: true });
const r1 = (n) => Math.round(n * 10) / 10;

const measure = (page) => page.evaluate(() => {
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +(b.y + scrollY).toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  const cs = (el, props) => { if (!el) return null; const s = getComputedStyle(el); const o = {}; props.forEach((p) => { o[p] = s[p]; }); return o; };
  const root = document.querySelector('.main-cart');
  const q = (s, from = root) => from.querySelector(s);
  const li = q('[data-cart-items] > li');
  const head = [...root.querySelectorAll('.main-cart__head > span')];
  const stepper = li && (q('.quantity-input', li) || q('[class*="quantity"]', li));
  const name = li && q('.cart-line-item__name', li);
  const nameText = li && q('.cart-line-item__name', li);
  const aside = q('aside.main-cart__summary');
  const h1 = q('h1');
  const btn = q('.cart-checkout__button');
  const note = q('.cart-note__field') || q('textarea');
  const lh = (el) => { if (!el) return null; const s = getComputedStyle(el); return parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2; };
  return {
    vw: innerWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth,
    root: rect(root), h1: { ...rect(h1), ...cs(h1, ['fontSize', 'textAlign', 'fontWeight', 'letterSpacing', 'textTransform']), centerOffset: h1 ? +((h1.getBoundingClientRect().x + h1.getBoundingClientRect().width / 2) - (root.getBoundingClientRect().x + root.getBoundingClientRect().width / 2)).toFixed(1) : null },
    form: rect(q('.main-cart__form')), lines: rect(q('.main-cart__lines')),
    formCols: cs(q('.main-cart__form'), ['gridTemplateColumns', 'columnGap']),
    head: head.map((s) => ({ text: s.textContent.trim(), ...rect(s), display: getComputedStyle(s).display, textAlign: getComputedStyle(s).textAlign })),
    headRow: rect(q('.main-cart__head')), headStyle: cs(q('.main-cart__head'), ['display', 'borderBottomWidth', 'borderBottomColor', 'paddingBottom']),
    line: rect(li), lineStyle: cs(li, ['gridTemplateColumns', 'columnGap', 'paddingTop', 'paddingBottom', 'borderBottomWidth']),
    media: rect(q('.cart-line-item__media', li)), img: rect(q('img', li)),
    name: { ...rect(name), lines: name ? Math.round(name.getBoundingClientRect().height / lh(name)) : null, ...cs(name, ['fontSize', 'fontWeight', 'textTransform', 'lineHeight']) },
    nameScroll: name ? { scrollWidth: name.scrollWidth, clientWidth: name.clientWidth } : null,
    variant: rect(q('.cart-line-item__variant', li)),
    actions: rect(q('.cart-line-item__actions', li)), stepper: rect(stepper), stepperStyle: cs(stepper, ['borderTopWidth', 'borderTopColor']),
    remove: rect(q('.cart-line-item__remove', li)),
    price: { ...rect(q('.cart-line-item__price', li)), textAlign: cs(q('.cart-line-item__price', li), ['textAlign']).textAlign },
    aside: rect(aside), asideStyle: cs(aside, ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderTopColor', 'backgroundColor', 'borderRadius', 'rowGap']),
    asideKids: aside ? [...aside.children].map((c) => ({ cls: c.className.toString().slice(0, 30), ...rect(c) })) : [],
    note: rect(note), noteLabel: rect(q('.cart-note__label')), noteStyle: cs(note, ['borderTopWidth', 'borderTopColor', 'borderRadius']),
    totalsRows: [...root.querySelectorAll('.sn-cart-summary__row')].map((e) => ({ cls: e.className.slice(0, 40), ...rect(e) })),
    taxes: rect(q('.sn-cart-summary__taxes')), taxesAlign: cs(q('.sn-cart-summary__taxes'), ['textAlign']),
    btn: { ...rect(btn), ...cs(btn, ['backgroundColor', 'color', 'borderRadius', 'fontWeight', 'textTransform']) },
    payTitle: rect(q('.cart-payment__title')), pay: rect(q('.cart-payment')),
    asideSticky: aside ? getComputedStyle(aside).position : null,
    docOrder: root.querySelector('.main-cart__lines') && aside ? (root.querySelector('.main-cart__lines').compareDocumentPosition(aside) & Node.DOCUMENT_POSITION_FOLLOWING ? 'lines-before-summary' : 'summary-before-lines') : null,
  };
});

const absorb = async (page, vw, vh, tag, shot) => {
  await page.setViewportSize({ width: vw, height: vh });
  await settle(page, '.main-cart');
  const m = await measure(page);
  if (shot) await page.screenshot({ path: path.join(OUT, tag + '.png'), fullPage: false });
  return m;
};

(async () => {
  const { browser, context, page } = await openPreview({ path: '/cart', viewport: { width: 1440, height: 900 } });
  const res = { date: new Date().toISOString(), base: process.env.QA_BASE, notes: [] };
  try {
    await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) { /* sandbox */ } });
    // Seed: dong 1 phai co anh
    let ids = process.env.CART_VARIANT_IDS ? process.env.CART_VARIANT_IDS.split(',').map(Number) : null;
    if (!ids) { const c = await seedCart(page, { lines: 4 }); ids = c.items.map((i) => i.variant_id); }
    const probe = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()));
    const imgOf = (id) => probe.items.find((i) => i.variant_id === id)?.featured_image?.url;
    const withImg = ids.filter((id) => imgOf(id));
    const noImg = ids.filter((id) => !imgOf(id));
    const order = withImg.length ? [withImg[0], ...withImg.slice(1).concat(noImg)].slice(0, 2) : ids.slice(0, 2);
    res.cartVariantIds = ids; res.f1VariantOrder = order;
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    const cart = await seedCart(page, { lines: 2, variantIds: order });
    res.f1Lines = cart.items.length;
    await safeGoto(page, new URL('/cart', page.url()).href, { waitUntil: 'load' });
    await page.addStyleTag({ content: '#shopify-section-newsletter-popup,newsletter-popup{display:none!important}' }).catch(() => {});

    res.f1 = {};
    for (const [vw, vh] of [[1440, 900], [1024, 768], [768, 900], [767, 900], [375, 812], [320, 568]]) {
      res.f1[vw] = await absorb(page, vw, vh, 'f1-' + vw, true);
    }
    await absorb(page, 1440, 900, 'f1-1440-full-tmp', false);
    await page.screenshot({ path: path.join(OUT, 'f1-1440-full.png'), fullPage: true });

    // F2 : 1 dong, ten 120 ky tu
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    await seedCart(page, { lines: 1, variantIds: [order[0]] });
    await safeGoto(page, new URL('/cart?view=qa-main-cart', page.url()).href, { waitUntil: 'load' });
    const nm = await page.evaluate(() => { const n = document.querySelector('.cart-line-item__name'); return n ? n.textContent.trim().length : -1; });
    res.f2 = { realNameLength: nm };
    const long = 'Seashell clutch bag extra long product title with many words to test wrapping behaviour on narrow columns ok'.padEnd(120, 'x').slice(0, 120);
    await page.evaluate((t) => { const n = document.querySelector('.cart-line-item__name'); const a = n.querySelector('a') || n; a.textContent = t; }, long);
    res.f2.longNameInjected = true; res.f2.injectedLength = long.length;
    for (const [vw, vh] of [[1440, 900], [375, 812], [320, 568]]) {
      res.f2[vw] = await absorb(page, vw, vh, 'f2-' + vw, true);
    }
    // F1 ten dai 120 ky tu o 375/320 cung kiem tra: da lam o F2.
    // Kiem tu dong (nguong 4 px; thiet ke = so do anh; chenh do token da quyet ghi rieng o bao cao)
    const near = (a, b, t = 4) => Math.abs(a - b) <= t;
    const d = res.f1[1440];
    const hp = d.head[0], hq = d.head[1], ht = d.head[2];
    const qtyCenter = d.actions.x + d.actions.w / 2;
    res.checks = {
      'N1 head cung hang (Product/Quantity/Total cung y)': near(hp.y, hq.y, 2) && near(hp.y, ht.y, 2),
      'N1 head Quantity can tam cot so luong': near(hq.x + hq.w / 2, qtyCenter),
      'N1 head Total can phai khop gia dong': near(ht.x + ht.w, d.price.x + d.price.w),
      'N1 khung tom tat 416 +-4': near(d.aside.w, 416),
      'N1 dem khung tom tat 40': parseFloat(d.asideStyle.paddingLeft) === 40,
      'N1 stepper 105x32 +-4': near(d.stepper.w, 105) && near(d.stepper.h, 32),
      'N1 nut checkout 335x45 +-4': near(d.btn.w, 335) && near(d.btn.h, 45),
      'N1 anh dong 88x110': near(d.img.w, 88, 1) && near(d.img.h, 110, 1),
      'N1 h1 56px can giua': d.h1.fontSize === '56px' && Math.abs(d.h1.centerOffset) <= 4,
    };
    for (const k of ['375', '320']) {
      res.checks['N2 F1 ' + k + ' scrollWidth<=clientWidth'] = res.f1[k].scrollWidth <= res.f1[k].clientWidth;
      res.checks['N2 F2 ' + k + ' scrollWidth<=clientWidth'] = res.f2[k].scrollWidth <= res.f2[k].clientWidth;
      res.checks['N2 F2 ' + k + ' bang truoc tom tat, ten xuong dong'] = res.f2[k].docOrder === 'lines-before-summary' && res.f2[k].name.lines > 1 && res.f2[k].nameScroll.scrollWidth <= res.f2[k].nameScroll.clientWidth;
    }
    res.pass = Object.values(res.checks).every(Boolean);
    fs.writeFileSync(path.join(OUT, 'fidelity.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify({ out: OUT, pass: res.pass, checks: res.checks }, null, 1));
    process.exitCode = res.pass ? 0 : 1;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(3); });
