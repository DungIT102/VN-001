/**
 * product-card-refine-cls.cjs - PRD-08d AC-T06-P1: CLS trong [data-product-card] (tach hadRecentInput).
 * Pha: load (P1 /collections/all, P2 /collections/qa-test x D 1440x900, M 375x812 touch, chan font),
 *      color (M: tap swatch 2 roi 1 tren the qa-ten-sizes), quickview (D: click "+N" the qa-over-250, mo/Esc x2).
 * Chi tinh shift co it nhat mot source.node nam trong [data-product-card]; cong = phan hadRecentInput=false.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-cls.cjs <out.json>
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAGES = { P1: '/collections/all', P2: '/collections/qa-test' };
const F10 = 'qa-ten-sizes';
const FC = 'qa-over-250';
const DLG = '[data-quick-view-root] dialog[open]';
const OBS = () => {
  window.__ls = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : null);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const srcs = (e.sources || []).map((s) => ({ n: d(s.node), inCard: !!(s.node && s.node.parentElement && s.node.parentElement.closest('[data-product-card]')) || !!(s.node && s.node.closest && s.node.closest('[data-product-card]')) }));
    window.__ls.push({ t: +e.startTime.toFixed(0), v: +e.value.toFixed(5), input: e.hadRecentInput, inCard: srcs.some((s) => s.inCard), src: srcs });
  } }).observe({ type: 'layout-shift', buffered: true });
};
const cardOf = (page, h) => page.locator('[data-product-card]:has(a[href*="/products/' + h + '"])').first();
const rect = async (page, h) => { const c = cardOf(page, h); if (!(await c.count())) return null; return c.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: +(r.top + scrollY).toFixed(2), height: +r.height.toFixed(2), width: +r.width.toFixed(2) }; }); };
const delta = (a, b) => (a && b ? { dTop: +(b.top - a.top).toFixed(2), dHeight: +(b.height - a.height).toFixed(2) } : null);

(async () => {
  const outFile = process.argv[2] || '';
  const out = [];
  for (const [pk, path] of Object.entries(PAGES)) {
    for (const dev of ['D', 'M']) {
      const viewport = dev === 'D' ? { width: 1440, height: 900 } : { width: 375, height: 812 };
      const contextOptions = dev === 'M' ? { isMobile: true, hasTouch: true } : {};
      const res = { page: pk, path, dev, phases: {}, errors: [] };
      const { browser, context, page } = await openPreview({ path, viewport, contextOptions });
      try {
        await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
        await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(OBS);
        await settle(page); await sleep(1000);
        let prev = 0;
        const end = async (name, extra = {}) => {
          const all = await page.evaluate(() => window.__ls); const s = all.slice(prev); prev = all.length;
          const sum = (a) => +a.reduce((x, e) => x + e.v, 0).toFixed(5);
          res.phases[name] = { clsInCardNoInput: sum(s.filter((e) => e.inCard && !e.input)), clsInCardWithInput: sum(s.filter((e) => e.inCard && e.input)), clsOutsideCardNoInput: sum(s.filter((e) => !e.inCard && !e.input)), shifts: s, ...extra };
        };
        res.cardCount = await page.locator('[data-product-card]').count();
        await end('load');
        res.hasF10 = await cardOf(page, F10).count(); res.hasFC = await cardOf(page, FC).count();
        if (dev === 'M' && res.hasF10) {
          const card = cardOf(page, F10);
          await card.scrollIntoViewIfNeeded(); await card.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page); await sleep(400);
          const before = await rect(page, F10);
          prev = (await page.evaluate(() => window.__ls)).length;
          const labels = card.locator('label.product-card__swatch');
          const n = await labels.count();
          for (const i of [1, 0]) {
            if (n <= i) continue;
            const b = await labels.nth(i).boundingBox();
            await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
            await settle(page, 'body'); await sleep(700);
          }
          await end('color_F10', { swatches: n, rectBefore: before, rectAfter: await rect(page, F10), delta: delta(before, await rect(page, F10)) });
        }
        if (dev === 'D' && res.hasFC) {
          const card = cardOf(page, FC);
          await card.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page); await sleep(400);
          const before = await rect(page, FC);
          prev = (await page.evaluate(() => window.__ls)).length;
          const more = card.locator('a.product-card__swatch-more[data-quick-view]');
          const opened = [];
          for (let i = 0; i < 2; i++) {
            await more.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page); await sleep(300);
            const b = await more.boundingBox();
            await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
            await page.locator(DLG).waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
            await settle(page, 'body'); await sleep(1200);
            opened.push(await page.locator(DLG).count());
            await page.keyboard.press('Escape');
            await page.locator(DLG).waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
            await settle(page, 'body'); await sleep(700);
          }
          const after = await rect(page, FC);
          await end('quickview_FC', { dialogOpenCounts: opened, rectBefore: before, rectAfter: after, delta: delta(before, after) });
        }
        if (!res.hasF10 && dev === 'M') res.phases.color_F10 = 'NO F-10 card on page';
        if (!res.hasFC && dev === 'D') res.phases.quickview_FC = 'NO F-C card on page';
      } catch (e) { res.errors.push(String(e).slice(0, 400)); }
      out.push(res);
      await browser.close();
    }
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
