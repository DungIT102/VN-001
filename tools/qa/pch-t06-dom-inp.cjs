/**
 * pch-t06-dom-inp.cjs — AC-T06-P2 (DOM từng loại thẻ + byte template swatch) và AC-T06-P3 (event timing khi hover, CPU ×4).
 * Chạy (từ tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 [CPU=4] node qa/pch-t06-dom-inp.cjs [/collections/all] [out.json]
 * DOM: số phần tử (không tính nội dung <template>) mỗi [data-product-card], nhóm theo: có lưới size / không lưới / có nút "+" ...
 * Event timing: PerformanceObserver 'event' (durationThreshold 16) khi di chuột vào 6 thẻ lần đầu; hover (pointerover/enter/mouseover)
 * KHÔNG nằm trong INP (INP chỉ tính pointerdown/up/click/phím) nên ghi maxEvent làm đại diện, INP = N/A.
 */
const pv = require('./preview.cjs');
const fs = require('fs');
const path = process.argv[2] || '/collections/all';
const out = process.argv[3] || null;
const CPU = +(process.env.CPU || 4);
(async () => {
  const { browser, context, page } = await pv.openPreview({ path, viewport: { width: 1440, height: 900 }, contextOptions: {} });
  const cdp = await context.newCDPSession(page);
  await page.addInitScript(() => {
    window.__ev = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__ev.push({ n: e.name, d: Math.round(e.duration), p: Math.round(e.processingEnd - e.processingStart), i: e.interactionId || 0 }))).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  await pv.safeGoto(page, (pv.QA_BASE || pv.STORE) + path, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const dom = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({
      i,
      nodes: c.querySelectorAll('*').length + 1,
      sizeGrid: !!c.querySelector('.product-card__action [role=radiogroup], .product-card__action .product-card__sizes, .product-card__sizes'),
      zones: c.querySelectorAll('.product-card__zone').length,
      plus: !!c.querySelector('.product-card__action button:not([data-size]) .icon'),
      templates: c.querySelectorAll('template').length,
      templateHtmlBytes: [...c.querySelectorAll('template')].reduce((n, t) => n + (t.innerHTML || '').length, 0),
      swatchTemplates: c.querySelectorAll('template[data-swatch-sizes], template[data-swatch]').length,
    }));
    return { total: document.querySelectorAll('*').length, cards };
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const n = await page.evaluate(() => document.querySelectorAll('[data-product-card]').length);
  for (let i = 0; i < Math.min(6, n); i++) {
    await page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].scrollIntoView({ block: 'center' }), i);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(600);
    const b = await page.evaluate((k) => { const r = document.querySelectorAll('[data-product-card]')[k].getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, i);
    await page.mouse.move(b.x + b.w / 2, b.y + b.h / 3, { steps: 4 });
    await page.waitForTimeout(1000);
  }
  const ev = await page.evaluate(() => window.__ev);
  const res = { path, cpu: CPU, dom, events: ev, maxEventMs: Math.max(0, ...ev.map((e) => e.d)), maxInteractionMs: Math.max(0, ...ev.filter((e) => e.i).map((e) => e.d)) };
  await browser.close();
  const j = JSON.stringify(res, null, 1);
  if (out) fs.writeFileSync(out, j);
  console.log(JSON.stringify({ total: dom.total, cardCount: n, maxEventMs: res.maxEventMs, maxInteractionMs: res.maxInteractionMs, events: ev.length }));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
