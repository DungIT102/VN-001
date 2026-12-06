// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/cls-carousel.cjs "/?view=qa-carousel" [blockFonts=1] [scrollbar=overlay|classic|both] [runs=3] [outFile.json] [tall=1]
// AC-T02-P2 (carousel, chưa JS): CLS tải (buffered từ điều hướng) + define carousel-slider rỗng (mô phỏng module nạp trễ)
// + đổi data-paused trên carousel-slider và trên nút pause (bật/tắt) cho từng instance; 1440 và 375 (resize không tính).
// Ghi tổng mọi entry, tổng không hadRecentInput, NGUỒN từng entry (node, prev/cur rect, pha + ms). tall=1: chèn 3000px cuối body (thanh cuộn thật).
// scrollbar=classic: thanh cuộn 15px (bỏ --hide-scrollbars, tắt OverlayScrollbar). blockFonts=1 chặn webfont.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');

const OBS = () => {
  window.__ls = { entries: [], marks: [] };
  const desc = (n) => { if (!n || n.nodeType !== 1) return n ? '#text(' + (n.parentElement ? n.parentElement.tagName.toLowerCase() : '') + ')' : null; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    window.__ls.entries.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
const r5 = (n) => +n.toFixed(5);

(async () => {
  const [, , path = '/', blockFonts = '1', scrollbar = 'both', runsArg = '3', outFile = '', tall = '1'] = process.argv;
  const runs = +runsArg;
  const modes = scrollbar === 'both' ? ['overlay', 'classic'] : [scrollbar];
  const out = { summary: [], sources: [], pageH: {} };
  for (const mode of modes) {
    const launchOptions = mode === 'classic' ? { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--disable-features=OverlayScrollbar'] } : {};
    for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      for (let run = 1; run <= runs; run++) {
        const { browser, context, page } = await openPreview({ path, viewport, launchOptions });
        if (blockFonts === '1') await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
        await page.evaluate(OBS);
        await page.waitForTimeout(1500); // tải ổn định
        if (tall === '1') await page.evaluate(() => { const s = document.createElement('div'); s.style.height = '3000px'; document.body.appendChild(s); });
        await page.waitForTimeout(300);
        const mark = (l) => page.evaluate((x) => window.__ls.marks.push({ label: x, t: performance.now() }), l);
        const ids = await page.evaluate(() => [...document.querySelectorAll('carousel-slider')].map((e) => e.id));
        out.pageH[`${mode}-${viewport.width}`] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight, innerWidth - document.documentElement.clientWidth]);
        await mark('define');
        await page.evaluate(() => { if (!customElements.get('carousel-slider')) customElements.define('carousel-slider', class extends HTMLElement {}); });
        await page.waitForTimeout(600);
        for (const id of ids) {
          await page.locator('#' + id).scrollIntoViewIfNeeded().catch(() => {});
          await mark('root-paused:' + id);
          await page.evaluate((x) => document.getElementById(x).setAttribute('data-paused', ''), id); await page.waitForTimeout(300);
          await mark('root-play:' + id);
          await page.evaluate((x) => document.getElementById(x).removeAttribute('data-paused'), id); await page.waitForTimeout(300);
          await mark('btn-paused:' + id);
          await page.evaluate((x) => { const b = document.getElementById(x).querySelector('.carousel__pause'); if (b) b.setAttribute('data-paused', ''); }, id); await page.waitForTimeout(300);
          await mark('btn-play:' + id);
          await page.evaluate((x) => { const b = document.getElementById(x).querySelector('.carousel__pause'); if (b) b.removeAttribute('data-paused'); }, id); await page.waitForTimeout(300);
        }
        await mark('end');
        const { entries, marks } = await page.evaluate(() => ({ entries: window.__ls.entries, marks: window.__ls.marks }));
        const phases = {};
        for (const e of entries) {
          let phase = 'load', ms = 0;
          for (const m of marks) if (e.t >= m.t) { phase = m.label.split(':')[0]; ms = Math.round(e.t - m.t); }
          if (phase === 'end') phase = 'after-end';
          phases[phase] = phases[phase] || { all: 0, noInput: 0, n: 0 };
          phases[phase].all += e.v; phases[phase].n++; if (!e.input) phases[phase].noInput += e.v;
          out.sources.push({ mode, vw: viewport.width, run, phase, ms, v: r5(e.v), hadRecentInput: e.input, src: e.src });
        }
        for (const k of Object.keys(phases)) { phases[k].all = r5(phases[k].all); phases[k].noInput = r5(phases[k].noInput); }
        out.summary.push({ mode, vw: viewport.width, run, instances: ids.length, total: r5(entries.reduce((a, e) => a + e.v, 0)), noInput: r5(entries.filter((e) => !e.input).reduce((a, e) => a + e.v, 0)), count: entries.length, phases });
        await browser.close();
      }
    }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(out)); else console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
