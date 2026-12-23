/**
 * collection-facets-price.cjs — PRD-22 Task.03b: thanh trượt giá, ô số giá, nút Show.
 *   timeout 110 env QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/collection-facets-price.cjs <price|show> [--width 1440|375] [--browser chromium|webkit] [--case a,b] [--break tên] [--shot thư-mục]
 * price: drag,cross,ends (T03b-N1) · tab,enter,invalid,mixed,erase (T03b-N2). show: show (T03b-N3).
 * 375 = ngữ cảnh chạm; Chromium kéo bằng sự kiện chạm CDP.
 * --break (đối chứng âm, sửa JS qua page.route, phải ra FAIL): drag-live, no-clamp, no-ends, no-tidy, enter-submit, no-reveal, native-show.
 * In "PASS|FAIL|ERR|INFO ca rộng trình duyệt {số}". Thoát 0 PASS; 1 FAIL; 2 ERR.
 */
const fs = require('fs');
const path = require('path');
const qa = require('./preview.cjs');

const F1 = '/collections/all';
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : fallback);
const mode = argv[0];
const width = Number(opt('width', 1440));
const browserName = opt('browser', 'chromium');
const broken = opt('break', '');
const shotDir = opt('shot', '');
const small = width < 768;
const ALL = { price: ['drag', 'cross', 'ends', 'tab', 'enter', 'invalid', 'mixed', 'erase'], show: ['show'] };
const cases = opt('case', '') ? opt('case').split(',') : ALL[mode];

const BREAKS = {
  'drag-live': ['if (control.matches(THUMB)) slide(parts, control, this.tie);', 'if (control.matches(THUMB)) { slide(parts, control, this.tie); this.send(); }'],
  'no-clamp': ['const kept = isMin ?', 'const kept = value; void isMin ?', "if (price !== '' && other.field.value !== '')", 'if (false)'],
  'no-ends': ["percent === end ? '' :", "false ? '' :"],
  'no-tidy': ['tidy(field) {', 'tidy(field) { return;'],
  'enter-submit': ['event.preventDefault(); // implicit', '// implicit'],
  'no-reveal': ['revealResults() {', 'revealResults() { return;'],
  'native-show': ['onApply(event) {', 'onApply(event) { return;']
};

let failed = 0;
let errored = 0;
const report = (status, name, data) => {
  if (status === 'FAIL') failed += 1;
  if (status === 'ERR') errored += 1;
  console.log([status, name, width, browserName, broken ? 'break=' + broken : '', JSON.stringify(data)].filter(Boolean).join(' '));
};
const verdict = (name, checks, data) => {
  const bad = Object.keys(checks).filter((k) => !checks[k]);
  report(bad.length ? 'FAIL' : 'PASS', name, { ...(bad.length ? { failed: bad } : {}), ...data });
};

let page;
const net = { sections: [], documents: 0, inflight: new Set(), errors: [] };
let patched = 0;
let heldThumbs = null;
const priceParams = () => Object.fromEntries([...new URL(page.url()).searchParams].filter(([k]) => k.startsWith('filter.v.price.')));
const dialog = () => page.locator('dialog[id^="FacetDrawer-"]').first();
const button = () => page.locator('[commandfor^="FacetDrawer-"][command="show-modal"]').first();
const isOpen = () => dialog().evaluate((d) => d.open);

async function idle(quiet = 900) {
  const begun = Date.now();
  let since = Date.now();
  while (Date.now() - begun < 12000 && Date.now() - since < quiet) {
    if (net.inflight.size) since = Date.now();
    await page.waitForTimeout(100);
  }
  await qa.settle(page).catch(() => {});
}

const state = () => page.evaluate(() => {
  const root = document.querySelector('collection-facets');
  const range = root.querySelector('[data-facets-range]');
  const q = (s) => root.querySelector(s);
  return {
    highest: Number(range.dataset.highestPrice),
    thumbs: [Number(q('[data-facets-thumb="min"]').value), Number(q('[data-facets-thumb="max"]').value)],
    fields: [q('[name$=".price.gte"]').value, q('[name$=".price.lte"]').value],
    text: [q('[data-facets-thumb="min"]').getAttribute('aria-valuetext'), q('[data-facets-thumb="max"]').getAttribute('aria-valuetext')]
  };
});

// thumbs follow the fields, the two never cross, and the URL carries exactly the fields
function consistent(s) {
  const pct = (v, end) => (v === '' ? end : Math.round((Number(v) / s.highest) * 100));
  const url = priceParams();
  const same = (key, v) => (v === '' ? !url[key] : Number(url[key]) === Number(v));
  return {
    thumbsMatchFields: s.thumbs[0] === pct(s.fields[0], 0) && s.thumbs[1] === pct(s.fields[1], 100),
    noCross: s.thumbs[0] <= s.thumbs[1] && (s.fields.includes('') || Number(s.fields[0]) <= Number(s.fields[1])),
    urlMatchesFields: same('filter.v.price.gte', s.fields[0]) && same('filter.v.price.lte', s.fields[1])
  };
}

async function openDrawer() {
  if (!(await isOpen())) {
    await button().click();
    await dialog().and(page.locator('[open]')).waitFor({ timeout: 3000 });
    await qa.settle(page);
  }
}
async function openGroup(locator) {
  const group = locator.locator('xpath=ancestor::details[1]');
  if ((await group.count()) && !(await group.evaluate((el) => el.open))) await group.locator('summary').first().click();
  await qa.settle(page);
}

async function fresh(target = F1) {
  await qa.safeGoto(page, qa.STORE + target, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password');
  await page.waitForFunction(() => customElements.get('collection-facets'), null, { timeout: 8000 });
  await openDrawer();
  await openGroup(dialog().locator('[data-facets-range]'));
  await dialog().locator('[data-facets-range]').evaluate((el) => el.closest('details').scrollIntoView({ block: 'center' }));
  // the module is loaded by intent; wait so that counts are not those of the replay queue
  await dialog().locator('[data-facets-range]').dispatchEvent('pointerover');
  await page.waitForFunction(() => document.querySelector('collection-facets').api, null, { timeout: 10000 });
  await qa.settle(page);
  net.sections.length = 0;
  net.documents = 0;
  net.errors.length = 0;
}

// drags a handle to the position of value "to" (0-100); returns the section requests sent while still held
async function drag(side, to) {
  const thumb = dialog().locator(`[data-facets-thumb="${side}"]`);
  const box = await thumb.boundingBox();
  const value = Number(await thumb.inputValue());
  const size = Math.min(box.height, 28);
  const at = (v) => box.x + size / 2 + ((box.width - size) * v) / 100;
  const y = box.y + box.height / 2;
  const from = at(value);
  const end = to <= 0 ? box.x - 30 : to >= 100 ? box.x + box.width + 30 : at(to);
  const before = net.sections.length;
  if (small && browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', from);
    for (let i = 1; i <= 10; i += 1) { await touch('touchMove', from + ((end - from) * i) / 10); await page.waitForTimeout(80); }
    await page.waitForTimeout(900);
    const held = net.sections.length - before;
    heldThumbs = (await state()).thumbs;
    await touch('touchEnd');
    await cdp.detach();
    return held;
  }
  await page.mouse.move(from, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) { await page.mouse.move(from + ((end - from) * i) / 10, y); await page.waitForTimeout(80); }
  await page.waitForTimeout(900);
  const held = net.sections.length - before;
    heldThumbs = (await state()).thumbs;
  await page.mouse.up();
  return held;
}

async function dragStep(side, to) {
  const before = net.sections.length;
  const was = (await state()).thumbs;
  const held = await drag(side, to);
  await idle();
  const s = await state();
  return { held, heldThumbs, total: net.sections.length - before, was, s };
}

async function typeInto(index, text, key) {
  const field = dialog().locator(index ? '[name$=".price.lte"]' : '[name$=".price.gte"]');
  await field.click();
  await field.press('Control+a');
  await field.pressSequentially(text, { delay: 40 });
  if (key) await field.press(key);
  return field;
}

const CASES = {
  async drag() {
    await fresh();
    for (const [side, to, i] of [['min', 10, 0], ['max', 90, 1]]) {
      const r = await dragStep(side, to);
      const price = Number(((r.s.thumbs[i] * r.s.highest) / 100).toFixed(2));
      verdict('drag-' + side, {
        noneWhileHeld: r.held === 0,
        oneOnRelease: r.total === 1,
        moved: Math.abs(r.s.thumbs[i] - to) <= 3,
        fieldIsHandle: Number(r.s.fields[i]) === price,
        open: await isOpen(),
        ...consistent(r.s)
      }, { held: r.held, total: r.total, thumbs: r.s.thumbs, fields: r.s.fields, text: r.s.text, highest: r.s.highest, url: priceParams(), errors: net.errors });
    }
    if (shotDir) {
      fs.mkdirSync(shotDir, { recursive: true });
      await qa.settle(page);
      await page.screenshot({ path: path.join(shotDir, `price-${width}-${browserName}.png`) });
    }
  },
  async cross() {
    await fresh();
    await dragStep('max', 60);
    const a = await dragStep('min', 90);
    verdict('cross-min-over-max', { stops: a.s.thumbs[0] === a.s.thumbs[1] && a.s.thumbs[1] === a.was[1], oneRequest: a.total === 1, noneWhileHeld: a.held === 0, stopsWhileHeld: a.heldThumbs[0] === a.was[1], ...consistent(a.s) },
      { thumbs: a.s.thumbs, heldThumbs: a.heldThumbs, fields: a.s.fields, held: a.held, total: a.total });
    // tied handles: dragging left again must still give an ordered range
    const b = await dragStep('max', 30);
    verdict('drag-from-tie', { ordered: b.s.thumbs[0] < b.s.thumbs[1], oneRequest: b.total === 1, ...consistent(b.s) }, { thumbs: b.s.thumbs, fields: b.s.fields, total: b.total });
    await dragStep('min', 0);
    await dragStep('max', 100);
    await dragStep('min', 40);
    const c = await dragStep('max', 10);
    verdict('cross-max-under-min', { stops: c.s.thumbs[0] === c.s.thumbs[1] && c.s.thumbs[0] === c.was[0], stopsWhileHeld: c.heldThumbs[1] === c.was[0], oneRequest: c.total === 1, ...consistent(c.s) },
      { thumbs: c.s.thumbs, fields: c.s.fields, total: c.total, errors: net.errors });
  },
  async ends() {
    await fresh();
    await dragStep('min', 20);
    await dragStep('max', 80);
    const had = Object.keys(priceParams()).length;
    await dragStep('min', 0);
    const r = await dragStep('max', 100);
    verdict('ends-no-param', { had2: had === 2, atEnds: r.s.thumbs[0] === 0 && r.s.thumbs[1] === 100, fieldsEmpty: r.s.fields.join('') === '', noPriceParam: !page.url().includes('filter.v.price') },
      { thumbs: r.s.thumbs, fields: r.s.fields, search: new URL(page.url()).search, errors: net.errors });
  },
  async tab() { await keyCase('Tab', 0, '1000000'); },
  async enter() { await keyCase('Enter', 1, '3000000'); },
  async invalid() {
    for (const [name, setup, index, text] of [
      ['from-over-to', '2000000', 0, '5000000'],
      ['to-under-from', null, 1, '100'],
      ['negative', null, 0, '-5'],
      ['over-highest', null, 1, '999999999'],
      ['from-over-highest', null, 0, '999999999']
    ]) {
      await fresh();
      if (setup) { await typeInto(1, setup, 'Tab'); await idle(); }
      if (name === 'to-under-from') { await typeInto(0, '2000000', 'Tab'); await idle(); }
      net.sections.length = 0;
      await typeInto(index, text, 'Tab');
      await idle();
      const s = await state();
      verdict(name, { ...consistent(s), atMostOne: net.sections.length <= 1, withinHighest: s.fields.every((v) => v === '' || (Number(v) >= 0 && Number(v) <= s.highest)), open: await isOpen(), noErrors: !net.errors.length },
        { typed: text, fields: s.fields, thumbs: s.thumbs, highest: s.highest, requests: net.sections.length, errors: net.errors });
    }
  },
  async mixed() {
    await fresh();
    const box = dialog().locator('input[type="checkbox"][name*="color" i]:not(:disabled), input[type="checkbox"][name^="filter."]:not([name*="availability"]):not(:disabled)').first();
    await openGroup(box);
    const id = await box.getAttribute('id');
    const name = await box.getAttribute('name');
    await typeInto(0, '1000000');
    await page.locator(`label[for="${id}"]`).click();
    await idle();
    const s = await state();
    const checked = await page.locator('#' + id).isChecked();
    verdict('type-then-tick', { priceKept: Number(s.fields[0]) === 1000000, ticked: checked, urlHasBox: new URL(page.url()).searchParams.has(name), open: await isOpen(), noErrors: !net.errors.length, ...consistent(s) },
      { box: name, requests: net.sections.length, fields: s.fields, search: new URL(page.url()).search });
  },
  async erase() {
    await fresh();
    const start = page.url();
    let field = await typeInto(0, '12');
    await field.press('Backspace');
    await field.press('Backspace');
    await field.press('Tab');
    await idle();
    const first = { requests: net.sections.length, fields: (await state()).fields, sameUrl: page.url() === start, dirty: await page.evaluate(() => document.querySelector('collection-facets').isPriceDirty) };
    verdict('erase-empty-field', { nothingSent: first.requests === 0, sameUrl: first.sameUrl }, first);
    await typeInto(0, '1000000', 'Tab');
    await idle();
    net.sections.length = 0;
    field = dialog().locator('[name$=".price.gte"]');
    await field.click();
    await field.press('Control+a');
    await field.press('Backspace');
    await field.press('Tab');
    await idle();
    const s = await state();
    verdict('erase-applied-value', { oneRequest: net.sections.length === 1, fieldEmpty: s.fields[0] === '', noPriceParam: !page.url().includes('price.gte'), ...consistent(s) },
      { requests: net.sections.length, fields: s.fields, thumbs: s.thumbs, errors: net.errors });
  },
  async show() {
    await qa.safeGoto(page, qa.STORE + F1, { waitUntil: 'load' });
    await page.waitForFunction(() => customElements.get('collection-facets'), null, { timeout: 8000 });
    net.documents = 0;
    net.errors.length = 0;
    const geo = () => page.evaluate(() => {
      const r = document.querySelector('[data-facets-results]').getBoundingClientRect();
      const a = document.activeElement;
      return {
        scrollY: Math.round(scrollY), gridTop: Math.round(r.top), gridBottom: Math.round(r.bottom), vh: innerHeight,
        focusOnFilter: !!a && a.matches('[commandfor^="FacetDrawer-"][command="show-modal"]'),
        active: a ? a.tagName + '.' + String(a.className).split(' ')[0] : ''
      };
    });
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-facets-results]').getBoundingClientRect().bottom + scrollY - 100));
    await page.waitForTimeout(500);
    const scrolled = await geo();
    const inView = await button().evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
    if (inView) await button().click();
    else { await button().evaluate((el) => el.focus({ preventScroll: true })); await page.keyboard.press('Enter'); }
    await dialog().and(page.locator('[open]')).waitFor({ timeout: 3000 });
    await qa.settle(page);
    const box = dialog().locator('input[type="checkbox"][name^="filter."]:not([name*="availability"]):not(:disabled)').first();
    await openGroup(box);
    const id = await box.getAttribute('id');
    const labelBefore = (await dialog().locator('[data-facets-apply]').innerText()).trim();
    await page.locator(`label[for="${id}"]`).click();
    await page.waitForFunction(() => location.search.includes('filter.'), null, { timeout: 10000 });
    await idle();
    const label = (await dialog().locator('[data-facets-apply]').innerText()).trim();
    const count = (await page.locator('[data-facets-count]').first().textContent()).replace(/\s+/g, ' ').trim();
    const res = await qa.safeRequest(page.context().request, 'get', page.url());
    const server = await page.evaluate((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('[data-facets-apply-label]')?.textContent.trim(), await res.text());
    const beforeShow = await geo();
    const sent = net.sections.length;
    await dialog().locator('[data-facets-apply]').click();
    await page.waitForTimeout(1200);
    await idle();
    const after = await geo();
    const open = await isOpen();
    verdict('show', {
      wasPastGrid: scrolled.gridTop < 0,
      closed: !open,
      noPageLoad: net.documents === 0,
      focusOnFilter: after.focusOnFilter,
      gridTopInViewport: after.gridTop >= 0 && after.gridTop < after.vh,
      labelMatchesServer: label === server,
      labelCountMatches: (label.match(/\d+/) || [''])[0] === (count.match(/\d+/) || ['x'])[0],
      noErrors: !net.errors.length
    }, { buttonVisibleWhenScrolled: inView, labelBefore, label, server, count, scrolled: [scrolled.scrollY, scrolled.gridTop], beforeShow: [beforeShow.scrollY, beforeShow.gridTop], after: [after.scrollY, after.gridTop, after.vh], active: after.active, requestsByShow: net.sections.length - sent, documents: net.documents });
    if (shotDir) {
      fs.mkdirSync(shotDir, { recursive: true });
      await page.screenshot({ path: path.join(shotDir, `after-show-${width}-${browserName}.png`) });
    }
  }
};

async function keyCase(key, index, text) {
  await fresh();
  await typeInto(index, text);
  const whileTyping = net.sections.length;
  await page.keyboard.press(key);
  await idle();
  const s = await state();
  verdict(key.toLowerCase(), { noneWhileTyping: whileTyping === 0, oneRequest: net.sections.length === 1, open: await isOpen(), noPageLoad: net.documents === 0, valueKept: Number(s.fields[index]) === Number(text), noErrors: !net.errors.length, ...consistent(s) },
    { requests: net.sections.length, documents: net.documents, fields: s.fields, thumbs: s.thumbs, search: new URL(page.url()).search });
}

(async () => {
  if (!cases || (broken && !BREAKS[broken])) throw new Error('cách dùng: xem đầu file');
  const opened = await qa.openPreview({ path: '/', browserName, viewport: { width, height: small ? 812 : 900 }, contextOptions: small ? { hasTouch: true } : {} });
  page = opened.page;
  page.setDefaultTimeout(10000);
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) net.documents += 1;
    if (/[?&]section_id=/.test(r.url())) { net.sections.push(r.url()); net.inflight.add(r); }
  });
  for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => net.inflight.delete(r));
  page.on('pageerror', (e) => net.errors.push(e.message.slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error') net.errors.push(m.text().slice(0, 160) + ' @' + (m.location().url || '').slice(-60)); });
  page.on('response', (r) => { if (r.status() === 429) report('ERR', '429', { url: r.url() }); });
  if (broken) {
    await page.route(/collection-facets\.js/, async (route) => {
      const res = await route.fetch();
      const body = await res.text();
      const list = BREAKS[broken];
      let out = body;
      let hits = 0;
      for (let i = 0; i < list.length; i += 2) {
        if (out.includes(list[i])) hits += 1;
        out = out.replace(list[i], list[i + 1]);
      }
      if (hits === list.length / 2) patched += 1;
      await route.fulfill({ response: res, body: out });
    });
  }
  for (const name of cases) {
    try {
      await CASES[name]();
    } catch (e) {
      report('ERR', name, { error: e.message.split('\n')[0] });
    }
  }
  if (broken && !patched) report('ERR', 'break', { error: 'không chèn được bản hỏng' });
  await opened.browser.close();
  process.exit(errored ? 2 : failed ? 1 : 0);
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(2); });
