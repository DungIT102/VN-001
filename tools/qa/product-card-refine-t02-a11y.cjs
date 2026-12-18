// PRD-08d T02 AC-T02-A1/A2: axe cả trang (P1,P2 x D,M), tên AX "+N" (CDP), ring/chữ/2.5.8/forced-colors của "+N" F-C.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-t02-a11y.cjs <outDir> [axe|a2|all]
const { openPreview, settle } = require('./preview.cjs');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('fs'); const path = require('path');
const out = process.argv[2]; const mode = process.argv[3] || 'all';
fs.mkdirSync(out, { recursive: true });
const PAGES = { P1: '/collections/all', P2: '/collections/qa-test' };
const VPS = { D: { vp: { width: 1440, height: 900 }, ctx: {} }, M: { vp: { width: 375, height: 812 }, ctx: { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } } };
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const MORE = 'a.product-card__swatch-more[data-quick-view]';
const lum = (c) => { const f = (u) => { u /= 255; return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parse = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { rgb: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
const png = require('zlib');
// giải PNG tối giản bằng Playwright: dùng canvas trong trang
async function pixels(page, buf, pts) {
  const b64 = buf.toString('base64');
  return page.evaluate(async ({ b64, pts }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    return pts.map(([px, py]) => Array.from(x.getImageData(Math.round(px), Math.round(py), 1, 1).data).slice(0, 3));
  }, { b64, pts });
}
async function prep(page) {
  await page.evaluate(() => document.querySelector('newsletter-popup,#NewsletterPopup')?.remove());
  await settle(page, 'body');
}
(async () => {
  const R = { date: new Date().toISOString(), axe: {}, a2: {} };
  if (mode === 'axe' || mode === 'all') {
    for (const [pk, p] of Object.entries(PAGES)) for (const [vk, v] of Object.entries(VPS)) {
      const { browser, page } = await openPreview({ path: p, viewport: v.vp, contextOptions: v.ctx });
      await prep(page);
      const nodes = async () => (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
      let vio = await nodes();
      const rows = []; const re = [];
      for (const x of vio) for (const n of x.nodes) {
        rows.push({ id: x.id, impact: x.impact, target: n.target.join(' '), html: n.html.slice(0, 200), fix: (n.failureSummary || '').slice(0, 300), rel: (n.any.concat(n.all, n.none)).flatMap((c) => (c.relatedNodes || []).map((r) => r.target.join(' '))).slice(0, 3), inCard: /product-card/.test(n.html + n.target.join(' ')) });
      }
      // đo lại 1 lần ở vị trí nghỉ cho target-size
      const ts = rows.filter((r) => r.id === 'target-size');
      for (const r of ts) {
        try { await page.locator(r.target).first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page, 'body'); } catch (e) { /* bỏ */ }
      }
      if (ts.length) { const v2 = await nodes(); re.push(...v2.filter((x) => x.id === 'target-size').flatMap((x) => x.nodes.map((n) => ({ id: x.id, target: n.target.join(' '), html: n.html.slice(0, 160) })))); }
      const cnt = {}; rows.forEach((r) => { cnt[r.id] = (cnt[r.id] || 0) + 1; });
      R.axe[pk + vk] = { total: rows.length, byRule: cnt, rows, targetSizeReMeasured: re, url: page.url() };
      console.log(pk, vk, rows.length, JSON.stringify(cnt), 're-targetsize', re.length);
      await browser.close();
    }
  }
  if (mode === 'a2' || mode === 'all') {
    for (const [vk, v] of Object.entries(VPS)) {
      const { browser, page } = await openPreview({ path: PAGES.P1, viewport: v.vp, contextOptions: v.ctx });
      await prep(page);
      const A = { vk };
      const loc = page.locator(MORE).filter({ hasText: '+23' }).first();
      A.count = await page.locator(MORE).count();
      if (!(await loc.count())) { A.missing = true; R.a2[vk] = A; await browser.close(); continue; }
      await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page, 'body');
      // tên AX qua CDP
      const cdp = await page.context().newCDPSession(page);
      const h = await loc.elementHandle();
      const { node } = await cdp.send('DOM.describeNode', { objectId: (await cdp.send('Runtime.evaluate', { expression: `document.querySelector('${MORE}')` })).result.objectId });
      const ax = await cdp.send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
      const me = ax.nodes[0];
      A.ax = { role: me.role?.value, name: me.name?.value, visible: (await loc.evaluate((e) => e.firstChild.textContent)).trim() };
      A.ax.startsWithVisible = A.ax.name.startsWith(A.ax.visible + ' ');
      // computed + hộp
      const base = await loc.evaluate((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: r.x, y: r.y, w: r.width, h: r.height, color: cs.color, bg: cs.backgroundColor, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, shadow: cs.boxShadow, hit: document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 3).map((n) => n.tagName + '.' + n.className) }; });
      A.rest = base;
      // 2.5.8: vòng 24px quanh tâm, mọi đích khác
      A.target258 = await loc.evaluate((e) => {
        const r = e.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        const seen = {}; let n = 0, own = 0;
        for (let dx = -12; dx <= 12; dx += 1) for (let dy = -12; dy <= 12; dy += 1) {
          if (dx * dx + dy * dy > 144) continue; n++;
          const t = document.elementFromPoint(cx + dx, cy + dy); if (!t) continue;
          if (t === e || e.contains(t)) { own++; continue; }
          const tgt = t.closest('a,button,input,label,summary,[tabindex]'); const k = tgt ? tgt.tagName + '.' + (tgt.className || '').toString().slice(0, 60) + (tgt.getAttribute('href') ? ' href=' + tgt.getAttribute('href').slice(0, 40) : '') : 'non-interactive:' + t.tagName + '.' + (t.className || '').toString().slice(0, 40);
          seen[k] = (seen[k] || 0) + 1;
        }
        // phần tử đích kề (swatch, icon) gần nhất: khoảng cách tâm
        const card = e.closest('[data-product-card],.product-card');
        const others = [...card.querySelectorAll('input,label.product-card__swatch,.product-card__icon,button,a')].filter((x) => x !== e && !e.contains(x)).map((x) => { const q = x.getBoundingClientRect(); return { el: x.tagName + '.' + (x.className || '').toString().slice(0, 40), cd: q.width ? +Math.hypot(q.x + q.width / 2 - cx, q.y + q.height / 2 - cy).toFixed(1) : null, rect: [q.x, q.y, q.width, q.height].map((z) => +z.toFixed(1)) }; }).filter((o) => o.cd !== null).sort((a, b) => a.cd - b.cd).slice(0, 6);
        const tl = card.querySelector('.product-card__title a, a[href*="/products/"]:not(.product-card__swatch-more)');
        const af = tl ? getComputedStyle(tl, '::after') : null;
        return { samples: n, own, otherHits: seen, nearest: others, titleLinkAfter: af ? { position: af.position, content: af.content, inset: af.inset, pe: af.pointerEvents } : null, cardRect: (() => { const q = card.getBoundingClientRect(); return [q.x, q.y, q.width, q.height].map((z) => +z.toFixed(1)); })() };
      });
      // chữ: nền scrim trộn trên pixel ảnh (ẩn "+N" để chụp nền)
      const pad = 12; const clip = { x: Math.max(0, base.x - pad), y: Math.max(0, base.y - pad), width: base.w + pad * 2, height: base.h + pad * 2 };
      const s = v.ctx.deviceScaleFactor || 1;
      await loc.evaluate((e) => { e.style.visibility = 'hidden'; });
      const bg0 = await page.screenshot({ clip }); await loc.evaluate((e) => { e.style.visibility = ''; });
      const grid = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) grid.push([(pad + base.w * (i + 0.5) / 6) * s, (pad + base.h * (j + 0.5) / 4) * s]);
      const px = await pixels(page, bg0, grid);
      const col = parse(base.color); const sc = parse(base.bg);
      let worst = Infinity, wp = null;
      px.forEach((p, i) => { const mix = p.map((c, k) => c * (1 - sc.a) + sc.rgb[k] * sc.a); const rr = ratio(col.rgb, mix); if (rr < worst) { worst = rr; wp = { grid: grid[i].map((z) => z / s), base: p, mix: mix.map(Math.round) }; } });
      A.text = { color: base.color, scrim: base.bg, scrimAlpha: sc.a, worst: +worst.toFixed(2), at: wp, vsScrimOnly: +ratio(col.rgb, sc.rgb).toFixed(2) };
      fs.writeFileSync(path.join(out, `t02-a2-${vk}-bg.png`), bg0);
      // focus bằng Tab thật: focus phần tử tabbable liền trước rồi Tab
      await page.evaluate((sel) => { const e = document.querySelector(sel + ':not([hidden])'); const all = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')].filter((x) => x.tabIndex >= 0 && x.offsetParent !== null); const m = [...document.querySelectorAll(sel)].find((x) => /\+23/.test(x.textContent)); const i = all.indexOf(m); window.__prev = i > 0 ? all[i - 1] : null; window.__prev && window.__prev.focus(); }, MORE);
      await page.keyboard.press('Tab'); await settle(page, 'body');
      const isFocus = await loc.evaluate((e) => ({ f: document.activeElement === e, fv: e.matches(':focus-visible') }));
      A.focus = { ...isFocus };
      if (isFocus.f) {
        await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); await settle(page, 'body');
        const fb = await loc.evaluate((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: r.x, y: r.y, w: r.width, h: r.height, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, shadow: cs.boxShadow, color: cs.color, bg: cs.backgroundColor, hdr: (document.querySelector('.site-header')?.getBoundingClientRect().bottom) }; });
        A.focus.computed = fb;
        const P = 20; const c2 = { x: Math.max(0, fb.x - P), y: Math.max(0, fb.y - P), width: fb.w + P * 2, height: fb.h + P * 2 };
        const shot = await page.screenshot({ clip: c2 }); fs.writeFileSync(path.join(out, `t02-a2-${vk}-focus.png`), shot);
        const ox = fb.x - c2.x, oy = fb.y - c2.y, mx = ox + fb.w / 2, my = oy + fb.h / 2;
        // dọc theo bán kính: d = 1..14 px ngoài cạnh; lấy cả dải để xác định vành và nền
        const sides = { top: (d) => [mx, oy - d], bottom: (d) => [mx, oy + fb.h + d], left: (d) => [ox - d, my], right: (d) => [ox + fb.w + d, my] };
        const ds = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14]; A.focus.profile = {};
        for (const [k, fn] of Object.entries(sides)) { const pts = ds.map((d) => fn(d - 0.5).map((z) => z * s)); const pp = await pixels(page, shot, pts); A.focus.profile[k] = ds.map((d, i) => ({ d, rgb: pp[i] })); }
        // ring = outline-color tính toán; nền kề = pixel d=12..14 ; cũng ring-thực (pixel d=3..4 khác nhất so với nền)
        const oc = parse(fb.outline.match(/rgba?\([^)]*\)/)[0]).rgb; const res = {};
        let minRingVsBg = Infinity, minPixel = Infinity;
        for (const k of Object.keys(sides)) {
          const bgp = A.focus.profile[k].find((q) => q.d === 14).rgb;
          const ringp = A.focus.profile[k].filter((q) => q.d >= 2 && q.d <= 4).map((q) => q.rgb);
          const rc = Math.min(...ringp.map((q) => ratio(q, bgp))); const rcc = ratio(oc, bgp);
          res[k] = { ringColorVsBg: +rcc.toFixed(2), ringPixelVsBg: +rc.toFixed(2), bgPixel: bgp };
          minRingVsBg = Math.min(minRingVsBg, rcc); minPixel = Math.min(minPixel, ratio(ringp.reduce((a, q) => (ratio(a, bgp) > ratio(q, bgp) ? a : q)), bgp));
        }
        A.focus.contrast = { perSide: res, minOutlineColorVsBg: +minRingVsBg.toFixed(2), minBestRingPixelVsBg: +minPixel.toFixed(2), outlineRGB: oc };
        // forced-colors
        await page.emulateMedia({ forcedColors: 'active' }); await settle(page, 'body');
        const ff = await loc.evaluate((e) => { const cs = getComputedStyle(e); return { outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, color: cs.color, bg: cs.backgroundColor, border: cs.borderTopStyle + ' ' + cs.borderTopWidth, forced: matchMedia('(forced-colors: active)').matches }; });
        const fshot = await page.screenshot({ clip: c2 }); fs.writeFileSync(path.join(out, `t02-a2-${vk}-forced-focus.png`), fshot);
        await page.evaluate(() => document.activeElement?.blur()); await settle(page, 'body');
        const ffr = await loc.evaluate((e) => { const cs = getComputedStyle(e); return { outline: cs.outlineStyle + ' ' + cs.outlineWidth, color: cs.color, bg: cs.backgroundColor }; });
        const rshot = await page.screenshot({ clip: c2 }); fs.writeFileSync(path.join(out, `t02-a2-${vk}-forced-rest.png`), rshot);
        A.forced = { focus: ff, rest: ffr, contrastTextVsBg: (() => { try { return +ratio(parse(ff.color).rgb, parse(ff.bg).rgb).toFixed(2); } catch (e) { return null; } })() };
        await page.emulateMedia({ forcedColors: 'none' });
      }
      R.a2[vk] = A; await browser.close();
      console.log(vk, JSON.stringify({ ax: A.ax, text: A.text && A.text.worst, focus: A.focus.contrast && A.focus.contrast.minOutlineColorVsBg, size: [A.rest.w, A.rest.h] }));
    }
  }
  fs.writeFileSync(path.join(out, `t02-a11y-${mode}.json`), JSON.stringify(R, null, 2));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
