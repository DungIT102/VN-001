// PRD-12b T02b N2: accordion Links mobile (instance C, index 2) mo/dong: chong, tran, chieu cao.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-footer-accordion.cjs [width=375]
const { openPreview } = require('./preview.cjs');
(async () => {
  const w = +(process.argv[2] || 375);
  const { page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: w, height: 800 } });
  await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
  const res = await page.evaluate(async () => {
    const s = document.querySelectorAll('.site-footer')[2]; const d = s.querySelector('details'); const out = [];
    const snap = (t) => {
      const kids = [...s.querySelectorAll('.site-footer__block,.site-footer__bottom')].map((e) => { const b = e.getBoundingClientRect(); return [+b.top.toFixed(1), +b.bottom.toFixed(1)]; });
      let overlap = 0; for (let i = 1; i < kids.length; i++) if (kids[i][0] < kids[i - 1][1] - 0.5) overlap++;
      const sm = d.querySelector('summary').getBoundingClientRect(); const nav = d.querySelector('ul'); const nb = nav && nav.getBoundingClientRect();
      out.push({ t, open: d.open, kids, overlap, sum: [sm.top, sm.bottom], list: nb && [nb.top, nb.bottom], listOverSummary: nb && d.open ? nb.top < sm.bottom - 0.5 : false, secH: s.getBoundingClientRect().height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth });
    };
    d.open = false; snap('closed');
    d.querySelector('summary').click(); await new Promise((r) => setTimeout(r, 400)); snap('opened');
    d.querySelector('summary').click(); await new Promise((r) => setTimeout(r, 400)); snap('closed2');
    return out;
  });
  console.log(JSON.stringify(res));
  process.exit(0);
})();
