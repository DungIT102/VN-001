// Leave the page while collection-facets-update.js is still loading and an action is held.
// --mode hold (module held, then continued) | abort (module aborted: real failure, no navigation)
const qa = require('./preview.cjs');

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const browserName = arg('browser', 'chromium');
const moduleDelay = Number(arg('moduleDelay', 4000));
const pageDelay = Number(arg('pageDelay', 2000));
const action = arg('action', 'tick'); // tick | sort
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const { browser, page } = await qa.openPreview({ path: '/collections/all', browserName, viewport: { width: 1440, height: 900 } });
  try {
    const log = [];
    const t0 = Date.now();
    const note = (what) => log.push(`${Date.now() - t0}:${what}`);
    let held = 0;
    await page.route((url) => url.pathname.endsWith('/collection-facets-update.js'), async (route) => {
      held += 1;
      await wait(moduleDelay);
      await route.continue().catch(() => {});
    });
    await page.route((url) => /\/products\/[^/]+$/.test(url.pathname), async (route) => {
      if (route.request().resourceType() === 'document') await wait(pageDelay);
      await route.continue().catch(() => {});
    });
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (r.isNavigationRequest() && r.frame() === page.mainFrame()) note('nav ' + url.pathname + url.search);
      else if (url.searchParams.has('section_id')) note('section');
    });
    page.on('requestfailed', (r) => {
      if (/collection-facets|section_id|products/.test(r.url())) note('failed ' + new URL(r.url()).pathname.split('/').pop() + ' ' + r.failure()?.errorText);
    });
    await page.waitForFunction(() => !!customElements.get('collection-facets'), null, { timeout: 15000 });
    await page.locator('[aria-controls^="FacetDrawer-"], [commandfor^="FacetDrawer-"]').first().click();
    await wait(300);
    await page.evaluate((what) => {
      if (what === 'sort') return document.querySelectorAll('[data-facets-sort] a')[2].click();
      [...document.querySelectorAll('[data-facets-form] input[type="checkbox"]')]
        .find((i) => !i.checked && !i.disabled && !/availability/.test(i.name)).click();
    }, action);
    await wait(300);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await wait(300);
    const href = await page.evaluate(() => {
      const link = document.querySelector('[data-facets-results] a.product-card__title');
      link.click();
      return link.getAttribute('href');
    });
    await wait(moduleDelay + pageDelay + 4000);
    const at = new URL(page.url());
    const isThere = at.pathname.includes('/products/');
    console.log(held ? (isThere ? 'PASS' : 'FAIL') : 'ERR', 'leave-import', browserName, action, JSON.stringify({ moduleDelay, pageDelay, href, at: at.pathname + at.search, held, log }));
    process.exitCode = held ? (isThere ? 0 : 1) : 2;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error('ERR', e.message);
  process.exitCode = 2;
});
