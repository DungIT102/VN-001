// header-layouts-regress-extra.cjs — Chạy (từ tools/): QA_BASE=… STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/header-layouts-regress-extra.cjs
// N6(b) phần chưa có: F1 1440 region/account mở hộp, đóng dropdown; F1 375 nút Menu phải ở Below/Sidebar, Esc trả focus đúng nút.
const { openLayout } = require('./header-layouts-fixture.cjs');
const { settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = [];
const check = (n, ok, d = '') => { res.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${d}`); };
const navOpen = (p) => p.evaluate(() => document.querySelectorAll('header-nav details[open]').length);
const acctOpen = (p) => p.evaluate(() => {
  const host = document.querySelector('shopify-account');
  const all = (r) => [...r.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])]);
  return !!host?.shadowRoot && all(host.shadowRoot).some((e) => e.localName === 'dialog' && e.open);
});
const regionOpen = (p) => p.evaluate(() => !!document.querySelector('dialog[id^=Localization-][open]'));

(async () => {
  const d = await openLayout({ key: 'f1', path: '/', synth: true, viewport: { width: 1440, height: 900 } });
  const p = d.page;
  try {
    const region = p.locator('.localization-form__trigger--header .localization-form__toggle').first();
    const vis = await region.isVisible();
    check('1440 nút khu vực hiện', vis);
    // region
    await p.locator('header-nav summary').first().focus(); await p.keyboard.press('Enter'); await sleep(100);
    const before = await navOpen(p);
    await region.click(); await sleep(400);
    check('1440 region: mở hộp', await regionOpen(p));
    check('1440 region mở khi dropdown mở → dropdown đóng', before === 1 && (await navOpen(p)) === 0, `trước=${before} sau=${await navOpen(p)}`);
    await p.keyboard.press('Escape'); await settle(p, 'body');
    // account
    const acct = p.locator('account-loader a, shopify-account').first();
    const av = await acct.isVisible();
    check('1440 icon tài khoản hiện', av);
    await p.mouse.move(5, 880);
    await p.locator('header-nav summary').first().focus(); await p.keyboard.press('Enter'); await sleep(100);
    const b2 = await navOpen(p);
    await acct.click();
    let o = false; for (let i = 0; i < 40 && !o; i++) { o = await acctOpen(p); if (!o) await sleep(150); }
    check('1440 account: mở hộp', o);
    check('1440 account mở khi dropdown mở → dropdown đóng', b2 === 1 && (await navOpen(p)) === 0, `trước=${b2} sau=${await navOpen(p)}`);
  } catch (e) { check('1440 lỗi', false, e.message); }
  await d.browser.close();

  for (const style of ['below', 'sidebar']) {
    const m = await openLayout({ key: 'f1', path: '/', synth: true, drawerStyle: style, viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true } });
    const q = m.page;
    try {
      const idx = await q.evaluate(() => { const bs = [...document.querySelectorAll('.site-header__menu')].map((b, i) => ({ i, x: b.getBoundingClientRect().x, w: b.getBoundingClientRect().width })).filter((b) => b.w > 0); bs.sort((a, b) => b.x - a.x); return bs.length ? { i: bs[0].i, x: bs[0].x, n: bs.length } : null; });
      check(`375 ${style} có nút Menu hiện`, !!idx, JSON.stringify(idx));
      const btn = q.locator('.site-header__menu').nth(idx.i);
      await btn.tap(); await settle(q, 'body');
      const opened = await q.evaluate((s) => { const dlg = document.querySelector('dialog[open]'); return !!dlg && dlg.className.includes('menu-drawer--' + s); }, style);
      check(`375 ${style} drawer mở`, opened);
      await q.keyboard.press('Escape'); await settle(q, 'body');
      const same = await q.evaluate((i) => document.activeElement === document.querySelectorAll('.site-header__menu')[i], idx.i);
      check(`375 ${style} Esc trả focus đúng nút`, same && !(await q.evaluate(() => !!document.querySelector('dialog[open]'))));
    } catch (e) { check(`375 ${style} lỗi`, false, e.message); }
    await m.browser.close();
  }
  console.log(`${res.filter(Boolean).length}/${res.length}`);
  process.exit(res.every(Boolean) ? 0 : 1);
})();
