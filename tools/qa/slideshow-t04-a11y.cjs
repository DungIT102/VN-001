// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 OUT=<dir> node qa/slideshow-t04-a11y.cjs
// Slideshow T04 a11y: AX pause/status/placeholder (CDP), axe 1440/375, tương phản chữ trên placeholder (lấy mẫu pixel khi ẩn chữ).
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const OUT = process.env.OUT || '.';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
async function open(vp, q) {
  const { browser, page } = await openPreview({ path: q, browserName: 'chromium', viewport: vp });
  await page.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)));
  await page.reload();
  await page.addStyleTag({ content: '#PBarNextFrameWrapper,.cookie-banner{display:none!important}' }).catch(() => {});
  await page.waitForTimeout(900); return { browser, page };
}
(async () => {
  const R = {};
  for (const w of [1440, 375]) {
    const { browser, page } = await open({ width: w, height: w === 1440 ? 900 : 812 }, '/?view=qa-slideshow-6');
    const ax = await new AxeBuilder({ page }).include('.slideshow').withTags(TAGS).analyze();
    R['axe' + w] = ax.violations.map(v => v.id + ':' + v.nodes.length + ' ' + v.nodes[0].target.join(' '));
    R['axeIncomplete' + w] = ax.incomplete.map(v => v.id + ':' + v.nodes.length);
    if (w === 1440) {
      R.dom = await page.evaluate(() => { const s = document.querySelector('.slideshow'); const st = s.querySelector('[data-carousel-status]'); const tr = s.querySelector('.carousel__track'); const pb = s.querySelector('.carousel__pause');
        return { statusRole: st && st.getAttribute('role'), statusLive: st && st.getAttribute('aria-live'), statusText: st && st.textContent, trackLive: tr && tr.getAttribute('aria-live'), pauseLabel: pb && pb.getAttribute('aria-label'), pauseVisible: !!pb && pb.offsetWidth > 0,
          ph: [...s.querySelectorAll('.slide__placeholder')].map(x => ({ ah: x.getAttribute('aria-hidden'), focusable: x.getAttribute('focusable'), title: !!x.querySelector('title'), tag: x.tagName })) }; });
      const cdp = await page.context().newCDPSession(page); await cdp.send('Accessibility.enable');
      const snap = async (tag) => { const { nodes } = await cdp.send('Accessibility.getFullAXTree');
        R['ax_' + tag] = nodes.filter(n => !n.ignored && ['button', 'status', 'img', 'image', 'graphics-document', 'graphics-symbol'].includes(n.role && n.role.value)).map(n => n.role.value + ' "' + ((n.name && n.name.value) || '') + '"' + (n.properties || []).filter(p => ['live', 'pressed', 'expanded', 'atomic', 'relevant'].includes(p.name)).map(p => ' ' + p.name + '=' + p.value.value).join(''));
        const st = nodes.find(n => !n.ignored && n.role && n.role.value === 'status');
        R['status_' + tag] = st ? { props: (st.properties || []).map(p => p.name + '=' + p.value.value), childIds: st.childIds } : null;
        R['svgInTree_' + tag] = nodes.filter(n => !n.ignored && /svg|graphics/i.test((n.role && n.role.value) || '')).length; };
      await snap('running');
      const pb = page.locator('.slideshow .carousel__pause');
      R.pauseCount = await pb.count();
      if (R.pauseCount) {
        const st = () => page.evaluate(() => ({ label: document.querySelector('.slideshow .carousel__pause').getAttribute('aria-label'), paused: document.querySelector('.slideshow carousel-slider').hasAttribute('data-paused'), trackLive: document.querySelector('.slideshow .carousel__track').getAttribute('aria-live'), status: document.querySelector('.slideshow [data-carousel-status]').textContent }));
        R.beforePause = await st();
        await pb.first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
        R.afterPause = await st(); await snap('paused');
        await page.keyboard.press('Space'); await page.waitForTimeout(400);
        R.afterPlay = await st();
      }
      await page.screenshot({ path: OUT + '/ss-1440.png' });
    }
    await browser.close();
  }
  const { browser, page } = await open({ width: 1440, height: 900 }, '/?view=qa-slideshow-6');
  const pb = page.locator('.slideshow .carousel__pause'); if (await pb.count()) await pb.first().click();
  R.contrast = [];
  const n = await page.locator('.slideshow .slide').count();
  for (let i = 0; i < n; i++) {
    await page.evaluate((i) => document.querySelectorAll('.slideshow .slide')[i].scrollIntoView({ block: 'center', inline: 'center' }), i); await page.waitForTimeout(700);
    const info = await page.evaluate((i) => { const s = document.querySelectorAll('.slideshow .slide')[i]; const els = [...s.querySelectorAll('.slide__content *')].filter(e => [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()));
      return els.map(e => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { tag: e.tagName, txt: e.textContent.trim().slice(0, 25), color: cs.color, bg: cs.backgroundColor, fs: cs.fontSize, fw: cs.fontWeight, x: r.x, y: r.y, w: r.width, h: r.height }; }); }, i);
    if (i === 0) await page.screenshot({ path: OUT + '/ss-slide0.png' });
    await page.addStyleTag({ content: '.slide__content{visibility:hidden!important}' });
    const shot = (await page.screenshot()).toString('base64');
    await page.evaluate(() => { const s = [...document.querySelectorAll('style')].filter(x => x.textContent.includes('.slide__content{visibility:hidden!important}')); s.forEach(x => x.remove()); });
    const px = await page.evaluate(async ({ b64, boxes }) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const L = (r, g2, b2) => 0.2126 * f(r) + 0.7152 * f(g2) + 0.0722 * f(b2);
      return boxes.map(b => { const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y)), w = Math.max(1, Math.min(Math.ceil(b.w), img.width - x)), h = Math.max(1, Math.min(Math.ceil(b.h), img.height - y)); const d = g.getImageData(x, y, w, h).data; let best = null, bl = -1, dk = null, dl = 2;
        for (let k = 0; k < d.length; k += 4) { const l = L(d[k], d[k + 1], d[k + 2]); if (l > bl) { bl = l; best = [d[k], d[k + 1], d[k + 2]]; } if (l < dl) { dl = l; dk = [d[k], d[k + 1], d[k + 2]]; } } return { bright: best, dark: dk }; }); }, { b64: shot, boxes: info });
    info.forEach((e, j) => { const col = (e.color.match(/[\d.]+/g) || []).map(Number); const bgm = (e.bg.match(/[\d.]+/g) || []).map(Number); const hasBg = bgm.length >= 3 && (bgm[3] === undefined || bgm[3] > 0);
      R.contrast.push({ slide: i, tag: e.tag, txt: e.txt, color: e.color, bg: e.bg, fs: e.fs, fw: e.fw, brightest: px[j].bright, vsBrightest: hasBg ? 'own-bg' : cr(col.slice(0, 3), px[j].bright), vsDarkest: hasBg ? 'own-bg' : cr(col.slice(0, 3), px[j].dark) }); });
  }
  R.links = await page.evaluate(() => document.querySelectorAll('.slideshow .slide__link').length);
  await browser.close();
  console.log(JSON.stringify(R, null, 1));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
