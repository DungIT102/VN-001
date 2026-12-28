/**
 * home-feedback-2.cjs: năm góp ý vòng 2 của trang chủ (docs/tasks/home-feedback-2.md), hành vi thật trên cửa hàng.
 * Chạy: [QA_BASE=http://127.0.0.1:9239 | PREVIEW_THEME_ID=193390805288 STORE_PASSWORD=...]
 *   node tools/qa/home-feedback-2.cjs [chromium|firefox|webkit] [1440|375]
 * Một lần tải trang cho mọi ca. Thêm giỏ thật: giỏ được xóa ở cuối. Thoát: 0 đạt, 1 có FAIL, 2 lỗi môi trường.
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
  const until = (fn, arg, timeout = 10000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const show = (loc) => loc.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    .then(() => (wide ? page.mouse.move(2, 2) : null)) // chuột còn trên phần đó thì đo nhầm trạng thái hover (ảnh phóng 3 %)
    .then(() => page.waitForTimeout(900));
  const press = (loc) => (touch ? loc.tap() : loc.click());
  const cart = () => page.evaluate(() => fetch('/cart.js').then((r) => r.json()).then((c) => c.items.map((i) => [i.variant_id, i.quantity])));
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));

  /* 1. New in: dấu vị trí */
  const tabs = page.locator('.s-collection-tabs').first();
  await show(tabs);
  const rowState = () => tabs.evaluate((root) => {
    const row = [...root.querySelectorAll('scroll-row')].find((r) => r.offsetWidth);
    const dots = [...row.querySelectorAll('[data-row-dots] button')];
    const list = row.querySelector('[data-row-list]');
    const box = dots[0]?.getBoundingClientRect();
    return { cards: list.children.length, n: dots.length, marked: dots.filter((d) => d.hasAttribute('aria-current')).length,
      cur: dots.findIndex((d) => d.hasAttribute('aria-current')), left: Math.round(list.scrollLeft), hit: box && [box.width, box.height], label: dots[0]?.getAttribute('aria-label') };
  });
  await until(() => [...document.querySelectorAll('.s-collection-tabs [data-row-dots] button')].some((d) => d.offsetWidth));
  const first = await rowState();
  check('1 dots, one current, 24px', first.n > 1 && first.marked === 1 && first.cur === 0 && first.hit[0] >= 24 && first.hit[1] >= 24, first);
  await press(tabs.locator('[data-row-dots]:visible button').last());
  await page.waitForTimeout(1500);
  const last = await rowState();
  check('1 last dot scrolls the row and takes the mark', last.left > 0 && last.cur === last.n - 1, last);
  await tabs.evaluate((root) => { const l = [...root.querySelectorAll('[data-row-list]')].find((r) => r.offsetWidth); l.scrollTo({ left: 0, behavior: 'instant' }); });
  await page.waitForTimeout(700);
  check('1 scrolling back moves the mark', (await rowState()).cur === 0);
  const other = tabs.locator('[data-collection-tab]').nth(1);
  if (await other.count()) {
    const replies = [];
    page.on('response', (r) => { if (/section_id|sections=/.test(r.url())) replies.push([r.status(), r.url().slice(0, 140)]); });
    const started = Date.now();
    await press(other);
    // panel của tab MỚI (tab thứ hai) đã tải xong; hàng dấu của tab cũ không tính
    const shown = await until(() => {
      const panel = document.querySelector('.s-collection-tabs').querySelectorAll('[role=tabpanel]')[1];
      return panel && !panel.hidden && panel.dataset.state === 'ready' && [...panel.querySelectorAll('[data-row-dots] button')].some((d) => d.offsetWidth);
    }, null, 25000);
    check('1 the other tab shows its row', shown, replies);
    info('1 tab change', { ms: Date.now() - started, shown, replies, panels: await tabs.evaluate((root) => [...root.querySelectorAll('[role=tabpanel], [data-section-tab-panel]')].map((p) => [p.hidden, p.getAttribute('aria-busy'), p.innerText.slice(0, 60)])) });
    await page.waitForTimeout(800);
    const second = await rowState();
    check('1 dots of another tab', second.n > 1 && second.marked === 1 && second.cur === 0, second);
  }

  /* 2. Shop the bags */
  const shop = page.locator('.s-shop-the-image').first();
  await show(shop.locator('.s-shop-the-image__media').first());
  const frame = await shop.evaluate((root) => {
    const img = root.querySelector('.s-shop-the-image__image').getBoundingClientRect();
    const cap = root.querySelector('.s-shop-the-image__caption').getBoundingClientRect();
    const list = [...root.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY + getComputedStyle(e).overflowX) && (e.scrollHeight > e.clientHeight + 4 || e.scrollWidth > e.clientWidth + 4));
    const box = list?.getBoundingClientRect();
    const title = root.querySelector('[data-media-title]');
    return { image: Math.round(img.height), products: box && Math.round(box.height), captionInside: cap.bottom <= img.bottom + 1 && cap.top >= img.top - 1,
      bar: list && [list.offsetWidth - list.clientWidth, list.offsetHeight - list.clientHeight, getComputedStyle(list).scrollbarWidth],
      title: title && [getComputedStyle(title).textTransform, getComputedStyle(title.querySelector('a') || title).textDecorationLine] };
  });
  check('2 no scrollbar, caption on the image', frame.captionInside && frame.bar && (frame.bar[2] === 'none' || frame.bar[0] + frame.bar[1] === 0), frame);
  check('2 title upper case, no underline at rest', !frame.title || frame.title.join() === 'uppercase,none', frame.title);
  if (wide) check('2 image as tall as the products', Math.abs(frame.image - frame.products) <= 1, [frame.image, frame.products]);

  /* 3. Complete the outfit */
  const set = page.locator('outfit-set:visible').first();
  await show(set);
  const look = await set.evaluate((root) => {
    const s = (q) => getComputedStyle(root.querySelector(q));
    return { panel: s('.sn-outfit-set__panel').backgroundColor, tab: s('.sn-outfit-set__tab').backgroundColor, color: s('.sn-outfit-set__panel').color,
      select: [s('.sn-outfit-set__select').borderTopWidth, s('.sn-outfit-set__select').backgroundColor], shells: document.querySelectorAll('#quick-view-dialog').length };
  });
  check('3 one background, no select border, one shell', look.panel === look.tab && look.select[0] === '0px' && look.shells === 1, look);
  const lens = set.locator('[data-quick-view]:visible').first();
  if (wide) {
    check('3 lens hidden at rest', (await lens.evaluate((e) => getComputedStyle(e).opacity)) === '0');
    await set.locator('.sn-outfit-set__panel').first().hover();
    await page.waitForTimeout(500);
    check('3 lens shown on hover', (await lens.evaluate((e) => getComputedStyle(e).opacity)) === '1');
    await lens.focus();
    await page.keyboard.press('Enter');
    const opened = await until(() => document.querySelector('#quick-view-dialog[open] [name=add]'));
    check('3 lens opens the quick view', opened);
    check('3 normal quick view keeps View details', await page.locator('#quick-view-dialog [data-quick-view-details]').count() === 1);
    await page.keyboard.press('Escape');
    await until(() => !document.querySelector('#quick-view-dialog[open]'));
    await page.waitForTimeout(500);
    check('3 focus back on the lens', await page.evaluate(() => document.activeElement?.matches('.sn-outfit-set__quick-view')));
  } else check('3 no lens under 48em', await lens.count() === 0);

  /* 4. Video */
  const player = page.locator('.s-video__player').first();
  await show(player);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(500);
  const disc = () => player.evaluate((p) => { const i = p.querySelector('.s-video__icon'); const s = getComputedStyle(i); let o = 1; for (let e = i; e !== p; e = e.parentElement) o *= getComputedStyle(e).opacity; return { bg: s.backgroundColor, color: s.color, opacity: o, state: p.dataset.state, visibility: s.visibility }; });
  const idle = await disc();
  let hover = null;
  if (wide) {
    const b = await player.boundingBox();
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.3);
    await page.waitForTimeout(500);
    hover = await disc();
    check('4 the disc turns red on hover', hover.bg === 'rgb(255, 0, 0)' && idle.bg !== hover.bg, { idle, hover });
  }
  await press(player.locator('[data-video-toggle]'));
  if (await until(() => [...document.querySelectorAll('.s-video__player video')].some((v) => !v.paused && v.currentTime > 0), null, 15000)) {
    await page.waitForTimeout(500);
    const playing = await disc();
    check('4 no button while playing', playing.opacity === 0 || playing.visibility === 'hidden', playing);
    await press(player.locator('[data-video-toggle]'));
    await page.waitForTimeout(700);
    const paused = await disc();
    check('4 button back when paused', paused.opacity === 1 && await page.evaluate(() => document.querySelector('.s-video__player video').paused), paused);
  } else info('4 CHUA KIEM: video did not play in this browser', await disc());

  /* 5. Shop our favorite looks */
  const gallery = page.locator('shoppable-gallery').first();
  await show(gallery);
  info('5 looks', await gallery.evaluate((g) => [...g.querySelectorAll('[data-look]')].map((l) => !!l.querySelector('[data-look-template]'))));
  const ready = () => until(() => document.querySelector('[data-look-product-content] [name=add]') && !document.querySelector('[data-look-product-content][aria-busy=true]'), null, 15000);
  await press(gallery.locator('[data-look-open]').first());
  check('5 the window shows a product', await ready());
  await page.waitForTimeout(800);
  const win = await gallery.evaluate((g) => {
    const c = g.querySelector('[data-look-product-content]');
    const seen = (q) => [...c.querySelectorAll(q)].filter((e) => e.offsetWidth).length;
    const s = [...g.querySelectorAll('[data-look-step]')].map((b) => b.getBoundingClientRect());
    const gap = s.length === 2 ? Math.round(Math.max(s[1].top - s[0].bottom, s[1].left - s[0].right)) : null;
    return { add: seen('[name=add]'), quantity: seen('[data-quantity-input], [name=quantity]'), pay: seen('.shopify-payment-button, [name=return_to]'), details: seen('[data-quick-view-details]'), gap, id: c.querySelector('[name=id]')?.value };
  });
  check('5 only Add to cart, 16px between the steps', win.add === 1 && !win.quantity && !win.pay && !win.details && win.gap === 16, win);
  const count = await gallery.locator('[data-look-template]').count();
  for (let i = 1; i < count; i += 1) { await press(gallery.locator('[data-look-step="1"]')); await page.waitForTimeout(400); await ready(); }
  check(`5 steps through ${count} looks`, count > 1 && errors.length === 0, errors);
  const wanted = await gallery.locator('[data-look-product-content] [name=id]').first().inputValue();
  await press(gallery.locator('[data-look-product-content] [name=add]'));
  let items = [];
  for (let i = 0; i < 12 && !items.length; i += 1) { await page.waitForTimeout(700); items = await cart(); }
  check('5 adds one of the shown variant', items.length === 1 && String(items[0][0]) === wanted && items[0][1] === 1, { items, wanted });

  await page.waitForTimeout(1000);
  check('one quick view shell at the end', await page.evaluate(() => document.querySelectorAll('[id="quick-view-dialog"]').length) === 1);
  check('no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  check('no page error', errors.length === 0, errors);
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  await browser.close();
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.message); process.exit(2); });
