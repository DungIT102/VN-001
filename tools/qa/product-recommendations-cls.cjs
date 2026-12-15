// AC-T06-P2 (product-recommendations): CLS cuộn hết trang, chặn font, 1440/375, 2 trang product.
// Chạy (từ tools/): MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<mk> node qa/product-recommendations-cls.cjs [runs=2] [outFile.json] [paths=/products/qa-three-options,/products/qa-no-media]
// Ghi cho mỗi tổ hợp trang x viewport x lượt: CLS trang (tổng và cửa sổ phiên chuẩn, bỏ entry có input gần),
// mốc gỡ `hidden` của [data-product-recommendations] (MutationObserver, performance.now()), tổng shift có startTime >= mốc,
// và sources (selector node) của từng entry. Shift trước mốc ghi riêng (không tính vào AC).
// FIX-01: gốc không còn `hidden` lúc tải; mốc = lúc `.product-recommendations__grid` xuất hiện trong gốc (MutationObserver childList, lần đầu, lấy sớm nhất).
// Ngưỡng: trang <= 0.1, shift sau chèn <= 0.01.
const fs = require('fs');
const { openPreview, safeGoto, settle, STORE } = require('./preview.cjs');

const INIT = () => {
  window.__c = { entries: [], reveal: null };
  const desc = (n) => { if (!n) return null; if (n.nodeType !== 1) return '#text(' + (n.parentElement ? n.parentElement.tagName.toLowerCase() : '') + ')'; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__c.entries.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) }); }).observe({ type: 'layout-shift', buffered: true });
  new MutationObserver(() => { if (window.__c.reveal === null && document.querySelector('[data-product-recommendations] .product-recommendations__grid')) window.__c.reveal = performance.now(); })
    .observe(document, { childList: true, subtree: true });
};
const r5 = (n) => +n.toFixed(5);
const sum = (a) => a.reduce((x, e) => x + e.v, 0);
function sessionMax(es) { let best = 0, cur = 0, first = 0, last = 0; for (const e of es) { if (cur && e.t - last < 1000 && e.t - first < 5000) cur += e.v; else { cur = e.v; first = e.t; } last = e.t; best = Math.max(best, cur); } return best; }
const scrollAll = async (page) => {
  for (let i = 0; i < 60; i++) {
    const done = await page.evaluate(() => { window.scrollBy(0, Math.round(innerHeight * 0.6)); return innerHeight + scrollY >= document.documentElement.scrollHeight - 2; });
    await page.waitForTimeout(200);
    if (done) break;
  }
};

(async () => {
  const [, , runsArg = '2', outFile = '', pathsArg = '/products/qa-three-options,/products/qa-no-media'] = process.argv;
  const runs = +runsArg;
  const out = { note: 'AC-T06-P2; font chặn; CLS trang = session window chuẩn (total ghi kèm); input gần bị loại', rows: [] };
  for (const path of pathsArg.split(',')) for (const w of [1440, 375]) for (let run = 1; run <= runs; run++) {
    const viewport = w === 1440 ? { width: 1440, height: 900 } : { width: 375, height: 812 };
    const { browser, context, page } = await openPreview({ path: '/', viewport, contextOptions: w < 500 ? { isMobile: true } : {} });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await page.addInitScript(INIT);
    await safeGoto(page, STORE + path + '?pb=0', { waitUntil: 'load' });
    await scrollAll(page);
    let revealed = false;
    for (let i = 0; i < 40 && !revealed; i++) { revealed = await page.evaluate(() => window.__c.reveal !== null); if (!revealed) { await page.waitForTimeout(250); await page.evaluate(() => window.scrollBy(0, 50)); } }
    await scrollAll(page);
    await settle(page, 'body');
    await page.waitForTimeout(1000);
    const { entries, reveal } = await page.evaluate(() => window.__c);
    const sectionPresent = await page.evaluate(() => !!document.querySelector('[data-product-recommendations]:not([hidden]) a'));
    const ne = entries.filter((e) => !e.input);
    const after = reveal === null ? [] : ne.filter((e) => e.t >= reveal);
    const before = reveal === null ? ne : ne.filter((e) => e.t < reveal);
    out.rows.push({ path, vw: w, run, revealMs: reveal === null ? null : Math.round(reveal), sectionPresent,
      clsSession: r5(sessionMax(ne)), clsTotal: r5(sum(ne)), afterReveal: r5(sum(after)), beforeReveal: r5(sum(before)),
      pass: reveal !== null && sessionMax(ne) <= 0.1 && sum(after) <= 0.01,
      afterSources: after.map((e) => ({ t: Math.round(e.t), v: r5(e.v), src: e.src })),
      beforeSources: before.filter((e) => e.v >= 0.001).map((e) => ({ t: Math.round(e.t), v: r5(e.v), src: e.src })) });
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
  console.log(out.rows.map((r) => [r.path, r.vw, r.run, 'sess', r.clsSession, 'total', r.clsTotal, 'after', r.afterReveal, 'before', r.beforeReveal, 'reveal', r.revealMs, r.pass ? 'DAT' : 'KHONG_DAT/CHUA_KIEM'].join(' ')).join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
