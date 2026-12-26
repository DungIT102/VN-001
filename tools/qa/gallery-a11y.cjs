/**
 * gallery-a11y.cjs: PRD-25 home-h3 Task.01-02b, A1 (trợ năng) trên /?view=qa-home-h3-gallery (section g1, g2, g3).
 *
 * Chạy (từ gốc repo):
 *   MSYS_NO_PATHCONV=1 QA_NO_POPUP=1 STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 \
 *     node tools/qa/gallery-a11y.cjs <chromium|firefox|webkit> <320|375|1440> <ca,ca,...>
 *   WebKit: QA_BASE=https://127.0.0.1:9242. < 768 = isMobile + chạm (Firefox: chỉ bề rộng).
 * Ca:
 *   axe (nghỉ, hộp thoại 3 món, 6 món, 422 trong hộp thoại, notice) · button (cỡ, tương phản nghỉ/hover/focus, viền focus)
 *   zoom (chữ 200 %: nút trong ảnh, chữ không cắt) · reflow (không cuộn ngang; thêm giãn chữ 1.4.12)
 *   keys (Tab, Shift+Tab qua 3 section; trong hai hộp thoại, có câu lỗi 422: viền, không ra ngoài, không bị che)
 *   obscured, obscured200 (notice 422 dài: đi từng bước, rồi quét vị trí cuộn đầu 40 px một nấc; 200 = chữ 200 %)
 *   names (tên truy cập)
 * Env: OUT=<thư mục> ảnh · BREAK=<kiểu> phá có chủ ý, ca cạnh phải FAIL:
 *   noalt → axe | small, grey → button | wide → zoom, reflow | noring, leak → keys | cover → obscured* | badname → names
 * 422 là GIẢ LẬP (page.route), giữ bằng cổng, không theo giờ. Không thêm gì vào giỏ thật.
 * Thoát: 0 mọi ca PASS, 1 có FAIL, 2 lỗi môi trường.
 */
const AxeBuilder = require('../node_modules/@axe-core/playwright').default;
const { openPreview, settle, safeGoto, check429, QA_BASE } = require('./preview.cjs');

const [engine = 'chromium', widthArg = '375', caseArg = 'axe'] = process.argv.slice(2);
const width = Number(widthArg);
const names = caseArg.split(',');
const PATH = '/?view=qa-home-h3-gallery';
const isTouch = width < 768 && engine !== 'firefox';
const LONG_REFUSAL = 'You can only add 3 One image product with a long name to the cart, because the other pieces are already reserved in your cart.';
const BREAK = process.env.BREAK;
const CSS_BREAKS = {
  small: '.b-gallery-image__media .b-gallery-image__button { min-height: 0 !important; height: 24px !important; padding: 0 !important }',
  grey: '.b-gallery-image__media .b-gallery-image__button { color: #999 !important; background: #fff !important }',
  wide: '.b-gallery-image__media .b-gallery-image__button { width: 420px !important; max-width: none !important }',
  noring: '.b-gallery-image__link:focus-visible, .sn-product-set a:focus-visible { outline: none !important }',
  cover: '.b-gallery-image * { scroll-margin: 0 !important } .s-shoppable-gallery__notice:not(:empty) { min-height: 70vh }',
};

let page;
let failures = 0;
const net = { hits: 0, gate: null, open: null };
const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${width} ${name} ${JSON.stringify(data)}`);
};
const info = (name, data) => console.log(`INFO ${engine} ${width} ${name} ${JSON.stringify(data)}`);
const shot = async (name) => { if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${width}${BREAK ? `-${BREAK}` : ''}.png` }); };

const section = (n = 0) => page.locator('.s-shoppable-gallery').nth(n);
const opener = (n) => section().locator('button[command="show-modal"]').nth(n);
const dialog = (n) => section().locator('dialog').nth(n);
const form = (n) => dialog(n).locator('[data-product-set]');
const steady = () => page.evaluate(() => new Promise((done) => {
  let last = scrollY; let still = 0;
  const look = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; if (still > 6) done(); else requestAnimationFrame(look); };
  requestAnimationFrame(look);
}));

async function fresh({ zoom = false } = {}) {
  await safeGoto(page, QA_BASE + PATH, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error(`PASSWORD ${page.url()}`);
  await page.waitForFunction(() => document.querySelector('.s-shoppable-gallery [data-product-set]')?.hasAttribute('data-ready'), null, { timeout: 15000 });
  if (await page.locator('.s-shoppable-gallery').count() !== 3) throw new Error('fixture: expected 3 sections');
  if (zoom) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  if (CSS_BREAKS[BREAK]) await page.addStyleTag({ content: CSS_BREAKS[BREAK] });
  if (BREAK === 'noalt') await page.evaluate(() => document.querySelectorAll('.b-gallery-image__image').forEach((i) => i.removeAttribute('alt')));
  if (BREAK === 'badname') await page.evaluate(() => document.querySelectorAll('.b-gallery-image__button').forEach((b) => b.setAttribute('aria-label', 'Buy')));
  await settle(page);
}
async function open(n) {
  await opener(n).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction((d) => d.matches(':modal'), await dialog(n).elementHandle(), { timeout: 8000 });
  await settle(page);
}
async function close(n) {
  await page.keyboard.press('Escape');
  await page.waitForFunction((d) => !d.open, await dialog(n).elementHandle(), { timeout: 5000 });
  await settle(page);
}
async function send(n) {
  net.gate = new Promise((r) => { net.open = r; });
  await form(n).locator('[type="submit"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction((f) => f.hasAttribute('data-loading'), await form(n).elementHandle(), { timeout: 5000 });
}
async function finish(n) {
  net.open();
  net.gate = null;
  await page.waitForFunction((f) => !f.hasAttribute('data-loading'), await form(n).elementHandle(), { timeout: 15000 });
  await settle(page);
}
/** Gửi, đóng hộp thoại lúc đang gửi, 422 về sau: câu báo hiện ở notice. */
async function showNotice(name) {
  await open(0);
  await send(0);
  await close(0);
  await finish(0);
  const n = await section().locator('[data-product-set-notice]').evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { text: e.textContent.trim().replace(/\s+/g, ' '), top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width), pos: getComputedStyle(e).position, screen: innerHeight, header: getComputedStyle(document.documentElement).getPropertyValue('--stf-sh-height') };
  });
  report(net.hits > 0 && n.text.startsWith('You can only add') && n.top >= 0 && n.top + n.h <= n.screen, `${name}:notice-shown`, { routeHits: net.hits, ...n });
}

/** Phần tử đang focus: tên, viền, phần trăm điểm nhìn thấy (lưới 5 x 9), thứ che. */
const focused = () => page.evaluate(() => {
  const e = document.activeElement;
  const r = e.getBoundingClientRect();
  const s = getComputedStyle(e);
  let hits = 0; let total = 0; const by = {};
  for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) {
    for (const fy of [0.03, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 0.97]) {
      total += 1;
      const hit = document.elementFromPoint(r.x + r.width * fx, r.y + r.height * fy);
      if (hit && (hit === e || e.contains(hit))) hits += 1;
      else { const k = hit ? String(hit.className || hit.tagName).split(' ')[0] : 'outside'; by[k] = (by[k] || 0) + 1; }
    }
  }
  const all = [...document.querySelectorAll('.s-shoppable-gallery')];
  return {
    what: `${e.tagName.toLowerCase()}:${(e.getAttribute('aria-label') || e.labels?.[0]?.textContent || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 30)}`,
    s: all.findIndex((x) => x.contains(e)), inDialog: Boolean(e.closest('dialog:modal')), body: e === document.body || e === document.documentElement,
    inNotice: Boolean(e.closest('[data-product-set-notice]')), inStatus: Boolean(e.closest('[data-set-status]')),
    ring: e.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1,
    seen: Math.round((hits / total) * 100), by, top: Math.round(r.top), h: Math.round(r.height),
  };
});
const press = async (key) => { await page.keyboard.press(key); await steady(); return focused(); };
const brief = (list) => list.map((e) => `${e.what} ${e.seen}%${e.ring ? '' : ' NO-RING'}${e.seen < 100 ? ` ${JSON.stringify(e.by)}` : ''}`);

async function axe(name) {
  const run = (scope, rules) => {
    const b = new AxeBuilder({ page }).include(scope);
    return (rules ? b.withRules(rules) : b.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])).analyze();
  };
  const r = await run('.s-shoppable-gallery');
  const left = [];
  for (const v of r.violations) {
    for (const node of v.nodes) {
      await page.locator(node.target[0]).first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await steady();
      const again = (await run(node.target[0], [v.id])).violations.length > 0;
      left.push({ id: v.id, impact: v.impact, target: node.target[0], html: node.html.slice(0, 140), why: node.failureSummary.slice(0, 200), atRest: again });
    }
  }
  report(!left.some((v) => v.atRest) && r.passes.length > 0, `axe:${name}`, {
    violations: left, passes: r.passes.length, incomplete: r.incomplete.map((v) => `${v.id}x${v.nodes.length}:${v.nodes[0].target[0].slice(-60)}`), axe: r.testEngine.version,
  });
}

/** Đo nút: cỡ, nằm trong ảnh, chữ bị cắt, tương phản chữ và viền focus (màu quy về sRGB qua canvas). */
const measureButtons = () => page.evaluate(() => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
  return [...document.querySelectorAll('.b-gallery-image__button')].map((b) => {
    const s = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    const i = b.closest('.b-gallery-image__media').querySelector('img').getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(b);
    const t = range.getBoundingClientRect();
    const probe = document.createElement('i'); probe.style.color = 'var(--stf-scheme-bg)'; b.append(probe);
    const band = rgba(getComputedStyle(probe).color); probe.remove();
    const bg = rgba(s.backgroundColor);
    const n = (v) => Math.round(v * 10) / 10;
    return {
      text: b.textContent.trim(), w: n(r.width), h: n(r.height), font: s.fontSize, img: [n(i.width), n(i.height)],
      inImage: r.left >= i.left - 0.5 && r.right <= i.right + 0.5 && r.top >= i.top - 0.5 && r.bottom <= i.bottom + 0.5,
      clipped: t.left < r.left - 0.5 || t.right > r.right + 0.5 || t.top < r.top - 0.5 || t.bottom > r.bottom + 0.5,
      bgAlpha: bg[3], text2bg: ratio(rgba(s.color), bg), ring: `${s.outlineStyle} ${s.outlineWidth} +${s.outlineOffset}`, ring2band: ratio(rgba(s.outlineColor), band), shadow: s.boxShadow,
    };
  });
});

async function walk(name, limit, start, keep) {
  for (const key of ['Tab', 'Shift+Tab']) {
    await start(key);
    const seen = [];
    let last = null;
    for (let i = 0; i < limit; i += 1) {
      last = await press(key);
      if (!keep(last)) break;
      seen.push(last);
    }
    const bad = seen.filter((e) => e.seen === 0 || !e.ring);
    report(seen.length > 0 && !bad.length, `${name}:${key}`, { stops: seen.length, bad: brief(bad), path: brief(seen), endedAt: last && last.what });
  }
}

async function dialogWalk(n, count) {
  await fresh();
  await open(n);
  const first = await focused();
  await send(n);
  await finish(n);
  const stops = await dialog(n).evaluate((d) => [...d.querySelectorAll('a[href],button,select,[tabindex="0"]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').length);
  if (BREAK === 'leak') await dialog(n).evaluate((d) => { d.close(); d.show(); });
  for (const key of ['Tab', 'Shift+Tab']) {
    await dialog(n).locator('.overlay-dialog__close').focus();
    const seen = [];
    // Hai vòng: qua hết hộp thoại rồi trở lại, để thấy focus có ra trang phía sau không (ra thanh công cụ trình duyệt = body).
    for (let i = 0; i < stops * 2 + 2; i += 1) seen.push(await press(key));
    const outside = seen.filter((e) => !e.inDialog && !e.body);
    const inside = seen.filter((e) => e.inDialog);
    const bad = inside.filter((e) => e.seen === 0 || !e.ring);
    report(inside.length >= stops && !outside.length && !bad.length, `keys:dialog${count}:${key}`, {
      stops, visited: new Set(inside.map((e) => e.what)).size, toBrowser: seen.filter((e) => e.body).length, outside: outside.map((e) => e.what), bad: brief(bad),
      partly: brief(inside.filter((e) => e.seen < 100)).slice(0, 8), firstFocus: first.what,
    });
  }
  await shot(`keys-dialog${count}`);
  if (BREAK === 'leak') return;
  await close(n);
  const back = await focused();
  report(back.what.includes(`Shop ${count} products`) && back.ring && back.seen > 0, `keys:dialog${count}:esc-returns`, { back: back.what, seen: back.seen });
}

async function obscured(name, zoom) {
  await fresh({ zoom });
  await showNotice(name);
  await shot(`${name}-notice`);
  // Đi từng bước: lên từ link đầu của g2 tới link trong notice, và xuống từ link trong notice.
  await walk(`${name}:steps`, 12, async (key) => {
    const from = key === 'Tab' ? section().locator('[data-product-set-notice] a') : section(1).locator('a').first();
    await from.focus();
    await steady();
  }, (e) => e.s === 0 && !e.inNotice);
  // Quét: mọi vị trí cuộn ban đầu còn thấy được nút xuất phát.
  const stops = [section().locator('.b-gallery-image__link'), opener(0), opener(1)];
  const labels = ['link', 'shop3', 'shop6'];
  for (const [from, to, key] of [[1, 0, 'Shift+Tab'], [2, 1, 'Shift+Tab'], [0, 1, 'Tab'], [1, 2, 'Tab']]) {
    const top = await stops[from].evaluate((e) => e.getBoundingClientRect().top + scrollY);
    const screen = await page.evaluate(() => innerHeight);
    let worst = null; let n = 0; const hidden = [];
    for (let y = 20; y < screen - 20; y += 40) {
      await stops[from].evaluate((e) => e.focus({ preventScroll: true }));
      await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), top - y);
      await steady();
      const e = await press(key);
      if (!(await stops[to].evaluate((x) => x === document.activeElement))) throw new Error(`sweep ${labels[from]}>${labels[to]}: focus at ${e.what}`);
      n += 1;
      const entry = { startTop: y, seen: e.seen, top: e.top, h: e.h, by: e.by };
      if (e.seen === 0) hidden.push(entry);
      if (!worst || e.seen < worst.seen) { worst = entry; await shot(`${name}-worst-${labels[from]}-${labels[to]}`); }
    }
    report(n > 5 && !hidden.length, `${name}:sweep:${labels[from]}>${labels[to]}`, { positions: n, hidden, worst });
  }
}

const CASES = {
  async axe() {
    await fresh();
    await axe('rest');
    for (const [n, count] of [[0, 3], [1, 6]]) {
      await open(n);
      const items = await form(n).locator('[data-set-item]').count();
      if (items !== count) report(false, `axe:dialog${count}-items`, { items });
      await axe(`dialog${count}`);
      await shot(`axe-dialog${count}`);
      if (n === 0) { await send(0); await finish(0); await axe('dialog3-error'); }
      await close(n);
    }
    await fresh();
    await showNotice('axe');
    await axe('notice');
  },

  async button() {
    await fresh();
    const judge = (list) => list.length === 3 && list.every((b) => b.h >= 44 && b.w >= 44 && b.inImage && !b.clipped && b.bgAlpha === 255 && b.text2bg >= 4.5);
    const rest = await measureButtons();
    report(judge(rest), 'button:rest', rest);
    if (!isTouch) {
      await opener(0).hover();
      await settle(page);
      const hover = (await measureButtons())[0];
      report(hover.bgAlpha === 255 && hover.text2bg >= 4.5, 'button:hover', hover);
      await page.mouse.move(1, 1);
    }
    await section().locator('.b-gallery-image__link').focus();
    await press('Tab');
    await settle(page);
    const focus = (await measureButtons())[0];
    report(focus.ring2band >= 3 && focus.text2bg >= 4.5 && !focus.ring.startsWith('none') && focus.shadow !== 'none', 'button:focus', focus);
    await shot('button-focus');
  },

  async zoom() {
    await fresh({ zoom: true });
    const list = await measureButtons();
    report(list.length === 3 && list.every((b) => b.inImage && !b.clipped && b.h >= 44), 'zoom:200', list);
    await opener(0).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await steady();
    await shot('zoom');
  },

  async reflow() {
    await fresh();
    const over = () => page.evaluate(() => ({
      doc: document.documentElement.scrollWidth, view: document.documentElement.clientWidth,
      out: [...document.querySelectorAll('.s-shoppable-gallery *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('dialog:not([open]), .visually-hidden') && (r.right > document.documentElement.clientWidth + 0.5 || r.left < -0.5); }).map((e) => String(e.className)).slice(0, 5),
    }));
    const rest = await over();
    report(rest.doc <= rest.view && !rest.out.length, 'reflow:rest', rest);
    await shot('reflow');
    for (const n of [0, 1]) {
      await open(n);
      const inside = await dialog(n).evaluate((d) => { const b = d.querySelector('.overlay-dialog__body'); return { body: b.scrollWidth, view: b.clientWidth, dialog: d.getBoundingClientRect().width }; });
      report(inside.body <= inside.view, `reflow:dialog${n ? 6 : 3}`, inside);
      await close(n);
    }
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-block-end: 2em !important }' });
    await settle(page);
    const spaced = await over();
    const list = await measureButtons();
    report(spaced.doc <= spaced.view && !spaced.out.length && list.every((b) => b.inImage && !b.clipped), 'reflow:text-spacing', { ...spaced, buttons: list.map((b) => [b.text, b.w, b.h, b.inImage, b.clipped]) });
  },

  async keys() {
    await fresh();
    // Vào từ ngoài: nút dò đặt ngay trước g1 (Tab) hoặc ngay sau g3 (Shift+Tab), rồi đi hết ba section.
    await walk('keys:sections', 30, async (key) => {
      await page.evaluate((k) => {
        const all = [...document.querySelectorAll('.s-shoppable-gallery')];
        const host = k === 'Tab' ? all[0] : all[2];
        document.querySelector('#qa-probe')?.remove();
        const b = document.createElement('button'); b.id = 'qa-probe'; b.textContent = 'probe';
        b.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden';
        host.closest('[id^="shopify-section-"]')[k === 'Tab' ? 'before' : 'after'](b);
        b.focus();
      }, key);
      await steady();
    }, (e) => e.s >= 0);
    await dialogWalk(0, 3);
    await dialogWalk(1, 6);
  },

  async obscured() { await obscured('obscured', false); },
  async obscured200() { await obscured('obscured200', true); },

  async names() {
    await fresh();
    const buttons = await page.locator('.b-gallery-image__button').evaluateAll((bs) => bs.map((b) => {
      const d = document.getElementById(b.getAttribute('commandfor'));
      return { text: b.textContent.trim().replace(/\s+/g, ' '), name: b.getAttribute('aria-label'), popup: b.getAttribute('aria-haspopup'), dialog: document.getElementById(d.getAttribute('aria-labelledby'))?.textContent.trim() };
    }));
    report(buttons.length === 3 && buttons.every((b) => b.text && b.name.startsWith(`${b.text}: `) && b.dialog === b.text && b.popup === 'dialog'), 'names:buttons', buttons);
    const links = await page.locator('.b-gallery-image__link').evaluateAll((as) => as.map((a) => ({ name: a.textContent.trim(), alt: a.querySelector('img').getAttribute('alt'), href: a.getAttribute('href') })));
    report(links.length === 2 && links.every((l) => l.name && l.alt === ''), 'names:links', links);
    const alts = await page.locator('.b-gallery-image__image').evaluateAll((is) => is.map((i) => i.getAttribute('alt')));
    report(alts.every((a) => a !== null), 'names:alt', { alts });
    info('names:tree', (await section().ariaSnapshot()).split('\n'));
    await open(0);
    const tree = (await dialog(0).ariaSnapshot()).split('\n');
    report(tree[0].includes('dialog "Shop 3 products"'), 'names:dialog', { tree });
  },
};

(async () => {
  const contextOptions = { viewport: { width, height: width < 768 ? 812 : 900 }, ...(isTouch ? { isMobile: true, hasTouch: true } : {}) };
  const preview = await openPreview({ path: PATH, browserName: engine, contextOptions });
  page = preview.page;
  page.setDefaultTimeout(15000);
  page.on('response', (r) => { try { check429(r.status(), r.url()); } catch (e) { console.error(e.message); } });
  page.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 160)));
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('newsletter-popup').forEach((n) => n.remove())));
  await page.route('**/cart/add.js', async (route) => {
    net.hits += 1;
    await net.gate;
    await route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: LONG_REFUSAL }) });
  });
  try {
    for (const name of names) {
      try { await CASES[name](); } catch (e) {
        if (/429|PASSWORD|net::|fixture/.test(e.message)) throw e;
        report(false, name, { error: e.message.slice(0, 300) });
        await shot(`${name}-fail`);
      }
    }
  } finally { await preview.browser.close(); }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ENV', e.message.slice(0, 400)); process.exit(2); });
