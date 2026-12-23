/**
 * cart-page-icon.cjs — FIX-45: biểu tượng giỏ ở /cart là link thường; thêm nhanh ở /cart không mở ngăn giỏ.
 * Từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/cart-page-icon.cjs <mode> [chromium|webkit] [widths=1440,375]
 *   n1  /cart có hàng và trống: chuột, Enter -> đúng 1 lần tải /cart, 0 dialog; phím cách chỉ cuộn
 *   n2  /, /collections/all, trang sản phẩm: role=button, aria-haspopup, bấm mở ngăn giỏ
 *   n3  /cart trống, data-after-add="drawer" (đặt trong DOM): thêm nhanh chuột/Enter cập nhật tại chỗ; POST 422
 *   n4  đường hỏng: chặn cart-page.js | chặn cart-drawer-update.js | section 500 -> 1 POST, 1 lần tải lại
 *   n5  chỉ ghi nhận: /cart có hàng, chặn cart-drawer-update.js, bấm + / - / xóa / gõ số + Enter
 * OLD=<thư mục> phục vụ cart-drawer.js, product-card.js, cart-page.js từ thư mục đó (đối chứng code cũ).
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242). Thoát 0 PASS, 1 FAIL, 2 lỗi công cụ.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, check429, safeGoto, STORE } = require('./preview.cjs');

const [mode = 'n1', browserName = 'chromium', widths = '1440,375'] = process.argv.slice(2);
const OLD = process.env.OLD || '';
const ADD = 'form[data-product-card-form] button[type="submit"]:not([disabled])';
const TRIGGER = '[data-cart-drawer-trigger]';
const PDP = '/products/strappy-back-midi-dress';
let failed = 0;
const oldHits = {};

const report = (label, ok, data) => {
  if (ok === false) failed += 1;
  console.log(`${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${OLD ? '[OLD] ' : ''}${label} ${JSON.stringify(data)}`);
};

const cart = async (page, url, method = 'GET', body = null) => {
  const out = await page.evaluate(async ({ url, method, body }) => {
    const res = await fetch('/' + url, { method, headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    return { status: res.status, data: res.ok ? await res.json() : null };
  }, { url, method, body });
  check429(out.status, page.url());
  if (!out.data) throw new Error(url + ' ' + out.status);
  return out.data;
};

const ready = async (page, withCartPage = true) => {
  await page.waitForFunction((w) => customElements.get('cart-drawer') && (!w || !document.querySelector('cart-page') || customElements.get('cart-page')), withCartPage, { timeout: 8000 });
};
const go = (page, url) => safeGoto(page, STORE + url, { waitUntil: 'load' });

const seed = async (page, quantity) => {
  await cart(page, 'cart/clear.js', 'POST');
  if (!quantity) return;
  const { products } = await cart(page, 'products.json?limit=20');
  const variant = products.flatMap((p) => p.variants).find((v) => v.available);
  await cart(page, 'cart/add.js', 'POST', { items: [{ id: variant.id, quantity }] });
};

const press = async (page, scope, how) => {
  const button = page.locator(scope + ' ' + ADD).filter({ visible: true }).first();
  if (how === 'enter') {
    await button.focus();
    await page.keyboard.press('Enter');
  } else {
    await button.scrollIntoViewIfNeeded();
    await button.locator('xpath=ancestor::*[@data-product-card]').hover({ position: { x: 20, y: 20 } });
    await button.click();
  }
};

const look = (page) => page.evaluate(() => {
  const a = document.activeElement;
  const text = (s) => [...document.querySelectorAll(s)].map((n) => n.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' | ');
  return {
    url: location.pathname,
    dialogs: document.querySelectorAll('dialog[open]').length,
    lines: document.querySelectorAll('cart-page [data-cart-items] [data-key]').length,
    qty: [...document.querySelectorAll('cart-page [data-cart-items] input[type="number"], cart-page [data-cart-items] input[name^="updates"]')].map((i) => i.value).join(),
    bubble: [...document.querySelectorAll('[data-cart-count]')].map((n) => n.textContent.trim().replace(/\s+/g, ' ')).join(),
    summary: text('cart-page .main-cart__summary').slice(0, 220),
    live: text('cart-page [data-cart-live]'),
    lineError: text('cart-page .cart-line-item__error'),
    cardError: text('.product-card__action[data-error] .product-card__status'),
    loading: document.querySelectorAll('[data-loading]').length,
    focus: !a || a === document.body ? 'body' : a.matches('[data-cart-items]') ? 'items' : a.tagName + '.' + a.className.split(' ')[0],
  };
});

const cases = {
  async n1(page, seen, w) {
    for (const items of [2, 0]) {
      for (const how of ['mouse', 'enter', 'space']) {
        await go(page, '/cart');
        await seed(page, items);
        await go(page, '/cart');
        await ready(page);
        const link = page.locator(TRIGGER).filter({ visible: true }).first();
        const attrs = await link.evaluate((el) => [el.getAttribute('role'), el.getAttribute('aria-haspopup')]);
        const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        seen.nav = 0;
        if (how === 'mouse') await link.click();
        else {
          await link.focus();
          await page.keyboard.press(how === 'enter' ? 'Enter' : 'Space');
        }
        await page.waitForTimeout(2500);
        await page.waitForLoadState('load');
        const s = await look(page);
        const scrollY = await page.evaluate(() => Math.round(scrollY));
        const ok = how === 'space' ? seen.nav === 0 && s.dialogs === 0 && (height <= 0 || scrollY > 0) : seen.nav === 1 && s.dialogs === 0 && s.url === '/cart';
        report(`n1 ${w} ${items ? 'hàng' : 'trống'} ${how}`, ok, { nav: seen.nav, dialogs: s.dialogs, scrollY, scrollable: height, role: attrs[0], haspopup: attrs[1] });
      }
    }
  },

  async n2(page, seen, w) {
    for (const url of ['/', '/collections/all', PDP]) {
      await go(page, url);
      await seed(page, 1);
      await go(page, url);
      await ready(page);
      const link = page.locator(TRIGGER).filter({ visible: true }).first();
      const attrs = await link.evaluate((el) => [el.getAttribute('role'), el.getAttribute('aria-haspopup')]);
      seen.nav = 0;
      await link.click();
      await page.waitForSelector('cart-drawer dialog[open]', { timeout: 8000 }).catch(() => {});
      const s = await look(page);
      report(`n2 ${w} ${url}`, s.dialogs === 1 && seen.nav === 0 && attrs.join() === 'button,dialog', { role: attrs[0], haspopup: attrs[1], dialogs: s.dialogs, nav: seen.nav });
    }
  },

  async n3(page, seen, w) {
    for (const how of ['mouse', 'enter', 'error422']) {
      await go(page, '/cart');
      await seed(page, 0);
      await go(page, '/cart');
      await ready(page);
      const setting = await page.evaluate(() => {
        const d = document.querySelector('cart-drawer');
        const was = d.dataset.afterAdd;
        d.dataset.afterAdd = 'drawer';
        return was;
      });
      if (how === 'error422') {
        await page.route(/\/cart\/add\.js/, (route) => route.fulfill({ status: 422, contentType: 'application/json', body: '{"status":422,"message":"Cart Error","description":"QA sold out"}' }));
      }
      seen.nav = 0;
      seen.post = 0;
      await press(page, 'cart-page', how === 'enter' ? 'enter' : 'mouse');
      await page.waitForTimeout(4000);
      const s = await look(page);
      const data = await cart(page, 'cart.js');
      const total = String(Math.round(data.total_price / 100));
      const hasTotal = s.summary.replace(/(\d)[.,](?=\d{3})/g, '$1').includes(total);
      let ok;
      if (how === 'error422') ok = seen.post === 1 && seen.nav === 0 && s.dialogs === 0 && data.item_count === 0 && !!s.cardError && s.loading === 0;
      else ok = seen.post === 1 && seen.nav === 0 && s.dialogs === 0 && data.item_count === 1 && s.lines === 1 && hasTotal && s.bubble.split(',').every((b) => /(^|\D)1(\D|$)/.test(b));
      report(`n3 ${w} ${how}`, ok, { setting, post: seen.post, nav: seen.nav, dialogs: s.dialogs, items: data.item_count, lines: s.lines, total, hasTotal, summary: s.summary.slice(0, 90), bubble: s.bubble, live: s.live, focus: s.focus, cardError: s.cardError });
      await page.unroute(/\/cart\/add\.js/);
    }
  },

  async n4(page, seen, w) {
    const breaks = {
      'chặn cart-page.js': [/\/cart-page\.js(\?|$)/, (r) => r.abort()],
      'chặn cart-drawer-update.js': [/\/cart-drawer-update\.js(\?|$)/, (r) => r.abort()],
      'section 500': [/[?&](sections|section_id)=/, (r) => r.fulfill({ status: 500, body: 'qa' })],
    };
    for (const [name, [pattern, handler]] of Object.entries(breaks)) {
      await go(page, '/cart');
      await seed(page, 0);
      let hits = 0;
      await page.route(pattern, (route) => { hits += 1; return handler(route); });
      await go(page, '/cart');
      await ready(page, name !== 'chặn cart-page.js');
      await page.evaluate(() => { document.querySelector('cart-drawer').dataset.afterAdd = 'drawer'; });
      seen.nav = 0;
      seen.post = 0;
      await press(page, 'cart-page', 'mouse');
      await page.waitForTimeout(7000);
      await page.waitForLoadState('load');
      const s = await look(page);
      const items = (await cart(page, 'cart.js')).item_count;
      report(`n4 ${w} ${name}`, hits > 0 && seen.post === 1 && seen.nav === 1 && items === 1 && s.lines === 1 && s.dialogs === 0, { hits, post: seen.post, nav: seen.nav, items, lines: s.lines, dialogs: s.dialogs, loading: s.loading });
      await page.unroute(pattern);
    }
  },

  async n5(page, seen, w) {
    const line = 'cart-page [data-cart-items] [data-key]';
    const actions = {
      plus: () => page.locator(line + ' [data-quantity-action="increase"]').first().click(),
      minus: () => page.locator(line + ' [data-quantity-action="decrease"]').first().click(),
      remove: () => page.locator(line + ' .cart-line-item__remove').first().click(),
      typeEnter: async () => {
        const input = page.locator(line + ' input').filter({ visible: true }).first();
        await input.fill('5');
        await input.press('Enter');
      },
    };
    await page.route(/\/cart-drawer-update\.js(\?|$)/, (route) => route.abort());
    for (const [name, act] of Object.entries(actions)) {
      await go(page, '/cart');
      await seed(page, 2);
      await go(page, '/cart');
      await ready(page);
      seen.nav = 0;
      seen.navUrls = [];
      seen.writes = [];
      await act();
      await page.waitForTimeout(4000);
      await page.waitForLoadState('load');
      const s = await look(page);
      const items = (await cart(page, 'cart.js')).item_count;
      report(`n5 ${w} ${name}`, null, { before: 2, items, shownQty: s.qty, lines: s.lines, nav: seen.nav, navUrls: seen.navUrls, writes: seen.writes, url: s.url, lineError: s.lineError, live: s.live, focus: s.focus });
    }
  },
};

(async () => {
  for (const width of widths.split(',').map(Number)) {
    const { browser, page } = await openPreview({ path: '/cart', browserName, viewport: { width, height: 800 } });
    const seen = { nav: 0, post: 0, navUrls: [], writes: [], errors: [] };
    page.on('request', (req) => {
      const u = new URL(req.url());
      if (req.isNavigationRequest() && req.frame() === page.mainFrame()) { seen.nav += 1; seen.navUrls.push(req.method() + ' ' + u.pathname + u.search); }
      if (/\/cart\/add/.test(u.pathname)) seen.post += 1;
      if (/\/cart\/(change|update)/.test(u.pathname)) seen.writes.push(u.pathname);
    });
    page.on('pageerror', (e) => seen.errors.push(e.message));
    if (OLD) {
      for (const file of ['cart-drawer.js', 'product-card.js', 'cart-page.js']) {
        await page.route(new RegExp('/' + file.replace('.', '\\.') + '(\\?|$)'), (route) => {
          oldHits[file] = (oldHits[file] || 0) + 1;
          return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(OLD, file)) });
        });
      }
    }
    try {
      await go(page, '/cart');
      const marks = await page.evaluate(async () => {
        const src = (n) => [...document.scripts].map((s) => s.src).find((s) => s.includes('/' + n));
        const has = async (n, mark) => (await (await fetch(src(n))).text()).includes(mark);
        return { drawer: await has('cart-drawer.js', 'isOnCartPage'), page: await has('cart-page.js', 'reloadOnce') };
      });
      console.log('served has new code ' + JSON.stringify(marks));
      await cases[mode](page, seen, `${browserName} ${width}`);
      console.log(`pageerrors ${width} ${JSON.stringify(seen.errors)}${OLD ? ' oldHits ' + JSON.stringify(oldHits) : ''}`);
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      await cart(page, 'cart/clear.js', 'POST');
      await browser.close();
    }
  }
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
