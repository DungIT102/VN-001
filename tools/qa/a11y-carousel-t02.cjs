// Cách chạy (từ tools/): STORE_PASSWORD=… OUT_FILE=x.json node qa/a11y-carousel-t02.cjs "/?view=qa-carousel" "<thư-mục-ảnh>" [chromium|firefox|webkit]
// Carousel Task.02 a11y (AC-T02-A1/A2). Chưa có JS => định nghĩa carousel-slider rỗng bằng page.evaluate để bỏ :not(:defined).
// 1) chưa defined: axe từng #id, chuỗi Tab (controls không được vào), visibility. 2) defined: axe (gồm target-size), rect nút/chấm (>=24), 2.5.8.
// 3) scheme-1/2 (đổi class color-scheme-* trên wrapper .page-width): tương phản icon/nền nút, chấm thường/hiện tại, focus outline (đo bằng Tab thật) vs nền kế bên.
// 4) 1440/375/320 + 320x256 (≈400%): cuộn ngang; text spacing; forced-colors + reduced-motion ảnh/computed.
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const path = require('path');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const DEFINE = () => { if (!customElements.get('carousel-slider')) customElements.define('carousel-slider', class extends HTMLElement {}); };
const axeOne = async (page, id) => {
  const r = await new AxeBuilder({ page }).include('#' + id).withTags(TAGS).analyze();
  return { v: r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 120)) })), inc: r.incomplete.map((v) => v.id) };
};
const PROBE = () => {
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const bgOf = (el, include = true) => { const chain = []; for (let e = include ? el : el.parentElement; e; e = e.parentElement) chain.push(e); let base = [255, 255, 255]; for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) base = over(c, base); } return base; };
  return { parse, over, ratio, bgOf };
};
(async () => {
  const [, , p = '/', dir = '.', browserName = 'chromium'] = process.argv;
  const out = { browserName, notDefined: {}, defined: {}, contrast: {}, reflow: {}, modes: {} };
  const open = (vp, ctx) => openPreview({ path: p, browserName, viewport: vp, contextOptions: ctx || {} });
  // ---- 1) chưa defined
  {
    const { browser, page } = await open({ width: 1440, height: 900 });
    const ids = await page.evaluate(() => [...document.querySelectorAll('carousel-slider')].map((e) => e.id));
    out.ids = ids;
    for (const id of ids) {
      const axe = await axeOne(page, id);
      await page.evaluate((id) => { const el = document.getElementById(id); el.scrollIntoView(); document.activeElement && document.activeElement.blur(); const a = document.createElement('button'); a.id = '__probe'; el.before(a); a.focus(); }, id);
      const seq = [];
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); seq.push(await page.evaluate(() => { const a = document.activeElement; return a.id || a.className || a.tagName; })); if (seq[i].endsWith('-track')) break; }
      await page.evaluate(() => document.getElementById('__probe').remove());
      const vis = await page.evaluate((id) => { const c = document.querySelector('#' + id + ' .carousel__controls'); return c ? getComputedStyle(c).visibility : 'no-controls'; }, id);
      out.notDefined[id] = { axe, tab: seq, vis };
    }
    await browser.close();
  }
  // ---- 2+3) defined, 1440
  {
    const { browser, page } = await open({ width: 1440, height: 900 });
    await page.evaluate(DEFINE);
    const ids = out.ids;
    for (const id of ids) out.defined[id] = { axe: await axeOne(page, id) };
    // rect: mọi nút/chấm, + 2.5.8
    out.targets = await page.evaluate(() => {
      const res = {};
      document.querySelectorAll('carousel-slider').forEach((root) => {
        const els = [...root.querySelectorAll('button')];
        res[root.id] = els.map((b) => { const r = b.getBoundingClientRect(); return { c: b.className.replace('carousel__', ''), cur: b.getAttribute('aria-current'), w: +r.width.toFixed(1), h: +r.height.toFixed(1), x: +r.x.toFixed(1), y: +r.y.toFixed(1) }; });
      });
      return res;
    });
    // contrast per scheme
    for (const scheme of [1, 2]) {
      await page.evaluate((s) => { const w = document.querySelector('.page-width'); w.classList.remove('color-scheme-1', 'color-scheme-2'); w.classList.add('color-scheme-' + s); }, scheme);
      out.contrast[scheme] = { wrapperClass: await page.evaluate(() => document.querySelector('.page-width').className) };
      for (const id of ['qa-car-hero-bottom', 'qa-car-bar']) {
        out.contrast[scheme][id] = await page.evaluate(({ id, probe }) => {
          const { parse, over, ratio, bgOf } = new Function('return (' + probe + ')()')();
          const root = document.getElementById(id);
          const btn = root.querySelector('.carousel__next'); const svg = btn.querySelector('.icon, svg');
          const bcs = getComputedStyle(btn); const btnBg = bgOf(btn); const parentBg = bgOf(btn, false);
          const iconColor = over(parse(getComputedStyle(svg || btn).color), btnBg);
          const res = { btnColor: getComputedStyle(svg || btn).color, btnBgCss: bcs.backgroundColor, iconVsBtnBg: ratio(iconColor, btnBg), btnBgVsParent: ratio(btnBg, parentBg) };
          const dots = root.querySelectorAll('.carousel__dot');
          if (dots.length) {
            const pill = bgOf(dots[0]);
            const out2 = [];
            [dots[0], dots[1]].forEach((d) => {
              const cs = getComputedStyle(d, '::before'); const col = parse(cs.backgroundColor); col[3] *= parseFloat(cs.opacity);
              const eff = over(col, pill);
              out2.push({ cur: d.getAttribute('aria-current'), opacity: cs.opacity, bg: cs.backgroundColor, vsPill: ratio(eff, pill), dotW: cs.width });
            });
            res.dots = out2; res.pillVsParent = ratio(pill, bgOf(root.querySelector('.carousel__dots'), false));
          }
          return res;
        }, { id, probe: PROBE.toString() });
      }
    }
    // focus: Tab thật, scheme 1 và 2, đo outline vs nền kế bên (nền cha) và vs nền chính nó
    out.focus = {};
    for (const scheme of [1, 2]) {
      await page.evaluate((s) => { const w = document.querySelector('.page-width'); w.classList.remove('color-scheme-1', 'color-scheme-2'); w.classList.add('color-scheme-' + s); }, scheme);
      out.focus[scheme] = {};
      for (const id of ['qa-car-hero-bottom', 'qa-car-bar']) {
        await page.evaluate((id) => { const el = document.getElementById(id); el.scrollIntoView({ block: 'center' }); document.activeElement && document.activeElement.blur(); const a = document.createElement('button'); a.id = '__probe'; el.before(a); a.focus(); }, id);
        const arr = [];
        for (let i = 0; i < 8; i++) {
          await page.keyboard.press('Tab');
          const m = await page.evaluate(({ id, probe }) => {
            const { parse, over, ratio, bgOf } = new Function('return (' + probe + ')()')();
            const a = document.activeElement; if (!a.closest('#' + id)) return { out: true };
            const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
            const oc = over(parse(cs.outlineColor), bgOf(a, false));
            const dotBefore = a.classList.contains('carousel__dot') ? getComputedStyle(a, '::before') : null;
            return { el: (a.className || a.tagName).replace(/carousel__/g, '') + (a.getAttribute('aria-current') ? '[' + a.getAttribute('aria-current') + ']' : ''), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, vsParentBg: ratio(oc, bgOf(a, false)), vsOwnBg: ratio(oc, bgOf(a)), rect: [Math.round(r.width), Math.round(r.height)] };
          }, { id, probe: PROBE.toString() });
          arr.push(m); if (m.out) break;
        }
        await page.evaluate(() => document.getElementById('__probe').remove());
        out.focus[scheme][id] = arr;
      }
    }
    // 2.4.11: nút/focus bị che? không có header dính trong fixture -> chỉ ghi position:sticky/fixed của header
    out.stickyHeader = await page.evaluate(() => [...document.querySelectorAll('header, .header, [id*=header]')].map((h) => getComputedStyle(h).position));
    await browser.close();
  }
  // ---- 4) reflow: defined, 1440/375/320/320x256
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }, { width: 320, height: 256 }]) {
    const { browser, page } = await open(vp);
    await page.evaluate(DEFINE);
    const r = await page.evaluate(() => {
      const doc = document.documentElement; const over = [];
      document.querySelectorAll('carousel-slider').forEach((root) => { const b = root.getBoundingClientRect(); root.querySelectorAll('button, .carousel__controls').forEach((e) => { const x = e.getBoundingClientRect(); if (x.right > innerWidth + 0.5 || x.left < -0.5) over.push(root.id + ' ' + (e.className)); }); });
      return { sw: doc.scrollWidth, cw: doc.clientWidth, bodySw: document.body.scrollWidth, overflowingControls: over };
    });
    // text spacing
    await page.addStyleTag({ content: '*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important} p{margin-bottom:2em !important}' });
    const ts = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    out.reflow[vp.width + 'x' + vp.height] = { ...r, textSpacing: ts };
    await page.screenshot({ path: path.join(dir, `reflow-${vp.width}.png`), fullPage: false });
    await browser.close();
  }
  // ---- forced-colors, reduced-motion
  for (const [name, ctx] of [['forced', { forcedColors: 'active' }], ['reduced', { reducedMotion: 'reduce' }]]) {
    const { browser, page } = await open({ width: 1440, height: 900 }, ctx);
    await page.evaluate(DEFINE);
    out.modes[name] = await page.evaluate(() => {
      const res = {};
      for (const id of ['qa-car-hero-bottom', 'qa-car-bar']) {
        const root = document.getElementById(id); const btn = root.querySelector('.carousel__next'); const cs = getComputedStyle(btn);
        const d = root.querySelectorAll('.carousel__dot'); const b0 = d[0] && getComputedStyle(d[0], '::before'); const b1 = d[0] && getComputedStyle(d[1], '::before');
        res[id] = { btnBorder: cs.borderTopStyle + ' ' + cs.borderTopWidth + ' ' + cs.borderTopColor, btnBg: cs.backgroundColor, btnColor: cs.color, dot: b0 && [b0.backgroundColor, b0.opacity, b0.width, b0.height], dotCurrent: b1 && [b1.backgroundColor, b1.opacity, b1.width, b1.height], trackTransition: getComputedStyle(root.querySelector('.carousel__track')).scrollBehavior };
      }
      return res;
    });
    if (name === 'forced') {
      for (const id of ['qa-car-hero-bottom', 'qa-car-bar', 'qa-car-hero-end']) {
        await page.locator('#' + id).scrollIntoViewIfNeeded();
        await page.locator('#' + id).screenshot({ path: path.join(dir, `forced-${id}.png`) });
      }
      await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
      await page.locator('#qa-car-hero-bottom').screenshot({ path: path.join(dir, 'forced-focus.png') });
    }
    await browser.close();
  }
  // ảnh scheme-1 / 2 hero-bottom + bar, defined
  {
    const { browser, page } = await open({ width: 1440, height: 900 });
    await page.evaluate(DEFINE);
    for (const s of [1, 2]) {
      await page.evaluate((s) => { const w = document.querySelector('.page-width'); w.classList.remove('color-scheme-1', 'color-scheme-2'); w.classList.add('color-scheme-' + s); }, s);
      for (const id of ['qa-car-hero-bottom', 'qa-car-bar']) { await page.locator('#' + id).scrollIntoViewIfNeeded(); await page.locator('#' + id).screenshot({ path: path.join(dir, `scheme${s}-${id}.png`) }); }
    }
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (process.env.OUT_FILE) require('fs').writeFileSync(process.env.OUT_FILE, s); else console.log(s);
})().catch((e) => { console.error(e); process.exit(1); });
