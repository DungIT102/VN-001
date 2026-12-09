// product-card-a11y.cjs <outDir>
// PRD-08 T02 AC-T02-A2: ring khung ảnh (.carousel__track:focus-visible -> .product-card__media::after) trên thẻ sản phẩm.
// Chạy từ tools/:  export STORE_PASSWORD=<mk> && node qa/product-card-a11y.cjs <outDir>
// Phủ: 375 (mobile) + 1440 x thường + forced-colors x thẻ 0 và 1: Tab tới track -> ảnh, pixel viền (khớp màu ring,
// không bị cắt), mũi tên không bị ring che (elementFromPoint), tương phản 2 tông ring so với pixel ảnh (>=3:1 cho >=1 tông),
// header dính che ring (2.4.11). Trang: /?view=qa-product-card. Đọc STORE_PASSWORD từ env (qua preview.cjs).
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const outDir = process.argv[2];
if (!outDir) { console.error('usage: node qa/product-card-a11y.cjs <outDir>'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const lum = (c) => { const f = (u) => { u /= 255; return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  const res = [];
  for (const [vw, vh, mobile] of [[1440, 900, false], [375, 812, true]]) {
    for (const forced of [false, true]) {
      const { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: vw, height: vh }, contextOptions: mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
      await page.evaluate(() => { document.querySelector('newsletter-popup,#NewsletterPopup')?.remove(); });
      if (forced) await page.emulateMedia({ forcedColors: 'active' });
      await page.waitForTimeout(600);
      for (const idx of [0, 1]) {
        const r = { vw, forced, card: idx };
        await page.evaluate((i) => { document.activeElement?.blur(); const c = document.querySelectorAll('.product-card')[i]; c.scrollIntoView({ block: 'center' }); const m = document.createElement('i'); m.tabIndex = -1; c.parentElement.insertBefore(m, c); m.focus(); }, idx);
        await page.waitForTimeout(300);
        // unfocused reference of media
        const geom = () => page.evaluate((i) => { const c = document.querySelectorAll('.product-card')[i]; const m = c.querySelector('.product-card__media'); const b = m.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, idx);
        const g0 = await geom();
        const ref = await page.screenshot({ clip: { x: g0.x, y: g0.y, width: g0.w, height: g0.h } });
        // Tab until track focused
        let ok = false;
        for (let k = 0; k < 4; k++) { await page.keyboard.press('Tab'); await page.waitForTimeout(150); if (await page.evaluate(() => document.activeElement.classList.contains('carousel__track'))) { ok = true; break; } }
        r.trackFocused = ok;
        await page.waitForTimeout(300);
        const g = await geom();
        const info = await page.evaluate((i) => {
          const c = document.querySelectorAll('.product-card')[i]; const m = c.querySelector('.product-card__media'); const t = document.activeElement;
          const a = getComputedStyle(m, '::after'); const cs = getComputedStyle(c);
          const arrows = [...c.querySelectorAll('.carousel__button')].map((b) => { const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { cls: b.className.slice(0, 30), hit: top === b || b.contains(top), top: top ? String(top.className || top.tagName).slice(0, 40) : null, op: getComputedStyle(b.closest('.carousel__controls') || b).opacity }; });
          const hdr = [...document.querySelectorAll('.shopify-section')].filter((x) => { const p = getComputedStyle(x).position; return p === 'sticky' || p === 'fixed'; }).map((x) => x.getBoundingClientRect().bottom);
          const tb = t.getBoundingClientRect();
          const tone = (v) => { const e = document.createElement('i'); e.style.color = v; c.appendChild(e); const o = getComputedStyle(e).color; e.remove(); return o; };
          return { activeIsTrack: t.classList.contains('carousel__track'), fv: t.matches(':focus-visible'), afterShadow: a.boxShadow, afterOutline: a.outline, afterZ: a.zIndex, textTone: tone('var(--stf-scheme-text)'), bgTone: tone('var(--stf-scheme-bg)'), arrows, stickyBottoms: hdr, trackTop: tb.top, trackBottom: tb.bottom, innerH: innerHeight };
        }, idx);
        Object.assign(r, info);
        const buf = await page.screenshot({ path: `${outDir}/ring-${vw}-${forced ? 'forced' : 'normal'}-card${idx}.png`, clip: { x: g.x - 4, y: g.y - 4, width: g.w + 8, height: g.h + 8 } });
        const cur = await page.screenshot({ clip: { x: g.x, y: g.y, width: g.w, height: g.h } });
        r.shot = `${outDir}/ring-${vw}-${forced ? 'forced' : 'normal'}-card${idx}.png`;
        const parse = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
        const px = await page.evaluate(async ([cur64, ref64, ft, fb, dpr]) => {
          const load = async (b) => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); };
          const A = await load(cur64), B = await load(ref64); const W = A.width, H = A.height; const bw = Math.round(2 * dpr);
          const px = (D, x, y) => { const i = (y * W + x) * 4; return [D.data[i], D.data[i + 1], D.data[i + 2]]; };
          const samples = []; const N = 24;
          for (let s = 0; s < N; s++) { const f = s / N; const pts = [[Math.round(f * (W - 1)), 0], [Math.round(f * (W - 1)), H - 1], [0, Math.round(f * (H - 1))], [W - 1, Math.round(f * (H - 1))]]; for (const [x, y] of pts) samples.push({ outer: px(A, x, y), inner: px(A, Math.min(W - 1, Math.max(0, x < 1 ? bw : x >= W - 1 ? W - 1 - bw : x)), Math.min(H - 1, Math.max(0, y < 1 ? bw : y >= H - 1 ? H - 1 - bw : y))), ref: px(B, x, y), refIn: px(B, Math.min(W - 1, Math.max(0, x < 1 ? bw : x >= W - 1 ? W - 1 - bw : x)), Math.min(H - 1, Math.max(0, y < 1 ? bw : y >= H - 1 ? H - 1 - bw : y))) }); }
          return samples;
        }, [cur.toString('base64'), ref.toString('base64'), 0, 0, mobile ? 2 : 1]);
        const T = parse(info.textTone), Bg = parse(info.bgTone);
        let changed = 0, nonImg = 0, minBest = 99, below = 0; const rows = [];
        for (const s of px) {
          const diff = s.outer.some((v, i) => Math.abs(v - s.ref[i]) > 8); if (diff) changed++;
          // contrast of each ring tone vs the image pixel it sits on (reference, unfocused)
          const best = Math.max(ratio(T, s.ref), ratio(Bg, s.ref), ratio(T, s.refIn), ratio(Bg, s.refIn));
          const bestOuterBand = Math.max(ratio(T, s.ref), ratio(Bg, s.ref));
          if (bestOuterBand < minBest) minBest = bestOuterBand; if (bestOuterBand < 3) below++;
          if (rows.length < 4) rows.push({ outer: s.outer, ref: s.ref, best: +best.toFixed(2) });
        }
        r.pixel = { samples: px.length, ringPixelsChangedVsUnfocused: changed, minBestToneContrast: +minBest.toFixed(2), samplesBelow3: below, ringToneRatio: +ratio(T, Bg).toFixed(2), rows };
        r.pass = { ring: changed >= px.length * 0.9, arrowsNotCovered: info.arrows.every((a) => a.hit), tone3: below === 0 };
        res.push(r);
      }
      await browser.close();
    }
  }
  fs.writeFileSync(`${outDir}/product-card-a11y.json`, JSON.stringify(res, null, 1));
  for (const r of res) console.log(r.vw, r.forced ? 'forced' : 'normal', 'card', r.card, JSON.stringify({ track: r.trackFocused && r.fv, changed: r.pixel.ringPixelsChangedVsUnfocused + '/' + r.pixel.samples, minTone: r.pixel.minBestToneContrast, below3: r.pixel.samplesBelow3, arrowsHit: r.arrows.map((a) => a.hit), sticky: r.stickyBottoms, trackTop: Math.round(r.trackTop), shadow: r.afterShadow.slice(0, 80), outline: r.afterOutline }));
})().catch((e) => { console.error('ERR', e); process.exit(1); });
