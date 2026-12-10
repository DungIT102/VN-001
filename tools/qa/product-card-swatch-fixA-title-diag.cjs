// PRD-08b FIX-A: chan doan target-size .product-card__title (desktop UA 375): quet vi tri cuon sao cho tieu de s1 nam o y=-10..120 (duoi header dinh), ghi thong diep axe + phan tu che.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-card-swatch-fixA-title-diag.cjs <out.json> [width=375] [engine=chromium]
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const W = +(process.argv[3] || 375); const engine = process.argv[4] || 'chromium';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag22aa', 'wcag21aa', 'best-practice'];
(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: engine, viewport: { width: W, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup,[id*=newsletter]').forEach(e => e.remove())).catch(() => {});
  const out = { W, engine, scans: [] };
  for (const y of [-10, 0, 10, 20, 30, 40, 60, 90]) {
    // dat tieu de s1 tai viewport y (cuon xuong roi len 1 chut de header hien)
    await page.evaluate((y) => { const a = document.querySelector('[data-qa-case="s1"] a.product-card__title'); scrollTo(0, a.getBoundingClientRect().top + scrollY - y + 200); }, y);
    await page.waitForTimeout(150);
    await page.mouse.wheel(0, -200); await page.waitForTimeout(200);
    await settle(page, 'body');
    const info = await page.evaluate(() => { const a = document.querySelector('[data-qa-case="s1"] a.product-card__title'); const b = a.getBoundingClientRect(); const h = document.querySelector('header,.site-header'); const hb = h.getBoundingClientRect(); const cx = b.left + b.width / 2; return { titleTop: Math.round(b.top), titleH: Math.round(b.height), headerBottom: Math.round(hb.bottom), headerPos: getComputedStyle(h).position, topEls: [b.top + 2, b.top + b.height / 2].map(yy => { const e = document.elementFromPoint(cx, yy); return e && (e.tagName.toLowerCase() + '.' + (e.className + '').split(' ')[0]); }) }; });
    const r = await new AxeBuilder({ page }).exclude('#PBarNextFrame').withTags(TAGS).analyze();
    const ts = r.violations.filter(v => v.id.startsWith('target')).map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ t: n.target.join(' ').slice(-90), m: (n.any[0] || n.all[0] || n.none[0] || {}).message })) }));
    out.scans.push({ y, info, ts }); console.log(y, JSON.stringify(info), JSON.stringify(ts));
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await browser.close();
})().catch(e => { console.error(e.stack); process.exit(1); });
