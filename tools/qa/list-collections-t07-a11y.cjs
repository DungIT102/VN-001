/**
 * list-collections-t07-a11y.cjs — PRD-13 AC-T07-A1: axe (wcag2a/2aa/21aa/22aa + best-practice, mọi mức) toàn trang và tách trong/ngoài
 * `.list-collections`, Tab thật (thứ tự thẻ -> phân trang, ring + bị overflow cắt), 400% (viewport 1440/4=360) cuộn ngang, ariaSnapshot vùng chính.
 * Cặp: Outside=/collections, Inside=/collections?view=qa (trang 1 và page=4).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/list-collections-t07-a11y.cjs <outDir>
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const HIDE = `[class*="shopify-pc"],[id*="shopify-pc__banner"],newsletter-popup{display:none!important}`;
const CASES = [
  ['outside-p1', '/collections'],
  ['inside-p1', '/collections?view=qa'],
  ['inside-p4', '/collections?view=qa&page=4'],
];
const R = {};
async function open(p, w, h) {
  const r = await openPreview({ path: p, browserName: 'chromium', viewport: { width: w, height: h } });
  await r.context.addInitScript(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await r.page.evaluate(() => { document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()); window.scrollTo(0, 0); });
  await r.page.addStyleTag({ content: HIDE });
  await r.page.waitForTimeout(700);
  return r;
}
const describe = () => {
  const e = document.activeElement; if (!e || e === document.body) return { body: true };
  const c = getComputedStyle(e); const r = e.getBoundingClientRect();
  const off = parseFloat(c.outlineOffset) || 0, ow = parseFloat(c.outlineWidth) || 0;
  const ring = { l: r.left - off - ow, t: r.top - off - ow, r: r.right + off + ow, b: r.bottom + off + ow };
  const clippers = [];
  for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const ca = getComputedStyle(a);
    if (ca.overflowX !== 'visible' || ca.overflowY !== 'visible') {
      const ar = a.getBoundingClientRect();
      if (ring.l < ar.left - 0.5 || ring.t < ar.top - 0.5 || ring.r > ar.right + 0.5 || ring.b > ar.bottom + 0.5) clippers.push({ el: a.tagName + '.' + String(a.className).slice(0, 40), overflow: ca.overflowX + '/' + ca.overflowY });
    }
  }
  const sec = e.closest('.list-collections');
  const hdr = document.querySelector('header, .site-header');
  const hr = hdr ? hdr.getBoundingClientRect() : null;
  const sticky = hdr && /fixed|sticky/.test(getComputedStyle(hdr).position);
  return {
    tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 50), text: (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
    href: e.getAttribute('href'), ariaCurrent: e.getAttribute('aria-current'), inSection: !!sec,
    outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, boxShadow: c.boxShadow.slice(0, 60),
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    fullyVisible: r.top >= 0 && r.bottom <= innerHeight, clippedBy: clippers,
    coveredByHeader: !!(sticky && hr && r.top < hr.bottom && r.bottom > hr.top && hr.bottom > 0 && hr.top >= 0 && hr.height < innerHeight / 2),
  };
};
(async () => {
  for (const [tag, p] of CASES) {
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      const key = `${tag}@${w}`; const o = {};
      const { browser, page } = await open(p, w, h);
      // axe
      const ax = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      o.axe = { total: ax.violations.reduce((n, v) => n + v.nodes.length, 0), byImpact: {}, violations: [] };
      for (const v of ax.violations) for (const n of v.nodes) {
        const inSec = await page.evaluate((s) => { try { const e = document.querySelector(s); return !!(e && e.closest('.list-collections')); } catch { return null; } }, n.target[n.target.length - 1]);
        o.axe.byImpact[v.impact] = (o.axe.byImpact[v.impact] || 0) + 1;
        o.axe.violations.push({ id: v.id, impact: v.impact, target: n.target, inSection: inSec, html: n.html.slice(0, 200), fix: (n.failureSummary || '').slice(0, 200) });
      }
      o.axe.passes = ax.passes.length; o.axe.incomplete = ax.incomplete.map((i) => i.id);
      // cấu trúc
      o.struct = await page.evaluate(() => {
        const s = document.querySelector('.list-collections');
        const nav = s && s.querySelector('nav');
        return {
          h1: [...document.querySelectorAll('h1')].map((x) => x.textContent.trim().slice(0, 40)), main: document.querySelectorAll('main').length, lang: document.documentElement.lang,
          cards: s ? s.querySelectorAll('.collection-card').length : 0, headings: s ? [...s.querySelectorAll('h1,h2,h3,h4')].map((x) => x.tagName).join(',') : null,
          listRole: s ? [...s.querySelectorAll('ul,ol')].map((x) => x.tagName + (x.getAttribute('role') || '')).join(',') : null,
          nav: nav ? { label: nav.getAttribute('aria-label'), html: nav.outerHTML.replace(/\s+/g, ' ').slice(0, 900) } : null,
          dupIds: (() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.keys(m).filter((k) => m[k] > 1); })(),
          tabindexPos: [...document.querySelectorAll('[tabindex]')].filter((e) => +e.getAttribute('tabindex') > 0).length,
        };
      });
      o.ariaSnapshot = await page.locator('main').first().ariaSnapshot().catch((e) => 'ERR ' + e.message);
      // Tab
      await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement && document.activeElement.blur(); });
      const stops = []; let inSecSeen = false;
      for (let i = 0; i < 70; i++) {
        await page.keyboard.press('Tab'); await page.waitForTimeout(60);
        const d = await page.evaluate(describe);
        if (d.body) { stops.push(d); break; }
        stops.push(d);
        if (d.inSection) inSecSeen = true;
        if (inSecSeen && !d.inSection) break;
      }
      o.tab = stops.filter((s) => s.inSection || s.body).concat([]);
      o.tabBeforeSection = stops.filter((s) => !s.inSection && !s.body).length;
      o.tabAfter = stops.filter((s) => !s.inSection && !s.body).slice(-1)[0] || null;
      // ảnh ring thẻ đầu + mục phân trang
      const firstCard = page.locator('.collection-card a, a.collection-card').first();
      await firstCard.focus().catch(() => {});
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
      await firstCard.scrollIntoViewIfNeeded().catch(() => {});
      await page.screenshot({ path: `${out}/${key}-ring-card.png` });
      // Shift+Tab ngược từ phân trang: chiều ngược cùng thứ tự?
      const revs = [];
      const lastLink = page.locator('.list-collections nav a, .list-collections nav button').last();
      if (await lastLink.count()) {
        await lastLink.focus();
        for (let i = 0; i < 40; i++) { const d = await page.evaluate(describe); if (!d.inSection) break; revs.push(d.text || d.href); await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(30); }
        o.shiftTabFromLast = revs.length;
      }
      R[key] = o; await browser.close();
    }
    // 400%: viewport 360 (1440/4) và 320
    for (const w of [360, 320]) {
      const key = `${tag}@zoom400-${w}`;
      const { browser, page } = await open(p, w, 225);
      R[key] = await page.evaluate(() => {
        const de = document.documentElement; const wide = [];
        document.querySelectorAll('.list-collections *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > de.clientWidth + 1 && r.width > 0) wide.push(e.tagName + '.' + String(e.className).slice(0, 30) + ' r=' + Math.round(r.right)); });
        return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, bodyScrollWidth: document.body.scrollWidth, overflowX: de.scrollWidth > de.clientWidth, offenders: wide.slice(0, 6), cardRect: (() => { const c = document.querySelector('.collection-card'); const r = c && c.getBoundingClientRect(); return r && { w: Math.round(r.width), h: Math.round(r.height) }; })() };
      });
      await page.screenshot({ path: `${out}/${key}.png`, fullPage: false });
      // Tab ở 360: ring vẫn thấy
      await page.keyboard.press('Tab');
      await browser.close();
    }
  }
  fs.writeFileSync(`${out}/result-a1.json`, JSON.stringify(R, null, 1));
  // tóm tắt
  for (const [k, v] of Object.entries(R)) {
    if (v.axe) console.log(k, 'axe', v.axe.total, JSON.stringify(v.axe.byImpact), 'tabStops', v.tab.length, 'dupIds', v.struct.dupIds.length);
    else console.log(k, 'scrollW', v.scrollWidth, 'clientW', v.clientWidth, 'overflow', v.overflowX, v.offenders.join('|'));
  }
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
