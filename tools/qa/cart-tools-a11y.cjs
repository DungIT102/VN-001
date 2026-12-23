/**
 * cart-tools-a11y.cjs — PRD-20b Task.07: a11y của công cụ giỏ (ghi chú, mã giảm giá) và "Added to cart".
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   CART_VARIANT_IDS=id1,id2 node qa/cart-tools-a11y.cjs <a1|a2|a3> [--width 1440,375] [--browser chromium|webkit]
 * WebKit: chạy nền `H2=1 node qa/gzip-proxy.mjs 9242` rồi QA_BASE=https://127.0.0.1:9242.
 *
 *   a1  AC-T07-A1  axe mọi mức: FD ("/") và FP ("/cart?view=qa-cart-tools") × ghi chú mở, ô mã mở,
 *       đang lỗi (QA-NOPE), đã áp (QA-ORDER); thẻ, quick view (rộng >= 768), trang sản phẩm sau data-after-add="none".
 *   a2  AC-T07-A2  Chromium 1440, chỉ bàn phím: FD, FP (ghi chú, mã rỗng/sai/áp/trùng/mạng/gỡ, Esc) và "none" ở
 *       thẻ, quick view, trang sản phẩm, thẻ ở /cart trống; đếm mọi lần ghi vùng live (tới 3 s sau response), đo chỉ
 *       báo focus và che khuất ở từng điểm dừng Tab (hits = số/5 điểm elementFromPoint trúng). QA_ONLY=FD,pdp chạy một phần.
 *   a3  AC-T07-A3: FD và FP, giỏ 3 dòng, 320x640, 375x667, 375x667 chữ 200 % (font-size của html = 2 lần computed,
 *       đặt inline; theme dùng rem nên phóng cả khoảng cách) x đóng, ghi chú, ô mã, 2 mã, lỗi: cuộn ngang, Checkout
 *       (elementFromPoint, không bấm), danh sách/dòng cuối, ô nhập và nút. Bỏ qua --width. QA_ONLY=FD chạy một phần.
 *
 * FAIL chỉ khi vi phạm nằm ở node thuộc PRD-20b (OWNED) hoặc không vào được trạng thái; vi phạm nơi khác in
 * dòng "OTHER". target-size: cuộn node bị báo vào giữa viewport, đo lại một lần; sạch thì in "ARTIFACT".
 * color-contrast "incomplete" ở node PRD-20b in dòng "INCOMPLETE" (không tính PASS/FAIL, phải đo tay).
 * Thoát 0 PASS, 1 có FAIL, 2 không đo được. Giỏ và mã giảm giá được dọn cuối lượt. QA_SHOTS=<thư mục> lưu ảnh.
 */
const path = require('path');
const { default: AxeBuilder } = require('@axe-core/playwright');
const { openPreview, settle, STORE, safeGoto, check429 } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const OWNED = '[data-cart-tool], [data-cart-discount], [data-cart-tool-form], .product-card__status, ' +
  '[data-product-form-added], [data-main-product] [data-status], [data-quick-view-status]';
const PDP = '/products/strappy-back-midi-dress';
const COLLECTION = '/collections/all';
const SUBMIT = 'form[data-product-card-form] [type=submit]:not([disabled])';
const PLACES = {
  FD: { path: '/', host: 'cart-drawer', note: '#CartDrawer-Note' },
  FP: { path: '/cart?view=qa-cart-tools', host: 'cart-page', note: 'cart-page [name="note"]' }
};
const TRAFFIC = /\/cart(\/[a-z]+)?\.js|[?&]sections=|cart-discount\.js|cart-drawer-update\.js/;

const argv = process.argv.slice(2);
const option = (name, fallback) => {
  const i = argv.indexOf(name);
  return i < 0 ? fallback : argv.splice(i, 2)[1];
};
const widths = option('--width', '1440,375').split(',').map(Number);
const browserName = option('--browser', 'chromium');
const mode = argv[0];

const tally = { PASS: 0, FAIL: 0, ERR: 0 };
const report = (status, width, state, data) => {
  if (status in tally) tally[status] += 1;
  console.log(status, 'AC-T07-' + String(mode).toUpperCase(), width, state, JSON.stringify(data));
};

const inflight = new Set();
async function idle(page, quiet = 1000, timeout = 20000) {
  const start = Date.now();
  let since = Date.now();
  while (Date.now() - start < timeout) {
    if (inflight.size) since = Date.now();
    else if (Date.now() - since >= quiet) break;
    await page.waitForTimeout(100);
  }
  await settle(page);
}

const post = async (page, url, body) => {
  const status = await page.evaluate(async ({ url, body }) => (await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  })).status, { url, body });
  check429(status, STORE + url);
};

const isOwned = (page, selector) => page.evaluate(({ selector, owned }) => {
  const el = document.querySelector(selector);
  return !!el && !!el.closest(owned);
}, { selector, owned: OWNED });

const run = (page) => new AxeBuilder({ page }).withTags(TAGS)
  .exclude('#preview-bar-iframe').exclude('#PBarNextFrameWrapper').analyze();

// target-size "partially obscured": centre the reported node and measure once more
async function reMeasure(page, width, state, rule, selector) {
  await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), selector);
  await settle(page);
  const again = await new AxeBuilder({ page }).withRules([rule]).analyze();
  const still = again.violations.some((v) => v.nodes.some((n) => n.target[0] === selector));
  if (!still) report('ARTIFACT', width, state, { rule, selector });
  return still;
}

async function audit(page, width, state, reached) {
  await settle(page);
  const result = await run(page);
  const owned = [];
  const other = [];
  for (const v of result.violations) {
    for (const node of v.nodes) {
      const selector = node.target[0];
      const related = [...node.any, ...node.all, ...node.none].flatMap((c) => c.relatedNodes.map((r) => r.target[0]));
      const isOurs = await isOwned(page, selector);
      if (v.id === 'target-size' && !(await reMeasure(page, width, state, v.id, selector))) continue;
      (isOurs ? owned : other).push({
        rule: v.id, impact: v.impact, selector, html: node.html.slice(0, 160),
        why: node.failureSummary.replace(/\s+/g, ' ').slice(0, 200), related: related.slice(0, 3)
      });
    }
  }
  for (const v of result.incomplete.filter((i) => i.id === 'color-contrast')) {
    for (const node of v.nodes) {
      if (await isOwned(page, node.target[0])) {
        report('INCOMPLETE', width, state, { selector: node.target[0], why: (node.any[0]?.message || '').slice(0, 160) });
      }
    }
  }
  other.forEach((o) => report('OTHER', width, state, o));
  const isReached = Object.values(reached).every(Boolean);
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, `a1-${width}-${state.replace(/\W+/g, '-')}.png`) });
  report(owned.length || !isReached ? 'FAIL' : 'PASS', width, state, {
    owned, other: other.length, reached, passes: result.passes.length
  });
}

const step = async (width, state, fn) => {
  try {
    await fn();
  } catch (error) {
    if (/BLOCKED_429/.test(error.message)) throw error;
    report('ERR', width, state, { error: error.message.split('\n').slice(0, 3).join(' | ') });
  }
};

async function openTool(page, p, tool) {
  const details = page.locator(`${p.host} [data-cart-tool="${tool}"]`);
  if (!(await details.count())) return false;
  if (!(await details.evaluate((d) => d.open))) await details.locator(':scope > summary').click();
  await idle(page);
  return details.evaluate((d) => d.open);
}

async function cartStates(page, width, name) {
  const p = PLACES[name];
  await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
  await post(page, '/cart/update.js', { discount: '', note: '' });
  await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
  if (name === 'FD') {
    await page.click('[data-cart-drawer-trigger]');
    await page.locator('cart-drawer [data-cart-tool="discount"] > summary').waitFor({ state: 'visible' });
  }
  await idle(page);
  const code = page.locator(`${p.host} [data-discount-code]`);
  const view = () => page.evaluate((host) => {
    const el = document.querySelector(host);
    return {
      error: el.querySelector('[data-discount-error]')?.textContent.trim() || '',
      invalid: el.querySelector('[data-discount-code]')?.getAttribute('aria-invalid') || null,
      list: [...el.querySelectorAll('[data-discount-name]')].map((n) => n.textContent)
    };
  }, p.host);
  const enter = async (value) => {
    await code.fill(value);
    await code.press('Enter');
    await idle(page);
  };

  await step(width, name + ' note', async () => {
    const hasTool = await openTool(page, p, 'note');
    const visible = await page.locator(p.note).isVisible();
    await audit(page, width, name + ' note', { noteFieldVisible: visible, ...(name === 'FD' ? { toolOpen: hasTool } : {}) });
  });
  await step(width, name + ' code', async () => {
    const open = await openTool(page, p, 'discount');
    await audit(page, width, name + ' code', { toolOpen: open, fieldVisible: await code.isVisible() });
  });
  await step(width, name + ' error', async () => {
    await enter('QA-NOPE');
    const v = await view();
    await audit(page, width, name + ' error', { errorShown: v.error.length > 0, ariaInvalid: v.invalid === 'true' });
  });
  await step(width, name + ' applied', async () => {
    await enter('QA-ORDER');
    const v = await view();
    await audit(page, width, name + ' applied', { listed: v.list.includes('QA-ORDER'), noError: v.error === '' });
  });
  await post(page, '/cart/update.js', { discount: '', note: '' });
}

async function pickCard(page, selector) {
  const isNarrow = page.viewportSize().width < 768;
  const submit = isNarrow ? page.locator(SUBMIT).filter({ visible: true }) : page.locator(SUBMIT);
  const card = page.locator(selector).filter({ has: submit }).first();
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await settle(page);
  const button = card.locator(SUBMIT);
  return { card, button: (isNarrow ? button.filter({ visible: true }) : button).first() };
}

const ADDS = {
  card: async (page) => {
    const { card, button } = await pickCard(page, '[data-product-card]');
    return { button, line: card.locator('.product-card__status') };
  },
  quickview: async (page) => {
    const { card } = await pickCard(page, '[data-product-card]:has(a[data-quick-view])');
    await card.locator('a[data-quick-view]').first().click();
    const dialog = page.locator('[data-quick-view-root] dialog[open]');
    const button = dialog.locator('[data-product-form] button[name=add]');
    await button.waitFor();
    await settle(page);
    return { button, line: dialog.locator('[data-quick-view-status]') };
  },
  pdp: async (page) => {
    const scope = page.locator('[data-main-product]').first();
    const button = scope.locator('[data-product-form] button[name=add]').first();
    await button.scrollIntoViewIfNeeded();
    return { button, line: scope.locator('[data-product-form-added]').first() };
  }
};

async function addState(page, width, place) {
  const url = place === 'pdp' ? PDP : COLLECTION;
  await safeGoto(page, STORE + url, { waitUntil: 'load' });
  await post(page, '/cart/clear.js', {});
  await safeGoto(page, STORE + url, { waitUntil: 'load' });
  await page.evaluate(() => {
    const host = document.querySelector('cart-drawer');
    host.dataset.afterAdd = 'none';
    host.removeAttribute('data-after-add-url');
  });
  const { button, line } = await ADDS[place](page);
  const response = page.waitForResponse((r) => /\/cart\/add(\.js)?$/.test(new URL(r.url()).pathname), { timeout: 15000 });
  response.catch(() => {});
  await button.click();
  const status = (await response).status();
  check429(status, STORE + '/cart/add.js');
  await idle(page);
  const text = (await line.textContent()).trim();
  await audit(page, width, 'added ' + place, { status200: status === 200, addedText: text === 'Added to cart', lineVisible: await line.isVisible() });
}

// ---- a2: keyboard only + live regions ----
const LIVE = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"], output';

// installs the recorder on the current document; every write of non-empty text into a live region is one entry
const watch = (page) => page.evaluate((LIVE) => {
  window.__live = [];
  window.__obs?.disconnect();
  const nameOf = (r) => r.id ? '#' + r.id : r.tagName.toLowerCase() + ([...r.attributes]
    .filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}]`).slice(0, 2).join('') || '.' + r.className.split(' ')[0]);
  window.__obs = new MutationObserver((records) => {
    const seen = new Set();
    for (const m of records) {
      if (m.type === 'childList' && !m.addedNodes.length) continue;
      const nodes = [m.target.nodeType === 1 ? m.target : m.target.parentElement];
      m.addedNodes.forEach((n) => { if (n.nodeType === 1) nodes.push(...(n.matches(LIVE) ? [n] : []), ...n.querySelectorAll(LIVE)); });
      for (const node of nodes) {
        const region = node?.closest(LIVE);
        const text = region?.textContent.replace(/\s+/g, ' ').trim();
        if (!text || seen.has(region)) continue;
        seen.add(region);
        const modal = document.querySelector('dialog:modal');
        const exposed = !region.closest('[hidden], [aria-hidden="true"], [inert]') && region.getClientRects().length > 0 &&
          getComputedStyle(region).visibility !== 'hidden' && (!modal || modal.contains(region));
        window.__live.push({ region: nameOf(region), text, exposed });
      }
    }
  });
  window.__obs.observe(document.body, { childList: true, characterData: true, subtree: true });
}, LIVE);

const focusInfo = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return 'BODY';
  return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '.' + String(el.className).split(' ')[0]) +
    ' "' + (el.getAttribute('aria-label') || el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 30) + '"';
});

const stops = new Map(); // "place|element" -> result
async function checkStop(page, place) {
  await page.waitForTimeout(120);
  await settle(page);
  const name = await focusInfo(page);
  const key = place + '|' + name;
  if (name === 'BODY' || stops.has(key)) return;
  const data = await page.evaluate(async () => {
    const el = document.activeElement;
    const wait = () => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)), new Promise((r) => setTimeout(r, 800))]);
    const look = () => [el, el.parentElement, el.nextElementSibling].flatMap((n) => n ? [null, '::before', '::after'].map((pseudo) => {
      const s = getComputedStyle(n, pseudo);
      return {
        outline: s.outlineStyle === 'none' || !parseFloat(s.outlineWidth) || /, 0\)$/.test(s.outlineColor) ? 'none' : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`,
        shadow: s.boxShadow
      };
    }) : []);
    let r = el.getBoundingClientRect();
    if (el.labels?.[0] && (r.width <= 2 || getComputedStyle(el).opacity === '0')) r = el.labels[0].getBoundingClientRect();
    const points = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]];
    let hits = 0;
    let cover = '';
    for (const [x, y] of points) {
      const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
      if (hit && (el === hit || el.contains(hit) || [...(el.labels || [])].some((l) => l.contains(hit)))) hits += 1;
      else cover = hit ? hit.tagName.toLowerCase() + '.' + String(hit.className).split(' ')[0] : 'outside viewport';
    }
    const focused = look();
    el.blur();
    await wait();
    const rest = look();
    el.focus({ preventScroll: true, focusVisible: true });
    await wait();
    const changed = focused.map((f, i) => [f, rest[i]]).find(([f, o]) => (f.outline !== 'none' && f.outline !== o.outline) || f.shadow !== o.shadow);
    const chain = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) chain.push(n.tagName.toLowerCase() + (n.id ? '#' + n.id : n.classList[0] ? '.' + n.classList[0] : ''));
    return { chain: chain.slice(0, 6).join(' < '), href: el.getAttribute('href'), hits, cover, indicator: changed ? (changed[0].outline !== 'none' ? changed[0].outline : 'shadow ' + changed[0].shadow) : null };
  });
  stops.set(key, data);
  if (!data.indicator || data.hits < 5) report(data.chain.includes('shop-hcaptcha') ? 'OTHER' : !data.indicator || !data.hits ? 'FAIL' : 'INCOMPLETE', 1440, 'focus ' + key, data);
}

async function tabTo(page, place, selector, max = 160) {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press('Tab');
    await checkStop(page, place);
    if (await page.evaluate((s) => document.activeElement.matches(s), selector)) return;
  }
  throw new Error('Tab không tới được ' + selector);
}

// expected = { region: RegExp | null } ; null = nothing may be written
async function act(page, label, expected, fn, extra = async () => ({})) {
  await watch(page);
  await fn();
  await idle(page);
  await page.waitForTimeout(3000);
  const writes = (await page.evaluate(() => window.__live)).filter((w) => !/^Adding/.test(w.text));
  const focus = await focusInfo(page);
  const ok = expected.region ? writes.length === 1 && expected.region.test(writes[0].region) && writes[0].exposed : writes.length === 0;
  report(ok && focus !== 'BODY' ? 'PASS' : 'FAIL', 1440, label, { count: writes.length, writes, focus, ...(await extra()) });
}

async function keyboardCart(page, name) {
  const p = PLACES[name];
  const P = name === 'FD' ? 'CartDrawer-Discount' : 'CartPage-Discount';
  await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
  await post(page, '/cart/update.js', { discount: '', note: '' });
  await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
  if (name === 'FD') {
    await tabTo(page, name, '[data-cart-drawer-trigger]');
    await page.keyboard.press('Enter');
    await page.locator('cart-drawer [data-cart-tool="discount"] > summary').waitFor({ state: 'visible' });
    await idle(page);
    report('INFO', 1440, name + ' opened', { focus: await focusInfo(page) });
  }
  const live = name === 'FD' ? /^#CartDrawer-Live$/ : /data-cart-live/;
  const error = new RegExp('^#' + P + '.*-Error$');
  const input = `${p.host} [data-discount-code]`;
  const field = () => page.evaluate((s) => {
    const el = document.querySelector(s);
    const err = document.getElementById(el.getAttribute('aria-describedby'));
    return { invalid: el.getAttribute('aria-invalid'), describedby: el.getAttribute('aria-describedby'), errorRole: err?.getAttribute('role'), error: err?.textContent };
  }, input);
  const type = async (value) => {
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    if (value) await page.keyboard.type(value);
  };

  if (await page.locator(`${p.host} [data-cart-tool="note"] > summary`).count()) {
    await tabTo(page, name, `${p.host} [data-cart-tool="note"] > summary`);
    await page.keyboard.press('Enter');
    await idle(page);
    report('INFO', 1440, name + ' note opened', { focus: await focusInfo(page), open: await page.locator(`${p.host} [data-cart-tool="note"]`).evaluate((d) => d.open) });
  }
  await tabTo(page, name, p.note);
  await page.keyboard.type('QA a2 note');
  // H7 has no row for saving the note
  await act(page, name + ' note saved', { region: null }, () => page.keyboard.press('Tab'));
  await checkStop(page, name);

  await tabTo(page, name, `${p.host} [data-cart-tool="discount"] > summary`);
  await page.keyboard.press('Space');
  await idle(page);
  report('INFO', 1440, name + ' code opened', { focus: await focusInfo(page), open: await page.locator(`${p.host} [data-cart-tool="discount"]`).evaluate((d) => d.open) });
  await tabTo(page, name, input);
  await act(page, name + ' empty', { region: error }, () => page.keyboard.press('Enter'), field);
  await type('QA-NOPE');
  await act(page, name + ' invalid', { region: error }, () => page.keyboard.press('Enter'), field);
  await type('QA-ORDER');
  await act(page, name + ' applied', { region: live }, () => page.keyboard.press('Enter'), field);
  await type('QA-ORDER');
  await act(page, name + ' duplicate', { region: error }, () => page.keyboard.press('Enter'), field);
  await type('QA-ORDER-2');
  await page.route('**/cart/update.js', (r) => r.abort());
  await act(page, name + ' network', { region: error }, () => page.keyboard.press('Enter'), field);
  await page.unroute('**/cart/update.js');
  await type('');
  await tabTo(page, name, `${p.host} [data-discount-remove]`);
  await act(page, name + ' removed', { region: live }, () => page.keyboard.press('Enter'));
  await checkStop(page, name);
  await tabTo(page, name, `${p.host} [name="checkout"]`);
  if (name === 'FD') {
    await page.keyboard.press('Escape');
    await idle(page);
    const focus = await focusInfo(page);
    const isClosed = !(await page.locator('cart-drawer dialog[open]').count());
    const isOnTrigger = await page.evaluate(() => !!document.activeElement.closest('[data-cart-drawer-trigger]'));
    report(isClosed && isOnTrigger ? 'PASS' : 'FAIL', 1440, 'FD Esc', { isClosed, focus });
  }
  await post(page, '/cart/update.js', { discount: '', note: '' });
}

async function keyboardAdd(page, place) {
  const url = { card: COLLECTION, quickview: COLLECTION, pdp: PDP, emptycart: '/cart' }[place];
  await safeGoto(page, STORE + url, { waitUntil: 'load' });
  await post(page, '/cart/clear.js', {});
  await safeGoto(page, STORE + url, { waitUntil: 'load' });
  await page.evaluate(() => {
    const host = document.querySelector('cart-drawer');
    host.dataset.afterAdd = 'none';
    host.removeAttribute('data-after-add-url');
  });
  const card = 'form[data-product-card-form] [type=submit]:not([disabled])';
  const region = { card: /data-adding|product-card__status/, quickview: /data-quick-view-status/, pdp: /data-status/, emptycart: /data-cart-live/ }[place];
  if (place === 'quickview') {
    await tabTo(page, place, 'a[data-quick-view]');
    report('INFO', 1440, 'quickview opener', { focus: await focusInfo(page) });
    await page.keyboard.press('Enter');
    await page.locator('[data-quick-view-root] dialog[open] [data-product-form] button[name=add]').waitFor();
    await idle(page);
    await tabTo(page, place, '[data-quick-view-root] button[name=add]');
  } else {
    await tabTo(page, place, place === 'pdp' ? '[data-main-product] [data-product-form] button[name=add]' : place === 'emptycart' ? 'cart-page ' + card : card);
  }
  await act(page, 'none ' + place, { region }, () => page.keyboard.press('Enter'));
  await checkStop(page, place);
  if (place === 'quickview') {
    await page.keyboard.press('Escape');
    await idle(page);
    const focus = await focusInfo(page);
    const isClosed = !(await page.locator('[data-quick-view-root] dialog[open]').count());
    report(isClosed && focus !== 'BODY' ? 'PASS' : 'FAIL', 1440, 'quickview Esc', { isClosed, focus });
  }
}

async function runA2() {
  const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width: 1440, height: 900 } });
  page.on('request', (r) => { if (TRAFFIC.test(r.url()) || /\/cart\/add/.test(r.url())) inflight.add(r); });
  page.on('requestfinished', (r) => inflight.delete(r));
  page.on('requestfailed', (r) => inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) check429(429, r.url()); });
  const only = process.env.QA_ONLY;
  try {
    await seedCart(page, { lines: 2 });
    for (const name of Object.keys(PLACES)) if (!only || only.includes(name)) await step(1440, name, () => keyboardCart(page, name));
    for (const place of ['card', 'quickview', 'pdp', 'emptycart']) {
      if (!only || only.includes(place)) await step(1440, 'none ' + place, () => keyboardAdd(page, place));
    }
  } finally {
    await post(page, '/cart/update.js', { discount: '', note: '' }).catch((e) => console.error('Không dọn được mã:', e.message));
    await post(page, '/cart/clear.js', {}).catch((e) => console.error('Không dọn được giỏ:', e.message));
    await browser.close();
  }
  const places = {};
  for (const [key, d] of stops) {
    const t = (places[key.split('|')[0]] ||= { stops: 0, noIndicator: 0, hidden: 0, partial: 0 });
    t.stops += 1;
    if (!d.indicator) t.noIndicator += 1;
    if (!d.hits) t.hidden += 1;
    else if (d.hits < 5) t.partial += 1;
  }
  console.log('FOCUS ' + JSON.stringify(places));
}

// ---- a3: reflow, text 200 %, Checkout and line list stay reachable ----
const A3_CASES = [
  { name: '320x640', width: 320, height: 640, zoom: 1 },
  { name: '375x667', width: 375, height: 667, zoom: 1 },
  { name: '375x667-text200', width: 375, height: 667, zoom: 2 }
];

// runs in the page; scrolls only what a user can scroll (overflow auto|scroll, and the document when not modal)
const measureA3 = (page, hostName) => page.evaluate((hostName) => {
  const host = document.querySelector(hostName);
  const dialog = host.querySelector('dialog[open]');
  const root = document.documentElement;
  const round = (n) => Math.round(n);
  const scrolls = (a) => /auto|scroll/.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 1;
  const label = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : '');
  const ancestors = (el) => { const list = []; for (let n = el.parentElement; n && n !== document.body && n !== root; n = n.parentElement) list.push(n); return list; };
  const clipOf = (el) => {
    let top = 0; let bottom = root.clientHeight; let left = 0; let right = root.clientWidth;
    for (const a of ancestors(el)) {
      const st = getComputedStyle(a);
      if (a.tagName === 'DIALOG' || (st.overflowX === 'visible' && st.overflowY === 'visible')) continue;
      const r = a.getBoundingClientRect();
      top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); left = Math.max(left, r.left); right = Math.min(right, r.right);
    }
    return { top, bottom, left, right };
  };
  const reach = (el, align = 'center') => {
    for (const a of ancestors(el).filter(scrolls)) {
      const r = el.getBoundingClientRect(); const b = a.getBoundingClientRect();
      a.scrollTop += align === 'end' ? r.bottom - b.bottom : (r.top + r.bottom - b.top - b.bottom) / 2;
    }
    if (!dialog) {
      const r = el.getBoundingClientRect();
      window.scrollBy({ top: align === 'end' ? r.bottom - root.clientHeight : (r.top + r.bottom - root.clientHeight) / 2, behavior: 'instant' });
    }
  };
  const hitOk = (el, x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === el || el.contains(h)); };
  const whole = (el) => {
    const r = el.getBoundingClientRect(); const c = clipOf(el);
    return r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.left >= c.left - 1 && r.right <= c.right + 1;
  };

  // horizontal overflow
  const area = dialog || host;
  const wide = [];
  for (const el of [area, ...area.querySelectorAll('*')]) {
    if (el.closest('.scroll-row, .visually-hidden, template, [hidden]') || !el.getClientRects().length) continue;
    const st = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 1 && /auto|scroll|hidden/.test(st.overflowX) && el.tagName !== 'INPUT') wide.push(label(el) + ' scroll ' + el.scrollWidth + '>' + el.clientWidth);
    else if (r.width > 1 && (r.right > root.clientWidth + 1 || r.left < -1)) wide.push(label(el) + ' rect ' + round(r.left) + '..' + round(r.right));
  }
  const overflow = {
    page: [root.scrollWidth, root.clientWidth],
    area: [area.scrollWidth, area.clientWidth],
    wide: wide.slice(0, 5)
  };

  // controls: reachable whole, text not cut
  const cut = [];
  const open = host.querySelector('[data-cart-tool][open]');
  const controls = open ? [...open.querySelectorAll('summary, label, textarea, input:not([type=hidden]), button, [data-discount-name], [data-discount-error]')] : [];
  for (const el of controls) {
    if (!el.getClientRects().length || !el.getBoundingClientRect().width || el.closest('.visually-hidden, [hidden]') || el.matches('.visually-hidden')) continue;
    if (el.matches('[data-discount-error]') && !el.textContent.trim()) continue;
    reach(el);
    const why = [];
    if (!whole(el)) why.push('not whole in view h=' + round(el.getBoundingClientRect().height));
    if (el.tagName !== 'TEXTAREA' && el.clientWidth && el.scrollWidth > el.clientWidth + 1) why.push('textW ' + el.scrollWidth + '>' + el.clientWidth);
    if (el.tagName !== 'TEXTAREA' && el.tagName !== 'INPUT' && el.clientHeight && el.scrollHeight > el.clientHeight + 2) why.push('textH ' + el.scrollHeight + '>' + el.clientHeight);
    if (el.tagName === 'INPUT') {
      const st = getComputedStyle(el);
      const inner = el.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom);
      if (el.clientHeight < parseFloat(st.fontSize)) why.push('inputH ' + el.clientHeight + ' < font ' + st.fontSize);
      if (el.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) < 3 * parseFloat(st.fontSize)) why.push('input narrow ' + el.clientWidth + ' inner h ' + round(inner));
    }
    if (why.length) cut.push(label(el) + ' ' + why.join('; '));
  }
  const size = (sel) => { const el = open?.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return [round(r.width), round(r.height)]; };

  // line list
  const list = host.querySelector(dialog ? '#CartDrawer-Items' : '[data-cart-items]');
  const rows = list.querySelectorAll(':scope > li');
  const last = rows[rows.length - 1];
  const scroller = [list, ...ancestors(list)].find((a) => /auto|scroll/.test(getComputedStyle(a).overflowY));
  let region = null; let canScroll;
  if (dialog) {
    const box = scroller || list;
    const b = box.getBoundingClientRect(); const c = clipOf(box);
    region = Math.max(0, round(Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top)));
    canScroll = !!scroller && (scroller.scrollHeight <= scroller.clientHeight + 1 || scrolls(scroller));
  } else canScroll = root.scrollHeight > root.clientHeight;
  reach(last, 'end');
  const lr = last.getBoundingClientRect(); const lc = clipOf(last);
  const lastRow = {
    height: round(lr.height), whole: whole(last),
    bottomHit: hitOk(last, lr.left + lr.width / 2, Math.min(lr.bottom, lc.bottom) - 3),
    topHit: lr.top >= lc.top - 1 ? hitOk(last, lr.left + lr.width / 2, lr.top + 3) : false
  };
  let topReachable = true;
  if (!lastRow.whole) {
    for (const a of ancestors(last).filter(scrolls)) a.scrollTop += last.getBoundingClientRect().top - a.getBoundingClientRect().top;
    if (!dialog) window.scrollBy({ top: last.getBoundingClientRect().top - 100, behavior: 'instant' });
    const r = last.getBoundingClientRect(); const c = clipOf(last);
    topReachable = r.top >= c.top - 1 && r.top < c.bottom;
  }

  // Checkout
  const button = host.querySelector('[name="checkout"]');
  reach(button);
  const br = button.getBoundingClientRect();
  const checkout = {
    size: [round(br.width), round(br.height)], whole: whole(button),
    centerHit: hitOk(button, br.left + br.width / 2, br.top + br.height / 2),
    textCut: button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 2
  };
  const footer = host.querySelector('#CartDrawer-Footer');
  return {
    font: getComputedStyle(root).fontSize, overflow, rows: rows.length,
    listRegion: region, scroller: scroller ? label(scroller) + ' ' + scroller.clientHeight + '/' + scroller.scrollHeight : 'document', canScroll,
    lastRow, topReachable, checkout, cut,
    field: size('[data-discount-code]'), apply: size('[data-discount-apply]'),
    footer: footer ? footer.clientHeight + '/' + footer.scrollHeight : null
  };
}, hostName);

async function checkA3(page, c, name, state, reached) {
  const p = PLACES[name];
  await settle(page);
  const shot = process.env.QA_SHOTS && path.join(process.env.QA_SHOTS, ['a3', name, c.name, state].join('-'));
  if (shot) await page.screenshot({ path: shot + '-open.png' });
  const m = await measureA3(page, p.host);
  if (shot) await page.screenshot({ path: shot + '-checkout.png' });
  const fails = [];
  const { overflow: o, checkout: k } = m;
  if (o.page[0] > o.page[1] || o.area[0] > o.area[1] || o.wide.length) fails.push('overflowX');
  if (!k.whole || !k.centerHit) fails.push('checkout');
  if (!m.canScroll || (!m.lastRow.whole && !(m.lastRow.bottomHit && m.topReachable))) fails.push('list');
  if (m.cut.length) fails.push('controls');
  if (!Object.values(reached).every(Boolean)) fails.push('state');
  report(fails.length ? 'FAIL' : 'PASS', c.name, name + ' ' + state, { fails, reached, ...m });
  if (!m.lastRow.whole) report('WARN', c.name, name + ' ' + state, { lastRowNotWhole: m.lastRow.height, listRegion: m.listRegion });
  if (m.listRegion !== null && m.listRegion < 100) report('WARN', c.name, name + ' ' + state, { listRegion: m.listRegion });
}

async function statesA3(page, c, name) {
  const p = PLACES[name];
  const load = async () => {
    await safeGoto(page, STORE + p.path, { waitUntil: 'load' });
    if (c.zoom > 1) {
      await page.evaluate((zoom) => {
        const root = document.documentElement;
        root.style.fontSize = parseFloat(getComputedStyle(root).fontSize) * zoom + 'px';
      }, c.zoom);
    }
  };
  await load();
  await post(page, '/cart/update.js', { discount: '', note: '' });
  await load();
  if (name === 'FD') {
    await page.click('[data-cart-drawer-trigger]');
    await page.locator('cart-drawer [data-cart-tool="discount"] > summary').waitFor({ state: 'visible' });
  }
  await idle(page);
  const code = page.locator(p.host + ' [data-discount-code]');
  const enter = async (value) => {
    await code.fill(value);
    await code.press('Enter');
    await idle(page);
  };
  const view = () => page.evaluate((host) => {
    const el = document.querySelector(host);
    return {
      error: el.querySelector('[data-discount-error]')?.textContent.trim() || '',
      list: [...el.querySelectorAll('[data-discount-name]')].map((n) => n.textContent)
    };
  }, p.host);
  const at = c.name + ' ' + name;

  await step(c.name, at + ' closed', () => checkA3(page, c, name, 'closed', {}));
  await step(c.name, at + ' note', async () => {
    const open = await openTool(page, p, 'note');
    await checkA3(page, c, name, 'note', { fieldVisible: await page.locator(p.note).isVisible(), ...(name === 'FD' ? { open } : {}) });
  });
  await step(c.name, at + ' code', async () => {
    const open = await openTool(page, p, 'discount');
    await checkA3(page, c, name, 'code', { open, fieldVisible: await code.isVisible() });
  });
  await step(c.name, at + ' applied2', async () => {
    await enter('QA-ORDER');
    await enter('QA-ORDER-2');
    const v = await view();
    await openTool(page, p, 'discount');
    await checkA3(page, c, name, 'applied2', { both: v.list.includes('QA-ORDER') && v.list.includes('QA-ORDER-2') });
  });
  await step(c.name, at + ' error', async () => {
    await enter('QA-NOPE');
    const v = await view();
    await checkA3(page, c, name, 'error', { errorShown: v.error.length > 0 });
  });
  await post(page, '/cart/update.js', { discount: '', note: '' });
}

async function runA3() {
  const only = process.env.QA_ONLY;
  for (const c of A3_CASES) {
    const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width: c.width, height: c.height } });
    page.on('request', (r) => { if (TRAFFIC.test(r.url())) inflight.add(r); });
    page.on('requestfinished', (r) => inflight.delete(r));
    page.on('requestfailed', (r) => inflight.delete(r));
    page.on('response', (r) => { if (r.status() === 429) check429(429, r.url()); });
    try {
      await seedCart(page, { lines: 3 });
      for (const name of Object.keys(PLACES)) if (!only || only.includes(name)) await step(c.name, name, () => statesA3(page, c, name));
    } finally {
      await post(page, '/cart/update.js', { discount: '', note: '' }).catch((e) => console.error('Không dọn được mã:', e.message));
      await post(page, '/cart/clear.js', {}).catch((e) => console.error('Không dọn được giỏ:', e.message));
      await browser.close();
    }
  }
}

(async () => {
  if (!['a1', 'a2', 'a3'].includes(mode)) {
    console.error('Dùng: node qa/cart-tools-a11y.cjs <a1|a2|a3> [--width …] [--browser chromium|webkit]');
    process.exit(2);
  }
  if (mode === 'a2') await runA2();
  if (mode === 'a3') await runA3();
  for (const width of mode === 'a1' ? widths : []) {
    const { browser, page } = await openPreview({ path: '/', browserName, viewport: { width, height: width < 768 ? 812 : 900 } });
    page.on('request', (r) => { if (TRAFFIC.test(r.url())) inflight.add(r); });
    page.on('requestfinished', (r) => inflight.delete(r));
    page.on('requestfailed', (r) => inflight.delete(r));
    page.on('response', (r) => { if (r.status() === 429) check429(429, r.url()); });
    try {
      await seedCart(page, { lines: 2 });
      for (const name of Object.keys(PLACES)) await step(width, name, () => cartStates(page, width, name));
      for (const place of Object.keys(ADDS)) {
        if (place === 'quickview' && width < 768) continue;
        await step(width, 'added ' + place, () => addState(page, width, place));
      }
    } finally {
      await post(page, '/cart/update.js', { discount: '', note: '' }).catch((e) => console.error('Không dọn được mã:', e.message));
      await post(page, '/cart/clear.js', {}).catch((e) => console.error('Không dọn được giỏ:', e.message));
      await browser.close();
    }
  }
  console.log('TỔNG ' + JSON.stringify(tally) + ' ' + browserName);
  process.exit(tally.FAIL ? 1 : tally.ERR || !tally.PASS ? 2 : 0);
})().catch((error) => {
  console.error('Không đo được: ' + error.message.split('\n')[0]);
  process.exit(2);
});
