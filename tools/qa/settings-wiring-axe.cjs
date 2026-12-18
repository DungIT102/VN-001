/**
 * settings-wiring-axe.cjs — FIX-31 AC-T0102-A1: axe (wcag2a,wcag2aa,wcag21aa,wcag22aa,best-practice) trên ô nhập + .product-card
 * ở 375 và 1440, vị trí nghỉ (cuộn từng node bị báo vào giữa, đo lại 1 lần), tên truy cập 2 nút icon thẻ trên /collections/all
 * (icon đầu tiên có mặt của mỗi loại; thẻ đầu có thể là "Choose options" không có nút add).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<env> CART_VARIANT_IDS=<id> MSYS_NO_PATHCONV=1 node qa/settings-wiring-axe.cjs <outDir> <tag> [widths=375,1440]
 * Ghi <outDir>/axe-<tag>.json; ảnh <outDir>/<tag>-card.png, <tag>-newsletter.png (1440).
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const outDir = process.argv[2]; const tag = process.argv[3] || 'l1';
const widths = (process.argv[4] || '375,1440').split(',').map(Number);
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PAGES = [
  ['/collections/all', ['.product-card', '.facet-filters__select', '.facet-filters__price-input', 'input[type=search]']],
  ['/products/heeled-sandals', ['.quantity-input__field']],
  ['/', ['.newsletter-form__input']],
  ['/cart', ['.cart-note__field']],
  ['/search?q=a', ['input[type=search]', '.product-card']],
];
async function run(page, inc) {
  const present = [];
  for (const s of inc) if (await page.locator(s).count()) present.push(s);
  if (!present.length) return { present, violations: [] };
  let b = new AxeBuilder({ page }).withTags(TAGS);
  present.forEach((s) => { b = b.include(s); });
  return { present, violations: (await b.analyze()).violations };
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const res = { tag, date: new Date().toISOString(), cells: [], names: null };
  for (const w of widths) {
    for (const [p, inc] of PAGES) {
      const { browser, page } = await openPreview({ path: '/', viewport: { width: w, height: w < 600 ? 812 : 900 }, noPopup: true });
      try {
        if (p === '/cart') { try { await seedCart(page, { lines: 1 }); } catch (e) { res.seedErr = String(e); } }
        await page.goto((process.env.QA_BASE || '') + p, { waitUntil: 'load' });
        await settle(page);
        const r = await run(page, inc);
        let rest = null;
        if (r.violations.length) {
          for (const v of r.violations) for (const n of v.nodes) {
            try { await page.locator(n.target[n.target.length - 1]).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); } catch (e) { /* node không cuộn được */ }
          }
          await settle(page);
          rest = await run(page, inc);
        }
        const fin = rest || r;
        res.cells.push({ page: p, width: w, present: r.present, first: r.violations.map((v) => v.id), atRest: fin.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => ({ target: n.target, html: n.html.slice(0, 160), summary: n.failureSummary })) })) });
        if (p === '/collections/all' && w === 1440) {
          res.names = {};
          for (const [k, sel] of [['add', '.product-card__icon--add'], ['quickView', '.product-card__icon--quick-view']]) {
            const l = page.locator(sel).first();
            res.names[k] = (await l.count()) ? { ariaLabel: await l.getAttribute('aria-label'), snapshot: await l.ariaSnapshot().catch((e) => String(e)) } : null;
          }
          const card = page.locator('.product-card').first();
          await card.scrollIntoViewIfNeeded(); await settle(page);
          await card.screenshot({ path: path.join(outDir, tag + '-card.png') });
        }
        if (p === '/' && w === 1440) {
          const n = page.locator('.newsletter-form').first();
          if (await n.count()) { await n.scrollIntoViewIfNeeded(); await settle(page); await n.screenshot({ path: path.join(outDir, tag + '-newsletter.png') }); }
        }
      } finally { await browser.close(); }
    }
  }
  fs.writeFileSync(path.join(outDir, 'axe-' + tag + '.json'), JSON.stringify(res, null, 1));
  for (const c of res.cells) console.log(c.width, c.page, c.present.join('|'), 'first:', c.first.join(',') || '-', 'rest:', c.atRest.map((v) => v.id + '(' + v.impact + ')').join(',') || '0');
  console.log(res.seedErr || 'seed ok', JSON.stringify(res.names));
})().catch((e) => { console.error(e); process.exit(1); });
