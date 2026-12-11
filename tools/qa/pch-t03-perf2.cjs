/**
 * pch-t03-perf2.cjs — AC-T03-P2 vế 3 (1 lần) + vế 5 (lặp RUNS lần), tách từ pch-t03-perf.cjs.
 * Chạy (từ tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 [RUNS=3] [CPU=4] [PRIME=1] [V3=0] node qa/pch-t03-perf2.cjs [/collections/all] [out.json]
 * PRIME=1: đối chứng, đặt sẵn data-slides-ready trước khi hover (không chèn ảnh trong handler).
 */
const pv = require('./preview.cjs');
const fs = require('fs');
const path = process.argv[2] || '/collections/all';
const out = process.argv[3] || null;
const RUNS = +(process.env.RUNS || 3);
const PRIME = process.env.PRIME === '1';
const CPU = +(process.env.CPU || 4);
const DOV3 = process.env.V3 !== '0';
const file = (u) => u.split('?')[0].split('/').pop();

async function setup(vp, throttle) {
  const { browser, context, page } = await pv.openPreview({ path, viewport: vp, contextOptions: {} });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const reqs = [];
  page.on('request', (r) => { if (/\/cdn\/shop\//.test(r.url()) && r.resourceType() === 'image') reqs.push({ file: file(r.url()) }); });
  await page.addInitScript(() => {
    window.__lt = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push({ s: Math.round(e.startTime), d: Math.round(e.duration) }))).observe({ type: 'longtask', buffered: true });
  });
  if (throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await pv.safeGoto(page, (pv.QA_BASE || pv.STORE) + path, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  const perCard = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({
    i,
    templates: [...c.querySelectorAll('.product-card__zone-image > template')].reduce((n, t) => n + t.content.querySelectorAll('img').length, 0),
    asyncImgs: [...c.querySelectorAll('.product-card__zone-image > template')].reduce((n, t) => n + t.content.querySelectorAll('img[decoding="async"]').length, 0),
  })));
  return { browser, page, reqs, perCard, mark: () => reqs.length };
}

const cardBox = (page, k) => page.evaluate((i) => { const b = document.querySelectorAll('[data-product-card]')[i].getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, k);

(async () => {
  const res = { path, date: new Date().toISOString(), prime: PRIME, runs: {} };
  if (DOV3) {
    const s = await setup({ width: 1440, height: 900 });
    const target = s.perCard.filter((c) => c.templates > 0).sort((a, b) => b.templates - a.templates)[0] || s.perCard[0];
    await s.page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), target.i);
    await s.page.mouse.move(5, 5);
    await s.page.waitForTimeout(800);
    const box = await cardBox(s.page, target.i);
    const b2 = s.mark();
    await s.page.mouse.move(box.x + box.w / 2, box.y + box.h / 3, { steps: 6 });
    await s.page.waitForTimeout(2000);
    const first = s.reqs.slice(b2);
    const b3 = s.mark();
    await s.page.mouse.move(5, 5, { steps: 4 });
    await s.page.waitForTimeout(500);
    await s.page.mouse.move(box.x + box.w / 2, box.y + box.h / 2, { steps: 6 });
    await s.page.waitForTimeout(1500);
    res.runs.v3 = { card: target.i, budgetNminus1: target.templates, templateImgsAsync: target.asyncImgs, firstHoverReqs: first.length, files: first.map((x) => x.file), rehoverReqs: s.reqs.slice(b3).length, allCards: s.perCard };
    await s.browser.close();
  }
  for (let run = 0; run < RUNS; run++) {
    const s = await setup({ width: 1440, height: 900 }, CPU);
    if (PRIME) await s.page.evaluate(() => document.querySelectorAll('[data-product-card]').forEach((c) => c.setAttribute('data-slides-ready', '')));
    const marks = [];
    for (let i = 0; i < 6; i++) {
      await s.page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].scrollIntoView({ block: 'center' }), i);
      await s.page.mouse.move(5, 5);
      await s.page.waitForTimeout(700);
      const box = await cardBox(s.page, i);
      const t = await s.page.evaluate(() => Math.round(performance.now()));
      await s.page.mouse.move(box.x + box.w / 2, box.y + box.h / 3, { steps: 4 });
      const t2 = await s.page.evaluate(() => Math.round(performance.now()));
      await s.page.waitForTimeout(1200);
      marks.push({ card: i, hoverStart: t, hoverEnd: t2 });
    }
    const lt = await s.page.evaluate(() => window.__lt);
    const near = lt.filter((e) => marks.some((m) => e.s + e.d >= m.hoverStart && e.s <= m.hoverEnd + 1200));
    res.runs['cpu' + CPU + 'x_' + run] = { near, over50: near.filter((e) => e.d > 50).length, durs: near.map((e) => e.d), allLongtasks: lt.length };
    await s.browser.close();
  }
  const j = JSON.stringify(res, null, 1);
  if (out) fs.writeFileSync(out, j);
  console.log(j);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
