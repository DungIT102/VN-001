/**
 * localization-dropdown-fn.cjs — chức năng dropdown quốc gia (PRD-06b T01-02: AC-N3 và AC-N4).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-dropdown-fn.cjs --browser=chromium [--skip-n4]
 * --browser=chromium|firefox|webkit. N3 chạy ở mọi engine (đo cả vị trí hộp header/footer: khoảng 0-12 px, rộng 360 ±1, trong viewport,
 * Esc, bấm ngoài không kích hoạt liên kết bên dưới, nút X, focus trả về, chọn AT -> VN). N4 (breakpoint, drawer) chạy khi không có --skip-n4.
 * Luôn trả quốc gia về VN ở cuối (finally). Ghi JSON ra stdout; exit 1 nếu có mục FAIL.
 */
const { openPreview } = require('./preview.cjs');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const BROWSER = arg('browser', 'chromium');
const SKIP_N4 = process.argv.includes('--skip-n4');
const PATH = '/?view=qa-localization';
const HDR = '.localization-form__trigger--header .localization-form__toggle';
const FTR = '.localization-form__trigger--footer .localization-form__toggle';
const DRW = '.localization-form__trigger--drawer .localization-form__toggle';
const OPEN = 'dialog[id^=Localization-][open]';
const still = (page) => page.waitForFunction(() => [...document.querySelectorAll('dialog[open]')].every((d) => d.getAnimations().length === 0), null, { timeout: 5000 });
const r1 = (n) => +n.toFixed(1);
const out = { browser: BROWSER, n3: {}, n4: {}, console: [] };
const ignorable = (t) => /shop_events_listener|web-pixel|shopify|monorail|\/cdn\/wpm|perf-kit|trekkie|favicon/i.test(t);

const mk = async (w, h) => {
  const o = await openPreview({ path: PATH, browserName: BROWSER, viewport: { width: w, height: h }, noPopup: true });
  o.page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !ignorable(m.text())) out.console.push(`${w}: ${m.type()}: ${m.text().slice(0, 200)}`); });
  o.page.on('pageerror', (e) => out.console.push(`${w}: pageerror: ${e.message.slice(0, 200)}`));
  await o.page.locator(HDR).first().waitFor({ state: 'attached' });
  return o;
};
const click = async (page, sel) => {
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  const b = await page.locator(sel).first().boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  return b;
};
const openBox = async (page, sel) => {
  const b = await click(page, sel);
  await page.waitForSelector(OPEN); await still(page);
  const m = await page.evaluate(() => { const r = document.querySelector('dialog[open]').getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; });
  return { b, m };
};
// overlay-dialog trả focus ở tác vụ kế tiếp sau 'close': chờ 300 ms rồi mới đọc activeElement (không thì WebKit báo trượt giả)
const isClosed = (page) => page.waitForSelector(OPEN, { state: 'detached', timeout: 3000 }).then(() => page.waitForTimeout(300)).then(() => true, () => false);
const focusOn = (page, sel) => page.evaluate((s) => document.activeElement === document.querySelector(s), sel);
const rec = (obj, key, ok, info) => { obj[key] = { ok, ...info }; };

async function boxCheck(page, sel, mode) {
  const { b, m } = await openBox(page, sel);
  const gap = mode === 'down' ? m.y - (b.y + b.height) : b.y - m.b;
  const inVp = m.x >= 0 && m.y >= 0 && m.r <= m.vw && m.b <= m.vh;
  return { gap: r1(gap), w: r1(m.w), inVp, ok: gap >= 0 && gap <= 12 && Math.abs(m.w - 360) <= 1 && inVp };
}

async function n3(page) {
  const o = out.n3;
  // header: vị trí, Esc, focus về nút
  let r = await boxCheck(page, HDR, 'down'); rec(o, 'hdrBox', r.ok, r);
  await page.keyboard.press('Escape'); let c = await isClosed(page);
  rec(o, 'hdrEsc', c && await focusOn(page, HDR), { closed: c, focusBack: await focusOn(page, HDR) });
  // header: bấm ngoài hộp -> đóng, không kích hoạt liên kết bên dưới
  await openBox(page, HDR);
  const target = await page.evaluate(() => {
    const d = document.querySelector('dialog[open]').getBoundingClientRect();
    for (const a of document.querySelectorAll('a[href]')) {
      const r = a.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.top < 0 || r.bottom > innerHeight) continue;
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      if (cx > d.left - 4 && cx < d.right + 4 && cy > d.top - 4 && cy < d.bottom + 4) continue;
      return { cx, cy, href: a.href };
    }
    return null;
  });
  const url0 = page.url();
  if (!target) rec(o, 'hdrOutside', false, { note: 'không tìm thấy liên kết ngoài hộp' });
  else {
    await page.mouse.click(target.cx, target.cy);
    c = await isClosed(page); await page.waitForTimeout(600);
    rec(o, 'hdrOutside', c && page.url() === url0, { closed: c, urlUnchanged: page.url() === url0, linkHref: target.href });
    if (page.url() !== url0) await page.goto(url0);
  }
  // X
  await openBox(page, HDR);
  await page.locator('dialog[open] .overlay-dialog__close').first().click();
  c = await isClosed(page);
  rec(o, 'hdrX', c && await focusOn(page, HDR), { closed: c, focusBack: await focusOn(page, HDR) });
  // footer
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(400);
  r = await boxCheck(page, FTR, 'up'); rec(o, 'ftrBox', r.ok, r);
  await page.keyboard.press('Escape'); c = await isClosed(page); rec(o, 'ftrEsc', c, { closed: c });
  await openBox(page, FTR);
  const pt = await page.evaluate(() => { const d = document.querySelector('dialog[open]').getBoundingClientRect(); return { x: d.right + 60 < innerWidth ? d.right + 60 : Math.max(2, d.left - 60), y: Math.max(10, d.top + 20) }; });
  await page.mouse.click(pt.x, pt.y);
  c = await isClosed(page); rec(o, 'ftrOutside', c, { closed: c });
}

async function n3Switch(page) {
  const o = out.n3;
  await page.goto(`${process.env.QA_BASE}${PATH}`); await page.locator(HDR).first().waitFor();
  await openBox(page, HDR);
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('dialog[open] button[name=country_code][value=AT]').click()]);
  await page.locator(HDR).first().waitFor();
  await openBox(page, HDR);
  const at = await page.evaluate(() => ({ cur: document.querySelector('dialog[open] [aria-current="true"][name=country_code]')?.value, hdr: document.querySelector('.localization-form__trigger--header .localization-form__toggle').textContent.replace(/\s+/g, ' ').trim() }));
  rec(o, 'switchAT', at.cur === 'AT' && /EUR/.test(at.hdr), at);
}
async function backToVN(page) {
  try {
    await page.goto(`${process.env.QA_BASE}${PATH}`); await page.locator(HDR).first().waitFor();
    const cur = await page.evaluate(() => document.querySelector('dialog[id^=Localization-] [aria-current="true"][name=country_code]')?.value);
    if (cur !== 'VN') {
      await openBox(page, HDR);
      await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('dialog[open] button[name=country_code][value=VN]').click()]);
      await page.locator(HDR).first().waitFor();
    }
    const hdr = await page.evaluate(() => ({ cur: document.querySelector('dialog[id^=Localization-] [aria-current="true"][name=country_code]')?.value, hdr: document.querySelector('.localization-form__trigger--header .localization-form__toggle').textContent.replace(/\s+/g, ' ').trim() }));
    rec(out.n3, 'backVN', hdr.cur === 'VN' && /VND/.test(hdr.hdr), hdr);
  } catch (e) { rec(out.n3, 'backVN', false, { error: e.message }); }
}

const disp = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'absent'; }, sel);
async function openMenu(page) {
  await click(page, '.site-header__menu');
  await page.waitForSelector('dialog.menu-drawer[open]'); await still(page);
}
async function n4(browser) {
  const o = out.n4;
  const trig = (sel) => `${sel}`;
  // (a) 375
  let { browser: br, page } = await mk(375, 800);
  const hdr375 = await disp(page, '.localization-form__trigger--header');
  await openMenu(page);
  const drw375 = await disp(page, '.localization-form__trigger--drawer');
  await click(page, DRW); await page.waitForSelector(OPEN); await still(page);
  const m = await page.evaluate(() => { const r = document.querySelector('dialog[id^=Localization-][open]').getBoundingClientRect(); return { h: r.height, r: r.right, vh: innerHeight, vw: innerWidth }; });
  rec(o, 'a_375', hdr375 === 'none' && drw375 !== 'none' && Math.abs(m.h - m.vh) <= 1 && Math.abs(m.r - m.vw) <= 1, { hdr375, drw375, ...m });
  await br.close();
  // (b) 767 / 768
  for (const w of [767, 768]) {
    ({ browser: br, page } = await mk(w, 800));
    const h = await disp(page, '.localization-form__trigger--header');
    await openMenu(page);
    const d = await disp(page, '.localization-form__trigger--drawer');
    rec(o, `b_${w}`, w === 767 ? h === 'none' && d !== 'none' : h !== 'none' && d === 'none', { header: h, drawer: d });
    await br.close();
  }
  // (c) 1440
  ({ browser: br, page } = await mk(1440, 900));
  await openMenu(page);
  const d = await disp(page, '.localization-form__trigger--drawer');
  const gap = await page.evaluate(() => {
    const body = document.querySelector('dialog.menu-drawer[open] .overlay-dialog__body');
    const items = [...document.querySelectorAll('dialog.menu-drawer[open] .menu-drawer__item')]; const last = items[items.length - 1];
    const bb = body.getBoundingClientRect(), pad = parseFloat(getComputedStyle(body).paddingBottom);
    const lastBottom = last ? last.getBoundingClientRect().bottom - bb.top + body.scrollTop : null;
    return { scrollable: body.scrollHeight > body.clientHeight, sh: body.scrollHeight, ch: body.clientHeight, pad, tail: lastBottom == null ? null : Math.round(body.scrollHeight - lastBottom - pad), items: items.length };
  });
  rec(o, 'c_1440', d === 'none' && (gap.tail == null || !gap.scrollable || gap.tail <= 32), { drawer: d, ...gap, note: gap.scrollable ? '' : 'không cuộn (menu ngắn hơn panel): khoảng trống không tính' });
  await br.close();
  // (d) always
  ({ browser: br, page } = await mk(375, 800));
  await page.evaluate((s) => document.querySelector(s).classList.add('localization-form__trigger--always'), '.localization-form__trigger--header');
  const alw = await disp(page, '.localization-form__trigger--header');
  let ok = alw !== 'none', md = {};
  if (ok) {
    await click(page, HDR); await page.waitForSelector(OPEN); await still(page);
    md = await page.evaluate(() => { const r = document.querySelector('dialog[id^=Localization-][open]').getBoundingClientRect(); return { h: r.height, r: r.right, vh: innerHeight, vw: innerWidth }; });
    ok = Math.abs(md.h - md.vh) <= 1 && Math.abs(md.r - md.vw) <= 1;
  }
  rec(o, 'd_always', ok, { display: alw, ...md });
  await br.close();
}

(async () => {
  const { browser, page } = await mk(1440, 900);
  try { await n3(page); await n3Switch(page); }
  catch (e) { out.n3.error = e.message; }
  finally { await backToVN(page); await browser.close(); }
  if (!SKIP_N4) { try { await n4(); } catch (e) { out.n4.error = e.message; } }
  out.n3.console0 = { ok: out.console.length === 0, count: out.console.length };
  console.log(JSON.stringify(out, null, 1));
  const bad = [...Object.values(out.n3), ...Object.values(out.n4)].some((v) => v && v.ok === false) || out.n3.error || out.n4.error;
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
