// PRD-08b T03 AC-T03-A1: ban phim that (Chromium 1440) tren s1/s4/s6: 1 diem Tab/nhom, mui ten doi radio + hanh vi JS, focus giu o radio, axe sau khi chon.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-swatch-t03-a11y.cjs <out.json>
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');

const state = (cs) => (cs2 => {
  const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="' + cs2 + '"]');
  const a = document.activeElement; const card = li.querySelector('[data-product-card]');
  return {
    active: a.tagName + '#' + (a.id || ''), inCase: li.contains(a), isRadio: a.type === 'radio',
    activeChecked: a.type === 'radio' ? a.checked : null, focusVisible: a.matches(':focus-visible'),
    checked: [...li.querySelectorAll('input[type=radio]:checked')].map(r => r.id),
    sel: card.hasAttribute('data-swatch-selected'), imgs: card.querySelectorAll('.product-card__image--swatch').length,
    href: card.querySelector('.product-card__title')?.getAttribute('href'),
  };
}).bind(null, cs);

(async () => {
  const out = process.argv[2]; const result = { date: new Date().toISOString(), cases: {} };
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup,#shopify-pc__banner,[id*=newsletter]').forEach(e => e.remove())).catch(() => {});
  const tabChain = async (cs, dir) => {
    // from probe button before the case (first) -> Tab until leaving case; returns stops in the case
    const stops = [];
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(dir);
      const d = await page.evaluate((c) => { const e = document.activeElement; const li = e.closest('[data-qa-case]'); return { in: li?.dataset.qaCase === c, tag: e.tagName, type: e.type || null, id: e.id || null, cls: (e.className + '').slice(0, 40), inFs: !!e.closest('fieldset.product-card__swatches') }; }, cs);
      stops.push(d);
      if (!d.in) break;
    }
    return stops;
  };
  const probe = async (cs, where) => page.evaluate(([c, w]) => {
    document.getElementById('qa-probe')?.remove();
    const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="' + c + '"]');
    const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p';
    if (w === 'before') li.parentElement.insertBefore(p, li); else li.parentElement.insertBefore(p, li.nextSibling);
    li.scrollIntoView({ block: 'center' }); p.focus();
  }, [cs, where]);
  for (const cs of ['s1', 's4', 's6']) {
    const r = (result.cases[cs] = {});
    await probe(cs, 'before');
    r.tabBefore = await tabChain(cs, 'Tab');
    r.fsStopsBefore = r.tabBefore.filter(s => s.in && s.inFs).length;
    r.totalBefore = r.tabBefore.filter(s => s.in).length;
    // we are now outside (next stop). Shift+Tab back: should land on the fieldset radio again
    await page.keyboard.press('Shift+Tab');
    r.shiftTabBack = await page.evaluate(() => ({ id: document.activeElement.id, radio: document.activeElement.type === 'radio' }));
    // go to first radio via real Tab chain: refocus probe, Tab until radio
    await probe(cs, 'before');
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.type === 'radio')) break; }
    r.start = await page.evaluate(state, null).catch(() => null);
    r.start = await page.evaluate((c) => { const a = document.activeElement; return { id: a.id, radio: a.type === 'radio', checked: a.checked }; }, cs);
    r.keys = [];
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight']) {
      const before = await page.evaluate(state, null).catch(() => null);
      await page.keyboard.press(key);
      await page.waitForTimeout(150);
      const s = await page.evaluate((c) => {
        const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="' + c + '"]'); const a = document.activeElement; const card = li.querySelector('[data-product-card]');
        return { active: a.tagName + '#' + (a.id || ''), inCase: li.contains(a), isRadio: a.type === 'radio', activeChecked: a.type === 'radio' ? a.checked : null, focusVisible: a.matches(':focus-visible'),
          checked: [...li.querySelectorAll('input[type=radio]:checked')].map(x => x.id), sel: card.hasAttribute('data-swatch-selected'),
          imgs: card.querySelectorAll('.product-card__image--swatch').length, href: card.querySelector('.product-card__title')?.getAttribute('href'),
          radioUrl: a.dataset?.swatchUrl || null, tpl: a.id ? !!card.querySelector('template[data-swatch-images="' + a.id + '"]') : null };
      }, cs);
      s.key = key; s.hrefMatches = s.href === s.radioUrl; s.focusOnChecked = s.isRadio && s.activeChecked && s.checked.length === 1 && s.checked[0] === s.active.split('#')[1];
      s.behaviorOk = s.tpl ? (s.sel && s.imgs >= 1) : (!s.sel && s.imgs === 0);
      r.keys.push(s);
    }
    // Tab chain after selection: probe before, Tab through
    await probe(cs, 'before');
    r.tabAfter = await tabChain(cs, 'Tab');
    r.fsStopsAfter = r.tabAfter.filter(s => s.in && s.inFs).length;
    r.totalAfter = r.tabAfter.filter(s => s.in).length;
    r.tabCountUnchanged = r.totalBefore === r.totalAfter;
    // axe after selecting color with images
    const res = await new AxeBuilder({ page }).include('[data-qa-swatch-cases] [data-qa-case="' + cs + '"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    r.axe = res.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 160) })) }));
    r.axeImgsAtAxe = await page.evaluate((c) => document.querySelectorAll('[data-qa-case="' + c + '"] .product-card__image--swatch').length, cs);
  }
  result.errors = [];
  fs.writeFileSync(out, JSON.stringify(result, null, 2));
  for (const [cs, r] of Object.entries(result.cases)) {
    console.log(cs, 'fsStops before/after', r.fsStopsBefore, r.fsStopsAfter, 'total', r.totalBefore, r.totalAfter, 'shiftTab', JSON.stringify(r.shiftTabBack), 'start', JSON.stringify(r.start));
    for (const k of r.keys) console.log('  ', k.key, k.active, 'chk', k.checked.join(','), 'fv', k.focusVisible, 'focusOnChecked', k.focusOnChecked, 'sel', k.sel, 'imgs', k.imgs, 'tpl', k.tpl, 'hrefOk', k.hrefMatches, 'behav', k.behaviorOk);
    console.log('  axe', r.axe.length, r.axe.map(v => v.id + ':' + v.impact + ':' + v.nodes.length), 'swatchImgs', r.axeImgsAtAxe);
  }
  await browser.close();
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
