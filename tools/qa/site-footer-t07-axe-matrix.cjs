// PRD-12b T07 AC-T07-A1: axe toan trang (khong gioi han selector) x /, /cart, /search?q=a x 375/1440 x scheme 1..4 (doi class color-scheme-N tren .site-footer).
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-t07-axe-matrix.cjs <out.json>
const fs = require('fs'), path = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const out = process.argv[2] || 'axe-matrix.json'; fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const PAGES = ['/', '/cart', '/search?q=a'];
(async () => {
  const res = { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], cells: [] };
  for (const p of PAGES) for (const vw of [375, 1440]) {
    const { browser, page } = await openPreview({ path: p, viewport: { width: vw, height: 900 } });
    const info = await page.evaluate(() => ({ footers: [...document.querySelectorAll('[id^="shopify-section-"]')].filter((e) => /footer/.test(e.id)).map((e) => e.id), hasSiteFooter: !!document.querySelector('.site-footer'), url: location.pathname + location.search }));
    for (const sc of [1, 2, 3, 4]) {
      await page.evaluate((sc) => { const f = document.querySelector('.site-footer'); if (f) f.className = f.className.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + sc; }, sc);
      const ax = await new AxeBuilder({ page }).withTags(res.tags).analyze();
      const viol = ax.violations.map((v) => {
        const nodes = v.nodes.map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 200) }));
        return { id: v.id, impact: v.impact, nodes };
      });
      const inFooter = (t) => /site-footer/.test(t);
      const cell = { page: p, vw, scheme: sc, info, total: viol.reduce((a, v) => a + v.nodes.length, 0), inFooter: 0, outside: 0, violations: viol };
      for (const v of viol) for (const n of v.nodes) { n.inFooter = inFooter(n.target); n.inFooter ? cell.inFooter++ : cell.outside++; }
      res.cells.push(cell);
      console.log(p, vw, 'scheme', sc, 'footer', cell.inFooter, 'outside', cell.outside, viol.map((v) => v.id).join(','));
    }
    await browser.close();
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
