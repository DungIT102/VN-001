// Usage (from tools/): node qa/media-sections.cjs [chromium|firefox|webkit]
// Checks media-columns and image-with-text on ?view=qa-home-h1b: alt attribute, axe, 120-character word, tab stops of the scrolling rows. Needs QA_BASE, STORE_PASSWORD.
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default;
const b = process.argv[2] || 'chromium';
(async () => {
  let bad = 0; const log = (ok, ...a) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', b, ...a); };
  for (const path of ['/?view=qa-home-h1b', '/?view=qa-home-h1b-iwt1st']) for (const w of [1440, 768, 375, 320]) {
    const { browser, page } = await openPreview({ path, browserName: b, viewport: { width: w, height: w === 320 ? 256 : 900 } });
    try {
      const S = '.s-media-columns, .s-image-with-text';
      const alt = await page.evaluate((s) => { const i = [...document.querySelectorAll(s)].flatMap((e) => [...e.querySelectorAll('img')]); return { imgs: i.length, noAlt: i.filter((x) => !x.hasAttribute('alt')).length, allPage: document.querySelectorAll('img:not([alt])').length }; }, S);
      log(alt.imgs > 0 && alt.noAlt === 0, path, w, 'alt', JSON.stringify(alt));
      await page.evaluate(async (s) => { for (const e of document.querySelectorAll(s)) { e.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 150)); } }, S);
      await settle(page);
      let ax = new AxeBuilder({ page });
      for (const c of ['.s-media-columns', '.s-image-with-text']) if (await page.locator(c).count()) ax = ax.include(c);
      const v = (await ax.analyze()).violations;
      log(v.length === 0, path, w, 'axe', v.map((x) => x.id + ':' + x.nodes.length).join(',') || 0);
      const scroll = await page.evaluate(() => { const p = document.querySelector('.b-image-text-row .sn-media-caption'); const before = document.documentElement.scrollWidth; const n = document.createElement('p'); n.textContent = 'https://example.com/' + 'a'.repeat(120); p.append(n); const c = p.closest('.b-image-text-row__content').getBoundingClientRect(); return { before, after: document.documentElement.scrollWidth, caption: Math.round(p.getBoundingClientRect().width), content: Math.round(c.width) }; });
      log(scroll.after <= scroll.before && scroll.caption <= scroll.content, path, w, 'long word', JSON.stringify(scroll));
      if (w === 375 && !path.includes('iwt1st')) {
        const tabs = await page.evaluate(() => [...document.querySelectorAll('.s-media-columns__scroller')].map((e) => e.closest('.shopify-section').id.split('__').pop() + ':' + e.getAttribute('tabindex') + ':' + (e.querySelector('a') ? 'link' : 'nolink') + ':' + (e.getAttribute('aria-label') ? 'named' : '-')));
        console.log('INFO', b, tabs.join(' '));
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => { document.querySelector('.s-media-columns').setAttribute('tabindex', '-1'); document.querySelector('.s-media-columns').focus(); });
        const seen = [];
        for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); seen.push(await page.evaluate(() => { const a = document.activeElement; const s = a.closest('.shopify-section'); return (s ? s.id.split('__').pop() : '-') + '/' + a.tagName; })); }
        const linked = tabs.filter((t) => t.includes(':link:')).map((t) => t.split(':')[0]);
        log(!seen.some((x) => linked.some((l) => x === l + '/DIV')), 'tab', seen.join(' '));
      }
    } finally { await browser.close(); }
  }
  console.log('failed=' + bad);
})().catch((e) => { console.error(e.message); process.exit(2); });
