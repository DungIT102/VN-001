// PRD-17a T02 AC-A1: tương phản nút zoom/prev/next/close + vòng focus, gạch chân thumb trên ảnh tối, reflow 320, axe target-size 375.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:PORT MSYS_NO_PATHCONV=1 node qa/a11y-t02-product-media.cjs <thư-mục-ra> [contrast|dark|reflow|ts]
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const dir = process.argv[2] || '.';
const only = process.argv[3];
const URL = '/products/short-sequinned-strappy-dress?view=qa-main-product';
fs.mkdirSync(dir, { recursive: true });
const out = {};
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => { const x = L(a), y = L(b); return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05))).toFixed(2); };
const clean = (page) => page.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog,#shopify-pc__banner,newsletter-popup,.newsletter-popup').forEach((e) => e.remove()));
async function px(page, clip) {
  const buf = await page.screenshot({ clip });
  const data = await page.evaluate(async (b64) => {
    const bl = await (await fetch('data:image/png;base64,' + b64)).blob(); const bm = await createImageBitmap(bl);
    const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0);
    return { w: bm.width, d: Array.from(x.getImageData(0, 0, bm.width, bm.height).data) };
  }, buf.toString('base64'));
  return { w: data.w, at: (x, y) => { const i = (Math.round(y) * data.w + Math.round(x)) * 4; return [data.d[i], data.d[i + 1], data.d[i + 2]]; }, h: data.d.length / 4 / data.w };
}
async function rectOf(page, sel) { return page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, sel); }
const focusInfo = (page) => page.evaluate(() => { const a = document.activeElement; const c = getComputedStyle(a); return { cls: a.className.slice(0, 40), label: a.getAttribute('aria-label'), fv: a.matches(':focus-visible'), outline: [c.outlineStyle, c.outlineWidth, c.outlineColor, c.outlineOffset], shadow: c.boxShadow }; });
// quét ngang qua giữa cạnh trái nút (x-10..x+4), trả các đoạn màu + tương phản so với màu nền ngoài cùng
async function edgeScan(page, sel) {
  const r = await rectOf(page, sel);
  const clip = { x: Math.max(0, Math.floor(r.x - 14)), y: Math.max(0, Math.floor(r.y - 2)), width: 40, height: Math.ceil(r.height + 4) };
  const p = await px(page, clip); const y = r.y + r.height / 2 - clip.y; const runs = [];
  for (let x = 0; x < p.w; x++) { const c = p.at(x, y); const k = c.join(','); if (!runs.length || runs[runs.length - 1].k !== k) runs.push({ k, c, x: clip.x + x }); }
  const surround = runs[0].c;
  return { runs: runs.map((q) => ({ x: q.x, rgb: q.k, vsSurround: cr(q.c, surround) })), };
}
async function measure(page, sel) {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await settle(page);
  const cs = await page.evaluate((s) => { const e = document.querySelector(s); const c = getComputedStyle(e); const sv = e.querySelector('svg'); const sc = sv && getComputedStyle(sv); return { color: c.color, bg: c.backgroundColor, border: [c.borderStyle, c.borderWidth, c.borderColor], svgStroke: sc && sc.stroke, svgFill: sc && sc.fill, opacity: c.opacity }; }, sel);
  const r = await rectOf(page, sel);
  const clip = { x: Math.max(0, Math.floor(r.x - 10)), y: Math.max(0, Math.floor(r.y - 10)), width: Math.ceil(r.width + 20), height: Math.ceil(r.height + 20) };
  const p = await px(page, clip); const ox = r.x - clip.x, oy = r.y - clip.y;
  const face = p.at(ox + 3, oy + r.height / 2), surround = p.at(2, oy + r.height / 2);
  let best = null;
  for (let y = Math.floor(oy + 4); y < oy + r.height - 4; y++) for (let x = Math.floor(ox + 4); x < ox + r.width - 4; x++) { const c = p.at(x, y); const k = cr(c, face); if (!best || k > best.k) best = { k, c }; }
  return { rect: [Math.round(r.width), Math.round(r.height)], cs, face, surround, iconPx: best && best.c, iconVsFace_pixel: best && best.k, faceVsSurround: cr(face, surround) };
}
async function openDialog(page) {
  const btn = page.locator('button.product-media__zoom').first(); await btn.scrollIntoViewIfNeeded(); await btn.focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('dialog.product-media__dialog')?.open); await settle(page);
}
async function tabTo(page, pred, n = 40) { const seq = []; for (let i = 0; i < n; i++) { await page.keyboard.press('Tab'); await settle(page); const f = await focusInfo(page); seq.push((f.label || f.cls)); if (pred(f)) return { f, seq }; } return { f: null, seq }; }

(async () => {
  if (!only || only === 'contrast') for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: URL, viewport: { width: w, height: 900 } }); await clean(page);
    const o = (out['contrast@' + w] = {});
    o.zoom = await measure(page, 'button.product-media__zoom');
    await page.locator('.product-media__frame .carousel__dot--thumb').nth(1).focus(); // thumb 2 (width 375: dot)
    const t = await tabTo(page, (f) => /zoom/.test(f.cls) || /zoom/i.test(f.label || ''), 15); o.zoomFocus = t.f; o.tabSeqToZoom = t.seq;
    if (t.f) { await settle(page); o.zoomFocusScan = await edgeScan(page, 'button.product-media__zoom'); await page.screenshot({ path: `${dir}/zoom-focus-${w}.png` }); }
    await page.locator('.product-media__frame .carousel__dot--thumb').nth(1).focus(); await page.keyboard.press('Shift+Tab').catch(() => {}); await page.keyboard.press('Tab'); await settle(page);
    o.thumbFocus = await focusInfo(page);
    await page.mouse.move(0, 0);
    await openDialog(page);
    for (const [n, s] of [['close', 'dialog.product-media__dialog .overlay-dialog__close'], ['prev', 'dialog.product-media__dialog .carousel__prev'], ['next', 'dialog.product-media__dialog .carousel__next']]) {
      o['dlg_' + n] = await measure(page, s);
    }
    await page.screenshot({ path: `${dir}/dialog-contrast-${w}.png` });
    // focus ring của close/prev/next
    await page.locator('dialog.product-media__dialog .overlay-dialog__close').focus();
    for (const [n, s] of [['close', '.overlay-dialog__close'], ['prev', '.carousel__prev'], ['next', '.carousel__next']]) {
      const tt = await tabTo(page, (f) => (n === 'close' ? /close/.test(f.cls) : new RegExp(n).test(f.cls)), 6);
      o['dlgFocus_' + n] = tt.f; if (tt.f) { await settle(page); o['dlgFocusScan_' + n] = await edgeScan(page, 'dialog.product-media__dialog ' + s); }
    }
    await page.screenshot({ path: `${dir}/dialog-focus-${w}.png` });
    await browser.close();
  }
  if (!only || only === 'dark') for (const w of [1440]) {
    const { browser, page } = await openPreview({ path: URL, viewport: { width: w, height: 900 } }); await clean(page);
    const o = (out['dark@' + w] = {});
    for (const idx of [2, 7, 11, 0]) {
      const th = page.locator('.product-media__frame .carousel__dot--thumb').nth(idx);
      await th.scrollIntoViewIfNeeded(); await th.focus(); await page.keyboard.press('Enter'); await page.mouse.move(0, 0);
      await page.evaluate(() => document.activeElement.blur()); await page.waitForFunction((i) => document.querySelectorAll('.product-media__frame .carousel__dot--thumb')[i].getAttribute('aria-current') === 'true', idx);
      await page.evaluate(() => document.querySelector('.product-media__frame').scrollIntoView({ block: 'center' })); await settle(page);
      const sel = '.product-media__frame .carousel__dot--thumb[aria-current="true"]';
      const cs = await page.evaluate((s) => { const e = document.querySelector(s); const c = getComputedStyle(e); return { borderBottom: [c.borderBottomStyle, c.borderBottomWidth, c.borderBottomColor], shadow: c.boxShadow, label: e.getAttribute('aria-label') }; }, sel);
      const r = await rectOf(page, sel);
      const clip = { x: Math.floor(r.x - 4), y: Math.floor(r.y + r.height - 14), width: Math.ceil(r.width + 8), height: 30 };
      const p = await px(page, clip); const cx = Math.round(r.x + r.width / 2 - clip.x); const col = [];
      for (let y = 0; y < p.h; y++) col.push({ y: clip.y + y, rgb: p.at(cx, y).join(',') });
      // vạch cạnh: lấy cột ngay dưới đáy (đáy = r.y+r.height)
      const bottom = r.y + r.height - clip.y;
      const below = []; for (let d = -4; d <= 8; d++) below.push({ d, c: p.at(cx, bottom + d) });
      const ground = p.at(cx, bottom + 8); // ảnh nền cách đáy 8px (ngoài shadow 2px)
      const rowScan = below.map((b) => ({ d: b.d, rgb: b.c.join(','), vsGround: cr(b.c, ground) }));
      o['thumb' + (idx + 1)] = { cs, rect: [r.x, r.y, r.width, r.height], ground, rowScan };
      await page.screenshot({ path: `${dir}/thumb${idx + 1}-selected.png`, clip: { x: Math.max(0, r.x - 80), y: r.y - 80, width: 400, height: 200 } });
    }
    await browser.close();
  }
  if (!only || only === 'reflow') {
    const { browser, page } = await openPreview({ path: URL, viewport: { width: 320, height: 800 } }); await clean(page);
    const o = (out.reflow320 = {});
    const sw = () => page.evaluate(() => ({ docSW: document.documentElement.scrollWidth, docCW: document.documentElement.clientWidth, bodySW: document.body.scrollWidth, dlg: (() => { const d = document.querySelector('dialog.product-media__dialog'); return d && d.open ? { sw: d.scrollWidth, cw: d.clientWidth, panelSW: d.querySelector('.overlay-dialog__panel')?.scrollWidth, panelCW: d.querySelector('.overlay-dialog__panel')?.clientWidth, bodySW: d.querySelector('.overlay-dialog__body')?.scrollWidth, bodyCW: d.querySelector('.overlay-dialog__body')?.clientWidth } : null; })(), wide: [...document.querySelectorAll('.main-product *')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1 && !e.closest('.carousel__track,.carousel__dots,.carousel__controls')).slice(0, 5).map((e) => e.tagName + '.' + String(e.className).slice(0, 40)) }));
    await page.evaluate(() => document.querySelector('.main-product').scrollIntoView({ block: 'start' })); await settle(page);
    o.rest = await sw(); await page.screenshot({ path: `${dir}/reflow-320-rest.png` });
    await openDialog(page); o.dialog = await sw(); await page.screenshot({ path: `${dir}/reflow-320-dialog.png` });
    await browser.close();
  }
  if (!only || only === 'ts') {
    const { browser, page } = await openPreview({ path: URL, viewport: { width: 375, height: 900 } }); await clean(page);
    const o = (out.ts375 = {});
    await page.evaluate(() => document.querySelector('.product-media__frame').scrollIntoView({ block: 'center' })); await settle(page);
    const r = await new AxeBuilder({ page }).include('.main-product').withRules(['target-size']).analyze();
    o.axe = r.violations.map((v) => v.nodes.map((n) => ({ t: n.target.join(' '), msg: n.any.map((a) => a.message), data: n.any.map((a) => a.data) })));
    o.dots = await page.evaluate(() => [...document.querySelectorAll('.product-media__frame .carousel__dot--thumb')].map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { l: e.getAttribute('aria-label').slice(9, 20), x: Math.round(r.x), y: Math.round(r.y), w: +r.width.toFixed(1), h: +r.height.toFixed(1), disp: c.display, marginL: c.marginLeft }; }));
    o.dotsCont = await page.evaluate(() => { const d = document.querySelector('.product-media__frame .carousel__dots'); const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return { x: r.x, w: r.width, sw: d.scrollWidth, overflowX: c.overflowX, gap: c.gap, disp: c.display }; });
    await page.screenshot({ path: `${dir}/ts-375.png` });
    await browser.close();
  }
  fs.writeFileSync(`${dir}/result-${only || 'all'}.json`, JSON.stringify(out, null, 1));
  console.log('done', only || 'all');
})().catch((e) => { console.error(e); process.exit(1); });
