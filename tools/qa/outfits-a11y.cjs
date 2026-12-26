/**
 * outfits-a11y.cjs: PRD-25 home-h3 Task.03-04, A1 (trợ năng) và P1 (CLS) trên /?view=qa-home-h3-outfits.
 *
 * Chạy (từ tools/):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node qa/outfits-a11y.cjs <chromium|firefox|webkit> <375|1440> <ca,ca,...>
 *   WebKit: QA_BASE=https://127.0.0.1:9242. 375 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Ca:
 *   axe (nghỉ, đang gửi, lỗi 500, 422 có link, thành công, notice) · keys (T12) · live · focus (T1-T4 bàn phím, hộp thoại)
 *   obscured, obscured200 (2.4.11 khi câu báo bám đáy; 200 = chữ 200 %) · names (tên, vùng chạm) · zoom (chữ 200 %)
 *   forced (forced-colors, chỉ Chromium) · clsup (nâng cấp trễ 2 s) · clstab (đổi tab) · clsmsg (ghi số, không chấm)
 *   home (trang / : 0 request hai file)
 * Env: OUT=<thư mục> ảnh chụp. HEIGHT=<px> chiều cao màn hình (clstab: 932 thì phần dưới section lọt vào màn hình ở 375).
 *   BREAK=<kiểu> phá có chủ ý, ca ghi cạnh phải FAIL: notablist → axe | nospace, roving → keys | both → live | disable → focus
 *     cover → obscured* | badname → names | clip → zoom | nobar → forced | addgone → clsup | tabgap → clstab
 * add.js giữ lại bằng "cổng" (không theo giờ) trừ clsmsg. 500 và 422 là GIẢ LẬP; thành công là thật. Tự dọn giỏ.
 * Thoát: 0 mọi ca PASS, 1 có FAIL, 2 lỗi môi trường.
 */
const AxeBuilder = require('@axe-core/playwright').default;
const { openPreview, settle, safeGoto, check429, QA_BASE } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '375', caseArg = 'axe'] = process.argv.slice(2);
const width = Number(widthArg);
const height = Number(process.env.HEIGHT) || (width < 768 ? 812 : 900);
const names = caseArg.split(',');
const PATH = '/?view=qa-home-h3-outfits';
const FILES = /\/(product-set|section-tabs)\.js$/;
const CLS_MAX = 0.01;
const isTouch = width < 768 && engine !== 'firefox';
const REFUSAL = 'You can only add 3 Stock states to the cart.';

const JS_BREAKS = {
  notablist: ['section-tabs.js', "this.list.setAttribute('role', 'tablist');", ''],
  nospace: ['section-tabs.js', "event.key !== ' '", 'true'],
  roving: ['section-tabs.js', 'tab.tabIndex = isSelected ? 0 : -1;', 'tab.tabIndex = 0;'],
  both: ['product-set.js', 'if (state && !isShown(form))', 'if (state)'],
  disable: ['product-set.js', "if (isBusy) button.setAttribute('aria-disabled', 'true');", 'button.disabled = isBusy; if (isBusy) button.ariaDisabled = "true";'],
};
const CSS_BREAKS = {
  cover: '.sn-product-set * { scroll-margin: 0 !important } .sn-product-set[data-error] .sn-product-set__status { min-height: 45vh }',
  clip: '.sn-product-set__price { max-width: 40px !important; overflow: hidden; white-space: nowrap }',
  nobar: '.sn-product-set [data-loading]::after { display: none !important }',
  addgone: '.sn-product-set:not([data-ready]) .sn-product-set__add { display: none }',
  tabgap: '.s-outfits:has([role="tab"]:nth-child(2)[aria-selected="true"]) .s-outfits__tabs { margin-block-end: 120px }',
};
const BREAK = process.env.BREAK;

let page;
let failures = 0;
let patched = 0;
const net = { mode: 'real', gate: null, open: null, delay: 0, posts: 0, scriptDelay: 0, scriptHits: 0, scripts: [] };

const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${width} ${name} ${JSON.stringify(data)}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hold = (mode) => { net.mode = mode; net.gate = new Promise((r) => { net.open = r; }); };
const letGo = () => { net.open?.(); net.gate = null; };
const shot = async (name) => { if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${width}${BREAK ? `-${BREAK}` : ''}.png` }); };

async function clearCart() {
  const status = await page.evaluate(async () => (await fetch('/cart/clear.js', { method: 'POST' })).status);
  check429(status, `${QA_BASE}/cart/clear.js`);
  return page.evaluate(async () => (await (await fetch('/cart.js')).json()).item_count);
}
async function fresh(afterAdd = 'none', { zoom = false } = {}) {
  Object.assign(net, { mode: 'real', gate: null, delay: 0, posts: 0, scriptDelay: 0 });
  await clearCart();
  await safeGoto(page, QA_BASE + PATH, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error(`PASSWORD ${page.url()}`);
  await page.waitForFunction(() => document.querySelector('.s-outfits')?.hasAttribute('data-upgraded')
    && document.querySelector('.s-outfits [data-product-set]').hasAttribute('data-ready'), null, { timeout: 15000 });
  await page.evaluate(([value, big]) => {
    document.querySelector('cart-drawer').dataset.afterAdd = value;
    if (big) document.documentElement.style.fontSize = '200%';
  }, [afterAdd, zoom]);
  await settle(page);
}

const section = (n = 0) => page.locator('.s-outfits').nth(n);
const form = (n = 0, s = 0) => section(s).locator('[data-section-tab-panel]').nth(n).locator('[data-product-set]');
const submit = (n = 0, s = 0) => form(n, s).locator('[type="submit"]');
const addOne = (row = 0) => form(0).locator('[data-set-add-one]').nth(row);
const tab = (n) => section().locator('[data-section-tabs] a').nth(n);
const center = async (locator) => { await locator.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await steady(); };
const steady = () => page.evaluate(() => new Promise((done) => {
  let last = scrollY; let still = 0;
  const look = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; if (still > 6) done(); else requestAnimationFrame(look); };
  requestAnimationFrame(look);
}));
const waitBusy = (f = form()) => f.evaluate((e) => new Promise((done) => { const look = () => (e.hasAttribute('data-loading') ? done() : requestAnimationFrame(look)); look(); }));
const waitIdle = async (f = form()) => {
  await page.waitForFunction((e) => !e.hasAttribute('data-loading'), await f.elementHandle(), { timeout: 15000 });
  await settle(page);
};
async function send(mode, button = submit(), f = form()) {
  hold(mode);
  await button.focus();
  await page.keyboard.press('Enter');
  await waitBusy(f);
}
async function finish(f = form()) { letGo(); await waitIdle(f); }
const drawerOpen = () => page.waitForFunction(() => document.querySelector('cart-drawer dialog').open, null, { timeout: 15000 });
async function escape() {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog:modal'));
  await settle(page);
}

/** Phần tử đang focus: tên, thuộc tab/panel nào, viền focus, phần trăm điểm nhìn thấy. */
const focused = () => page.evaluate(() => {
  const e = document.activeElement;
  const r = e.getBoundingClientRect();
  const s = getComputedStyle(e);
  let hits = 0; let total = 0; const by = {};
  for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) {
    for (const fy of [0.08, 0.3, 0.5, 0.7, 0.92]) {
      total += 1;
      const hit = document.elementFromPoint(r.x + r.width * fx, r.y + r.height * fy);
      if (hit && (hit === e || e.contains(hit))) hits += 1;
      else { const k = hit ? String(hit.className || hit.tagName).split(' ')[0] : 'outside'; by[k] = (by[k] || 0) + 1; }
    }
  }
  const panel = e.closest('[data-section-tab-panel]');
  return {
    what: `${e.tagName.toLowerCase()}:${(e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 32)}`,
    id: e.id, body: e === document.body, isTab: e.getAttribute('role') === 'tab', selected: e.getAttribute('aria-selected'),
    panel: panel?.id ?? null, panelShown: panel ? panel.getClientRects().length > 0 : null,
    inStatus: Boolean(e.closest('[role="status"]')), inSection: Boolean(e.closest('.s-outfits')),
    ring: e.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1,
    seen: Math.round((hits / total) * 100), by,
  };
});
const press = async (key) => { await page.keyboard.press(key); await steady(); return focused(); };

async function axe(name) {
  const run = (scope, rules) => {
    const b = new AxeBuilder({ page }).include(scope);
    return (rules ? b.withRules(rules) : b.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])).analyze();
  };
  const r = await run('.s-outfits');
  const left = [];
  for (const v of r.violations) {
    for (const node of v.nodes) {
      await center(page.locator(node.target[0]).first());
      const again = (await run(node.target[0], [v.id])).violations.length > 0;
      left.push({ id: v.id, impact: v.impact, target: node.target[0], html: node.html.slice(0, 140), why: node.failureSummary.slice(0, 160), atRest: again });
    }
  }
  report(!left.some((v) => v.atRest) && r.passes.length > 0, `axe:${name}`, {
    violations: left, passes: r.passes.length, incomplete: r.incomplete.map((v) => `${v.id}x${v.nodes.length}`), axe: r.testEngine.version,
  });
}

/* Vùng live: mỗi lần ghi chữ khác rỗng, kèm vùng đó có ở cây trợ năng lúc ghi không. */
const watchLive = () => page.evaluate(() => {
  window.qaLive = [];
  const reachable = (e) => {
    const modal = document.querySelector('dialog:modal');
    return e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"],[inert]') && (!modal || modal.contains(e));
  };
  const regions = [...document.querySelectorAll('[data-set-status], [data-product-set-notice], #CartDrawer-Live')];
  regions.forEach((e) => new MutationObserver(() => {
    const text = e.textContent.trim().replace(/\s+/g, ' ');
    if (text) window.qaLive.push({ where: e.id === 'CartDrawer-Live' ? 'drawer' : e.matches('[data-set-status]') ? 'form' : 'notice', at: reachable(e), text });
  }).observe(e, { childList: true, characterData: true, subtree: true }));
  return regions.length;
});
const heard = () => page.evaluate(() => window.qaLive);
const spoken = (log) => log.filter((x) => x.at).map((x) => `${x.where}:${x.text}`);

/* Focus: đếm khung hình mà activeElement là body. */
const watchFocus = () => page.evaluate(() => {
  window.qaBody = 0; window.qaFrames = 0;
  const look = () => { window.qaFrames += 1; if (!document.activeElement || document.activeElement === document.body) window.qaBody += 1; requestAnimationFrame(look); };
  requestAnimationFrame(look);
});
const bodyFrames = () => page.evaluate(() => ({ body: window.qaBody, frames: window.qaFrames }));

const shifts = (since = 0, until = Infinity) => page.evaluate(([a, b]) => new Promise((done) => requestAnimationFrame(() => setTimeout(() => {
  const list = window.qaShifts.filter((x) => x.t >= a && x.t <= b);
  done({ sum: Number(list.reduce((n, x) => n + x.v, 0).toFixed(4)), recent: list.filter((x) => x.recent).length, n: list.length, src: [...new Set(list.flatMap((x) => x.src))].slice(0, 6) });
}, 150))), [since, Number.isFinite(until) ? until : 1e12]);
const now = () => page.evaluate(() => performance.now());

async function walk(name, s, zoom) {
  await fresh('none', { zoom });
  const f = form(0, s);
  await send('422', submit(0, s), f);
  await finish(f);
  const status = await f.evaluate((e) => { const q = e.querySelector('[data-set-status]'); return { text: q.textContent.trim(), h: Math.round(q.getBoundingClientRect().height), pos: getComputedStyle(q).position }; });
  for (const key of ['Tab', 'Shift+Tab']) {
    // Đi xuống từ link đầu tiên của form; đi lên từ link trong câu báo. Đi tiếp sang section liền kề tới khi gặp hàng tab hoặc ra ngoài.
    const start = key === 'Tab' ? f.locator('a').first() : f.locator('[data-set-status] a');
    await start.focus();
    await steady();
    const seen = [];
    for (let i = 0; i < 40; i += 1) {
      const e = await press(key);
      if (!e.panel || (s === 0 && e.isTab)) break;
      if (!e.inStatus) seen.push(e);
    }
    const hidden = seen.filter((e) => e.seen === 0);
    report(seen.length >= 5 && !hidden.length && seen.every((e) => e.ring), `${name}:o${s + 1}:${key}`, {
      stops: seen.length, hidden: hidden.map((e) => [e.what, e.by]), noRing: seen.filter((e) => !e.ring).map((e) => e.what),
      partly: seen.filter((e) => e.seen > 0 && e.seen < 100).map((e) => [e.what, e.seen, e.by]), status: { ...status, text: status.text.slice(0, 40) },
    });
    if (hidden.length || key === 'Tab') await shot(`${name}-o${s + 1}-${key.replace('+', '')}`);
  }
}

const CASES = {
  async axe() {
    await fresh();
    await axe('rest');
    await send('500');
    await settle(page);
    await axe('sending');
    if (!(await form().evaluate((f) => f.hasAttribute('data-loading')))) report(false, 'axe:sending-kept', {});
    await finish();
    await axe('error-form');
    await shot('axe-error-form');
    await send('422');
    await finish();
    await axe('error-link');
    await send('real');
    await finish();
    report(await form().evaluate((f) => f.hasAttribute('data-success')), 'axe:success-reached', {});
    await axe('success');
    await send('500');
    await tab(1).click();
    await finish();
    const notice = await section().locator('[data-product-set-notice]').textContent();
    report(notice.includes('Weekend'), 'axe:notice-reached', { notice });
    await axe('notice');
    await shot('axe-notice');
  },

  async keys() {
    await fresh();
    const ids = await section().locator('[role="tab"]').evaluateAll((a) => a.map((e) => e.id));
    const url = page.url();
    // Trước mọi lần kích hoạt: tabindex do section-tabs.js đặt, chưa qua product-tabs.js.
    await tab(0).focus();
    const outside = await press('Shift+Tab');
    const first = await press('Tab');
    const next = await press('Tab');
    report(!outside.isTab && ids.indexOf(first.id) === 0 && !next.isTab && next.panelShown === true && first.ring, 'keys:before-any-activation', { outside: outside.what, first: first.what, next: next.what });

    const state = () => section().evaluate((s) => ({
      selected: [...s.querySelectorAll('[role="tab"]')].map((t, i) => (t.getAttribute('aria-selected') === 'true' ? i : -1)).filter((i) => i >= 0),
      panels: [...s.querySelectorAll('[data-section-tab-panel]')].map((p, i) => (p.getClientRects().length ? i : -1)).filter((i) => i >= 0),
    }));
    const bad = [];
    const seen = [];
    await tab(0).focus();
    for (const [key, want] of [['ArrowRight', 1], ['ArrowRight', 2], ['ArrowRight', 0], ['ArrowLeft', 2], ['Home', 0], ['End', 2], ['ArrowLeft', 1]]) {
      const e = await press(key);
      await settle(page);
      const s = await state();
      const ok = ids.indexOf(e.id) === want && same(s.selected, [want]) && same(s.panels, [want]) && e.ring && e.seen > 0;
      seen.push(`${key}>${ids.indexOf(e.id)}${ok ? '' : '!'}`);
      if (!ok) bad.push({ key, want, e, s });
    }
    for (const key of ['Enter', 'Space']) {
      await tab(0).click();
      await tab(2).focus(); // focus không chọn: chỉ để thử phím kích hoạt
      const y = await page.evaluate(() => scrollY);
      const e = await press(key);
      const s = await state();
      const moved = (await page.evaluate(() => scrollY)) - y;
      const ok = same(s.selected, [2]) && same(s.panels, [2]) && ids.indexOf(e.id) === 2 && Math.abs(moved) < 2;
      seen.push(`${key}${ok ? '' : '!'}`);
      if (!ok) bad.push({ key, e, s, moved });
    }
    report(ids.length === 3 && !bad.length && page.url() === url, 'keys:activate', { seen, bad, sameUrl: page.url() === url });

    for (const n of [0, 1, 2]) {
      await tab(n).click();
      await settle(page);
      await tab(n).focus();
      const before = await press('Shift+Tab');
      const back = await press('Tab');
      const inside = await press('Tab');
      const shown = await section().locator('[data-section-tab-panel]').nth(n).getAttribute('id');
      const again = await press('Shift+Tab');
      const ok = !before.isTab && ids.indexOf(back.id) === n && back.ring && inside.panel === shown && inside.panelShown && inside.ring && inside.seen > 0
        && ids.indexOf(again.id) === n && again.ring && again.seen > 0;
      report(ok, `keys:stop${n}`, { before: before.what, back: back.what, inside: inside.what, insideSeen: inside.seen, again: again.what, againSeen: again.seen, ...(ok ? {} : { raw: { before, back, inside, again } }) });
    }
    const roles = await section().evaluate((s) => ({
      list: s.querySelector('[data-section-tabs]').getAttribute('role'), label: s.querySelector('[data-section-tabs]').getAttribute('aria-label'),
      panels: [...s.querySelectorAll('[data-section-tab-panel]')].map((p) => `${p.getAttribute('role')}<${document.getElementById(p.getAttribute('aria-labelledby'))?.textContent}`),
    }));
    report(roles.list === 'tablist' && Boolean(roles.label) && roles.panels.every((p) => p.startsWith('tabpanel<') && !p.endsWith('undefined')), 'keys:roles', roles);
  },

  async live() {
    const t = await (async () => { await fresh(); return form().evaluate((f) => ({ ...f.dataset })); })();
    const check = async (name, want, extra = {}) => {
      const log = await heard();
      const said = spoken(log);
      report(same(said, want), `live:${name}`, { said, ...(same(said, want) ? {} : { want }), writtenWhileHidden: log.filter((x) => !x.at).map((x) => `${x.where}:${x.text}`), ...extra });
    };
    const adding = `form:${t.textAdding}`;
    const regions = await watchLive();
    await send('real'); await finish();
    await check('success', [adding, `form:${t.textAdded}`], { regions });

    await fresh(); await watchLive();
    await send('500'); await finish();
    await check('error', [adding, `form:${t.textFailed}`]);
    await send('500'); await finish();
    await check('error-again', [adding, `form:${t.textFailed}`, adding, `form:${t.textFailed}`]);

    await fresh(); await watchLive();
    await send('422'); await finish();
    const link = await page.evaluate(() => document.querySelector('[data-set-cart-link]').content.textContent.trim());
    await check('refused', [adding, `form:${REFUSAL} ${t.textPartial} ${link}`]);

    for (const mode of ['500', 'real']) {
      await fresh(); await watchLive();
      await send(mode);
      await tab(1).click();
      await finish();
      const text = mode === '500' ? t.textFailed : t.textAdded;
      const notice = await section().locator('[data-product-set-notice]').evaluate((e) => e.textContent.trim());
      const tree = await section().ariaSnapshot();
      const inTree = tree.split('\n').filter((l) => /status/.test(l) && l.includes('Weekend'));
      await check(`hidden-${mode}`, [adding, `notice:${notice}`], { nameAndText: notice.includes('Weekend') && notice.includes(text), inTree });
      if (!(notice.includes('Weekend') && notice.includes(text)) || inTree.length !== 1) report(false, `live:hidden-${mode}-tree`, { notice, inTree });
      await tab(0).click();
      await settle(page);
      const back = await section().ariaSnapshot();
      console.log(`INFO ${engine} ${width} live:back-to-tab-${mode} ${JSON.stringify({ statusLines: back.split('\n').filter((l) => /status/.test(l)).map((l) => l.trim()) })}`);
    }

    await fresh('drawer'); await watchLive();
    await send('real'); letGo();
    await drawerOpen(); await waitIdle(); await page.waitForTimeout(1200);
    const log = await heard();
    report(same(spoken(log).filter((x) => x.startsWith('form')), [adding]) && !log.some((x) => x.where === 'notice'), 'live:drawer', { said: spoken(log), focus: (await focused()).what });
    await escape();

    // A5: một hộp thoại khác mở trong lúc gửi, câu báo phải chờ tới khi nó đóng.
    await fresh(); await watchLive();
    await send('500');
    await page.evaluate(() => { document.querySelector('cart-drawer dialog').showModal(); });
    await finish();
    const during = spoken(await heard());
    await escape();
    await page.waitForTimeout(100);
    report(same(during, [adding]), 'live:dialog-during', { during });
    await check('dialog-after', [adding, `form:${t.textFailed}`]);
  },

  async focus() {
    const tail = async (name, ok, data) => {
      const b = await bodyFrames();
      report(ok && b.body === 0 && b.frames > 5, `focus:${name}`, { ...data, ...b });
    };
    const upTo = async (test) => { for (let i = 0; i < 25; i += 1) { const e = await press('Shift+Tab'); if (test(e)) return e; } throw new Error('Shift+Tab: không tới nơi'); };
    for (const [mode, after] of [['real', 'none'], ['500', 'none'], ['real', 'drawer']]) {
      const key = `${mode}-${after}`;
      const done = async () => { if (after === 'drawer') { letGo(); await drawerOpen(); await waitIdle(); await page.waitForTimeout(400); const d = await focused(); await escape(); return d.what; } await finish(); return null; };

      await fresh(after);
      await submit().focus();
      await watchFocus();
      await send(mode);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      const busy = await focused();
      const inDrawer = await done();
      const end = await focused();
      await tail(`t1-${key}`, net.posts === 1 && busy.what === end.what && end.what.startsWith('button') && end.ring && busy.ring, { posts: net.posts, busy: busy.what, inDrawer, end: end.what });

      await fresh(after);
      await addOne(1).focus();
      await watchFocus();
      await send(mode, addOne(1));
      const select = await upTo((e) => e.what.startsWith('select'));
      await page.keyboard.press('ArrowDown');
      const mid = await focused();
      const inDrawer2 = await done();
      const end2 = await focused();
      const status = await form().locator('[data-set-status]').textContent();
      const want = after === 'drawer' ? ['select', 'button'] : ['select'];
      await tail(`t2-${key}`, mid.id === select.id && want.includes(end2.what.split(':')[0]), { moved: select.what, inDrawer: inDrawer2, end: end2.what });
      if (after === 'none') {
        await page.keyboard.press('ArrowUp');
        await settle(page);
        const end3 = await focused();
        const left = await form().locator('[data-set-status]').textContent();
        await tail(`t3-${key}`, end3.id === select.id && status !== '' && left === '', { before: status, after: left, end: end3.what });
      }

      await fresh(after);
      await addOne(0).focus();
      await watchFocus();
      await send(mode, addOne(0));
      await upTo((e) => e.isTab);
      const onTab = await press('ArrowRight');
      const inDrawer4 = await done();
      const end4 = await focused();
      await tail(`t4-${key}`, onTab.isTab && end4.id === onTab.id && end4.ring && end4.seen > 0, { onTab: onTab.what, inDrawer: inDrawer4, end: end4.what });
    }
  },

  async obscured() { await walk('obscured', 0, false); await walk('obscured', 1, false); },
  async obscured200() { await walk('obscured200', 0, true); await walk('obscured200', 1, true); },

  async names() {
    await fresh();
    await send('422');
    await finish();
    const rows = await page.evaluate((broken) => {
      if (broken) document.querySelectorAll('[data-set-add-one]').forEach((b) => b.setAttribute('aria-label', 'Buy'));
      return [...document.querySelectorAll('.s-outfits a, .s-outfits button, .s-outfits select')].filter((e) => e.getClientRects().length).map((e) => {
        const r = e.getBoundingClientRect();
        const row = e.closest('[data-set-item]');
        return {
          tag: e.tagName, one: e.matches('[data-set-add-one]'), text: e.tagName === 'SELECT' ? '' : e.textContent.trim().replace(/\s+/g, ' '),
          name: (e.getAttribute('aria-label') || e.labels?.[0]?.textContent || e.textContent).trim().replace(/\s+/g, ' '),
          product: row?.querySelector('a').textContent.trim() ?? null, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
        };
      });
    }, BREAK === 'badname');
    const ones = rows.filter((r) => r.one);
    const badName = rows.filter((r) => (r.text && !r.name.toLowerCase().includes(r.text.toLowerCase())) || ((r.one || r.tag === 'SELECT') && !r.name.includes(r.product)));
    let found = 0;
    for (const r of ones) if (await page.getByRole('button', { name: r.name, exact: true }).count()) found += 1; // tên do trình duyệt tính
    const small = rows.filter((r) => r.w < 24 || r.h < 24);
    const under44 = rows.filter((r) => r.w < 44 || r.h < 44);
    report(ones.length > 3 && found === ones.length && !badName.length && !small.length && !under44.some((r) => r.tag === 'BUTTON'), 'names', {
      controls: rows.length, addButtons: ones.length, foundByRole: found, sample: ones[0]?.name, select: rows.find((r) => r.tag === 'SELECT')?.name, badName, small,
      under44: under44.map((r) => `${r.tag} ${r.name.slice(0, 24)} ${r.w}x${r.h}`),
    });
  },

  async zoom() {
    await fresh('none', { zoom: true });
    for (const state of ['rest', 'error', 'notice']) {
      if (state === 'error') { await send('422'); await finish(); }
      if (state === 'notice') { await send('422'); await tab(1).click(); await finish(); }
      const r = await page.evaluate(() => {
        const cut = []; const outside = []; const overlap = []; let texts = 0;
        const screen = document.documentElement.clientWidth;
        document.querySelectorAll('.s-outfits').forEach((s) => {
          const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode; const e = node.parentElement;
            if (!node.data.trim() || !e.getClientRects().length || e.closest('.visually-hidden, option, style, script, template') || getComputedStyle(e).visibility !== 'visible') continue;
            if (e.closest('[data-set-status]') && getComputedStyle(e.closest('[data-set-status]')).clipPath !== 'none') continue;
            const range = document.createRange(); range.selectNodeContents(node);
            const b = range.getBoundingClientRect(); texts += 1;
            if (b.left < -1 || b.right > screen + 1) outside.push(node.data.trim().slice(0, 40));
            for (let p = e; p && p !== s; p = p.parentElement) {
              const c = getComputedStyle(p); const q = p.getBoundingClientRect();
              if ((c.overflowX !== 'visible' && (b.right > q.right + 1 || b.left < q.left - 1)) || (c.overflowY !== 'visible' && (b.bottom > q.bottom + 2 || b.top < q.top - 2))) { cut.push(node.data.trim().slice(0, 40)); break; }
            }
          }
          s.querySelectorAll('[data-set-item]').forEach((row) => {
            if (!row.getClientRects().length) return;
            const parts = [...row.children].filter((x) => x.getClientRects().length && !x.matches('.visually-hidden, input, label'));
            parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
              const m = a.getBoundingClientRect(); const n = b.getBoundingClientRect();
              if (Math.min(m.right, n.right) - Math.max(m.left, n.left) > 1 && Math.min(m.bottom, n.bottom) - Math.max(m.top, n.top) > 1) overlap.push([a.className, b.className]);
            }));
          });
        });
        // Header và thanh thông báo tự tràn ở chữ 200 % (có trên mọi trang): chỉ chấm phần tử của section, số cả trang ghi riêng.
        const wide = [...document.querySelectorAll('.s-outfits, .s-outfits *')].filter((e) => !e.closest('.visually-hidden') && e.getClientRects().length && e.getBoundingClientRect().right > screen + 1).map((e) => e.className);
        return { root: getComputedStyle(document.documentElement).fontSize, texts, cut, outside, overlap, wide, wholePageSideways: document.documentElement.scrollWidth - screen };
      });
      report(r.root === '32px' && r.texts > 10 && !r.cut.length && !r.outside.length && !r.overlap.length && !r.wide.length, `zoom:${state}`, r);
      await shot(`zoom-${state}`);
    }
  },

  async forced() {
    await page.emulateMedia({ forcedColors: 'active' });
    await fresh();
    const look = () => form().evaluate((f) => {
      const button = (b) => { const s = getComputedStyle(b); const a = getComputedStyle(b, '::after'); return { color: s.color, border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, bar: a.content === 'none' || a.display === 'none' ? null : `${a.borderBottomWidth} ${a.borderBottomStyle} ${a.borderBottomColor}`, opacity: s.opacity, outline: `${s.outlineStyle} ${s.outlineWidth}` }; };
      const q = getComputedStyle(f.querySelector('[data-set-status]'));
      return { pressed: button(f.querySelector('[data-set-add-one]')), other: button(f.querySelectorAll('[data-set-add-one]')[1]), submit: button(f.querySelector('[type="submit"]')), status: `${q.borderTopWidth} ${q.borderTopStyle} ${q.borderTopColor}` };
    });
    const rest = await look();
    await send('500', addOne(0));
    await center(addOne(0));
    const busy = await look();
    await shot('forced-busy');
    await finish();
    const done = await look();
    await shot('forced-error');
    const on = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
    report(on && Boolean(busy.pressed.bar) && !busy.other.bar && !rest.pressed.bar && busy.other.color !== rest.other.color && busy.other.color !== busy.pressed.color && busy.submit.color !== rest.submit.color
      && /^1px solid/.test(done.status) && busy.pressed.outline.startsWith('solid'), 'forced', { on, rest, busy, statusBorder: done.status });
    await page.emulateMedia({ forcedColors: 'none' });
  },

  async clsup() {
    for (const place of ['top', 'form']) {
      Object.assign(net, { scriptDelay: 2000, scriptHits: 0 });
      await safeGoto(page, QA_BASE + PATH, { waitUntil: 'commit' });
      await page.waitForFunction(() => document.querySelectorAll('.s-outfits').length === 4 && document.querySelector('footer'), null, { timeout: 20000 });
      if (place === 'form') await page.evaluate(() => document.querySelector('.s-outfits [data-product-set]').scrollIntoView({ block: 'start', behavior: 'instant' }));
      const upgradedEarly = await section().evaluate((s) => s.hasAttribute('data-upgraded'));
      const from = await now();
      await page.waitForFunction(() => document.querySelector('.s-outfits').hasAttribute('data-upgraded') && document.querySelector('[data-product-set]').hasAttribute('data-ready'), null, { timeout: 20000 });
      const at = await now();
      await page.waitForTimeout(600);
      const s = await shifts(from + 50);
      const all = await shifts(0);
      report(!upgradedEarly && net.scriptHits >= 2 && s.sum <= CLS_MAX, `clsup:${place}`, { cls: s, wholeLoad: all, delayedFiles: net.scriptHits, waitedMs: Math.round(at - from), upgradedEarly });
    }
    net.scriptDelay = 0;
  },

  async clstab() {
    for (const alone of [false, true]) {
      await fresh();
      if (alone) {
        await page.evaluate(() => { for (let e = document.querySelector('.s-outfits'); e !== document.body; e = e.parentElement) while (e.nextElementSibling) e.nextElementSibling.remove(); document.body.style.paddingBottom = '100vh'; });
        await page.waitForTimeout(100);
      }
      await tab(0).evaluate((e) => window.scrollBy({ top: e.getBoundingClientRect().top - 60, behavior: 'instant' }));
      await steady();
      const seen = [];
      const box = () => section().evaluate((s) => { const r = s.getBoundingClientRect(); return { h: Math.round(r.height), bottom: Math.round(r.bottom), panelsTop: Math.round(s.querySelector('.s-outfits__panels').getBoundingClientRect().top) }; });
      await tab(0).focus();
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight']) {
        const from = await now();
        const before = await box();
        await page.keyboard.press(key);
        await settle(page);
        seen.push({ before, after: await box(), ...(await shifts(from)) });
      }
      if (alone) report(seen.every((s) => s.sum <= CLS_MAX && s.before.panelsTop === s.after.panelsTop), 'clstab:section-only', { screen: height, seen });
      else console.log(`INFO ${engine} ${width} clstab:whole-page ${JSON.stringify({ screen: height, seen })}`);
    }
  },

  async clsmsg() {
    for (const [name, mode, leaves] of [['form-500', '500', false], ['form-422', '422', false], ['form-success', 'real', false], ['notice-500', '500', true], ['notice-422', '422', true]]) {
      await fresh();
      Object.assign(net, { mode, delay: 1000 });
      const button = leaves ? addOne(0) : submit();
      await center(button);
      await button.focus();
      await page.keyboard.press('Enter');
      await waitBusy();
      if (leaves) { await tab(1).click(); await steady(); }
      await page.waitForTimeout(400);
      const from = await now();
      await waitIdle();
      console.log(`INFO ${engine} ${width} clsmsg:${name} ${JSON.stringify(await shifts(from))}`);
    }
  },

  async home() {
    const count = async (path) => { net.scripts = []; await safeGoto(page, QA_BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(1500); return { requests: net.scripts.length, sections: await page.locator('.s-outfits').count() }; };
    const fixture = await count(PATH);
    const home = await count('/');
    report(fixture.requests >= 2 && home.requests === 0 && home.sections === 0, 'home', { fixture, home });
  },
};

(async () => {
  const contextOptions = isTouch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {};
  const { browser, context, page: opened } = await openPreview({ path: PATH, browserName: engine, viewport: { width, height }, contextOptions });
  page = opened;
  page.setDefaultTimeout(15000);
  await context.addInitScript((css) => {
    window.qaShifts = [];
    const name = (n) => { const e = n?.nodeType === 1 ? n : n?.parentElement; return e ? `${e.closest('.s-outfits') ? 'in ' : 'out '}${String(e.className?.baseVal ?? e.className).split(' ')[0] || e.tagName}` : 'gone'; };
    if (window.PerformanceObserver?.supportedEntryTypes?.includes('layout-shift')) {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.qaShifts.push({ v: e.value, t: e.startTime, recent: e.hadRecentInput, src: e.sources.map((s) => name(s.node)) }))).observe({ type: 'layout-shift', buffered: true });
    }
    if (css) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [sheet];
    }
  }, CSS_BREAKS[BREAK] || '');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const { pathname } = new URL(r.url());
    if (r.method() === 'POST' && pathname === '/cart/add.js') net.posts += 1;
    if (FILES.test(pathname)) net.scripts.push(pathname);
  });
  let fonts = 0;
  if (names.some((n) => n.startsWith('cls'))) await page.route(/\.woff2?(\?|$)/, (route) => { fonts += 1; return route.abort(); });
  await page.route(/\/cart\/add\.js/, async (route) => {
    const { mode, gate, delay } = net;
    if (gate) await gate;
    if (delay) await new Promise((r) => setTimeout(r, delay));
    if (mode === '500') return route.fulfill({ status: 500, contentType: 'application/json', body: '{}' });
    if (mode === '422') return route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: REFUSAL }) });
    return route.continue();
  });
  const broken = JS_BREAKS[BREAK];
  if (BREAK && !broken && !CSS_BREAKS[BREAK] && BREAK !== 'badname') throw new Error('BREAK?');
  await page.route((url) => FILES.test(url.pathname), async (route) => {
    if (net.scriptDelay) { net.scriptHits += 1; await new Promise((r) => setTimeout(r, net.scriptDelay)); }
    if (!broken || !new URL(route.request().url()).pathname.endsWith(`/${broken[0]}`)) return route.continue();
    const response = await route.fetch();
    const source = await response.text();
    if (source.includes(broken[1])) patched += 1;
    return route.fulfill({ response, body: source.replaceAll(broken[1], () => broken[2]) });
  });
  try {
    for (const name of names) {
      try {
        await CASES[name]();
      } catch (error) {
        if (/BLOCKED_429|PASSWORD/.test(error.message)) throw error;
        report(false, name, { error: error.message.split('\n').slice(0, 3).join(' | ') });
        letGo();
      }
    }
  } finally {
    letGo();
    console.log(`INFO pageerror=${JSON.stringify(errors)} fontsBlocked=${fonts}${BREAK ? ` BREAK=${BREAK} patched=${patched}` : ''}`);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await clearCart().then((n) => console.log(`INFO cart sau dọn: ${n} món`), (e) => console.log(`INFO chưa dọn được giỏ: ${e.message}`));
    await browser.close();
  }
  if (broken && !patched) throw new Error('BREAK không khớp mã nguồn');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message); process.exit(2); });
