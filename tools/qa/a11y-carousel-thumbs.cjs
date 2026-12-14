// Cách chạy (từ tools/): STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/a11y-carousel-thumbs.cjs "/?view=qa-carousel" "qa-car-thumbs,qa-car-sides" <thư-mục-ra>
// A11y ô thumbnail / nút sides của carousel: rect (24x24), focus-visible + tương phản, forced-colors, axe (1440/375), tên truy cập.
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
const parse = (s) => (s.match(/[\d.]+/g) || []).map(Number);
(async () => {
  const [, , path = '/', ids = '', dir = '.'] = process.argv;
  fs.mkdirSync(dir, { recursive: true });
  const out = {};
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  const clean = () => page.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog,#shopify-pc__banner').forEach((e) => e.remove()));
  for (const vp of [[1440, 900], [375, 812]]) {
    await page.setViewportSize({ width: vp[0], height: vp[1] });
    await clean();
    for (const id of ids.split(',').filter(Boolean)) {
      const key = id + '@' + vp[0];
      const o = (out[key] = {});
      await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'center' }), id);
      await settle(page, '#' + id);
      o.rects = await page.evaluate((id) => [...document.querySelectorAll('#' + id + ' button, #' + id + ' a')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e, '::before'); return { cls: e.className, label: e.getAttribute('aria-label'), w: +r.width.toFixed(1), h: +r.height.toFixed(1), cur: e.getAttribute('aria-current'), mt: e.dataset.mediaType, before: [cs.width, cs.height], img: !!e.querySelector('img'), imgAlt: e.querySelector('img') && e.querySelector('img').getAttribute('alt'), imgDisplay: e.querySelector('img') && getComputedStyle(e.querySelector('img')).display }; }), id);
      o.minW = Math.min(...o.rects.map((r) => r.w)); o.minH = Math.min(...o.rects.map((r) => r.h));
      o.unlabeled = o.rects.filter((r) => !r.label).length;
      // focus-visible bằng Tab thật
      await page.evaluate((id) => { document.activeElement && document.activeElement.blur(); const el = document.getElementById(id); const p = document.createElement('button'); p.id = '__probe'; el.before(p); p.focus(); }, id);
      await page.evaluate(() => document.getElementById('__probe').remove());
      await page.evaluate((id) => { const t = document.querySelector('#' + id + ' .carousel__dot'); if (t) { t.setAttribute('data-qa', 'x'); } }, id);
      const seq = [];
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab');
        const s = await page.evaluate((id) => { const a = document.activeElement; const inside = a.closest('#' + id); return { inside: !!inside, cls: a.className, label: a.getAttribute('aria-label'), vis: a.matches(':focus-visible') }; }, id);
        seq.push(s);
        if (s.inside && /carousel__dot/.test(s.cls)) break;
      }
      o.tabSeq = seq.map((s) => (s.inside ? '' : '(ngoài)') + s.cls + '[' + s.label + ']' + (s.vis ? ' fv' : ''));
      const last = seq[seq.length - 1];
      if (last && last.inside) {
        await page.evaluate(() => document.activeElement.scrollIntoView({ block: 'center' }));
        await settle(page, '#' + id);
        o.focus = await page.evaluate(() => {
          const a = document.activeElement; const cs = getComputedStyle(a);
          let bg = a; let bgc = 'rgba(0, 0, 0, 0)';
          while (bg) { bgc = getComputedStyle(bg).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(bgc)) break; bg = bg.parentElement; }
          return { outline: [cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.outlineOffset], border: [cs.borderBottomWidth, cs.borderBottomColor], boxShadow: cs.boxShadow, bg: bgc, label: a.getAttribute('aria-label') };
        });
        const oc = parse(o.focus.outline[2]); const bgc = parse(o.focus.bg);
        o.focus.ratioOutlineVsBg = oc.length >= 3 ? ratio(oc, bgc) : null;
        await page.locator('#' + id).screenshot({ path: `${dir}/${key}-focus.png` });
      }
      // chỉ báo ô chọn
      o.selected = await page.evaluate((id) => { const a = document.querySelector('#' + id + ' .carousel__dot[aria-current="true"]'); if (!a) return null; const cs = getComputedStyle(a); let bg = a; let bgc; while (bg) { bgc = getComputedStyle(bg).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(bgc)) break; bg = bg.parentElement; } const b = getComputedStyle(a, '::before'); return { borderBottom: [cs.borderBottomWidth, cs.borderBottomColor, cs.borderBottomStyle], bg: bgc, text: cs.color, before: { bg: b.backgroundColor, w: b.width, h: b.height, bd: b.border }, bgSelf: cs.backgroundColor }; }, id);
      if (o.selected) { const c = parse(o.selected.borderBottom[1]); const bgc = parse(o.selected.bg); o.selected.ratioBorderVsBg = c.length >= 3 ? ratio(c, bgc) : null; const bc = parse(o.selected.before.bg); o.selected.ratioBeforeVsBg = bc.length >= 3 ? ratio(bc, bgc) : null; }
      // aria snapshot
      o.aria = await page.locator('#' + id).ariaSnapshot();
      // axe tại vị trí nghỉ
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'center' }), id);
      await settle(page, '#' + id);
      const ax = async () => (await new AxeBuilder({ page }).include('#' + id).withTags(TAGS).analyze());
      let r = await ax();
      if (r.violations.some((v) => v.nodes.some((n) => /obscured/i.test(JSON.stringify(n.any))))) { await settle(page, '#' + id); r = await ax(); o.axeRetry = true; }
      o.axe = r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 160)), help: v.help }));
      o.axeIncomplete = r.incomplete.map((v) => v.id);
      await page.locator('#' + id).screenshot({ path: `${dir}/${key}.png` });
    }
  }
  // forced colors 1440
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ forcedColors: 'active' });
  for (const id of ids.split(',').filter(Boolean)) {
    await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'center' }), id);
    await settle(page, '#' + id);
    out[id + '@forced'] = await page.evaluate((id) => [...document.querySelectorAll('#' + id + ' .carousel__dot, #' + id + ' button')].map((a) => { const cs = getComputedStyle(a); return { cls: a.className.slice(0, 40), cur: a.getAttribute('aria-current'), bb: [cs.borderBottomWidth, cs.borderBottomColor, cs.borderBottomStyle], bd: [cs.borderTopWidth, cs.borderTopColor], bg: cs.backgroundColor, color: cs.color, outline: cs.outlineStyle }; }), id);
    await page.locator('#' + id).screenshot({ path: `${dir}/${id}-forced.png` });
  }
  fs.writeFileSync(`${dir}/result.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, (k, v) => (k === 'aria' ? undefined : v), 1).slice(0, 14000));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
