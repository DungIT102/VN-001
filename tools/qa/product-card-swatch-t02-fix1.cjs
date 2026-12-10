// PRD-08b T02 vòng 1 fix: forced-colors outline (checked + focus ring ::after) và giao diện thường, lưới elementFromPoint khi focus.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t02-fix1.cjs <outDir>
const { openPreview } = require('./preview.cjs');
const fs = require('fs'); const path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const snap = () => [...document.querySelectorAll('[data-qa-case="s1"] label.product-card__swatch')].map((l) => {
  const i = l.previousElementSibling; const c = getComputedStyle(l); const a = getComputedStyle(l, '::after');
  return { checked: i.checked, focusVisible: i.matches(':focus-visible'), outline: [c.outlineStyle, c.outlineWidth, c.outlineColor].join(' '), shadow: c.boxShadow,
    after: { content: a.content, outline: [a.outlineStyle, a.outlineWidth, a.outlineColor].join(' '), shadow: a.boxShadow } };
});
(async () => {
  const R = {};
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => document.querySelector('newsletter-popup, #NewsletterPopup')?.remove());
  await page.locator('[data-qa-case="s1"]').scrollIntoViewIfNeeded();
  await page.locator('[data-qa-case="s1"] label.product-card__swatch').nth(1).click();
  for (const fc of ['none', 'active']) {
    await page.emulateMedia({ forcedColors: fc });
    await page.evaluate(() => { document.getElementById('qa-probe')?.remove(); const li = document.querySelector('[data-qa-case="s1"]'); const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p'; li.parentElement.insertBefore(p, li); p.focus(); });
    const S = (R[fc] = {});
    S.noFocus = await page.evaluate(snap);
    for (let k = 0; k < 8; k++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.type === 'radio')) break; }
    S.tabFocused = await page.evaluate(snap); S.activeId = await page.evaluate(() => document.activeElement.id);
    const lab = page.locator('label[for="' + S.activeId + '"]'); const bx = await lab.boundingBox();
    await page.screenshot({ path: path.join(out, 'fix1-' + fc + '-checked-focus.png'), clip: { x: Math.max(0, bx.x - 30), y: Math.max(0, bx.y - 20), width: 150, height: bx.height + 40 } });
    S.grid = await page.evaluate((id) => {
      const labs = [...document.querySelectorAll('[data-qa-case="s1"] label.product-card__swatch')];
      let bad = 0, tot = 0;
      labs.forEach((l) => { const r = l.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        for (let dx = -12; dx < 12; dx += 1.5) for (let dy = -12; dy < 12; dy += 1.5) { const e = document.elementFromPoint(cx + dx + .5, cy + dy + .5); tot++; const o = e && e.closest('label.product-card__swatch'); if (o && o !== l) bad++; } });
      return { tot, hitOtherSwatch: bad };
    }, S.activeId);
    await page.keyboard.press('ArrowRight');
    S.afterArrow = await page.evaluate(snap);
    
  }
  await page.emulateMedia({ forcedColors: 'none' });
  fs.writeFileSync(path.join(out, 'fix1.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
