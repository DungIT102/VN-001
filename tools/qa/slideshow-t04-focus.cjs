// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 OUT=<dir> node qa/slideshow-t04-focus.cjs "/?view=qa-slideshow-disabled"
// Slideshow T04: tìm link ảnh/CTA trên trang, Tab tới từng cái, đo viền focus (mẫu pixel quanh mép), thử mô phỏng không-:has (xóa luật overlay).
const { openPreview } = require('./preview.cjs');
const OUT = process.env.OUT || '.';
const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const L = c => 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
const cr = (a, b) => +((Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05)).toFixed(2);
(async () => {
  const q = process.argv[2] || '/?view=qa-slideshow-disabled';
  const { browser, page } = await openPreview({ path: q, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.reload(); await page.addStyleTag({ content: '#PBarNextFrameWrapper,.cookie-banner{display:none!important}' }).catch(() => {});
  await page.waitForTimeout(900);
  const R = {};
  if (process.env.INJECT) await page.evaluate(() => { document.querySelectorAll('.slideshow .slide__media').forEach((m, k) => { const a = document.createElement('a'); a.className = 'slide__link'; a.href = '#t' + k; a.setAttribute('aria-label', 'Slide link ' + k); while (m.firstChild) a.appendChild(m.firstChild); m.appendChild(a); }); });
  R.inv = await page.evaluate(() => ({ links: document.querySelectorAll('.slideshow .slide__link').length, ctas: [...document.querySelectorAll('.slideshow .slide__content a,.slideshow .slide__content button')].map(e => e.tagName + ' ' + e.textContent.trim().slice(0, 20)), ph: document.querySelectorAll('.slideshow .slide__placeholder').length, img: document.querySelectorAll('.slideshow img').length }));
  const pb = page.locator('.slideshow .carousel__pause'); if (await pb.count()) await pb.first().click();
  const run = async (tag, noHas) => {
    if (noHas) await page.addStyleTag({ content: '.slide:has(.slide__link:focus-visible) .slide__overlay{outline:0!important;box-shadow:none!important}' });
    const out = [];
    const n = await page.locator('.slideshow .slide__link').count();
    for (let i = 0; i < n; i++) {
      await page.evaluate((i) => document.querySelectorAll('.slideshow .slide__link')[i].closest('.slide').scrollIntoView({ block: 'center', inline: 'center' }), i); await page.waitForTimeout(700);
      await page.evaluate((i) => { document.activeElement && document.activeElement.blur(); }, i);
      await page.locator('.slideshow .slide__link').nth(i).focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(250);
      const info = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { cls: a.className, fv: a.matches(':focus-visible'), x: r.x, y: r.y, w: r.width, h: r.height, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset }; });
      if (!/slide__link/.test(info.cls)) { out.push({ i, skipped: info.cls }); continue; }
      const shot = (await page.screenshot()).toString('base64');
      const px = await page.evaluate(async ({ b64, r }) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const row = Math.round(r.y + r.h / 2); const col = []; for (let dx = 0; dx < 14; dx++) col.push([...g.getImageData(Math.round(r.x) + dx, row, 1, 1).data.slice(0, 3)]); const top = []; const cx = Math.round(r.x + r.w / 2); for (let dy = 0; dy < 14; dy++) top.push([...g.getImageData(cx, Math.round(Math.max(0, r.y)) + dy, 1, 1).data.slice(0, 3)]); return { col, top }; }, { b64: shot, r: { x: info.x, y: info.y, w: info.w, h: info.h } });
      // ring = pixel farthest in luminance from the deepest interior pixel; report max contrast between adjacent pixels along the scan
      const adj = a => { let m = 0; for (let k = 1; k < a.length; k++) m = Math.max(m, cr(a[k - 1], a[k])); return m; };
      const ringVsInside = a => { const inside = a[a.length - 1]; return Math.max(...a.map(p => cr(p, inside))); };
      out.push({ i, fv: info.fv, outline: info.outline, maxAdjLeft: adj(px.col), maxAdjTop: adj(px.top), ringVsInsideLeft: ringVsInside(px.col), ringVsInsideTop: ringVsInside(px.top) });
      if (i === 0) await page.screenshot({ path: OUT + '/focus-' + tag + '.png' });
    }
    R[tag] = out;
  };
  await run('with-has', false);
  await run('no-has', true);
  await browser.close();
  console.log(JSON.stringify(R, null, 1));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
