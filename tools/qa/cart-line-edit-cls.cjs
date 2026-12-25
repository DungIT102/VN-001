/**
 * cart-line-edit-cls.cjs — PRD-20d T06-P2: CLS từ lúc bấm bút chì tới khi lưu xong, chặn font, section trễ 1 s, add.js trễ 1 s.
 * Từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/cart-line-edit-cls.cjs
 * Nơi: ngăn giỏ ở / và /cart × 1440, 375. In CLS không tính hadRecentInput (cổng ≤ 0,1), tổng gồm cả hadRecentInput, và nguồn lớn nhất.
 * BREAK=1: đối chứng, chèn khối 300 px lên đầu trang sau khi lưu; mọi ca phải FAIL. Thoát 0 PASS · 1 FAIL · 2 lỗi công cụ. Dọn giỏ khi xong.
 */
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const LIMIT = 0.1;
const HOLD_MS = 1000;
const PLACES = {
  drawer: { url: '/', scope: 'cart-drawer dialog', dialog: '#CartDrawer-LineEdit' },
  page: { url: '/cart?view=qa-cart-tools', scope: 'cart-page', dialog: '#CartPage-LineEdit' },
};
const ITEMS = [{ id: 68910976041256, quantity: 1 }, { id: 68574720033064, quantity: 2 }]; // qa-stock-states S, qa-ten-sizes Chocolate/XS
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const post = (page, url, body) => page.evaluate(async ({ url, body }) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(url + ' ' + res.status);
}, { url, body });

const observe = () => {
  window.qaShifts = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const from = (entry.sources || []).map(({ node }) => (node && node.nodeType === 1 ? node.tagName.toLowerCase() + '.' + String(node.className).split(' ')[0] : null));
      window.qaShifts.push({ value: entry.value, isInput: entry.hadRecentInput, from });
    }
  }).observe({ type: 'layout-shift', buffered: false });
};

async function run(page, name, place, width) {
  await post(page, '/cart/clear.js', {});
  await post(page, '/cart/add.js', { items: ITEMS });
  await safeGoto(page, STORE + place.url, { waitUntil: 'load' });
  if (name === 'drawer') {
    await page.waitForFunction(() => customElements.get('cart-drawer'));
    await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().click();
    await page.waitForSelector(place.scope + '[open]');
  }
  await settle(page, 'body');
  const pencil = page.locator(`${place.scope} [data-line-edit]`).filter({ visible: true });
  const at = await pencil.evaluateAll((nodes) => nodes.findIndex((node) => node.closest('[data-key]')?.dataset.key.startsWith('68574720033064')));
  await pencil.nth(at).scrollIntoViewIfNeeded();
  await sleep(700); // past the 500 ms in which a shift counts as input
  await page.evaluate(observe);
  await pencil.nth(at).click();
  const loaded = (variant) => page.waitForFunction(({ dialog, variant }) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    const product = root.querySelector('[data-line-edit-product]');
    return !root.dataset.state && !root.querySelector('[aria-busy]') && product && (!variant || product.dataset.variantId === variant);
  }, { dialog: place.dialog, variant });
  await loaded();
  await sleep(700);
  await page.evaluate((dialog) => {
    const radio = Array.from(document.querySelectorAll(dialog + ' input[data-option-input]')).find((input) => input.labels[0].textContent.trim() === 'XXS');
    radio.labels[0].click();
  }, place.dialog);
  await loaded('68574720000296');
  await sleep(700);
  await page.click(place.dialog + ' [data-line-edit-save]');
  await page.waitForFunction((dialog) => !document.querySelector(dialog).open, place.dialog);
  await settle(page, 'body', { extra: 1200 });
  if (process.env.BREAK) {
    await page.evaluate(() => { const box = document.createElement('div'); box.style.height = '300px'; document.querySelector('main').prepend(box); const drawer = document.querySelector('cart-drawer dialog[open]'); if (drawer) { const pad = box.cloneNode(); (drawer.querySelector('.cart-line-item') || drawer.firstElementChild).before(pad); } });
    await sleep(400);
  }
  const shifts = await page.evaluate(() => window.qaShifts);
  const sum = (list) => +list.reduce((total, { value }) => total + value, 0).toFixed(4);
  const cls = sum(shifts.filter(({ isInput }) => !isInput));
  const top = shifts.slice().sort((a, b) => b.value - a.value)[0];
  const isGood = cls <= LIMIT;
  console.log(`${isGood ? 'PASS' : 'FAIL'} cls ${name} ${width} cls=${cls} withInput=${sum(shifts)} shifts=${shifts.length} top=${JSON.stringify(top || null)}`);
  return isGood;
}

(async () => {
  let failed = 0;
  for (const width of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width, height: width < 500 ? 667 : 900 } });
    try {
      let held = 0;
      const hold = async (route) => { held += 1; await sleep(HOLD_MS); return route.continue(); };
      await page.route(/\.(woff2?|ttf)(\?|$)/, (route) => route.abort());
      await page.route(/section_id=cart-line-edit/, hold);
      await page.route(/\/cart\/add\.js/, hold);
      for (const [name, place] of Object.entries(PLACES)) if (!(await run(page, name, place, width))) failed += 1;
      if (held < 8) throw new Error(`route trễ chỉ khớp ${held} lần, cần ≥ 8`); // two places: seed, first section, one change, save
      await post(page, '/cart/clear.js', {});
    } finally {
      await browser.close();
    }
  }
  console.log('done failed=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error('TOOL', error.message); process.exit(2); });
