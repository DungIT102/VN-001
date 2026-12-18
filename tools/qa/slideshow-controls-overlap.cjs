/**
 * slideshow-controls-overlap.cjs — PRD-11d T02: AC-T02-N3 (overlap) va AC-T02-N4 (geometry).
 * Chay tu tools/:  QA_BASE=http://127.0.0.1:9239 node qa/slideshow-controls-overlap.cjs <outDir> overlap|geometry
 * Fixture: /?view=qa-slideshow-controls-all (4 slideshow carousel--hero: S1 end+fit, S2 bottom+fit, S3 end+adapt, S4 bottom+adapt).
 * overlap : S1-S4 x {320x640, 375x812} x slide 1,2 x 9 data-mpos -> giao px2 giua (dong chu + .button) va (nut/.carousel__dots); Right: be rong .slide__content.
 * geometry: S1-S4 x {320, 375}: Right -> column/overflow hidden/slide cao = track.clientHeight, go(1),go(2) -> scrollTop; Bottom -> row, scrollLeft.
 * Doi slide bang phuong thuc cong khai go(i,'instant'). Ghi JSON + ket luan ra <outDir>.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');

const [out = '.', mode = 'overlap'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const MPOS = ['top_left', 'top_center', 'top_right', 'middle_left', 'middle_center', 'middle_right', 'bottom_left', 'bottom_center', 'bottom_right'];
const VPS = [{ width: 320, height: 640 }, { width: 375, height: 812 }];
const NAME = ['S1 end+fit', 'S2 bottom+fit', 'S3 end+adapt', 'S4 bottom+adapt'];

async function ready(page) {
  await page.waitForFunction(() => !!customElements.get('carousel-slider') && document.querySelectorAll('carousel-slider.carousel--hero:defined').length >= 4);
  await page.evaluate(() => document.fonts.ready);
}

async function overlap() {
  const rows = [];
  let worst = null;
  for (const vp of VPS) {
    const { browser, page } = await openPreview({ path: '/?view=qa-slideshow-controls-all', viewport: vp, noPopup: true });
    await ready(page);
    for (let s = 0; s < 4; s++) {
      for (const slideIdx of [0, 1]) {
        for (const mpos of MPOS) {
          await page.evaluate(({ s, slideIdx, mpos }) => {
            const car = document.querySelectorAll('carousel-slider.carousel--hero')[s];
            car.scrollIntoView({ block: 'start' });
            car.querySelectorAll('.slide').forEach((el) => el.setAttribute('data-mpos', mpos));
            car.go(slideIdx, 'instant');
          }, { s, slideIdx, mpos });
          await settle(page);
          const r = await page.evaluate(({ s, slideIdx }) => {
            const car = document.querySelectorAll('carousel-slider.carousel--hero')[s];
            const slide = car.querySelectorAll('.carousel__slide')[slideIdx];
            const content = slide.querySelector('.slide__content');
            const R = (b) => ({ l: b.left, t: b.top, r: b.right, b: b.bottom });
            const text = [];
            const w = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
            let n;
            while ((n = w.nextNode())) {
              if (!n.textContent.trim()) continue;
              const rg = document.createRange(); rg.selectNodeContents(n);
              [...rg.getClientRects()].forEach((q) => q.width && q.height && text.push(R(q)));
            }
            content.querySelectorAll('.button').forEach((b) => text.push(R(b.getBoundingClientRect())));
            const ctrl = [];
            car.querySelectorAll('.carousel__button, .carousel__dots').forEach((c) => {
              const b = c.getBoundingClientRect();
              if (b.width && b.height && getComputedStyle(c).visibility !== 'hidden') ctrl.push({ cls: c.className, ...R(b) });
            });
            let area = 0; let pair = null;
            for (const t of text) for (const c of ctrl) {
              const a = Math.max(0, Math.min(t.r, c.r) - Math.max(t.l, c.l)) * Math.max(0, Math.min(t.b, c.b) - Math.max(t.t, c.t));
              if (a > area) { area = a; pair = { text: t, ctrl: c }; }
            }
            return { area, pair, contentW: content.getBoundingClientRect().width, nText: text.length, nCtrl: ctrl.length };
          }, { s, slideIdx });
          const row = { vp: vp.width, slider: NAME[s], slide: slideIdx + 1, mpos, ...r };
          rows.push(row);
          if (r.area > 0 && (!worst || r.area > worst.area)) worst = { row, ...r };
        }
        if (worst) {
          // anh o xau nhat chi chup khi co
        }
      }
    }
    if (worst && worst.row.vp === vp.width) {
      const w = worst.row;
      await page.evaluate(({ s, slideIdx, mpos }) => {
        const car = document.querySelectorAll('carousel-slider.carousel--hero')[s];
        car.scrollIntoView({ block: 'start' });
        car.querySelectorAll('.slide').forEach((el) => el.setAttribute('data-mpos', mpos));
        car.go(slideIdx, 'instant');
      }, { s: NAME.indexOf(w.slider), slideIdx: w.slide - 1, mpos: w.mpos });
      await settle(page);
      await page.screenshot({ path: path.join(out, `worst-${vp.width}.png`) });
    }
    await browser.close();
  }
  // be rong .slide__content Right (S1,S3), moi data-mpos, slide 1,2
  const width = rows.filter((r) => /^S[13]/.test(r.slider)).map((r) => ({ vp: r.vp, slider: r.slider, slide: r.slide, mpos: r.mpos, contentW: r.contentW }));
  const minW = {};
  width.filter((x) => x.mpos.endsWith('_right')).forEach((x) => { minW[x.vp] = Math.min(minW[x.vp] ?? 1e9, x.contentW); });
  const fails = rows.filter((r) => r.area > 0);
  const widthFail = { 320: (minW[320] ?? 0) < 230, 375: (minW[375] ?? 0) < 285 };
  fs.writeFileSync(path.join(out, 'overlap.json'), JSON.stringify({ cells: rows.length, fails, minRightContentWidth: minW, widthFail, width, rows }, null, 1));
  console.log(JSON.stringify({ cells: rows.length, overlapFails: fails.length, minRightContentWidth: minW, widthFail }));
  console.log(fails.slice(0, 15).map((f) => `${f.vp} ${f.slider} s${f.slide} ${f.mpos} area=${f.area.toFixed(0)} ctrl=${f.pair.ctrl.cls}`).join('\n'));
  process.exitCode = fails.length || widthFail[320] || widthFail[375] ? 1 : 0;
}

async function geometry() {
  const log = [];
  for (const w of [320, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-slideshow-controls-all', viewport: { width: w, height: 812 }, noPopup: true });
    await ready(page);
    for (let s = 0; s < 4; s++) {
      const isRight = s % 2 === 0;
      const base = await page.evaluate((s) => {
        const car = document.querySelectorAll('carousel-slider.carousel--hero')[s];
        car.scrollIntoView({ block: 'start' });
        const tr = car.querySelector('.carousel__track'); const cs = getComputedStyle(tr);
        return { defined: car.matches(':defined'), display: cs.display, flexDirection: cs.flexDirection, gridAutoFlow: cs.gridAutoFlow, overflowX: cs.overflowX, overflowY: cs.overflowY, ch: tr.clientHeight, cw: tr.clientWidth, slideH: [...car.querySelectorAll('.carousel__slide')].map((x) => x.getBoundingClientRect().height) };
      }, s);
      const steps = [];
      for (const i of [1, 2]) {
        await page.evaluate(({ s, i }) => document.querySelectorAll('carousel-slider.carousel--hero')[s].go(i, 'instant'), { s, i });
        await settle(page);
        await page.waitForTimeout(250);
        steps.push(await page.evaluate(({ s, i }) => {
          const car = document.querySelectorAll('carousel-slider.carousel--hero')[s];
          const tr = car.querySelector('.carousel__track'); const b = tr.getBoundingClientRect();
          const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          const sl = [...car.querySelectorAll('.carousel__slide')];
          return { i, scrollTop: tr.scrollTop, scrollLeft: tr.scrollLeft, ch: tr.clientHeight, cw: tr.clientWidth, centerSlide: sl.findIndex((x) => x.contains(el)) };
        }, { s, i }));
      }
      const ok = isRight
        ? base.defined && base.overflowY === 'hidden' && (base.flexDirection === 'column' || base.gridAutoFlow === 'row' || base.display === 'grid') && base.slideH.every((h) => Math.abs(h - base.ch) <= 1) && steps.every((t) => Math.abs(t.scrollTop - t.i * t.ch) <= 1 && t.centerSlide === t.i)
        : base.defined && (base.flexDirection === 'row' || base.gridAutoFlow === 'column') && steps.every((t) => Math.abs(t.scrollLeft - t.i * t.cw) <= 1);
      log.push({ vp: w, slider: NAME[s], axis: isRight ? 'Right' : 'Bottom', base, steps, ok });
    }
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'geometry.json'), JSON.stringify(log, null, 1));
  log.forEach((l) => console.log(l.ok ? 'PASS' : 'FAIL', l.vp, l.slider, JSON.stringify({ d: l.base.display, fd: l.base.flexDirection, ga: l.base.gridAutoFlow, ox: l.base.overflowX, oy: l.base.overflowY, ch: l.base.ch, cw: l.base.cw, sh: l.base.slideH }), JSON.stringify(l.steps)));
  process.exitCode = log.every((l) => l.ok) ? 0 : 1;
}

(mode === 'geometry' ? geometry() : overlap()).catch((e) => { console.error(e.message); process.exit(2); });
