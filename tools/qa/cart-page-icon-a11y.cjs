/**
 * cart-page-icon-a11y.cjs — FIX-45 a11y: link giỏ ở /cart, thêm nhanh bằng bàn phím (action drawer), đường hỏng.
 * Từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node qa/cart-page-icon-a11y.cjs <a1|a2|a3> [chromium|webkit] [width=1440]
 *   a1  /cart có hàng và trống: thuộc tính + tên link giỏ, axe toàn trang, id trùng (đối chứng: trang khác + lỗi cài vào DOM)
 *   a2  /cart trống, chỉ bàn phím: nhật ký mọi vùng live, focus, Tab/Shift+Tab, axe (đối chứng: vùng live trong inert)
 *   a3  chặn cart-drawer-update.js: focus, tiêu đề, vùng live sau tải lại (chỉ ghi nhận)
 * OLD=1: phục vụ cart-drawer.js, product-card.js, cart-page.js bản HEAD (đối chứng code cũ). SHOTS=<thư mục> lưu ảnh.
 */
const { execFileSync } = require('child_process');
const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default;
const { openPreview, safeGoto, check429, settle, STORE } = require('./preview.cjs');

const [mode = 'a1', browserName = 'chromium', widthArg = '1440'] = process.argv.slice(2);
const width = Number(widthArg);
const SHOTS = process.env.SHOTS || '';
const TRIGGER = '[data-cart-drawer-trigger]';
const ADD = 'cart-page form[data-product-card-form] button[type="submit"]:not([disabled])';
const say = (label, data) => console.log(browserName + ' ' + width + ' ' + label + ' ' + JSON.stringify(data));

const cart = async (page, url, method = 'GET', body = null) => {
  const out = await page.evaluate(async (a) => {
    const res = await fetch('/' + a.url, { method: a.method, headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: a.body && JSON.stringify(a.body) });
    return { status: res.status, data: res.ok ? await res.json() : null };
  }, { url, method, body });
  check429(out.status, page.url());
  if (!out.data) throw new Error(url + ' ' + out.status);
  return out.data;
};
const go = (page, url) => safeGoto(page, STORE + url, { waitUntil: 'load' });
const ready = (page) => page.waitForFunction(() => customElements.get('cart-drawer') && (!document.querySelector('cart-page') || customElements.get('cart-page')), null, { timeout: 8000 });
const seed = async (page, quantity) => {
  await cart(page, 'cart/clear.js', 'POST');
  if (!quantity) return;
  const { products } = await cart(page, 'products.json?limit=20');
  const variant = products.flatMap((p) => p.variants).find((v) => v.available);
  await cart(page, 'cart/add.js', 'POST', { items: [{ id: variant.id, quantity }] });
};

const axe = async (page) => {
  await settle(page);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, first: v.nodes[0].target.join(' ') }));
};
const dupIds = (page) => page.evaluate(() => {
  const seen = {};
  document.querySelectorAll('[id]').forEach((n) => { seen[n.id] = (seen[n.id] || 0) + 1; });
  return Object.keys(seen).filter((k) => seen[k] > 1);
});
const triggers = async (page) => {
  const out = [];
  for (const link of await page.locator(TRIGGER).all()) {
    const visible = await link.isVisible();
    const attrs = await link.evaluate((el) => ({ tag: el.tagName, href: el.getAttribute('href'), role: el.getAttribute('role'), popup: el.getAttribute('aria-haspopup'), controls: el.getAttribute('aria-controls'), expanded: el.getAttribute('aria-expanded') }));
    out.push({ visible, ...attrs, aria: visible ? (await link.ariaSnapshot()).split('\n')[0] : null });
  }
  return out;
};

// every live region text change, with whether a screen reader could reach that region at that moment
const watchLive = (page) => page.evaluate(() => {
  const LIVE = '[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"],[role="log"],output';
  window.__live = [];
  const last = new Map();
  document.querySelectorAll(LIVE).forEach((n) => last.set(n, n.textContent.trim().replace(/\s+/g, ' ')));
  const blocked = (n) => {
    const modal = document.querySelector('dialog:modal');
    if (modal && !modal.contains(n)) return 'outside modal';
    for (let e = n; e && e !== document.documentElement; e = e.parentElement) {
      if (e.inert) return 'inert';
      if (e.tagName === 'DIALOG' && !e.open) return 'closed dialog';
      if (e.getAttribute('aria-hidden') === 'true') return 'aria-hidden';
      const s = getComputedStyle(e);
      if (e.hidden || s.display === 'none' || s.visibility === 'hidden') return 'hidden';
    }
    return n.isConnected ? null : 'detached';
  };
  const scan = () => document.querySelectorAll(LIVE).forEach((region) => {
    const text = region.textContent.trim().replace(/\s+/g, ' ');
    const isNew = !last.has(region);
    if (last.get(region) === text) return;
    last.set(region, text);
    if (!text) return;
    const data = [...region.attributes].filter((a) => a.name.startsWith('data-')).map((a) => '[' + a.name + ']').join('');
    const name = region.tagName.toLowerCase() + '.' + region.className.split(' ')[0] + data;
    window.__live.push({ t: Math.round(performance.now()), region: name, text, isNew, blocked: blocked(region), node: region });
  });
  new MutationObserver(scan).observe(document.body, { subtree: true, childList: true, characterData: true });
});
const liveLog = (page) => page.evaluate(() => window.__live.map(({ node, ...e }) => ({ ...e, stillConnected: node.isConnected })));

const active = (page) => page.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return { el: 'body' };
  const r = a.getBoundingClientRect();
  const s = getComputedStyle(a);
  const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
  const top = Math.max(r.top, 0);
  const bottom = Math.min(r.bottom, innerHeight);
  let shown = 0;
  for (let i = 1; i <= 9; i += 1) {
    const hit = document.elementFromPoint(x, top + ((bottom - top) * i) / 10);
    if (hit && (a === hit || a.contains(hit))) shown += 1;
  }
  return {
    el: a.matches('[data-cart-items]') ? 'ITEMS' : a.tagName.toLowerCase() + '.' + a.className.split(' ')[0],
    name: (a.getAttribute('aria-label') || a.textContent || a.value || '').trim().replace(/\s+/g, ' ').slice(0, 40),
    inItems: !!a.closest('[data-cart-items]'),
    labelling: a.getAttribute('aria-labelledby') || a.getAttribute('aria-label'),
    roleAttr: a.getAttribute('role'),
    rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
    inView: bottom > top, hitOf9: shown,
    outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, offset: s.outlineOffset, shadow: s.boxShadow.slice(0, 60),
    focusVisible: a.matches(':focus-visible'),
  };
});

const tabToAdd = async (page) => {
  for (let i = 1; i <= 90; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => !!document.activeElement?.matches(s), ADD)) return i;
  }
  throw new Error('Tab không tới được nút thêm nhanh');
};

const prepareAdd = async (page) => {
  await go(page, '/cart');
  await seed(page, 0);
  await go(page, '/cart');
  await ready(page);
  return page.evaluate(() => {
    const d = document.querySelector('cart-drawer');
    const was = d.dataset.afterAdd;
    d.dataset.afterAdd = 'drawer';
    return was;
  });
};

const cases = {
  async a1(page) {
    for (const items of [2, 0]) {
      await go(page, '/cart');
      await seed(page, items);
      await go(page, '/cart');
      await ready(page);
      say('a1 /cart items=' + items + ' triggers', await triggers(page));
      say('a1 /cart items=' + items, { axe: await axe(page), dupIds: await dupIds(page) });
      await go(page, '/collections/all');
      await ready(page);
      say('a1 CONTROL /collections/all items=' + items, (await triggers(page)).filter((t) => t.visible));
    }
    await go(page, '/cart');
    await page.evaluate(() => {
      document.querySelector('main').insertAdjacentHTML('beforeend', '<i id="qa-dup"></i><i id="qa-dup"></i><button type="button"></button>');
    });
    say('a1 CONTROL injected', { axe: (await axe(page)).map((v) => v.id), dupIds: await dupIds(page) });
  },

  async a2(page, seen) {
    const was = await prepareAdd(page);
    await watchLive(page);
    const tabs = await tabToAdd(page);
    const before = await active(page);
    await settle(page);
    seen.nav = 0;
    await page.keyboard.press('Enter');
    await page.waitForTimeout(4500);
    await settle(page);
    const after = await active(page);
    const state = await page.evaluate(() => ({ dialogs: document.querySelectorAll('dialog[open]').length, inertNodes: [...document.querySelectorAll('[inert]')].map((n) => n.tagName + '.' + n.className.split(' ')[0]), lines: document.querySelectorAll('cart-page [data-cart-items] [data-key]').length }));
    say('a2 add', { setting: was, tabsToButton: tabs, before: before.name, nav: seen.nav, ...state });
    say('a2 liveLog', await liveLog(page));
    say('a2 focus', after);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'a2-' + browserName + '-' + width + (process.env.OLD ? '-old' : '') + '.png') });
    const expected = await page.evaluate(() => [...document.querySelectorAll('cart-page [data-cart-items] :is(a[href],button,input,select,textarea,summary,[tabindex="0"])')].filter((n) => !n.disabled && n.checkVisibility({ visibilityProperty: true }) && n.tabIndex >= 0).slice(0, 5).map((n) => n.tagName.toLowerCase() + '.' + n.className.split(' ')[0]));
    say('a2 expected DOM order in list', expected);
    const order = [];
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      await settle(page);
      const a = await active(page);
      order.push([a.el, a.name, a.inItems, a.hitOf9, a.focusVisible]);
    }
    say('a2 Tab x6 [el,name,inItems,hitOf9,focusVisible]', order);
    const back = [];
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Shift+Tab');
      await settle(page);
      const a = await active(page);
      back.push([a.el, a.name]);
    }
    say('a2 Shift+Tab x6', back);
    say('a2 after', { axe: await axe(page), dupIds: await dupIds(page) });
    await page.evaluate(() => {
      window.__live.length = 0;
      document.querySelector('main').insertAdjacentHTML('beforeend', '<div inert><p role="status" id="qa-inert"></p></div>');
    });
    await page.evaluate(() => new Promise((r) => setTimeout(() => { document.querySelector('#qa-inert').textContent = 'qa'; setTimeout(r, 100); })));
    say('a2 CONTROL live in inert', await liveLog(page));
  },

  async a3(page, seen) {
    let hits = 0;
    await go(page, '/cart');
    await page.route(/\/cart-drawer-update\.js(\?|$)/, (r) => { hits += 1; return r.abort(); });
    await prepareAdd(page);
    await tabToAdd(page);
    await page.evaluate(() => { window.__qa = 1; });
    const titleBefore = await page.title();
    seen.nav = 0;
    await page.keyboard.press('Enter');
    await page.waitForTimeout(8000);
    await page.waitForLoadState('load');
    await settle(page);
    const after = await page.evaluate(() => ({ reloaded: !window.__qa, title: document.title, h1: [...document.querySelectorAll('h1')].map((n) => n.textContent.trim()), scrollY: Math.round(scrollY), liveWithText: [...document.querySelectorAll('[aria-live],[role="status"],[role="alert"]')].map((n) => n.textContent.trim()).filter(Boolean), lines: document.querySelectorAll('cart-page [data-cart-items] [data-key]').length }));
    say('a3', { hits, nav: seen.nav, titleBefore, ...after, focus: (await active(page)).el, items: (await cart(page, 'cart.js')).item_count });
    await page.keyboard.press('Tab');
    say('a3 first Tab after reload', await active(page));
  },
};

(async () => {
  const { browser, page } = await openPreview({ path: '/cart', browserName, viewport: { width, height: 800 } });
  const seen = { nav: 0 };
  const errors = [];
  page.on('request', (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) seen.nav += 1; });
  page.on('pageerror', (e) => errors.push(e.message));
  if (process.env.OLD) {
    for (const file of ['cart-drawer.js', 'product-card.js', 'cart-page.js']) {
      const body = execFileSync('git', ['-C', path.join(__dirname, '../..'), 'show', 'HEAD:assets/' + file]);
      await page.route(new RegExp('/' + file.replace('.', '\\.') + '(\\?|$)'), (r) => { say('OLD served', file); return r.fulfill({ status: 200, contentType: 'application/javascript', body }); });
    }
  }
  try {
    await cases[mode](page, seen);
    say('pageerrors', errors);
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await cart(page, 'cart/clear.js', 'POST');
    await browser.close();
  }
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
