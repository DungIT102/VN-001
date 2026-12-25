/**
 * cart-line-edit-a11y.cjs — PRD-20d Task.07: a11y của bút chì và bảng "Edit options" (ngăn giỏ, /cart?view=qa-cart-tools).
 * Từ tools/: STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239
 *   node qa/cart-line-edit-a11y.cjs a1|a2|a3 [--browser chromium|webkit] [--place drawer|page] [--width 375,1440] [--only <chuỗi,chuỗi trong tên ca>]
 * WebKit: QA_BASE=https://127.0.0.1:9242 (H2=1 node qa/gzip-proxy.mjs 9242).
 *   a1  axe mọi mức, phạm vi bảng (ca closed: các dòng giỏ), từng trạng thái; vi phạm được đo lại khi node ở giữa màn hình.
 *       Kèm tương phản (canvas) của chữ báo, Save, ghi chú gói.
 *   a2  chỉ bàn phím (1440): kb = mở, Tab vòng, mũi tên, Save, Esc hai lần; các ca còn lại = mỗi kết quả ghi vào vùng live
 *       nào, mấy lần, vùng đó có tới được trình đọc màn hình không (exposed: hiển thị, trong dialog modal trên cùng, không
 *       inert, không aria-hidden, không nằm trong aria-busy; đo lúc ghi và 200 ms sau).
 *       Nghi vấn ở cart-tools-d.md: closed-saving (đóng cả ngăn khi đang lưu), plan-note, soldout, redraw-fail; FAIL ở đó là số
 *       đo, không tự nó là lỗi WCAG.
 *   a3  320x640, 375x667, 375 chữ 200 %, 320 giãn chữ (1.4.12) x đã tải, lỗi lưu, both: cuộn ngang, chữ bị cắt, Tab hai chiều,
 *       tùy chọn cuối bằng mũi tên (far), Checkout. partial = focus bị che một phần (2.4.11 cho phép), không tính FAIL.
 *       page [scrollWidth, clientWidth] của cả trang chỉ để tham khảo: section khác cũng có thể tràn.
 * plan-note, plan-required: giỏ và section GIẢ (gói định kỳ chèn vào phản hồi), chỉ kiểm markup và vùng live.
 * hits = số lần route giả khớp; 0 thì phép kiểm "faked" trượt. BREAK=1: chạy đối chứng (cố ý làm hỏng); không bị bắt là TOOL.
 * Thoát 0 PASS (BREAK=1: đối chứng đều bị bắt) · 1 FAIL · 2 lỗi công cụ. QA_SHOTS=<thư mục> lưu ảnh. Dọn giỏ khi xong.
 */
const path = require('path');
const { default: AxeBuilder } = require('@axe-core/playwright');
const { openPreview, settle, check429, safeGoto, STORE } = require('./preview.cjs');

const argv = process.argv.slice(2);
const flag = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0];
const browserName = flag('browser', 'chromium');
const only = flag('only', '').split(',').filter(Boolean);
const BREAK = process.env.BREAK === '1';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PLACES = {
  drawer: { name: 'drawer', url: '/', scope: '#CartDrawer-Dialog', dialog: '#CartDrawer-LineEdit', live: /#CartDrawer-Live/ },
  page: { name: 'page', url: '/cart?view=qa-cart-tools', scope: '[data-cart-content]', dialog: '#CartPage-LineEdit', live: /data-cart-live/ },
};
const places = flag('place', '') ? [PLACES[flag('place')]] : Object.values(PLACES);
// qa-ten-sizes; every size of Black is available
const TEN = 68574720033064; // Chocolate / XS
const FIRST_SIZE = 68574720000296; // Chocolate / XXS
const SOLD_OUT = 68574720098600; // Chocolate / M
const BLACK_M = 68574720426280;
const FEW = 68910976041256; // qa-stock-states S
const PLAN = 990001;
const ADD = /\/cart\/add\.js(\?|$)/;
const CHANGE = /\/cart\/change\.js(\?|$)/;
const CART = /\/cart\.js(\?|$)/;
const SECTIONS = /[?&]sections=/;
const SECTION = /[?&]section_id=cart-line-edit(&|$)/;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failed = 0;
let toolErrors = 0;
const report = (label, checks, data, control) => {
  const wrong = Object.keys(checks).filter((name) => !checks[name]);
  if (control) {
    const isCaught = control.every((name) => wrong.includes(name));
    if (!isCaught) toolErrors += 1;
    console.log(`${isCaught ? 'CAUGHT' : 'TOOL not caught'} ${mode} ${label} wanted=${control} wrong=${wrong} ${JSON.stringify(data)}`);
    return;
  }
  if (wrong.length) failed += 1;
  console.log(`${wrong.length ? 'FAIL' : 'PASS'} ${mode} ${browserName} ${label} wrong=${JSON.stringify(wrong)} checks=${Object.keys(checks).length} ${JSON.stringify(data)}`);
};

/* --- runs in the page --- */
const installHelpers = () => {
  const LIVE = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"], output';
  const nameOf = (el) => (el.id ? '#' + el.id.slice(0, 60) : el.localName + (Array.from(el.attributes).filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}]`)[0] || '.' + (el.classList[0] || '')));
  const topModal = () => Array.from(document.querySelectorAll('dialog:modal')).pop();
  const hiddenBy = (region) => {
    const modal = topModal();
    const reasons = [];
    if (!region.isConnected) reasons.push('removed');
    if (region.closest('dialog:not([open])')) reasons.push('closed dialog');
    if (!region.checkVisibility({ visibilityProperty: true })) reasons.push('not rendered');
    if (modal && !modal.contains(region)) reasons.push('inert behind ' + modal.id);
    if (region.closest('[inert]')) reasons.push('inert');
    if (region.closest('[aria-hidden="true"]')) reasons.push('aria-hidden');
    if (region.closest('[aria-busy="true"]')) reasons.push('busy ' + nameOf(region.closest('[aria-busy="true"]')));
    return reasons;
  };
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (color) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return canvas.getImageData(0, 0, 1, 1).data; };
  const luminance = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const backOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] === 255) return c; } return [255, 255, 255, 255]; };
  const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
  const tenth = (n) => Math.round(n * 10) / 10;
  // what a person sees of a control: the label for a visually hidden radio
  const faceOf = (el) => (el.matches('input[type=radio]') && el.labels?.[0]) || el;
  const clipOf = (el) => {
    const box = { top: 0, left: 0, right: document.documentElement.clientWidth, bottom: innerHeight };
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const r = n.getBoundingClientRect();
      box.top = Math.max(box.top, r.top); box.left = Math.max(box.left, r.left); box.right = Math.min(box.right, r.right); box.bottom = Math.min(box.bottom, r.bottom);
    }
    return box;
  };
  const seat = (el) => {
    const face = faceOf(el);
    const r = face.getBoundingClientRect();
    const c = clipOf(face);
    let hits = 0; let cover = '';
    for (const [x, y] of [[0.5, 0.5], [0.15, 0.2], [0.85, 0.2], [0.15, 0.8], [0.85, 0.8]]) {
      const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
      if (hit && (face.contains(hit) || el === hit)) hits += 1; else cover = hit ? nameOf(hit) : 'outside';
    }
    return { size: [tenth(r.width), tenth(r.height)], whole: r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.left >= c.left - 1 && r.right <= c.right + 1, hits, cover };
  };
  const looks = (el) => [el, faceOf(el), el.nextElementSibling, el.parentElement].filter(Boolean).flatMap((n) => [null, '::before', '::after'].map((pseudo) => {
    const s = getComputedStyle(n, pseudo);
    const isDrawn = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 && rgba(s.outlineColor)[3] > 0;
    return { outline: isDrawn ? `${s.outlineStyle} ${s.outlineWidth}` : '', color: isDrawn ? s.outlineColor : '', shadow: s.boxShadow, back: n };
  }));
  const calm = () => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)), new Promise((r) => setTimeout(r, 700))]);
  const ring = async (el) => {
    const on = looks(el);
    el.blur(); await calm();
    const off = looks(el);
    el.focus({ preventScroll: true, focusVisible: true }); await calm();
    const at = on.findIndex((look, i) => (look.outline && look.outline !== off[i].outline) || look.shadow !== off[i].shadow);
    if (at < 0) return null;
    const { outline, color, back, shadow } = on[at];
    return outline ? { outline, contrast: ratio(rgba(color), backOf(back.parentElement)) } : { shadow };
  };
  window.qa = {
    nameOf, seat, rgba, backOf, ratio,
    async stop(dialog) {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return { name: 'BODY' };
      return {
        name: nameOf(el), text: (el.getAttribute('aria-label') || faceOf(el).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50),
        isIn: !!el.closest(dialog), key: el.closest('[data-key]')?.dataset.key || '', ...seat(el), ring: await ring(el),
      };
    },
    // where the browser scrolled to (the hidden radio) against where the ring is (its label)
    place(dialog) {
      const el = document.activeElement;
      const box = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
      const body = document.querySelector(dialog + ' .sn-cart-sheet__body');
      return { radio: box(el), label: box(faceOf(el)), body: box(body), scroll: [Math.round(body.scrollTop), body.scrollHeight - body.clientHeight] };
    },
    contrast(selector) {
      const el = document.querySelector(selector);
      if (!el || !el.checkVisibility() || !el.textContent.trim()) return null;
      const s = getComputedStyle(el);
      let opacity = 1;
      for (let n = el; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
      return { text: el.textContent.trim().slice(0, 40), ratio: ratio(rgba(s.color), backOf(el)), size: s.fontSize, opacity };
    },
    // horizontal overflow and text that some box cuts, in root
    layout(root) {
      const wide = []; const cut = [];
      const width = document.documentElement.clientWidth;
      const isSkipped = (el) => el.closest('.visually-hidden, [hidden], template, style, script') || !el.checkVisibility();
      for (const el of [root, ...root.querySelectorAll('*')]) {
        if (isSkipped(el) || el.matches('input[type=radio]')) continue;
        const style = getComputedStyle(el); const r = el.getBoundingClientRect();
        if (el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1 && style.overflowX !== 'visible' && el.localName !== 'input') wide.push(`${nameOf(el)} ${el.scrollWidth}>${el.clientWidth}`);
        else if (r.width > 1 && (r.right > width + 1 || r.left < -1)) wide.push(`${nameOf(el)} ${Math.round(r.left)}..${Math.round(r.right)}`);
      }
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!node.data.trim() || isSkipped(el)) continue;
        const range = document.createRange(); range.selectNodeContents(node);
        const rects = Array.from(range.getClientRects());
        for (let n = el; n && root.contains(n); n = n.parentElement) {
          const s = getComputedStyle(n); const b = n.getBoundingClientRect();
          const isButton = n.matches('button, label');
          const clipX = isButton || /hidden|clip/.test(s.overflowX); const clipY = isButton || /hidden|clip/.test(s.overflowY);
          // half of the line spacing may stick out of a tight box without any glyph being cut
          const slack = Math.max(2, (rects[0]?.height || 0) * 0.2);
          if (n !== root && rects.some((r) => (clipX && (r.right > b.right + 1.5 || r.left < b.left - 1.5)) || (clipY && (r.bottom > b.bottom + slack || r.top < b.top - slack)))) { cut.push(`${node.data.trim().slice(0, 30)} by ${nameOf(n)}`); break; }
        }
      }
      return { wide: wide.slice(0, 6), cut: cut.slice(0, 6), page: [document.documentElement.scrollWidth, width] };
    },
    watch() {
      window.qaLive = [];
      window.qaObserver?.disconnect();
      window.qaObserver = new MutationObserver((records) => {
        const seen = new Set();
        for (const record of records) {
          if (record.type === 'childList' && !record.addedNodes.length) continue;
          const nodes = [record.target.nodeType === 1 ? record.target : record.target.parentElement];
          record.addedNodes.forEach((n) => { if (n.nodeType === 1) nodes.push(...(n.matches(LIVE) ? [n] : []), ...n.querySelectorAll(LIVE)); });
          for (const node of nodes) {
            const region = node?.closest(LIVE);
            const text = region?.textContent.replace(/\s+/g, ' ').trim();
            if (!text || seen.has(region)) continue;
            seen.add(region);
            const entry = { region: nameOf(region), text, blocked: hiddenBy(region) };
            window.qaLive.push(entry);
            setTimeout(() => { if (region.textContent.trim()) entry.blocked = [...new Set([...entry.blocked, ...hiddenBy(region)])]; }, 200);
          }
        }
      });
      window.qaObserver.observe(document.body, { childList: true, characterData: true, subtree: true });
    },
  };
};

/* --- one browser page --- */
const createKit = (page) => {
  const api = async (url, body) => {
    const out = await page.evaluate(async ({ url, body }) => {
      const res = await fetch('/' + url, { method: body ? 'POST' : 'GET', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      return { status: res.status, data: res.ok ? await res.json() : null };
    }, { url, body });
    check429(out.status, STORE + '/' + url);
    if (!out.data) throw new Error(url + ' ' + out.status);
    return out.data;
  };
  const fake = async (pattern, run) => {
    const seen = { hits: 0 };
    await page.route(pattern, (route) => { seen.hits += 1; return run(route, seen.hits); });
    return seen;
  };
  const until = (test, arg, timeout = 12000) => page.waitForFunction(test, arg, { timeout }).then(() => true, () => false);
  const need = async (what, promise) => { if (!(await promise)) throw new Error('không tới được: ' + what); };
  const loadedTest = (dialog) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    return !root.dataset.state && !root.querySelector('[aria-busy]') && !!root.querySelector('[data-line-edit-product]');
  };
  const stateTest = ({ dialog, state }) => document.querySelector(dialog + ' [data-cart-tool-src]').dataset.state === state;
  const kit = {
    page, api, fake, until, need,
    async seed(place, { zoom = 1 } = {}) {
      await safeGoto(page, STORE + '/cart.js'); // ends the page before: a save held by a fake route would go on and change the new cart
      await api('cart/clear.js', {});
      await api('cart/add.js', { items: [{ id: FEW, quantity: 1 }, { id: TEN, quantity: 2 }] });
      const { items } = await api('cart.js');
      kit.key = items.find((item) => item.variant_id === TEN).key;
      kit.place = place;
      await safeGoto(page, STORE + place.url, { waitUntil: 'load' });
      if (zoom > 1) await page.evaluate((zoom) => { const root = document.documentElement; root.style.fontSize = parseFloat(getComputedStyle(root).fontSize) * zoom + 'px'; }, zoom);
      await page.evaluate(installHelpers);
      if (place.name === 'drawer') await page.waitForFunction(() => customElements.get('cart-drawer'));
    },
    /** Only keys, except that focus starts on the cart link of the header. */
    async openCart() {
      if (kit.place.name === 'drawer') {
        await page.locator('[data-cart-drawer-trigger]').filter({ visible: true }).first().focus();
        await page.keyboard.press('Enter');
        await page.waitForSelector(kit.place.scope + '[open]');
      }
      await settle(page, 'body', { extra: 400 });
    },
    pencil: () => page.locator(`${kit.place.scope} [data-key="${kit.key}"] [data-line-edit]`),
    async openSheet() {
      await kit.pencil().focus();
      await page.keyboard.press('Enter');
      await kit.need('bảng mở', until((dialog) => document.querySelector(dialog).open, kit.place.dialog));
    },
    waitLoaded: () => kit.need('đã tải', until(loadedTest, kit.place.dialog)),
    waitState: (state) => kit.need(state, until(stateTest, { dialog: kit.place.dialog, state })),
    waitClosed: () => kit.need('bảng đóng', until((dialog) => !document.querySelector(dialog).open, kit.place.dialog)),
    async pick(variantId) {
      for (let i = 0; i < 12; i += 1) {
        const at = await page.evaluate((dialog) => Number(document.querySelector(dialog + ' [data-line-edit-product]').dataset.variantId), kit.place.dialog);
        if (at === variantId) return;
        await kit.arrow();
      }
      throw new Error('mũi tên không tới được biến thể ' + variantId);
    },
    /** One arrow key in an option group (0 color, 1 size); waits for the new options. */
    async arrow(key = 'ArrowRight', group = 1) {
      await page.evaluate((dialog) => { window.qaOld = document.querySelector(dialog + ' [data-line-edit-product]'); }, kit.place.dialog);
      await page.locator(kit.place.dialog + ' fieldset').nth(group).locator('input:checked').focus();
      await page.keyboard.press(key);
      await kit.need('tùy chọn mới', until(() => !window.qaOld.isConnected));
      await kit.waitLoaded();
    },
    async save() {
      await page.locator(kit.place.dialog + ' [data-line-edit-save]').focus();
      await page.keyboard.press('Enter');
    },
    live: async (wait = 700) => { await sleep(wait); return page.evaluate(() => window.qaLive.splice(0)); },
    stop: () => page.evaluate((dialog) => window.qa.stop(dialog), kit.place.dialog),
    async cutCart() { return [await fake(CART, (route) => route.abort()), await fake(SECTIONS, (route) => route.abort())]; },
    async fakePlan({ isRequired }) {
      const section = await fake(SECTION, async (route) => {
        const response = await route.fetch();
        const html = await response.text();
        const isOld = html.includes(`data-variant-id="${TEN}"`);
        const body = isRequired ? html.replace('data-requires-plan="false"', 'data-requires-plan="true"') : html.replace('data-selling-plans=""', `data-selling-plans="${isOld ? PLAN : ''}"`);
        return route.fulfill({ response, body });
      });
      if (isRequired) return [section];
      const cart = await fake(CART, async (route) => {
        const response = await route.fetch();
        const json = await response.json();
        json.items.forEach((item) => { if (item.variant_id === TEN) item.selling_plan_allocation = { selling_plan: { id: PLAN } }; });
        return route.fulfill({ response, json });
      });
      return [section, cart];
    },
  };
  return kit;
};

/* --- the states of the dialog; each returns its fake routes --- */
const change = async (kit) => { await kit.openSheet(); await kit.waitLoaded(); await kit.arrow(); };
const failAdd = (kit) => kit.fake(ADD, (route) => route.abort());
const failRemoval = (kit) => kit.fake(CHANGE, (route) => (JSON.parse(route.request().postData()).quantity === 0 ? route.fulfill({ status: 500, json: {} }) : route.fallback()));
const loseAdd = (kit) => kit.fake(ADD, async (route) => { await route.fetch(); await kit.cutCart(); return route.abort(); });
const hold = (pattern) => (kit) => kit.fake(pattern, async (route) => { await sleep(25000); return route.abort().catch(() => {}); });
const saveInto = (fakeIt, state) => async (kit) => { const seen = await fakeIt(kit); await change(kit); await kit.save(); await kit.waitState(state); return [seen]; };
const STATES = {
  closed: async () => [],
  loading: async (kit) => { const seen = await hold(SECTION)(kit); await kit.openSheet(); await kit.waitState('loading'); return [seen]; },
  loaded: async (kit) => { await kit.openSheet(); await kit.waitLoaded(); return []; },
  soldout: async (kit) => { await kit.openSheet(); await kit.waitLoaded(); await kit.pick(SOLD_OUT); return []; },
  // the size stays, the new color does not have it
  'color-soldout': async (kit) => { await kit.openSheet(); await kit.waitLoaded(); await kit.arrow('ArrowRight', 0); await kit.pick(BLACK_M); await kit.arrow('ArrowRight', 0); return []; },
  saving: saveInto(hold(ADD), 'loading'),
  'load-error': async (kit) => { const seen = await kit.fake(SECTION, (route) => route.abort()); await kit.openSheet(); await kit.waitState('error'); return [seen]; },
  'save-error': saveInto(failAdd, 'error'),
  both: saveInto(failRemoval, 'both'),
  unknown: saveInto(loseAdd, 'unknown'),
  'plan-note': async (kit) => { const seen = await kit.fakePlan({}); await change(kit); return seen; },
  'plan-required': async (kit) => { const seen = await kit.fakePlan({ isRequired: true }); await change(kit); return seen; },
};
const hitsOf = (seen) => seen.map(({ hits }) => hits);
const shoot = async (page, name) => { if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, name + '.png') }); };

/* --- a1 --- */
const audit = async (page, scope) => {
  const run = (builder) => builder.include(scope).analyze();
  const result = await run(new AxeBuilder({ page }).withTags(TAGS));
  const violations = []; const artifacts = [];
  for (const rule of result.violations) {
    for (const node of rule.nodes) {
      const [selector] = node.target;
      await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), selector);
      await settle(page);
      const again = await run(new AxeBuilder({ page }).withRules([rule.id]));
      const isStill = again.violations.some((v) => v.nodes.some((n) => n.target[0] === selector));
      (isStill ? violations : artifacts).push({ rule: rule.id, impact: rule.impact, selector, html: node.html.slice(0, 140), why: node.failureSummary.replace(/\s+/g, ' ').slice(0, 200) });
    }
  }
  const incomplete = result.incomplete.flatMap((rule) => rule.nodes.map((node) => `${rule.id} ${node.target[0]}: ${(node.any[0]?.message || '').slice(0, 80)}`));
  return { violations, artifacts, incomplete, passes: result.passes.length };
};
const breakLook = async (page, dialog) => {
  await page.addStyleTag({ content: `${dialog} [data-cart-tool-error] { color: #999 !important }` });
  await page.evaluate((dialog) => document.querySelector(dialog + ' [command="close"]').removeAttribute('aria-label'), dialog);
};
const runA1 = async (kit, place, width) => {
  for (const [name, reach] of Object.entries(BREAK ? { 'save-error': STATES['save-error'] } : STATES)) {
    await guarded(kit, `${place.name} ${width} ${name}`, async (label) => {
      await kit.seed(place);
      await kit.openCart();
      const seen = await reach(kit);
      await settle(kit.page, 'body', { extra: 300 });
      const { dialog } = place;
      if (BREAK) await breakLook(kit.page, dialog);
      const { violations, artifacts, incomplete, passes } = await audit(kit.page, name === 'closed' ? place.scope + ' [data-key]' : dialog);
      const isOpen = await kit.page.evaluate((dialog) => document.querySelector(dialog).open, dialog);
      const contrast = await kit.page.evaluate((dialog) => Object.fromEntries(Object.entries({ error: '[data-cart-tool-error]', status: '[data-line-edit-status]', save: '[data-line-edit-save]', planNote: '[data-cart-tool-src]:has([data-plan-lost]) [data-line-edit-status]' })
        .map(([key, selector]) => [key, window.qa.contrast(dialog + ' ' + selector)]).filter(([, value]) => value)), dialog);
      const pencil = name === 'closed' && await kit.page.evaluate(({ scope, key }) => {
        const el = document.querySelector(`${scope} [data-key="${key}"] [data-line-edit]`);
        el.scrollIntoView({ block: 'center' });
        return { name: el.getAttribute('aria-label'), popup: el.getAttribute('aria-haspopup'), icon: window.qa.ratio(window.qa.rgba(getComputedStyle(el).color), window.qa.backOf(el)), ...window.qa.seat(el) };
      }, { scope: place.scope, key: kit.key });
      await shoot(kit.page, `a1-${place.name}-${width}-${name}`);
      report(label, {
        axe: !violations.length, faked: seen.every(({ hits }) => hits > 0), measured: passes > 5 && isOpen === (name !== 'closed'), text: Object.values(contrast).every(({ ratio, opacity }) => ratio >= 4.5 && opacity === 1),
        ...(/error|both|unknown/.test(name) ? { errorShown: !!contrast.error } : {}), ...(name === 'plan-note' ? { noteShown: !!contrast.planNote } : {}), ...(name === 'plan-required' ? { noteShown: !!contrast.status } : {}),
      }, { violations, artifacts, incomplete, passes, contrast, ...(pencil ? { pencil } : {}), hits: hitsOf(seen) }, BREAK && ['axe', 'text']);
    });
  }
};

/* --- a2 --- */
const good = (writes, want) => writes.length === want.length && want.every(([region, text], i) => region.test(writes[i].region) && text.test(writes[i].text) && !writes[i].blocked.length);
const STATUS = /line-edit-status/; const ALERT = /cart-tool-error/;
const LOADING = [STATUS, /^Loading options/]; const SAVING = [STATUS, /^Saving/];
const RESULTS = {
  'load-error': [ALERT, /^Couldn't load/], 'save-error': [ALERT, /^Couldn't save/], both: [ALERT, /Your cart has both/], unknown: [ALERT, /^We couldn't confirm/],
  'plan-required': [STATUS, /only sold with a subscription/], 'plan-note': [/./, /one-time purchase/], soldout: [/./, /sold out/i], 'color-soldout': [/./, /sold out/i],
};
const tabRound = async (kit, key, max = 14) => {
  const stops = [];
  for (let i = 0; i < max; i += 1) {
    await kit.page.keyboard.press(key);
    await settle(kit.page, 'body', { extra: 60 });
    stops.push(await kit.stop());
  }
  return stops;
};
const badStops = (stops) => stops.filter((stop) => stop.name !== 'BODY' && (!stop.ring || (stop.ring.contrast || 3) < 3 || stop.hits < 5 || !stop.whole));
const tabUntil = async (kit, test, max = 40) => {
  const stops = [];
  for (let i = 0; i < max; i += 1) {
    await kit.page.keyboard.press('Tab');
    await settle(kit.page, 'body', { extra: 60 });
    stops.push(await kit.stop());
    if (test(stops[stops.length - 1])) return stops;
  }
  throw new Error('Tab không tới được đích: ' + stops.map((stop) => stop.name).join(' '));
};
const isPencil = (key) => (stop) => stop.name === 'button[data-line-edit]' && stop.key === key;
const keyboardCase = async (kit, place, label) => {
  const { page } = kit;
  await kit.openCart();
  if (BREAK) await page.addStyleTag({ content: '*, *::before, *::after { outline: none !important; box-shadow: none !important }' });
  if (place.name === 'page') await page.locator(place.scope + ' a').first().focus();
  await page.evaluate(() => window.qa.watch());
  const toPencil = await tabUntil(kit, isPencil(kit.key));
  await kit.live(0);
  await page.keyboard.press('Enter');
  await kit.waitLoaded(); await settle(page, 'body', { extra: 300 });
  const opened = await kit.stop();
  const saidOpen = await kit.live();
  const forward = await tabRound(kit, 'Tab');
  const backward = await tabRound(kit, 'Shift+Tab');
  const all = [...forward, ...backward];
  const uniq = Object.values(Object.fromEntries([opened, ...all].filter(({ name }) => name !== 'BODY').map((stop) => [stop.name, stop])));
  if (BREAK) { report(label + ' no-outline', { focusSeen: !badStops(uniq).length }, { stops: uniq.length }, ['focusSeen']); return; }
  // to the size group with Tab, then one arrow
  await tabUntil(kit, (stop) => stop.name.startsWith('#CartLineEdit-') && /XS/.test(stop.text));
  await page.evaluate((dialog) => { window.qaOld = document.querySelector(dialog + ' [data-line-edit-product]'); }, place.dialog);
  await kit.live(0);
  await page.keyboard.press('ArrowRight');
  await kit.need('cỡ mới', kit.until(() => !window.qaOld.isConnected));
  await kit.waitLoaded(); await settle(page, 'body', { extra: 200 });
  const arrowed = await kit.stop();
  const saidArrow = await kit.live();
  const toSave = await tabUntil(kit, (stop) => /-Save$/.test(stop.name));
  const wanted = await page.evaluate((dialog) => document.querySelector(dialog + ' [data-line-edit-product]').dataset.variantId, place.dialog);
  await page.keyboard.press('Enter');
  await kit.waitClosed();
  await kit.need('dòng mới', kit.until(({ scope, wanted }) => !!document.querySelector(`${scope} [data-key^="${wanted}:"]`), { scope: place.scope, wanted }));
  await settle(page, 'body', { extra: 600 });
  const saved = await kit.stop();
  const saidSaved = await kit.live(1200);
  const { items } = await kit.api('cart.js');
  // again with the new line, Esc twice
  await page.keyboard.press('Enter');
  await kit.waitLoaded(); await settle(page, 'body', { extra: 200 });
  await kit.live();
  await page.keyboard.press('Escape');
  await kit.waitClosed(); await settle(page, 'body', { extra: 500 });
  const escaped = await kit.stop();
  const isCartOpen = await page.evaluate((scope) => document.querySelector(scope).open !== false, place.scope);
  let last = null;
  if (place.name === 'drawer') {
    await page.keyboard.press('Escape');
    await settle(page, 'body', { extra: 600 });
    last = await page.evaluate((scope) => ({ isClosed: !document.querySelector(scope).open, onTrigger: !!document.activeElement.closest('[data-cart-drawer-trigger]') }), place.scope);
  }
  const isNew = (stop) => stop.name === 'button[data-line-edit]' && stop.key.startsWith(wanted + ':');
  const shown = [...toPencil.slice(-1), ...uniq];
  report(label, {
    opensOnOption: opened.name.startsWith('#CartLineEdit-') && opened.isIn, staysIn: all.every((stop) => stop.name === 'BODY' || stop.isIn), allStops: uniq.filter((stop) => !stop.name.endsWith('-LineEdit')).length === 4,
    focusSeen: !badStops([...shown, arrowed, saved, escaped]).length, arrowKeepsFocus: arrowed.isIn && arrowed.name !== opened.name && !/XS/.test(arrowed.text), targets24: shown.every(({ size }) => Math.min(...size) >= 24),
    cartSaved: items.some((item) => String(item.variant_id) === wanted && item.quantity === 2) && !items.some((item) => item.variant_id === TEN), focusOnPencil: isNew(saved), escBack: isNew(escaped) && isCartOpen, ...(last ? { escCloses: last.isClosed && last.onTrigger } : {}),
    saidOpen: good(saidOpen, [LOADING]), saidArrow: good(saidArrow, [LOADING]), saidSaved: good(saidSaved, [SAVING, [place.live, /^Options updated$/]]),
  }, {
    sizes: Object.fromEntries(shown.map((stop) => [stop.name, stop.size.join('x')])), rings: shown.map((stop) => stop.ring && `${stop.ring.outline || 'shadow'} ${stop.ring.contrast || ''}`),
    bad: badStops([...shown, arrowed, saved, escaped]), order: forward.map(({ name }) => name.replace(/CartLineEdit-\d+/, '~')), body: all.filter(({ name }) => name === 'BODY').length, outside: all.filter((s) => s.name !== 'BODY' && !s.isIn).map((s) => s.name),
    toSave: toSave.length, opened: opened.name, arrowed: arrowed.text, saved: [saved.name, saved.key], saidOpen, saidArrow, saidSaved, last,
  });
};
/** One result: the live writes of its last step. */
const liveCase = async (kit, place, label, name) => {
  await kit.openCart();
  await kit.page.evaluate(() => window.qa.watch());
  const seen = await STATES[name](kit);
  await settle(kit.page, 'body', { extra: 500 });
  const writes = await kit.live();
  const [region, text] = RESULTS[name];
  const from = writes.map((write) => LOADING[1].test(write.text)).lastIndexOf(true); // the state may also have been told at an earlier step
  const mine = writes.slice(from).filter((write) => text.test(write.text));
  const now = await kit.page.evaluate((dialog) => {
    const root = document.querySelector(dialog + ' [data-cart-tool-src]');
    const save = root.querySelector('[data-line-edit-save]');
    return { save: save && [save.textContent.trim(), save.disabled], note: root.querySelector('[data-line-edit-status]').textContent };
  }, place.dialog);
  const focus = await kit.stop();
  await kit.page.keyboard.press('Escape');
  await kit.waitClosed(); await sleep(500);
  const afterClose = await kit.live();
  report(label, { faked: seen.every(({ hits }) => hits > 0), once: mine.length === 1, region: mine.every((write) => region.test(write.region)), exposed: mine.every((write) => !write.blocked.length), othersExposed: writes.every((write) => !write.blocked.length), focusIn: focus.isIn && focus.hits === 5 },
    { writes, afterClose, now, focus: focus.name, focusText: focus.text, hits: hitsOf(seen) });
};
const lineErrors = (kit) => kit.page.evaluate((scope) => Array.from(document.querySelectorAll(scope + ' [data-key] [role=alert]'), (node) => node.textContent.trim()).filter(Boolean), kit.place.scope);
// the cart closed while add.js is on its way
const closedSaving = (isError) => async (kit, place, label) => {
  const { page } = kit;
  await kit.openCart();
  await page.evaluate(() => window.qa.watch());
  const seen = await kit.fake(ADD, async (route) => { await sleep(2500); return isError ? route.fulfill({ status: 422, json: { status: 422, description: 'QA: no stock left' } }) : route.fallback(); });
  await change(kit); await kit.live(); await kit.save(); await kit.waitState('loading');
  await page.keyboard.press('Escape'); await kit.waitClosed();
  if (place.name === 'drawer') { await page.keyboard.press('Escape'); await kit.need('ngăn đóng', kit.until((scope) => !document.querySelector(scope).open, place.scope)); }
  await sleep(6000);
  const writes = await kit.live();
  const results = writes.filter((write) => /Options updated|no stock left/.test(write.text));
  report(label, { faked: seen.hits > 0, once: results.length === 1, exposed: results.every((write) => !write.blocked.length) }, { writes, lineErrors: await lineErrors(kit), hits: seen.hits });
};
// saved, but the answer has no sections and the redraw fails
const redrawFail = async (kit, place, label) => {
  await kit.openCart();
  await kit.page.evaluate(() => window.qa.watch());
  const stripped = await kit.fake(CHANGE, async (route) => { const response = await route.fetch(); const json = await response.json(); delete json.sections; return route.fulfill({ response, json }); });
  const cut = await kit.fake(SECTIONS, (route) => route.abort());
  await change(kit); await kit.live(); await kit.save(); await kit.waitClosed();
  await sleep(3000);
  const writes = await kit.live();
  const errors = await lineErrors(kit);
  report(label, { faked: stripped.hits > 0 && cut.hits > 0, oneStory: errors.length === 1 && /couldn't be refreshed/.test(JSON.stringify(errors)) && !writes.some((write) => /^Options updated$/.test(write.text.trim())) }, { writes, lineErrors: errors, focus: (await kit.stop()).name, hits: [stripped.hits, cut.hits] });
};
const breakBusy = async (kit, place, label) => { // the defect of T03a: aria-busy around the status line
  const seen = await kit.fake(/\/cart-line-edit\.js(\?|$)/, async (route) => {
    const response = await route.fetch();
    const code = (await response.text()).replaceAll("content.setAttribute('aria-busy'", "root.setAttribute('aria-busy'").replaceAll("content.removeAttribute('aria-busy'", "root.removeAttribute('aria-busy'");
    return route.fulfill({ response, body: code });
  });
  await kit.openCart();
  await kit.page.evaluate(() => window.qa.watch());
  await kit.openSheet(); await kit.waitLoaded();
  const writes = await kit.live();
  if (!seen.hits || !writes.length) throw new Error('đối chứng không chạy');
  report(label, { exposed: good(writes, [LOADING]) }, { writes, hits: seen.hits }, ['exposed']);
};
const runA2 = async (kit, place) => {
  const cases = BREAK ? { kb: keyboardCase, busy: breakBusy } : {
    kb: keyboardCase, ...Object.fromEntries(Object.keys(RESULTS).map((name) => [name, liveCase])),
    'closed-saving-ok': closedSaving(false), 'closed-saving-error': closedSaving(true), 'redraw-fail': redrawFail,
  };
  for (const [name, run] of Object.entries(cases)) await guarded(kit, `${place.name} ${name}`, async (label) => { await kit.seed(place); await run(kit, place, label, name); });
};

/* --- a3 --- */
const SIZES = [
  { name: '320x640', viewport: { width: 320, height: 640 } },
  { name: '375x667', viewport: { width: 375, height: 667 } },
  { name: '375-text200', viewport: { width: 375, height: 667 }, zoom: 2 },
  { name: '320-spacing', viewport: { width: 320, height: 640 }, css: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important } p { margin-block-end: 2em !important }' },
];
const BREAK_LAYOUT = (dialog) => `${dialog} [data-line-edit-save] { min-width: 500px !important } ${dialog} fieldset label { height: 6px !important; min-height: 0 !important; padding: 0 !important }`;
const measurePanel = (page, dialog) => page.evaluate((dialog) => {
  const root = document.querySelector(dialog);
  const layout = window.qa.layout(root);
  const controls = Array.from(root.querySelectorAll('[command="close"], fieldset input, [data-line-edit-save]')).filter((el) => (el.labels?.[0] || el).checkVisibility());
  const unreached = [];
  for (const el of controls) {
    (el.matches('input') ? el.labels[0] : el).scrollIntoView({ block: 'center' });
    const at = window.qa.seat(el);
    if (!at.whole || at.hits < 5) unreached.push({ name: window.qa.nameOf(el), ...at });
  }
  const body = root.querySelector('.sn-cart-sheet__body');
  body.scrollTop = 0;
  return { ...layout, controls: controls.length, unreached, body: `${body.clientHeight}/${body.scrollHeight}`, errorHeight: Math.round(root.querySelector('[data-cart-tool-error]').getBoundingClientRect().height), sheet: Math.round(root.getBoundingClientRect().height) };
}, dialog);
/** From the first size one arrow back over the edge: the last size. */
const measureFar = async (kit, place) => {
  await kit.pick(FIRST_SIZE); await kit.arrow('ArrowLeft'); await settle(kit.page, 'body', { extra: 200 });
  return { ...await kit.stop(), place: await kit.page.evaluate((dialog) => window.qa.place(dialog), place.dialog) };
};
const reflowCase = async (kit, place, size, name, label) => {
  const { page } = kit;
  await kit.seed(place, size);
  if (size.css) await page.addStyleTag({ content: size.css });
  await kit.openCart();
  const line = await page.evaluate(({ scope, key }) => {
    const el = document.querySelector(`${scope} [data-key="${key}"]`);
    el.querySelector('[data-line-edit]').scrollIntoView({ block: 'center' });
    return { ...window.qa.layout(el), pencil: window.qa.seat(el.querySelector('[data-line-edit]')) };
  }, { scope: place.scope, key: kit.key });
  const seen = await STATES[name](kit);
  if (BREAK) await page.addStyleTag({ content: BREAK_LAYOUT(place.dialog) });
  await settle(page, 'body', { extra: 300 });
  await shoot(page, `a3-${place.name}-${size.name}-${name}`);
  const panel = await measurePanel(page, place.dialog);
  if (BREAK) { report(label, { panelFits: !panel.wide.length, textWhole: !panel.cut.length }, panel, ['panelFits', 'textWhole']); return; }
  const max = name === 'both' ? 3 : 8;
  const stops = [...await tabRound(kit, 'Tab', max), ...await tabRound(kit, 'Shift+Tab', max)].filter((stop) => stop.name !== 'BODY');
  const partial = stops.filter((stop) => !stop.whole || stop.hits < 5).map(({ name: at, whole, hits, cover, size: box }) => ({ at, whole, hits, cover, box }));
  const far = name === 'loaded' ? await measureFar(kit, place) : null;
  if (far) await shoot(page, `a3-${place.name}-${size.name}-far`);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.keyboard.press('Escape'); await kit.waitClosed(); await settle(page, 'body', { extra: 500 });
  const checkout = (await tabUntil(kit, (stop) => /checkout/i.test(stop.name + stop.text), 45)).pop();
  report(label, {
    faked: seen.every(({ hits }) => hits > 0), lineFits: !line.wide.length && !line.cut.length, pencilSeen: line.pencil.whole && line.pencil.hits === 5,
    panelFits: !panel.wide.length, textWhole: !panel.cut.length, reached: panel.controls >= (name === 'both' ? 1 : 12) && !panel.unreached.length,
    tabSeen: stops.length > 0 && stops.every((stop) => stop.hits > 0), ...(far ? { farOption: far.whole && far.hits === 5 } : {}), checkout: checkout.whole && checkout.hits === 5,
  }, { line, panel, partial, far: far && { text: far.text, hits: far.hits, ...far.place }, checkout: checkout.size, hits: hitsOf(seen) });
};
const runA3 = async (kit, place, size) => {
  for (const name of BREAK ? ['loaded'] : ['loaded', 'save-error', 'both']) await guarded(kit, `${place.name} ${size.name} ${name}`, (label) => reflowCase(kit, place, size, name, label));
};

/* --- run --- */
let blocked = null;
const guarded = async (kit, label, run) => {
  if (only.length && !only.some((part) => label.includes(part))) return;
  try {
    await run(label);
  } catch (error) {
    if (blocked || /BLOCKED_429|password/.test(error.message)) throw blocked || error;
    toolErrors += 1;
    await shoot(kit.page, 'tool-' + label.replace(/\W+/g, '-'));
    console.log(`TOOL ${mode} ${browserName} ${label}: ${error.message.split('\n').slice(0, 2).join(' / ')} ${(error.stack.match(/a11y\.cjs:\d+/g) || []).slice(0, 3)}`);
  }
  await kit.page.unrouteAll({ behavior: 'ignoreErrors' });
};
const withPage = async (viewport, run) => {
  const { browser, page } = await openPreview({ path: '/', browserName, viewport });
  page.setDefaultTimeout(15000);
  page.on('response', (res) => { if (res.url().startsWith(STORE) && res.status() === 429) { try { check429(429, res.url()); } catch (error) { blocked = error; } } });
  const kit = createKit(page);
  try {
    await run(kit);
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    if (!blocked) { await safeGoto(page, STORE + '/cart.js'); await kit.api('cart/clear.js', {}); }
    await browser.close();
  }
};
const main = async () => {
  if (!['a1', 'a2', 'a3'].includes(mode) || !places[0]) throw new Error('dùng: node qa/cart-line-edit-a11y.cjs a1|a2|a3 [--browser] [--place drawer|page] [--width] [--only]');
  const widths = flag('width', mode === 'a1' ? '375,1440' : '1440').split(',').map(Number);
  if (mode === 'a3') {
    const sizes = SIZES.filter(({ name }) => (BREAK ? name === '375x667' : !only.length || only.some((part) => part.includes(name) || !/\d/.test(part))));
    for (const size of sizes) await withPage(size.viewport, async (kit) => { for (const place of places) await runA3(kit, place, size); });
  } else {
    const run = mode === 'a1' ? runA1 : runA2;
    for (const width of BREAK ? widths.slice(0, 1) : widths) await withPage({ width, height: width < 768 ? 667 : 900 }, async (kit) => { for (const place of places) await run(kit, place, width); });
  }
  console.log(`done failed=${failed} toolErrors=${toolErrors}`);
  process.exit(toolErrors ? 2 : failed ? 1 : 0);
};
main().catch((error) => { console.error(error.message); process.exit(2); });
