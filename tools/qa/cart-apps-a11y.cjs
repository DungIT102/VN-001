/**
 * cart-apps-a11y.cjs — PRD-21a AC-T01-02-A1: a11y vùng ứng dụng giỏ (FD, FP) và trang chủ thử (FH).
 * Chạy (từ tools/), env như qa/cart-apps.cjs (QA_BASE, STORE_PASSWORD, QA_NO_POPUP=1, CART_VARIANT_IDS, MSYS_NO_PATHCONV=1):
 *   node qa/cart-apps-a11y.cjs <axe|tab|checkout|table> [--width 1440,320] [--out file.json]
 *   axe       axe FD (2 dòng, trống), FP main, FH main, đối chiếu /cart?view=qa-cart-tools; đo lại node bị báo ở giữa viewport
 *   tab       FD bàn phím Tab/Shift+Tab: thứ tự, vùng, focus có bị che (2.4.11), outline
 *   checkout  FD: rect nút Checkout + elementFromPoint ở scrollTop 0 và cuộn hết
 *   table     chèn bảng 700 px (DOM, sau khi tải) vào custom-liquid ở FH/FP/FD 320: cuộn ngang, scrollable-region-focusable
 * Cao viewport: 320 -> 640, còn lại 900. Thoát 0 PASS, 1 FAIL, 2 lỗi đo. Tự dọn giỏ.
 */
const fs = require('fs');
const { default: AxeBuilder } = require('@axe-core/playwright');
const { openPreview, settle, STORE, safeGoto, check429 } = require('./preview.cjs');
const { openDrawerWithApps, FP_PATH } = require('./cart-apps.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const FH_PATH = '/?view=qa-apps';
const TOOLS_PATH = '/cart?view=qa-cart-tools';
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf('--' + name); return i < 0 ? fallback : argv.splice(i, 2)[1]; };
const widths = option('width', '1440,320').split(',').map(Number);
const outFile = option('out', null);
const mode = argv[0];
const result = [];
let failed = 0;
const say = (ok, name, data) => {
  if (ok === false) failed += 1;
  result.push({ ok, name, data });
  console.log((ok === null ? 'INFO ' : ok ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(data));
};

const cartCall = async (page, url) => {
  const status = await page.evaluate((u) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.status), url);
  check429(status, STORE + url);
};
const freshCart = async (page, lines) => {
  await cartCall(page, '/cart/clear.js');
  if (lines) await seedCart(page, { lines });
};
const openFD = async (page) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await openDrawerWithApps(page);
  await page.waitForTimeout(800);
  await settle(page);
};
const go = async (page, path) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await safeGoto(page, STORE + path, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await settle(page);
};

async function axe(page, scope, label) {
  const run = () => new AxeBuilder({ page }).include(scope).withTags(TAGS).analyze();
  const first = await run();
  const found = [];
  for (const v of first.violations) {
    for (const node of v.nodes) {
      const selector = node.target[node.target.length - 1];
      // rest position (CLAUDE.md 13): centre the reported node itself, then scan again
      const fixture = await page.evaluate((s) => {
        const el = document.querySelector(s);
        if (!el) return false;
        el.scrollIntoView({ block: 'center' });
        return Boolean(el.closest('[data-cart-apps] .b-custom-liquid > *, .s-custom-liquid > *, .home__wrapper .b-custom-liquid > *'));
      }, selector);
      await settle(page);
      const again = (await run()).violations.find((x) => x.id === v.id);
      const stays = Boolean(again && again.nodes.some((n) => n.target.join(' ') === node.target.join(' ')));
      found.push({ id: v.id, impact: v.impact, target: selector, html: node.html.slice(0, 140), fixtureContent: fixture, atRest: stays, why: (node.failureSummary || '').slice(0, 220), related: [...node.any, ...node.all, ...node.none].flatMap((c) => c.relatedNodes || []).map((r) => r.target.join(' ')).slice(0, 3) });
    }
  }
  const counted = found.filter((f) => f.atRest && !f.fixtureContent);
  say(label.startsWith('control') ? null : !counted.length, 'axe ' + label, { passes: first.passes.length, incomplete: first.incomplete.map((i) => i.id + ':' + i.nodes.length), violations: found });
}

async function runAxe(page, width) {
  for (const lines of [2, 0]) {
    await freshCart(page, lines);
    await openFD(page);
    const state = await page.evaluate(() => ({ lines: document.querySelectorAll('cart-drawer [data-line]').length, apps: document.querySelectorAll('cart-drawer [data-cart-apps]').length, open: document.querySelector('cart-drawer dialog').open }));
    say(state.open && state.apps === 1, `FD-state ${width} lines=${lines}`, state);
    await axe(page, 'cart-drawer', `FD lines=${lines} ${width}`);
  }
  await freshCart(page, 2);
  await go(page, FP_PATH);
  await axe(page, 'main', `FP ${width}`);
  await go(page, TOOLS_PATH);
  await axe(page, 'main', `control-cart-tools ${width}`);
  await go(page, FH_PATH);
  await axe(page, 'main', `FH ${width}`);
}

const describeFocus = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return { key: 'body', zone: 'none' };
  const zone = el.closest('[data-cart-apps]') ? 'apps' : el.closest('[data-line]') ? 'line' + el.closest('[data-line]').dataset.line
    : el.closest('.overlay-dialog__footer, .cart-drawer__footer, [class*="footer"]') && el.closest('cart-drawer') ? 'footer'
    : el.closest('cart-drawer') ? 'drawer-other' : 'OUTSIDE';
  const r = el.getBoundingClientRect();
  // 2.4.11: sample a 5x5 grid inside the element and count points where it (or its label/content) is on top
  let hit = 0;
  let total = 0;
  let cover = null;
  for (let i = 0; i < 5; i += 1) for (let j = 0; j < 5; j += 1) {
    const x = r.left + 1 + ((r.width - 2) * i) / 4;
    const y = r.top + 1 + ((r.height - 2) * j) / 4;
    total += 1;
    const top = document.elementFromPoint(x, y);
    if (top && (top === el || el.contains(top) || (el.labels && [...el.labels].some((l) => l.contains(top))))) hit += 1;
    else if (top && !cover) cover = top.tagName.toLowerCase() + '.' + (top.className || '').toString().split(' ')[0];
  }
  const s = getComputedStyle(el);
  const name = (el.getAttribute('aria-label') || el.innerText || el.value || (el.labels && el.labels[0] && el.labels[0].innerText) || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const key = el.tagName.toLowerCase() + '.' + (el.className || '').toString().split(' ')[0] + ' "' + name + '"';
  return {
    key, zone, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], visible: hit + '/' + total, cover,
    outline: s.outlineStyle + ' ' + s.outlineWidth, shadow: s.boxShadow !== 'none'
  };
});

async function walk(page, key, max = 60) {
  const stops = [];
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press(key);
    await settle(page, 'cart-drawer');
    const stop = await describeFocus(page);
    if (stops.length && stop.key === stops[0].key && stop.zone === stops[0].zone) break;
    stops.push(stop);
  }
  return stops;
}

async function runTab(page, width) {
  await freshCart(page, 2);
  await openFD(page);
  const initial = await describeFocus(page);
  say(initial.zone !== 'OUTSIDE' && initial.zone !== 'none', `tab ${width} initial-focus`, initial);
  for (const key of ['Tab', 'Shift+Tab']) {
    const stops = await walk(page, key);
    stops.forEach((s, i) => console.log(`  ${key} ${i + 1} [${s.zone}] ${s.key} visible=${s.visible} rect=${s.rect} outline=${s.outline}${s.shadow ? ' +shadow' : ''}${s.cover ? ' cover=' + s.cover : ''}`));
    const zones = stops.map((s) => s.zone).filter((z, i, a) => z !== a[i - 1]);
    const hidden = stops.filter((s) => s.zone !== 'none' && s.visible.startsWith('0/'));
    const partial = stops.filter((s) => s.zone !== 'none' && !s.visible.startsWith('0/') && s.visible !== '25/25').map((s) => s.key + ' ' + s.visible + ' ' + s.cover);
    say(!stops.some((s) => s.zone === 'OUTSIDE') && !hidden.length && stops.length < 60, `tab ${width} ${key}`, { stops: stops.length, zones, apps: stops.filter((s) => s.zone === 'apps').length, fullyHidden: hidden, partial });
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => ({ open: document.querySelector('cart-drawer dialog').open, focus: document.activeElement.outerHTML.slice(0, 90) }));
  say(!after.open, `tab ${width} Escape`, after);
}

async function runCheckout(page, width) {
  for (const lines of [2, 0]) {
    await freshCart(page, lines);
    await openFD(page);
    for (const at of ['top', 'bottom']) {
      const m = await page.evaluate((at) => {
        const drawer = document.querySelector('cart-drawer');
        const body = drawer.querySelector('.overlay-dialog__body');
        body.scrollTop = at === 'top' ? 0 : body.scrollHeight;
        const button = drawer.querySelector('.cart-drawer__checkout');
        const box = (el) => { const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), bottom: +r.bottom.toFixed(1), right: +r.right.toFixed(1) }; };
        const apps = drawer.querySelector('[data-cart-apps]');
        const out = { scrollTop: body.scrollTop, scrollHeight: body.scrollHeight, body: box(body), apps: box(apps), viewport: [innerWidth, innerHeight], button: null };
        if (!button || !button.getClientRects().length) return out;
        const r = button.getBoundingClientRect();
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { ...out, button: box(button), inViewport: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5, hitSelf: Boolean(top) && (top === button || button.contains(top)) };
      }, at);
      const ok = lines ? Boolean(m.button && m.inViewport && m.hitSelf) : null;
      say(ok, `checkout ${width} lines=${lines} ${at}`, m);
    }
  }
}

async function addTable(page, selector) {
  const n = await page.evaluate((selector) => {
    const host = document.querySelector(selector);
    if (!host) return 0;
    host.insertAdjacentHTML('beforeend', '<table data-qa-table style="width:700px"><caption>QA sizes</caption><thead><tr><th scope="col">Size</th><th scope="col">Chest</th></tr></thead><tbody><tr><td>S</td><td>90 cm</td></tr></tbody></table>');
    host.scrollIntoView({ block: 'center' });
    return 1;
  }, selector);
  await settle(page);
  return n;
}

async function tableCase(page, selector, scope, label) {
  if (!(await addTable(page, selector))) return say(false, 'table ' + label, { missing: selector });
  const m = await page.evaluate((selector) => {
    const host = document.querySelector(selector);
    const body = host.closest('.overlay-dialog__body');
    return {
      doc: [document.documentElement.scrollWidth, document.documentElement.clientWidth], drawerBody: body ? [body.scrollWidth, body.clientWidth] : null,
      host: [host.scrollWidth, host.clientWidth], overflowX: getComputedStyle(host).overflowX, tabindex: host.getAttribute('tabindex')
    };
  }, selector);
  const violations = (await new AxeBuilder({ page }).include(scope).withTags(TAGS).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, targets: v.nodes.map((n) => n.target.join(' ')).slice(0, 4) }));
  // does keyboard focus reach the scroll box, and do the arrows scroll it?
  await page.evaluate((selector) => {
    const host = document.querySelector(selector);
    const probe = document.createElement('button');
    probe.id = 'qa-before';
    probe.textContent = 'before';
    host.before(probe);
    probe.focus();
  }, selector);
  let reached = false;
  for (let i = 0; i < 8 && !reached; i += 1) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate((s) => document.activeElement === document.querySelector(s), selector);
  }
  let scrolled = null;
  if (reached) {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);
    scrolled = await page.evaluate((s) => ({ scrollLeft: document.querySelector(s).scrollLeft, outline: getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth }), selector);
  }
  await page.evaluate(() => { document.getElementById('qa-before').remove(); document.querySelector('[data-qa-table]').remove(); });
  say(null, 'table ' + label, { ...m, axe: violations, tabReaches: reached, arrows: scrolled });
}

async function runTable(page, width) {
  await go(page, FH_PATH);
  await tableCase(page, '.s-custom-liquid', 'main', `FH-section ${width}`);
  await tableCase(page, '.home__wrapper .b-custom-liquid', 'main', `FH-home-block ${width}`);
  await freshCart(page, 2);
  await go(page, FP_PATH);
  await tableCase(page, 'main [data-cart-apps] .b-custom-liquid:last-child', 'main', `FP-cart-apps-block ${width}`);
  await openFD(page);
  await tableCase(page, 'cart-drawer [data-cart-apps] .b-custom-liquid:last-child', 'cart-drawer', `FD-cart-apps-block ${width}`);
}

(async () => {
  const run = { axe: runAxe, tab: runTab, checkout: runCheckout, table: runTable }[mode];
  if (!run) throw new Error('Dùng: node qa/cart-apps-a11y.cjs <axe|tab|checkout|table> [--width 1440,320]');
  for (const width of widths) {
    const { browser, page } = await openPreview({ path: '/', viewport: { width, height: width === 320 ? 640 : 900 } });
    try {
      console.log('BROWSER chromium ' + browser.version() + ' width ' + width);
      await run(page, width);
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      await cartCall(page, '/cart/clear.js');
    } finally {
      await browser.close();
    }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log('TONG ' + mode + ' fail=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('ERR ' + e.message.slice(0, 500)); process.exit(2); });
