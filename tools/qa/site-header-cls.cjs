// site-header-cls.cjs — PRD-04 AC-T04-P1: CLS có nguồn trong header group (load, transparent<->solid x3, hidden/visible x3, modal thanh thông báo), font bị chặn.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/site-header-cls.cjs "/?view=qa-site-header" [width=1440] [height=900]
// In theo pha: số entry layout-shift, tổng value (không/có hadRecentInput), nguồn (selector) nằm trong header group; cũng in tổng toàn trang để đối chiếu.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/?view=qa-site-header', w = '1440', h = '900'] = process.argv;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: +w, height: +h }, contextOptions: {} });
  // chặn font rồi tải lại để quan sát pha tải lạnh
  await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (r) => r.abort());
  await page.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
  await page.addInitScript(() => {
    window.__ls = [];
    const inGroup = (n) => !!(n && n.nodeType === 1 && n.closest('.shopify-section-group-header-group, site-header, .announcement-bar'));
    const sel = (n) => !n ? '?' : (n.nodeType === 1 ? (n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) : '#text');
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ s: sel(s.node), g: inGroup(s.node) })) }); }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.reload({ waitUntil: 'load' });
  if (/just a moment/i.test(await page.title()) || !(await page.$('.shopify-section'))) { console.log(JSON.stringify({ error: 'Cloudflare challenge hoặc trang trống — KHÔNG đo' })); await browser.close(); process.exit(2); }
  await page.waitForTimeout(2000);
  const rows = [];
  let mark = 0;
  const snap = async (name) => {
    const all = await page.evaluate(() => window.__ls);
    const seg = all.slice(mark); mark = all.length;
    const sum = (a) => +a.reduce((x, e) => x + e.v, 0).toFixed(5);
    const grp = seg.filter((e) => e.src.some((s) => s.g));
    rows.push({ phase: name, entries: seg.length, clsAll: sum(seg.filter((e) => !e.input)), clsAllInput: sum(seg.filter((e) => e.input)), groupEntries: grp.length, groupCls: sum(grp.filter((e) => !e.input)), groupClsInput: sum(grp.filter((e) => e.input)), sources: [...new Set(seg.flatMap((e) => e.src.map((s) => s.s + (s.g ? ' [group]' : ''))))] });
  };
  await snap('load (font blocked)');
  const info = await page.evaluate(() => {
    const sh = document.querySelector('site-header');
    return { scrollH: document.documentElement.scrollHeight, vh: innerHeight, attrs: sh ? sh.getAttributeNames() : null, bars: document.querySelectorAll('.announcement-bar').length,
      chevrons: document.querySelectorAll('.announcement-bar button').length, dialogs: document.querySelectorAll('.announcement-bar dialog, dialog').length, ready: !!document.querySelector('main > .shopify-section:first-child [data-transparent-header-ready]') };
  });
  const state = () => page.evaluate(() => { const s = document.querySelector('site-header'); return s ? { transparent: (!s.hasAttribute('data-stuck') && !!document.querySelector('[data-transparent-header-ready]')), solid: s.hasAttribute('data-stuck'), hidden: s.hasAttribute('data-hidden'), y: Math.round(scrollY) } : null; });
  const states = [];
  const scrollTo = async (y) => { for (let i = 1; i <= 6; i++) { await page.evaluate(([a, b, k]) => window.scrollTo(0, a + (b - a) * k / 6), [await page.evaluate(() => scrollY), y, i]); await page.waitForTimeout(60); } await page.waitForTimeout(500); };
  const far = Math.max(0, info.scrollH - info.vh);
  const down = Math.min(far, 1500);
  for (let i = 1; i <= 3; i++) { await scrollTo(down); states.push(['down' + i, await state()]); await scrollTo(0); states.push(['top' + i, await state()]); }
  await snap('transparent<->solid x3 (scroll 0<->' + down + ')');
  // hidden/visible x3: xuống sâu (ẩn) rồi lên nhẹ (hiện)
  await scrollTo(Math.min(far, 800));
  for (let i = 1; i <= 3; i++) { await scrollTo(Math.min(far, 1500)); states.push(['hide' + i, await state()]); await scrollTo(Math.min(far, 1300)); states.push(['show' + i, await state()]); }
  await snap('hidden/visible x3');
  let modal = 'CHƯA KIỂM: không có nút/modal trong .announcement-bar';
  // Chevron mở modal (hiện ở mọi viewport); KHÔNG dùng `.announcement-bar button` (nút đầu là mũi tên prev, ẩn < 48em). Kiểm dialog mở thật.
  const btn = page.locator('.announcement-bar__more:visible').first();
  if (await btn.count()) {
    await scrollTo(0); let opened = 0, closed = 0;
    for (let i = 0; i < 3; i++) {
      await btn.click(); await page.waitForTimeout(500);
      if (await page.evaluate(() => !!document.querySelector('dialog[open]'))) opened++;
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      if (await page.evaluate(() => !document.querySelector('dialog[open]'))) closed++;
    }
    modal = `mở thật ${opened}/3, đóng thật ${closed}/3`; await snap('modal x3');
  }
  console.log(JSON.stringify({ viewport: w + 'x' + h, info, states, rows, modal }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
