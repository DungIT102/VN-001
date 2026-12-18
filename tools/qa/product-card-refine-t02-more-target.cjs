// PRD-08d T02 vong 2 AC-T02-A2 (2.5.8): vung bam "+N" >= 24x24 theo elementFromPoint; swatch ke van trung.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-t02-more-target.cjs <outDir>
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const VPS = { D: { vp: { width: 1440, height: 900 }, ctx: {} }, M: { vp: { width: 375, height: 812 }, ctx: { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } } };
const MORE = 'a.product-card__swatch-more';
(async () => {
  for (const [vk, v] of Object.entries(VPS)) {
    const { browser, page } = await openPreview({ path: '/collections/all', viewport: v.vp, contextOptions: v.ctx });
    await page.evaluate(() => document.querySelector('newsletter-popup,#NewsletterPopup')?.remove());
    const more = page.locator(MORE).first();
    await more.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page, 'body');
    const r = await page.evaluate((sel) => {
      const m = document.querySelector(sel); const b = m.getBoundingClientRect();
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      const W = Math.max(24, Math.round(b.width)), H = 24;
      let hit = 0, tot = 0;
      for (let y = Math.round(cy - H / 2); y < Math.round(cy + H / 2); y++) for (let x = Math.round(cx - W / 2); x < Math.round(cx + W / 2); x++) {
        tot++; const el = document.elementFromPoint(x + 0.5, y + 0.5); if (el && (el === m || m.contains(el))) hit++;
      }
      const fs = m.closest('fieldset'); const fb = fs.getBoundingClientRect();
      const sw = []; fs.querySelectorAll('.product-card__swatch').forEach((s) => { const q = s.getBoundingClientRect(); const e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); sw.push(e === s); });
      return { rect: [b.width, b.height], hit, tot, fieldsetH: fb.height, swatchOk: sw.every(Boolean), swatchN: sw.length };
    }, MORE);
    console.log(vk, JSON.stringify(r));
    const clip = await more.evaluate((e) => { const b = e.closest('fieldset').getBoundingClientRect(); return { x: Math.max(0, b.x - 8), y: Math.max(0, b.y - 8), width: b.width + 16, height: b.height + 16 }; });
    await page.screenshot({ path: out + '/' + vk + '-rest.png', clip });
    await more.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await settle(page, 'body');
    await page.screenshot({ path: out + '/' + vk + '-focus.png', clip });
    await browser.close();
  }
})();
