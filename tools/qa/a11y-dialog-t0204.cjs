// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/a11y-dialog-t0204.cjs "/?view=qa-<id>" "id1,id2" "<thư-mục-ảnh>" [chromium|firefox|webkit]
// Đo cho mỗi dialog đang mở: rect nút đóng, tương phản icon/nền nút, outline focus (nút đóng + body bằng Tab) vs nền panel,
// 320px cuộn ngang, text spacing, forced-colors ảnh, reduced-motion transition, axe (gồm scrollable-region-focusable).
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , path = '/', ids = '', outDir = '.', browserName = 'chromium'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const conv = '(c)=>{const x=document.createElement("canvas").getContext("2d");x.clearRect(0,0,1,1);x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]}';
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return +((l1 + 0.05) / (l2 + 0.05)).toFixed(2); };
const over = (f, b) => f.slice(0, 3).map((v, i) => v * f[3] + b[i] * (1 - f[3]));
(async () => {
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: 1440, height: 900 } });
  const toRgb = (c) => page.evaluate('(' + conv + ')(' + JSON.stringify(c) + ')');
  const out = [];
  for (const id of ids.split(',').filter(Boolean)) {
    const r = { id };
    const dlg = page.locator('#' + id);
    await page.locator('[commandfor="' + id + '"][command="show-modal"]').first().click();
    r.open = await dlg.evaluate((d) => d.open);
    r.schemeClass = await dlg.evaluate((d) => { const e = d.closest('[class*=color-scheme]') || d; return (e.className.match(/color-scheme-\S+/) || ['?'])[0]; });
    const m = await dlg.evaluate((d) => {
      const b = d.querySelector('.overlay-dialog__close'), p = d.querySelector('.overlay-dialog__panel') || d;
      const cs = getComputedStyle(b), svg = b.querySelector('svg'), ss = svg && getComputedStyle(svg);
      const bd = d.querySelector('.overlay-dialog__body'), rb = b.getBoundingClientRect();
      return { w: rb.width, h: rb.height, color: cs.color, bg: cs.backgroundColor, stroke: ss && ss.stroke, fill: ss && ss.fill, panelBg: getComputedStyle(d).backgroundColor, bodyScrollable: bd.scrollHeight > bd.clientHeight, bodyTabindex: bd.getAttribute('tabindex') };
    });
    r.close = { w: m.w, h: m.h }; r.bodyScrollable = m.bodyScrollable; r.bodyTabindex = m.bodyTabindex;
    const bg = await toRgb(m.bg), pbg = await toRgb(m.panelBg);
    const btnBg = over(bg, pbg.slice(0, 3));
    const icon = m.stroke && m.stroke !== 'none' ? m.stroke : (m.fill && m.fill !== 'none' ? m.fill : m.color);
    r.iconRatio = ratio(await toRgb(icon), btnBg); r.iconColor = icon; r.btnBg = m.bg; r.panelBg = m.panelBg;
    const focusInfo = () => dlg.evaluate((d) => { const a = document.activeElement; const cs = getComputedStyle(a); return { cls: a.className, fv: a.matches(':focus-visible'), ow: cs.outlineWidth, os: cs.outlineStyle, oc: cs.outlineColor, oo: cs.outlineOffset, inDlg: d.contains(a) }; });
    r.focusSeq = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab'); const f = await focusInfo(); r.focusSeq.push(f);
      if (f.cls.includes('__close')) { r.closeFocusRatio = ratio(await toRgb(f.oc), pbg); await dlg.screenshot({ path: outDir + '/' + id + '-focus-close.png' }); }
      if (f.cls.includes('__body')) { r.bodyFocusRatio = ratio(await toRgb(f.oc), pbg); await dlg.screenshot({ path: outDir + '/' + id + '-focus-body.png' }); }
    }
    const ax = await new AxeBuilder({ page }).include('#' + id).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    r.axe = ax.violations.map((v) => v.id + ':' + v.impact + ':' + v.nodes.length);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    r.reduced = await dlg.evaluate((d) => { const p = d.querySelector('.overlay-dialog__panel') || d; const cs = getComputedStyle(p); return { panelTrans: cs.transitionDuration, panelAnim: cs.animationDuration, dlgTrans: getComputedStyle(d).transitionDuration, backdropTrans: getComputedStyle(d, '::backdrop').transitionDuration }; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.emulateMedia({ forcedColors: 'active' });
    await page.waitForTimeout(400);
    r.forced = await dlg.evaluate((d) => { const p = d.querySelector('.overlay-dialog__panel') || d; const b = d.querySelector('.overlay-dialog__close'); const f = (e) => { const c = getComputedStyle(e); return { border: c.borderTopWidth + ' ' + c.borderTopStyle, outline: c.outlineStyle }; }; return { panel: f(p), close: f(b) }; });
    await page.screenshot({ path: outDir + '/' + id + '-forced.png' });
    await page.emulateMedia({ forcedColors: 'none' });
    await page.setViewportSize({ width: 320, height: 700 }); await page.waitForTimeout(300);
    r.w320 = await page.evaluate((id) => { const d = document.getElementById(id); const q = (s) => d.querySelector(s); const sw = (e) => e.scrollWidth - e.clientWidth; return { doc: sw(document.documentElement), dialog: sw(d), panel: sw(q('.overlay-dialog__panel') || d), body: sw(q('.overlay-dialog__body')), closeRight: q('.overlay-dialog__close').getBoundingClientRect().right }; }, id);
    await page.screenshot({ path: outDir + '/' + id + '-320.png' });
    await page.addStyleTag({ content: '#' + id + ' *{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}#' + id + ' p{margin-bottom:2em!important}' });
    r.spacing320 = await page.evaluate((id) => { const d = document.getElementById(id); const b = d.querySelector('.overlay-dialog__body'); return { dlgX: d.scrollWidth - d.clientWidth, bodyX: b.scrollWidth - b.clientWidth, docX: document.documentElement.scrollWidth - document.documentElement.clientWidth, closeW: d.querySelector('.overlay-dialog__close').getBoundingClientRect().width }; }, id);
    await page.screenshot({ path: outDir + '/' + id + '-320-spacing.png' });
    await page.reload({ waitUntil: 'load' }); await page.setViewportSize({ width: 1440, height: 900 });
    out.push(r);
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
