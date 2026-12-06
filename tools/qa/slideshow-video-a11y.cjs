// PRD-11 T03 a11y-auditor: A1 (Tab order video, reduced-motion 0 play()/0 mp4), A2 (Tab toi nut, AX name/role, aria-pressed), A3 (vong focus nut video tren anh trang/den/xam, forced-colors, 2.4.11, axe).
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-video-a11y.cjs <outDir> <a1|a2|a3|all>
const { openPreview } = require('./preview.cjs');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('fs');
const OUT = (process.argv[2] || '.') + '/'; fs.mkdirSync(OUT, { recursive: true });
const MODE = process.argv[3] || 'all';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const HIDE = '#PBarNextFrameWrapper,[id*=cookie],[class*=cookie-banner],[id*=shopify-pc]{display:none!important}';
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
const R = {}; const rec = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)); };
async function open(view, vp, ctx = {}) {
  const o = await openPreview({ path: '/?view=' + view, browserName: 'chromium', viewport: vp, contextOptions: { reducedMotion: 'no-preference', ...ctx } });
  const { page, context } = o; const log = { mp4: [] };
  page.on('request', (r) => { if (/\.mp4/.test(r.url())) log.mp4.push(r.url().split('?')[0].split('/').pop()); });
  await context.addInitScript(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); window.__plays = 0; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays++; return p.apply(this, arguments); }; });
  await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.reload({ waitUntil: 'load' }); await page.addStyleTag({ content: HIDE }); await page.waitForTimeout(800);
  return { ...o, log };
}
const desc = (page) => page.evaluate(() => { const e = document.activeElement; return e === document.body ? 'BODY' : (e.closest('.slideshow') ? '' : '~') + e.tagName.toLowerCase() + '.' + e.className.toString().split(' ')[0] + (e.getAttribute('aria-label') ? '[' + e.getAttribute('aria-label') + ']' : ''); });
async function axName(page, sel) {
  const cdp = await page.context().newCDPSession(page); await cdp.send('Accessibility.enable');
  const { root } = await cdp.send('DOM.getDocument'); const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
  const r = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  const n = r.nodes[0]; const out = { role: n.role && n.role.value, name: n.name && n.name.value, ignored: n.ignored, props: (n.properties || []).map(p => p.name + '=' + JSON.stringify(p.value.value)) };
  await cdp.detach(); return out;
}
(async () => {
  if (MODE === 'a1' || MODE === 'all') {
    for (const w of [1440, 375]) {
      const { browser, page } = await open('qa-slideshow-video', { width: w, height: w === 1440 ? 900 : 812 });
      const info = await page.evaluate(() => [...document.querySelectorAll('.slideshow .slide')].map((s, i) => ({ i, video: !!s.querySelector('video'), video_attrs: s.querySelector('video') ? ['aria-hidden', 'tabindex'].map(a => a + '=' + s.querySelector('video').getAttribute(a)).join(' ') : null,
        tabbables: [...s.querySelectorAll('a[href],button,input,select,textarea,video,[tabindex]')].filter(e => e.tabIndex >= 0).map(e => e.tagName.toLowerCase() + '.' + e.className.toString().split(' ')[0]) })));
      rec('a1_static_' + w, info);
      await page.evaluate(() => document.querySelector('.slideshow').scrollIntoView({ block: 'start' }));
      await page.evaluate(() => { const s = document.querySelector('.slideshow'); const f = s.querySelector('a,button'); f.focus(); });
      const seq = []; for (let k = 0; k < 40; k++) { await page.keyboard.press('Tab'); seq.push(await desc(page)); }
      rec('a1_tabseq_' + w, seq);
      rec('a1_video_focused_' + w, seq.some(s => /^~?video/.test(s)));
      rec('a1_left_slideshow_' + w, seq.some(s => s.startsWith('~') || s === 'BODY'));
      await browser.close();
    }
    const { browser, page, log } = await open('qa-slideshow-video', { width: 1440, height: 900 }, { reducedMotion: 'reduce' });
    await page.evaluate(() => document.querySelector('.slideshow').scrollIntoView()); await page.waitForTimeout(3000);
    for (let i = 0; i < 4; i++) { await page.locator('.slideshow .carousel__dot').nth(i).click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); }
    rec('a1_reduced', { plays: await page.evaluate(() => window.__plays), mp4: log.mp4, paused: await page.evaluate(() => [...document.querySelectorAll('video')].map(v => v.paused)), labels: await page.evaluate(() => [...document.querySelectorAll('.slide__video-toggle')].map(b => b.getAttribute('aria-label') + '|paused=' + b.hasAttribute('data-paused'))) });
    await browser.close();
  }
  if (MODE === 'a2' || MODE === 'all') {
    const { browser, page } = await open('qa-slideshow-video-1', { width: 1440, height: 900 });
    await page.evaluate(() => document.querySelector('.slideshow').scrollIntoView({ block: 'start' }));
    rec('a2_ctl_count', await page.evaluate(() => ({ slides: document.querySelectorAll('.slideshow .slide').length, autoplayAttr: document.querySelector('carousel-slider') && [...document.querySelector('carousel-slider').attributes].map(a => a.name + '=' + a.value), toggle: !!document.querySelector('.slide__video-toggle') })));
    const seq = [];
    await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement && document.activeElement.blur(); });
    for (let k = 0; k < 30; k++) { await page.keyboard.press('Tab'); seq.push(await desc(page)); if (/slide__video-toggle/.test(seq[seq.length - 1])) break; }
    rec('a2_tab_to_toggle', seq);
    rec('a2_ax_before', await axName(page, '.slide__video-toggle'));
    rec('a2_video_ax', await axName(page, '.slide__video-element').catch(e => String(e).slice(0, 80)));
    await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    rec('a2_ax_after_enter', { ...(await axName(page, '.slide__video-toggle')), paused: await page.evaluate(() => document.querySelector('video').paused), focus: await desc(page) });
    await page.keyboard.press('Space'); await page.waitForTimeout(500);
    rec('a2_ax_after_space', { ...(await axName(page, '.slide__video-toggle')), paused: await page.evaluate(() => document.querySelector('video').paused) });
    await page.locator('.slide__video-toggle').click(); await page.waitForTimeout(500);
    rec('a2_ax_after_click', { ...(await axName(page, '.slide__video-toggle')), paused: await page.evaluate(() => document.querySelector('video').paused) });
    rec('a2_attrs', await page.evaluate(() => { const b = document.querySelector('.slide__video-toggle'); return [...b.attributes].map(a => a.name + '=' + a.value); }));
    rec('a2_ariaSnapshot', await page.locator('.slide').first().ariaSnapshot());
    await browser.close();
  }
  if (MODE === 'a3' || MODE === 'all') {
    const imgs = { white: '#ffffff', black: '#000000', gray: '#808080' };
    for (const w of [1440, 375]) {
      const { browser, page } = await open('qa-slideshow-video', { width: w, height: w === 1440 ? 900 : 812 });
      R['a3_' + w] = {};
      const idx = await page.evaluate(() => [...document.querySelectorAll('.slideshow .slide')].findIndex(s => s.querySelector('.slide__video-toggle')));
      rec('a3_videoSlideIdx_' + w, idx);
      for (const [name, col] of Object.entries(imgs)) {
        await page.evaluate(({ col, idx }) => { const s = document.querySelectorAll('.slideshow .slide')[idx]; const k = document.createElement('canvas'); k.width = 1600; k.height = 800; const x = k.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1600, 800);
          s.querySelectorAll('.slide__media > a, .slide__media > picture').forEach(e => { e.style.visibility = 'hidden'; }); try { s.querySelector('video').pause(); } catch (e) {} s.querySelector('slide-video').style.visibility = 'hidden';
          let bg = s.querySelector('.__bg'); if (!bg) { bg = document.createElement('img'); bg.className = '__bg'; bg.alt = ''; bg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; s.querySelector('.slide__media').prepend(bg); } bg.src = k.toDataURL(); }, { col, idx });
        await page.evaluate((idx) => document.querySelectorAll('.slideshow .slide')[idx].scrollIntoView({ block: 'center', inline: 'center' }), idx); await page.waitForTimeout(700);
        await page.keyboard.press('Shift');
        await page.evaluate(() => { const b = document.querySelector('.slide__video-toggle'); b.focus(); b.scrollIntoView({ block: 'center', inline: 'nearest' }); }); await page.waitForTimeout(300);
        const m = await page.evaluate(() => { const b = document.querySelector('.slide__video-toggle'); const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); const h = document.querySelector('header'); const hb = h ? h.getBoundingClientRect().bottom : 0; return { fv: b.matches(':focus-visible'), x: r.x, y: r.y, w: r.width, h: r.height, outline: cs.outlineColor + ' ' + cs.outlineWidth + ' ' + cs.outlineStyle + ' off ' + cs.outlineOffset, shadow: cs.boxShadow, bg: cs.backgroundColor, color: cs.color, hdrPos: h && getComputedStyle(h).position, hdrBottom: hb, vis: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
        const buf = await page.screenshot({ path: OUT + 'a3-ring-' + w + '-' + name + '.png' });
        const cy = m.y + m.h / 2; const pts = []; for (let d = -14; d <= 4; d++) pts.push([m.x + d, cy]);
        const px = await page.evaluate(async ({ b64, pts }) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return pts.map(([x, y]) => Array.from(g.getImageData(Math.round(x), Math.round(y), 1, 1).data).slice(0, 3)); }, { b64: buf.toString('base64'), pts });
        const bgp = px[0], btn = px[px.length - 1];
        const series = px.map((p, i) => pts[i][0].toFixed(0) + ':' + p.join(','));
        const ringIdx = px.reduce((bi, p, i) => (cr(p, bgp) > cr(px[bi], bgp) ? i : bi), 1);
        // also the darkest/lightest extremes along the strip, to read halo + outline separately
        R['a3_' + w][name] = { m, series, ringPx: px[ringIdx], outerPx: bgp, innerPx: btn, crRing_vs_outer: cr(px[ringIdx], bgp), crRing_vs_inner: cr(px[ringIdx], btn) };
        console.log('a3', w, name, JSON.stringify({ fv: m.fv, outline: m.outline, shadow: m.shadow, rect: [m.x, m.y, m.w, m.h], vis: m.vis, hdr: m.hdrPos, hdrBottom: m.hdrBottom, series: series.join(' ') }), 'crRing/outer', R['a3_' + w][name].crRing_vs_outer, 'crRing/inner', R['a3_' + w][name].crRing_vs_inner);
      }
      const ax = await new AxeBuilder({ page }).include('.slideshow').withTags(TAGS).analyze();
      rec('a3_axe_' + w, ax.violations.map(v => v.id + ':' + v.nodes.length + ' ' + v.nodes.map(n => n.target.join(' ')).join(';')));
      await browser.close();
    }
    {
      const { browser, page } = await open('qa-slideshow-video', { width: 1440, height: 900 });
      await page.emulateMedia({ forcedColors: 'active' });
      const idx = await page.evaluate(() => [...document.querySelectorAll('.slideshow .slide')].findIndex(s => s.querySelector('.slide__video-toggle')));
      await page.evaluate((idx) => document.querySelectorAll('.slideshow .slide')[idx].scrollIntoView({ block: 'center', inline: 'center' }), idx); await page.waitForTimeout(700);
      await page.keyboard.press('Shift');
      const un = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.slide__video-toggle')); return { border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, color: cs.color, bg: cs.backgroundColor }; });
      await page.screenshot({ path: OUT + 'a3-forced-unfocused.png' });
      await page.evaluate(() => document.querySelector('.slide__video-toggle').focus()); await page.waitForTimeout(300);
      const fo = await page.evaluate(() => { const b = document.querySelector('.slide__video-toggle'); const cs = getComputedStyle(b); return { fv: b.matches(':focus-visible'), outline: cs.outlineColor + ' ' + cs.outlineWidth + ' ' + cs.outlineStyle, border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, bg: cs.backgroundColor }; });
      await page.screenshot({ path: OUT + 'a3-forced-focused.png' });
      rec('a3_forced', { unfocused: un, focused: fo });
      await browser.close();
    }
  }
  fs.writeFileSync(OUT + 'slideshow-video-a11y-' + MODE + '.json', JSON.stringify(R, null, 1));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
