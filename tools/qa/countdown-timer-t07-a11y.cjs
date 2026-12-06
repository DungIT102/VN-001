/**
 * countdown-timer-t07-a11y.cjs — PRD-05c AC-T07-A1: mỗi instance × 1440/375 × scheme 1-3 (đổi class trong DOM): axe (trong .countdown-timer + cả trang trừ thanh preview Shopify),
 * Tab thật qua cả thanh (ring, bị cắt, bị header dính che), chồng vùng chạm ::before của link gạch chân (mở 8px trên/dưới) với phần tử khác + elementFromPoint.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-t07-a11y.cjs <outDir> [path=/?view=qa-countdown-timer]
 * Ghi <outDir>/t07-a11y.json và ảnh t07-<vw>-tab-<n>.png.
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const fmt = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ t: n.target.join(' '), html: n.html.slice(0, 140) })) }));

(async () => {
  const [outDir, path = '/?view=qa-countdown-timer'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const out = { vps: [] };
  for (const [vw, vh, mobile] of [[1440, 900, false], [375, 812, true]]) {
    const { browser, page, status } = await openPreview({ path, viewport: { width: vw, height: vh }, contextOptions: mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
    const res = { vw, status };
    await page.waitForTimeout(800);
    res.instances = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer')].map((e, i) => ({ i, id: e.id, cls: e.className, heading: e.querySelector('.countdown-timer__heading')?.textContent, btn: e.querySelector('.countdown-timer__button')?.className, toggle: !!e.querySelector('.countdown-timer__toggle'), headingLink: !!e.querySelector('.countdown-timer__heading a') })));

    // axe: whole page (incl. preview bar), then scoped
    const whole = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    res.axeWholePage = fmt(whole);
    res.axeWholePageNotPreviewBar = whole.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.filter((n) => !/shopify-pc|preview-bar/.test(n.target.join(' '))).map((n) => n.target.join(' ')) })).filter((v) => v.nodes.length);
    res.axeScheme = [];
    for (const n of [1, 2, 3]) {
      await page.evaluate((n) => document.querySelectorAll('.countdown-timer').forEach((r) => { if (!r.dataset.o) r.dataset.o = r.className; r.className = r.dataset.o.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + n; }), n);
      await page.waitForTimeout(250);
      const r = await new AxeBuilder({ page }).withTags(TAGS).include('.countdown-timer').analyze();
      res.axeScheme.push({ scheme: n, n: r.violations.length, v: fmt(r) });
    }
    await page.evaluate(() => document.querySelectorAll('.countdown-timer').forEach((r) => { r.className = r.dataset.o; }));

    // Tab through page
    await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement && document.activeElement.blur(); });
    res.tab = [];
    let shotN = 0;
    for (let k = 0; k < 120; k++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        const root = e.closest('.countdown-timer');
        const s = getComputedStyle(e), b = e.getBoundingClientRect();
        const ow = parseFloat(s.outlineWidth) || 0, off = parseFloat(s.outlineOffset) || 0;
        const ring = { l: b.left - off - ow, r: b.right + off + ow, t: b.top - off - ow, b: b.bottom + off + ow };
        const clipped = []; let a = e.parentElement;
        while (a && a !== document.body) { const cs = getComputedStyle(a); if (/(hidden|clip|auto|scroll)/.test(cs.overflowX + cs.overflowY)) { const ab = a.getBoundingClientRect(); if (ring.l < ab.left - 0.5 || ring.r > ab.right + 0.5 || ring.t < ab.top - 0.5 || ring.b > ab.bottom + 0.5) clipped.push(a.className || a.tagName); } a = a.parentElement; }
        const stick = [...document.querySelectorAll('header, .shopify-section-group-header-group *')].filter((x) => { const p = getComputedStyle(x).position; return (p === 'fixed' || p === 'sticky') && !x.contains(e) && !root?.contains(x); }).map((x) => ({ c: x.className || x.tagName, r: x.getBoundingClientRect() })).filter((x) => x.r.height > 0 && x.r.bottom > ring.t && x.r.top < ring.b && x.r.right > ring.l && x.r.left < ring.r).map((x) => x.c);
        return { inCd: !!root, rootId: root?.id, tag: e.tagName, cls: e.className?.baseVal ?? e.className, name: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 50), pressed: e.getAttribute('aria-pressed'), outline: `${s.outlineWidth} ${s.outlineStyle} off ${s.outlineOffset} ${s.outlineColor}`, focusVisible: e.matches(':focus-visible'), rect: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }, clippedBy: clipped, obscuredBy: stick, hasTabindexPositive: e.tabIndex > 0 };
      });
      if (!info) { res.tab.push({ k, none: true }); continue; }
      res.tab.push({ k, ...info });
      if (info.inCd) { shotN++; const rt = await page.locator('#' + info.rootId).boundingBox(); await page.screenshot({ path: `${outDir}/t07-${vw}-tab-${shotN}.png`, clip: { x: 0, y: Math.max(0, rt.y - 10), width: vw, height: rt.height + 20 } }).catch(() => {}); info.shot = `${outDir}/t07-${vw}-tab-${shotN}.png`; }
    }
    // Shift+Tab sanity: reverse back one step
    // overlap of ::before hit area with other interactive elements
    await page.evaluate(() => window.scrollTo(0, 0));
    res.overlap = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer')].map((root, i) => {
      const btn = root.querySelector('.countdown-timer__button.text-link--underline');
      if (!btn) return { i, skip: 'no underline link' };
      const b = btn.getBoundingClientRect(); const ext = { l: b.left, r: b.right, t: b.top - 8, b: b.bottom + 8 };
      const others = [...document.querySelectorAll('a, button, input, select, textarea, summary, [tabindex]')].filter((x) => x !== btn && !btn.contains(x));
      const hits = [];
      for (const o of others) {
        const r = o.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const l = Math.max(ext.l, r.left), rr = Math.min(ext.r, r.right), t = Math.max(ext.t, r.top), bb = Math.min(ext.b, r.bottom);
        if (rr > l && bb > t) { const cx = (l + rr) / 2, cy = (t + bb) / 2; const top = document.elementFromPoint(cx, cy); hits.push({ other: (o.className?.baseVal ?? o.className) || o.tagName, area: { w: +(rr - l).toFixed(1), h: +(bb - t).toFixed(1) }, point: [+cx.toFixed(1), +cy.toFixed(1)], topAtPoint: top ? ((top.className?.baseVal ?? top.className) || top.tagName) : null, topIsBtnOrChild: !!top && (top === btn || btn.contains(top)), topIsOther: !!top && (top === o || o.contains(top)) }); }
      }
      // non-interactive text/labels inside root overlapped (info only)
      return { i, btnRect: { w: +b.width.toFixed(1), h: +b.height.toFixed(1) }, extended: ext, hits };
    }));
    // real click at toggle neighbours: click centre of any overlap region found
    res.overlapClicks = [];
    for (const o of res.overlap) for (const h of (o.hits || [])) {
      const u0 = page.url();
      await page.mouse.click(h.point[0], h.point[1]).catch(() => {});
      await page.waitForTimeout(900);
      const navigated = page.url() !== u0;
      let activeAfter = null, pressed = null;
      try { await page.waitForLoadState('load'); activeAfter = await page.evaluate(() => (document.activeElement?.className?.baseVal ?? document.activeElement?.className) || document.activeElement?.tagName); pressed = await page.evaluate(() => document.querySelector('.countdown-timer__toggle')?.getAttribute('aria-pressed')); } catch (e) { activeAfter = 'ERR ' + e.message.slice(0, 40); }
      res.overlapClicks.push({ inst: o.i, other: h.other, point: h.point, topAtPoint: h.topAtPoint, navigated, urlAfter: page.url().slice(0, 100), activeAfter, pressed });
      if (navigated) { await page.goBack({ waitUntil: 'load' }).catch(() => {}); await page.waitForTimeout(500); }
    }
    out.vps.push(res);
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/t07-a11y.json`, JSON.stringify(out, null, 1));
  console.log('ok', `${outDir}/t07-a11y.json`);
})().catch((e) => { console.error(e); process.exit(1); });
