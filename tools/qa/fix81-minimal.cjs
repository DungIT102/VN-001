/**
 * fix81-minimal.cjs — FIX-81: the minimal carousel controls in quick view and in the product gallery.
 *
 * Run from tools/:
 *   node qa/fix81-minimal.cjs <style|same|matrix|a11y|contrast|cls> [baseline.json] [--out <dir>]
 *   Store:  QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=$STORE_PASSWORD MSYS_NO_PATHCONV=1 node qa/fix81-minimal.cjs ...
 *   Static: QA_STATIC=<folder with pages.json: {map: {storePath: file.html}}> node qa/fix81-minimal.cjs ...
 *   QA_BROWSER=chromium|firefox|webkit (default chromium)
 *   same <baseline.json>: writes the file when it does not exist, else compares with it.
 *   QA_QV_VIDEO=<path of a list page holding the qa-video quick view link>; QA_EXTRA="/products/a,/products/b" (3D, video: overlap checks in matrix).
 * Image count 2/6/12 = dots removed or cloned in the DOM (layout only). 200 % text = html font-size 32px.
 * Exit 0 = pass, 1 = fail, 2 = could not run.
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const mode = args[0];
const outAt = args.indexOf('--out');
const OUT = outAt > -1 ? args[outAt + 1] : '';
if (outAt > -1) args.splice(outAt, 2);
const STATIC = process.env.QA_STATIC || '';
const ENGINE = process.env.QA_BROWSER || 'chromium';
const HANDLE = 'short-sequinned-strappy-dress';
const P = {
  product: `/products/${HANDLE}`,
  off: `/products/${HANDLE}?view=qa-main-product-off`,
  grid: `/products/${HANDLE}?view=qa-media-grid`,
  qv: '/collections/all?view=qa-quick-view&page=3',
  qvVideo: process.env.QA_QV_VIDEO || '/collections/all?view=qa-quick-view-video',
  ref: '/?view=qa-slideshow-controls',
};
const DLG = '[data-quick-view-root] dialog[open]';
const GALLERY = '.product-media__frame > carousel-slider';
const EXTRA = (process.env.QA_EXTRA || '').split(',').filter(Boolean);
const fails = [];
let checks = 0;
const check = (ok, name, detail = '') => {
  checks++;
  if (!ok) fails.push(name + (detail ? '  ' + detail : ''));
  return ok;
};
const note = (s) => console.log('     ' + s);

async function open(url, { vw = 375, vh = 812, contextOptions = {} } = {}) {
  let browser, context, page;
  if (STATIC) {
    const pw = require('@playwright/test');
    const { map } = JSON.parse(fs.readFileSync(path.join(STATIC, 'pages.json'), 'utf8'));
    const assets = process.env.QA_ASSETS || 'C:/Users/Le Dung/Desktop/VN-003-blog/assets';
    browser = await pw[ENGINE].launch();
    context = await browser.newContext({ viewport: { width: vw, height: vh }, ...contextOptions });
    await context.route('http://static.test/**', (route) => {
      const u = new URL(route.request().url());
      if (u.pathname.startsWith('/assets/')) {
        const name = path.basename(u.pathname);
        const type = name.endsWith('.css') ? 'text/css' : 'text/javascript';
        const file = path.join(assets, name);
        return route.fulfill(fs.existsSync(file) ? { contentType: type, body: fs.readFileSync(file) } : { status: 404, body: '' });
      }
      const hit = map[u.pathname + u.search];
      return route.fulfill(hit ? { contentType: 'text/html', body: fs.readFileSync(path.join(STATIC, hit)) } : { status: 404, body: '' });
    });
    page = await context.newPage();
    const res = await page.goto('http://static.test' + url);
    if (res.status() !== 200) throw new Error('no static page for ' + url);
  } else {
    const { openPreview } = require('./preview.cjs');
    ({ browser, context, page } = await openPreview({ path: url, browserName: ENGINE, viewport: { width: vw, height: vh }, contextOptions, noPopup: true }));
  }
  await page.waitForFunction(() => !document.querySelector('carousel-slider:has(.carousel__controls):not(:defined)'), null, { timeout: 10000 });
  return { browser, context, page };
}

/** Opens a page holding the wanted carousel; `target` is 'gallery', 'qv' or 'ref'. Returns the carousel selector. */
async function openTarget(url, target, o = {}) {
  const vw = o.vw || 375;
  // FIX-34: the quick view button is hidden below 48em on the store, so open wide and then shrink
  const session = await open(url, { ...o, vw: target === 'qv' && !STATIC ? Math.max(vw, 1440) : vw });
  const { page } = session;
  let sel = target === 'gallery' ? GALLERY : 'carousel-slider';
  if (target === 'qv') {
    const handle = o.handle || HANDLE;
    await page.locator(`a[data-quick-view][href*="/products/${handle}"]`).first().click({ force: true });
    await page.locator(DLG + ' carousel-slider').first().waitFor({ timeout: 15000 });
    await page.waitForFunction((d) => !document.querySelector(d + ' carousel-slider:not(:defined)'), DLG);
    await page.setViewportSize({ width: vw, height: o.vh || 812 });
    sel = DLG + ' carousel-slider';
  }
  await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.mouse.move(1, 1);
  await rest(page);
  return { ...session, sel };
}
const rest = async (page) => {
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect.getTiming().iterations !== Infinity && a.effect.getTiming().duration < 2000).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]));
  await page.waitForTimeout(80);
};
const shot = async (locator, name) => {
  if (OUT) await locator.screenshot({ path: path.join(OUT, `${ENGINE}-${name}.png`) }).catch(() => {});
};

// ---------- N1 style ----------
async function styleSnapshot(page, sel) {
  return page.locator(sel).first().evaluate((c) => {
    const props = ['color', 'background-color', 'filter', 'width', 'height', 'transition', 'clip-path'];
    const q = (s) => c.querySelector(s);
    const parts = {
      prev: q('.carousel__prev'),
      next: q('.carousel__next'),
      dots: q('.carousel__dots'),
      currentDot: q('.carousel__dot[aria-current="true"]'),
      idleDot: q('.carousel__dot[aria-current="false"]'),
    };
    const out = {};
    for (const [name, el] of Object.entries(parts)) {
      for (const pseudo of name.endsWith('Dot') ? ['', '::before', '::after'] : ['']) {
        const cs = getComputedStyle(el, pseudo || null);
        for (const p of props) {
          if (name === 'dots' && (p === 'width' || p === 'height')) continue;
          out[`${name}${pseudo} ${p}`] = cs.getPropertyValue(p);
        }
      }
    }
    return { out, pause: !!q('.carousel__pause'), progress: c.hasAttribute('data-progress') };
  });
}
async function runStyle() {
  const ref = await openTarget(P.ref, 'ref');
  const want = await styleSnapshot(ref.page, ref.sel);
  await ref.browser.close();
  for (const [name, url, target] of [['gallery', P.product, 'gallery'], ['quickview', P.qv, 'qv']]) {
    const s = await openTarget(url, target);
    const got = await styleSnapshot(s.page, s.sel);
    const diff = Object.keys(want.out).filter((k) => want.out[k] !== got.out[k]);
    check(!diff.length, `${name}@375 differs from slideshow in ${diff.length} of ${Object.keys(want.out).length} values`, diff.slice(0, 6).map((k) => `\n       ${k}: ${want.out[k]} -> ${got.out[k]}`).join(''));
    check(!got.pause && !got.progress, `${name}: pause button or data-progress present`);
    note(`${name}: ${Object.keys(want.out).length} values compared, ${diff.length} differ${diff.length ? ': ' + diff.join(', ') : ''}`);
    await shot(s.page.locator(s.sel).first(), `style-${name}`);
    await s.browser.close();
  }
}

// ---------- N2 same ----------
async function sameSnapshot(page, sel) {
  return page.locator(sel).first().evaluate((c) => {
    const frame = c.getBoundingClientRect();
    const out = {};
    const nodes = [c, ...c.querySelectorAll('.carousel__controls, .carousel__controls *, .carousel__track')];
    nodes.forEach((el, i) => {
      for (const pseudo of ['', '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo || null);
        if (cs.display === 'none' || (pseudo && ['none', 'normal'].includes(cs.content))) continue;
        if (!pseudo && el !== c && !el.getClientRects().length) continue;
        const style = {};
        for (const p of cs) if (!p.startsWith('--')) style[p] = cs.getPropertyValue(p);
        if (!pseudo) {
          const b = el.getBoundingClientRect();
          style.rect = [b.x - frame.x, b.y - frame.y, b.width, b.height].map((n) => Math.round(n * 10) / 10).join(' ');
        }
        out[`${i} ${el.tagName}.${el.classList[0] || ''}${pseudo}`] = style;
      }
    });
    return out;
  });
}
async function runSame(file) {
  if (!file) throw new Error('same needs <baseline.json>');
  const cells = [
    ['thumbs@768', P.product, { vw: 768 }],
    ['thumbs@1440', P.product, { vw: 1440, vh: 900 }],
    ['thumbs-forced@1440', P.product, { vw: 1440, vh: 900, contextOptions: { forcedColors: 'active' } }],
    ['grid@375', P.grid, { vw: 375 }],
    ['grid@1440', P.grid, { vw: 1440, vh: 900 }],
    ['slideshow@375', P.ref, {}],
    ['slideshow@1440', P.ref, { vw: 1440, vh: 900 }],
    ['slideshow-forced@375', P.ref, { contextOptions: { forcedColors: 'active' } }],
    ...(STATIC ? [['zoom@375', P.product, { dialog: true }], ['zoom@1440', P.product, { vw: 1440, vh: 900, dialog: true }]] : []),
    ...(STATIC ? [['bar@375', '/?view=qa-bar', {}], ['bar@1440', '/?view=qa-bar', { vw: 1440, vh: 900 }]] : []),
  ];
  const now = {};
  for (const [key, url, o] of cells) {
    const s = await openTarget(url, url === P.product || url === P.grid ? 'gallery' : 'ref', o);
    if (o.dialog) {
      s.sel = '.product-media__dialog carousel-slider';
      await s.page.locator('.product-media__dialog').evaluate((d) => d.showModal());
      await s.page.waitForTimeout(600);
    }
    // the autoplay progress bar depends on the clock: freeze it
    await s.page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
    await s.page.waitForTimeout(100);
    now[key] = await sameSnapshot(s.page, s.sel);
    now[key].pixels = { png: (await s.page.locator(s.sel).first().screenshot({ animations: 'disabled' })).toString('base64') };
    await s.browser.close();
  }
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(now));
    console.log('baseline written: ' + file);
    return;
  }
  const base = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const [key] of cells) {
    const a = base[key] || {};
    const b = now[key];
    const diffs = [];
    for (const el of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!a[el] || !b[el]) { diffs.push(`${el}: only ${a[el] ? 'before' : 'after'}`); continue; }
      for (const p of Object.keys(a[el])) if (a[el][p] !== b[el][p]) diffs.push(`${el} ${p}: ${a[el][p]} -> ${b[el][p]}`);
    }
    check(Object.keys(a).length > 0 && !diffs.length, `${key}: ${diffs.length} differences`, diffs.slice(0, 6).map((d) => '\n       ' + d).join(''));
    note(`${key}: ${Object.keys(b).length} boxes, ${diffs.length} differ`);
  }
}

// ---------- N3 matrix ----------
async function setCount(page, sel, n) {
  await page.locator(sel).first().evaluate((c, n) => {
    const box = c.querySelector('.carousel__dots');
    const dots = [...box.children];
    dots.slice(n).forEach((d) => d.remove());
    for (let i = dots.length; i < n; i++) box.append(dots[1].cloneNode(true));
  }, n);
}
const geometry = (page, sel) => page.locator(sel).first().evaluate((c) => {
  const r = (e) => e.getBoundingClientRect();
  const frame = c.closest('.product-media__frame') || c.closest('.quick-view__media') || c;
  const f = r(frame);
  const prev = r(c.querySelector('.carousel__prev'));
  const next = r(c.querySelector('.carousel__next'));
  const box = r(c.querySelector('.carousel__dots'));
  const dots = [...c.querySelectorAll('.carousel__dot')].map(r);
  const hasPrev = prev.width > 0;
  const shown = [...(hasPrev ? [prev, next] : []), box, ...dots];
  const out = shown.filter((b) => b.left < f.left - 0.5 || b.right > f.right + 0.5 || b.top < f.top - 0.5 || b.bottom > f.bottom + 0.5).length;
  const others = [...frame.querySelectorAll('.product-media__zoom, product-model button, .carousel__slide button, .carousel__slide video')]
    .filter((e) => !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden' && r(e).width > 0 && r(e).right > f.left && r(e).left < f.right);
  const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const overlaps = others.filter((e) => shown.some((b) => hit(b, r(e)))).map((e) => e.className || e.tagName);
  const mid = (b) => (b.top + b.bottom) / 2;
  const rtl = getComputedStyle(c).direction === 'rtl';
  const [first, last] = rtl ? [next, prev] : [prev, next];
  const oneRow = !hasPrev || (Math.abs(mid(prev) - mid(next)) <= 1 && mid(prev) >= box.top && mid(prev) <= box.bottom && first.right <= box.left + 0.5 && last.left >= box.right - 0.5);
  const dotRows = new Set(dots.map((d) => Math.round(d.top))).size;
  const minDot = Math.min(...dots.map((d) => Math.min(d.width, d.height)));
  const sc = c.closest('.overlay-dialog__body') || document.documentElement;
  return {
    frame: Math.round(f.width), row: Math.round((hasPrev ? last.right - first.left : box.width)), dotRows, oneRow, out, overlaps, minDot,
    scroll: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, sc.scrollWidth - sc.clientWidth),
    travel: getComputedStyle(c.querySelector('.carousel__dots')).paddingInlineEnd,
  };
});
async function runMatrix() {
  const cells = [];
  const targets = [['gallery', P.product, 'gallery'], ['quickview', P.qv, 'qv']];
  for (const vw of [320, 375]) for (const t of targets) cells.push({ vw, t, counts: [2, 6, 12], zooms: [16, 32] });
  for (const vw of [768, 1440]) for (const t of [['gallery-off', P.off, 'gallery'], targets[1]]) cells.push({ vw, t, counts: [2, 6, 12], zooms: [16, 32] });
  for (const url of EXTRA) for (const vw of [320, 375]) cells.push({ vw, t: [url, url, 'gallery'], counts: [null], zooms: [16, 32] });
  for (const { vw, t: [name, url, target], counts, zooms } of cells) {
    for (const n of counts) for (const font of zooms) for (const dir of ['ltr', 'rtl']) {
      const s = await openTarget(url, target, { vw });
      await s.page.evaluate(({ font, dir }) => {
        document.documentElement.style.fontSize = font + 'px';
        document.documentElement.dir = dir;
      }, { font, dir });
      if (n) await setCount(s.page, s.sel, n);
      await s.page.locator(s.sel).first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await rest(s.page);
      const g = await geometry(s.page, s.sel);
      const key = `${name} ${vw} ${font === 32 ? '200%' : '100%'} n=${n ?? 'as is'} ${dir}`;
      const ok = g.oneRow && !g.out && g.scroll <= 0 && !g.overlaps.length && g.minDot >= 24;
      check(ok, key, JSON.stringify(g));
      console.log(`${ok ? 'PASS' : 'FAIL'} ${key.padEnd(36)} frame ${g.frame} row ${g.row} dotRows ${g.dotRows} dot ${g.minDot} travel ${g.travel} outside ${g.out} overlap ${g.overlaps.length} hscroll ${g.scroll}`);
      if (dir === 'ltr' && (vw === 320 && font === 32)) await shot(s.page.locator(s.sel).first(), `matrix-${name.replace(/\W+/g, '_')}-320-200-n${n}`);
      await s.browser.close();
    }
  }
}

// ---------- A1 a11y ----------
const forceImages = (page, color) => page.evaluate(async (color) => {
  const src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600"><rect width="480" height="600" fill="${color}"/></svg>`);
  const imgs = [...document.querySelectorAll('.carousel__slide img')];
  imgs.forEach((i) => { i.removeAttribute('srcset'); i.removeAttribute('sizes'); i.loading = 'eager'; i.src = src; i.style.objectFit = 'cover'; });
  await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
  document.querySelectorAll('.product-media__frame, .quick-view__media, .product-media__slide').forEach((e) => (e.style.backgroundColor = color));
}, color);
async function runA11y() {
  const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  for (const [name, url, target, widths] of TARGETS) {
    for (const vw of widths) {
      const key = `${name}@${vw}`;
      const s = await openTarget(url, target, { vw, vh: vw === 375 ? 812 : 900, contextOptions: { deviceScaleFactor: 2 } });
      const { page, sel } = s;
      const size = await page.locator(sel).first().evaluate((c) => {
        const vis = [...c.querySelectorAll('.carousel__button, .carousel__dot')].filter((e) => e.getClientRects().length);
        const mid = [...c.querySelectorAll('.carousel__dot')].map((d) => { const b = d.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
        return {
          small: vis.filter((e) => e.getBoundingClientRect().width < 23.9 || e.getBoundingClientRect().height < 23.9).length,
          gap: Math.min(...mid.slice(1).map((m, i) => Math.hypot(m[0] - mid[i][0], m[1] - mid[i][1]))),
          count: vis.length,
        };
      });
      check(size.small === 0, `${key}: ${size.small} controls under 24x24`);
      check(size.gap >= 23.9, `${key}: dot centres ${size.gap}px apart`);
      for (const [bg, label] of BGS) {
        const rings = [];
        await forceImages(page, bg);
        // Tab from the element before the first control; WebKit needs Alt+Tab to reach buttons
        const tab = ENGINE === 'webkit' ? 'Alt+Tab' : 'Tab';
        await page.locator(sel).first().evaluate((c) => {
          const first = [...c.querySelectorAll('.carousel__button, .carousel__dot')].find((e) => e.getClientRects().length);
          document.querySelector('[data-fix81-start]')?.remove();
          const start = document.createElement('span');
          start.tabIndex = 0;
          start.dataset.fix81Start = '';
          first.closest('.carousel__controls').before(start);
          start.focus();
        });
        const seen = [];
        for (let i = 0; i < size.count; i++) {
          await page.keyboard.press(tab);
          await rest(page);
          seen.push(await page.evaluate(() => {
            const e = document.activeElement;
            const cs = getComputedStyle(e);
            const b = e.getBoundingClientRect();
            const halo = parseFloat((cs.boxShadow.match(/0px 0px 0px ([\d.]+)px/) || [0, 0])[1]);
            const ring = Math.max(halo, parseFloat(cs.outlineWidth) + Math.max(0, parseFloat(cs.outlineOffset)));
            let clipped = false;
            for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
              if (getComputedStyle(a).overflow === 'visible') continue;
              const k = a.getBoundingClientRect();
              if (b.left - ring < k.left - 0.5 || b.right + ring > k.right + 0.5 || b.top - ring < k.top - 0.5 || b.bottom + ring > k.bottom + 0.5) clipped = true;
            }
            return { thumb: !!e.querySelector('img') && getComputedStyle(e.querySelector('img')).display !== 'none', control: e.matches('.carousel__button, .carousel__dot'), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2, clipped };
          }));
          if (i === 0) await shot(page.locator(sel).first(), `focus-${key}-${label}`);
          // thumbnails keep their old ring (checked by "same")
          if (seen[i].control && !seen[i].thumb) {
            const r = await contrastOf(page, page.locator(':focus'), '.carousel__prev, .carousel__next, .carousel__dots { filter: none !important; } .carousel__button:focus-visible, .carousel__dot:focus-visible { outline-color: #f0f !important; }', true);
            rings.push(r.ratio);
          }
        }
        const good = seen.filter((x) => x.control && x.ring && !x.clipped).length;
        if (rings.length) {
          check(Math.min(...rings) >= 3, `${key} ${label}: focus ring ${Math.min(...rings)}:1`);
          note(`${key} ${label}: focus ring against the pixels outside it, min ${Math.min(...rings)}:1 over ${rings.length} controls`);
        }
        check(good === size.count, `${key} ${bg}: focus ring full on ${good} of ${size.count} controls`, JSON.stringify(seen.filter((x) => !(x.control && x.ring && !x.clipped)).slice(0, 3)));
      }
      await page.evaluate(() => document.querySelector('[data-fix81-start]')?.remove());
      await page.evaluate(axeSource);
      const axe = await page.locator(sel).first().evaluate(async (c) => (await window.axe.run(c)).violations.map((v) => `${v.id}(${v.nodes.length})`));
      check(!axe.length, `${key}: axe ${axe.join(' ')}`);
      // hover (quick view and gallery without thumbnails show the buttons)
      const next = page.locator(`${sel} .carousel__next`).first();
      if (await next.isVisible()) {
        for (const [bg, label] of BGS) {
          await forceImages(page, bg);
          await next.hover();
          await rest(page);
          await page.waitForTimeout(400);
          const hov = await next.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, filter: getComputedStyle(e).filter }));
          const r = await contrastOf(page, next.locator('.icon'), MASKS.next[1]);
          check(hov.bg === 'rgb(255, 255, 255)' && hov.filter === 'none' && r.ratio >= 3, `${key} ${label}: hover`, JSON.stringify({ ...hov, ratio: r.ratio }));
          note(`${key} ${label}: hover disc ${hov.bg}, filter ${hov.filter}, glyph ${r.ratio}:1`);
        }
        await page.mouse.move(1, 1);
      }
      await page.emulateMedia({ forcedColors: 'active' });
      await rest(page);
      const forced = await page.locator(sel).first().evaluate((c) => {
        const clear = (v) => v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
        const vis = (e) => e.getClientRects().length;
        const buttons = [...c.querySelectorAll('.carousel__button')].filter(vis).filter((e) => getComputedStyle(e).borderTopStyle !== 'solid' || getComputedStyle(e).filter !== 'none');
        const dots = [...c.querySelectorAll('.carousel__dot')].filter((d) => {
          if (d.querySelector('img') && getComputedStyle(d.querySelector('img')).display !== 'none') return false;
          return clear(getComputedStyle(d, '::before').backgroundColor);
        });
        const cur = c.querySelector('.carousel__dot[aria-current="true"]');
        const idle = c.querySelector('.carousel__dot[aria-current="false"]');
        const thumb = !!cur.querySelector('img') && getComputedStyle(cur.querySelector('img')).display !== 'none';
        const mark = (d) => (thumb ? getComputedStyle(d).borderBottomColor : getComputedStyle(d, '::after').opacity + getComputedStyle(d, '::before').clipPath);
        return { buttons: buttons.length, dots: dots.length, same: mark(cur) === mark(idle) };
      });
      check(!forced.buttons && !forced.dots && !forced.same, `${key}: forced-colors`, JSON.stringify(forced));
      await shot(page.locator(sel).first(), `forced-${key}`);
      await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' });
      const slow = await page.locator(sel).first().evaluate((c) => {
        let max = 0;
        for (const e of c.querySelectorAll('.carousel__button, .carousel__dots, .carousel__dot')) {
          for (const p of [null, '::before', '::after']) max = Math.max(max, ...getComputedStyle(e, p).transitionDuration.split(',').map(parseFloat));
        }
        return max;
      });
      check(slow <= 0.011, `${key}: reduced-motion transition ${slow}s`);
      note(`${key}: ${size.count} controls, dot centres >= ${size.gap.toFixed(1)}px, axe ${axe.length}, reduced-motion ${slow}s`);
      await s.browser.close();
    }
  }
}

// ---------- A2 contrast ----------
/**
 * Contrast of the mark against the pixels 1 CSS px outside it (DPR 2; this decides PASS), and against the first device pixel
 * outside it (edge, information only: the drop-shadow is strongest there). The mask is the mark repainted magenta.
 */
async function contrastOf(page, target, maskCss, outer = false) {
  const box = await target.boundingBox();
  const clip = { x: box.x - 6, y: box.y - 6, width: box.width + 12, height: box.height + 12 };
  const normal = (await page.screenshot({ clip, animations: 'disabled' })).toString('base64');
  const style = await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' + maskCss });
  // the style tag must live inside the top layer document: a modal dialog shares the document styles
  const magenta = (await page.screenshot({ clip, animations: 'disabled' })).toString('base64');
  await style.evaluate((e) => e.remove());
  return page.evaluate(async ({ normal, magenta, outer }) => {
    const load = async (b64) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, img.width, img.height);
    };
    const a = await load(normal);
    const m = await load(magenta);
    const { width: w, height: h } = a;
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m.data[(y * w + x) * 4] > 200 && m.data[(y * w + x) * 4 + 1] < 70 && m.data[(y * w + x) * 4 + 2] > 200;
    const near = (x, y, r) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (on(x + i, y + j)) return true; return false; };
    const lum = (i) => {
      const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(a.data[i]) + 0.7152 * f(a.data[i + 1]) + 0.0722 * f(a.data[i + 2]);
    };
    const fg = [];
    const bg = [];
    const edge = [];
    const far = [];
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const out = (x, y) => !outer || x < x0 || x > x1 || y < y0 || y > y1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (on(x, y)) fg.push(lum((y * w + x) * 4));
      else if (near(x, y, 2) && !near(x, y, 1)) { if (out(x, y)) bg.push(lum((y * w + x) * 4)); }
      else if (near(x, y, 6) && !near(x, y, 5)) far.push(lum((y * w + x) * 4));
      else if (near(x, y, 1)) edge.push(lum((y * w + x) * 4));
    }
    if (!fg.length || !bg.length) return { ratio: 0, pixels: fg.length };
    const median = (l) => l.sort((p, q) => p - q)[Math.floor(l.length / 2)];
    const f = median(fg);
    const cr = (p, q) => Math.round(((Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05)) * 100) / 100;
    const ring = median(bg);
    const away = median(far);
    // eff: the mark stands out from the far background by itself, or through its outline (mark/outline and outline/background)
    return { ratio: cr(f, ring), edge: cr(f, median(edge)), ringFar: cr(ring, away), eff: Math.max(cr(f, away), Math.min(cr(f, ring), cr(ring, away))), pixels: fg.length };
  }, { normal, magenta, outer });
}
const MASKS = {
  prev: ['.carousel__prev .icon', '.carousel__prev, .carousel__next { filter: none !important; } .carousel__prev .icon { color: #f0f !important; }'],
  next: ['.carousel__next .icon', '.carousel__prev, .carousel__next { filter: none !important; } .carousel__next .icon { color: #f0f !important; }'],
  idle: ['.carousel__dot[aria-current="false"]', '.carousel__dots { filter: none !important; } .carousel__dots .carousel__dot[aria-current="false"]::before { background: #f0f !important; opacity: 1 !important; }'],
  current: ['.carousel__dot[aria-current="true"]', '.carousel__dots { filter: none !important; } .carousel__dots .carousel__dot[aria-current="true"]::after { background: #f0f !important; opacity: 1 !important; }'],
};
async function measureMarks(page, sel, key) {
  const row = [];
  for (const [mark, [part, css]] of Object.entries(MASKS)) {
    const target = page.locator(`${sel} ${part}`).first();
    // from 48em the gallery dots are thumbnails: no bar to measure (their look is covered by the 'same' mode)
    if (!(await target.isVisible()) || (await target.locator('img').isVisible())) continue;
    const r = await contrastOf(page, target, css);
    row.push(`${mark} ${r.ratio}/${r.ringFar}/${r.eff}`);
    check(r.ratio >= 3, `${key} ${mark}: ${r.ratio}:1 next to the mark`, `mask ${r.pixels}px`);
    check(r.eff >= 3, `${key} ${mark}: ${r.eff}:1 against the far background`);
  }
  console.log('     ' + key.padEnd(44) + row.join('  '));
}
const backgrounds = (page, sel) => page.locator(sel).first().evaluate((c) => [...c.querySelectorAll('.carousel__prev, .carousel__next, .carousel__dots')].map((e) => getComputedStyle(e).backgroundColor));
const TARGETS = [['gallery', P.product, 'gallery', [375, 1440]], ['gallery-off', P.off, 'gallery', [1440]], ['quickview', P.qv, 'qv', [375, 1440]]];
const BGS = [['#ffffff', 'white'], ['#000000', 'black'], ['#777777', 'gray']];
async function runContrast() {
  console.log('     cells: mark/outline next to it | outline/far background | effective (mark against far background)');
  const o = (vw) => ({ vw, vh: vw === 375 ? 812 : 900, contextOptions: { deviceScaleFactor: 2 } });
  for (const [name, url, target, widths] of TARGETS) {
    for (const vw of widths) {
      const s = await openTarget(url, target, o(vw));
      for (const [bg, label] of BGS) {
        await forceImages(s.page, bg);
        await rest(s.page);
        await measureMarks(s.page, s.sel, `${name}@${vw} ${label}`);
        await shot(s.page.locator(s.sel).first(), `contrast-${name}-${vw}-${label}`);
      }
      await s.browser.close();
    }
  }
  const schemes = STATIC ? JSON.parse(fs.readFileSync(path.join(STATIC, 'pages.json'), 'utf8')).schemes : ['color-scheme-1', 'color-scheme-2', 'color-scheme-3'];
  for (const vw of [375, 1440]) {
    const s = await openTarget(P.qvVideo, 'qv', { ...o(vw), handle: 'qa-video' });
    for (const scheme of schemes) {
      await s.page.locator(DLG).evaluate((d, { scheme, schemes }) => { d.classList.remove(...schemes); d.classList.add(scheme); }, { scheme, schemes });
      await forceImages(s.page, '#ffffff');
      await rest(s.page);
      const got = await backgrounds(s.page, s.sel);
      const want = vw === 375 ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0)';
      check(got.every((g) => g === want), `video@${vw} ${scheme}: background ${got.join(' | ')}, want ${want}`);
      if (vw === 375) await measureMarks(s.page, s.sel, `video@${vw} ${scheme}`);
      else note(`video@${vw} ${scheme}: background ${got[0]}`);
      await shot(s.page.locator(DLG), `video-${vw}-${scheme}`);
    }
    await s.browser.close();
  }
}

// ---------- P1 cls ----------
async function runCls() {
  for (const [name, url, target] of [['gallery', P.product, 'gallery'], ['quickview', P.qv, 'qv']]) {
    for (const vw of [375, 1440]) {
      const s = await openTarget(url, target, { vw, vh: vw === 375 ? 812 : 900 });
      const { page, sel } = s;
      const supported = await page.evaluate(() => {
        window.__shifts = [];
        if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return false;
        new PerformanceObserver((l) => l.getEntries().forEach((e) => (e.sources || []).forEach((x) => {
          const n = x.node && (x.node.nodeType === 1 ? x.node : x.node.parentElement);
          if (n && n.closest('.carousel')) window.__shifts.push({ value: e.value, node: n.className });
        }))).observe({ type: 'layout-shift' });
        return true;
      });
      const boxes = () => page.locator(sel).first().evaluate((c) => {
        const f = c.getBoundingClientRect();
        return [...c.querySelectorAll('.carousel__prev, .carousel__next, .carousel__dots, .carousel__track')].map((e) => { const b = e.getBoundingClientRect(); return [b.x - f.x, b.y - f.y, b.width, b.height].map(Math.round).join(' '); }).concat([f.width, f.height].map(Math.round).join(' ')).join('|');
      });
      const before = await boxes();
      const button = page.locator(`${sel} .carousel__next`).first();
      const next = (await button.isVisible()) ? button : null;
      for (let i = 1; i <= 3; i++) {
        if (next) await next.click();
        else await page.locator(`${sel} .carousel__dot`).nth(i).click();
        await page.waitForTimeout(900);
        check((await boxes()) === before, `${name}@${vw} step ${i}: controls or frame moved`, `${before} -> ${await boxes()}`);
      }
      // variant change: only where the quick view has option inputs (store)
      const option = page.locator(`${DLG} .quick-view__purchase input[type=radio]:not(:checked)`);
      if (target === 'qv' && (await option.count())) {
        await option.first().check({ force: true });
        await page.waitForTimeout(3000);
        await rest(page);
      } else if (target === 'qv') note(`${name}@${vw}: variant change NOT CHECKED (no option inputs on this page)`);
      const shifts = await page.evaluate(() => window.__shifts);
      check(!shifts.length, `${name}@${vw}: ${shifts.length} layout shifts from .carousel`, JSON.stringify(shifts.slice(0, 3)));
      note(`${name}@${vw}: ${supported ? shifts.length + ' layout-shift sources' : 'layout-shift not supported, rects only'}`);
      await s.browser.close();
    }
  }
}

// ---------- CM-2 slideshow without autoplay ----------
/** Box geometry of the control row; 1px slack. `oneLine`: previous, next and every dot share one centre line. */
const rowGeometry = (page, sel) => page.locator(sel).first().evaluate((c) => {
  const r = (e) => e.getBoundingClientRect();
  const f = r(c);
  const buttons = [...c.querySelectorAll('.carousel__button')].map(r);
  const dots = [...c.querySelectorAll('.carousel__dot')].map(r);
  const all = [...buttons, ...dots];
  const mid = all.map((b) => (b.top + b.bottom) / 2);
  const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  return {
    oneLine: Math.max(...mid) - Math.min(...mid) <= 1,
    outside: all.filter((b) => b.left < f.left - 0.5 || b.right > f.right + 0.5 || b.top < f.top - 0.5 || b.bottom > f.bottom + 0.5).length,
    overlaps: all.reduce((n, a, i) => n + all.slice(i + 1).filter((b) => hit(a, b)).length, 0),
    hscroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    min: Math.round(Math.min(...all.flatMap((b) => [b.width, b.height])) * 10) / 10,
    dotRows: new Set(dots.map((d) => Math.round(d.top))).size,
    height: Math.round(r(c.querySelector('.carousel__controls')).height),
  };
});
/**
 * off <baseline.json>: first run (dev code) records, second run (new code) compares. Pages "/?view=off-<n>" hold a slideshow
 * with bottom controls, no autoplay and n slides. QA_WIDTHS limits the widths (default 320,375,1440).
 * A cell at normal text size whose row was one line must not change at all; every other cell only has to hold together.
 */
async function runOff(file) {
  if (!file) throw new Error('off needs <baseline.json>');
  const base = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const now = {};
  for (const vw of (process.env.QA_WIDTHS || '320,375,1440').split(',').map(Number)) {
    for (const font of [16, 32]) for (const n of [2, 6, 12]) {
      const s = await openTarget(`/?view=off-${n}`, 'ref', { vw, vh: vw === 1440 ? 900 : 812 });
      await s.page.evaluate((font) => (document.documentElement.style.fontSize = font + 'px'), font);
      await s.page.locator(s.sel).first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await rest(s.page);
      const key = `${vw} ${font === 32 ? '200%' : '100%'} n=${n}`;
      const g = await rowGeometry(s.page, s.sel);
      const style = await sameSnapshot(s.page, s.sel);
      const png = await s.page.locator(s.sel).first().screenshot({ animations: 'disabled' });
      if (OUT) fs.writeFileSync(path.join(OUT, `${ENGINE}-off-${base ? 'new' : 'dev'}-${key.replace(/[ %=]+/g, '_')}.png`), png);
      now[key] = { g, style, png: png.toString('base64') };
      await s.browser.close();
      if (!base) continue;
      const a = base[key];
      const props = {};
      for (const el of new Set([...Object.keys(a.style), ...Object.keys(style)])) {
        for (const p of Object.keys({ ...a.style[el], ...style[el] })) if (a.style[el]?.[p] !== style[el]?.[p]) props[p] = (props[p] || 0) + 1;
      }
      const image = a.png !== now[key].png;
      const changed = image || Object.keys(props).length > 0;
      const holds = g.hscroll <= 0 && !g.outside && !g.overlaps && g.min >= 24;
      const strict = font === 16 && a.g.oneLine;
      check(strict ? !changed : holds, `${key}: ${strict ? 'one line in dev, must be identical' : 'layout'}`, `image ${image ? 'differs' : 'same'}, rect ${props.rect || 0}, props ${Object.keys(props).join(' ')}`);
      if (!strict && !holds) note(`${key}: dev ${JSON.stringify(a.g)}`);
      console.log(`${key.padEnd(16)} ${strict ? 'strict' : 'loose '} image ${image ? 'DIFF' : 'same'} rect ${props.rect || 0} props [${Object.keys(props).join(' ')}]\n     dev ${JSON.stringify(a.g)}\n     new ${JSON.stringify(g)}`);
    }
  }
  if (!base) {
    fs.writeFileSync(file, JSON.stringify(now));
    console.log('baseline written: ' + file);
  }
}

(async () => {
  const run = { style: runStyle, same: () => runSame(args[1]), matrix: runMatrix, a11y: runA11y, contrast: runContrast, cls: runCls, off: () => runOff(args[1]) }[mode];
  if (!run) {
    console.error('mode: style | same | matrix | a11y | contrast | cls | off');
    process.exit(2);
  }
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  await run();
  fails.forEach((f) => console.log('FAIL ' + f));
  console.log(`${fails.length ? 'FAIL' : 'PASS'} ${mode} [${ENGINE}${STATIC ? ', static' : ''}]: ${checks - fails.length}/${checks}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error('ERROR ' + mode + ': ' + e.message.split('\n')[0]);
  process.exit(2);
});
