/**
 * card-color-image.cjs — FIX-54: ảnh thẻ sản phẩm và dòng giỏ theo màu đang chọn.
 * Từ gốc repo: QA_BASE=… STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node tools/qa/card-color-image.cjs <mode> [tham số]
 *   snap <path> <out.json>    ghi từng thẻ: màu chọn sẵn, ảnh đầu, ảnh hai, ảnh khớp màu trong <template>, link, biến thể lưới cỡ; id trùng; byte HTML
 *   diff <a.json> <b.json>    in thẻ đổi ảnh giữa hai lần snap; kiểm luật: có ảnh khớp thì ảnh đầu = ảnh khớp đầu tiên,
 *                             không khớp thì như bản a; các trường khác phải như cũ. Thoát 1 nếu sai luật
 *   cart <path> <out.json>    CART_VARIANT_IDS=a,b: ảnh từng dòng ở <path> và ngăn giỏ; tự dọn giỏ
 * Mã thoát 0/1/2.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const [mode, first, second] = process.argv.slice(2);

/** Runs in the page: what each card shows on load. */
function readCards() {
  const file = (image) => (image ? new URL(image.src || image.getAttribute('src'), location.href).pathname.split('/').pop() : null);
  // getAttribute: form.id returns the field named "id", not the form's own id
  const ids = Array.from(document.querySelectorAll('[id]'), (element) => element.getAttribute('id'));
  const cards = Array.from(document.querySelectorAll('[data-product-card]'), (card) => {
    const checked = card.querySelector('.product-card__swatch-input:checked');
    const template = checked && card.querySelector(`template[data-swatch-images="${checked.id}"]`);
    const primary = card.querySelector('.product-card__image--primary');
    return {
      title: card.querySelector('.product-card__title').textContent.trim(),
      color: checked ? checked.value : null,
      primary: file(primary),
      loading: primary && primary.getAttribute('loading'),
      fetchpriority: primary && primary.getAttribute('fetchpriority'),
      secondary: file(card.querySelector('.product-card__image--secondary')),
      zones: Array.from(card.querySelectorAll('.product-card__zone-image'), (zone) => file(zone.querySelector('img') || zone.querySelector('template')?.content.querySelector('img'))),
      matched: template ? Array.from(template.content.children, file) : [],
      ratio: card.querySelector('.product-card__media').getAttribute('style'),
      href: card.querySelector('.product-card__title').getAttribute('href'),
      variants: Array.from(card.querySelectorAll('.product-card__action [name="id"]'), ({ value }) => value),
    };
  });
  return { cards, duplicateIds: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))] };
}

async function snap(page) {
  const response = await page.context().request.get(page.url());
  const result = { path: first, htmlBytes: (await response.body()).length, ...(await page.evaluate(readCards)) };
  fs.writeFileSync(second, JSON.stringify(result, null, 1));
  console.log(`cards=${result.cards.length} html=${result.htmlBytes} duplicateIds=${JSON.stringify(result.duplicateIds)}`);
  if (!result.cards.length) throw new Error('no product card on the page');
}

async function cart(page) {
  const lines = (process.env.CART_VARIANT_IDS || '').split(',').length;
  await seedCart(page, { lines });
  await page.reload({ waitUntil: 'load' });
  const result = await page.evaluate(() => Array.from(document.querySelectorAll('.cart-line-item'), (line) => ({
    place: line.closest('cart-drawer') ? 'drawer' : 'page',
    text: line.textContent.replace(/\s+/g, ' ').trim().slice(0, 70),
    image: line.querySelector('.cart-line-item__image')?.getAttribute('src') || null,
    alt: line.querySelector('.cart-line-item__image')?.getAttribute('alt') ?? null,
  })));
  fs.writeFileSync(second, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(result, null, 1));
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  if (!result.length) throw new Error('no cart line on the page');
}

function diff() {
  const [before, after] = [first, second].map((path) => JSON.parse(fs.readFileSync(path, 'utf8')));
  let failed = 0;
  const fail = (title, reason, detail) => { failed += 1; console.log('FAIL', title, reason, JSON.stringify(detail)); };
  if (before.cards.length !== after.cards.length) fail('page', 'card count', [before.cards.length, after.cards.length]);
  after.cards.forEach((card, index) => {
    const old = before.cards[index];
    if (!old) return;
    const wanted = card.matched[0] || old.primary;
    if (card.primary !== wanted) fail(card.title, 'first image', { got: card.primary, wanted });
    for (const key of ['title', 'color', 'href', 'loading', 'fetchpriority']) if (card[key] !== old[key]) fail(card.title, key, [old[key], card[key]]);
    if (String(card.variants) !== String(old.variants)) fail(card.title, 'variants', [old.variants, card.variants]);
    if (card.primary !== old.primary || card.secondary !== old.secondary || card.ratio !== old.ratio) {
      console.log('CHANGED', card.title, JSON.stringify({ color: card.color, primary: [old.primary, card.primary], secondary: [old.secondary, card.secondary], ratio: [old.ratio, card.ratio] }));
    }
  });
  if (after.duplicateIds.length > before.duplicateIds.length) fail('page', 'duplicate ids', after.duplicateIds);
  console.log(`html ${before.htmlBytes} -> ${after.htmlBytes}; FAIL=${failed}`);
  process.exitCode = failed ? 1 : 0;
}

(async () => {
  if (mode === 'diff') return diff();
  if (!['snap', 'cart'].includes(mode) || !second) throw new Error('usage: snap|cart <path> <out.json> | diff <a.json> <b.json>');
  const { browser, page } = await openPreview({ path: first, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  try {
    await (mode === 'snap' ? snap(page) : cart(page));
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error.message); process.exitCode = 2; });
