// PRD-11 AC-T02-A1: vòng focus link ảnh + CTA trên ảnh trắng/đen/xám (pixel từ screenshot), 2.4.11, hit-test overlay/click, forced-colors, nút carousel, axe, reflow.
// Chạy: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/slideshow-focus-media.cjs <outDir> [path=/?view=qa-slideshow]   (từ thư mục tools/)
// Tiêm 3 ảnh canvas (trắng/đen/xám) vào 3 slide đầu (thay .slide__media bằng a.slide__link > picture > img).
const { openPreview } = require('./preview.cjs');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('fs');
const OUT = (process.argv[2] || '.') + '/'; fs.mkdirSync(OUT, { recursive: true });
const PATHQ = process.argv[3] || '/?view=qa-slideshow';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const inject = '(' + function () {
  const mk = (c) => { const k = document.createElement('canvas'); k.width = 1600; k.height = 800; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1600, 800); return k.toDataURL('image/png'); };
  const imgs = ['#ffffff', '#000000', '#808080'];
  document.querySelectorAll('.slideshow .slide').forEach((s, i) => {
    if (i > 2) return; const m = s.querySelector('.slide__media'); if (m.querySelector('.slide__link')) return;
    m.innerHTML = '<a class="slide__link" href="/collections/all" aria-label="Slide ' + (i + 1) + ' link"><picture class="slide__picture"><img class="slide__image" alt="" src="' + mk(imgs[i]) + '"></picture></a>';
  });
}.toString() + ')()';
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
const sample = (page, buf, pts) => page.evaluate(async ({ b64, pts }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  return pts.map(([x, y]) => Array.from(g.getImageData(Math.round(x), Math.round(y), 1, 1).data).slice(0, 3));
}, { b64: buf.toString('base64'), pts });
function ringStats(px) {
  let ri = 0, best = -1; px.forEach((p, i) => { const l = lum(p); if (l > best) { best = l; ri = i; } });
  const ring = px[ri]; const diff = (p) => Math.abs(p[0] - ring[0]) + Math.abs(p[1] - ring[1]) + Math.abs(p[2] - ring[2]);
  let a = null, b = null;
  for (let i = ri - 1; i >= 0; i--) if (diff(px[i]) > 30) { a = px[i]; break; }
  for (let i = ri + 1; i < px.length; i++) if (diff(px[i]) > 30) { b = px[i]; break; }
  return { ring, nbrBefore: a, nbrAfter: b, crBefore: a ? cr(ring, a) : null, crAfter: b ? cr(ring, b) : null };
}
async function open(vp) {
  const { browser, page } = await openPreview({ path: PATHQ, browserName: 'chromium', viewport: vp });
  await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.reload();
  await page.addStyleTag({ content: '.cookie-banner,#shopify-pc__banner{display:none!important}' }).catch(() => {});
  await page.waitForTimeout(800); return { browser, page };
}
const toSlide = async (page, i) => { await page.evaluate((i) => document.querySelectorAll('.slideshow .slide')[i].scrollIntoView({ block: 'center', inline: 'center' }), i); await page.waitForTimeout(700); };
(async () => {
  process.on('unhandledRejection', e => console.error('UNH', e.stack));
  const R = {};
  for (const w of [1440, 375]) {
    const { browser, page } = await open({ width: w, height: w === 1440 ? 900 : 812 });
    const ax0 = await new AxeBuilder({ page }).include('.slideshow').withTags(TAGS).analyze();
    await page.evaluate(inject); await page.waitForTimeout(300);
    const ax1 = await new AxeBuilder({ page }).include('.slideshow').withTags(TAGS).analyze();
    R['axe' + w] = { plain: ax0.violations.map(v => v.id + ':' + v.nodes.length), injected: ax1.violations.map(v => v.id + ':' + v.nodes.length) };
    R['hit' + w] = [];
    for (const i of [0, 1, 2]) {
      await toSlide(page, i);
      R['hit' + w].push(await page.evaluate((i) => { const s = document.querySelectorAll('.slideshow .slide')[i]; const b = s.querySelector('.slide__link').getBoundingClientRect(); const vx = (x) => Math.min(Math.max(x, 2), innerWidth - 2), vy = (y) => Math.min(Math.max(y, 2), innerHeight - 2);
        return [[b.x + b.width * 0.15, b.y + b.height * 0.2], [b.x + b.width * 0.5, b.y + b.height * 0.85], [b.x + b.width * 0.85, b.y + b.height * 0.5]].map(([x, y]) => { const e = document.elementFromPoint(vx(x), vy(y)); return e ? (e.className.toString() || e.tagName) + ' inLink=' + !!e.closest('.slide__link') : 'NULL'; }); }, i));
    }
    await page.evaluate(() => { window.__clicks = []; document.addEventListener('click', (e) => { const a = e.target.closest('a,button'); window.__clicks.push(a ? (a.className.toString().split(' ')[0] + '|' + (a.getAttribute('href') || '')) : 'none'); e.preventDefault(); }, true); });
    for (const i of [0, 1, 2]) {
      await toSlide(page, i);
      const p = await page.evaluate((i) => { const b = document.querySelectorAll('.slideshow .slide')[i].querySelector('.slide__link').getBoundingClientRect(); return [Math.min(Math.max(b.x + b.width * 0.5, 2), innerWidth - 2), Math.min(Math.max(b.y + b.height * 0.9, 2), innerHeight - 2)]; }, i);
      await page.mouse.click(p[0], p[1]);
    }
    await toSlide(page, 0);
    const ctaC = await page.evaluate(() => { const c = document.querySelector('.slide__content a, .slide__content button'); if (!c) return null; const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, c.textContent.trim()]; });
    if (ctaC) await page.mouse.click(ctaC[0], ctaC[1]);
    R['clicks' + w] = await page.evaluate(() => window.__clicks);
    R['ctl' + w] = await page.evaluate(() => [...document.querySelectorAll('.slideshow button, .slideshow [role=tab]')].filter(b => b.offsetParent !== null).map(b => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { n: (b.getAttribute('aria-label') || b.textContent || b.className).toString().trim().slice(0, 30), hit: e === b || b.contains(e) }; }));
    await page.evaluate(() => { document.querySelector('.slideshow').scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(500);
    const nextInfo = await page.evaluate(() => { const b = [...document.querySelectorAll('.slideshow button')].find(b => /next/i.test((b.getAttribute('aria-label') || '') + b.className) && b.offsetParent); if (!b) return null; const r = b.getBoundingClientRect(); const sc = document.querySelector('.slideshow .slide').parentElement; return { x: r.x + r.width / 2, y: r.y + r.height / 2, sl: sc.scrollLeft }; });
    if (nextInfo) { await page.mouse.click(nextInfo.x, nextInfo.y); await page.waitForTimeout(900); R['nextClick' + w] = { before: nextInfo.sl, after: await page.evaluate(() => document.querySelector('.slideshow .slide').parentElement.scrollLeft) }; }
    else R['nextClick' + w] = 'no next button found';
    await browser.close();
  }

  for (const w of [1440, 375]) {
    const { browser, page } = await open({ width: w, height: w === 1440 ? 900 : 812 });
    await page.evaluate(inject); await page.waitForTimeout(300);
    R['ring' + w] = { link: [], cta: [] };
    for (const i of [0, 1, 2]) {
      await toSlide(page, i); await page.keyboard.press('Shift');
      await page.evaluate((i) => document.querySelectorAll('.slideshow .slide')[i].querySelector('.slide__link').focus(), i); await page.waitForTimeout(250);
      const r = await page.evaluate((i) => { const s = document.querySelectorAll('.slideshow .slide')[i]; const b = s.getBoundingClientRect(); const l = s.querySelector('.slide__link'); const o = getComputedStyle(s.querySelector('.slide__overlay')); return { x: b.x, y: b.y, w: b.width, h: b.height, fv: l.matches(':focus-visible'), outline: o.outlineColor + ' ' + o.outlineWidth + ' off ' + o.outlineOffset, shadow: o.boxShadow }; }, i);
      const buf = await page.screenshot({ path: OUT + `ring-link-${w}-${i + 1}.png` });
      const x0 = Math.max(r.x, 0), midY = Math.min(r.y + r.h * 0.5, 800);
      const pts = []; for (let d = 0; d <= 16; d++) pts.push([x0 + d, midY]);
      const px = await sample(page, buf, pts);
      R['ring' + w].link.push({ slide: i + 1, slideRect: [r.x, r.y, r.w, r.h].map(Math.round), fv: r.fv, outline: r.outline, shadow: r.shadow, px: px.map(p => p.join(',')).join(' | '), stats: ringStats(px) });
      await page.evaluate((i) => document.querySelectorAll('.slideshow .slide')[i].querySelector('.slide__link').focus(), i);
      await page.keyboard.press('Tab'); await page.waitForTimeout(300);
      const c = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const h = document.querySelector('header'); const hb = h ? h.getBoundingClientRect().bottom : 0; const hp = h ? getComputedStyle(h).position : ''; return { cls: e.className.toString().slice(0, 40), isCta: !!e.closest('.slide__content'), fv: e.matches(':focus-visible'), x: r.x, y: r.y, w: r.width, h: r.height, outline: cs.outlineColor + ' ' + cs.outlineWidth + ' off ' + cs.outlineOffset, shadow: cs.boxShadow, hdrBottom: Math.round(hb), hdrPos: hp }; });
      if (c.isCta) {
        const b2 = await page.screenshot({ path: OUT + `ring-cta-${w}-${i + 1}.png` });
        const cy = Math.min(c.y + c.h / 2, 800); const pts2 = []; for (let d = 14; d >= 0; d--) pts2.push([c.x - d - 1, cy]);
        const px2 = await sample(page, b2, pts2);
        c.hdrOk = (c.hdrPos === 'sticky' || c.hdrPos === 'fixed') ? (c.y - 8 >= c.hdrBottom) : 'header ' + c.hdrPos;
        c.px = px2.map(p => p.join(',')).join(' | '); c.stats = ringStats(px2);
      }
      R['ring' + w].cta.push({ slide: i + 1, ...c });
    }
    await browser.close();
  }

  {
    const { browser, page } = await open({ width: 1440, height: 900 });
    await page.evaluate(inject); await page.waitForTimeout(300);
    await page.emulateMedia({ forcedColors: 'active' });
    R.forced = {};
    await toSlide(page, 0); await page.evaluate(() => document.activeElement && document.activeElement.blur());
    R.forced.unfocused = await page.evaluate(() => { const s = document.querySelectorAll('.slideshow .slide')[0]; const o = getComputedStyle(s.querySelector('.slide__overlay')); const c = s.querySelector('.slide__content'); const cs = getComputedStyle(c); const h = c.querySelector('h1,h2,h3,p'); const hc = h ? getComputedStyle(h) : null; return { overlayDisplay: o.display, contentBg: cs.backgroundColor, headingColor: hc && hc.color, headingText: h && h.textContent.trim().slice(0, 30), cta: !!c.querySelector('a,button') }; });
    await page.screenshot({ path: OUT + 'forced-unfocused.png' });
    await page.keyboard.press('Shift');
    await page.evaluate(() => document.querySelectorAll('.slideshow .slide')[0].querySelector('.slide__link').focus()); await page.waitForTimeout(250);
    R.forced.linkFocus = await page.evaluate(() => { const s = document.querySelectorAll('.slideshow .slide')[0]; const o = getComputedStyle(s.querySelector('.slide__overlay')); return { fv: document.activeElement.matches(':focus-visible'), display: o.display, outline: o.outlineColor + ' ' + o.outlineWidth + ' ' + o.outlineStyle + ' off ' + o.outlineOffset, bg: o.backgroundColor, boxShadow: o.boxShadow }; });
    const bf = await page.screenshot({ path: OUT + 'forced-link-focus.png' });
    const r = await page.evaluate(() => { const b = document.querySelectorAll('.slideshow .slide')[0].getBoundingClientRect(); return [b.x, b.y, b.height]; });
    const pts = []; for (let d = 0; d <= 12; d++) pts.push([r[0] + d, Math.min(r[1] + r[2] / 2, 800)]);
    R.forced.linkFocusPx = (await sample(page, bf, pts)).map(p => p.join(',')).join(' | ');
    R.forced.hitWhileFocused = await page.evaluate(() => { const b = document.querySelector('.slide__link').getBoundingClientRect(); const e = document.elementFromPoint(b.x + b.width * 0.5, Math.min(b.y + b.height * 0.9, innerHeight - 2)); return e.className.toString() + ' inLink=' + !!e.closest('.slide__link'); });
    await page.keyboard.press('Tab'); await page.waitForTimeout(250);
    R.forced.ctaFocus = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { isCta: !!e.closest('.slide__content'), fv: e.matches(':focus-visible'), outline: cs.outlineColor + ' ' + cs.outlineWidth + ' ' + cs.outlineStyle, border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, color: cs.color, bg: cs.backgroundColor, rect: [r.x, r.y, r.width, r.height].map(Math.round) }; });
    await page.screenshot({ path: OUT + 'forced-cta-focus.png' });
    await browser.close();
  }

  for (const [w, h, tag] of [[320, 568, '320'], [320, 256, '1280-400']]) {
    const { browser, page } = await open({ width: w, height: h });
    await page.evaluate(inject); await page.waitForTimeout(500);
    R['reflow' + tag] = await page.evaluate(() => { const de = document.documentElement; const ss = document.querySelector('.slideshow'); return { sw: de.scrollWidth, cw: de.clientWidth, ssW: ss.scrollWidth, ssC: ss.clientWidth }; });
    await page.evaluate(() => { const l = document.querySelector('.slide__link'); l.scrollIntoView({ block: 'center' }); l.focus(); });
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(300);
    await page.screenshot({ path: OUT + `reflow-${tag}-link.png` });
    await page.keyboard.press('Tab'); await page.waitForTimeout(400);
    R['reflow' + tag].cta = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const hdr = document.querySelector('header'); const hr = hdr ? hdr.getBoundingClientRect() : null; return { isCta: !!e.closest('.slide__content'), rect: [r.x, r.y, r.width, r.height].map(Math.round), inViewX: r.left >= 0 && r.right <= innerWidth, hdrBottom: hr ? Math.round(hr.bottom) : null, hdrPos: hdr ? getComputedStyle(hdr).position : null }; });
    await page.screenshot({ path: OUT + `reflow-${tag}-cta.png` });
    await browser.close();
  }
  fs.writeFileSync(OUT + 'slideshow-focus-media.json', JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
