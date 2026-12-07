// PRD-12b T04 AC-T04-A1 + N1(loi): tuong phan chu loi/thanh cong + vien o (thuong/loi) x scheme 1..4, reduced-motion (0 transition),
// forced-colors (anh chevron + o loi), axe .site-footer o trang thai loi, errlen voi chuoi that + chuoi gia ~270 ky tu x 1440/375/320.
// Loi/thanh cong GIA LAP bang tiem DOM (khong POST). Chay tu tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-t04-a11y.cjs <outDir>
const fs = require('fs'), path = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const LONG = 'We could not sign you up right now because the newsletter service rejected the request. Please check the address and try again later, or contact support: ' + 'a'.repeat(60) + ' then retry once more after a few minutes have passed, thanks for your patience.';
const INJ = ([txt, kind]) => {
  const f = document.querySelector('.site-footer .newsletter-form--inline'); const i = f.querySelector('input[type=email]');
  document.querySelectorAll('.newsletter-form__error,.newsletter-form__success').forEach((n) => n.remove());
  i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby');
  if (kind === 'error') { const p = document.createElement('p'); p.id = 'x-err'; p.className = 'body-xs newsletter-form__error'; p.textContent = txt; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'x-err'); i.after(p); }
  if (kind === 'success') { const p = document.createElement('p'); p.id = 'x-ok'; p.className = 'body-sm newsletter-form__success'; p.textContent = txt; f.replaceWith(p); }
};
const MEASURE = () => {
  const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const a = m.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const root = document.querySelector('.site-footer'); let bg = 'rgb(0,0,0)'; let el = root;
  while (el) { const b = getComputedStyle(el).backgroundColor; if (!/rgba\(.*, 0\)|transparent/.test(b)) { bg = b; break; } el = el.parentElement; }
  const r = {}; r.footerBg = bg;
  const i = document.querySelector('.site-footer .newsletter-form__input');
  if (i) { const s = getComputedStyle(i); r.inputBg = s.backgroundColor; r.inputBorder = s.borderTopColor; r.inputBW = s.borderTopWidth; r.inputInvalid = i.getAttribute('aria-invalid');
    r.borderVsInput = cr(s.borderTopColor, s.backgroundColor); r.borderVsFooter = cr(s.borderTopColor, bg); r.inputVsFooter = cr(s.backgroundColor, bg); }
  for (const k of ['error', 'success']) { const e = document.querySelector('.site-footer .newsletter-form__' + k); if (e) { const c = getComputedStyle(e).color; r[k + 'Color'] = c; r[k + 'Contrast'] = cr(c, bg); } }
  return r;
};
(async () => {
  const res = { contrast: {}, motion: {}, forced: {}, axe: {}, errlen: {} };
  // 1) scheme 1..4: thuong / loi / thanh cong
  for (const sc of [1, 2, 3, 4]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
    await page.evaluate((sc) => { const f = document.querySelector('.site-footer'); f.className = f.className.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + sc; }, sc);
    res.contrast['s' + sc] = { normal: await page.evaluate(MEASURE) };
    await page.evaluate(INJ, ['Enter a valid email address.', 'error']);
    res.contrast['s' + sc].error = await page.evaluate(MEASURE);
    if (sc === 2) { const el = await page.$('.site-footer .newsletter-form--inline'); await el.screenshot({ path: path.join(out, 'error-s2.png') }); }
    if (sc === 3 || sc === 4) { const el = await page.$('.site-footer .newsletter-form--inline'); await el.screenshot({ path: path.join(out, 'error-s' + sc + '.png') }); }
    // axe trang thai loi
    if (sc === 2 || sc === 1) {
      const ax = await new AxeBuilder({ page }).include('.site-footer').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      res.axe['s' + sc + '-error'] = ax.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.map((n) => n.target.join(' ')).slice(0, 3) }));
    }
    await page.evaluate(INJ, ['Thanks for subscribing!', 'success']);
    res.contrast['s' + sc].success = await page.evaluate(MEASURE);
    await browser.close();
  }
  // 2) reduced-motion + forced-colors (scheme 2, mo accordion o 375)
  {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 375, height: 900 } });
    await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    res.motion = await page.evaluate(() => { const bad = []; let n = 0; document.querySelectorAll('.site-footer, .site-footer *, .site-footer ::after').forEach((e) => { n++; for (const ps of [null, '::before', '::after']) { const s = getComputedStyle(e, ps); const d = s.transitionDuration.split(',').some((x) => parseFloat(x) > 0.001) && s.transitionProperty !== 'none'; const a = s.animationName !== 'none' && s.animationDuration.split(',').some((x) => parseFloat(x) > 0.001); if (d || a) bad.push((e.className || e.tagName) + (ps || '') + ' ' + s.transitionProperty + ' ' + s.transitionDuration + ' ' + s.animationName); } }); return { checked: n, withMotion: bad.slice(0, 15), count: bad.length }; });
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' });
    await page.evaluate(INJ, ['Enter a valid email address.', 'error']);
    const det = await page.$$('.site-footer__details');
    for (const d of det) { await d.evaluate((e) => { e.open = true; }); }
    res.forced.closedChevronCount = det.length;
    res.forced.chevron = await page.evaluate(() => { const s = document.querySelector('.site-footer__summary'); if (!s) return null; const a = getComputedStyle(s, '::after'); return { content: a.content, bw: a.borderBottomWidth, bc: a.borderBottomColor, bs: a.borderBottomStyle, w: a.width, h: a.height }; });
    res.forced.input = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.site-footer .newsletter-form__input')); return { bw: s.borderTopWidth, bs: s.borderTopStyle, bc: s.borderTopColor, bg: s.backgroundColor }; });
    const el = await page.$('.site-footer'); await el.screenshot({ path: path.join(out, 'forced-colors-375.png') });
    const ex = await page.$('.site-footer .newsletter-form--inline'); if (ex) await ex.screenshot({ path: path.join(out, 'forced-colors-error-form.png') });
    await browser.close();
  }
  // 3) errlen: chuoi that + chuoi gia 270 ky tu
  const TXT = { none: null, email: 'Enter a valid email address.', generic: 'We could not sign you up. Please try again.', long: LONG };
  res.longLen = LONG.length;
  for (const vw of [1440, 375, 320]) for (const [k, txt] of Object.entries(TXT)) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: vw, height: 900 } });
    await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
    if (txt) await page.evaluate(INJ, [txt, 'error']);
    res.errlen[k + '@' + vw] = await page.evaluate(() => {
      const f = document.querySelector('.site-footer .newsletter-form--inline'); const r = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height].map((n) => +n.toFixed(1)); };
      const e = f.querySelector('.newsletter-form__error'); const i = f.querySelector('input'); const b = f.querySelector('button');
      const de = document.documentElement;
      return { input: r(i), btn: r(b), err: e && r(e), sw: de.scrollWidth, cw: de.clientWidth, hs: de.scrollWidth > de.clientWidth, footerSW: document.querySelector('.site-footer').scrollWidth };
    });
    if (k === 'long') { const el = await page.$('.site-footer .newsletter-form--inline'); await el.screenshot({ path: path.join(out, 'errlen-long-' + vw + '.png') }); }
    await browser.close();
  }
  const EL = res.errlen; res.errlenDiff = {};
  for (const vw of [1440, 375, 320]) for (const k of ['email', 'generic', 'long']) { const a = EL['none@' + vw], b = EL[k + '@' + vw]; const d = (x, y) => Math.max(...x.map((v, j) => Math.abs(v - y[j]))); const ov = b.err ? (b.err[1] < b.input[1] + b.input[3] - 0.5 || b.err[1] < b.btn[1] + b.btn[3] - 0.5) : null; res.errlenDiff[k + '@' + vw] = { dInput: d(a.input, b.input), dBtn: d(a.btn, b.btn), errOverlapsRow: ov, hs: b.hs }; }
  fs.writeFileSync(path.join(out, 'a11y-t04.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ errlenDiff: res.errlenDiff, motion: res.motion, forced: res.forced, axe: res.axe }, null, 1));
  for (const s of [1, 2, 3, 4]) { const c = res.contrast['s' + s]; console.log('scheme', s, 'err', c.error.errorContrast, 'ok', c.success.successContrast, 'borderN vsInput/vsFooter', c.normal.borderVsInput, c.normal.borderVsFooter, 'inputVsFooter', c.normal.inputVsFooter, 'borderErr', c.error.inputBW, c.error.borderVsInput, c.error.borderVsFooter); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
