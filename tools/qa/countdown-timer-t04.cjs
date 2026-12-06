/**
 * countdown-timer-t04.cjs — PRD-05c Task.04, AC-T04-N1 (qua mốc: leave_zero / hide_timer / hide_section, tick tự nhiên, local quá hạn, designMode).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-t04.cjs [engine=chromium]
 * Cách làm: page.clock.install, tải fixture /?view=qa-countdown-timer, pauseAt, rồi nhân bản wrapper `.countdown-timer` của instance còn hạn,
 * đổi data-end/data-local/data-expiry trong DOM (không sửa theme) và append -> connectedCallback chạy với mốc cách vài giây -> runFor qua mốc.
 */
const pw = require('@playwright/test');
const { STORE, THEME_ID } = require('./preview.cjs');

(async () => {
  const engine = process.argv[2] || 'chromium';
  const browser = await pw[engine].launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url().slice(0, 110)); });
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await page.clock.install({ time: new Date() });
  await page.goto(`${STORE}/password`);
  const input = await page.$('input[type=password]');
  if (input) { await input.fill(process.env.STORE_PASSWORD); await Promise.all([page.waitForNavigation(), input.press('Enter')]); }
  await page.goto(`${STORE}/?view=qa-countdown-timer&preview_theme_id=${THEME_ID}`, { waitUntil: 'load' });
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"]').forEach((e) => e.remove()));
  await page.waitForFunction(() => customElements.get('countdown-timer') && document.querySelector('countdown-timer .countdown-timer__value'));
  const out = { engine };

  // 1) toàn bộ instance fixture: trạng thái sau tải
  out.fixture = await page.evaluate(() => [...document.querySelectorAll('countdown-timer')].map((e) => ({
    sec: e.closest('.shopify-section')?.id.split('__')[1], wrapHidden: e.closest('.countdown-timer').hidden, secDisplay: getComputedStyle(e.closest('.shopify-section')).display, wrapDisplay: getComputedStyle(e.closest('.countdown-timer')).display, expiry: e.dataset.expiry, local: e.dataset.local, endMs: e.endMs, hidden: e.hidden,
    txt: [...e.querySelectorAll('[data-unit]')].map((c) => c.textContent).join(':'), timer: !!e.timer })));
  out.sectionsInDom = await page.evaluate(() => [...document.querySelectorAll('.shopify-section')].filter((s) => s.querySelector('.countdown-timer')).length);

  await page.clock.pauseAt(new Date(Date.now() + 1000));
  // helper trong trang: tạo bản sao
  await page.evaluate(() => {
    window.__mk = (id, attrs) => {
      const src = document.querySelector('.countdown-timer countdown-timer[data-tz="local"]').closest('.countdown-timer');
      const wrap = src.cloneNode(true);
      wrap.id = id;
      const el = wrap.querySelector('countdown-timer');
      for (const k of ['data-end', 'data-local']) el.removeAttribute(k);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      el.querySelectorAll('[data-unit]').forEach((c) => (c.textContent = '99'));
      el.querySelector('button')?.setAttribute('aria-pressed', 'false');
      document.body.append(wrap);
      return wrap;
    };
    window.__st = (id) => {
      const w = document.getElementById(id), el = w.querySelector('countdown-timer');
      const cs = (n) => getComputedStyle(n).display;
      return { wrapHidden: w.hidden, wrapDisplay: cs(w), elHidden: el.hidden, elDisplay: cs(el), btnVisible: !!el.querySelector('button')?.offsetParent,
        txt: [...el.querySelectorAll('[data-unit]')].map((c) => c.textContent).join(':'), timerActive: !!el.timer };
    };
  });
  const lastSecs = (secs, extra) => page.evaluate(([s]) => 0, [secs]);
  const tickPath = async (mode, via) => {
    const id = `t-${mode}-${via}`;
    const attrs = via === 'shop'
      ? { 'data-tz': 'shop', 'data-end': String(Math.ceil(await page.evaluate(() => Date.now()) / 1000) + 3), 'data-expiry': mode }
      : { 'data-tz': 'local', 'data-local': await page.evaluate(() => { const d = new Date(Date.now() + 3400), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }), 'data-expiry': mode };
    // local chỉ chính xác đến phút -> dùng mốc local = phút kế; chạy qua tối đa 61s
    await page.evaluate(([i, a]) => window.__mk(i, a), [id, attrs]);
    const r = { id, before: await page.evaluate((i) => window.__st(i), id) };
    const maxSec = via === 'shop' ? 6 : 125;
    const hist = [];
    let hiddenAt = null;
    for (let s = 1; s <= maxSec; s++) {
      await page.clock.runFor(1000);
      const st = await page.evaluate((i) => window.__st(i), id);
      hist.push(st.txt.slice(-5));
      if ((st.elHidden || st.wrapHidden) && hiddenAt === null) hiddenAt = s;
      if (st.txt === '00:00:00:00' && !st.timerActive && s > 8 && via !== 'shop') { r.zeroAt = s; break; }
      if (hiddenAt !== null && s >= hiddenAt + 2) break;
    }
    r.after = await page.evaluate((i) => window.__st(i), id);
    r.hiddenAt = hiddenAt; r.tail = hist.slice(-6);
    await page.clock.runFor(3000);
    r.afterMore = await page.evaluate((i) => window.__st(i), id);
    return r;
  };
  out.tick = {};
  for (const mode of ['leave_zero', 'hide_timer', 'hide_section']) out.tick[mode] = await tickPath(mode, 'shop');

  // 2) local: quá hạn áp ngay khi kết nối
  out.localPast = {};
  for (const mode of ['leave_zero', 'hide_timer', 'hide_section']) {
    const id = 'lp-' + mode;
    await page.evaluate(([i, m]) => window.__mk(i, { 'data-tz': 'local', 'data-local': '2020-01-01T00:00', 'data-expiry': m }), [id, mode]);
    out.localPast[mode] = await page.evaluate((i) => window.__st(i), id);
  }
  // 3) shop quá hạn ngay khi kết nối
  out.shopPast = {};
  for (const mode of ['leave_zero', 'hide_timer', 'hide_section']) {
    const id = 'sp-' + mode;
    await page.evaluate(([i, m]) => window.__mk(i, { 'data-tz': 'shop', 'data-end': '1577836800', 'data-expiry': m }), [id, mode]);
    out.shopPast[mode] = await page.evaluate((i) => window.__st(i), id);
  }
  // 4) designMode: hide_section giữ thanh 00 (cả kết nối lẫn tick tự nhiên)
  await page.evaluate(() => { window.Shopify = window.Shopify || {}; window.Shopify.designMode = true; });
  await page.evaluate(() => window.__mk('dm-now', { 'data-tz': 'shop', 'data-end': '1577836800', 'data-expiry': 'hide_section' }));
  out.designModeNow = await page.evaluate(() => window.__st('dm-now'));
  const endS = Math.ceil((await page.evaluate(() => Date.now())) / 1000) + 3;
  await page.evaluate((e) => window.__mk('dm-tick', { 'data-tz': 'shop', 'data-end': String(e), 'data-expiry': 'hide_section' }), endS);
  await page.clock.runFor(6000);
  out.designModeTick = await page.evaluate(() => window.__st('dm-tick'));
  await page.evaluate(() => { window.Shopify.designMode = false; });
  // 5) local tick tự nhiên (mốc phút kế, kiểm cả 3 mode, đếm ≤ ~70s mô phỏng)
  out.localTick = {};
  for (const mode of ['leave_zero', 'hide_timer', 'hide_section']) {
    const id = 'lt-' + mode;
    await page.evaluate(([i, m]) => {
      const d = new Date(Date.now() + 61000), p = (n) => String(n).padStart(2, '0');
      window.__mk(i, { 'data-tz': 'local', 'data-local': `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`, 'data-expiry': m });
    }, [id, mode]);
    const endMs = await page.evaluate((i) => document.getElementById(i).querySelector('countdown-timer').endMs, id);
    const nowMs = await page.evaluate(() => Date.now());
    const before = await page.evaluate((i) => window.__st(i), id);
    await page.clock.runFor(Math.max(0, endMs - nowMs - 1500));
    const near = await page.evaluate((i) => window.__st(i), id);
    await page.clock.runFor(3000);
    out.localTick[mode] = { waitMs: endMs - nowMs, before, near, after: await page.evaluate((i) => window.__st(i), id) };
  }
  out.errors = errs.slice(0, 8);
  out.errorCount = errs.length;
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error('ERR', String(e.stack).slice(0, 800)); process.exit(1); });
