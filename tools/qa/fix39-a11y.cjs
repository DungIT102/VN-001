/**
 * fix39-a11y.cjs — AC A1 của FIX-39: axe trên .sn-rich-text (fixture ?view=qa-rich-text) và dòng giỏ có
 * thuộc tính file (/cart, ngăn giỏ) ở 1280 và 375; thêm Tab order, cây trợ năng, tương phản dòng thuộc tính.
 * Chạy từ thư mục tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/fix39-a11y.cjs [a b]
 * Env V=<variant id> (mặc định 68435383714088). Giỏ được dọn khi xong. Mã thoát: 0 không vi phạm, 1 có, 2 lỗi chạy.
 */
const { default: AxeBuilder } = require('@axe-core/playwright');
const { openPreview, safeGoto, settle, check429, STORE } = require('./preview.cjs');

const V = Number(process.env.V || '68435383714088');
const ONLY = process.argv.slice(2);
const want = (k) => !ONLY.length || ONLY.includes(k);
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const FILE = 'https://cdn.shopify.com/s/files/1/0000/0000/uploads/x.pdf';
const J = JSON.stringify;
let page, total = 0;

async function axe(label, include) {
  await settle(page);
  const r = await new AxeBuilder({ page }).include(include).withTags(TAGS).analyze();
  total += r.violations.length;
  console.log(`AXE ${label} [${include}]: violations=${r.violations.length} passes=${r.passes.length} incomplete=${r.incomplete.length}`);
  for (const [kind, list] of [['VIOLATION', r.violations], ['incomplete', r.incomplete]]) {
    for (const v of list) {
      console.log(`  ${kind} ${v.id} (${v.impact}) x${v.nodes.length}: ${J(v.nodes.slice(0, 3).map((n) => ({ t: n.target.join(' '), m: (n.any[0] || n.all[0] || n.none[0] || {}).message })))}`);
    }
  }
}

async function post(path, body) {
  const status = await page.evaluate(async ({ path, body }) => (await fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body),
  })).status, { path, body });
  check429(status, STORE + path);
  if (status !== 200) throw new Error(path + " " + status);
}

/** Tương phản chữ của dòng thuộc tính so với nền đặc gần nhất. */
const contrast = (scope) => page.evaluate((scope) => {
  const p = document.querySelector(scope + ' .cart-line-item__property');
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  let el = p, bg = [255, 255, 255, 255];
  while (el) { const c = rgba(getComputedStyle(el).backgroundColor); if (c[3] === 255) { bg = c; break; } el = el.parentElement; }
  const fg = rgba(getComputedStyle(p).color);
  const lum = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  const s = getComputedStyle(p);
  return { text: p.textContent.trim(), visibleText: p.innerText.trim(), fg, bg, ratio: +((a + 0.05) / (b + 0.05)).toFixed(2), size: s.fontSize, weight: s.fontWeight, anchors: p.querySelectorAll('a,[tabindex],button').length };
}, scope);

/** Tab từ đầu danh sách: ghi các điểm dừng cho tới khi rời dòng giỏ. */
async function tabLine(scope) {
  await page.evaluate((scope) => {
    const li = document.querySelector(scope + ' .cart-line-item');
    const probe = document.createElement('span');
    probe.tabIndex = -1; probe.id = 'qa-probe';
    li.before(probe); probe.focus(); probe.removeAttribute('id'); probe.dataset.qa = '1';
  }, scope);
  const stops = [];
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    const s = await page.evaluate(() => {
      const e = document.activeElement;
      const r = e.getBoundingClientRect();
      return { inLine: !!e.closest('.cart-line-item'), inProperty: !!e.closest('.cart-line-item__property, .cart-line-item__variant'), el: e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0], name: (e.getAttribute('aria-label') || e.textContent || e.getAttribute('name') || '').trim().slice(0, 50), outline: getComputedStyle(e).outlineStyle + ' ' + getComputedStyle(e).outlineWidth, y: Math.round(r.y), x: Math.round(r.x) };
    });
    if (!s.inLine) break;
    stops.push(s);
  }
  await page.evaluate(() => document.querySelectorAll('[data-qa="1"]').forEach((n) => n.remove()));
  return stops;
}

async function line(label, scope) {
  const item = scope + ' .cart-line-item';
  await page.locator(item).first().waitFor({ timeout: 10000 });
  await page.locator(item).first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await axe(label, item);
  console.log(`  contrast ${J(await contrast(scope))}`);
  console.log(`  aria:\n${await page.locator(item).first().ariaSnapshot()}`);
  console.log(`  tab ${J(await tabLine(scope))}`);
}

(async () => {
  const session = await openPreview({ path: '/search', viewport: { width: 1280, height: 900 }, noPopup: true });
  page = session.page;
  const context = session.context;
  await context.clearCookies({ name: 'cart' });
  const go = (p) => safeGoto(page, STORE + p, { waitUntil: 'load' });
  try {
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      if (want('a')) {
        await go('/?view=qa-rich-text');
        await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; }));
        await page.waitForTimeout(800);
        await axe(`a ${width}`, '.sn-rich-text');
        console.log('  dom ' + J(await page.evaluate(() => ({
          roots: document.querySelectorAll('.sn-rich-text').length,
          frames: [...document.querySelectorAll('.sn-rich-text iframe')].map((f) => f.getAttribute('title')),
          tables: [...document.querySelectorAll('.sn-rich-text__table')].map((t) => `${t.getAttribute('role')}|${t.tabIndex}|${t.getAttribute('aria-label')}`),
        }))));
      }
      if (want('b')) {
        await go('/search');
        await post('/cart/clear.js', {});
        await post('/cart/add.js', { items: [{ id: V, quantity: 1, properties: { Invoice: FILE } }] });
        await go('/cart');
        await line(`b /cart ${width}`, 'main');
        await go('/search');
        await page.locator('[data-cart-drawer-trigger]').first().click();
        await page.locator('#CartDrawer-Dialog[open], #CartDrawer dialog[open]').first().waitFor({ timeout: 10000 });
        await settle(page);
        await line(`b drawer ${width}`, '#CartDrawer-Content');
      }
    }
  } finally {
    if (want('b')) {
      try {
        await go('/search');
        await post('/cart/clear.js', {});
        console.log('dọn giỏ: ' + await page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count));
      } catch (e) { console.log('dọn giỏ THẤT BẠI: ' + e.message.split('\n')[0]); }
    }
    await session.browser.close();
  }
  console.log('TỔNG violations=' + total);
  process.exitCode = total ? 1 : 0;
})().catch((e) => { console.error(e.message); process.exit(2); });
