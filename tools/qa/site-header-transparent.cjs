/**
 * site-header-transparent.cjs — FIX-24: header trong suốt chỉ ở vị trí gốc, ngưỡng ẩn/hiện 8 px, chuyển dần bằng CSS.
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-transparent.cjs [chromium|firefox|webkit]
 * Fixture: /?view=qa-site-header (hero đầu trang), /?view=qa-site-header-solid (không có section đánh dấu).
 * A = tổng chiều cao các section phía trên header. Mã thoát 1 khi có mục trượt.
 */
const { openPreview } = require('./preview.cjs');
const engine = process.argv[2] || 'chromium';
let failed = 0;
const ok = (id, pass, detail) => { if (!pass) failed++; console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${JSON.stringify(detail ?? '')}`); };

const read = (page) => page.evaluate(() => {
  const header = document.querySelector('site-header');
  const css = getComputedStyle(header);
  // Canvas-free alpha: rgba(...)/color(... / a); opaque colors carry no alpha part.
  const alpha = (c) => (c === 'transparent' ? 0 : +(c.match(/rgba\(.*,\s*([\d.]+)\)$/) || c.match(/\/\s*([\d.]+)\)$/) || [0, 1])[1]);
  const bar = getComputedStyle(header.querySelector('.site-header__bar'));
  return {
    y: Math.round(scrollY), alpha: alpha(css.backgroundColor), text: getComputedStyle(header.querySelector('.site-header__icon')).color,
    shadow: bar.boxShadow !== 'none', stuck: header.hasAttribute('data-stuck'), hidden: header.hasAttribute('data-hidden'), height: header.offsetHeight,
  };
});
const originOf = (page) => page.evaluate(() => {
  let sum = 0;
  for (let s = document.querySelector('site-header').closest('.shopify-section').previousElementSibling; s; s = s.previousElementSibling) if (s.matches('.shopify-section')) sum += s.offsetHeight;
  return sum;
});
const scrollTo = async (page, y, wait = 600) => { await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(wait); return read(page); };
const isClear = (s) => s.alpha === 0 && !s.shadow && !s.stuck;
const isSolid = (s) => s.alpha === 1 && s.stuck;

async function open(path, width, extra = {}) {
  const { init, context, ...rest } = extra;
  const opened = await openPreview({ path: '/', noPopup: true, browserName: engine, viewport: { width, height: width > 700 ? 900 : 812 }, contextOptions: context, ...rest });
  if (init) await opened.page.addInitScript(init);
  await opened.page.goto((process.env.QA_BASE || '') + path, { waitUntil: 'load' });
  await opened.page.waitForTimeout(700);
  return opened;
}

// Editing the server HTML before the scripts run covers settings the fixture does not have.
const editHtml = (page, path, edit) => page.route((url) => url.pathname === '/' && url.search === path.slice(1), async (route) => {
  if (route.request().resourceType() !== 'document') return route.continue();
  const response = await route.fetch();
  return route.fulfill({ response, body: edit(await response.text()) });
});

async function mainCases(width) {
  const path = '/?view=qa-site-header';
  const { browser, page } = await open(path, width);
  const tag = `${engine} ${width}`;
  try {
    const A = await originOf(page);
    const top = await read(page);
    ok(`${tag} N1 y=0 trong suốt`, isClear(top), top);
    if (A > 1) { const s = await scrollTo(page, A - 1); ok(`${tag} N1 y=A-1 trong suốt`, isClear(s), s); }
    await scrollTo(page, A + 130);
    let s = await scrollTo(page, A + 100);
    ok(`${tag} N1 y=A+100 đặc, có bóng, chữ đổi màu`, isSolid(s) && s.shadow && !s.hidden && s.text !== top.text, { ...s, textTop: top.text });
    ok(`${tag} N3 chiều cao không đổi`, s.height === top.height, [top.height, s.height]);

    // Sample the fade frame by frame while returning to the origin.
    const fade = await page.evaluate(async () => {
      const header = document.querySelector('site-header'), icon = header.querySelector('.site-header__icon');
      window.scrollTo({ top: 0, behavior: 'instant' });
      const seen = [];
      const start = performance.now();
      while (performance.now() - start < 500) {
        await new Promise(requestAnimationFrame);
        seen.push([getComputedStyle(header).backgroundColor, getComputedStyle(icon).color]);
      }
      return { backgrounds: new Set(seen.map((v) => v[0])).size, colors: new Set(seen.map((v) => v[1])).size };
    });
    ok(`${tag} N1 nền và màu chuyển dần`, fade.backgrounds > 3 && fade.colors > 3, fade);
    s = await read(page);
    ok(`${tag} N1 về 0 trong suốt lại`, isClear(s) && s.text === top.text, s);

    await scrollTo(page, A + 600);
    const flips = await page.evaluate(async () => {
      const header = document.querySelector('site-header'), y = scrollY;
      let count = 0;
      const observer = new MutationObserver((list) => { count += list.length; });
      observer.observe(header, { attributeFilter: ['data-hidden'] });
      for (let i = 0; i < 10; i++) for (const d of [2, -2]) { window.scrollTo({ top: y + d, behavior: 'instant' }); await new Promise((f) => setTimeout(f, 40)); }
      observer.disconnect();
      return count;
    });
    ok(`${tag} N2 rung ±2 x10`, flips === 0, { flips });
    const base = (await read(page)).y;
    const down = await scrollTo(page, base + 100);
    const up6 = await scrollTo(page, base + 94);
    const up20 = await scrollTo(page, base + 80);
    await scrollTo(page, base + 200);
    const origin = await scrollTo(page, A);
    ok(`${tag} N2 xuống 100 ẩn, lên 6 ẩn, lên 20 hiện, về gốc hiện`, down.hidden && up6.hidden && !up20.hidden && !origin.hidden, [down.hidden, up6.hidden, up20.hidden, origin.hidden]);

    await scrollTo(page, A + 400);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1200);
    s = await read(page);
    ok(`${tag} N1 tải lại giữa trang`, s.y > A + 100 ? isSolid(s) : isClear(s), s);

    await scrollTo(page, 0);
    const changes = await page.evaluate(async () => {
      const header = document.querySelector('site-header'), parent = header.parentNode, next = header.nextSibling;
      for (let i = 0; i < 3; i++) { header.remove(); parent.insertBefore(header, next); await new Promise((f) => setTimeout(f, 60)); }
      let count = 0;
      const observer = new MutationObserver((list) => { count += list.length; });
      observer.observe(header, { attributeFilter: ['data-stuck'] });
      window.scrollTo({ top: 500, behavior: 'instant' });
      await new Promise((f) => setTimeout(f, 300));
      observer.disconnect();
      return count;
    });
    ok(`${tag} N3 gắn lại x3`, changes === 1, { changes });
  } finally { await browser.close(); }
}

async function variants() {
  const tag = `${engine} 1440`;
  {
    const { browser, page } = await open('/?view=qa-site-header-solid', 1440);
    try { const s = await read(page); ok(`${tag} N3 trang không có section đánh dấu: nền đặc ở y=0`, s.alpha === 1, s); } finally { await browser.close(); }
  }
  const edited = async (name, edit, check) => {
    const { browser, page } = await open('/?view=qa-site-header-solid', 1440);
    try {
      const path = '/?view=qa-site-header';
      await editHtml(page, path, edit);
      await page.goto((process.env.QA_BASE || '') + path, { waitUntil: 'load' });
      await page.waitForTimeout(700);
      await check(page, name);
    } finally { await browser.close(); }
  };
  const headerAttr = (html, pattern) => html.replace(/<site-header[^>]*>/, (tagHtml) => tagHtml.replace(pattern, ''));
  await edited(`${tag} N3 sticky tắt`, (h) => headerAttr(h, /\sdata-sticky(="[^"]*")?/), async (page, name) => {
    const a = await read(page); const b = await scrollTo(page, 20);
    ok(name, isClear(a) && isClear(b), [a, b]);
  });
  await edited(`${tag} N3 hide_on_scroll tắt`, (h) => headerAttr(h, /\sdata-hide-on-scroll(="[^"]*")?/), async (page, name) => {
    const s = await scrollTo(page, 900); ok(name, !s.hidden && isSolid(s) && s.shadow, s);
  });
  await edited(`${tag} N1 không có thanh thông báo`, (h) => h.replace('</head>', '<style>.shopify-section:has(.announcement-bar){display:none!important}</style></head>'), async (page, name) => {
    const A = await originOf(page); const a = await read(page); await scrollTo(page, 80); const b = await scrollTo(page, 50);
    ok(name, A === 0 && isClear(a) && isSolid(b), { A, a, b });
  });
  {
    const { browser, page } = await open('/?view=qa-site-header', 1440, { context: { reducedMotion: 'reduce' } });
    try {
      const durations = await page.evaluate(() => ['site-header', '.site-header__bar', '.site-header__icon', '.site-header__menu', '.site-header__logo'].map((s) => getComputedStyle(document.querySelector(s)).transitionDuration));
      ok(`${tag} A1 giảm chuyển động: 0s`, durations.every((d) => d.split(', ').every((v) => parseFloat(v) < 0.001)), durations);
    } finally { await browser.close(); }
  }
}

(async () => {
  for (const width of [1440, 375]) await mainCases(width);
  await variants();
  console.log(failed ? `${failed} mục trượt` : 'Tất cả ĐẠT');
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log('ERR', e.message.slice(0, 400)); process.exitCode = 1; });
