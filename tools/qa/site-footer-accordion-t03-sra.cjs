// PRD-12b T03 AC-T03-N1: Section Rendering x5 (dem listener matchMedia change con song), resize, Tab, console.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-accordion-t03-sra.cjs <chromium|firefox> [outFile]
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
(async () => {
  const eng = process.argv[2] || 'chromium';
  const outFile = process.argv[3];
  const init = () => {
    window.__mq = [];
    const orig = MediaQueryList.prototype.addEventListener;
    MediaQueryList.prototype.addEventListener = function (t, fn, o) {
      if (t === 'change') window.__mq.push({ media: this.media, signal: o && o.signal });
      return orig.call(this, t, fn, o);
    };
    localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10));
  };
  const { page, browser } = await openPreview({ path: '/?view=qa-site-footer', browserName: eng, viewport: { width: 1440, height: 900 } });
  await page.context().addInitScript(init);
  await page.reload();
  await page.locator('footer-accordion').first().waitFor({ state: 'attached' });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.type() + ': ' + m.text()));
  const live = () => page.evaluate(() => window.__mq.filter((x) => x.media.includes('48em') && !(x.signal && x.signal.aborted)).length);
  const total = () => page.evaluate(() => window.__mq.length);
  const per = () => page.evaluate(() => [...document.querySelectorAll('.shopify-section')].filter((s) => s.querySelector('footer-accordion')).map((s) => ({ id: s.id, acc: s.querySelectorAll('footer-accordion').length })));
  const st = () => page.evaluate(() => [...document.querySelectorAll('footer-accordion')].map((a) => [a.querySelector('details').open, a.querySelector('summary').getAttribute('tabindex')].join('/')));
  const out = { eng, sections: await per(), live0: await live(), total0: await total(), rounds: [] };
  const secs = out.sections;
  for (let r = 1; r <= 5; r++) {
    for (const s of secs) {
      const id = s.id.replace('shopify-section-', '');
      await page.evaluate(async (id) => {
        const res = await fetch(`${Shopify.routes.root}?sections=${id}`);
        const j = await res.json();
        const tpl = document.createElement('template');
        tpl.innerHTML = j[id];
        const inner = tpl.content.querySelector('.shopify-section') || tpl.content.firstElementChild;
        document.getElementById('shopify-section-' + id).replaceWith(inner);
      }, id);
    }
    const accs = await page.evaluate(() => document.querySelectorAll('footer-accordion').length);
    out.rounds.push({ r, accs, live: await live(), total: await total() });
  }
  out.afterSRA1440 = await st();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForFunction(() => matchMedia('(max-width: 47.99em)').matches);
  await page.waitForFunction(() => [...document.querySelectorAll('footer-accordion details')].every((d) => !d.open));
  out.at375 = await st();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForFunction(() => [...document.querySelectorAll('footer-accordion details')].every((d) => d.open));
  out.back1440 = await st();
  // 2 accordion doc lap + click / Enter / Space (375)
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForFunction(() => [...document.querySelectorAll('footer-accordion details')].every((d) => !d.open));
  const sums = page.locator('footer-accordion summary');
  await sums.nth(0).click(); out.click0 = await st();
  await sums.nth(1).focus(); await page.keyboard.press('Enter'); out.enter1 = await st();
  await page.keyboard.press('Space'); out.space1 = await st();
  await sums.nth(0).click(); out.close0 = await st();
  // 1440: Tab count + click blocked + Enter/Space (info)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForFunction(() => [...document.querySelectorAll('footer-accordion details')].every((d) => d.open));
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  let hits = 0;
  for (let i = 0; i < 150; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement?.tagName === 'SUMMARY')) hits++; }
  out.tabHits1440 = hits;
  await page.evaluate(() => document.querySelector('footer-accordion summary').click());
  out.click1440 = await st();
  await page.evaluate(() => document.querySelector('footer-accordion summary').focus());
  await page.keyboard.press('Enter'); out.enter1440 = await st();
  await page.keyboard.press('Space'); out.space1440 = await st();
  out.live1 = await live();
  out.errs = errs;
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s);
  console.log(s);
  await browser.close();
  process.exit(0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
