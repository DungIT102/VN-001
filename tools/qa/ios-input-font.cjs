/**
 * ios-input-font.cjs — FIX-41: cỡ chữ ô nhập khi luật iOS `@supports (-webkit-touch-callout: none)` có hiệu lực.
 * Chromium không khớp @supports đó, nên script chặn base.css và đổi điều kiện thành `@media all` (in số lần thay; 0 = đo vô hiệu).
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 CART_VARIANT_IDS=id1,id2,id3 node qa/ios-input-font.cjs <mode>
 * mode:
 *   n1  mọi input chữ/textarea/select ở 375 (isMobile, hasTouch): cỡ chữ chưa giả lập -> giả lập; FAIL nếu ô của theme < 16px
 *   n2  ô số lượng (ngăn giỏ, /cart?view=qa-cart-tools, trang sản phẩm) ở 320 và 375, giả lập: "9999"/"999"/"99" theo letter-spacing; không cuộn ngang
 *   n3  không giả lập, 375 và 1440: cỡ chữ với base.css đang phục vụ so với base.css của git HEAD (kỳ vọng lệch 0)
 * Env: OUT_DIR (nơi lưu ảnh ô số lượng của n2; mặc định không chụp), PRODUCT_PATHS="/products/a,/products/b" (bỏ qua tự dò).
 * Script seed giỏ 3 dòng và dọn giỏ cuối lượt. Không gửi change nên số lượng trên giỏ thật không đổi.
 */
const { execFileSync } = require('child_process');
const nodePath = require('path');
const { openPreview, settle, STORE, safeGoto } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const MODE = process.argv[2];
const REPO = nodePath.resolve(__dirname, '../..');
const SUPPORTS = /@supports\s*\(\s*-webkit-touch-callout\s*:\s*none\s*\)/g;
const stats = { mode: 'asis', served: 0, replaced: [], hasNewRule: null };

async function routeBaseCss(context) {
  const head = MODE === 'n3' ? execFileSync('git', ['-C', REPO, 'show', 'HEAD:assets/base.css'], { encoding: 'utf8' }) : null;
  await context.route('**/base.css*', async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    stats.served++;
    stats.hasNewRule = /:is\(\s*input\s*,\s*textarea\s*,\s*select\s*\)\s*:not\(\s*\[hidden\]\s*\)/.test(body);
    if (stats.mode === 'sim') {
      const n = (body.match(SUPPORTS) || []).length;
      stats.replaced.push(n);
      body = body.replace(SUPPORTS, '@media all');
    } else if (stats.mode === 'head') body = head;
    const headers = { ...res.headers() };
    delete headers['content-encoding'];
    delete headers['content-length'];
    headers['content-type'] = 'text/css; charset=utf-8';
    await route.fulfill({ status: res.status(), headers, body });
  });
}

const collect = (page) => page.evaluate(() => {
  const skip = ['radio', 'checkbox', 'hidden', 'submit', 'button', 'reset', 'image', 'range', 'file', 'color'];
  return [...document.querySelectorAll('input, textarea, select')]
    .filter((e) => !(e.tagName === 'INPUT' && skip.includes(e.type)))
    .map((e) => {
      const tag = e.tagName.toLowerCase();
      const cls = [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
      const name = e.getAttribute('name');
      const section = e.closest('.shopify-section');
      const foreign = !section || /h-captcha|g-recaptcha/.test(name || '') || !!e.closest('[id^="shopify-pc"], shopify-accelerated-checkout, shopify-account');
      return {
        key: `${tag}${tag === 'input' ? '[type=' + e.type + ']' : ''}${cls}${name ? '[name=' + name.replace(/\d{5,}/g, 'N') + ']' : ''}`,
        where: section ? section.id.replace(/^shopify-section-/, '').replace(/^(sections|template)--\d+__/, '') : '(ngoài section)',
        foreign,
        size: getComputedStyle(e).fontSize,
      };
    });
});

async function productPaths(page) {
  if (process.env.PRODUCT_PATHS) return process.env.PRODUCT_PATHS.split(',');
  const found = await page.evaluate(async (ids) => {
    const { products } = await (await fetch('/products.json?limit=250')).json();
    const path = (p) => p && '/products/' + p.handle;
    return {
      stocked: path(products.find((p) => p.variants.some((v) => ids.includes(v.id)))),
      soldOut: path(products.find((p) => p.variants.every((v) => !v.available))),
      giftCard: path(products.find((p) => /gift.?card/i.test(p.title + ' ' + p.product_type + ' ' + p.handle))),
    };
  }, (process.env.CART_VARIANT_IDS || '').split(',').map(Number));
  console.log('san pham', JSON.stringify(found));
  return Object.values(found).filter(Boolean);
}

const clearCart = (page) => page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status)).catch((e) => e.message);

async function fonts(sim) {
  const mobile = MODE === 'n1';
  const { browser, context, page } = await openPreview({
    path: '/', noPopup: false,
    viewport: { width: mobile ? 375 : 1440, height: 800 },
    contextOptions: mobile ? { isMobile: true, hasTouch: true } : {},
  });
  await routeBaseCss(context);
  const rows = new Map();
  let failed = 0;
  try {
    await seedCart(page, { lines: 3 });
    const paths = ['/', '/search?q=dress', '/?view=qa-newsletter-popup', '/?view=qa-localization', '/collections/all', '/cart', '/cart?view=qa-cart-tools', ...(await productPaths(page))];
    const widths = mobile ? [375] : [375, 1440];
    for (const path of paths) {
      const got = {};
      for (const [col, mode] of sim) {
        stats.mode = mode;
        const res = await safeGoto(page, STORE + path, { waitUntil: 'load' });
        if (!res || res.status() >= 400 || page.url().includes('/password')) { console.log('CHUA KIEM', path, res && res.status()); failed++; break; }
        for (const w of widths) {
          if (!mobile) await page.setViewportSize({ width: w, height: 800 });
          await settle(page);
          got[w + col] = await collect(page);
        }
      }
      for (const w of widths) {
        const a = got[w + sim[0][0]];
        const b = got[w + sim[1][0]];
        if (!a || !b) continue;
        if (a.length !== b.length) console.log('LECH SO O', path, w, a.length, b.length);
        a.forEach((f, i) => {
          const id = [w, path, f.where, f.key, f.foreign, f.size, b[i] && b[i].size].join('|');
          const row = rows.get(id) || { w, path, where: f.where, key: f.key, foreign: f.foreign, a: f.size, b: b[i] && b[i].size, n: 0 };
          row.n++;
          rows.set(id, row);
        });
      }
    }
  } finally {
    stats.mode = 'asis';
    console.log('clear cart', await clearCart(page));
    await browser.close();
  }
  return { rows: [...rows.values()], failed };
}

async function n1() {
  const { rows, failed } = await fonts([['before', 'asis'], ['after', 'sim']]);
  console.log('base.css served', stats.served, 'replaced per sim response', JSON.stringify(stats.replaced), 'new rule', stats.hasNewRule);
  console.log('trang | section | o | so luong | chua gia lap -> gia lap');
  for (const r of rows) console.log(`${r.path} | ${r.where} | ${r.key} | x${r.n} | ${r.a} -> ${r.b}${r.foreign ? ' | NGOAI THEME' : parseFloat(r.b) < 16 ? ' | FAIL' : ''}`);
  const bad = rows.filter((r) => !r.foreign && parseFloat(r.b) < 16);
  const valid = stats.replaced.length && stats.replaced.every((n) => n > 0);
  console.log(valid ? `N1 rows=${rows.length} FAIL=${bad.length} chua_vao_duoc=${failed}` : 'N1 VO HIEU: khong thay duoc @supports');
}

async function n3() {
  const { rows, failed } = await fonts([['head', 'head'], ['now', 'asis']]);
  console.log('base.css served', stats.served, 'new rule in served', stats.hasNewRule);
  console.log('w | trang | section | o | so luong | HEAD -> hien tai');
  for (const r of rows) console.log(`${r.w} | ${r.path} | ${r.where} | ${r.key} | x${r.n} | ${r.a} -> ${r.b}${r.a !== r.b ? ' | LECH' : ''}`);
  console.log(`N3 rows=${rows.length} LECH=${rows.filter((r) => r.a !== r.b).length} chua_vao_duoc=${failed}`);
}

const measure = (el, [value, spacing]) => {
  el.style.removeProperty('letter-spacing');
  if (spacing !== null) el.style.setProperty('letter-spacing', spacing, 'important');
  el.value = value;
  const cs = getComputedStyle(el);
  const span = document.createElement('span');
  Object.assign(span.style, { font: cs.font, fontVariantNumeric: cs.fontVariantNumeric, fontFeatureSettings: cs.fontFeatureSettings, letterSpacing: cs.letterSpacing, position: 'absolute', visibility: 'hidden', whiteSpace: 'pre' });
  span.textContent = value;
  document.body.append(span);
  const text = span.getBoundingClientRect().width;
  span.remove();
  const room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const body = el.closest('dialog') && el.closest('dialog').querySelector('.overlay-dialog__body');
  return {
    type: el.type, appearance: cs.appearance, size: cs.fontSize, ls: cs.letterSpacing, text: +text.toFixed(2), room: +room.toFixed(2), spare: +(room - text).toFixed(2),
    box: el.clientWidth, pad: cs.paddingLeft + '/' + cs.paddingRight,
    page: document.documentElement.scrollWidth + '/' + window.innerWidth,
    dialog: body ? body.scrollWidth + '/' + body.clientWidth : '-',
  };
};

async function n2() {
  const out = process.env.OUT_DIR;
  const { browser, context, page } = await openPreview({ path: '/', noPopup: true, viewport: { width: 375, height: 800 }, contextOptions: { isMobile: true, hasTouch: true } });
  await routeBaseCss(context);
  let bad = 0;
  try {
    await seedCart(page, { lines: 3 });
    const product = (await productPaths(page))[0];
    stats.mode = 'sim';
    const surfaces = [['drawer', '/', 'cart-drawer'], ['cart', '/cart?view=qa-cart-tools', 'cart-page'], ['product', product, 'main']];
    for (const w of [320, 375]) for (const [name, path, host] of surfaces) {
      await page.setViewportSize({ width: w, height: 800 });
      await safeGoto(page, STORE + path, { waitUntil: 'load' });
      if (name === 'drawer') await page.click('[data-cart-drawer-trigger]');
      const field = page.locator(host + ' .quantity-input__field').first();
      await field.waitFor({ state: 'visible' });
      await field.scrollIntoViewIfNeeded();
      await settle(page);
      for (const [value, spacing] of [['9999', null], ['9999', '0.2px'], ['9999', '2px'], ['999', '2px'], ['99', '2px']]) {
        const r = await field.evaluate(measure, [value, spacing]);
        const overflow = Number(r.page.split('/')[0]) > w;
        if (overflow || (value === '9999' && r.spare < 0)) bad++;
        console.log(name, w, value, 'ls=' + (spacing || 'hien tai ' + r.ls), r.spare >= 0 ? 'VUA' : 'CAT', 'du=' + r.spare, JSON.stringify(r), overflow ? 'CUON NGANG' : '');
        if (out) await field.locator('xpath=..').screenshot({ path: nodePath.join(out, `qty-${name}-${w}-${value}-${spacing || 'cur'}.png`) });
      }
    }
  } finally {
    stats.mode = 'asis';
    console.log('clear cart', await clearCart(page));
    await browser.close();
  }
  console.log('base.css served', stats.served, 'replaced', JSON.stringify(stats.replaced));
  console.log(`N2 FAIL=${bad}`);
}

const run = { n1, n2, n3 }[MODE];
if (!run) { console.error('Dùng: node qa/ios-input-font.cjs <n1|n2|n3>'); process.exit(1); }
run().catch((e) => { console.error(e.message.split('\n').slice(0, 4).join('\n')); process.exit(2); });
