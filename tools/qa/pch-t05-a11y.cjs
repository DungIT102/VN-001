/**
 * PRD-08c product-card-hover Task.05: AC-T05-A1 (320 reflow, long strings), AC-T05-A2 (computed + contrast before/after), axe 1440/375.
 * Chạy từ tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t05-a11y.cjs <outDir>
 * "Trước" mô phỏng: ô size bỏ body-xs + class qa-before (fs-xs/lh-xs); nút "+" thêm lại class color-* của .product-card__action.
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
const rgba = (s) => (String(s).match(/rgba?\(([^)]+)\)/) || [, '0,0,0,1'])[1].split(',').map((n) => parseFloat(n));
const over = (fg, bg) => { const a = fg.length > 3 ? fg[3] : 1; return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)); };

async function open(vp) {
  const m = await openPreview({ path: '/collections/all', viewport: vp });
  const p = m.page;
  await p.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {});
  await p.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  await p.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-product-card]')];
    const g = cards.find((c) => c.querySelector('.product-card__size'));
    const a = cards.find((c) => c.querySelector('.product-card__icon--add'));
    if (g) g.setAttribute('data-qa-grid', ''); if (a) a.setAttribute('data-qa-add', '');
  });
  return m;
}
const hover = async (p, sel) => {
  await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await settle(p, sel);
  const b = await p.locator(`${sel} .product-card__media`).first().boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(300); await settle(p, sel);
};
const axe = async (p, sel) => (await new AxeBuilder({ page: p }).include(sel).withTags(TAGS).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 2).map((n) => n.target.join(' ')) }));

const measureCell = (p) => p.evaluate(() => {
  const el = document.querySelector('[data-qa-grid] .product-card__size:not(:disabled)');
  const cs = getComputedStyle(el);
  const bgs = []; let n = el; let bg = [];
  const cells = [...document.querySelectorAll('[data-qa-grid] .product-card__size')];
  return { fontSize: cs.fontSize, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, fontWeight: cs.fontWeight, fontFamily: cs.fontFamily, textTransform: cs.textTransform, color: cs.color, bg: cs.backgroundColor, clipped: cells.filter((c) => c.scrollWidth > c.clientWidth).length, cells: cells.length, cellW: el.getBoundingClientRect().width, cls: el.className };
});
const measureAdd = (p) => p.evaluate(() => {
  const el = document.querySelector('[data-qa-add] .product-card__icon--add');
  const cs = getComputedStyle(el);
  const eff = []; for (let n = el; n; n = n.parentElement) eff.push(getComputedStyle(n).backgroundColor);
  return { color: cs.color, bg: cs.backgroundColor, borderColor: cs.borderTopColor, borderW: cs.borderTopWidth, bgChain: eff.slice(0, 6), cls: el.className, actionCls: el.closest('.product-card__action')?.className };
});
const toBefore = (p) => p.evaluate(() => {
  if (!document.getElementById('qa-before-style')) { const s = document.createElement('style'); s.id = 'qa-before-style'; s.textContent = '.qa-before{font-size:var(--stf-fs-xs)!important;line-height:var(--stf-lh-xs)!important}'; document.head.append(s); }
  document.querySelectorAll('[data-qa-grid] .product-card__size').forEach((c) => { c.classList.remove('body-xs'); c.classList.add('qa-before'); });
  const add = document.querySelector('[data-qa-add] .product-card__icon--add'); const act = add.closest('.product-card__action');
  const sch = [...act.classList].filter((c) => /^color-/.test(c)); add.classList.add(...sch); return sch;
});
const toAfter = (p) => p.evaluate(() => {
  document.querySelectorAll('[data-qa-grid] .product-card__size').forEach((c) => { c.classList.add('body-xs'); c.classList.remove('qa-before'); });
  const add = document.querySelector('[data-qa-add] .product-card__icon--add'); const act = add.closest('.product-card__action');
  add.classList.remove(...[...act.classList].filter((c) => /^color-/.test(c)));
});
const contrastOf = (m) => { const bg = rgba(m.bg); const base = over(bg, [255, 255, 255]); return +cr(over(rgba(m.color), base), base).toFixed(2); };

(async () => {
  const res = {};
  // A2 computed + contrast + clipped before/after
  res.A2 = {};
  for (const vp of [{ width: 1440, height: 900, n: '1440' }, { width: 375, height: 800, n: '375' }]) {
    const { browser, page: p } = await open(vp);
    const r = (res.A2[vp.n] = {});
    await hover(p, '[data-qa-grid]');
    r.cellAfter = await measureCell(p);
    await p.screenshot({ path: `${outDir}/grid-after-${vp.n}.png` });
    await hover(p, '[data-qa-add]');
    r.addAfter = await measureAdd(p);
    r.schemeClasses = await toBefore(p); await settle(p);
    r.addBefore = await measureAdd(p);
    await hover(p, '[data-qa-grid]');
    r.cellBefore = await measureCell(p);
    await p.screenshot({ path: `${outDir}/grid-before-${vp.n}.png` });
    const props = ['fontSize', 'lineHeight', 'letterSpacing', 'fontWeight', 'fontFamily', 'textTransform', 'color', 'bg'];
    r.cellDiff = props.filter((k) => r.cellBefore[k] !== r.cellAfter[k]).map((k) => ({ k, before: r.cellBefore[k], after: r.cellAfter[k] }));
    r.addDiff = ['color', 'bg', 'borderColor', 'borderW'].filter((k) => r.addBefore[k] !== r.addAfter[k]).map((k) => ({ k, before: r.addBefore[k], after: r.addAfter[k] }));
    r.contrast = { cellBefore: contrastOf(r.cellBefore), cellAfter: contrastOf(r.cellAfter), addBefore: contrastOf(r.addBefore), addAfter: contrastOf(r.addAfter) };
    await toAfter(p); await settle(p);
    await browser.close();
  }
  // axe (after state, hover)
  res.axe = {};
  for (const vp of [{ width: 1440, height: 900, n: '1440' }, { width: 375, height: 800, n: '375' }]) {
    const { browser, page: p } = await open(vp);
    await hover(p, '[data-qa-grid]'); const g = await axe(p, '[data-qa-grid]');
    await hover(p, '[data-qa-add]'); const a = await axe(p, '[data-qa-add]');
    res.axe[vp.n] = { grid: g, add: a };
    await browser.close();
  }
  // A1 at 320
  {
    const { browser, page: p } = await open({ width: 320, height: 700 });
    const a1 = (res.A1 = {});
    await hover(p, '[data-qa-grid]');
    a1.before = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    await p.evaluate(() => {
      const card = document.querySelector('[data-qa-grid]');
      const cell = card.querySelector('.product-card__size:not(:disabled)'); cell.textContent = 'Extra large';
      const w = document.createTreeWalker(card, NodeFilter.SHOW_TEXT); const ns = []; while (w.nextNode()) ns.push(w.currentNode);
      ns.forEach((n) => { const t = n.textContent.trim(); if (t && n.parentElement !== cell && !/^(script|style)$/i.test(n.parentElement.tagName)) n.textContent = n.textContent + ' ' + t.slice(0, Math.ceil(t.length / 2)); });
      card.querySelectorAll('[aria-label]').forEach((e) => { const t = e.getAttribute('aria-label'); e.setAttribute('aria-label', t + ' ' + t.slice(0, Math.ceil(t.length / 2))); });
    });
    await settle(p, '[data-qa-grid]');
    a1.after = await p.evaluate(() => {
      const card = document.querySelector('[data-qa-grid]'); const set = card.querySelector('.product-card__sizes-set'); const cell = card.querySelector('.product-card__size:not(:disabled)');
      const cr = card.getBoundingClientRect(), sr = set.getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bodySw: document.body.scrollWidth, setRight: sr.right, cardRight: cr.right, setSw: set.scrollWidth, setCw: set.clientWidth, cellText: cell.textContent, cellSw: cell.scrollWidth, cellCw: cell.clientWidth, cellOverflow: getComputedStyle(cell).overflow, textOverflow: getComputedStyle(cell).textOverflow };
    });
    await p.screenshot({ path: `${outDir}/a1-320.png` });
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
