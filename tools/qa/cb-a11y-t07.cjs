// PRD-15 collection-banner T07 AC-A1. Run (from tools/):
//   STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/cb-a11y-t07.cjs <outDir>
// Per page x (1440, 375): axe (all tags, preview bar/popup removed, banner scrolled to centre, settle), Tab sequence (first 14 stops,
// rect, covered-by-header check via elementFromPoint, outline), then 320x256 reflow (scrollWidth). Optional tmp DOM link in description.
const fs = require('fs'); const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PAGES = { real: '/collections/all-dresses', plain: '/collections/best-sellers', fixture: '/collections/all-dresses?view=qa-collection-banner' };
const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true });
const sum = (r) => ({ violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 140)) })), incomplete: r.incomplete.map((v) => v.id + ':' + v.nodes.length), passes: r.passes.length });
(async () => {
  const res = {};
  for (const [k, p] of Object.entries(PAGES)) {
    for (const w of [1440, 375]) {
      const { browser, page } = await openPreview({ path: p, viewport: { width: w, height: 900 } });
      await page.waitForTimeout(1000);
      await page.evaluate(() => { document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()); });
      // Tab first (before scroll): sequence
      await page.evaluate(() => window.scrollTo(0, 0)); await settle(page);
      const seq = [];
      for (let i = 0; i < 16; i++) {
        await page.keyboard.press('Tab'); await settle(page);
        seq.push(await page.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body) return { none: true };
          const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
          const hdr = document.querySelector('site-header'); const hr = hdr ? hdr.getBoundingClientRect() : { bottom: 0 };
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2; const top = document.elementFromPoint(cx, cy);
          const visible = cy >= 0 && cy <= innerHeight;
          return { tag: e.tagName.toLowerCase(), cls: (e.className && e.className.baseVal === undefined ? e.className : '').toString().slice(0, 40), text: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30), top: Math.round(r.top), h: Math.round(r.height), inViewport: visible, obscured: visible && top && !(e === top || e.contains(top) || top.contains(e)), obscBy: visible && top && !(e === top || e.contains(top) || top.contains(e)) ? (top.className || top.tagName).toString().slice(0, 40) : null, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, hdrBottom: Math.round(hr.bottom) };
        }));
        if (seq.length > 3 && seq[seq.length - 1].tag === undefined) break;
      }
      await page.screenshot({ path: path.join(outDir, `a1-${k}-${w}-tab.png`) });
      // axe at rest
      await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('.collection-banner') && document.querySelector('.collection-banner').scrollIntoView({ block: 'center' }); });
      await settle(page);
      const full = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const noBar = await new AxeBuilder({ page }).withTags(TAGS).exclude('#preview-bar-iframe').exclude('[id*=preview-bar]').analyze();
      res[`${k}@${w}`] = { url: p, banner: await page.evaluate(() => !!document.querySelector('.collection-banner')), axeFull: sum(full), axeNoBar: sum(noBar), tab: seq };
      await page.screenshot({ path: path.join(outDir, `a1-${k}-${w}-rest.png`) });
      await browser.close();
    }
    // reflow 320x256
    const { browser, page } = await openPreview({ path: p, viewport: { width: 320, height: 256 } });
    await page.waitForTimeout(1000); await settle(page);
    res[`${k}@320x256`] = await page.evaluate(() => { const d = document.documentElement; const b = document.querySelector('.collection-banner'); return { docScroll: [d.scrollWidth, d.clientWidth], bodyScroll: [document.body.scrollWidth, document.body.clientWidth], bannerScroll: b ? [b.scrollWidth, b.clientWidth] : null, bannerH: b ? Math.round(b.getBoundingClientRect().height) : null }; });
    await page.screenshot({ path: path.join(outDir, `a1-${k}-320x256.png`) });
    await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'a1.json'), JSON.stringify(res, null, 1));
  const brief = {}; for (const [k, v] of Object.entries(res)) brief[k] = v.axeFull ? { banner: v.banner, axeFull: v.axeFull.violations.map((x) => x.id + '(' + x.impact + '):' + x.nodes.join(' ;; ')), axeNoBar: v.axeNoBar.violations.map((x) => x.id + '(' + x.impact + ')'), inc: v.axeNoBar.incomplete, tab: v.tab.map((t) => t.none ? 'none' : `${t.tag}.${t.cls}|${t.text}|top${t.top}${t.obscured ? '|OBSCURED:' + t.obscBy : ''}|${t.outline}`) } : v;
  console.log(JSON.stringify(brief, null, 1));
})();
