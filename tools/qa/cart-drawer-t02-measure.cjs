/**
 * cart-drawer-t02-measure.cjs — PRD-07 T02 AC-N1: do rect/computed drawer 1440 (2 dong, rong, N dong cuon) + 375/320 ten dai + /cart 1440/375.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... [CART_VARIANT_IDS=..] MSYS_NO_PATHCONV=1 node qa/cart-drawer-t02-measure.cjs <outDir> [lines=20]
 * Chi chromium. Drawer mo bang showModal() (chua co JS mo). Ghi <outDir>/result.json + anh png.
 */
const fs = require('fs');
const path = require('path');
const { openPreview } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QA = '/?view=qa-cart-drawer';

const measure = (page) => page.evaluate(() => {
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), r: +(b.x + b.width).toFixed(1), b: +(b.y + b.height).toFixed(1) }; };
  const cs = (e, props) => { const s = getComputedStyle(e); const o = {}; props.forEach((p) => (o[p] = s[p])); return o; };
  const dlg = document.querySelector('dialog[open]');
  if (!dlg) return { error: 'no open dialog' };
  const panel = dlg.querySelector('.overlay-dialog__panel') || dlg.firstElementChild;
  const out = { dialog: r(dlg), panelClass: panel && panel.className, panel: r(panel), docScrollW: document.documentElement.scrollWidth, innerW: innerWidth };
  const header = dlg.querySelector('.overlay-dialog__header');
  out.header = r(header);
  out.title = r(dlg.querySelector('h2'));
  const items = dlg.querySelector('.cart-drawer__items');
  const content = dlg.querySelector('.cart-drawer__content');
  let sc = content; while (sc && sc !== dlg && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  out.scroller = sc && sc !== dlg ? { cls: sc.className, rect: r(sc), scrollH: sc.scrollHeight, clientH: sc.clientHeight, scrollTop: sc.scrollTop } : null;
  out.footer = r(dlg.querySelector('.overlay-dialog__footer'));
  out.checkout = r(dlg.querySelector('.cart-drawer__checkout'));
  out.items = r(items);
  out.lines = [...dlg.querySelectorAll('.cart-line-item')].slice(0, 3).map((li) => ({
    li: r(li), img: r(li.querySelector('img') || li.querySelector('.cart-line-item__placeholder')), info: r(li.querySelector('.cart-line-item__info')),
    name: r(li.querySelector('.cart-line-item__name')), variant: r(li.querySelector('.cart-line-item__variant')), price: r(li.querySelector('.cart-line-item__price')),
    actions: r(li.querySelector('.cart-line-item__actions')), stepper: r(li.querySelector('.quantity-input')), remove: r(li.querySelector('.cart-line-item__remove')),
    nameCS: cs(li.querySelector('.cart-line-item__name'), ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color', 'textTransform']),
    variantCS: li.querySelector('.cart-line-item__variant') ? cs(li.querySelector('.cart-line-item__variant'), ['fontSize', 'lineHeight', 'color']) : null,
    priceCS: cs(li.querySelector('.cart-line-item__price'), ['fontSize', 'lineHeight', 'paddingTop']),
    infoPT: getComputedStyle(li.querySelector('.cart-line-item__info')).paddingTop,
  }));
  out.lineCount = dlg.querySelectorAll('.cart-line-item').length;
  out.overflowing = [...dlg.querySelectorAll('.cart-line-item *')].filter((e) => e.getBoundingClientRect().right > panel.getBoundingClientRect().right + 0.5).map((e) => e.className || e.tagName).slice(0, 5);
  const empty = dlg.querySelector('.cart-drawer__empty');
  if (empty) {
    out.empty = r(empty); out.emptyMsg = r(dlg.querySelector('.cart-drawer__empty-message')); out.emptyBtn = r(empty.querySelector('a,button'));
    out.emptyMsgCS = cs(dlg.querySelector('.cart-drawer__empty-message'), ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform']);
    out.emptyBtnCS = cs(empty.querySelector('a,button'), ['fontSize', 'backgroundColor', 'color', 'borderRadius']);
    out.emptyAvail = r(dlg.querySelector('.cart-drawer__content'));
  }
  out.totalCS = dlg.querySelector('.sn-cart-summary__row.body-md') ? cs(dlg.querySelector('.sn-cart-summary__row.body-md'), ['fontSize', 'lineHeight']) : null;
  out.totalRect = r(dlg.querySelector('.sn-cart-summary__row.body-md'));
  out.taxesRect = r(dlg.querySelector('.sn-cart-summary__taxes'));
  return out;
});

async function openDlg(page) {
  await page.evaluate(() => { const d = document.querySelector('dialog#CartDrawer-Dialog') || document.querySelector('cart-drawer dialog'); d.showModal(); });
  await sleep(700);
}
async function closeDlg(page) { await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); }
async function reload(page, p) { await page.goto(page.url().split('/').slice(0, 3).join('/') + p, { waitUntil: 'load' }); await sleep(1200); }

(async () => {
  const out = process.argv[2]; const nLines = Number(process.argv[3] || 20);
  fs.mkdirSync(out, { recursive: true });
  const R = {};
  const { browser, page, status } = await openPreview({ path: QA, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  R.status = status;
  // empty
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); await sleep(1500);
  await reload(page, QA); await openDlg(page);
  R.empty1440 = await measure(page); await page.screenshot({ path: path.join(out, 'empty-1440.png') }); await closeDlg(page);
  // 2 lines
  R.cart2 = (await seedCart(page, { lines: 2 })).items.map((i) => i.product_title + '/' + i.variant_title + ' x' + i.quantity);
  await sleep(1500); await reload(page, QA); await openDlg(page);
  R.two1440 = await measure(page); await page.screenshot({ path: path.join(out, 'two-1440.png') }); await closeDlg(page);
  // many lines
  let many;
  try { many = await seedCart(page, { lines: nLines }); } catch (e) {
    const m = /Chỉ có (\d+)/.exec(e.message); R.seedNote = e.message;
    if (!m) throw e;
    many = await seedCart(page, { lines: Number(m[1]), qty: 2 });
  }
  R.manyCart = { lines: many.items.length, qtys: many.items.map((i) => i.quantity) };
  await sleep(1500); await reload(page, QA); await openDlg(page);
  R.many1440 = await measure(page);
  // scroll list, check footer stays
  R.manyScroll = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const f = d.querySelector('.overlay-dialog__footer'); let sc = d.querySelector('.cart-drawer__content'); while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement; const before = f.getBoundingClientRect().y; sc.scrollTop = 99999; const after = f.getBoundingClientRect().y; return { before, after, scrollTop: sc.scrollTop }; });
  await page.screenshot({ path: path.join(out, 'many-1440-scrolled.png') });
  // 1440 short viewport
  await closeDlg(page);
  // long name at 375/320 (DOM edit, temp)
  for (const w of [375, 320]) {
    await page.setViewportSize({ width: w, height: 700 }); await sleep(400);
    await reload(page, QA); await openDlg(page);
    await page.evaluate(() => { const l = document.querySelector('dialog[open] .cart-line-item__name'); l.textContent = 'EXTRAORDINARILY-LONG-PRODUCT-NAME-WITHOUT-BREAKS ' + 'Pleated midi dress with a very long title that wraps '.repeat(2); const v = document.querySelector('dialog[open] .cart-line-item__variant'); if (v) v.textContent = 'EMERALDGREENEMERALDGREENEMERALDGREEN / XS / SOMETHINGLONG'; });
    R['long' + w] = await measure(page); await page.screenshot({ path: path.join(out, 'long-' + w + '.png') }); await closeDlg(page);
  }
  // cart page
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    await page.setViewportSize({ width: w, height: h }); await reload(page, '/cart'); await sleep(500);
    R['cartpage' + w] = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: innerWidth, main: (() => { const b = document.querySelector('main').getBoundingClientRect(); return { x: b.x, w: b.width, h: b.height }; })(), lines: [...document.querySelectorAll('main .cart-line-item')].slice(0, 2).map((li) => { const q = (s) => { const e = li.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => +n.toFixed(1)); }; return { li: q(':scope'), img: q('img'), name: q('.cart-line-item__name'), price: q('.cart-line-item__price'), step: q('.quantity-input') }; }) }));
    await page.screenshot({ path: path.join(out, 'cartpage-' + w + '.png'), fullPage: true });
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(R, null, 1));
  console.log('ok', out);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
