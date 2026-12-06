// PRD-11 AC-T07-A1: axe (wcag2a/2aa/21aa/22aa) tách trong/ngoài section slideshow, số h1, Tab thật (focus thấy, không bị che),
// forced-colors (nút carousel + play/pause), reduced-motion (autoplay, video play).
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/slideshow-t07-a11y.cjs <outDir> [mode=axe|tab|forced|motion] [paths…]
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const [, , outDir, mode = 'axe', ...paths] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const HIDE = `[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[id*="shopify-pc__banner"],#shopify-pc__banner,newsletter-popup,dialog:not([open]){display:none!important}`;
// Cách ẩn: gỡ <newsletter-popup> khỏi DOM sau khi tải (trước 5 s) + CSS ẩn banner cookie shopify-pc
const dismiss = () => { const f = Date.now() + 1e10; localStorage.setItem('stf-newsletter-dismissed', String(f)); };
async function open(path, w, h, extra = {}) {
  const r = await openPreview({ path, browserName: 'chromium', viewport: { width: w, height: h }, contextOptions: extra });
  await r.context.addInitScript(dismiss);
  await r.page.evaluate(() => { document.querySelectorAll("newsletter-popup").forEach((e) => e.remove()); document.querySelectorAll("dialog[open]").forEach((d) => d.close()); });
  await r.page.addStyleTag({ content: HIDE });
  await r.page.waitForTimeout(800);
  return r;
}
const SEL = 'carousel-slider';
(async () => {
  const res = {};
  const defaults = ['/?view=qa-slideshow-video-1', '/?view=qa-slideshow-video', '/?view=qa-slideshow', '/?view=qa-slideshow-6', '/?view=qa-hero', '/?view=qa-hero-4', '/'];
  const list = paths.length ? paths : defaults;
  for (const p of list) {
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      const key = `${p}@${w}`;
      const { browser, page } = await open(p, w, h, mode === 'motion' ? { reducedMotion: 'reduce' } : mode === 'forced' ? { forcedColors: 'active' } : {});
      if (mode === 'axe') {
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const inside = [], outside = [];
        for (const v of r.violations) for (const n of v.nodes) {
          const hit = await page.evaluate((sel) => { const e = document.querySelector(sel); return !!(e && e.closest('.shopify-section, carousel-slider')); }, n.target[0]).catch(() => false);
          const inSec = await page.evaluate((sel) => { const e = document.querySelector(sel); const s = e && e.closest('.shopify-section'); return !!(s && s.querySelector('carousel-slider')); }, n.target[0]).catch(() => false);
          (inSec ? inside : outside).push({ id: v.id, impact: v.impact, target: n.target, html: n.html.slice(0, 160) });
        }
        const info = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, h1text: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim().slice(0, 40)), carousels: document.querySelectorAll('carousel-slider').length, slides: [...document.querySelectorAll('carousel-slider')].map((c) => c.querySelectorAll('.carousel__slide').length), imgNoAlt: [...document.querySelectorAll('carousel-slider img')].filter((i) => !i.hasAttribute('alt')).length }));
        res[key] = { inside, outside, passes: r.passes.length, ...info };
      }
      if (mode === 'forced' || mode === 'motion') {
        res[key] = await page.evaluate(async (mode) => {
          const out = {};
          const btns = [...document.querySelectorAll('carousel-slider button, .slide__video-toggle')].filter((b) => b.offsetParent);
          out.buttons = btns.map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return { cls: b.className.slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), border: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, bg: c.backgroundColor, color: c.color, svg: !!b.querySelector('svg'), svgFill: b.querySelector('svg') ? getComputedStyle(b.querySelector('svg')).fill : null }; });
          out.forced = matchMedia('(forced-colors: active)').matches;
          if (mode === 'motion') {
            out.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
            const c = document.querySelector('.slideshow carousel-slider');
            out.autoplayAttr = c && (c.getAttribute('autoplay') ?? c.dataset.autoplay ?? null);
            const t = c && c.querySelector('.carousel__track'); const l0 = t && t.scrollLeft;
            await new Promise((r) => setTimeout(r, 9000));
            out.scrollMoved = t ? Math.abs(t.scrollLeft - l0) : null;
            out.videos = [...document.querySelectorAll('video')].map((v) => ({ paused: v.paused, autoplay: v.autoplay, src: !!(v.currentSrc || v.querySelector('source')), t: v.currentTime }));
            out.pauseBtn = [...document.querySelectorAll('carousel-slider [aria-label], .slide__video-toggle')].map((b) => b.getAttribute('aria-label')).slice(0, 4);
          }
          return out;
        }, mode);
        if (mode === 'forced') { await page.locator(SEL).first().scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${outDir}/forced-${p.replace(/[^a-z0-9]/gi, '_')}-${w}.png` }); }
      }
      if (mode === 'tab') {
        const rows = [];
        await page.evaluate(() => { const c = document.querySelector('.slideshow carousel-slider'); c && c.scrollIntoView({ block: 'center' }); });
        await page.locator('body').focus().catch(() => {});
        await page.evaluate(() => { const c = document.querySelector('.slideshow carousel-slider'); const f = c.querySelector('a,button,[tabindex]'); const prev = document.createElement('button'); prev.id = 'qa-anchor'; c.parentElement.insertBefore(prev, c); prev.focus(); });
        for (let i = 0; i < 30; i++) {
          await page.keyboard.press('Tab'); await page.waitForTimeout(450);
          const s = await page.evaluate(() => {
            const a = document.activeElement; if (!a || a === document.body) return { body: true };
            const r = a.getBoundingClientRect(); const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
            const top = document.elementFromPoint(cx, cy);
            const inCar = !!a.closest('carousel-slider');
            const slide = a.closest('.carousel__slide'); const trk = a.closest('.carousel__track');
            let inFrame = null; if (slide && trk) { const sr = slide.getBoundingClientRect(), tr = trk.getBoundingClientRect(); inFrame = sr.left >= tr.left - 2 && sr.right <= tr.right + 2; }
            const vis = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
            const hdr = document.querySelector('header, .header, site-header'); const hs = hdr ? getComputedStyle(hdr).position : null; const hr = hdr ? hdr.getBoundingClientRect() : null;
            const hdrOverlap = hr && (hs === 'fixed' || hs === 'sticky') ? Math.max(0, hr.bottom - r.top) : 0;
            return { tag: a.tagName, cls: String(a.className).slice(0, 40), label: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30), inCar, slideInFrame: inFrame, vis, covered: !(top === a || a.contains(top) || (top && top.contains(a))), topEl: top ? top.tagName + '.' + String(top.className).slice(0, 30) : null, hdrOverlap: Math.round(hdrOverlap), outline: getComputedStyle(a).outlineStyle + ' ' + getComputedStyle(a).outlineWidth };
          });
          rows.push(s);
          if (!s.inCar && rows.filter((x) => x.inCar).length) break;
        }
        res[key] = rows;
        await page.screenshot({ path: `${outDir}/tab-${p.replace(/[^a-z0-9]/gi, '_')}-${w}.png` });
      }
      await browser.close();
    }
  }
  fs.writeFileSync(`${outDir}/${mode}.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res).slice(0, 6000));
})().catch((e) => { console.error(e.message); process.exit(1); });
