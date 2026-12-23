// collection-facets-layout.cjs: PRD-22 T02-N1, layout of the collection toolbar, sort menu and filter drawer (Chromium).
// Run from tools/: QA_BASE=... node qa/collection-facets-layout.cjs <1440|375> <bar|menu|fallback|drawer> <outDir> [height]
//   bar      order and visibility of the toolbar controls
//   menu     sort menu against its button, at load and with the button at several heights: below when it fits, above only
//            when below is short and above is not, else below and shrunk (side, gap, edges)
//   fallback removes the @supports (position-area) rule from the CSSOM, then measures the bottom sheet (prints removed count)
//   drawer   filter drawer: left edge, footer visible with every group open, styles of rows/boxes/lines; screenshots
// Writes <mode>-<width>.json and png files into <outDir>. Exit 1 when a T02-N1 number fails.
const fs = require('fs');
const path = require('path');
const qa = require(path.join(process.cwd(), 'qa', 'preview.cjs'));

const width = Number(process.argv[2]);
const mode = process.argv[3];
const out = process.argv[4];
const height = Number(process.argv[5] || (width < 768 ? 812 : 900));
const SORT = '.main-collection__sort-button';
const MENU = '.main-collection__sort-dialog';
const result = { width, height, mode };
const fails = [];
const check = (ok, label) => { if (!ok) fails.push(label); };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const mobile = width < 768;
  const { browser, page } = await qa.openPreview({
    path: '/collections/all',
    viewport: { width, height },
    contextOptions: mobile ? { isMobile: true, hasTouch: true } : {},
  });
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready);
  await qa.settle(page);

  const rect = (sel) => page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const c = getComputedStyle(el);
    const f = (n) => Math.round(n * 100) / 100;
    return { x: f(r.x), y: f(r.y), w: f(r.width), h: f(r.height), r: f(r.right), b: f(r.bottom), display: c.display,
      font: `${c.fontSize}/${c.lineHeight} ${c.fontWeight} ${c.textTransform}`, text: el.innerText.trim().replace(/\s+/g, ' ').slice(0, 40) };
  }, sel);
  const press = async (sel) => {
    let b = await rect(sel);
    if (b.y < 0 || b.b > height) { // below the fold: a coordinate click would miss
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), sel);
      await page.waitForTimeout(250);
      await qa.settle(page);
      b = await rect(sel);
    }
    if (mobile) await page.touchscreen.tap(b.x + b.w / 2, b.y + b.h / 2);
    else await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2);
    await qa.settle(page);
  };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(350); };

  const menuState = async () => {
    await press(SORT);
    const button = await rect(SORT); // read once open: tapping can move the page
    const menu = await rect(MENU);
    // height the menu wants, 8px margins included, also when it had to shrink and scroll
    const need = menu.h + 16 + await page.evaluate((s) => { const b = document.querySelector(s + ' .overlay-dialog__body'); return b.scrollHeight - b.clientHeight; }, MENU);
    const vw = await page.evaluate(() => document.documentElement.clientWidth);
    const side = menu.y >= button.b - 0.5 ? 'below' : menu.b <= button.y + 0.5 ? 'above' : 'overlap';
    const gap = Math.round((side === 'above' ? button.y - menu.b : menu.y - button.b) * 100) / 100;
    return { side, gap, need, startDelta: Math.round((menu.x - button.x) * 100) / 100, endDelta: Math.round((menu.r - button.r) * 100) / 100,
      menu, button, spaceAbove: button.y, spaceBelow: Math.round((height - button.b) * 100) / 100,
      scrollY: await page.evaluate(() => scrollY), inWidth: menu.x >= -0.5 && menu.r <= vw + 0.5, inHeight: menu.y >= -0.5 && menu.b <= height + 0.5 };
  };

  if (mode === 'bar') {
    const items = {
      filter: await rect('.main-collection__filter-button'),
      sort: await rect(SORT),
      size: await rect('.main-collection__size'),
      count: await rect('[data-facets-count]'),
      toolbar: await rect('.main-collection__toolbar'),
    };
    Object.assign(result, items);
    result.detail = await page.evaluate(() => [...document.querySelectorAll('.main-collection__toolbar > *, .main-collection__size-option, .main-collection__toolbar svg')].map((e) => {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const before = getComputedStyle(e, '::before');
      return { el: e.getAttribute('class'), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), color: c.color, borderStart: `${c.borderInlineStartWidth} ${c.borderInlineStartColor}`, before: before.content === 'none' ? null : `${before.width} x ${before.height} ${before.backgroundColor}` };
    }));
    if (mobile) {
      check(items.filter.x < items.sort.x, 'filter left of sort');
      check(items.count.display === 'none' && items.count.w === 0, 'count hidden');
      check(items.size.w === 0, 'grid size hidden');
    } else {
      check(items.filter.r <= items.sort.x && items.sort.r <= items.size.x && items.size.r <= items.count.x, 'order filter, sort, size, count');
    }
    await page.screenshot({ path: path.join(out, `bar-${width}.png`) });
  }

  if (mode === 'menu') {
    const b0 = await rect(SORT);
    if (b0.b <= height) {
    result.atLoad = await menuState();
    await page.screenshot({ path: path.join(out, `menu-load-${width}x${height}.png`) });
    await close();
    } else result.atLoadOffscreen = b0.y;
    result.scan = [];
    const tops = [80, Math.round(height * 0.3), Math.round(height * 0.45), Math.round(height * 0.5), Math.round(height * 0.55), height - 120];
    for (const top of tops) {
      // Page padding lets the button sit anywhere on screen, also lower than its natural place.
      await page.evaluate(({ sel, top }) => {
        document.body.style.paddingTop = '1000px';
        const y = document.querySelector(sel).getBoundingClientRect().top + scrollY;
        window.scrollTo({ top: y - top, behavior: 'instant' });
      }, { sel: SORT, top });
      await page.waitForTimeout(250);
      await qa.settle(page);
      const s = await menuState();
      result.scan.push({ wantedTop: top, ...s });
      if (top === 80) await page.screenshot({ path: path.join(out, `menu-top-${width}x${height}.png`) });
      await close();
    }
    for (const [label, s] of [...(result.atLoad ? [['load', result.atLoad]] : []), ...result.scan.map((s) => ['top' + s.wantedTop, s])]) {
      check(Math.abs(s.gap - 8) <= 1, `${label}: gap ${s.gap}`);
      // lead 2026-12-24: below when it fits; above only when below is short and above is not; else below, shrunk
      const wanted = s.spaceBelow >= s.need || s.spaceAbove < s.need ? 'below' : 'above';
      check(s.side === wanted, `${label}: side ${s.side}, wanted ${wanted} (need ${s.need}, above ${s.spaceAbove}, below ${s.spaceBelow})`);
      check(s.inWidth && s.inHeight, `${label}: outside screen`);
      if (!mobile) check(Math.abs(s.startDelta) <= 1, `${label}: start delta ${s.startDelta}`);
    }
  }

  if (mode === 'fallback') {
    result.removed = await page.evaluate(() => {
      let n = 0;
      const walk = (list) => {
        for (let i = list.cssRules.length - 1; i >= 0; i--) {
          const rule = list.cssRules[i];
          if (rule instanceof CSSSupportsRule && rule.conditionText.includes('position-area') && rule.cssText.includes('overlay-dialog--dropdown')) { list.deleteRule(i); n++; }
          else if (rule.cssRules) walk(rule);
        }
      };
      for (const sheet of document.styleSheets) { try { walk(sheet); } catch (e) { /* cross-origin sheet */ } }
      return n;
    });
    await press(SORT);
    result.menu = await rect(MENU);
    result.title = await rect(`${MENU} .overlay-dialog__title`);
    result.close = await rect(`${MENU} .overlay-dialog__close`);
    result.clip = await page.evaluate((m) => ['.overlay-dialog__title', '.overlay-dialog__close'].map((s) => {
      const c = getComputedStyle(document.querySelector(`${m} ${s}`));
      return { s, clipPath: c.clipPath, position: c.position };
    }), MENU);
    result.anchor = await page.evaluate((m) => getComputedStyle(document.querySelector(m)).positionArea, MENU);
    check(result.removed >= 1, 'no @supports rule removed');
    check(result.menu.x === 0 && result.menu.w >= width - 17 && Math.abs(result.menu.b - height) <= 1, 'not a bottom sheet');
    check(result.title.w > 1 && result.close.w >= 24 && result.clip.every((c) => c.clipPath === 'none'), 'title or close hidden');
    await page.screenshot({ path: path.join(out, `fallback-${width}.png`) });
    if (result.close.w >= 24) { await press(`${MENU} .overlay-dialog__close`); result.closedByButton = await page.evaluate((m) => !document.querySelector(m).open, MENU); check(result.closedByButton, 'close button does not close'); }
  }

  if (mode === 'drawer') {
    await press('.main-collection__filter-button');
    const D = 'dialog.overlay-dialog--drawer-start[open]';
    const state = () => page.evaluate((d) => {
      const dialog = document.querySelector(d);
      const apply = dialog.querySelector('[data-facets-apply]');
      const a = apply.getBoundingClientRect();
      const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2);
      const body = dialog.querySelector('.overlay-dialog__body');
      return { dialog: dialog.getBoundingClientRect().toJSON(), apply: a.toJSON(), applyHit: apply === hit || apply.contains(hit), applyText: apply.innerText.trim(),
        groups: dialog.querySelectorAll('details').length, open: dialog.querySelectorAll('details[open]').length, bodyScroll: [body.scrollHeight, body.clientHeight] };
    }, D);
    result.initial = await state();
    result.backdropFilter = await page.evaluate((d) => getComputedStyle(document.querySelector(d), '::backdrop').backdropFilter, D);
    await page.evaluate((d) => document.querySelectorAll(`${d} details`).forEach((n) => { n.open = true; }), D);
    await qa.settle(page);
    result.allOpen = await state();
    await page.screenshot({ path: path.join(out, `drawer-top-${width}.png`) });
    result.styles = await page.evaluate((d) => {
      const dialog = document.querySelector(d);
      const pick = (sel) => {
        const list = dialog.querySelectorAll(sel);
        const e = list[0];
        if (!e) return { sel, count: 0 };
        const r = e.getBoundingClientRect();
        const c = getComputedStyle(e);
        return { sel, count: list.length, x: r.x, y: r.y, w: r.width, h: r.height, pitch: list[1] ? list[1].getBoundingClientRect().y - r.y : null,
          font: `${c.fontSize}/${c.lineHeight} ${c.fontWeight} ${c.textTransform}`, color: c.color, bg: c.backgroundColor, pad: c.padding, gap: c.gap,
          border: `T ${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor} | B ${c.borderBottomWidth} ${c.borderBottomStyle}`, radius: c.borderRadius, appearance: c.appearance };
      };
      const classes = [...new Set([...dialog.querySelectorAll('[class]')].flatMap((e) => (e.getAttribute('class') || '').split(/\s+/)))];
      return classes.filter((n) => /title|close|facet|summary|apply|icon|header|footer/.test(n)).map((n) => pick('.' + n)).concat([pick('summary'), pick('input[type=checkbox]'), pick('input[type=number]'), pick('input[type=range]'), pick('li')]);
    }, D);
    let i = 0;
    for (const at of [0, 0.34, 0.67, 1]) {
      await page.evaluate(({ d, at }) => { const b = document.querySelector(`${d} .overlay-dialog__body`); b.scrollTop = (b.scrollHeight - b.clientHeight) * at; }, { d: D, at });
      await page.waitForTimeout(150);
      await page.locator(D).screenshot({ path: path.join(out, `drawer-${width}-${i++}.png`) });
    }
    result.scrolledEnd = await state();
    for (const [label, s] of [['initial', result.initial], ['allOpen', result.allOpen], ['scrolledEnd', result.scrolledEnd]]) {
      check(Math.abs(s.dialog.x) < 0.5, `${label}: drawer left ${s.dialog.x}`);
      check(s.applyHit && s.apply.bottom <= height + 0.5 && s.apply.top >= 0, `${label}: apply button not visible`);
    }
  }

  result.fails = fails;
  fs.writeFileSync(path.join(out, `${mode}-${width}x${height}.json`), JSON.stringify(result, null, 1));
  const short = { ...result };
  delete short.styles;
  console.log(JSON.stringify(short));
  if (result.styles) result.styles.forEach((s) => console.log(JSON.stringify(s)));
  console.log(fails.length ? 'FAIL ' + fails.join(' | ') : 'PASS');
  await browser.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(String(e)); process.exit(2); });
