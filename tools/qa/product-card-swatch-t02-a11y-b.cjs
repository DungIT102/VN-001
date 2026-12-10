// PRD-08b T02 AC-T02-A1 (tương phản) + A2 (Tab thật, forced-colors, 320px, axe, LƯU Ý 6).
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t02-a11y-b.cjs <outDir>
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs'); const path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const SEL = (c) => '[data-qa-swatch-cases] [data-qa-case="' + c + '"]';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const CR = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parse = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
(async () => {
  const R = { date: new Date().toISOString() };
  // ---- A1 contrast sweep (checked: scrim 0.7 black inner 2px, white outer 1px, white border) over gray image 0..255
  const sweep = [];
  for (let g = 0; g <= 255; g += 15) {
    const bg = [g, g, g]; const scrimEff = bg.map((v) => v * 0.3);
    const a = CR([255, 255, 255], bg), b = CR(scrimEff, bg);
    sweep.push({ g, whiteOuter: +a.toFixed(2), scrimInner: +b.toFixed(2), best: +Math.max(a, b).toFixed(2) });
  }
  R.checkedSweep = sweep; R.checkedWorstBest = Math.min(...sweep.map((s) => s.best));
  console.log('checked ring worst-case best-of-two over gray 0-255:', R.checkedWorstBest, ' worst gray', sweep.find((s) => s.best === R.checkedWorstBest).g);
  console.log('checked white outer ring vs gray: min over g>=170 (light):', Math.min(...sweep.filter((s) => s.g >= 170).map((s) => s.whiteOuter)), ' scrim inner there min:', Math.min(...sweep.filter((s) => s.g >= 170).map((s) => s.scrimInner)));

  for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: w, height: 900 } });
    await page.evaluate(() => document.querySelector('newsletter-popup, #NewsletterPopup')?.remove());
    const V = (R['w' + w] = {});
    // focus ring colors under scheme-1/2 and over gray backgrounds
    V.ring = {};
    for (const scheme of ['scheme-1', 'scheme-2']) {
      const r = await page.evaluate((scheme) => {
        const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="s1"]');
        const root = li.querySelector('[data-product-card]');
        root.className = root.className.replace(/color-scheme-\d+/, 'color-' + scheme);
        const cc = getComputedStyle(root);
        return { text: cc.getPropertyValue('--stf-scheme-text'), bg: cc.getPropertyValue('--stf-scheme-bg') };
      }, scheme);
      const t = parse(r.text.replace('/', ' ')), b = parse(r.bg.replace('/', ' '));
      const rows = [];
      for (let g = 0; g <= 255; g += 15) { const bgc = [g, g, g]; rows.push({ g, inner: +CR(t, bgc).toFixed(2), outer: +CR(b, bgc).toFixed(2), best: +Math.max(CR(t, bgc), CR(b, bgc)).toFixed(2) }); }
      V.ring[scheme] = { text: r.text, bg: r.bg, innerVsOuter: +CR(t, b).toFixed(2), worstBestOverGray: Math.min(...rows.map((x) => x.best)), worstAtGray: rows.reduce((m, x) => (x.best < m.best ? x : m)).g };
    }
    await page.evaluate(() => document.querySelectorAll('[data-product-card]').forEach((r) => { r.className = r.className.replace(/color-scheme-\d+/, 'color-scheme-1'); }));
    console.log(w, 'ring', JSON.stringify(V.ring));

    // ---- A2 Tab thật tới nhóm S1
    await page.evaluate(() => { const li = document.querySelector('[data-qa-case="s1"]'); const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p'; li.parentElement.insertBefore(p, li); p.focus(); });
    await page.locator('[data-qa-case="s1"]').scrollIntoViewIfNeeded();
    const stops = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      const d = await page.evaluate(() => {
        const e = document.activeElement; const r = e.getBoundingClientRect();
        const lab = e.matches('input[type=radio]') ? document.querySelector('label[for="' + e.id + '"]') : null;
        const mediaEl = e.closest('.product-card__media');
        let clipped = null;
        if (lab && mediaEl) {
          const ring = lab.getBoundingClientRect(); const m = mediaEl.getBoundingClientRect();
          const ext = 2 + 4 + 2; // after inset -4px from padding edge (border 2) + shadows 2+2... measured below via ::after
          const ac = getComputedStyle(lab, '::after');
          clipped = { labelToMedia: { top: +(ring.top - m.top).toFixed(1), right: +(m.right - ring.right).toFixed(1), left: +(ring.left - m.left).toFixed(1) }, afterInset: ac.inset, afterShadow: ac.boxShadow, afterOutline: ac.outlineStyle + ' ' + ac.outlineWidth, fvMatch: e.matches(':focus-visible') };
        }
        return { tag: e.tagName, cls: e.className, id: e.id, case: e.closest('[data-qa-case]')?.dataset.qaCase || null, clipped };
      });
      stops.push(d);
      if (d.clipped && !V.shotFile) {
        const lab = page.locator('label[for="' + d.id + '"]');
        const box = await lab.boundingBox();
        V.shotFile = path.join(out, 't02-focus-' + w + '.png');
        await page.screenshot({ path: V.shotFile, clip: { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 20), width: 140, height: box.height + 40 }, scale: 'device' });
        // overlap by other element at ring corners (2.4.11): elementFromPoint on ring extents
        V.cover = await page.evaluate((id) => {
          const lab = document.querySelector('label[for="' + id + '"]'); const r = lab.getBoundingClientRect(); const bad = [];
          for (const [x, y] of [[r.left - 5, r.top - 5], [r.right + 5, r.top - 5], [r.left - 5, r.bottom + 5], [r.right + 5, r.bottom + 5], [r.left - 5, r.top + r.height / 2], [r.right + 5, r.top + r.height / 2], [r.left + r.width / 2, r.top - 5], [r.left + r.width / 2, r.bottom + 5]]) {
            const e = document.elementFromPoint(x, y); if (!e) continue; bad.push((e.className || e.tagName).toString().slice(0, 50));
          }
          return bad;
        }, d.id);
        // ring pixel check: compare screenshot clipped region... visual via image
      }
    }
    V.tabStops = stops;
    console.log(w, 'tab', JSON.stringify(stops.map((s) => [s.case, s.tag, s.id, s.clipped && s.clipped.labelToMedia, s.clipped && s.clipped.fvMatch])), 'cover', JSON.stringify(V.cover));
    console.log(w, 'afterRing', JSON.stringify(stops.find((s) => s.clipped)?.clipped));

    // ---- forced colors, checked swatch
    const ctxPage = page;
    await ctxPage.emulateMedia({ forcedColors: 'active' });
    const radio = ctxPage.locator('[data-qa-case="s1"] input[type=radio]').first();
    await ctxPage.locator('label[for="' + (await radio.getAttribute('id')) + '"]').click({ force: false }).catch(() => {});
    const lab0 = ctxPage.locator('[data-qa-case="s1"] label.product-card__swatch').first();
    const labs = ctxPage.locator('[data-qa-case="s1"] label.product-card__swatch');
    const b = await lab0.boundingBox(); const b2 = await labs.nth(1).boundingBox();
    V.fcInfo = await ctxPage.evaluate(() => { const l = document.querySelectorAll('[data-qa-case="s1"] label.product-card__swatch'); return [...l].map((x) => { const c = getComputedStyle(x); return { checked: x.previousElementSibling.checked, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, border: c.borderTopWidth + ' ' + c.borderTopColor, shadow: c.boxShadow, forcedAdj: c.forcedColorAdjust, bg: c.backgroundColor }; }); });
    V.fcShot = path.join(out, 't02-forced-' + w + '.png');
    await ctxPage.screenshot({ path: V.fcShot, clip: { x: Math.max(0, Math.min(b.x, b2.x) - 20), y: Math.max(0, b.y - 20), width: Math.abs(b2.x - b.x) + 100, height: b.height + 40 } });
    await ctxPage.emulateMedia({ forcedColors: 'none' });
    console.log(w, 'forced', JSON.stringify(V.fcInfo));

    // ---- axe S1/S4/S6 (with a checked radio in S1)
    V.axe = {};
    for (const c of ['s1', 's4', 's6']) {
      const res = await new AxeBuilder({ page }).include(SEL(c)).withTags(TAGS).analyze();
      V.axe[c] = res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((x) => x.target.join(' ') + ' | ' + (x.any[0]?.message || '')) }));
    }
    console.log(w, 'axe', JSON.stringify(V.axe));

    // ---- LƯU Ý 6: chọn màu + focus nút options S1, axe color-contrast
    if (w === 1440) {
      await page.locator('[data-qa-case="s1"] label.product-card__swatch').nth(1).click();
      await page.evaluate(() => document.querySelector('[data-qa-case="s1"] .product-card__button--options')?.focus());
      const res = await new AxeBuilder({ page }).include(SEL('s1')).withTags(TAGS).analyze();
      V.note6 = res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((x) => ({ t: x.target.join(' '), html: x.html.slice(0, 160), data: x.any[0]?.data })) }));
      V.note6pass = res.passes.filter((p) => p.id === 'color-contrast').length;
      console.log('note6', JSON.stringify(V.note6));
    }
    await browser.close();
  }

  // ---- 320px reflow
  const { browser: b3, page: p3 } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: 320, height: 800 } });
  await p3.evaluate(() => document.querySelector('newsletter-popup, #NewsletterPopup')?.remove());
  R.w320 = await p3.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, swatchScroll: [...document.querySelectorAll('[data-qa-swatch-cases] .product-card')].map((c) => c.scrollWidth <= c.clientWidth) }));
  console.log('320', JSON.stringify(R.w320));
  await p3.locator('[data-qa-case="s1"]').scrollIntoViewIfNeeded();
  R.shot320 = path.join(out, 't02-320.png');
  await p3.locator('[data-qa-case="s1"]').screenshot({ path: R.shot320 });
  await b3.close();
  fs.writeFileSync(path.join(out, 't02-b.json'), JSON.stringify(R, null, 2));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
