/**
 * menu-drawer-styles-measure.cjs — PRD-05b Task.02: chụp + đo drawer (cấp 1 và cấp con) cho kiểu hiện có trên trang.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-styles-measure.cjs <outDir> <tag> [width=1440] [height=900] [path] [scrollY=0] [hideHeader=0]
 * Ghi <outDir>/<tag>-l1.png, <tag>-l2.png, <tag>-l1-nobackdrop… và in JSON rect/computed (panel, header, nút Menu, X, Back, mục, ::backdrop).
* scrollUp: cuộn lên thêm N px sau khi cuộn xuống scrollY (để header sticky hiện lại).
 * Kiểu (below/sidebar) lấy từ data-style của <menu-drawer>; đổi kiểu bằng header-group.json (không thuộc script).
 */
const { openPreview } = require('./preview.cjs');

(async () => {
  const [outDir, tag, width = '1440', height = '900', path = '/?view=qa-menu-drawer', scrollY = '0', scrollUp = '0'] = process.argv.slice(2);
  const { browser, page } = await openPreview({ path, viewport: { width: +width, height: +height } });
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove()));
  if (+scrollY) { await page.evaluate((y) => window.scrollTo(0, y), +scrollY); await page.waitForTimeout(600); }
  if (+scrollUp) { await page.evaluate((y) => window.scrollBy(0, -y), +scrollUp); await page.waitForTimeout(800); }
  const menuBtn = page.locator('.site-header__menu').first();
  const hdr = await page.evaluate(() => {
    const b = document.querySelector('.site-header__menu').getBoundingClientRect();
    const h = document.querySelector('site-header').getBoundingClientRect();
    const sh = document.querySelector('site-header');
    const kids = [...document.querySelector('.site-header__menu').children].map((c) => { const q = c.getBoundingClientRect(); return [c.tagName, q.x, q.y, q.width, q.height].map((v) => (typeof v === 'number' ? +v.toFixed(1) : v)); });
    return { kids, menuBtn: [b.x, b.y, b.width, b.height].map(Math.round), header: [h.x, h.y, h.width, h.height], hidden: sh.hasAttribute('data-hidden'), sticky: sh.hasAttribute('data-sticky'), shHeight: getComputedStyle(sh).getPropertyValue('--stf-sh-height') };
  });
  await menuBtn.click();
  await page.waitForFunction(() => document.querySelector('dialog[id^="MenuDrawer-"]').open);
  await page.waitForTimeout(700);
  const measure = () => page.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
    const cs = (el, props) => { if (!el) return null; const s = getComputedStyle(el); const o = {}; props.forEach((p) => (o[p] = s[p])); return o; };
    const d = document.querySelector('dialog[id^="MenuDrawer-"]');
    const md = d.querySelector('menu-drawer');
    const T = ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color', 'textTransform', 'fontFamily'];
    const vis = (sel) => [...d.querySelectorAll(sel)].filter((e) => !e.closest('[hidden]') && e.getClientRects().length);
    const bd = getComputedStyle(d, '::backdrop');
    const hdrEl = d.querySelector('.overlay-dialog__header');
    const close = d.querySelector('.overlay-dialog__close');
    const title = d.querySelector('.overlay-dialog__title');
    const back = vis('.menu-drawer__back')[0];
    const panelTitle = vis('.menu-drawer__panel-title')[0];
    const items = vis('.menu-drawer__nav > ul > li > :is(a,summary,button), .menu-drawer__panel .menu-drawer__link, .menu-drawer__panel .menu-drawer__open, .menu-drawer__panel .menu-drawer__summary');
    const sec = vis('.menu-drawer__secondary a');
    const rule = vis('.menu-drawer__secondary')[0];
    return {
      style: md.dataset.style, level: md.dataset.level, vw: innerWidth, vh: innerHeight, docScrollW: document.documentElement.scrollWidth, panelScrollW: [d.scrollWidth, d.clientWidth],
      dialog: r(d), dialogCS: cs(d, ['backgroundColor', 'top', 'position']),
      backdropInset: bd.top + '|' + bd.insetBlockStart, backdropCS: { top: bd.top, left: bd.left, position: bd.position, height: bd.height },
      dlgHeader: r(hdrEl), close: r(close), closeCS: cs(close, ['backgroundColor', 'borderRadius', 'width', 'height']), title: r(title), titleCS: cs(title, T),
      logo: r(d.querySelector('.menu-drawer__logo')), logoImg: r(d.querySelector('.menu-drawer__logo img, .menu-drawer__logo-text')),
      back: r(back), backCS: cs(back, ['backgroundColor', 'borderRadius', ...T, 'paddingLeft', 'paddingRight']), backParent: cs(back && back.querySelector('.menu-drawer__back-parent'), T),
      backIcon: r(back && back.querySelector('svg')),
      panelTitle: r(panelTitle), panelTitleCS: cs(panelTitle, T), panelTitleText: panelTitle && panelTitle.textContent.trim(),
      items: items.map((e) => ({ t: e.textContent.trim().slice(0, 24), ...r(e), arrow: r(e.querySelector('svg')) })),
      itemCS: cs(items[0], T), item2CS: cs(items[items.length - 1], T),
      secondary: sec.map((e) => ({ t: e.textContent.trim(), ...r(e) })), secCS: cs(sec[0], T), secRule: rule && cs(rule, ['borderTopWidth', 'borderTopColor', 'marginTop']), secRect: r(rule),
      footerRule: null,
    };
  });
  const m1 = await measure();
  await page.screenshot({ path: `${outDir}/${tag}-l1.png` });
  const opener = page.locator('dialog[open] .menu-drawer__open').first();
  const out = { tag, width: +width, hdr, l1: m1 };
  if (await opener.count()) {
    await opener.click();
    await page.waitForTimeout(900);
    out.l2 = await measure();
    await page.screenshot({ path: `${outDir}/${tag}-l2.png` });
  }
  require('fs').writeFileSync(`${outDir}/${tag}.json`, JSON.stringify(out, null, 1)); console.log('ok', `${outDir}/${tag}.json`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
