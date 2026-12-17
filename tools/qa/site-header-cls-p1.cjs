// site-header-cls-p1.cjs — FIX-22 AC-T02-03-P1: CLS sau khi tải xong (font chặn) khi cuộn qua ngưỡng dính x3 và ẩn/hiện x3; cao site-header và --stf-sh-height.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/site-header-cls-p1.cjs "/collections/all" 1440 900
// Shift lúc tải tách riêng (loadCls); chỉ shift có startTime sau load+settle được tính (postCls). In nguồn từng shift + cờ thuộc header.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/?view=qa-site-header', w = '1440', h = '900'] = process.argv;
  const { browser, page } = await openPreview({ path: p, viewport: { width: +w, height: +h }, noPopup: true });
  await page.route(/\.(woff2?|ttf|otf)(\?|$)/, (r) => r.abort());
  await page.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
  await page.addInitScript(() => {
    window.__ls = [];
    const inHdr = (n) => !!(n && n.nodeType === 1 && n.closest('.shopify-section-group-header-group, site-header, .announcement-bar'));
    const sel = (n) => !n ? '?' : n.nodeType === 1 ? n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : '#text';
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ s: sel(s.node), g: inHdr(s.node) })) }); }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.reload({ waitUntil: 'load' });
  if (!(await page.$('site-header'))) { console.log(JSON.stringify({ error: 'không có site-header / bị chặn' })); await browser.close(); process.exit(2); }
  await page.waitForTimeout(2500);
  const t0 = await page.evaluate(() => performance.now());
  const meta = await page.evaluate(() => ({ scrollH: document.documentElement.scrollHeight, vh: innerHeight, shVar: getComputedStyle(document.querySelector('site-header')).getPropertyValue('--stf-sh-height').trim() || getComputedStyle(document.documentElement).getPropertyValue('--stf-sh-height').trim() }));
  const state = () => page.evaluate(() => { const s = document.querySelector('site-header'); return { y: Math.round(scrollY), h: s.offsetHeight, transparent: (!s.hasAttribute('data-stuck') && !!document.querySelector('[data-transparent-header-ready]')), solid: s.hasAttribute('data-stuck'), hidden: s.hasAttribute('data-hidden'), stuck: s.hasAttribute('data-stuck') || s.hasAttribute('data-scrolled') }; });
  const states = [];
  const go = async (y) => { const from = await page.evaluate(() => scrollY); for (let i = 1; i <= 6; i++) { await page.evaluate((v) => window.scrollTo(0, v), from + (y - from) * i / 6); await page.waitForTimeout(60); } await page.waitForTimeout(500); };
  const far = Math.max(0, meta.scrollH - meta.vh);
  const down = Math.min(far, 1500);
  for (let i = 1; i <= 3; i++) { await go(down); states.push(['down' + i, await state()]); await go(0); states.push(['top' + i, await state()]); }
  await go(Math.min(far, 800));
  for (let i = 1; i <= 3; i++) { await go(Math.min(far, 1500)); states.push(['hide' + i, await state()]); await go(Math.min(far, 1300)); states.push(['show' + i, await state()]); }
  const all = await page.evaluate(() => window.__ls);
  const sum = (a) => +a.filter((e) => !e.input).reduce((x, e) => x + e.v, 0).toFixed(5);
  const post = all.filter((e) => e.t >= t0), load = all.filter((e) => e.t < t0);
  const heights = [...new Set(states.map(([, s]) => s.h))];
  console.log(JSON.stringify({ path: p, viewport: w + 'x' + h, meta, loadCls: sum(load), postCls: sum(post), postHeaderCls: sum(post.filter((e) => e.src.some((s) => s.g))), postShifts: post.map((e) => ({ t: Math.round(e.t), v: e.v, input: e.input, src: e.src })), heights, states }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
