// collection-facets-a11y.cjs: PRD-22, axe (whole page), duplicate ids, Enter/Tab/Esc and screenshots of the Filter and Sort dialogs on /collections/all.
// Run from tools/: QA_BASE=... node qa/collection-facets-a11y.cjs <1440|375|320> <outDir>
const path = require('path');
const qa = require(path.join(process.cwd(), 'qa', 'preview.cjs'));
const AxeBuilder = require(path.join(process.cwd(), 'node_modules', '@axe-core', 'playwright')).default;
const width = Number(process.argv[2]);
const out = process.argv[3];
(async () => {
  const { browser, page } = await qa.openPreview({ path: '/collections/all', viewport: { width, height: width < 768 ? 812 : 900 } });
  await page.waitForLoadState('load');
  const axe = async (label) => {
    await qa.settle(page);
    const r = await new AxeBuilder({ page }).analyze();
    console.log('AXE', width, label, r.violations.length, JSON.stringify(r.violations.map((v) => [v.id, v.impact, v.nodes.slice(0, 3).map((n) => n.target.join(' '))])));
    const m = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('.main-collection [id]')].map((e) => e.id);
      return { scrollX: document.documentElement.scrollWidth - innerWidth, dupIds: ids.filter((x, i) => ids.indexOf(x) !== i),
        current: document.querySelectorAll('.sn-facet-sort [aria-current="true"]').length,
        open: [...document.querySelectorAll('dialog[open]')].map((d) => d.id), focus: document.activeElement.className || document.activeElement.tagName };
    });
    console.log('INFO', width, label, JSON.stringify(m));
    await page.screenshot({ path: path.join(out, `t0102-${label}-${width}.png`) });
  };
  await axe('closed');
  const openers = await page.evaluate(() => [...document.querySelectorAll('.main-collection button')]
    .filter((b) => (b.getAttribute('commandfor') || b.getAttribute('aria-haspopup')) && b.offsetParent && !b.closest('dialog') && !b.closest('[data-facets-results]'))
    .map((b, i) => { b.dataset.probe = i; return [i, b.getAttribute('commandfor'), b.innerText.trim().slice(0, 40)]; }));
  console.log('OPENERS', JSON.stringify(openers));
  for (const [i, target] of openers) {
    const button = page.locator(`[data-probe="${i}"]`);
    await button.focus();
    await page.keyboard.press('Enter');
    await axe('open-' + i);
    const seen = [];
    for (let k = 0; k < 4; k++) { await page.keyboard.press('Tab'); seen.push(await page.evaluate(() => [document.activeElement.innerText?.trim().slice(0, 25) || document.activeElement.id, !!document.activeElement.closest('dialog[open]')])); }
    await page.keyboard.press('Escape');
    await qa.settle(page);
    console.log('KEYS', width, target, JSON.stringify(seen), 'focusBack', await button.evaluate((b) => b === document.activeElement), 'open', await page.evaluate(() => document.querySelectorAll('dialog[open]').length));
  }
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(2); });
