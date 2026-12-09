/**
 * product-card-t06a-p2.cjs — PRD-08 AC-T06a-P2: CLS lúc tải (tới load+1s) và trong cửa sổ 1s quanh lần chèn slide 3..5 (4 thẻ đầu), chặn font.
 * 1440: mouse.move vào từng thẻ 1..4. 375 (isMobile+hasTouch): tap ảnh thẻ 1 (pointerenter do chạm) rồi focus() link thẻ 2,3,4,1 (focusin).
 * Tách CLS hadRecentInput true/false; ghi rect .product-card và .carousel__track thẻ 1 trước/sau chèn.
 * Chạy từ tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239; node qa/product-card-t06a-p2.cjs <out.json> [runs=3]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const [, , outFile = 'product-card-t06a-p2.json', runsArg = '3'] = process.argv;
const VPS = [[375, 812, true], [1440, 900, false]];
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const r5 = (x) => +x.toFixed(5);
const sum = (a) => r5(a.reduce((s, x) => s + x, 0));
(async () => {
  const result = {};
  for (const [w, h, mobile] of VPS) {
    const runs = [];
    for (let r = 0; r < +runsArg; r++) {
      const { browser, context, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: w, height: h }, contextOptions: mobile ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {} });
      const R = { steps: [] };
      try {
        await context.addInitScript(() => {
          window.__ls = [];
          new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: e.sources.map((s) => String((s.node && (s.node.className || s.node.nodeName)) || '').slice(0, 50)) }); }).observe({ type: 'layout-shift', buffered: true });
        });
        await context.route(/\.(woff2?|ttf)(\?|$)/, (x) => x.abort());
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
        const loadEnd = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n.loadEventEnd; });
        await page.waitForTimeout(2500);
        const all0 = await page.evaluate(() => window.__ls);
        const win = (a, t0, t1) => ({ noInput: sum(a.filter((e) => e.t >= t0 && e.t <= t1 && !e.input).map((e) => e.v)), withInput: sum(a.filter((e) => e.t >= t0 && e.t <= t1 && e.input).map((e) => e.v)) });
        R.load = win(all0, 0, loadEnd + 1000); R.loadEnd = Math.round(loadEnd);
        const rect = () => page.evaluate(() => { const c = document.querySelectorAll('.product-card')[0]; const f = (el) => { if (!el) return null; const q = el.getBoundingClientRect(); return { top: +(q.top + scrollY).toFixed(2), h: +q.height.toFixed(2), w: +q.width.toFixed(2) }; }; return { card: f(c), track: f(c.querySelector('.carousel__track')), ready: c.hasAttribute('data-slides-ready'), imgs: c.querySelectorAll('.carousel__slide img').length }; });
        const cards = page.locator('.product-card');
        await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
        R.rect1Before = await rect();
        const step = async (label, i, fn) => {
          const card = cards.nth(i);
          await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
          const rb = await page.evaluate((k) => { const c = document.querySelectorAll('.product-card')[k]; return c.hasAttribute('data-slides-ready'); }, i);
          const t0 = await page.evaluate(() => performance.now());
          await fn(card, i);
          await page.waitForTimeout(1000);
          const t1 = await page.evaluate(() => performance.now());
          const ls = await page.evaluate(() => window.__ls);
          const ra = await page.evaluate((k) => document.querySelectorAll('.product-card')[k].hasAttribute('data-slides-ready'), i);
          R.steps.push({ label, card: i + 1, readyBefore: rb, readyAfter: ra, ...win(ls, t0 - 50, t1), srcs: [...new Set(ls.filter((e) => e.t >= t0 - 50 && e.t <= t1).flatMap((e) => e.src))] });
        };
        const focusLink = (card, i) => page.evaluate((k) => document.querySelectorAll('.product-card')[k].querySelector('a[href]').focus({ preventScroll: true }), i);
        if (mobile) {
          await step('tap-img', 0, async (card) => { await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault(), true)); const b = await card.locator('img').first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 3); });
          for (const i of [1, 2, 3, 0]) await step('focus', i, focusLink);
        } else {
          for (let i = 0; i < 4; i++) await step('hover', i, async (card) => { const b = await card.boundingBox(); await page.mouse.move(2, 2); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 3, { steps: 4 }); });
        }
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); }); await page.waitForTimeout(500);
        R.rect1After = await rect();
        R.rectUnchanged = R.rect1Before.card.top === R.rect1After.card.top && R.rect1Before.card.h === R.rect1After.card.h && R.rect1Before.track.top === R.rect1After.track.top && R.rect1Before.track.h === R.rect1After.track.h;
        R.maxStepNoInput = Math.max(...R.steps.map((s) => s.noInput)); R.maxStepWithInput = Math.max(...R.steps.map((s) => s.withInput));
        R.totalAll = { noInput: sum(all0.concat(await page.evaluate(() => window.__ls)).filter((e, i, a) => a.indexOf(e) === i).filter((e) => !e.input).map((e) => e.v)) };
      } catch (e) { R.fatal = String(e).slice(0, 300); }
      runs.push(R);
      await browser.close();
    }
    const ok = runs.filter((x) => !x.fatal);
    result[w] = { runs, summary: {
      loadNoInput: ok.map((x) => x.load.noInput), loadMax: Math.max(...ok.map((x) => x.load.noInput)), loadMedian: med(ok.map((x) => x.load.noInput)),
      stepMaxNoInput: ok.map((x) => x.maxStepNoInput), stepMax: Math.max(...ok.map((x) => x.maxStepNoInput)), stepMedian: med(ok.map((x) => x.maxStepNoInput)),
      stepMaxWithInput: ok.map((x) => x.maxStepWithInput), rectUnchanged: ok.map((x) => x.rectUnchanged), fatal: runs.map((x) => x.fatal).filter(Boolean),
    } };
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { summary: v.summary, steps0: v.runs[0].steps, rect: [v.runs[0].rect1Before, v.runs[0].rect1After] }])), null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
