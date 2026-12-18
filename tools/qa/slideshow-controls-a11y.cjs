/**
 * slideshow-controls-a11y.cjs — PRD-11c T02 (AC-T02-A1, A2): a11y của carousel__controls kiểu minimal.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<mk> MSYS_NO_PATHCONV=1 node qa/slideshow-controls-a11y.cjs <outDir> contrast|axe|focus|forced
 *   contrast A1: 1440, DPR 2, end_on, nền đen rồi trắng ép bằng CSS chèn, không hover; tương phản pixel của prev/next/dot/pause
 *   axe      A2: axe (wcag2a/aa/21aa/22aa/best-practice) phạm vi section, 3 section x 1440, 768, ở vị trí nghỉ;
 *            + target-size khi dot hiện tại = 1, 3, 5 (dot dời bằng translate) và khoảng cách tâm hai dot kề
 *   focus    A2: Tab qua prev, 5 dot, pause, next trên nền trắng và đen (slide nghỉ: autoplay đã dừng); đo vòng focus + ảnh
 *   forced   A2: forced-colors: active; đủ 8 nút thấy được, dot hiện tại / dot nghỉ >= 10
 * Fixture /?view=qa-slideshow-controls: section 0 end_on, 1 bottom_on, 2 bottom_off. Thoát 1 nếu có FAIL.
 * Env tùy chọn (không đặt = hành vi cũ):
 *   VW, VH      viewport; mặc định các vòng cố định (1440, 768) và cao 900. Đặt VW = chỉ chạy đúng VW đó.
 *   TOUCH=1     hasTouch + isMobile cho mọi ngữ cảnh (mặc định tắt)
 *   FIXTURE     đường dẫn trang; mặc định /?view=qa-slideshow-controls (F1); F2 = "/?view=qa-slideshow-controls-all"
 *   SECTION     chỉ số carousel-slider.carousel--hero (0 = đầu trang) để đo đúng MỘT section thay cho danh sách cố định của F1; trục dọc/ngang lấy theo class carousel--controls-end (tên ca = sec<N>; contrast chạy trên SECTION hoặc 0)
 */
const path = require('path');
const fs = require('fs');
const { openPreview, settle } = require(path.resolve(__dirname, 'preview.cjs'));
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const OUT = process.argv[2];
const MODE = process.argv[3];
if (!OUT || !MODE) { console.error('usage: <outDir> contrast|axe|focus|forced'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const chk = (ok, msg) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const NAMES = ['end_on', 'bottom_on', 'bottom_off'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VW = process.env.VW ? +process.env.VW : 0;
const VH = process.env.VH ? +process.env.VH : 900;
const TOUCH = process.env.TOUCH === '1';
const FIXTURE = process.env.FIXTURE || '/?view=qa-slideshow-controls';
const SECTION = process.env.SECTION ? +process.env.SECTION : null;
const open = (w, ctx = {}) => openPreview({ path: FIXTURE, viewport: { width: VW || w, height: VH }, contextOptions: { deviceScaleFactor: 2, ...(TOUCH ? { hasTouch: true, isMobile: true } : {}), ...ctx }, noPopup: true });
const WIDTHS = VW ? [VW] : [1440, 768];
const axisOf = (page, i) => (SECTION == null ? Promise.resolve(i === 0 ? 'y' : 'x') : page.evaluate((n) => (document.querySelectorAll('carousel-slider.carousel--hero')[n].classList.contains('carousel--controls-end') ? 'y' : 'x'), i));
const SECS = SECTION == null ? null : [SECTION];
const nameOf = (i) => (SECTION == null ? NAMES[i] : 'sec' + i);
const FIRST = SECTION == null ? 0 : SECTION;
const inject = (page, bg) => page.addStyleTag({ content: '.slide__overlay{background:' + bg + '!important;opacity:1!important}.slide__content{display:none!important}.carousel__slide img,.carousel__slide video,.carousel__slide picture{visibility:hidden!important}.carousel__track,.carousel__slide{background:' + bg + '!important}' });
const car = 'document.querySelectorAll("carousel-slider.carousel--hero")';
async function focusCar(page, i) {
  await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').scrollIntoView({ block: 'center' }), i);
  await page.mouse.move(2, 2); await settle(page);
}
const L = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const ratioLum = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Trả danh sách đoạn (CSS px, theo trục) có độ sáng trung bình lệch khỏi nền > thr ở dải giữa
async function runs(page, buf, axis, thr, bgLum) {
  return page.evaluate(async ({ b64, axis, thr, bgLum }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
    const lum = (x, y) => { const i = (y * c.width + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
    const len = axis === 'y' ? c.height : c.width, cross = axis === 'y' ? c.width : c.height, mid = cross >> 1, prof = [];
    for (let p = 0; p < len; p++) { let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, Math.abs((axis === 'y' ? lum(mid + k, p) : lum(p, mid + k)) - bgLum)); prof.push(m); }
    const out = []; let s = -1;
    for (let p = 0; p < len; p++) { if (prof[p] > thr && s < 0) s = p; if ((prof[p] <= thr || p === len - 1) && s >= 0) { out.push([s / 2, p / 2]); s = -1; } }
    return out;
  }, { b64: buf.toString('base64'), axis, thr, bgLum });
}
// min và max độ sáng (0..255) trong ảnh
async function extremes(page, buf) {
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
    let mn = 255, mx = 0; for (let p = 0; p < d.length; p += 4) { const v = (d[p] + d[p + 1] + d[p + 2]) / 3; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    return { mn, mx };
  }, buf.toString('base64'));
}
const rectOf = (page, i, s, k = 0) => page.evaluate(({ i, s, k }) => { const r = document.querySelectorAll('carousel-slider.carousel--hero')[i].querySelectorAll(s)[k].getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, { i, s, k });
const clip = (r, p) => ({ x: r.x - p, y: r.y - p, width: r.w + 2 * p, height: r.h + 2 * p });

async function contrast() {
  const { browser, page } = await open(1440);
  const axis = await axisOf(page, FIRST);
  await focusCar(page, FIRST);
  for (const mode of ['black', 'white']) {
    const bg = mode === 'black' ? '#000' : '#fff', bgLum = mode === 'black' ? 0 : 255;
    await inject(page, bg); await page.mouse.move(2, 2); await settle(page);
    const dots = await rectOf(page, FIRST, '.carousel__dots');
    const buf = await page.screenshot({ clip: clip(dots, 8) });
    fs.writeFileSync(OUT + '/a1-' + mode + '-dots.png', buf);
    // vị trí thanh: lấy từ ảnh nền đen (đoạn sáng) lưu lại để dùng chung cho nền trắng
    if (mode === 'black') { global.barRuns = await runs(page, buf, axis, 40, 0); }
    const rs = global.barRuns; // theo CSS px trong clip
    const lens = rs.map(([a, b]) => b - a);
    console.log(mode, 'bar runs (len px)', JSON.stringify(lens.map((l) => +l.toFixed(1))));
    const vals = [];
    for (const [k, [a, b]] of rs.entries()) {
      const region = { x: dots.x - 8, y: dots.y - 8 + a - 3, width: dots.w + 16, height: b - a + 6 };
      const ex = await extremes(page, await page.screenshot({ clip: region }));
      const v = mode === 'white' ? ex.mn : ex.mx; vals.push(v);
      const c = ratioLum(v, bgLum);
      const label = (b - a) > 20 ? 'dot hiện tại' : 'dot nghỉ #' + k;
      console.log(mode, label, 'extreme lum', v.toFixed(0), 'contrast vs ' + bg, c.toFixed(2));
      chk(c >= 3, 'A1 ' + mode + ' ' + label + ' ' + c.toFixed(2) + ':1');
    }
    for (const kk of ['.carousel__prev', '.carousel__next']) {
      const r = await rectOf(page, FIRST, kk);
      fs.writeFileSync(OUT + '/a1-' + mode + kk.replace('.carousel__', '-') + '.png', await page.screenshot({ clip: clip(r, 4) }));
      const ex = await extremes(page, await page.screenshot({ clip: clip(r, 3) }));
      const v = mode === 'white' ? ex.mn : ex.mx; const c = ratioLum(v, bgLum);
      console.log(mode, kk, 'extreme lum', v.toFixed(0), 'contrast', c.toFixed(2));
      chk(c >= 3, 'A1 ' + mode + ' ' + kk + (mode === 'white' ? ' bóng tối nhất' : ' glyph sáng nhất') + ' ' + c.toFixed(2) + ':1');
    }
    // pause: glyph (sáng nhất trong nút) so với đĩa (mẫu ở mép đĩa trong)
    const p = await rectOf(page, FIRST, '.carousel__pause');
    const pb = await page.screenshot({ clip: { x: p.x, y: p.y, width: p.w, height: p.h } });
    fs.writeFileSync(OUT + '/a1-' + mode + '-pause.png', await page.screenshot({ clip: clip(p, 6) }));
    const disc = await extremes(page, await page.screenshot({ clip: { x: p.x + 2, y: p.y + p.h / 2 - 1, width: 5, height: 2 } }));
    const glyph = (await extremes(page, pb)).mx;
    const dl = (disc.mn + disc.mx) / 2;
    const c = ratioLum(glyph, dl);
    console.log(mode, 'pause glyph lum', glyph.toFixed(0), 'disc lum', dl.toFixed(0), 'ratio', c.toFixed(2));
    chk(c >= 3, 'A1 ' + mode + ' pause glyph vs đĩa ' + c.toFixed(2) + ':1');
  }
  await browser.close();
}

async function axe() {
  for (const w of WIDTHS) {
    const { browser, page } = await open(w);
    for (const i of (SECS || [0, 1, 2])) {
      const id = await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].closest('.shopify-section').id, i);
      await focusCar(page, i);
      const r = await new AxeBuilder({ page }).include('#' + id).withTags(TAGS).analyze();
      const v = r.violations;
      const dotCount = await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelectorAll('.carousel__dot').length, i);
      chk(v.length === 0, 'A2 axe ' + nameOf(i) + '@' + w + ' violations=' + v.length + ' passes=' + r.passes.length + ' ' + v.map((x) => x.id + '(' + x.impact + ') ' + x.nodes.map((n) => n.target.join(' ')).join(' | ')).join('; '));
      v.forEach((x) => x.nodes.forEach((n) => console.log('   ', x.id, n.html.slice(0, 160), '|', (n.any[0] || {}).message)));
      // target-size khi dot hiện tại = 1, 3, 5
      for (const j of [0, 2, 4].filter((k) => k < dotCount)) {
        await page.evaluate(({ n, j }) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const p = c.querySelector('.carousel__pause'); if (p && !c.hasAttribute('data-paused') && p.getAttribute('aria-pressed') !== 'true' && !/play/i.test(p.getAttribute('aria-label') || '')) p.click(); c.querySelectorAll('.carousel__dot')[j].click(); }, { n: i, j });
        await page.mouse.move(2, 2);
        await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').scrollIntoView({ block: 'center' }), i);
        await settle(page);
        const t = await new AxeBuilder({ page }).include('#' + id).withRules(['target-size']).analyze();
        const info = await page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const ds = [...c.querySelectorAll('.carousel__dot')].map((d) => { const r = d.getBoundingClientRect(); return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width, h: r.height, cur: d.getAttribute('aria-current') === 'true' }; }); const gaps = []; for (let k = 1; k < ds.length; k++) gaps.push(Math.hypot(ds[k].cx - ds[k - 1].cx, ds[k].cy - ds[k - 1].cy)); const btn = ['.carousel__prev', '.carousel__next', '.carousel__pause'].map((s) => { const e = c.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [s.slice(11), +r.width.toFixed(1), +r.height.toFixed(1)]; }); return { cur: ds.findIndex((d) => d.cur), minGap: Math.min(...gaps), sizes: [...new Set(ds.map((d) => d.w.toFixed(1) + 'x' + d.h.toFixed(1)))], btn }; }, i);
        const ok = t.violations.length === 0 && info.minGap >= 24;
        chk(ok, 'A2 target-size ' + nameOf(i) + '@' + w + ' current=' + (info.cur + 1) + ' violations=' + t.violations.length + ' incomplete=' + t.incomplete.length + ' minCenterGap=' + info.minGap.toFixed(1) + ' dotBox=' + info.sizes.join(',') + ' btn=' + JSON.stringify(info.btn));
        t.violations.forEach((x) => x.nodes.forEach((n) => console.log('   ', n.html.slice(0, 140), '|', (n.any[0] || {}).message)));
      }
    }
    await browser.close();
  }
}

async function focusRun() {
  const { browser, page } = await open(1440);
  for (const [i, nm] of (SECTION == null ? [[0, 'end_on'], [1, 'bottom_on']] : [[SECTION, 'sec' + SECTION]])) {
    for (const mode of ['white', 'black']) {
      const bg = mode === 'white' ? '#fff' : '#000', bgLum = mode === 'white' ? 255 : 0;
      await inject(page, bg);
      await focusCar(page, i);
      // dừng autoplay (slide nghỉ), rồi dùng bàn phím: Shift+Tab/Tab từ nút prev
      await page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const p = c.querySelector('.carousel__pause'); if (!c.hasAttribute('data-paused')) p.click(); c.querySelectorAll('.carousel__dot')[0].click(); }, i);
      await page.mouse.move(2, 2); await settle(page);
      await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__prev').focus(), i);
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
      const order = [];
      for (let s = 0; s < 8; s++) {
        await settle(page);
        const f = await page.evaluate((n) => {
          const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const e = document.activeElement;
          if (!c.contains(e)) return { out: true, tag: e.tagName + '.' + e.className };
          const cs = getComputedStyle(e), r = e.getBoundingClientRect();
          const ctr = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return { cls: e.className.replace('carousel__', ''), label: e.getAttribute('aria-label'), r: { x: r.x, y: r.y, w: r.width, h: r.height }, outline: cs.outlineColor + ' ' + cs.outlineWidth + ' ' + cs.outlineStyle + ' off ' + cs.outlineOffset, shadow: cs.boxShadow, fv: e.matches(':focus-visible'), covered: !(ctr === e || e.contains(ctr)), idx: [...c.querySelectorAll('.carousel__dot')].indexOf(e) };
        }, i);
        order.push(f);
        if (f.out) { console.log(nm, mode, 'step', s, 'focus ra ngoài carousel', f.tag); break; }
        const rect = f.r;
        const buf = await page.screenshot({ clip: { x: rect.x - 12, y: rect.y - 12, width: rect.w + 24, height: rect.h + 24 } });
        fs.writeFileSync(OUT + '/focus-' + nm + '-' + mode + '-' + s + '.png', buf);
        // mẫu pixel ở 1 px và 4 px ngoài mép trên/trái (outline 2px + halo)
        const sample = async (dx, dy) => (await extremes(page, await page.screenshot({ clip: { x: rect.x + rect.w / 2 + dx, y: rect.y + rect.h / 2 + dy, width: 1, height: 1 } }))).mx;
        const out1 = await sample(-rect.w / 2 - 1, 0), out4 = await sample(-rect.w / 2 - 3.5, 0);
        const c1 = ratioLum(out1, bgLum), c4 = ratioLum(out4, bgLum);
        f.px = { ring: out1.toFixed(0), halo: out4.toFixed(0), cRing: +c1.toFixed(2), cHalo: +c4.toFixed(2) };
        console.log(nm, mode, 'step', s, f.cls, f.idx >= 0 ? 'dot' + (f.idx + 1) : '', 'box', Math.round(rect.w) + 'x' + Math.round(rect.h), 'fv=' + f.fv, 'covered=' + f.covered, 'outline:', f.outline, 'shadow:', f.shadow.slice(0, 50), 'ring px ' + f.px.ring + ' (' + f.px.cRing + ':1) halo px ' + f.px.halo + ' (' + f.px.cHalo + ':1)');
        if (s < 7) await page.keyboard.press('Tab');
      }
      const names = order.map((o) => o.out ? 'OUT' : (o.idx >= 0 ? 'dot' + (o.idx + 1) : o.cls));
      console.log(nm, mode, 'Tab order:', names.join(' > '));
      chk(names.length === 8 && !names.includes('OUT') && order.every((o) => o.fv && !o.covered), 'A2 focus ' + nm + ' ' + mode + ' 8 stop, đều :focus-visible và không bị che: ' + names.join(','));
      chk(order.every((o) => o.out || Math.max(o.px.cRing, o.px.cHalo) >= 3), 'A2 focus ' + nm + ' ' + mode + ' vòng >= 3:1 (lớp tốt nhất) min=' + Math.min(...order.filter((o) => !o.out).map((o) => Math.max(o.px.cRing, o.px.cHalo))).toFixed(2));
      // ảnh toàn thanh khi focus dot 3
      const dots = await rectOf(page, i, '.carousel__controls');
      await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelectorAll('.carousel__dot')[2].focus(), i);
      await settle(page);
      fs.writeFileSync(OUT + '/focus-whole-' + nm + '-' + mode + '.png', await page.screenshot({ clip: clip(dots, 12) }));
    }
  }
  await browser.close();
}

async function forced() {
  const { browser, page } = await open(1440, { forcedColors: 'active' });
  console.log('forced-colors matches =', await page.evaluate(() => matchMedia('(forced-colors: active)').matches));
  for (const i of (SECS || [0, 1, 2])) {
    await focusCar(page, i);
    const axis = await axisOf(page, i);
    const dots = await rectOf(page, i, '.carousel__dots');
    const buf = await page.screenshot({ clip: clip(dots, 8) });
    fs.writeFileSync(OUT + '/forced-' + nameOf(i) + '-dots.png', buf);
    const ctl = await rectOf(page, i, '.carousel__controls');
    fs.writeFileSync(OUT + '/forced-' + nameOf(i) + '-controls.png', await page.screenshot({ clip: clip(ctl, 10) }));
    const mk = await page.evaluate(async ({ b64, axis }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
      const len = axis === 'y' ? c.height : c.width, cross = axis === 'y' ? c.width : c.height, mid = cross >> 1;
      const isHi = (r, gg, b) => b > gg + 30 && r > gg;
      const isDark = (r, gg, b) => Math.max(r, gg, b) < 14;
      const collect = (fn) => { const out = []; let s = -1; for (let p = 0; p < len; p++) { let hit = false; for (let k = -2; k <= 2; k++) { const x = axis === 'y' ? mid + k : p, y = axis === 'y' ? p : mid + k, i = (y * c.width + x) * 4; if (fn(d[i], d[i + 1], d[i + 2])) hit = true; } if (hit && s < 0) s = p; if ((!hit || p === len - 1) && s >= 0) { out.push((p - s) / 2); s = -1; } } return out; };
      return { hi: collect(isHi), dark: collect(isDark) };
    }, { b64: buf.toString('base64'), axis });
    const cur = Math.max(0, ...mk.hi), idleRuns = mk.dark.filter((l) => l >= 1 && l <= 8), idle = idleRuns.length ? idleRuns.reduce((x, y) => x + y, 0) / idleRuns.length : 0;
    const lens = ['Highlight ' + JSON.stringify(mk.hi), 'ButtonText ' + JSON.stringify(idleRuns)];
    const btn = await page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; return ['.carousel__prev', '.carousel__next', '.carousel__pause'].map((s) => { const e = c.querySelector(s); if (!e) return [s, null]; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return [s, cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, Math.round(r.width) + 'x' + Math.round(r.height)]; }); }, i);
    console.log(nameOf(i), 'dot runs', JSON.stringify(lens), 'buttons', JSON.stringify(btn));
    const hasPause = btn[2][1] !== null;
    const buttonsOk = btn.filter((b) => b[1]).every((b) => /solid/.test(b[1]) && !/^0px/.test(b[1]));
    const need = hasPause ? 8 : 7;
    chk(mk.hi.length >= 1 && idleRuns.length === 4 && buttonsOk && cur / idle >= 10, 'A2 forced ' + nameOf(i) + ' thấy ' + (1 + idleRuns.length + btn.filter((b) => b[1]).length) + '/' + need + ' (1 dot dài + ' + idleRuns.length + ' dot nghỉ + ' + btn.filter((b) => b[1]).length + ' nút có viền) dot hiện tại ' + cur + ' / nghỉ ' + idle + ' = ' + (cur / idle).toFixed(1) + (hasPause ? '' : ' [section không có pause]'));
  }
  await browser.close();
}

(async () => {
  if (MODE === 'contrast') await contrast();
  else if (MODE === 'axe') await axe();
  else if (MODE === 'focus') await focusRun();
  else if (MODE === 'forced') await forced();
  else { console.error('mode?'); process.exit(2); }
  console.log(fails ? 'TỔNG: ' + fails + ' FAIL' : 'TỔNG: PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e.stack || e.message); process.exit(2); });
