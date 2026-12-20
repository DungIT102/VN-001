/**
 * settings-audit-fixes-a11y.cjs — FIX-33 AC-T01-02-A1/A1b: axe (wcag2a,wcag2aa,wcag21aa,wcag22aa,best-practice) trên /collections/all,
 * /products/heeled-sandals (cuộn tới recommendations), / với drawer mở; 375 và 1440; vị trí nghỉ; 320px scrollWidth<=clientWidth
 * (html + vùng cuộn drawer); ảnh focus thẻ cuối hàng đầu và thẻ cuối lưới (1440).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9250 STORE_PASSWORD=<env> CART_VARIANT_IDS=<id> MSYS_NO_PATHCONV=1 node qa/settings-audit-fixes-a11y.cjs <outDir> <tag>
 * Ghi <outDir>/a11y-<tag>.json và ảnh <outDir>/<tag>-focus-*.png
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');
const outDir = process.argv[2]; const tag = process.argv[3] || 'c1';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const BASE = process.env.QA_BASE || '';
const sum = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => ({ target: n.target, html: n.html.slice(0, 160), summary: n.failureSummary, related: (n.any || []).flatMap((a) => (a.relatedNodes || []).map((x) => x.target.join(' '))) })) }));
async function axe(page) {
  let r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const first = r.violations.map((v) => v.id);
  let rest = null;
  if (r.violations.length) {
    for (const v of r.violations) for (const n of v.nodes) {
      try { await page.locator(n.target[n.target.length - 1]).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); } catch (e) { /* node không cuộn được */ }
    }
    await settle(page, 'body');
    rest = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  }
  return { first, atRest: sum(rest || r) };
}
async function openMenu(page) {
  const b = await page.locator('.site-header__menu').first().boundingBox().catch(() => null);
  if (!b) return false;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.locator('.menu-drawer__link, .menu-drawer__summary').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  await settle(page, 'body');
  return true;
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const res = { tag, date: new Date().toISOString(), axe: [], reflow320: [], focus: {} };
  const pages = [['/collections/all', 'plp'], ['/products/heeled-sandals', 'pdp'], ['/', 'home-drawer']];
  for (const w of [375, 1440]) for (const [p, k] of pages) {
    const { browser, page } = await openPreview({ path: '/', viewport: { width: w, height: w < 600 ? 812 : 900 }, noPopup: true, contextOptions: w === 375 ? { isMobile: true, hasTouch: true } : {} });
    try {
      await page.goto(BASE + p, { waitUntil: 'load' }); await settle(page, 'body');
      let note = '';
      if (k === 'pdp') {
        const rec = page.locator('product-recommendations, .product-recommendations').first();
        await rec.scrollIntoViewIfNeeded().catch(() => {});
        await page.locator('.product-recommendations .product-card').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => { note = 'recs không nạp'; });
        await settle(page, 'body');
      }
      if (k === 'home-drawer') { const ok = await openMenu(page); if (!ok) note = 'không có nút Menu hiển thị'; }
      const r = note === 'không có nút Menu hiển thị' ? null : await axe(page);
      res.axe.push({ page: p, kind: k, width: w, note, ...(r || {}) });
    } finally { await browser.close(); }
  }
  for (const [p, k] of pages) {
    const { browser, page } = await openPreview({ path: '/', viewport: { width: 320, height: 800 }, noPopup: true, contextOptions: { isMobile: true, hasTouch: true } });
    try {
      await page.goto(BASE + p, { waitUntil: 'load' }); await settle(page, 'body');
      if (k === 'pdp') { await page.locator('.product-recommendations').first().scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(2000); await settle(page, 'body'); }
      const m = { page: p, html: await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]) };
      if (k === 'home-drawer') {
        m.opened = await openMenu(page);
        m.htmlOpen = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        m.drawer = await page.evaluate(() => {
          const d = document.querySelector('.menu-drawer__panel, .menu-drawer');
          const out = [];
          document.querySelectorAll('.menu-drawer, .menu-drawer *').forEach((e) => { if (e.scrollWidth > e.clientWidth + 0 && getComputedStyle(e).overflowX !== 'visible') out.push([e.className, e.scrollWidth, e.clientWidth]); });
          const sc = [...document.querySelectorAll('.menu-drawer *')].filter((e) => e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => [e.className, e.scrollWidth, e.clientWidth]);
          return { dialogW: d && [d.scrollWidth, d.clientWidth], overflowX: out, scrollers: sc };
        });
      }
      res.reflow320.push(m);
    } finally { await browser.close(); }
  }
  {
    const { browser, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 }, noPopup: true });
    try {
      await page.goto(BASE + '/collections/all', { waitUntil: 'load' }); await settle(page, 'body');
      const cards = await page.evaluate(() => {
        const c = [...document.querySelectorAll('.product-card')];
        const tops = c.map((e) => Math.round(e.getBoundingClientRect().top + scrollY));
        const perRow = tops.filter((t) => t === tops[0]).length;
        const grid = c[0] && c[0].parentElement; const gs = grid && getComputedStyle(grid);
        return { n: c.length, perRow, gap: gs && [gs.columnGap, gs.rowGap], cardBorder: getComputedStyle(c[0]).borderColor + ' ' + getComputedStyle(c[0]).borderWidth, gridBg: gs && gs.backgroundColor };
      });
      res.focus.cards = cards;
      const links = page.locator('.product-card a:visible');
      const titleSel = '.product-card__title a, .product-card__title';
      const tl = page.locator('a.product-card__title');
      const total = await tl.count();
      res.focus.titleLinks = total;
      async function focusAt(idx, name) {
        const el = tl.nth(idx);
        await el.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await el.focus({ focusVisible: true }).catch(() => el.focus());
        await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); // đảm bảo :focus-visible bằng bàn phím
        await page.evaluate((e) => e, null);
        await settle(page, 'body');
        const info = await page.evaluate(() => {
          const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
          let clip = []; for (let e = a; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.clipPath !== 'none' || c.overflow !== 'visible' || c.contain.includes('paint')) clip.push([e.className.toString().slice(0, 40), c.clipPath, c.overflow, c.contain]); }
          return { cls: a.className, text: a.textContent.trim().slice(0, 40), rect: [r.x, r.y, r.width, r.height], outline: cs.outline, offset: cs.outlineOffset, matchFV: a.matches(':focus-visible'), clippers: clip };
        });
        const box = info.rect;
        const pad = 24;
        await page.screenshot({ path: path.join(outDir, tag + '-focus-' + name + '.png'), clip: { x: Math.max(0, box[0] - 300), y: Math.max(0, box[1] - 400), width: 700, height: 560 } });
        return info;
      }
      const perRow = cards.perRow;
      res.focus.endFirstRow = await focusAt(perRow - 1, 'row1-last');
      res.focus.lastCard = await focusAt(total - 1, 'last');
    } finally { await browser.close(); }
  }
  fs.writeFileSync(path.join(outDir, 'a11y-' + tag + '.json'), JSON.stringify(res, null, 1));
  for (const c of res.axe) console.log(c.width, c.page, c.note, 'first:', (c.first || []).join(',') || '-', 'rest:', (c.atRest || []).map((v) => v.id + '(' + v.impact + ')').join(',') || '0');
  console.log(JSON.stringify(res.reflow320)); console.log(JSON.stringify(res.focus));
})().catch((e) => { console.error(e); process.exit(1); });
