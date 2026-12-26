/**
 * prd19b-info.cjs: PRD-19b (thông tin sản phẩm), các AC "M <ca>" trong docs/tasks/product-page-plus-b.md.
 *
 * Chạy (từ tools/):
 *   QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 STORE_PASSWORD=... node qa/prd19b-info.cjs <ca>
 *   base <thư-mục>           lưu mốc: vùng info, picker ở F và quick view của 5 sản phẩm QV
 *   base compare <thư-mục>   so với mốc (cả hai loại)
 *   quickview <thư-mục>      T01b-N2: quick view so mốc
 *   off <thư-mục>            T01b-N3: vùng info, picker ở Foff so mốc (cần templates/product.qa-product-info-off.json)
 *   stock | badges | meta | dialog | layout | shift
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi môi trường/script.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, guardRequest, check429, STORE } = require('./preview.cjs');

const [, , CASE, ...ARGS] = process.argv;
const F = 'qa-product-info';
const FOFF = 'qa-product-info-off';
const QS = 'qa-stock-states';
const QV = [QS, 'qa-ten-sizes', 'qa-missing-combo', 'qa-sold-out', 'strappy-back-midi-dress'];
const ID = { XS: '68910976008488', S: '68910976041256', M: '68910976074024', L: '68910976106792', XL: '68910976139560', '2XL': '68910976172328' };
const STOCK = {
  XS: { text: 'In stock', mod: 'in', level: 100 },
  S: { text: 'Only 3 left', mod: 'low', level: 15 },
  M: { text: 'Out of stock', mod: 'out', level: null },
  L: { text: 'In stock', mod: 'in', level: null },
  XL: { text: 'Available on backorder', mod: 'backorder', level: null },
  '2XL': { text: 'In stock', mod: 'in', level: 100 }
};
const NO_STOCK = 'thiếu .product-stock';

let failed = 0;
const check = (name, isOk, measured, limit) => {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${name} | đo: ${JSON.stringify(measured)} | ngưỡng: ${limit}`);
};
const info = (name, value) => console.log(`INFO ${name} | ${JSON.stringify(value)}`);
const near = (a, b, tolerance) => typeof a === 'number' && Math.abs(a - b) <= tolerance;

let session = null;
const pageErrors = [];

async function start(width = 1440, height = 900) {
  session = await openPreview({ path: `/products/${QS}?view=${F}`, viewport: { width, height }, noPopup: true });
  session.page.on('pageerror', (e) => pageErrors.push(e.message));
  return session.page;
}
const stop = async () => {
  if (session) await session.browser.close();
  session = null;
};

async function go(page, url) {
  const res = await safeGoto(page, `${STORE}${url}`, { waitUntil: 'load' });
  if (!res || res.status() !== 200 || page.url().includes('/password')) throw new Error(`ENV: ${url} trả ${res && res.status()} ${page.url()}`);
  await page.addStyleTag({ content: '#shopify-pc__banner, #shopify-pc__prefs { display: none !important; }' });
  await page.locator('.main-product').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}
const openVariant = (page, handle, variantId, view = F) => go(page, `/products/${handle}?view=${view}${variantId ? '&variant=' + variantId : ''}`);

// Bấm nhãn của một size trong picker (không cuộn), chờ vùng picker được thay
async function pickSize(page, size) {
  await page.evaluate((s) => {
    const label = [...document.querySelectorAll('.main-product [data-product-region="picker"] label')].find((l) => l.firstChild && l.textContent.replace(/\(.*\)/, '').trim() === s);
    if (!label) throw new Error('ENV: không có size ' + s);
    label.click();
  }, size);
  await page.waitForFunction((id) => {
    const picker = document.querySelector('.main-product [data-product-region="picker"]');
    return picker && picker.dataset.variantId === id && !document.querySelector('.main-product [aria-busy="true"]');
  }, ID[size], { timeout: 15000 });
  await settle(page);
}

/* ---------- mốc: base, quickview, off ---------- */

async function fetchHtml(page, url) {
  await guardRequest(`${STORE}${url}`);
  const res = await page.evaluate(async (u) => {
    const r = await fetch(u);
    return { status: r.status, url: r.url, text: await r.text() };
  }, url);
  check429(res.status, `${STORE}${url}`);
  if (res.status !== 200 || res.url.includes('/password')) throw new Error(`ENV: ${url} trả ${res.status} ${res.url}`);
  return res.text;
}

const normalize = (html) => html
  .replace(/template--\d+__/g, 'template--ID__')
  .replace(/\.(js|css)\?v=\d+/g, '.$1?v=V')
  .replace(/\s+/g, ' ')
  .replace(/ ?([<>]) ?/g, '$1')
  .replace(/></g, '>\n<')
  .trim();

async function regionHtml(page, handle, view) {
  const html = await fetchHtml(page, `/products/${handle}?view=${view}`);
  const regions = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    // info: mỗi khối _product-* là một vùng, nối theo thứ tự tài liệu
    const infos = [...doc.querySelectorAll('.main-product [data-product-region="info"]')];
    const picker = doc.querySelector('.main-product [data-product-region="picker"]');
    return [infos.map((el) => el.outerHTML).join('\n'), picker && picker.outerHTML];
  }, html);
  if (regions.some((r) => !r)) throw new Error(`ENV: ${handle} ${view} thiếu vùng info/picker`);
  return normalize(regions.join('\n'));
}

async function quickViewHtml(page, handle) {
  const html = await fetchHtml(page, `/products/${handle}?section_id=quick-view`);
  if (!html.includes('data-quick-view-content')) throw new Error(`ENV: ${handle} quick view không có data-quick-view-content`);
  return normalize(html);
}

function compareWith(name, file, now) {
  if (!fs.existsSync(file)) throw new Error('ENV: thiếu mốc ' + file);
  const a = fs.readFileSync(file, 'utf8').split('\n');
  const b = now.split('\n');
  const max = Math.max(a.length, b.length);
  let first = -1;
  for (let i = 0; i < max && first < 0; i++) if (a[i] !== b[i]) first = i;
  check(name, first < 0, first < 0 ? { dòng: b.length } : { dòng: first, mốc: (a[first] || '').slice(0, 160), nay: (b[first] || '').slice(0, 160) }, '0 khác');
}

const regionFile = (dir, handle) => path.join(dir, `region-${handle}.html`);
const qvFile = (dir, handle) => path.join(dir, `quickview-${handle}.html`);

async function runBase() {
  const isCompare = ARGS[0] === 'compare';
  const dir = isCompare ? ARGS[1] : ARGS[0];
  if (!dir) throw new Error('ENV: base <thư-mục> | base compare <thư-mục>');
  fs.mkdirSync(dir, { recursive: true });
  const page = await start();
  for (const handle of QV) {
    for (const [kind, file, now] of [
      ['info+picker', regionFile(dir, handle), await regionHtml(page, handle, F)],
      ['quick view', qvFile(dir, handle), await quickViewHtml(page, handle)]
    ]) {
      if (isCompare) compareWith(`base ${handle} ${kind}`, file, now);
      else {
        fs.writeFileSync(file, now);
        info('đã lưu', { file, bytes: now.length });
      }
    }
  }
}

async function runQuickview() {
  const dir = ARGS[0];
  if (!dir) throw new Error('ENV: quickview <thư-mục>');
  const page = await start();
  for (const handle of QV) compareWith(`quickview ${handle}`, qvFile(dir, handle), await quickViewHtml(page, handle));
}

async function runOff() {
  const dir = ARGS[0];
  if (!dir) throw new Error('ENV: off <thư-mục>');
  // Thiếu template thì Shopify trả template mặc định mà không báo lỗi
  if (!fs.existsSync(path.join(__dirname, '..', '..', 'templates', `product.${FOFF}.json`))) throw new Error(`ENV: thiếu templates/product.${FOFF}.json`);
  const page = await start();
  // Chỉ được khác: data-featured-media-id; dòng model không tính
  const drop = (html) => html
    .replace(/ ?data-featured-media-id="[^"]*"/g, '')
    .replace(/<(\w+)[^>]*class="[^"]*product-variant-picker__model[^"]*"[^>]*>[\s\S]*?<\/\1>\n?/g, '')
    .replace(/ >/g, '>');
  for (const handle of QV) {
    const file = regionFile(dir, handle);
    if (!fs.existsSync(file)) throw new Error('ENV: thiếu mốc ' + file);
    const tmp = drop(fs.readFileSync(file, 'utf8')).split('\n').map((l) => l.trim()).join('\n');
    const now = drop(await regionHtml(page, handle, FOFF)).split('\n').map((l) => l.trim()).join('\n');
    const a = tmp.split('\n');
    const b = now.split('\n');
    const i = Array.from({ length: Math.max(a.length, b.length) }, (_, n) => n).find((n) => a[n] !== b[n]);
    check(`off ${handle} info+picker`, i === undefined, i === undefined ? { dòng: b.length } : { dòng: i, mốc: (a[i] || '').slice(0, 160), nay: (b[i] || '').slice(0, 160) }, 'chỉ khác data-featured-media-id');
  }
}

/* ---------- stock, badges, meta ---------- */

const readStock = (page) => page.evaluate(() => {
  const boxes = [...document.querySelectorAll('.main-product .product-stock')];
  const box = boxes[0];
  if (!box) return null;
  const text = box.querySelector('.product-stock__text');
  const bar = box.querySelector('.product-stock__bar');
  const holder = bar && (bar.querySelector('[style*="--stf-product-stock-level"]') || bar);
  const raw = holder ? getComputedStyle(holder).getPropertyValue('--stf-product-stock-level').trim() : '';
  const n = parseFloat(raw);
  return {
    count: boxes.length,
    text: text ? text.textContent.replace(/\s+/g, ' ').trim() : null,
    mods: [...box.classList].filter((c) => c.startsWith('product-stock--')).map((c) => c.slice(15)),
    hasBar: !!bar,
    barHidden: bar ? !!bar.closest('[aria-hidden="true"]') : null,
    level: Number.isNaN(n) ? null : raw.endsWith('%') || n > 1 ? n : n * 100
  };
});

async function checkStock(page, size, how) {
  const want = STOCK[size];
  const name = `stock ${size} (${how})`;
  const got = await readStock(page);
  if (!got) return check(name, false, NO_STOCK, `"${want.text}"`);
  const isBarOk = want.level === null ? !got.hasBar : got.hasBar && got.barHidden && near(got.level, want.level, 0.5);
  check(name, got.count === 1 && got.text === want.text && got.mods.join() === want.mod && isBarOk, got,
    `"${want.text}", --${want.mod}, ${want.level === null ? '0 thanh' : 'thanh aria-hidden ' + want.level + '%'}`);
}

async function runStock() {
  const page = await start();
  for (const size of Object.keys(STOCK)) {
    await openVariant(page, QS, ID[size]);
    await checkStock(page, size, 'mở thẳng');
  }
  await openVariant(page, QS, ID.M);
  for (const size of ['XS', 'S', 'L', 'XL']) {
    await pickSize(page, size);
    await checkStock(page, size, 'bấm');
  }
}

const saleType = () => {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', '..', 'config', 'settings_data.json'), 'utf8');
    const m = raw.match(/"badge_sale_type"\s*:\s*"(\w+)"/);
    return m ? m[1] : 'text';
  } catch (e) { return 'text'; }
};

const readBadges = (page) => page.evaluate(() => {
  const root = document.querySelector('.main-product__info') || document.querySelector('.main-product');
  const h1 = root.querySelector('h1');
  const list = [...root.querySelectorAll('.product-badges__badge')];
  return {
    wrappers: root.querySelectorAll('.product-badges').length,
    stock: root.querySelectorAll('.product-stock').length,
    badges: list.map((b) => ({
      mod: b.classList.contains('product-badges__badge--sale') ? 'sale' : b.classList.contains('product-badges__badge--sold-out') ? 'sold-out' : '?',
      text: b.textContent.replace(/\s+/g, ' ').trim(),
      beforeH1: !!(h1 && b.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)
    }))
  };
});

async function runBadges() {
  const page = await start();
  const type = saleType();
  const saleText = { text: /^Sale$/, percentage: /^-\d+%$/, amount: /^Save .+/ }[type];
  info('badge_sale_type', type);
  const isSale = (b) => b.mod === 'sale' && saleText.test(b.text) && b.beforeH1;
  const isSoldOut = (b) => b.mod === 'sold-out' && b.text === 'Sold out' && b.beforeH1;
  for (const [size, tests, limit] of [
    ['S', [isSale], '1 nhãn giảm giá, trước h1'],
    ['M', [isSoldOut, isSale], '"Sold out" rồi giảm giá, trước h1'],
    ['XS', [], '0 nhãn, 0 thẻ bọc']
  ]) {
    await openVariant(page, QS, ID[size]);
    const got = await readBadges(page);
    const isOk = got.badges.length === tests.length && tests.every((t, i) => t(got.badges[i])) && got.wrappers === (tests.length ? 1 : 0);
    check(`badges ${size}`, isOk, tests.length && !got.badges.length ? 'thiếu .product-badges' : got, limit);
  }
  // Tổ hợp Black/L không có biến thể: mở bằng option_values
  await openVariant(page, 'qa-missing-combo', null);
  const ids = await page.evaluate(() => ['Black', 'L'].map((v) => {
    const input = [...document.querySelectorAll('.main-product [data-product-region="picker"] input[type=radio]')].find((r) => r.labels[0].textContent.replace(/\(.*\)/, '').trim() === v);
    return input && input.value;
  }));
  if (ids.some((v) => !v)) throw new Error('ENV: qa-missing-combo không có giá trị Black/L');
  await go(page, `/products/qa-missing-combo?view=${F}&option_values=${ids.join(',')}`);
  const variantId = await page.evaluate(() => document.querySelector('.main-product [data-product-region="picker"]').dataset.variantId);
  if (variantId) throw new Error('ENV: Black/L vẫn ra biến thể ' + variantId);
  const none = await readBadges(page);
  check('badges qa-missing-combo Black/L', none.badges.length === 0 && none.wrappers === 0 && none.stock === 0, none, '0 nhãn, 0 dòng tồn kho');
}

const readMeta = (page) => page.evaluate(() => {
  const root = document.querySelector('.main-product');
  const model = root.querySelector('.product-variant-picker__model');
  return {
    buttons: root.querySelectorAll('.product-variant-picker__size-chart').length,
    fits: root.querySelectorAll('.product-fit__scale').length,
    models: root.querySelectorAll('.product-variant-picker__model').length,
    modelText: model ? model.textContent.replace(/\s+/g, ' ').trim() : null
  };
});

async function runMeta() {
  const page = await start();
  for (const [handle, want] of [[QS, [1, 1, 1]], ['qa-one-image', [1, 0, 0]], ['qa-six-sizes', [0, 1, 0]], ['qa-three-options', [0, 0, 1]], ['qa-sold-out', [0, 0, 0]]]) {
    await openVariant(page, handle, handle === QS ? ID.XS : null);
    const got = await readMeta(page);
    check(`meta ${handle} nút/fit/model`, [got.buttons, got.fits, got.models].join() === want.join(), got, want.join('/'));
  }
  await openVariant(page, QS, ID.XS);
  const first = await readMeta(page);
  if (!first.modelText) return check('meta QS đổi model', false, 'thiếu .product-variant-picker__model', 'S: model riêng; XS: model sản phẩm');
  await pickSize(page, 'S');
  const own = await readMeta(page);
  await pickSize(page, 'XS');
  const back = await readMeta(page);
  check('meta QS đổi model', !!own.modelText && own.modelText !== first.modelText && back.modelText === first.modelText,
    { XS: first.modelText, S: own.modelText, XSlại: back.modelText }, 'S khác XS; về XS như đầu');
}

/* ---------- dialog ---------- */

async function runDialog() {
  const page = await start();
  for (const handle of [QS, 'qa-one-image']) {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
      await openVariant(page, handle, handle === QS ? ID.XS : null);
      const t = `dialog ${handle} ${width}`;
      const button = page.locator('.main-product .product-variant-picker__size-chart');
      if ((await button.count()) !== 1) {
        check(t, false, 'thiếu .product-variant-picker__size-chart', '1 nút');
        continue;
      }
      const names = await page.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
        return {
          duplicates: ids.filter((id, i) => ids.indexOf(id) !== i),
          legends: [...document.querySelectorAll('.main-product [data-product-region="picker"] legend')].map((l) => l.textContent.replace(/\s+/g, ' ').trim()),
          isInLegend: !!document.querySelector('.main-product legend .product-variant-picker__size-chart')
        };
      });
      check(`${t} id trùng`, names.duplicates.length === 0, names.duplicates.slice(0, 5), '0');
      if (handle === QS) {
        const size = names.legends.find((l) => /^size\b/i.test(l));
        check(`${t} tên nhóm radio`, !!size && /^Size:/i.test(size) && !/size chart/i.test(size) && !names.isInLegend, names, '"Size: …", nút ngoài legend');
      }
      for (const openBy of ['chuột', 'Enter']) {
        for (const closeBy of ['Esc', 'nút đóng', 'nền']) {
          const name = `${t} mở ${openBy}, đóng ${closeBy}`;
          await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          if (openBy === 'chuột') await button.click({ timeout: 5000 });
          else {
            await button.focus();
            await page.keyboard.press('Enter');
          }
          const dialog = page.locator('.main-product dialog[open]');
          if (!(await dialog.waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false))) {
            check(name, false, 'dialog không mở', 'mở');
            continue;
          }
          await settle(page, '.main-product dialog[open]');
          const isNamed = (await page.getByRole('dialog', { name: 'Size chart', exact: true }).count()) === 1;
          const box = await dialog.boundingBox();
          if (closeBy === 'nền' && box.x < 2) {
            info(`${name}`, 'bỏ: dialog rộng bằng viewport, không có nền để bấm');
            await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
            await settle(page);
            continue;
          }
          if (closeBy === 'Esc') await page.keyboard.press('Escape');
          else if (closeBy === 'nút đóng') await dialog.locator('.overlay-dialog__close').click({ timeout: 5000 });
          else await page.mouse.click(box.x / 2, box.height / 2);
          const isClosed = await dialog.waitFor({ state: 'detached', timeout: 3000 }).then(() => true, () => false);
          await settle(page);
          const isFocused = await button.evaluate((el) => document.activeElement === el);
          check(name, isNamed && isClosed && isFocused, { isNamed, isClosed, isFocused }, 'tên "Size chart", đóng, focus về nút');
          if (!isClosed) await page.keyboard.press('Escape');
        }
      }
    }
  }
}

/* ---------- layout, shift ---------- */

const measureLayout = () => {
  const root = document.querySelector('.main-product');
  const box = (el) => el && el.getBoundingClientRect();
  const badge = root.querySelector('.product-badges__badge');
  const h1 = root.querySelector('.main-product__info h1') || root.querySelector('h1');
  const bar = root.querySelector('.product-stock__bar');
  let ratio = null;
  if (bar) {
    const child = bar.firstElementChild;
    if (child) ratio = box(child).width / box(bar).width;
    else {
      const after = getComputedStyle(bar, '::after');
      const scale = after.transform.startsWith('matrix(') ? parseFloat(after.transform.slice(7)) : 1;
      ratio = after.content === 'none' ? null : (parseFloat(after.width) * scale) / box(bar).width;
    }
  }
  const button = root.querySelector('.product-variant-picker__size-chart');
  let chart = null;
  if (button) {
    const fieldset = [...root.querySelectorAll('[data-product-region="picker"] fieldset')].find((f) => /^size\b/i.test(f.querySelector('legend').textContent.trim()));
    if (fieldset) {
      const range = document.createRange();
      range.selectNodeContents(fieldset.querySelector('legend'));
      const b = box(button);
      const l = range.getBoundingClientRect();
      const hits = [...range.getClientRects(), ...[...fieldset.querySelectorAll('label')].map(box)]
        .filter((r) => r.left < b.right - 0.5 && r.right > b.left + 0.5 && r.top < b.bottom - 0.5 && r.bottom > b.top + 0.5).length;
      chart = { sameRow: b.top < l.bottom && b.bottom > l.top, rightGap: box(fieldset).right - b.right, hits };
    }
  }
  const steps = [...root.querySelectorAll('.product-fit__scale > *')].map((s) => {
    const cs = getComputedStyle(s);
    return { isActive: [...s.classList].some((c) => c.endsWith('__step--active')), paint: [cs.backgroundColor, cs.borderTopColor, cs.color].join('|') };
  });
  return {
    badge: badge ? { left: box(badge).left - box(h1).left, above: box(badge).bottom <= box(h1).top + 1 } : null,
    hasBar: !!bar,
    ratio,
    chart,
    hasButton: !!button,
    steps
  };
};

async function runLayout() {
  const page = await start();
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [size, level] of [['S', 15], ['XS', 100]]) {
      await openVariant(page, QS, ID[size]);
      const m = await page.evaluate(measureLayout);
      const t = `layout ${width} ${size}`;
      if (!m.hasBar) check(`${t} phần đầy ÷ thanh`, false, NO_STOCK + '__bar', level + '% ±1');
      else check(`${t} phần đầy ÷ thanh`, m.ratio !== null && near(m.ratio * 100, level, 1), m.ratio, level + '% ±1');
      if (size !== 'S') continue;
      check(`${t} nhãn trên h1`, !!m.badge && m.badge.above && near(m.badge.left, 0, 1), m.badge || 'thiếu .product-badges__badge', 'trên h1, mép trái ±1px');
      check(`${t} nút Size chart`, !!m.chart && m.chart.sameRow && near(m.chart.rightGap, 0, 1) && m.chart.hits === 0,
        m.chart || (m.hasButton ? 'không thấy fieldset Size' : 'thiếu .product-variant-picker__size-chart'), 'cùng hàng legend, mép phải ±1px, 0 giao');
      const others = m.steps.filter((s, i) => i !== 2);
      const isOnlyThird = m.steps.length === 5 && m.steps[2].isActive && m.steps.filter((s) => s.isActive).length === 1
        && others.every((s) => s.paint === others[0].paint) && m.steps[2].paint !== others[0].paint;
      check(`${t} chỉ nấc fit 3 đổi màu`, isOnlyThird, m.steps.length ? m.steps : 'thiếu .product-fit__scale', '5 nấc, chỉ nấc 3 khác');
    }
  }
}

async function runShift() {
  const page = await start();
  await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (route) => route.abort());
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    await openVariant(page, QS, ID.XS);
    const has = await page.evaluate(() => !!document.querySelector('.main-product .product-stock'));
    if (!has) {
      check(`shift ${width}`, false, NO_STOCK, 'có dòng tồn kho để đo');
      continue;
    }
    await page.evaluate(() => document.querySelector('.main-product [data-product-region="picker"]').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await settle(page);
    await page.evaluate(() => {
      window.__shifts = [];
      window.__collect = (entries) => entries.forEach((e) => {
        const isInside = e.sources.some((s) => {
          const node = s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement);
          return node && node.closest('.main-product');
        });
        if (isInside) window.__shifts.push(e.value);
      });
      window.__observer = new PerformanceObserver((list) => window.__collect(list.getEntries()));
      window.__observer.observe({ type: 'layout-shift' });
    });
    const pickerTop = () => page.evaluate(() => document.querySelector('.main-product .product-variant-picker').getBoundingClientRect().top + scrollY);
    for (const size of ['S', 'L', 'XL', 'XS']) {
      const before = await pickerTop();
      await page.evaluate(() => { window.__observer.takeRecords(); window.__shifts = []; });
      await pickSize(page, size);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const sum = await page.evaluate(() => { window.__collect(window.__observer.takeRecords()); return window.__shifts.reduce((a, b) => a + b, 0); });
      const moved = (await pickerTop()) - before;
      check(`shift ${width} -> ${size}`, sum <= 0.1 && Math.abs(moved) <= 1, { layoutShift: sum, pickerLệch: moved }, 'shift <= 0,1; picker lệch <= 1px');
    }
  }
}

const CASES = { base: runBase, stock: runStock, badges: runBadges, meta: runMeta, quickview: runQuickview, off: runOff, dialog: runDialog, layout: runLayout, shift: runShift };

(async () => {
  if (!CASES[CASE]) throw new Error('ENV: ca phải là ' + Object.keys(CASES).join('|'));
  info('điều kiện', { ca: CASE, base: STORE });
  await CASES[CASE]();
  if (pageErrors.length) check('0 pageerror', false, pageErrors.slice(0, 5), '0');
  await stop();
  console.log(`KẾT QUẢ ${CASE}: FAIL=${failed}`);
  process.exit(failed ? 1 : 0);
})().catch(async (e) => {
  console.error('LỖI MÔI TRƯỜNG/SCRIPT: ' + e.message);
  await stop().catch(() => {});
  process.exit(2);
});
