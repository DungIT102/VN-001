// PRD-18 main-cart T01a: baseline/so sanh logo thanh toan trong .site-footer (trang "/", 1440x900 va 375x812).
// Do: so li, outerHTML tung SVG, rect (lam tron 0,5 px), gap list, ten AX list + tung SVG (CDP), axe gioi han .site-footer.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 \
//   node qa/payment-icons-footer.cjs --mode baseline [--out qa/.state/payment-icons-footer-baseline.json] [--path /]
//   node qa/payment-icons-footer.cjs --mode compare  [--baseline qa/.state/payment-icons-footer-baseline.json] [--path /]
// compare: thoat 0 PASS / 1 FAIL (khac so li, SVG, rect, gap, ten AX, so vi pham axe) / 3 loi chay.
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MODE = arg('mode', 'baseline');
const DEF = path.join(__dirname, '.state', 'payment-icons-footer-baseline.json');
const OUT = arg('out', DEF);
const BASE = arg('baseline', DEF);
const PATH = arg('path', '/');
const VPS = [{ name: '1440', width: 1440, height: 900 }, { name: '375', width: 375, height: 812 }];
const r05 = (n) => Math.round(n * 2) / 2;

async function measure(vp) {
  const { browser, context, page } = await openPreview({ path: PATH, viewport: { width: vp.width, height: vp.height } });
  try {
    await context.addInitScript(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
    await page.reload({ waitUntil: 'load' });
    await page.evaluate(() => document.querySelector('.site-footer')?.scrollIntoView({ block: 'end' }));
    await settle(page, '.site-footer');
    const dom = await page.evaluate((r05src) => {
      const r05 = eval(r05src);
      const list = document.querySelector('.site-footer__payment');
      if (!list) return { listFound: false, liCount: 0 };
      const rc = (el) => { const b = el.getBoundingClientRect(); return [b.x + scrollX, b.y + scrollY, b.width, b.height].map(r05); };
      const cs = getComputedStyle(list);
      return {
        listFound: true, liCount: list.querySelectorAll('li').length, listRect: rc(list),
        gap: { columnGap: cs.columnGap, rowGap: cs.rowGap, display: cs.display },
        listAria: { role: list.getAttribute('role'), label: list.getAttribute('aria-label') },
        icons: [...list.querySelectorAll('li')].map((li) => {
          const svg = li.querySelector('svg');
          return { svgHtml: svg ? svg.outerHTML : null, liRect: rc(li), svgRect: svg ? rc(svg) : null };
        }),
      };
    }, r05.toString());
    const ax = { list: null, svgs: [] };
    if (dom.listFound) {
      const cdp = await context.newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const byDom = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].length, sel);
      const { root } = await cdp.send('DOM.getDocument');
      const q = async (sel) => (await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: sel })).nodeIds;
      const axOf = async (nodeId) => {
        const { node } = await cdp.send('DOM.describeNode', { nodeId });
        const n = nodes.find((x) => x.backendDOMNodeId === node.backendNodeId);
        return n ? { role: n.role?.value, name: n.name?.value ?? '', ignored: !!n.ignored } : { role: null, name: null, ignored: true };
      };
      ax.list = await axOf((await q('.site-footer__payment'))[0]);
      for (const id of await q('.site-footer__payment svg')) ax.svgs.push(await axOf(id));
      ax.domSvgCount = await byDom('.site-footer__payment svg');
    }
    await settle(page, '.site-footer');
    const res = await new AxeBuilder({ page }).include('.site-footer').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    return { ...dom, ax, axe: { violations: res.violations.length, ids: res.violations.map((v) => `${v.id}:${v.nodes.length}`) } };
  } finally { await browser.close(); }
}

(async () => {
  const data = { date: new Date().toISOString(), path: PATH, viewports: {} };
  for (const vp of VPS) data.viewports[vp.name] = await measure(vp);
  if (MODE === 'baseline') {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(data, null, 2));
    for (const k in data.viewports) { const v = data.viewports[k]; console.log(k, 'li=', v.liCount, 'axe=', v.axe.violations, JSON.stringify(v.ax)); }
    console.log('OUT', path.resolve(OUT));
    return;
  }
  const base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
  const diffs = [];
  for (const k in base.viewports) {
    const strip = (v) => JSON.stringify({ ...v, axe: { violations: v.axe.violations, ids: v.axe.ids } });
    if (strip(base.viewports[k]) !== strip(data.viewports[k])) diffs.push(k);
  }
  console.log(diffs.length ? `FAIL: khac o ${diffs.join(',')}` : 'PASS');
  process.exit(diffs.length ? 1 : 0);
})().catch((e) => { console.error(e.message || e); process.exit(3); });
