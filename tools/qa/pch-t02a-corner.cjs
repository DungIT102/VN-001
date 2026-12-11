/** PRD-08c T02a: identify the empty bordered box at media top-right + zone ::after styles. Run: STORE_PASSWORD=.. QA_BASE=.. node qa/pch-t02a-corner.cjs */
const { openPreview, settle } = require('./preview.cjs');
(async () => {
  const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: 1440, height: 900 } });
  await page.addStyleTag({ content: 'newsletter-popup{display:none!important}' }).catch(() => {});
  const loc = page.locator('[data-product-card]').nth(0); await loc.scrollIntoViewIfNeeded();
  const m = await loc.locator('.product-card__media').boundingBox();
  await page.mouse.move(m.x + m.width / 2, m.y + m.height / 2); await settle(page, '[data-product-card]');
  console.log(JSON.stringify(await page.evaluate(() => {
    const c = document.querySelector('[data-product-card]'); const b = c.querySelector('.product-card__media').getBoundingClientRect();
    const e = document.elementFromPoint(b.right - 20, b.top + 20); const chain = []; let p = e;
    while (p && p !== c) { chain.push(p.tagName + '.' + String(p.className).slice(0, 70)); p = p.parentElement; }
    const z = [...c.querySelectorAll('.product-card__zone')].map((q) => { const a = getComputedStyle(q, '::after'); return [a.display, a.height, a.backgroundColor, a.width]; });
    return { chain, html: e && e.outerHTML.slice(0, 220), zones: z };
  })));
  await browser.close();
})().catch((e) => { console.error(String(e)); process.exit(1); });
