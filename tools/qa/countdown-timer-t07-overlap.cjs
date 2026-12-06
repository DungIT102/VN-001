/**
 * countdown-timer-t07-overlap.cjs — PRD-05c T07: (1) vùng chạm ::before của link gạch chân có che nút dừng không (lưới 7x7 elementFromPoint trong hộp nút dừng sau scrollIntoView + click thật, chặn điều hướng);
 * (2) màu + tương phản ring focus của link và nút dừng khi đổi scheme 1-3 (đổi class trong DOM) ở 1440/375.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-t07-overlap.cjs <outFile> [path=/?view=qa-countdown-timer]
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');

const Q = () => {
  const parse = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const bg = (el) => { const st = []; let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = st.pop() || { r: 255, g: 255, b: 255, a: 1 }; while (st.length) base = over(st.pop(), base); return base; };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
  window.__q = { parse, over, bg, ratio };
};

(async () => {
  const [outFile, path = '/?view=qa-countdown-timer'] = process.argv.slice(2);
  const out = { vps: [] };
  for (const [vw, vh, mobile] of [[1440, 900, false], [375, 812, true]]) {
    const { browser, page } = await openPreview({ path, viewport: { width: vw, height: vh }, contextOptions: mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
    await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove()));
    await page.evaluate(Q);
    await page.evaluate(() => document.addEventListener('click', (e) => { window.__lastClick = (e.target.closest('a,button,section,div') || e.target).className + ''; if (e.target.closest('a')) e.preventDefault(); }, true));
    await page.waitForTimeout(500);
    const n = await page.locator('.countdown-timer').count();
    const res = { vw, overlap: [], rings: [] };
    for (let i = 0; i < n; i++) {
      const root = page.locator('.countdown-timer').nth(i);
      const link = root.locator('.countdown-timer__button.text-link--underline');
      const tg = root.locator('.countdown-timer__toggle');
      if (!(await link.count()) || !(await tg.count())) { res.overlap.push({ i, skip: !(await link.count()) ? 'no underline link' : 'no toggle' }); continue; }
      await root.scrollIntoViewIfNeeded(); await page.evaluate((i) => window.scrollBy(0, document.querySelectorAll('.countdown-timer')[i].getBoundingClientRect().top - 300), i); await page.waitForTimeout(150);
      const m = await page.evaluate((i) => {
        const r = document.querySelectorAll('.countdown-timer')[i]; const link = r.querySelector('.countdown-timer__button'); const tg = r.querySelector('.countdown-timer__toggle');
        const tb = tg.getBoundingClientRect(), lb = link.getBoundingClientRect();
        let hitLink = 0, hitToggle = 0, other = 0; const N = 7; const linkPts = [];
        for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const x = tb.left + (a + 0.5) * tb.width / N, y = tb.top + (b + 0.5) * tb.height / N; const t = document.elementFromPoint(x, y); if (t && link.contains(t)) { hitLink++; if (linkPts.length < 1) linkPts.push([x, y]); } else if (t && tg.contains(t)) hitToggle++; else other++; }
        const c = document.elementFromPoint(tb.left + tb.width / 2, tb.top + tb.height / 2);
        return { toggle: { x: +tb.x.toFixed(1), y: +tb.y.toFixed(1), w: tb.width, h: tb.height }, link: { x: +lb.x.toFixed(1), y: +lb.y.toFixed(1), w: +lb.width.toFixed(1), h: +lb.height.toFixed(1) }, gapX: +(tb.left - lb.right).toFixed(1), samples: N * N, hitLink, hitToggle, other, centerIsToggle: !!c && tg.contains(c), linkPts };
      }, i);
      // real click at toggle centre -> should flip aria-pressed
      const tbx = m.toggle; const before = await tg.getAttribute('aria-pressed');
      await page.mouse.click(tbx.x + tbx.w / 2, tbx.y + tbx.h / 2); await page.waitForTimeout(120);
      const after = await tg.getAttribute('aria-pressed'); if (after !== before) await tg.click();
      let linkClick = null;
      if (m.linkPts.length) { await page.mouse.click(m.linkPts[0][0], m.linkPts[0][1]); linkClick = { point: m.linkPts[0], received: await page.evaluate(() => window.__lastClick), togglePressedAfter: await tg.getAttribute('aria-pressed') }; if ((await tg.getAttribute('aria-pressed')) !== before) await tg.click(); }
      res.overlap.push({ i, ...m, centerClick: { before, after }, linkClick });
    }
    // rings per scheme (first instance with link + toggle)
    await page.evaluate(() => window.scrollTo(0, 0));
    for (const s of [1, 2, 3]) {
      await page.evaluate((s) => document.querySelectorAll('.countdown-timer').forEach((r) => { if (!r.dataset.o) r.dataset.o = r.className; r.className = r.dataset.o.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + s; }), s);
      for (const [label, sel] of [['link', '.countdown-timer__button'], ['toggle', '.countdown-timer__toggle'], ['outline-btn', '.countdown-timer__button']]) {
        const idxs = await page.evaluate((sel) => [...document.querySelectorAll('.countdown-timer')].map((r, i) => [i, r.querySelector(sel)]).filter(([, e]) => e).map(([i]) => i), sel);
        const want = label === 'outline-btn' ? idxs.filter((_, k) => k < 0) : idxs; // outline/solid handled below
        for (const i of (label === 'outline-btn' ? [] : [want[0]])) {
          const el = page.locator('.countdown-timer').nth(i).locator(sel).first();
          await el.scrollIntoViewIfNeeded(); await page.keyboard.press('Shift+Tab'); await el.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(100);
          const info = await page.evaluate(() => { const q = window.__q; const e = document.activeElement; const cs = getComputedStyle(e); const bg = q.bg(e.closest('.countdown-timer')); const oc = q.parse(cs.outlineColor); return { tag: e.tagName, outline: `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor} off ${cs.outlineOffset}`, ringVsSection: q.ratio(oc.a < 1 ? q.over(oc, bg) : oc, bg), secBg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`, fv: e.matches(':focus-visible') }; });
          res.rings.push({ scheme: s, label, inst: i, ...info });
        }
      }
      // outline / solid button variants (heading-adjacent bg)
      const bi = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer__button')].map((e, i) => [i, e.className]).filter(([, c]) => /button--(outline|solid)/.test(c)).map(([i, c]) => [i, c.match(/button--\w+/)[0]]));
      for (const [i, kind] of bi) {
        const el = page.locator('.countdown-timer__button').nth(i);
        await el.scrollIntoViewIfNeeded(); await page.keyboard.press('Shift+Tab'); await el.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(100);
        const info = await page.evaluate(() => { const q = window.__q; const e = document.activeElement; const cs = getComputedStyle(e); const bg = q.bg(e.closest('.countdown-timer')); const oc = q.parse(cs.outlineColor); return { outline: `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor} off ${cs.outlineOffset}`, ringVsSection: q.ratio(oc.a < 1 ? q.over(oc, bg) : oc, bg), fv: e.matches(':focus-visible') }; });
        res.rings.push({ scheme: s, label: kind, inst: i, ...info });
      }
    }
    out.vps.push(res);
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log('ok', outFile);
})().catch((e) => { console.error(e); process.exit(1); });
