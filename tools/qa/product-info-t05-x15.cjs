// PRD-17b T05 AC-T05-A1: chuoi x1,5 (title, vendor, option value, legend) o 320px, 0 cuon ngang; axe nghi.
// Chay tu tools/: QA_BASE=... STORE_PASSWORD=... node qa/product-info-t05-x15.cjs <outDir>
// Env: PI_PATHS = JSON {ten: "/products/<h>?view=qa-product-info"} (mac dinh P-ten + P-multi)
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const dir = process.argv[2] || '.'; fs.mkdirSync(dir, { recursive: true });
const PATHS = process.env.PI_PATHS ? JSON.parse(process.env.PI_PATHS) : {
  'P-ten': '/products/qa-ten-sizes?view=qa-product-info',
  'P-multi': '/products/short-sequinned-strappy-dress?view=qa-product-info' };
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
// Class cua nam khoi _product-* (PRD-30) + class cua khoi _product-info cu
const TITLE = '.main-product :is(.b-product-title__heading,.product-info__title)';
const VENDOR = '.main-product :is(.b-product-vendor__name,.product-info__vendor)';
const SEL = `${TITLE},${VENDOR},.variant-options__legend,.variant-options__label`;
const measure = (p) => p.evaluate(() => {
  const mp = document.querySelector('.main-product');
  const overflowing = [...mp.querySelectorAll('*')].filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 0.5)
    .slice(0, 8).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' sw=' + e.scrollWidth + ' cw=' + e.clientWidth);
  const over320 = [...mp.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > 320.5 && getComputedStyle(e).visibility !== 'hidden'; }).slice(0, 8).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' r=' + Math.round(e.getBoundingClientRect().right));
  return { docSW: document.documentElement.scrollWidth, mpSW: mp.scrollWidth, mpCW: mp.clientWidth, overflowing, over320 };
});
const stretch = (p, sel) => p.evaluate((sel) => {
  const done = []; const seen = new Set();
  document.querySelectorAll('.main-product').forEach((root) => root.querySelectorAll(sel).forEach((el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) {
      if (seen.has(t)) continue; seen.add(t); const s = t.nodeValue.trim(); if (!s) continue;
      t.nodeValue = t.nodeValue + ' ' + s.slice(-Math.ceil(s.length / 2)); done.push(s.slice(0, 30));
    }
  }));
  return done;
}, sel);
(async () => {
  const out = {};
  for (const [k, path] of Object.entries(PATHS)) {
    const o = (out[k] = { path });
    const { browser, page } = await openPreview({ path, viewport: { width: 320, height: 640 } });
    await page.addStyleTag({ content: '.shopify-pc__banner__btns,.shopify-pc__banner__dialog,#shopify-pc__banner{display:none!important}' });
    await settle(page);
    o.counts = await page.evaluate(([title, vendor]) => ({ title: document.querySelectorAll(title).length, vendor: document.querySelectorAll(vendor).length, legends: document.querySelectorAll('.main-product .variant-options__legend').length, legendValues: document.querySelectorAll('.main-product .variant-options__legend-value').length, labels: document.querySelectorAll('.main-product .variant-options__label').length }), [TITLE, VENDOR]);
    o.base = await measure(page);
    const ax = await new AxeBuilder({ page }).include('.main-product').exclude('iframe').withTags(TAGS).analyze();
    o.axeRest = ax.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ') + ' :: ' + x.html.slice(0, 120)) }));
    o.stretched = await stretch(page, SEL); await settle(page);
    o.x15 = await measure(page);
    await page.screenshot({ path: dir + '/' + k + '-x15.png', fullPage: true });
    await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => { e.appendChild(document.createTextNode('Supercalifragilistic')); }), `${TITLE},${VENDOR},.main-product .variant-options__legend-value`);
    await settle(page); o.x15LongWord = await measure(page);
    await page.screenshot({ path: dir + '/' + k + '-x15-longword.png', fullPage: true });
    await browser.close();
  }
  fs.writeFileSync(dir + '/result.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
