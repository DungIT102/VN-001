// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/cls-dialog-toggle.cjs "/?view=qa-<id>" "id1,id2" [blockFonts=1] [scrollbar=overlay|classic|both] [runs=3] [outFile.json] [tall=1: chèn 3000px để trang có thanh cuộn thật]
// Mỗi dialog x (1440, 375) x runs lần: mở (click thật) -> đóng bằng nút close -> mở (JS click) -> đóng bằng Esc.
// scrollbar=classic: thanh cuộn cổ điển 15px (bỏ --hide-scrollbars, tắt OverlayScrollbar); overlay: mặc định headless.
// Ghi NGUỒN mỗi layout-shift: sources[].node (tag#id.class), previousRect, currentRect, hadRecentInput, và pha thao tác
// (open1/close1/open2/close2 + ms kể từ lúc thao tác) để quy cho khóa cuộn / dialog / font / fixture.
// Pass 2: trang dài (chèn 3000px), đo x của phần tử nội dung trước/sau khi mở (độ dịch ngang do khóa cuộn).
const fs = require('fs');
const { openPreview } = require('./preview.cjs');

const OBS = () => {
  window.__ls = { all: 0, noInput: 0, n: 0, entries: [], marks: [] };
  const desc = (n) => { if (!n || n.nodeType !== 1) return n ? '#text(' + (n.parentElement ? n.parentElement.tagName.toLowerCase() : '') + ')' : null; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    window.__ls.all += e.value; window.__ls.n++; if (!e.hadRecentInput) window.__ls.noInput += e.value;
    window.__ls.entries.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ node: desc(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
const mark = (p, label) => p.evaluate((l) => window.__ls.marks.push({ label: l, t: performance.now() }), label);
const snap = (p) => p.evaluate(() => ({ all: window.__ls.all, noInput: window.__ls.noInput, n: window.__ls.n, ne: window.__ls.entries.length, nm: window.__ls.marks.length }));
const r5 = (n) => +n.toFixed(5);

(async () => {
  const [, , path = '/', ids = '', blockFonts = '1', scrollbar = 'both', runsArg = '3', outFile = '', tall = '0'] = process.argv;
  const list = ids.split(',').filter(Boolean);
  const runs = +runsArg;
  const modes = scrollbar === 'both' ? ['overlay', 'classic'] : [scrollbar];
  const out = { cls: [], sources: [], hshift: [] };
  for (const mode of modes) {
    const launchOptions = mode === 'classic' ? { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--disable-features=OverlayScrollbar'] } : {};
    for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      const { browser, context, page } = await openPreview({ path, viewport, launchOptions });
      if (blockFonts === '1') await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      if (tall === '1') await page.evaluate(() => { const s = document.createElement('div'); s.style.height = '3000px'; document.body.appendChild(s); });
      await page.evaluate(OBS);
      await page.waitForTimeout(1000);
      for (const id of list) {
        const opener = page.locator(`[commandfor="${id}"][command="show-modal"]`).first();
        for (let i = 0; i < runs; i++) {
          const b = await snap(page);
          await opener.scrollIntoViewIfNeeded();
          await mark(page, 'open1'); await opener.click(); await page.waitForTimeout(600);
          await mark(page, 'close1'); await page.locator(`#${id} [command="close"]`).first().click(); await page.waitForTimeout(600);
          await mark(page, 'open2'); await page.evaluate((x) => document.querySelector(`[commandfor="${x}"][command="show-modal"]`).click(), id);
          await page.waitForTimeout(600);
          await mark(page, 'close2'); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
          await mark(page, 'end');
          const a = await snap(page);
          const stillOpen = await page.evaluate((x) => document.getElementById(x).open, id);
          out.cls.push({ mode, vw: viewport.width, id, run: i + 1, allEntries: r5(a.all - b.all), noInputEntries: r5(a.noInput - b.noInput), entryCount: a.n - b.n, stillOpen });
          const { entries, marks } = await page.evaluate(({ ne, nm }) => ({ entries: window.__ls.entries.slice(ne), marks: window.__ls.marks.slice(nm) }), { ne: b.ne, nm: b.nm });
          for (const e of entries) {
            let phase = 'pre', ms = 0;
            for (const m of marks) if (e.t >= m.t) { phase = m.label; ms = Math.round(e.t - m.t); }
            out.sources.push({ mode, vw: viewport.width, id, run: i + 1, phase, ms, v: r5(e.v), hadRecentInput: e.input, src: e.src });
          }
        }
      }
      await browser.close();
    }
  }
  // pass 2: dịch ngang do khóa cuộn
  for (const mode of modes) {
    const launchOptions = mode === 'classic' ? { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--disable-features=OverlayScrollbar'] } : {};
    for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      const { browser, page } = await openPreview({ path, viewport, launchOptions });
      await page.evaluate(() => { const s = document.createElement('div'); s.style.cssText = 'height:3000px;background:linear-gradient(#fff,#eee)'; s.id = '__tall'; document.body.appendChild(s); });
      await page.waitForTimeout(500);
      for (const id of list) {
        const measure = () => page.evaluate(() => {
          const el = [...document.querySelectorAll('main *, .shopify-section *')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 10 && !e.closest('dialog') && e.id !== '__tall'; });
          const r = el.getBoundingClientRect();
          const de = document.documentElement;
          return { tag: el.tagName + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''), x: r.x, w: r.width, clientW: de.clientWidth, innerW: innerWidth, gutter: getComputedStyle(de).scrollbarGutter, overflow: getComputedStyle(document.body).overflow + '/' + getComputedStyle(de).overflow };
        });
        await page.evaluate(() => scrollTo(0, 0));
        const before = await measure();
        await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
        await page.waitForTimeout(600);
        const during = await measure();
        await page.keyboard.press('Escape'); await page.waitForTimeout(600);
        const after = await measure();
        out.hshift.push({ mode, vw: viewport.width, id, probe: before.tag, xBefore: before.x, xOpen: during.x, xAfter: after.x, shiftOpenPx: r5(during.x - before.x), shiftClosePx: r5(after.x - during.x), wBefore: before.w, wOpen: during.w, clientWBefore: before.clientW, clientWOpen: during.clientW, innerW: before.innerW, gutterBefore: before.gutter });
      }
      await browser.close();
    }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(out)); else console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
