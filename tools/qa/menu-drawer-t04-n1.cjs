/**
 * menu-drawer-t04-n1.cjs — PRD-05b AC-T04-N1: hover/focus/current/Back hover/chuyển cảnh/không JS (2 kiểu lấy từ header-group.json).
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-n1.cjs <outDir> <tag> [path]
 * Chạy đủ 1440 (hover) và 375 (isMobile, hover:none) + biến thể chặn menu-drawer.js. In JSON.
 */
const { openPreview } = require('./preview.cjs');
const [outDir, tag, path = '/?view=qa-menu-drawer'] = process.argv.slice(2);
const deco = (el) => { const c = getComputedStyle(el); return { td: c.textDecorationLine, color: c.color, opacity: c.opacity, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, outlineOffset: c.outlineOffset }; };
const angle = (el) => { const t = getComputedStyle(el).transform; if (t === 'none') return 0; const m = t.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number); return Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI); };

async function open(p, w) {
  await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach((e) => e.remove())).catch(() => {});
  await p.locator('.site-header__menu').first().click();
  await p.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
  await p.waitForTimeout(700);
}

(async () => {
  const out = { tag };
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const mobile = w < 500;
    const r = {};
    const o = await openPreview({ path, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
    const p = o.page;
    r.hoverMedia = await p.evaluate(() => matchMedia('(hover: hover)').matches);
    r.drawerClass = null;
    await open(p, w);
    r.drawerClass = await p.evaluate(() => document.querySelector('dialog[id^="MenuDrawer-"]').className);
    r.enhanced = await p.evaluate(() => !!document.querySelector('dialog[id^="MenuDrawer-"] [data-enhanced]'));
    r.links = await p.evaluate(() => [...document.querySelectorAll('dialog[id^="MenuDrawer-"] .menu-drawer__link')].slice(0, 6).map((a) => a.getAttribute('href') + ' | ' + a.textContent.trim() + ' | cur=' + a.getAttribute('aria-current')));
    await p.screenshot({ path: `${outDir}/${tag}-${w}-l1.png` });
    const link = p.locator('dialog[id^="MenuDrawer-"] .menu-drawer__link:not([aria-current])').first();
    const sum = p.locator('dialog[id^="MenuDrawer-"] .menu-drawer__summary').first();
    // hover: ra ngoài rồi vào
    for (const [name, loc, sel] of [['link', link, null], ['summary', sum, '.menu-drawer__summary-text']]) {
      if (!(await loc.count())) { r['hover-' + name] = 'không có phần tử'; continue; }
      await p.mouse.move(2, 2); await p.waitForTimeout(300);
      const before = await loc.evaluate((e, s) => { const t = s ? e.querySelector(s) : e; return { td: getComputedStyle(t).textDecorationLine, opacity: getComputedStyle(t).opacity, color: getComputedStyle(t).color }; }, sel);
      const bb = await loc.boundingBox();
      if (!mobile) await p.mouse.move(bb.x + 20, bb.y + bb.height / 2); else await loc.hover({ force: true }).catch(() => {});
      await p.waitForTimeout(300);
      const after = await loc.evaluate((e, s) => { const t = s ? e.querySelector(s) : e; return { td: getComputedStyle(t).textDecorationLine, opacity: getComputedStyle(t).opacity, color: getComputedStyle(t).color }; }, sel);
      r['hover-' + name] = { before, after };
      if (name === 'link') await p.screenshot({ path: `${outDir}/${tag}-${w}-hover-link.png` });
    }
    await p.mouse.move(2, 2);
    // focus-visible
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    const items = ['.menu-drawer__link', '.menu-drawer__summary'];
    for (const s of items) {
      const el = p.locator('dialog[id^="MenuDrawer-"] ' + s).first();
      if (!(await el.count())) continue;
      await el.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(150);
      r['focus-' + s] = await el.evaluate((e) => { const c = getComputedStyle(e); return { fv: e.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, offset: c.outlineOffset }; });
      if (s === '.menu-drawer__summary') await p.screenshot({ path: `${outDir}/${tag}-${w}-focus-summary.png` });
    }
    // chuyển cảnh: click summary đầu, mẫu animation giữa chừng
    const wasOpen = await sum.evaluate((e) => e.parentElement.open);
    await p.evaluate(() => { window.__samples = []; });
    await p.evaluate(() => {
      const d = document.querySelector('dialog[id^="MenuDrawer-"]');
      const t0 = performance.now();
      const tick = () => {
        const els = [...d.querySelectorAll('.menu-drawer__panel:not([hidden]), .menu-drawer__nav')].filter((e) => e.offsetParent !== null);
        const e = els[0]; if (e) { const c = getComputedStyle(e); window.__samples.push({ t: Math.round(performance.now() - t0), cls: e.className.split(' ')[0], op: +(+c.opacity).toFixed(2), tf: c.transform, anim: c.animationName, dur: c.animationDuration }); }
        if (performance.now() - t0 < 700) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await sum.click();
    await p.waitForTimeout(90);
    await p.screenshot({ path: `${outDir}/${tag}-${w}-transition-mid.png` });
    await p.waitForTimeout(700);
    const s = await p.evaluate(() => window.__samples);
    r.transition = { enhanced: r.enhanced, n: s.length, first: s.slice(0, 2), mid: s[Math.floor(s.length / 3)], last: s[s.length - 1], minOp: Math.min(...s.map((x) => x.op)) };
    r.transition.anim = s[0] && s[0].anim + ' ' + s[0].dur;
    await p.screenshot({ path: `${outDir}/${tag}-${w}-panel.png` });
    // Back hover
    const back = p.locator('dialog[id^="MenuDrawer-"] .menu-drawer__back:visible').first();
    if (await back.count()) {
      r.backName = await back.evaluate((e) => e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' '));
      await p.mouse.move(2, 2); await p.waitForTimeout(300);
      const q = (e) => { const t = e.querySelector('.menu-drawer__back-text') || e; return { td: getComputedStyle(t).textDecorationLine, opacity: getComputedStyle(t).opacity, bg: getComputedStyle(e).backgroundColor }; };
      const before = await back.evaluate(q);
      const bb = await back.boundingBox();
      if (!mobile) await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); else await back.hover({ force: true }).catch(() => {});
      await p.waitForTimeout(300);
      r.backHover = { before, after: await back.evaluate(q) };
      await p.screenshot({ path: `${outDir}/${tag}-${w}-back-hover.png` });
      await back.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
      r.backFocus = await back.evaluate((e) => { const c = getComputedStyle(e); return { fv: e.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor }; });
    } else r.backName = 'không có Back hiển thị';
    await o.browser.close();

    // mục hiện tại: mở trang theo href của link đầu
    const href = (r.links[0] || '').split(' | ')[0];
    if (href && href.startsWith('/')) {
      const o2 = await openPreview({ path: href, viewport: { width: w, height: h }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
      await open(o2.page, w);
      r.current = await o2.page.evaluate(() => [...document.querySelectorAll('dialog[id^="MenuDrawer-"] .menu-drawer__link[aria-current]')].map((a) => ({ t: a.textContent.trim(), td: getComputedStyle(a).textDecorationLine, color: getComputedStyle(a).color })));
      await o2.page.screenshot({ path: `${outDir}/${tag}-${w}-current.png` });
      await o2.browser.close();
    } else r.current = 'link đầu không có href tương đối: ' + href;

    // không JS
    out[w] = r;
  }
  // không JS: tạo context mới có route chặn
  const pw = require('@playwright/test');
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const browser = await pw.chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.route('**/menu-drawer*.js*', (rt) => rt.abort());
    const p = await ctx.newPage();
    const { STORE, THEME_ID } = require('./preview.cjs');
    await p.goto(STORE + '/password'); const inp = await p.$('input[type=password]');
    if (inp) { await inp.fill(process.env.STORE_PASSWORD); await Promise.all([p.waitForNavigation(), inp.press('Enter')]); }
    await p.goto(`${STORE}${path}${path.includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`, { waitUntil: 'load' });
    await open(p, w);
    const nj = { enhanced: await p.evaluate(() => !!document.querySelector('dialog[id^="MenuDrawer-"] [data-enhanced]')) };
    const sum = p.locator('dialog[id^="MenuDrawer-"] .menu-drawer__summary').first();
    const ar = (st) => sum.evaluate((e, st) => { const a = e.querySelector('.menu-drawer__arrow'); const t = getComputedStyle(a).transform; if (t === 'none') return 0; const m = t.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number); return Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI); }, st);
    nj.closedAngle = await ar(); nj.closedOpen = await sum.evaluate((e) => e.parentElement.open);
    await p.screenshot({ path: `${outDir}/${tag}-${w}-nojs-closed.png` });
    await sum.click(); await p.waitForTimeout(600);
    nj.openAngle = await ar(); nj.openOpen = await sum.evaluate((e) => e.parentElement.open);
    await p.screenshot({ path: `${outDir}/${tag}-${w}-nojs-open.png` });
    nj.diff = Math.abs(nj.openAngle - nj.closedAngle);
    out['nojs-' + w] = nj;
    await browser.close();
  }
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e.stack); process.exit(1); });
