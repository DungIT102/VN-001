/**
 * collection-facets-price-a11y.cjs — PRD-22 T03b-A1: a11y của thanh trượt giá trên /collections/all (Chromium).
 *   timeout 110 env QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/collection-facets-price-a11y.cjs <keys|ring|tie|full|reflow> <1440|375|320> <thư-mục-ảnh> [--break tên]
 * keys: tên/aria-valuetext, Arrow/Home/End, giữ mũi tên, vùng chạm, axe bảng lọc. ring: vòng focus + tương phản pixel,
 * thường và forced-colors. tie: hai tay cầm trùng chỗ (chuột; 375 = chạm CDP) + bàn phím. full: axe toàn trang + id trùng
 * + focus sau lọc/sắp xếp. reflow: cuộn ngang trong bảng lọc.
 * --break (đối chứng âm, phải ra FAIL): no-settle, small-thumb, no-ring, faint-ring, no-fc, wide, no-tie, drop-focus, dup-id, no-name.
 */
const path = require('path');
const fs = require('fs');
const qa = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default;

const argv = process.argv.slice(2);
const [mode, w, out] = argv;
const width = Number(w);
const small = width < 768;
const broken = argv.includes('--break') ? argv[argv.indexOf('--break') + 1] : '';

const CSS_BREAKS = {
  'small-thumb': '.facet-filters__range-input::-webkit-slider-thumb{width:16px!important;height:16px!important}',
  'no-ring': '.facet-filters__range-input:focus-visible::-webkit-slider-thumb{outline:none!important}',
  'faint-ring': '.facet-filters__range-input:focus-visible::-webkit-slider-thumb{outline-color:#ddd!important}',
  'no-fc': '@media (forced-colors: active){.facet-filters__range::before{background:Canvas!important}.facet-filters__range-input::-webkit-slider-thumb{forced-color-adjust:none;border-color:Canvas!important;background:Canvas!important}}',
  wide: '.facet-filters__price{width:600px!important}',
};
const JS_BREAKS = {
  'no-settle': ['if (!this.isStepping) return this.send();', 'return this.send();'],
  'no-tie': ['this.tie = min.thumb.value === max.thumb.value ? Number(min.thumb.value) : null;', 'this.tie = null;'],
};

let page;
let requests = 0;
const inflight = new Set();
let failed = 0;
const say = (status, name, data) => {
  if (status === 'FAIL') failed += 1;
  console.log([status, name, width, broken ? 'break=' + broken : '', JSON.stringify(data)].filter(Boolean).join(' '));
};
const check = (name, ok, data) => say(ok ? 'PASS' : 'FAIL', name, data);

async function idle(quiet = 1000) {
  const begun = Date.now();
  let since = Date.now();
  while (Date.now() - begun < 12000 && Date.now() - since < quiet) {
    if (inflight.size) since = Date.now();
    await page.waitForTimeout(100);
  }
  await qa.settle(page);
}

const dialog = () => page.locator('dialog[id^="FacetDrawer-"]').first();
const thumb = (side) => dialog().locator(`[data-facets-thumb="${side}"]`);
const summary = () => dialog().locator('[data-facets-range]').locator('xpath=ancestor::details[1]').locator('summary').first();

async function open(query = '') {
  await qa.safeGoto(page, qa.STORE + '/collections/all' + query, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('bị đẩy về /password');
  await page.waitForFunction(() => customElements.get('collection-facets'), null, { timeout: 8000 });
  if (CSS_BREAKS[broken]) await page.addStyleTag({ content: CSS_BREAKS[broken] });
  await drawer();
}
async function drawer() {
  await page.locator('[commandfor^="FacetDrawer-"][command="show-modal"]').first().click();
  await dialog().and(page.locator('[open]')).waitFor({ timeout: 3000 });
  await qa.settle(page);
  const details = dialog().locator('[data-facets-range]').locator('xpath=ancestor::details[1]');
  if (!(await details.evaluate((d) => d.open))) await summary().click();
  await dialog().locator('[data-facets-range]').dispatchEvent('pointerover');
  await page.waitForFunction(() => document.querySelector('collection-facets').api, null, { timeout: 10000 });
  await dialog().locator('[data-facets-range]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await qa.settle(page);
  requests = 0;
}

const state = () => page.evaluate(() => {
  const r = document.querySelector('collection-facets [data-facets-range]');
  const t = [...r.querySelectorAll('input')];
  const form = r.closest('form');
  const a = document.activeElement;
  return {
    thumbs: t.map((i) => Number(i.value)),
    fields: ['gte', 'lte'].map((k) => form.querySelector(`[name$=".price.${k}"]`).value),
    text: t.map((i) => i.getAttribute('aria-valuetext')),
    focus: a.dataset?.facetsThumb || a.tagName,
    search: location.search,
  };
});

async function axNode(side) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `dialog[id^="FacetDrawer-"] [data-facets-thumb="${side}"]` });
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  await cdp.detach();
  const n = nodes[0];
  const prop = (k) => n.properties?.find((p) => p.name === k)?.value?.value;
  return { role: n.role?.value, name: n.name?.value, value: n.value?.value, valuetext: prop('valuetext'), min: prop('valuemin'), max: prop('valuemax') };
}

async function axe(label, include) {
  await qa.settle(page);
  let builder = new AxeBuilder({ page });
  if (include) builder = builder.include(include);
  const r = await builder.analyze();
  check('axe-' + label, r.violations.length === 0, {
    violations: r.violations.map((v) => [v.id, v.impact, v.nodes.slice(0, 3).map((n) => n.target.join(' '))]),
    passes: r.passes.length, incomplete: r.incomplete.map((v) => [v.id, v.nodes.length]),
  });
}

// Tab from the group summary, so that :focus-visible applies
async function tabTo(side) {
  await summary().focus();
  await page.keyboard.press('Tab');
  if (side === 'max') await page.keyboard.press('Tab');
  return (await state()).focus === side;
}

const MODES = {
  async keys() {
    await open();
    if (broken === 'no-name') await page.evaluate(() => document.querySelectorAll('.facet-filters__range label').forEach((l) => l.remove()));
    const lang = await page.evaluate(() => ({ lang: document.documentElement.lang, hint: document.querySelector('dialog [data-facets-price-hint]').textContent.trim(), from: document.querySelector('dialog [name$=".price.gte"]').placeholder }));
    say('INFO', 'lang', lang);
    for (const side of ['min', 'max']) {
      const n = await axNode(side);
      const attr = await thumb(side).getAttribute('aria-valuetext');
      check('name-' + side, n.role === 'slider' && !!n.name && /\p{Sc}\s?\d|\d\s?\p{Sc}/u.test(attr || ''), { role: n.role, name: n.name, attr });
    }
    check('tab-order', (await tabTo('min')), { after: 'summary' });
    await page.keyboard.press('Tab');
    check('tab-order-max', (await state()).focus === 'max', {});
    await page.keyboard.press('Tab');
    check('tab-leaves', (await state()).focus !== 'max', { next: await page.evaluate(() => document.activeElement.name || document.activeElement.tagName) });
    for (const [side, i, keys] of [['min', 0, ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'End', 'Home']], ['max', 1, ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']]]) {
      await open();
      await tabTo(side);
      const log = [];
      let ok = true;
      for (const key of keys) {
        const before = (await state()).thumbs[i];
        await page.keyboard.press(key);
        await idle(800);
        const s = await state();
        const now = s.thumbs[i];
        const up = ['ArrowRight', 'ArrowUp', 'PageUp', 'End'].includes(key);
        // at its own end a key pointing further out has nothing to do
        const atEnd = up ? before === 100 : before === 0;
        const moved = atEnd ? now === before : up ? now > before : now < before;
        if (!moved || s.focus !== side) ok = false;
        log.push([key, before, now, s.text[i], s.focus]);
      }
      check('keys-' + side, ok, log);
    }
    await open();
    await tabTo('min');
    for (let i = 0; i < 5; i += 1) { await page.keyboard.down('ArrowRight'); await page.waitForTimeout(i ? 60 : 500); }
    const during = requests;
    await page.keyboard.up('ArrowRight');
    await idle(1500);
    let s = await state();
    check('hold-5', requests === 1 && s.thumbs[0] === 5 && s.focus === 'min', { during, requests, thumbs: s.thumbs, focus: s.focus, search: s.search });
    requests = 0;
    for (let i = 0; i < 5; i += 1) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250); }
    await idle(1500);
    s = await state();
    check('press-5', requests === 1 && s.thumbs[0] === 10 && s.focus === 'min', { requests, thumbs: s.thumbs, focus: s.focus });
    await open();
    for (const side of ['min', 'max']) {
      const size = await thumb(side).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const cy = r.y + r.height / 2;
        const half = 14;
        const cx = r.x + half + ((r.width - 2 * half) * el.value) / 100;
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let x = cx - 30; x <= cx + 30; x += 0.5) if (document.elementFromPoint(x, cy) === el) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        const mx = (x0 + x1) / 2;
        for (let y = cy - 30; y <= cy + 30; y += 0.5) if (document.elementFromPoint(mx, y) === el) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return { w: x1 - x0 + 0.5, h: y1 - y0 + 0.5 };
      });
      check('target-' + side, size.w >= 24 && size.h >= 24, size);
    }
    await axe('drawer', 'dialog[id^="FacetDrawer-"]');
  },

  async ring() {
    fs.mkdirSync(out, { recursive: true });
    for (const forced of [null, 'light', 'dark']) {
      await page.emulateMedia(forced ? { forcedColors: 'active', colorScheme: forced } : { forcedColors: 'none', colorScheme: 'light' });
      await open();
      const tag = forced ? 'fc-' + forced : 'normal';
      for (const [label, keys] of [['apart', []], ['tie100', ['End']]]) {
        if (keys.length) { await tabTo('min'); await page.keyboard.press('End'); await idle(); }
        for (const side of ['min', 'max']) {
          await dialog().locator('[data-facets-range]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
          await tabTo(side);
          await qa.settle(page);
          const box = await dialog().locator('[data-facets-range]').boundingBox();
          const clip = { x: Math.max(0, box.x - 8), y: box.y - 8, width: box.width + 16, height: box.height + 16 };
          const focused = await page.screenshot({ clip, path: path.join(out, `${tag}-${label}-${side}-${width}${broken ? '-' + broken : ''}.png`) });
          await page.evaluate(() => document.activeElement.blur());
          await qa.settle(page);
          const rest = await page.screenshot({ clip });
          const px = await page.evaluate(async ([a, b, pos]) => {
            const load = async (d) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + d;
              await img.decode();
              const c = new OffscreenCanvas(img.width, img.height);
              const g = c.getContext('2d');
              g.drawImage(img, 0, 0);
              return g.getImageData(0, 0, img.width, img.height);
            };
            const A = await load(a), B = await load(b);
            const lum = (d, i) => [0, 1, 2].reduce((s, k) => { const v = d[i + k] / 255; return s + [0.2126, 0.7152, 0.0722][k] * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
            const ratio = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
            let changed = 0, strong = 0;
            const seen = [];
            for (let i = 0; i < A.data.length; i += 4) {
              if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) < 12) continue;
              changed += 1;
              const r = ratio(lum(A.data, i), lum(B.data, i));
              if (r >= 3) strong += 1;
              seen.push(r);
            }
            seen.sort((x, y) => x - y);
            // handle edge and track against the page background, from the unfocused shot
            const at = (x, y) => (Math.round(y) * B.width + Math.round(x)) * 4;
            const bg = lum(B.data, at(2, 2));
            const best = (x0, x1, y0, y1) => { let m = 1; for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) m = Math.max(m, ratio(lum(B.data, at(x, y)), bg)); return Number(m.toFixed(2)); };
            const cy = B.height / 2;
            return { changed, strong, median: seen.length ? Number(seen[seen.length >> 1].toFixed(2)) : 0, thumbEdge: best(pos - 13, pos - 9, cy - 3, cy + 3), trackMid: best(B.width / 2 - 2, B.width / 2 + 2, cy - 3, cy + 3) };
          }, [focused.toString('base64'), rest.toString('base64'), (box.x - clip.x) + 12 + (box.width - 24) * (await thumb(side).inputValue()) / 100]);
          check(`ring-${tag}-${label}-${side}`, px.changed >= 120 && px.strong >= 120, { changed: px.changed, strong3to1: px.strong, medianRatio: px.median });
          if (label === 'apart') check(`parts-${tag}-${side}`, px.thumbEdge >= 3 && px.trackMid >= 3, { thumbEdge: px.thumbEdge, trackMid: px.trackMid });
        }
      }
    }
  },

  async tie() {
    const setTie = async (at) => {
      await open(at === 50 ? '?filter.v.price.gte=' + Math.round(highest / 2) + '&filter.v.price.lte=' + Math.round(highest / 2) : '');
      if (at === 100) { await tabTo('min'); await page.keyboard.press('End'); await idle(); }
      if (at === 0) { await tabTo('max'); await page.keyboard.press('Home'); await idle(); }
      await dialog().locator('[data-facets-range]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await qa.settle(page);
      requests = 0;
    };
    await open();
    const highest = await dialog().locator('[data-facets-range]').evaluate((el) => Number(el.dataset.highestPrice));
    for (const [at, to] of [[0, 30], [50, 20], [50, 80], [100, 70]]) {
      await setTie(at);
      const start = await state();
      const box = await dialog().locator('[data-facets-range]').boundingBox();
      const x = (v) => box.x + 12 + ((box.width - 24) * v) / 100;
      const y = box.y + box.height / 2;
      const top = await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.dataset.facetsThumb, [x(at), y]);
      if (small) {
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, px) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y }] });
        await touch('touchStart', x(at));
        for (let i = 1; i <= 8; i += 1) await touch('touchMove', x(at + ((to - at) * i) / 8));
        await touch('touchEnd');
        await cdp.detach();
      } else {
        await page.mouse.move(x(at), y);
        await page.mouse.down();
        await page.mouse.move(x(to), y, { steps: 8 });
        await page.mouse.up();
      }
      await idle();
      const s = await state();
      const want = [Math.min(at, to), Math.max(at, to)];
      check(`tie-pointer-${at}-to-${to}`, start.thumbs[0] === at && start.thumbs[1] === at && Math.abs(s.thumbs[0] - want[0]) <= 3 && Math.abs(s.thumbs[1] - want[1]) <= 3, { start: start.thumbs, top, end: s.thumbs, requests, input: small ? 'touch' : 'mouse' });
    }
    for (const [side, key, i] of [['min', 'ArrowLeft', 0], ['max', 'ArrowRight', 1]]) {
      await setTie(50);
      await tabTo(side);
      await page.keyboard.press(key);
      await idle();
      const s = await state();
      check('tie-key-' + side, s.thumbs[i] === (i ? 51 : 49) && s.thumbs[1 - i] === 50 && s.focus === side, { thumbs: s.thumbs, focus: s.focus, requests });
    }
  },

  async full() {
    await open();
    const where = () => page.evaluate(() => {
      const a = document.activeElement;
      return { tag: a.tagName, what: (a.dataset.facetsThumb || a.name || a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40), body: a === document.body, inDialog: !!a.closest('dialog[open]') };
    });
    const ids = async (label) => {
      if (broken === 'dup-id') await page.evaluate(() => { const i = document.querySelector('dialog .facet-filters__input'); document.body.appendChild(Object.assign(document.createElement('i'), { id: i.id })); });
      const d = await page.evaluate(() => { const all = [...document.querySelectorAll('[id]')].map((e) => e.id); return { total: all.length, dup: [...new Set(all.filter((x, i) => all.indexOf(x) !== i))] }; });
      check('ids-' + label, d.dup.length === 0, { total: d.total, dup: d.dup.slice(0, 6) });
    };
    const focusOk = async (label, dialogExpected) => {
      if (broken === 'drop-focus') await page.evaluate(() => document.activeElement.blur());
      const f = await where();
      check('focus-' + label, !f.body && (!dialogExpected || f.inDialog), { ...f, requests, search: new URL(page.url()).search });
      requests = 0;
    };
    // arrow on a handle
    await tabTo('max');
    await page.keyboard.press('ArrowLeft');
    await idle();
    await focusOk('thumb', true);
    // price field, Enter
    await dialog().locator('[name$=".price.gte"]').focus();
    await page.keyboard.type('100000');
    await page.keyboard.press('Enter');
    await idle();
    await focusOk('price-enter', true);
    // checkbox, Space
    const box = dialog().locator('input[type="checkbox"][name^="filter."]:not([name*="availability"]):not(:disabled)').first();
    const details = box.locator('xpath=ancestor::details[1]');
    if (!(await details.evaluate((d) => d.open))) await details.locator('summary').first().click();
    await box.focus();
    await page.keyboard.press('Space');
    await idle();
    await focusOk('checkbox', true);
    await ids('filtered-open');
    await axe('filtered-open');
    // chip removal by keyboard
    await dialog().locator('[data-facets-chip]').first().focus();
    await page.keyboard.press('Enter');
    await idle();
    await focusOk('chip', true);
    await dialog().locator('[data-facets-clear]').first().focus();
    await page.keyboard.press('Enter');
    await idle();
    await focusOk('clear-all', true);
    // filter again, close, sort
    await box.focus();
    await page.keyboard.press('Space');
    await idle();
    await page.keyboard.press('Escape');
    await qa.settle(page);
    await focusOk('esc-close', false);
    await axe('filtered-closed');
    const sortButton = page.locator('[commandfor][command="show-modal"]:not([commandfor^="FacetDrawer-"]):has([data-facets-sort-label])').first();
    await sortButton.focus();
    await page.keyboard.press('Enter');
    await qa.settle(page);
    const link = page.locator('dialog[open] [data-facets-sort] a:not([aria-current="true"])').first();
    await link.focus();
    await page.keyboard.press('Enter');
    await idle();
    await focusOk('sort', false);
    await ids('sorted');
    await axe('sorted');
    await drawer();
    await axe('sorted-filter-open');
    await ids('sorted-filter-open');
  },

  async reflow() {
    fs.mkdirSync(out, { recursive: true });
    for (const query of ['', '?filter.v.price.gte=100000&filter.v.price.lte=200000']) {
      await open(query);
      const m = await page.evaluate(() => {
        const d = document.querySelector('dialog[id^="FacetDrawer-"]');
        const box = d.getBoundingClientRect();
        const scrollers = [d, ...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX + getComputedStyle(e).overflowY));
        const outside = [...d.querySelectorAll('.facet-filters__range input, .facet-filters__price input, .facet-filters__price-hint, .main-collection__chip, .main-collection__apply')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1); }).map((e) => e.className);
        return { vw: innerWidth, doc: document.documentElement.scrollWidth, dialog: [Math.round(box.left), Math.round(box.right)], scrollers: scrollers.map((e) => [e.className, e.scrollWidth, e.clientWidth]), outside };
      });
      check('reflow-' + (query ? 'applied' : 'default'), m.doc <= m.vw && !m.scrollers.length && !m.outside.length, m);
      await page.screenshot({ path: path.join(out, `reflow-${query ? 'applied' : 'default'}-${width}${broken ? '-' + broken : ''}.png`) });
    }
  },
};

(async () => {
  if (!MODES[mode] || !width || !out) throw new Error('cách dùng: xem đầu file');
  const opened = await qa.openPreview({ path: '/', viewport: { width, height: small ? 812 : 900 }, contextOptions: small ? { hasTouch: true } : {} });
  page = opened.page;
  page.setDefaultTimeout(8000);
  page.on('request', (r) => { if (/[?&]section_id=/.test(r.url())) { requests += 1; inflight.add(r); } });
  for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => inflight.delete(r));
  page.on('response', (r) => { if (r.status() === 429) say('FAIL', '429', { url: r.url() }); });
  if (JS_BREAKS[broken]) {
    await page.route(/collection-facets\.js/, async (route) => {
      const res = await route.fetch();
      const body = await res.text();
      const [from, to] = JS_BREAKS[broken];
      if (!body.includes(from)) say('FAIL', 'break-not-applied', {});
      await route.fulfill({ response: res, body: body.replace(from, to) });
    });
  }
  try {
    await MODES[mode]();
  } catch (e) {
    say('FAIL', 'ERR', { error: e.message.split('\n').slice(0, 3).join(' | ') });
  }
  await opened.browser.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(2); });
