/**
 * home-feedback-3.cjs: ba góp ý vòng 3 của trang chủ (docs/tasks/home-feedback-3.md), hành vi thật trên cửa hàng.
 * Chạy: [QA_BASE=http://127.0.0.1:9239 | PREVIEW_THEME_ID=193390805288 STORE_PASSWORD=...]
 *   node tools/qa/home-feedback-3.cjs [chromium|firefox|webkit] [1440|375]
 * Một lần tải trang cho mọi ca. Thêm giỏ thật: giỏ được xóa ở đầu và cuối. Thoát: 0 đạt, 1 có FAIL, 2 lỗi môi trường.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const { openPreview } = require('./preview.cjs');

const [, , engine = 'chromium', w = '1440'] = process.argv;
const wide = +w >= 768;
const touch = !wide && engine !== 'firefox';
let failures = 0;
const check = (name, ok, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${w} ${name}${data === undefined ? '' : ' ' + JSON.stringify(data)}`);
};
const info = (name, data) => console.log(`INFO ${engine} ${w} ${name} ${JSON.stringify(data)}`);

(async () => {
  const errors = [];
  const { browser, page } = await openPreview({
    path: '/', browserName: engine, viewport: { width: +w, height: wide ? 900 : 812 },
    contextOptions: touch ? { isMobile: true, hasTouch: true } : {},
  });
  page.on('pageerror', (e) => errors.push(e.message));
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const show = async (loc) => {
    await loc.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    if (wide) await page.mouse.move(2, 2);
    await page.waitForTimeout(900);
  };
  const press = (loc) => (touch ? loc.tap() : loc.click());
  const cart = () => page.evaluate(() => fetch('/cart.js').then((r) => r.json()).then((c) => c.items.map((i) => [i.variant_id, i.quantity])));
  const clear = () => page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.ok));
  const filled = async (n) => {
    let items = [];
    for (let i = 0; i < 15 && items.length < n; i += 1) { await page.waitForTimeout(700); items = await cart(); }
    return items;
  };
  await clear();

  /* 3. Slideshow: prev/next chỉ từ 48em */
  const slides = page.locator('.slideshow').first();
  await show(slides);
  const controls = await slides.evaluate((root) => {
    const seen = (q) => [...root.querySelectorAll(q)].filter((e) => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').length;
    return { steps: seen('.carousel__prev, .carousel__next'), dots: seen('.carousel__dot'), pause: seen('.carousel__pause') };
  });
  check('3 prev/next only from 48em, dots and pause stay', controls.steps === (wide ? 2 : 0) && controls.dots > 1 && controls.pause === 1, controls);
  if (!wide) {
    await press(slides.locator('.carousel__dot').nth(1));
    check('3 a dot changes the slide', await until(() => document.querySelectorAll('.slideshow .carousel__dot')[1].getAttribute('aria-current') === 'true'));
  }

  /* 1. Complete the outfit: 1 biến thể không có ô chọn, không xê dịch */
  const sets = page.locator('outfit-set');
  for (let s = 0; s < await sets.count(); s += 1) {
    const set = sets.nth(s);
    // bộ sau nằm ở tab khác của section: bấm tab đó trước
    const sectionTab = page.locator('.s-outfits__tab').nth(s);
    if (s > 0 && await sectionTab.count()) { await show(sectionTab); await press(sectionTab); await page.waitForTimeout(900); }
    await show(set);
    if (!(await set.evaluate((e) => e.hasAttribute('data-upgraded') && !!e.offsetWidth))) { info(`1 set ${s} hidden or not upgraded`, null); continue; }
    const rows = [];
    const tabs = set.locator('[data-outfit-tabs] a[data-panel]');
    for (let t = 0; t < await tabs.count(); t += 1) {
      await press(tabs.nth(t));
      if (wide) await page.mouse.move(2, 2);
      await page.waitForTimeout(700);
      rows.push(await set.evaluate((root, index) => {
        const panel = root.querySelectorAll('[data-set-item]')[index];
        const base = root.getBoundingClientRect();
        const at = (q) => { const e = panel.querySelector(q); const r = e && e.getBoundingClientRect(); return r ? Math.round((r.top - base.top) * 10) / 10 : null; };
        const select = panel.querySelector('select');
        return { name: panel.querySelector('.sn-outfit-set__title').textContent.trim(), options: select ? select.options.length : 0, hiddenId: !!panel.querySelector('input[type=hidden][name$="[id]"]'), media: at('.sn-outfit-set__media'), title: at('.sn-outfit-set__title'), price: at('.sn-outfit-set__price'), height: Math.round(base.height * 10) / 10 };
      }, t));
    }
    check(`1 set ${s} no select with one option`, rows.length > 1 && rows.every((r) => r.options !== 1 && (r.options > 1 || r.hiddenId)), rows.map((r) => [r.name, r.options]));
    const still = (key) => Math.max(...rows.map((r) => r[key])) - Math.min(...rows.map((r) => r[key])) <= 0.5;
    check(`1 set ${s} nothing moves between products`, ['media', 'title', 'price', 'height'].every(still), rows.map((r) => [r.media, r.title, r.price, r.height]));
  }
  // cả bộ có sản phẩm 1 biến thể vẫn vào giỏ đủ
  const set = sets.first();
  if (await sets.count() > 1) { await press(page.locator('.s-outfits__tab').first()); await page.waitForTimeout(900); }
  await show(set);
  const wantedSet = await set.evaluate((e) => [...e.querySelectorAll('[name$="[id]"]')].map((f) => f.value).sort());
  await press(set.locator('.sn-outfit-set__submit').first());
  const boughtSet = await filled(wantedSet.length);
  check('1 the set adds every product once', JSON.stringify(boughtSet.map((i) => String(i[0])).sort()) === JSON.stringify(wantedSet) && boughtSet.every((i) => i[1] === 1), { boughtSet, wantedSet });
  await page.waitForTimeout(1200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  await clear();

  /* 2. Shop our favorite looks */
  const calls = [];
  page.on('request', (r) => { const m = r.url().match(/section_id=(quick-view|look-product)/); if (m) calls.push(m[1]); });
  const gallery = page.locator('shoppable-gallery').first();
  await show(gallery);
  await press(gallery.locator('[data-look-open]').first());
  const ready = () => until(() => document.querySelector('[data-look-product-content] [name=add], [data-look-product-content] .s-look-product__choose') && !document.querySelector('[data-look-product-content][aria-busy=true]'));
  check('2 the window shows a product', await ready(), calls);
  await page.waitForTimeout(800);
  const read = () => gallery.evaluate((g) => {
    const c = g.querySelector('[data-look-product-content]');
    const seen = (q) => [...c.querySelectorAll(q)].filter((e) => e.offsetWidth).length;
    const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    const steps = [...g.querySelectorAll('[data-look-step]')];
    const close = g.querySelector('dialog[open] .overlay-dialog__close');
    const add = c.querySelector('[name=add]');
    const title = c.querySelector('.s-look-product__title');
    const select = c.querySelector('[data-look-variant]');
    return {
      compact: !!c.querySelector('.s-look-product'), radios: seen('input[data-option-input]'), selects: seen('select'), quantity: seen('[name=quantity]'), vendor: seen('.quick-view__vendor'), add: seen('[name=add]'),
      icon: steps.map((s) => Math.round(s.querySelector('svg').getBoundingClientRect().width)), step: steps.map(box), close: close && box(close), addBox: add && box(add), viewport: innerHeight,
      titleFont: title && getComputedStyle(title).fontSize, selectBorder: select && getComputedStyle(select).borderTopWidth, media: c.querySelector('.s-look-product__media') && box(c.querySelector('.s-look-product__media')),
      id: c.querySelector('[data-product-form] [name=id]')?.value, price: c.querySelector('.product-price')?.innerText.trim(),
    };
  });
  const win = await read();
  const kind = wide ? 'quick-view' : 'look-product';
  check('2 loads the right product view', calls.length > 0 && calls.every((c) => c === kind) && win.compact === !wide, { calls, compact: win.compact });
  check('2 step icons 16px, buttons 44px, clear of close', win.icon.every((i) => i === 16) && win.step.every((s) => s[2] - s[0] >= 44) && win.step.every((s) => s[1] >= win.close[3] || s[0] >= win.close[2] || s[2] <= win.close[0]), { icon: win.icon, step: win.step, close: win.close });
  if (!wide) {
    check('2 phone view: photo, name, price, one select, Add to cart', win.radios === 0 && win.selects <= 1 && !win.quantity && !win.vendor && win.add === 1 && !!win.price && !!win.media, win);
    check('2 Add to cart on screen', win.addBox && win.addBox[3] <= win.viewport, { add: win.addBox, viewport: win.viewport });
    const select = gallery.locator('[data-look-variant]').first();
    if (await select.count()) {
      const next = await select.evaluate((e) => ([...e.options].find((o) => !o.disabled && !o.selected) || {}).value);
      if (next) {
        await select.focus();
        await select.selectOption(next);
        const now = await gallery.evaluate((g) => g.querySelector('[data-look-product-content] [data-product-form] [name=id]').value);
        await page.waitForTimeout(100);
        const settled = await ready();
        const after = await read();
        const focus = await page.evaluate(() => document.activeElement.matches('[data-look-variant]'));
        check('2 another variant: id at once, reloaded, focus stays', now === next && settled && after.id === next && focus, { now, next, id: after.id, focus, price: after.price });
      } else info('2 CHUA KIEM: no second variant in stock', null);
    } else info('2 first product has no select', win);
  }
  await page.screenshot({ path: `tools/qa/.state/feedback-3-${engine}-${w}.png` });
  const wanted = (await read()).id;
  await press(gallery.locator('[data-look-product-content] [name=add]'));
  const items = await filled(1);
  check('2 adds one of the shown variant', items.length === 1 && String(items[0][0]) === wanted && items[0][1] === 1, { items, wanted });

  await page.waitForTimeout(1000);
  check('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  check('no page error', errors.length === 0, errors);
  await clear();
  await browser.close();
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.message); process.exit(2); });
