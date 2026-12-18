/**
 * slideshow-controls-visual.cjs — PRD-11c T02: khớp thiết kế carousel__controls (hero, kiểu minimal).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<mk> MSYS_NO_PATHCONV=1 node qa/slideshow-controls-visual.cjs <outDir> rest|motion|full
 *   rest   AC-T02-N1: computed nghỉ/hover (end_on, bottom_on x 768, 1440) + ca chạm hover:none (768 hasTouch)
 *   motion AC-T02-N2 (dừng thời gian, khe dot lệch so với lúc nghỉ) + AC-T02-N3 (sau 2 s thanh sáng 56px) + live (chạy thật 1->2, 5->1, lấy mẫu mỗi khung 700 ms)
 *   full   cả hai. Fixture /?view=qa-slideshow-controls: section 0 end_on, 1 bottom_on. Ảnh lưới khung hình ghi vào <outDir>.
 * Nền đen ép bằng CSS chèn để đo pixel. Thoát 1 nếu có mục FAIL.
 * Env tùy chọn (không đặt = hành vi cũ):
 *   VW, VH      viewport; mặc định các vòng cố định (1440, 768) và cao 900. Đặt VW = chỉ chạy đúng VW đó.
 *   TOUCH=1     hasTouch + isMobile cho mọi ngữ cảnh (mặc định tắt)
 *   FIXTURE     đường dẫn trang; mặc định /?view=qa-slideshow-controls (F1); F2 = "/?view=qa-slideshow-controls-all"
 *   SECTION     chỉ số carousel-slider.carousel--hero (0 = đầu trang) để đo đúng MỘT section thay cho danh sách cố định của F1; trục dọc/ngang lấy theo class carousel--controls-end (tên ca = sec<N>)
 */
const path = require('path');
const fs = require('fs');
const { openPreview, settle } = require(path.resolve(__dirname, 'preview.cjs'));
const OUT = process.argv[2];
const MODE = process.argv[3] || 'full';
if (!OUT) { console.error('usage: <outDir> rest|motion|full'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const chk = (ok, msg) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const VW = process.env.VW ? +process.env.VW : 0;
const VH = process.env.VH ? +process.env.VH : 900;
const TOUCH = process.env.TOUCH === '1';
const FIXTURE = process.env.FIXTURE || '/?view=qa-slideshow-controls';
const SECTION = process.env.SECTION ? +process.env.SECTION : null;
const open = (w, ctx = {}) => openPreview({ path: FIXTURE, viewport: { width: VW || w, height: VH }, contextOptions: { deviceScaleFactor: 2, ...(TOUCH ? { hasTouch: true, isMobile: true } : {}), ...ctx }, noPopup: true });
const WIDTHS = VW ? [VW] : [1440, 768];
const axisOf = (page, i) => (SECTION == null ? Promise.resolve(i === 0 ? 'y' : 'x') : page.evaluate((n) => (document.querySelectorAll('carousel-slider.carousel--hero')[n].classList.contains('carousel--controls-end') ? 'y' : 'x'), i));
const LIVE_IDX = SECTION == null ? 0 : SECTION;
const inject = (page, bg = '#000') => page.addStyleTag({ content: '.slide__overlay{background:' + bg + '!important;opacity:1!important}.slide__content{display:none!important}.carousel__slide img,.carousel__slide video,.carousel__slide picture{visibility:hidden!important}.carousel__track,.carousel__slide{background:' + bg + '!important}' });
async function focusCar(page, i) {
  await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').scrollIntoView({ block: 'center' }), i);
  await page.mouse.move(2, 2); await settle(page);
}
async function runs(page, buf, axis, thr) {
  return page.evaluate(async ({ b64, axis, thr }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
    const lum = (x, y) => { const i = (y * c.width + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
    const len = axis === 'y' ? c.height : c.width, cross = axis === 'y' ? c.width : c.height, mid = cross >> 1, prof = [];
    for (let p = 0; p < len; p++) { let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, axis === 'y' ? lum(mid + k, p) : lum(p, mid + k)); prof.push(m); }
    const out = []; let s = -1;
    for (let p = 0; p < len; p++) { if (prof[p] > thr && s < 0) s = p; if ((prof[p] <= thr || p === len - 1) && s >= 0) { out.push([s, p]); s = -1; } }
    return out.map(([a, b]) => [a / 2, b / 2]);
  }, { b64: buf.toString('base64'), axis, thr });
}
const dotsRect = (page, i) => page.evaluate((n) => { const r = document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, i);
const pad = (r) => ({ x: r.x - 8, y: r.y - 8, width: r.w + 16, height: r.h + 16 });
const lumRel = (c) => { const unit = c.startsWith('color(') ? 1 : 255; const m = c.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => { v /= unit; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
const ratio = (a, b) => { const x = lumRel(a), y = lumRel(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const alpha = (c) => { const m = c.match(/[\d.]+/g); return m.length > 3 ? +m[3] : 1; };
const sel = { prev: '.carousel__prev', next: '.carousel__next', pause: '.carousel__pause' };
const comp = (page, i, s) => page.evaluate(({ i, s }) => { const el = document.querySelectorAll('carousel-slider.carousel--hero')[i].querySelector(s); if (!el) return { bg: 'rgba(0, 0, 0, 0)', color: '', filter: '', w: 0, h: 0, missing: true }; const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return { bg: cs.backgroundColor, color: cs.color, filter: cs.filter, w: r.width, h: r.height }; }, { i, s });
const center = (page, i, s) => page.evaluate(({ i, s }) => { const r = document.querySelectorAll('carousel-slider.carousel--hero')[i].querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, { i, s });

async function rest() {
  for (const w of WIDTHS) {
    const { browser, page } = await open(w); await inject(page);
    for (const [i, name] of (SECTION == null ? [[0, 'end_on'], [1, 'bottom_on']] : [[SECTION, 'sec' + SECTION]])) {
      const tag = 'N1 ' + name + '@' + w; await focusCar(page, i);
      const axis = await axisOf(page, i);
      for (const k of ['prev', 'next']) {
        const c = await comp(page, i, sel[k]);
        chk(alpha(c.bg) === 0 && c.color === 'rgb(255, 255, 255)' && /drop-shadow/.test(c.filter) && Math.round(c.w) === 36 && Math.round(c.h) === 36, tag + ' ' + k + ' rest bg=' + c.bg + ' color=' + c.color + ' shadow=' + /drop-shadow/.test(c.filter) + ' ' + c.w + 'x' + c.h);
      }
      const p = await comp(page, i, sel.pause);
      chk(Math.abs(alpha(p.bg) - 0.5) <= 0.02 && Math.round(p.w) === 36 && Math.round(p.h) === 36, tag + ' pause rest bg=' + p.bg + ' ' + p.w + 'x' + p.h);
      const d = await comp(page, i, '.carousel__dots'); chk(alpha(d.bg) === 0, tag + ' dots bg=' + d.bg);
      const buf = await page.screenshot({ clip: pad(await dotsRect(page, i)) });
      const rs = await runs(page, buf, axis, 50); const len = rs.map(([a, b]) => +(b - a).toFixed(1));
      chk(len.length === 5 && len.filter((l) => Math.abs(l - 4) <= 0.5).length === 4 && len.filter((l) => Math.abs(l - 56) <= 0.5).length === 1, tag + ' dot pixel lengths ' + JSON.stringify(len) + ' (4 idle x4, 56 x1)');
      fs.writeFileSync(OUT + '/rest-' + name + '-' + w + '.png', buf);
      for (const k of ['prev', 'pause', 'next']) {
        const [x, y] = await center(page, i, sel[k]); await page.mouse.move(x, y); await settle(page);
        const h = await comp(page, i, sel[k]);
        const ok = h.bg === 'rgb(255, 255, 255)' && ratio(h.color, h.bg) >= 4.5 && (k === 'pause' || !/drop-shadow/.test(h.filter));
        chk(ok, tag + ' hover ' + k + ' bg=' + h.bg + ' glyph=' + h.color + ' ratio=' + ratio(h.color, h.bg).toFixed(2) + ' filter=' + h.filter.slice(0, 30));
        await page.mouse.move(2, 2); await settle(page);
      }
    }
    await browser.close();
  }
  const { browser, page } = await open(768, { hasTouch: true, isMobile: true });
  await inject(page);
  const tIdx = LIVE_IDX;
  const hv = await page.evaluate(() => matchMedia('(hover: none)').matches);
  console.log('touch ctx hover:none =', hv);
  await focusCar(page, tIdx);
  for (const k of ['prev', 'pause', 'next']) {
    const [x, y] = await center(page, tIdx, sel[k]);
    await page.touchscreen.tap(x, y); await settle(page);
    const h = await comp(page, tIdx, sel[k]);
    chk(hv && h.bg !== 'rgb(255, 255, 255)', 'N1 touch ' + k + ' after tap bg=' + h.bg);
    await page.touchscreen.tap(2, 2).catch(() => {}); await settle(page);
  }
  await browser.close();
}

async function montage(page, shots, vertical, file) {
  const url = await page.evaluate(async ({ b, vertical }) => {
    const imgs = await Promise.all(b.map(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; }));
    const w = imgs[0].width, h = imgs[0].height, c = document.createElement('canvas');
    c.width = vertical ? w * imgs.length : w; c.height = vertical ? h : h * imgs.length;
    const g = c.getContext('2d'); g.fillStyle = '#400'; g.fillRect(0, 0, c.width, c.height);
    imgs.forEach((im, k) => { if (vertical) g.drawImage(im, k * w, 0); else g.drawImage(im, 0, k * h); });
    return c.toDataURL('image/png');
  }, { b: shots.map((s) => s.toString('base64')), vertical });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
}

async function motion() {
  const { browser, page } = await open(1440); await inject(page);
  const cases = SECTION == null ? [['end_on', 0, false], ['bottom_on', 1, false], ['bottom_on_rtl', 1, true]] : [['sec' + SECTION, SECTION, false], ['sec' + SECTION + '_rtl', SECTION, true]];
  for (const [name, idx, rtl] of cases) {
    await page.evaluate((r) => { document.documentElement.dir = r ? 'rtl' : 'ltr'; }, rtl);
    await focusCar(page, idx);
    await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__pause').click(), idx);
    const axis = await axisOf(page, idx);
    const clickDot = (j) => page.evaluate(({ idx, j }) => document.querySelectorAll('carousel-slider.carousel--hero')[idx].querySelectorAll('.carousel__dot')[j].click(), { idx, j });
    const finish = async () => { await page.evaluate(() => document.getAnimations().forEach((a) => { if (a instanceof CSSTransition) a.finish(); })); await settle(page); };
    for (const [label, j, skip] of [['1to2', 1], ['2to1', 0], ['1to4', 3], ['4to5', 4, true], ['5to1', 0]]) {
      await clickDot(j);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const n = await page.evaluate(() => { const t = document.getAnimations().filter((a) => a instanceof CSSTransition); t.forEach((a) => a.pause()); return t.length; });
      if (skip) { await finish(); continue; }
      const res = []; const shots = [];
      for (let t = 0; t <= 600; t += 60) {
        await page.evaluate((tt) => document.getAnimations().filter((a) => a instanceof CSSTransition).forEach((a) => { a.pause(); a.currentTime = tt; }), t);
        const r = await dotsRect(page, idx); const buf = await page.screenshot({ clip: pad(r) }); shots.push(buf);
        const rs = await runs(page, buf, axis, 50);
        const gaps = []; for (let k = 1; k < rs.length; k++) gaps.push(+(rs[k][0] - rs[k - 1][1]).toFixed(1));
        res.push({ t, n: rs.length, gaps, r });
      }
      const rest = res[res.length - 1]; let worst = 0, bad = 0;
      for (const r of res) { if (r.gaps.length !== rest.gaps.length) { bad++; continue; } r.gaps.forEach((g, k) => { worst = Math.max(worst, Math.abs(g - rest.gaps[k])); }); }
      const rd = Math.max(...res.map((r) => Math.max(Math.abs(r.r.x - res[0].r.x), Math.abs(r.r.y - res[0].r.y), Math.abs(r.r.w - res[0].r.w), Math.abs(r.r.h - res[0].r.h))));
      chk(n > 0 && worst <= 1 && rd <= 0.5, 'N2 ' + name + ' ' + label + ' transitions=' + n + ' restGaps=' + JSON.stringify(rest.gaps) + ' worstGapDev=' + worst.toFixed(2) + ' framesWithOtherRunCount=' + bad + ' rectDelta=' + rd.toFixed(2));
      if (label === '1to2' || label === '1to4') await montage(page, shots, axis === 'y', OUT + '/n2-' + name + '-' + label + '.png');
      await finish();
    }
  }
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
  for (const idx of (SECTION == null ? [0, 1, 2] : [SECTION])) {
    await focusCar(page, idx); await page.waitForTimeout(2000);
    const buf = await page.screenshot({ clip: pad(await dotsRect(page, idx)) });
    const rs = await runs(page, buf, await axisOf(page, idx), 200); const len = rs.map(([a, b]) => +(b - a).toFixed(1));
    const state = await page.evaluate((n) => { const c = document.querySelectorAll('carousel-slider.carousel--hero')[n]; const d = c.querySelector('.carousel__dot[aria-current="true"]'); return { cur: [...c.querySelectorAll('.carousel__dot')].indexOf(d), paused: c.hasAttribute('data-paused'), progress: c.hasAttribute('data-progress'), running: c.hasAttribute('data-running') }; }, idx);
    chk(len.some((l) => Math.abs(l - 56) <= 1), 'N3 section ' + idx + ' bright runs ' + JSON.stringify(len) + ' state ' + JSON.stringify(state));
    fs.writeFileSync(OUT + '/n3-sec' + idx + '.png', buf);
  }
  await browser.close();
}

// Chạy THẬT một chuyển dot (end_on, 1440): mỗi khung hình trong 700 ms ghi clip-path ::before, opacity ::after, translate của dot.
async function live() {
  const { browser, page } = await open(1440); await inject(page); await focusCar(page, LIVE_IDX);
  await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__pause').click(), LIVE_IDX);
  await settle(page);
  for (const [label, from, to] of [['1to2', 0, 1], ['5to1', 4, 0]]) {
    if (label === '5to1') {
      await page.evaluate((n) => document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelectorAll('.carousel__dot')[4].click(), LIVE_IDX);
      await page.waitForTimeout(1500); await settle(page);
    }
    const frames = await page.evaluate(({ target, li }) => new Promise((resolve) => {
      const c = document.querySelectorAll('carousel-slider.carousel--hero')[li]; const dots = [...c.querySelectorAll('.carousel__dot')];
      const out = []; const t0 = performance.now();
      const sample = () => {
        const t = performance.now() - t0;
        out.push({ t: +t.toFixed(0), d: dots.map((d) => ({ clip: getComputedStyle(d, '::before').clipPath, tr: getComputedStyle(d).translate, op: +getComputedStyle(d, '::after').opacity })), run: document.getAnimations().filter((a) => a instanceof CSSTransition && a.playState === 'running').length });
        if (t < 700) requestAnimationFrame(sample); else resolve(out);
      };
      dots[target].click(); requestAnimationFrame(sample);
    }), { target: to, li: LIVE_IDX });
    const num = (a) => (a.match(/-?[\d.]+/g) || []).map((v) => +(+v).toFixed(1)).join(',');
    let stalls = 0, both = 0, onlyOne = 0;
    frames.forEach((f, k) => {
      if (k === 0) return; const p = frames[k - 1];
      const same = JSON.stringify(p.d) === JSON.stringify(f.d);
      if (same && f.run > 0) stalls++;
      const chg = (j) => p.d[j].clip !== f.d[j].clip || p.d[j].op !== f.d[j].op;
      if (chg(from) && chg(to)) both++; else if (chg(from) || chg(to)) onlyOne++;
    });
    const act = frames.filter((f) => f.run > 0);
    const at = [0, 3, 6, 9, 12, 15, 20, 30, 40].filter((k) => frames[k]);
    console.log('LIVE ' + label + ': frames=' + frames.length + ' runningFrames=' + act.length + ' t=[' + (act[0] && act[0].t) + ',' + (act.length && act[act.length - 1].t) + ']ms stallFrames=' + stalls + ' bothChange=' + both + ' onlyOneChanges=' + onlyOne);
    console.log('  from clip: ' + at.map((k) => frames[k].t + 'ms ' + num(frames[k].d[from].clip) + ' op' + frames[k].d[from].op).join(' | '));
    console.log('  to   clip: ' + at.map((k) => frames[k].t + 'ms ' + num(frames[k].d[to].clip) + ' op' + frames[k].d[to].op).join(' | '));
    console.log('  translate of dot after to: ' + at.map((k) => frames[k].t + 'ms ' + frames[k].d[Math.min(to + 1, 4)].tr).join(' | '));
    fs.writeFileSync(OUT + '/live-' + label + '.json', JSON.stringify(frames));
    chk(act.length >= 15 && stalls <= 2 && both >= act.length * 0.6 && onlyOne <= 3, 'N2-live ' + label + ' hai dot chạy cùng lúc, không khựng');
    await page.waitForTimeout(800); await settle(page);
  }
  await browser.close();
}

(async () => {
  if (MODE === 'rest' || MODE === 'full') await rest();
  if (MODE === 'motion' || MODE === 'full') { await motion(); await live(); }
  console.log(fails ? 'TỔNG: ' + fails + ' FAIL' : 'TỔNG: PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e.stack || e.message); process.exit(2); });
