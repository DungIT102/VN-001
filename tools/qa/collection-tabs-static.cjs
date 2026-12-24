// collection-tabs-static.cjs: what the server prints for collection-tabs, without script (PRD-24 a-N1, a-N2, a-N3).
// Run from tools/: QA_BASE=... STORE_PASSWORD=... node qa/collection-tabs-static.cjs
// Reads the raw HTML of /?view=qa-home-h2-tabs, then blocks collection-tabs.js and clicks the links for real.
const { openPreview } = require('./preview.cjs');

const PATH = '/?view=qa-home-h2-tabs';
let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed += 1;
  console.log(ok ? 'PASS' : 'FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
}

(async () => {
  const opened = await openPreview({ path: PATH, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  const { page } = opened;
  await page.route(/collection-tabs\.js/, (route) => route.abort());
  await page.goto(new URL(PATH, page.url()).href, { waitUntil: 'load' });

  const sections = await page.evaluate(async (path) => {
    const doc = new DOMParser().parseFromString(await (await fetch(path)).text(), 'text/html');
    return [...doc.querySelectorAll('collection-tabs')].map((root) => ({
      cards: root.querySelectorAll('[data-collection-tabs-panel] li.s-collection-tabs__item').length,
      tabs: [...root.querySelectorAll('.b-collection-tab')].map((tab) => tab.textContent.trim()),
      current: [...root.querySelectorAll('.b-collection-tab')].map((tab) => tab.getAttribute('aria-current')),
      injected: root.querySelectorAll('.b-collection-tab b').length,
      message: root.querySelector('[data-collection-tabs-panel] .s-collection-tabs__message')?.textContent.replace(/\s+/g, ' ').trim() || null,
      messageLink: root.querySelector('[data-collection-tabs-panel] .s-collection-tabs__message a')?.getAttribute('href') || null,
      high: root.querySelectorAll('[data-collection-tabs-panel] img[fetchpriority="high"]').length,
      eager: [...root.querySelectorAll('[data-collection-tabs-panel] img')].filter((img) => img.getAttribute('loading') !== 'lazy').length,
    }));
  }, PATH);
  check('N1 card counts', JSON.stringify(sections.map((s) => s.cards)) === '[8,4,8,0]', sections.map((s) => s.cards));
  check('N1 only the first tab is current', sections.every((s) => s.current[0] === 'true' && s.current.slice(1).every((v) => v === null)));
  check('N1 empty tab z is not printed', sections[2].tabs.length === 6, sections[2].tabs);
  check('N1 markup in a tab name stays text', sections[1].injected === 0 && sections[1].tabs[0].includes('<b>'), sections[1].tabs[0]);
  check('N1 empty collection has text and link', Boolean(sections[3].message) && sections[3].messageLink === '/collections/qa-empty', sections[3]);
  check('P1 first card of sections 1 to 3 loads early', JSON.stringify(sections.map((s) => s.eager)) === '[1,1,1,0]', sections.map((s) => s.eager));
  check('P1 high priority in section 1 only', JSON.stringify(sections.map((s) => s.high)) === '[1,0,0,0]', sections.map((s) => s.high));

  const first = page.locator('collection-tabs').first();
  const clickTo = async (locator) => {
    await locator.click();
    await page.waitForURL(/\/collections\//, { timeout: 20000 });
    const path = new URL(page.url()).pathname;
    await page.goto(new URL(PATH, page.url()).href, { waitUntil: 'load' });
    return path;
  };
  check('N2 tab 2 opens its collection', (await clickTo(first.locator('.b-collection-tab').nth(1))) === '/collections/bags');
  check('N2 View all opens the first collection', (await clickTo(first.locator('[data-collection-tabs-view-all]'))) === '/collections/sale');

  const cards = await page.evaluate(async () => {
    const response = await fetch('/collections/bags?section_id=collection-tab-cards');
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const list = doc.querySelector('[data-collection-tab-cards]');
    return {
      status: response.status,
      items: list ? list.children.length : -1,
      otherIds: list ? [...list.querySelectorAll('[id]')].map((el) => el.id).filter((id) => !/^(swatch-)?tab-cards-scope/.test(id)) : null,
    };
  });
  check('N3 card section', cards.status === 200 && cards.items > 0 && cards.items <= 12 && cards.otherIds.length === 0, cards);

  for (const width of [768, 1199, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const seen = await page.evaluate(() => [...document.querySelectorAll('collection-tabs')].slice(0, 3).map((root) => {
      const item = root.querySelector('.s-collection-tabs__item').getBoundingClientRect();
      return Math.round(root.querySelector('.s-collection-tabs__panels').getBoundingClientRect().width / item.width);
    }));
    const wanted = width >= 1200 ? '[4,3,5]' : '[4,3,4]';
    check(`columns at ${width}`, JSON.stringify(seen) === wanted, seen);
  }

  await (opened.close ? opened.close() : page.context().browser().close());
  console.log('FAIL =', failed);
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(2); });
