// Tab qua MOI .slideshow tren trang: do nut bi che / ngoai khung / duoi header dinh; mode forced = forced-colors.
// Chay tu tools/: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-tab-all.cjs <outDir> [path] [forced]
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const [, , out, P = '/?view=qa-slideshow-controls-all', mode] = process.argv;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const res = {};
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const { browser, page } = await openPreview({ path: P, browserName: 'chromium', viewport: { width: w, height: h }, contextOptions: mode === 'forced' ? { forcedColors: 'active' } : {} });
    await page.evaluate(() => { document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()); });
    await page.addStyleTag({ content: '[class*="shopify-pc"],#shopify-pc__banner{display:none!important}' });
    await settle(page);
    const n = await page.locator('.slideshow').count();
    for (let i = 0; i < n; i++) {
      await page.evaluate((i) => { const s = document.querySelectorAll('.slideshow')[i]; s.scrollIntoView({ block: 'center' }); const b = document.createElement('button'); b.id = 'qa-anchor'; b.textContent = 'a'; s.parentElement.insertBefore(b, s); b.focus(); }, i);
      await settle(page);
      const rows = [];
      for (let k = 0; k < 14; k++) {
        await page.keyboard.press('Tab'); await page.waitForTimeout(400);
        const s = await page.evaluate((i) => {
          const a = document.activeElement; const sec = document.querySelectorAll('.slideshow')[i];
          if (!a || !sec.contains(a)) return { out: true, tag: a && a.tagName };
          const r = a.getBoundingClientRect(); const top = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1));
          const c = getComputedStyle(a); const hdr = document.querySelector('.site-header'); const hr = hdr && getComputedStyle(hdr).position !== 'static' ? hdr.getBoundingClientRect() : null;
          const trk = a.closest('.carousel__track'), sl = a.closest('.carousel__slide'); let inFrame = null;
          if (trk && sl) { const t = trk.getBoundingClientRect(), q = sl.getBoundingClientRect(); inFrame = q.left >= t.left - 2 && q.right <= t.right + 2 && q.top >= t.top - 2 && q.bottom <= t.bottom + 2; }
          return { label: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 28), cls: String(a.className).slice(0, 36), w: Math.round(r.width), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= innerHeight, covered: !(top === a || a.contains(top) || (top && top.contains(a))), topEl: top ? top.tagName + '.' + String(top.className).slice(0, 30) : null, hdrOverlap: hr ? Math.round(Math.max(0, hr.bottom - r.top)) : 0, inFrame, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, border: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, svg: !!a.querySelector('svg') };
        }, i);
        rows.push(s); if (s.out) break;
      }
      res['S' + (i + 1) + '@' + w] = rows;
      await page.screenshot({ path: out + '/' + (mode || 'tab') + '-S' + (i + 1) + '-' + w + '.png' });
      await page.evaluate(() => document.getElementById('qa-anchor').remove());
    }
    await browser.close();
  }
  fs.writeFileSync(out + '/' + (mode || 'tab') + '-all.json', JSON.stringify(res, null, 1));
  for (const [k, v] of Object.entries(res)) { console.log(k); for (const r of v) console.log('  ', r.out ? 'OUT' : [r.label, r.cls, r.w + 'x' + r.h, 'view=' + r.inView, 'cov=' + r.covered + '(' + r.topEl + ')', 'hdr=' + r.hdrOverlap, 'frame=' + r.inFrame, 'ol=' + r.outline].join('|')); }
})().catch((e) => { console.error(e.message); process.exit(1); });
