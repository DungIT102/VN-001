// PRD-08b T04 AC-T04-A1: Tab that + axe tren the S4 truoc/sau chon radio cuoi (Chromium), forced-colors phu.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t04-a11y.cjs <out.json> [width=1440]
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const CASE = '[data-qa-swatch-cases] [data-qa-case="s4"]';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const W = parseInt(process.argv[3] || '1440', 10);

(async () => {
  const out = process.argv[2]; const R = { date: new Date().toISOString(), width: W };
  const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: W, height: 900 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup,#shopify-pc__banner,[id*=newsletter]').forEach(e => e.remove())).catch(() => {});
  const probe = () => page.evaluate((sel) => {
    document.getElementById('qa-probe')?.remove();
    const li = document.querySelector(sel);
    const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p';
    li.parentElement.insertBefore(p, li); li.scrollIntoView({ block: 'center' }); p.focus();
  }, CASE);
  const desc = () => page.evaluate((sel) => {
    const e = document.activeElement; const li = document.querySelector(sel);
    return { in: li.contains(e), tag: e.tagName, type: e.type || null, id: e.id || null, cls: (e.className + '').slice(0, 50),
      inCarousel: !!e.closest('.product-card__carousel'), name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40) };
  }, CASE);
  const tabChain = async () => {
    const stops = [];
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const d = await desc(); if (!d.in) break; stops.push(d); }
    return stops;
  };
  const cardState = () => page.evaluate((sel) => {
    const li = document.querySelector(sel); const card = li.querySelector('[data-product-card]'); const a = document.activeElement;
    const vis = (s) => [...card.querySelectorAll(s)].map(e => getComputedStyle(e).display);
    return { sel: card.hasAttribute('data-swatch-selected'), swatchImgs: card.querySelectorAll('.product-card__image--swatch').length,
      swatchImgDisplay: vis('.product-card__image--swatch'), carouselDisplay: vis('.product-card__carousel'),
      checked: [...li.querySelectorAll('input[type=radio]:checked')].map(r => r.id),
      active: a.tagName + '#' + (a.id || ''), activeInCase: li.contains(a), activeRadio: a.type === 'radio', activeBody: a === document.body };
  }, CASE);
  const axe = async (label) => {
    const r1 = await new AxeBuilder({ page }).include(CASE).withTags(TAGS).analyze();
    await page.evaluate(() => document.getElementById('qa-probe')?.remove());
    const r2 = await new AxeBuilder({ page }).exclude('#PBarNextFrame').withTags(TAGS).analyze();
    const f = (r) => r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 160) })) }));
    R['axe_' + label] = { s4: f(r1), fixture: f(r2) };
  };

  // 1. truoc chon
  await probe(); R.tabBefore = await tabChain(); R.countBefore = R.tabBefore.length;
  R.stateBefore = await cardState();
  // 2. chon radio cuoi bang ban phim
  await probe();
  for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.type === 'radio')) break; }
  R.firstRadio = await desc();
  const nRadios = await page.evaluate((s) => document.querySelectorAll(s + ' input[type=radio]').length, CASE);
  R.nRadios = nRadios;
  for (let i = 0; i < nRadios - 1; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); }
  await settle(page, CASE);
  R.afterSelect = await cardState(); R.afterSelectFocus = await desc();
  // 3. Tab sau chon
  await probe(); R.tabAfter = await tabChain(); R.countAfter = R.tabAfter.length;
  R.carouselStopsAfter = R.tabAfter.filter(s => s.inCarousel).length;
  await settle(page, CASE);
  // 4. axe
  await axe('selected');
  // 5. forced colors
  await page.emulateMedia({ forcedColors: 'active' }); await settle(page, CASE);
  R.forced = await page.evaluate((sel) => {
    const li = document.querySelector(sel); const r = li.querySelector('input[type=radio]:checked');
    const lab = r && (li.querySelector('label[for="' + r.id + '"]') || r.closest('label'));
    const cs = (e, p) => e ? getComputedStyle(e)[p] : null;
    const img = li.querySelector('.product-card__image--swatch'); const rect = img?.getBoundingClientRect();
    return { checkedId: r?.id, labelOutline: [cs(lab, 'outlineStyle'), cs(lab, 'outlineWidth'), cs(lab, 'outlineColor')],
      radioOutline: [cs(r, 'outlineStyle'), cs(r, 'outlineWidth'), cs(r, 'outlineColor')],
      labelBorder: [cs(lab, 'borderStyle'), cs(lab, 'borderTopWidth'), cs(lab, 'borderTopColor')],
      labelBoxShadow: cs(lab, 'boxShadow'), imgDisplay: cs(img, 'display'), imgSize: rect ? [rect.width, rect.height] : null, labelClass: lab?.className };
  }, CASE);
  await probe(); for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.type === 'radio')) break; }
  await settle(page, CASE);
  R.forcedFocus = await page.evaluate(() => { const a = document.activeElement; const lab = document.querySelector('label[for="' + a.id + '"]') || a.closest('label');
    const c = (e) => e ? [getComputedStyle(e).outlineStyle, getComputedStyle(e).outlineWidth, getComputedStyle(e).outlineColor] : null;
    return { id: a.id, focusVisible: a.matches(':focus-visible'), radio: c(a), label: c(lab), labelChecked: a.checked }; });
  await page.screenshot({ path: 'qa/.state/pcs-t04-a11y-forced-' + W + '.png', clip: undefined, fullPage: false }).catch(() => {});
  await page.emulateMedia({ forcedColors: 'none' });
  fs.writeFileSync(out, JSON.stringify(R, null, 2));
  const names = (a) => a.map(s => s.tag + (s.type ? '[' + s.type + ']' : '') + '#' + s.id + (s.inCarousel ? ' (CAROUSEL)' : '')).join(' | ');
  console.log('tab before', R.countBefore, names(R.tabBefore));
  console.log('state before', JSON.stringify(R.stateBefore));
  console.log('radios', nRadios, 'after select', JSON.stringify(R.afterSelect), JSON.stringify(R.afterSelectFocus));
  console.log('tab after', R.countAfter, names(R.tabAfter), 'carouselStops', R.carouselStopsAfter);
  console.log('axe s4', R.axe_selected.s4.length, JSON.stringify(R.axe_selected.s4.map(v => v.id + ':' + v.impact)), 'fixture', R.axe_selected.fixture.length, JSON.stringify(R.axe_selected.fixture.map(v => v.id + ':' + v.impact + ':' + v.nodes.length)));
  console.log('forced', JSON.stringify(R.forced)); console.log('forcedFocus', JSON.stringify(R.forcedFocus));
  await browser.close();
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
