// PRD-11 AC-T07-A2: tương phản chữ trên ảnh slideshow sau lớp phủ (0/40/80), p10 theo pixel nền dưới vùng chữ.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/contrast-slideshow-overlay.cjs <outDir> [path=/?view=qa-hero-4]
// Cách đổi lớp phủ: page.addStyleTag đặt background-color của .slide__overlay = color-mix(overlay-color N%, transparent) (không sửa file theme).
// Nền = ảnh chụp vùng chữ khi .slide__content visibility:hidden; màu chữ = computed style; p10 = phân vị 10 (xấu) của tỉ lệ từng pixel.
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const [, , outDir, path = '/?view=qa-hero-4'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = `[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup,dialog:not([open]){display:none!important}`;
const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const pct = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
async function pixels(page, buf) {
  return page.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: Array.from(g.getImageData(0, 0, im.width, im.height).data) }; }, buf.toString('base64'));
}
(async () => {
  const out = [];
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const { browser, page, context } = await openPreview({ path, browserName: 'chromium', viewport: { width: w, height: h }, contextOptions: { reducedMotion: 'reduce' } });
    await context.addInitScript(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
    await page.evaluate(() => { document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); });
    await page.addStyleTag({ content: HIDE });
    await page.waitForTimeout(1500);
    const n = await page.locator('.slideshow carousel-slider').first().locator('.carousel__slide').count();
    await page.locator('.slideshow carousel-slider').first().scrollIntoViewIfNeeded();
    for (let i = 0; i < n; i++) {
      // đưa slide i vào khung
      await page.evaluate((i) => { const c = document.querySelector('.slideshow carousel-slider'); c.go(i, 'instant'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY); }, i);
      await page.waitForTimeout(900);
      const info = await page.evaluate((i) => {
        const s = document.querySelector('.slideshow carousel-slider').querySelectorAll('.carousel__slide')[i];
        const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
        const col = (e) => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = getComputedStyle(e).color; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
        const hd = s.querySelector('.slide__content h1,.slide__content h2,.slide__content h3,.slide__content h4');
        const ds = s.querySelector('.slide__content p');
        const cta = s.querySelector('.slide__content a, .slide__content button');
        const ov = s.querySelector('.slide__overlay'); const ovc = getComputedStyle(ov).backgroundColor;
        const img = s.querySelector('img');
        const cs = cta && getComputedStyle(cta);
        const px = (v) => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = v; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3]]; };
        return {
          slide: rect(s), head: hd && { r: rect(hd), c: col(hd), t: hd.textContent.trim().slice(0, 30), fs: getComputedStyle(hd).fontSize, fw: getComputedStyle(hd).fontWeight },
          desc: ds && { r: rect(ds), c: col(ds), fs: getComputedStyle(ds).fontSize },
          cta: cta && { r: rect(cta), t: cta.textContent.trim(), bg: px(cs.backgroundColor), border: px(cs.borderTopColor), bw: cs.borderTopWidth, color: col(cta) },
          overlay: ovc, img: img && (img.currentSrc || '').split('/').pop().split('?')[0], visible: rect(s).x >= -2 && rect(s).x < innerWidth - 2,
        };
      }, i);
      const rec = { vp: `${w}x${h}`, slide: i + 1, img: info.img, head: info.head && info.head.t, overlayComputed: info.overlay, inFrame: info.visible, headFs: info.head && info.head.fs + '/' + info.head.fw, descFs: info.desc && info.desc.fs, op: {} };
      await page.screenshot({ path: `${outDir}/slide${i + 1}-${w}-visible.png` });
      for (const op of [0, 40, 60, 80]) {
        await page.evaluate((op) => { let st = document.getElementById('qa-ov'); if (!st) { st = document.createElement('style'); st.id = 'qa-ov'; document.head.appendChild(st); } st.textContent = `.slide__overlay{background-color:color-mix(in srgb,var(--stf-slide-overlay-color,var(--stf-color-overlay)) ${op}%,transparent)!important}.slide__content{visibility:hidden!important}`; }, op);
        await page.waitForTimeout(250);
        const res = {};
        const clipOf = (r) => { const x = Math.max(0, Math.floor(r.x)), y = Math.max(0, Math.floor(r.y)); return { x, y, width: Math.max(1, Math.min(w - x, Math.ceil(r.w))), height: Math.max(1, Math.min(h - y, Math.ceil(r.h))) }; };
        for (const k of ['head', 'desc']) {
          if (!info[k]) { res[k] = null; continue; }
          const buf = await page.screenshot({ clip: clipOf(info[k].r) });
          const p = await pixels(page, buf); const rs = [];
          for (let j = 0; j < p.d.length; j += 4) rs.push(ratio(info[k].c, [p.d[j], p.d[j + 1], p.d[j + 2]]));
          res[k] = { p10: +pct(rs, 0.1).toFixed(2), min: +Math.min(...rs).toFixed(2), median: +pct(rs, 0.5).toFixed(2) };
          if (op === 40) fs.writeFileSync(`${outDir}/_dummy`, '');
        }
        if (info.cta) {
          const r = info.cta.r; const pad = 6;
          const full = clipOf({ x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 });
          const buf = await page.screenshot({ clip: full }); const p = await pixels(page, buf);
          const ring = []; const bx0 = r.x - full.x, by0 = r.y - full.y;
          for (let yy = 0; yy < p.h; yy++) for (let xx = 0; xx < p.w; xx++) { if (xx < bx0 - 1 || xx > bx0 + r.w + 1 || yy < by0 - 1 || yy > by0 + r.h + 1) { const j = (yy * p.w + xx) * 4; ring.push([p.d[j], p.d[j + 1], p.d[j + 2]]); } }
          const edge = info.cta.bg[3] > 0 ? info.cta.bg.slice(0, 3) : info.cta.border.slice(0, 3);
          const rr = ring.map((c) => ratio(edge, c));
          res.cta = { edgeColor: edge, edgeSource: info.cta.bg[3] > 0 ? 'bg' : 'border', borderW: info.cta.bw, vsAdjacentBg_p10: +pct(rr, 0.1).toFixed(2), min: +Math.min(...rr).toFixed(2) };
        }
        rec.op[op] = res;
      }
      await page.evaluate(() => { const st = document.getElementById('qa-ov'); if (st) st.textContent = '.slide__content{visibility:hidden!important}'; });
      await page.screenshot({ path: `${outDir}/slide${i + 1}-${w}-bgonly40.png` });
      await page.evaluate(() => document.getElementById('qa-ov').remove());
      rec.cta = info.cta && { text: info.cta.t, bg: info.cta.bg, border: info.cta.border, bw: info.cta.bw, textColor: info.cta.color };
      rec.textColors = { head: info.head && info.head.c, desc: info.desc && info.desc.c };
      out.push(rec);
    }
    await browser.close();
  }
  fs.rmSync(`${outDir}/_dummy`, { force: true });
  fs.writeFileSync(`${outDir}/a2.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(e.message); process.exit(1); });
