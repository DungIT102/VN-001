/**
 * countdown-timer-a11y.cjs — PRD-05c AC-T02-A1/A2: tương phản scheme 1-4 (đổi class root), vùng chạm, reflow 320 & 320x256, ring focus, axe, mỗi instance .countdown-timer.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-a11y.cjs <outDir> [path=/?view=qa-countdown-timer]
 * Ghi <outDir>/countdown-a11y.json và ảnh cd-*.png.
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');

const FN = () => {
  window.__q = {
    parse: (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; },
    lum: ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); },
    over: (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 }),
    bg: (el) => { const stack = []; let e = el; while (e) { const c = window.__q.parse(getComputedStyle(e).backgroundColor); if (c.a > 0) { stack.push(c); if (c.a === 1) break; } e = e.parentElement; } let base = stack.pop() || { r: 255, g: 255, b: 255, a: 1 }; if (base.a < 1) base = window.__q.over(base, { r: 255, g: 255, b: 255, a: 1 }); while (stack.length) base = window.__q.over(stack.pop(), base); return base; },
    ratio: (a, b) => { const l1 = window.__q.lum(a), l2 = window.__q.lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); },
  };
};

(async () => {
  const [outDir, path = '/?view=qa-countdown-timer'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  const { browser, page, status } = await openPreview({ path, viewport: { width: 1280, height: 800 } });
  out.status = status;
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove()));
  await page.evaluate(FN);
  await page.waitForTimeout(500);

  out.instances = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer')].map((e, i) => ({ i, id: e.id, cls: e.className, heading: e.querySelector('.countdown-timer__heading')?.textContent, btn: e.querySelector('.countdown-timer__button')?.className, hasToggle: !!e.querySelector('.countdown-timer__toggle') })));

  // A1 contrast per scheme
  out.contrast = await page.evaluate(async () => {
    const q = window.__q; const rows = [];
    const roots = [...document.querySelectorAll('.countdown-timer')];
    for (const [i, root] of roots.entries()) {
      const orig = root.className;
      for (const n of [1, 2, 3, 4]) {
        root.className = orig.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const rootBg = q.bg(root);
        const txt = (label, el) => { if (!el) return; const cs = getComputedStyle(el); let fg = q.parse(cs.color); const b = q.bg(el); fg = fg.a < 1 ? q.over(fg, b) : fg; rows.push({ inst: i, scheme: n, label, color: cs.color, bg: `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`, ratio: q.ratio(fg, b), need: 4.5 }); };
        txt('heading', root.querySelector('.countdown-timer__heading'));
        const btn = root.querySelector('.countdown-timer__button');
        if (btn) {
          const lab = btn.querySelector('.text-link__label, .button__label') || btn;
          txt('button label (' + (btn.className.match(/button--\w+|text-link/)?.[0] || '?') + ')', lab);
          const bs = getComputedStyle(btn);
          if (parseFloat(bs.borderTopWidth) > 0) { const bc = q.parse(bs.borderTopColor); const b = q.bg(btn.parentElement); rows.push({ inst: i, scheme: n, label: 'button border vs surround', color: bs.borderTopColor, bg: `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`, ratio: q.ratio(bc.a < 1 ? q.over(bc, b) : bc, b), need: 3, bw: bs.borderTopWidth }); }
          const bbg = q.bg(btn); if (bbg && getComputedStyle(btn).backgroundColor !== 'rgba(0, 0, 0, 0)') rows.push({ inst: i, scheme: n, label: 'button bg vs section bg (info)', ratio: q.ratio(bbg, rootBg), need: 3, info: true });
        }
        txt('value', root.querySelector('.countdown-timer__value'));
        txt('unit', root.querySelector('.countdown-timer__unit'));
        txt('separator ":"', root.querySelector('.countdown-timer__separator'));
        const tg = root.querySelector('.countdown-timer__toggle');
        if (tg) { const ic = tg.querySelector('svg:not([style*="none"])'); const vis = [...tg.querySelectorAll('svg')].find((s) => getComputedStyle(s).display !== 'none'); const ts = getComputedStyle(vis || tg); const stroke = ts.stroke && ts.stroke !== 'none' ? ts.stroke : null; const fill = ts.fill && ts.fill !== 'none' ? ts.fill : null; const col = stroke || fill || ts.color; const fgc = q.parse(col.startsWith('rgb') ? col : ts.color); const b = q.bg(tg); rows.push({ inst: i, scheme: n, label: 'toggle glyph', color: col, bg: `rgb(${Math.round(b.r)},${Math.round(b.g)},${Math.round(b.b)})`, ratio: q.ratio(fgc.a < 1 ? q.over(fgc, b) : fgc, b), need: 3 }); }
      }
      root.className = orig;
    }
    return rows;
  });

  // A2 rects
  const rects = (page_) => page_.evaluate(() => [...document.querySelectorAll('.countdown-timer')].map((root, i) => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
    const btn = root.querySelector('.countdown-timer__button');
    return { inst: i, button: r(btn), buttonLabel: r(btn?.querySelector('.text-link__label, .button__label')), toggle: r(root.querySelector('.countdown-timer__toggle')), root: r(root), scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth };
  }));
  out.rects1280 = await rects(page);

  // focus ring
  out.focus = [];
  const focusables = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer')].map((root) => [...root.querySelectorAll('a, button')].length));
  for (let i = 0; i < focusables.length; i++) {
    const targets = page.locator('.countdown-timer').nth(i).locator('a, button');
    const cnt = await targets.count();
    for (let k = 0; k < cnt; k++) {
      const el = targets.nth(k);
      await el.scrollIntoViewIfNeeded();
      await page.keyboard.press('Shift+Tab'); await el.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
      await page.waitForTimeout(120);
      const info = await page.evaluate(() => {
        const q = window.__q; const e = document.activeElement; const s = getComputedStyle(e); const b = e.getBoundingClientRect();
        const ow = parseFloat(s.outlineWidth), off = parseFloat(s.outlineOffset) || 0;
        let anc = e.parentElement, clipped = [];
        const ringBox = { l: b.left - off - ow, r: b.right + off + ow, t: b.top - off - ow, b: b.bottom + off + ow };
        while (anc && anc !== document.body) { const a = getComputedStyle(anc); if (/(hidden|clip|auto|scroll)/.test(a.overflowX + a.overflowY)) { const ab = anc.getBoundingClientRect(); if (ringBox.l < ab.left - 0.5 || ringBox.r > ab.right + 0.5 || ringBox.t < ab.top - 0.5 || ringBox.b > ab.bottom + 0.5) clipped.push(anc.className || anc.tagName); } anc = anc.parentElement; }
        const bg = q.bg(e.closest('.countdown-timer')); const oc = q.parse(s.outlineColor);
        return { tag: e.tagName, cls: e.className, outline: `${s.outlineWidth} ${s.outlineStyle} off ${s.outlineOffset}`, outlineColor: s.outlineColor, ratioVsSection: q.ratio(oc.a < 1 ? q.over(oc, bg) : oc, bg), boxShadow: s.boxShadow, clippedBy: clipped, matchesFocusVisible: e.matches(':focus-visible'), rect: { x: b.x, y: b.y, w: b.width, h: b.height } };
      });
      const shot = `${outDir}/cd-focus-i${i}-k${k}.png`;
      const rt = await page.locator('.countdown-timer').nth(i).boundingBox();
      await page.screenshot({ path: shot, clip: { x: Math.max(0, rt.x), y: Math.max(0, rt.y - 6), width: rt.width, height: rt.height + 12 } }).catch(() => {});
      out.focus.push({ inst: i, k, shot, ...info });
    }
  }

  // axe
  const axeRun = async (label) => { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).include('.countdown-timer').analyze(); return { label, n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')), help: v.help })) }; };
  out.axe = [await axeRun('1280')];
  // pressed state
  const tg = page.locator('.countdown-timer__toggle').first();
  if (await tg.count()) { await tg.click().catch(() => {}); out.pressedAttr = await tg.getAttribute('aria-pressed'); out.axe.push(await axeRun('1280 toggle clicked')); await tg.click().catch(() => {}); }

  // reflow
  out.reflow = [];
  for (const [w, h, label] of [[320, 800, '320'], [320, 256, '320x256 (1280@400%)'], [1280, 800, '1280']]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
      const de = document.documentElement;
      const roots = [...document.querySelectorAll('.countdown-timer')].map((root, i) => { const b = root.getBoundingClientRect(); const over = [...root.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5).map((e) => e.className || e.tagName).slice(0, 5); const hd = root.querySelector('.countdown-timer__heading'); const lh = hd ? parseFloat(getComputedStyle(hd).lineHeight) : 0; return { i, w: +b.width.toFixed(1), h: +b.height.toFixed(1), root_scrollW: root.scrollWidth, root_clientW: root.clientWidth, overflowing: over, headingLines: hd && lh ? Math.round(hd.getBoundingClientRect().height / lh) : null, heading: hd?.textContent.slice(0, 70) }; });
      return { scrollW: de.scrollWidth, clientW: de.clientWidth, hscroll: de.scrollWidth > de.clientWidth, roots };
    });
    const shot = `${outDir}/cd-reflow-${w}x${h}.png`;
    await page.screenshot({ path: shot, fullPage: false });
    out.reflow.push({ label, w, h, shot, ...m });
    if (w === 320 && h === 800) { out.rects320 = await rects(page); out.axe.push(await axeRun('320')); }
  }
  fs.writeFileSync(`${outDir}/countdown-a11y.json`, JSON.stringify(out, null, 1));
  console.log('ok', `${outDir}/countdown-a11y.json`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
