// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 node qa/main-product-cls-states.cjs "/products/<handle>?view=qa-main-product" "hover,zoom,next" [blockFonts=1] [outFile.json]
// AC-T04-P1 (main-product): CLS SAU tải theo pha tương tác, 1440x900 và 375x812.
// hover: nút .product-media__zoom vào/ra x3 | zoom: mở (nút) + đóng (nút close / Esc xen kẽ) x3 | next: chuyển ô (nút next nếu hiện, không thì chấm/thumbnail) x3 qua các slide
// Mỗi pha ghi: tổng, không-input (hadRecentInput=false), có-input, tổng trong .main-product, nguồn từng shift.
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');

const OBS = () => {
  window.__ls = { entries: [] };
  const root = () => document.querySelector('.main-product');
  const desc = (n) => { if (!n || n.nodeType !== 1) return n ? '#text' : null; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const r = root();
    window.__ls.entries.push({ t: e.startTime, v: e.value, input: e.hadRecentInput,
      inMain: (e.sources || []).some((s) => r && s.node && r.contains(s.node)),
      src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
const r5 = (n) => +n.toFixed(5);
const W = (p, ms = 500) => p.waitForTimeout(ms);

async function phaseHover(page) {
  const btn = page.locator('.main-product .product-media__zoom').first();
  await btn.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelector('.product-media__zoom').scrollIntoView({ block: 'center' }));
  await W(page, 400);
  const b = await btn.boundingBox();
  for (let i = 0; i < 3; i++) {
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await W(page);
    await page.mouse.move(5, 5); await W(page);
  }
}
async function phaseZoom(page) {
  const btn = page.locator('.main-product .product-media__zoom').first();
  const id = await btn.getAttribute('commandfor');
  await page.evaluate(() => document.querySelector('.product-media__zoom').scrollIntoView({ block: 'center' }));
  await W(page, 400);
  for (let i = 0; i < 3; i++) {
    const b = await btn.boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await W(page, 700);
    if (i % 2 === 0) await page.locator(`#${id} [command="close"]`).first().click(); else await page.keyboard.press('Escape');
    await W(page, 700);
  }
}
async function phaseNext(page) {
  await page.evaluate(() => document.querySelector('.main-product .carousel').scrollIntoView({ block: 'center' }));
  await W(page, 400);
  const root = page.locator('.main-product .carousel').first();
  const n = await root.locator('.carousel__slide').count();
  const dots = root.locator('.carousel__dot');
  const next = root.locator('.carousel__next').first();
  const used = [];
  for (let i = 0; i < 3 * n; i++) {
    // Đi vòng qua mọi ô: nút next nếu hiện, không thì chấm kế tiếp
    if (await next.isVisible()) { await next.click(); used.push('next'); }
    else { await dots.nth((i + 1) % n).click(); used.push('dot' + ((i + 1) % n)); }
    await W(page, 700);
  }
  return { slides: n, used };
}

(async () => {
  const [, , path = '/', phasesArg = 'hover,zoom,next', blockFonts = '1', outFile = ''] = process.argv;
  const phases = phasesArg.split(',');
  const out = { path, rows: [] };
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    for (const ph of phases) {
      const { browser, context, page } = await openPreview({ path, viewport });
      if (blockFonts === '1') await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '.shopify-pc__banner__btns,#shopify-pc__banner{display:none!important}'; document.head.appendChild(s); });
      await page.waitForTimeout(2500);
      await page.evaluate(OBS);
      await W(page, 300);
      const base = await page.evaluate(() => window.__ls.entries.length);
      let extra = {};
      if (ph === 'hover') await phaseHover(page);
      else if (ph === 'zoom') await phaseZoom(page);
      else if (ph === 'next') extra = await phaseNext(page);
      await settle(page, 'body');
      await W(page, 500);
      const entries = (await page.evaluate(() => window.__ls.entries)).slice(base);
      const sum = (f) => r5(entries.filter(f).reduce((a, e) => a + e.v, 0));
      out.rows.push({ vw: viewport.width, phase: ph, ...extra, entries: entries.length, noInput: sum((e) => !e.input), withInput: sum((e) => e.input), inMainNoInput: sum((e) => e.inMain && !e.input),
        sources: entries.map((e) => ({ t: Math.round(e.t), v: r5(e.v), input: e.input, inMain: e.inMain, src: e.src })) });
      await browser.close();
    }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); else console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
