// PRD-08b T01 AC-T01-A1: axe (mọi mức) trên thẻ swatch S1/S4/S6 ở 1440/375, ariaSnapshot, Tab, mũi tên, tách nhóm S1/S6.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t01-a11y.cjs <out.json>
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');

(async () => {
  const outFile = process.argv[2];
  const result = { date: new Date().toISOString(), viewports: {} };
  for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: w, height: 900 } });
    await page.evaluate(() => document.querySelector('newsletter-popup, #NewsletterPopup')?.remove());
    const vp = (result.viewports[w] = {});
    for (const c of ['s1', 's4', 's6']) {
      const li = page.locator(`[data-qa-swatch-cases] [data-qa-case="${c}"]`);
      const sel = `[data-qa-swatch-cases] [data-qa-case="${c}"]`;
      const info = await li.evaluate((el) => {
        const fs = el.querySelector('fieldset.product-card__swatches');
        const radios = [...el.querySelectorAll('input[type=radio]')];
        return {
          fieldset: !!fs, legend: fs?.querySelector('legend')?.textContent.trim(),
          names: [...new Set(radios.map((r) => r.name))], radios: radios.length, checked: radios.filter((r) => r.checked).length,
          labels: radios.map((r) => ({ id: r.id, label: document.querySelector(`label[for="${r.id}"]`)?.textContent.trim() })),
          template: !!el.querySelector('template[data-swatch-images]'),
        };
      });
      const res = await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      const fsLoc = li.locator('fieldset.product-card__swatches');
      const snap = await fsLoc.count() ? await fsLoc.ariaSnapshot() : null;
      vp[c] = {
        info, snap,
        violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 200) })) })),
        incomplete: res.incomplete.map((v) => v.id),
      };
    }
    if (w === 1440) {
      // Tab count S1 and arrows
      const s1 = page.locator('[data-qa-case="s1"]');
      await s1.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.querySelector('[data-qa-case="s1"]').previousElementSibling?.focus?.());
      await page.evaluate(() => { const a = document.querySelector('[data-qa-case="s1"]'); const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p'; a.parentElement.insertBefore(p, a); p.focus(); });
      const stops = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        const d = await page.evaluate(() => { const e = document.activeElement; const li = e.closest('[data-qa-case]'); return { case: li?.dataset.qaCase || null, tag: e.tagName, cls: e.className, type: e.type || null, id: e.id || null }; });
        stops.push(d);
        if (d.case !== 's1') break;
      }
      vp.tabStopsS1 = stops;
      const s1stops = stops.filter((s) => s.case === 's1').length;
      vp.tabCountS1 = s1stops;
      // arrows
      const radios = s1.locator('input[type=radio]');
      const n = await radios.count();
      await radios.first().focus();
      const before = await s1.locator('input:checked').count();
      await page.keyboard.press('ArrowRight');
      const afterArrow = await page.evaluate(() => ({ active: document.activeElement.id, checked: [...document.querySelectorAll('[data-qa-case="s1"] input:checked')].map((r) => r.id) }));
      vp.arrow = { n, checkedBefore: before, afterArrow };
      // separation S1 vs S6: space on S1 first radio, check S6
      await radios.first().focus();
      await page.keyboard.press('Space');
      const sep1 = await page.evaluate(() => ({ s1: [...document.querySelectorAll('[data-qa-case="s1"] input:checked')].map((r) => r.id), s6: [...document.querySelectorAll('[data-qa-case="s6"] input:checked')].map((r) => r.id) }));
      await page.locator('[data-qa-case="s6"] input[type=radio]').nth(1).focus();
      await page.keyboard.press('Space');
      const sep2 = await page.evaluate(() => ({ s1: [...document.querySelectorAll('[data-qa-case="s1"] input:checked')].map((r) => r.id), s6: [...document.querySelectorAll('[data-qa-case="s6"] input:checked')].map((r) => r.id) }));
      vp.separation = { afterS1: sep1, afterS6: sep2 };
      // axe again with a checked radio
      const res2 = await new AxeBuilder({ page }).include('[data-qa-swatch-cases]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      vp.axeAllCasesChecked = res2.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((x) => x.target.join(' ')) }));
    }
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
  for (const w of Object.keys(result.viewports)) for (const c of ['s1', 's4', 's6']) {
    const r = result.viewports[w][c];
    console.log(w, c, 'violations', r.violations.length, r.violations.map((v) => v.id + ':' + v.impact), 'radios', r.info.radios, 'legend', r.info.legend, 'checked', r.info.checked, 'names', r.info.names.length);
  }
  const d = result.viewports[1440];
  console.log('tabCountS1', d.tabCountS1, JSON.stringify(d.arrow), JSON.stringify(d.separation), JSON.stringify(d.axeAllCasesChecked));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
