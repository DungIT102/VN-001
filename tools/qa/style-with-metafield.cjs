/* PRD-28 (cách D): khối "Style it with" đọc metafield complementary, trang thật. Cần qa-stock-states đang có 3 món
   (node tools/qa/complementary-metafield.mjs set qa-sold-out,qa-one-image,qa-ten-sizes).
   Chạy từ tools/: MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 (WebKit: https://127.0.0.1:9242)
     node qa/style-with-metafield.cjs <chromium|firefox|webkit> <bề rộng> <nojs,inview,arrow,add,axe,tab,reflow>
   add GHI GIỎ, tự dọn. Thoát 0 = mọi ca PASS. */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('../node_modules/@axe-core/playwright').default;

const [engine = 'chromium', widthArg = '1440', cases = 'nojs'] = process.argv.slice(2);
const width = +widthArg;
const isTouch = width < 768;
const PATH = '/products/qa-stock-states?view=qa-complementary';
const ORDER = ['/products/qa-sold-out', '/products/qa-one-image', '/products/qa-ten-sizes'];
const BLOCK = '.product-style-with';
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'PASS' : 'FAIL'} [${engine} ${width}] ${name}`, detail === '' ? '' : JSON.stringify(detail).slice(0, 900)); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function open({ js = true, w = width, view = PATH } = {}) {
  const contextOptions = { javaScriptEnabled: js, ...(isTouch ? { hasTouch: true, ...(engine === 'firefox' ? {} : { isMobile: true }) } : {}) };
  const opened = await openPreview({ path: view, browserName: engine, viewport: { width: w, height: isTouch ? 812 : 900 }, contextOptions });
  opened.errors = [];
  opened.posts = [];
  opened.page.on('pageerror', (e) => opened.errors.push(e.message.slice(0, 160)));
  opened.page.on('request', (r) => { if (/\/cart\/add/.test(r.url())) opened.posts.push(r.url()); });
  if (opened.status !== 200) throw new Error('HTTP ' + opened.status);
  return opened;
}
const center = (locator) => locator.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
const press = (locator) => (isTouch ? locator.tap() : locator.click());

const tests = {
  async nojs() {
    const { browser, page } = await open({ js: false });
    const got = await page.evaluate((sel) => {
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      const blocks = [...document.querySelectorAll(sel)];
      return {
        blocks: blocks.map((b) => ({ height: Math.round(b.getBoundingClientRect().height), h2: [...b.querySelectorAll('h2')].map((h) => h.textContent.trim()),
          cards: [...b.querySelectorAll('li.scroll-row__item')].map((li) => li.querySelector('a[href*="/products/"]').getAttribute('href').split('?')[0]) })),
        duplicates: [...new Set(blocks.flatMap((b) => [b, ...b.querySelectorAll('[id]')]).map((el) => el.id).filter((id) => id && ids.filter((x) => x === id).length > 1))],
        soldOut: blocks[0]?.querySelector('li').innerText.replace(/\s+/g, ' ').trim(),
        soldOutControls: [...(blocks[0]?.querySelectorAll('li:first-child :is(a, button)') ?? [])].map((el) => `${el.localName}${el.disabled ? '[disabled]' : ''}: ${el.getAttribute('aria-label') || el.textContent.replace(/\s+/g, ' ').trim()}`),
      };
    }, BLOCK);
    check('N2 no JS: two blocks, three cards each, in order, visible', got.blocks.length === 2 && got.blocks.every((b) => same(b.cards, ORDER) && b.height > 0), got.blocks);
    check('N2 heading in the first only', same(got.blocks[0]?.h2, ['Style it with']) && got.blocks[1]?.h2.length === 0);
    check('N2 no duplicate id', got.duplicates.length === 0, got.duplicates);
    console.log('INFO sold-out card:', got.soldOut, '|', got.soldOutControls.join(' ; '));
    await browser.close();
  },
  async inview() {
    // P1 evidence: with the anchor used for the CLS run, is the row in the viewport while the page loads?
    for (const view of ['qa-complementary', 'qa-complementary-grid']) {
      const { browser, page } = await open({ view: `/products/qa-stock-states?view=${view}` });
      const anchor = await page.evaluate(() => [...document.querySelectorAll('[id^="ProductAccordion-"]')].at(-1).id);
      await browser.close();
      const second = await open({ view: `/products/qa-stock-states?view=${view}#${anchor}` });
      const rect = await second.page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), screen: innerHeight }; }, BLOCK);
      check(`P1 ${view}: row in view at the anchor`, rect.top < rect.screen && rect.bottom > 0, rect);
      await second.browser.close();
    }
  },
  async arrow() {
    const { browser, page, errors } = await open();
    await page.waitForTimeout(1500);
    const row = page.locator(`${BLOCK} scroll-row`).first();
    await center(row);
    const left = () => row.evaluate((r) => r.querySelector('[data-row-list]').scrollLeft);
    const start = await left();
    await press(row.locator('[data-row-next]')); await page.waitForTimeout(1200);
    const next = await left();
    await press(row.locator('[data-row-prev]')); await page.waitForTimeout(1200);
    const back = await left();
    check('N4 arrows move the row on and back', next > start && back < next && !errors.length, { start, next, back, errors });
    await browser.close();
  },
  async add() {
    const { browser, page, errors, posts } = await open();
    const call = (url, method = 'GET') => page.evaluate(async ([u, m]) => (await fetch(u, { method: m, headers: { Accept: 'application/json' } })).json(), [url, method]);
    await call('/cart/clear.js', 'POST');
    try {
      await page.waitForTimeout(1500);
      const card = page.locator(`${BLOCK}`).first().locator('li').nth(1);
      const button = card.locator('.product-card__icon--add');
      await center(card);
      await page.waitForTimeout(400);
      const variant = await button.evaluate((b) => Number(b.form.querySelector('[name="id"]').value));
      if (!isTouch) await card.hover({ position: { x: 40, y: 40 } });
      await settle(page, BLOCK);
      await press(button); await page.waitForTimeout(3000);
      const lines = (await call('/cart.js')).items.map((i) => ({ id: i.variant_id, quantity: i.quantity }));
      check('N4 one press: one request, right variant, quantity 1', posts.length === 1 && same(lines, [{ id: variant, quantity: 1 }]) && !errors.length, { posts: posts.length, variant, lines, errors });
    } finally {
      await call('/cart/clear.js', 'POST');
      const left = (await call('/cart.js')).item_count;
      check('(cart empty afterwards)', left === 0, left);
    }
    await browser.close();
  },
  async axe() {
    const { browser, page } = await open();
    await page.waitForTimeout(1500);
    await center(page.locator(BLOCK).first()); await settle(page);
    const result = await new AxeBuilder({ page }).include(BLOCK).analyze();
    check('A1 axe 0', result.violations.length === 0 && result.passes.length > 0, { passes: result.passes.length, violations: result.violations.map((v) => [v.id, v.impact, v.nodes.map((n) => n.target.join(' ')).slice(0, 4)]) });
    await browser.close();
  },
  async tab() {
    const { browser, page } = await open();
    await page.waitForTimeout(1500);
    // Start on the last control before the blocks, then Tab until focus has gone past both
    await page.evaluate((sel) => {
      const first = document.querySelector(sel);
      const before = [...document.querySelectorAll('main :is(a[href], button, summary, input)')].filter((el) => el.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING && el.checkVisibility() && !el.disabled);
      before.at(-1).focus();
    }, BLOCK);
    const stops = [];
    let entered = false;
    let isOut = false;
    for (let i = 0; i < 60 && !isOut; i += 1) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(350);
      const stop = await page.evaluate((sel) => {
        const el = document.activeElement;
        const r = el.getBoundingClientRect();
        const rings = [el, ...el.querySelectorAll('*')].concat(el.closest('.product-card') ?? []).some((n) => { const s = getComputedStyle(n); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1; });
        // The card title draws its ring on ::after, over the whole card
        const after = getComputedStyle(el, '::after');
        const hasOverlayRing = after.content !== 'none' && after.boxShadow !== 'none';
        const at = document.elementFromPoint(Math.min(Math.max(r.x + r.width / 2, 1), innerWidth - 1), Math.min(Math.max(r.y + r.height / 2, 1), innerHeight - 1));
        return { inside: Boolean(el.closest(sel)), name: `${el.localName}: ${(el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim().slice(0, 40)}`, ring: rings || hasOverlayRing,
          inScreen: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, covered: Boolean(at?.closest('.site-header, [data-sticky-buy]')) };
      }, BLOCK);
      if (stop.inside) { entered = true; stops.push(stop); } else if (entered) isOut = true;
    }
    const bad = stops.filter((s) => !s.ring || !s.inScreen || s.covered);
    check('A1 Tab goes through both blocks, focus seen at every stop, no trap', entered && isOut && bad.length === 0, { stops: stops.length, isOut, bad });
    console.log('INFO stops:', stops.map((s) => s.name).join(' | '));
    await browser.close();
  },
  async reflow() {
    const { browser, page } = await open({ w: 320 });
    await page.waitForTimeout(1200);
    const got = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    check('A1 320: no sideways page scroll', got[0] <= got[1], got);
    await browser.close();
  },
};

(async () => {
  for (const name of cases.split(',')) {
    if (!tests[name]) { check(`unknown case ${name}`, false); continue; }
    try { await tests[name](); } catch (error) { check(`${name}: ${error.message.slice(0, 300)}`, false); }
  }
  console.log('FAILED', failed);
  process.exit(failed ? 1 : 0);
})();
