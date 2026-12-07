// PRD-12b T04 AC-T04-N1/P1: trạng thái footer (lỗi/thành công inline tiêm đúng markup Liquid, hover link, accordion mở/đóng)
// ở 1440/375/320, scheme-2 (đổi class), ảnh + rect (không chồng, nút cùng hàng ô, không cuộn ngang) + CLS accordion x3 ở 375.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-t04-fid.cjs <outDir> [scheme=2]
// Lỗi/thành công là GIẢ LẬP (tiêm DOM đúng như snippets/newsletter-form.liquid); không POST. Không sửa file theme.
const fs = require('fs'), path = require('path');
const { openPreview } = require('./preview.cjs');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const SCHEME = process.argv[3] || '2';
const LONG = 'Please enter a valid email address, for example name@example.com, and try again later. '.repeat(3);

const prep = () => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} };
const setScheme = (n) => { document.querySelectorAll('.site-footer').forEach((s) => { let el = s; while (el && !/color-scheme-\d/.test(el.className)) el = el.parentElement; if (el) el.className = el.className.replace(/color-scheme-\d+/, 'color-scheme-' + n); }); };

const measureForm = () => {
  const R = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: +b.left.toFixed(1), t: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  const f = document.querySelector('.site-footer .newsletter-form--inline'); if (!f) return null;
  const i = f.querySelector('input[type=email]'), b = f.querySelector('button'), er = f.querySelector('.newsletter-form__error'), su = document.querySelector('.site-footer .newsletter-form__success');
  const o = { form: R(f), input: i && R(i), button: b && R(b), error: er && R(er), success: su && R(su) };
  if (o.input && o.button) o.sameRow = Math.abs(o.input.t - o.button.t) < 1 && Math.abs(o.input.h - o.button.h) < 1;
  if (o.error && o.input) { o.errBelowInput = o.error.t >= o.input.b - 0.5; o.errBelowButton = o.button ? o.error.t >= o.button.b - 0.5 : null; o.errOverlapsInput = !(o.error.t >= o.input.b - 0.5); o.errOverlapsBtn = o.button ? !(o.error.t >= o.button.b - 0.5) : null; o.errInsideForm = o.error.r <= o.form.r + 0.5 && o.error.l >= o.form.l - 0.5; o.errGapToInput = +(o.error.t - o.input.b).toFixed(1); }
  if (o.input && o.button) o.btnInsideForm = o.button.r <= o.form.r + 0.5;
  const sf = document.querySelector('.site-footer');
  o.docSW = document.documentElement.scrollWidth; o.docCW = document.documentElement.clientWidth; o.footerSW = sf.scrollWidth; o.footerCW = sf.clientWidth;
  o.hScroll = o.docSW > o.docCW;
  if (er) { const cs = getComputedStyle(er); o.errCss = { color: cs.color, fontSize: cs.fontSize, lineHeight: cs.lineHeight, fontWeight: cs.fontWeight, textTransform: cs.textTransform }; }
  if (su) { const cs = getComputedStyle(su); o.sucCss = { color: cs.color, fontSize: cs.fontSize, lineHeight: cs.lineHeight, fontWeight: cs.fontWeight }; }
  if (i) { const cs = getComputedStyle(i); o.inCss = { bw: cs.borderTopWidth, bc: cs.borderTopColor, bg: cs.backgroundColor, color: cs.color, h: cs.height }; }
  return o;
};
const injectError = (text) => {
  const f = document.querySelector('.site-footer .newsletter-form--inline'); const i = f.querySelector('input[type=email]');
  const pfx = f.id.replace(/-Form$/, ''); i.value = 'bad@x'; i.setAttribute('value', 'bad@x'); i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', pfx + '-Error');
  const p = document.createElement('p'); p.id = pfx + '-Error'; p.className = 'body-xs newsletter-form__error'; p.textContent = text; i.after(p);
};
const injectSuccess = () => {
  const f = document.querySelector('.site-footer .newsletter-form--inline'); const pfx = f.id.replace(/-Form$/, '');
  const p = document.createElement('p'); p.id = pfx + '-Success'; p.className = 'body-sm newsletter-form__success'; p.textContent = 'Thanks for subscribing'; f.replaceWith(p);
};

(async () => {
  const R0 = { note: 'Lỗi/thành công GIẢ LẬP bằng tiêm DOM đúng markup newsletter-form.liquid; không POST', scheme: SCHEME, states: {}, hover: {}, accordion: {}, cls: [] };
  const shot = async (page, name, sel) => { const el = await page.$(sel); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(150); await el.screenshot({ path: path.join(out, name + '.png') }); };

  for (const vw of [1440, 375, 320]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: vw, height: 900 } });
    await page.addInitScript(prep); await page.evaluate(prep);
    await page.evaluate(() => document.querySelector('newsletter-popup')?.remove());
    await page.evaluate(setScheme, SCHEME); await page.waitForTimeout(300);
    const key = (s) => s + '@' + vw;
    // A = instance 0
    const sel0 = '.site-footer >> nth=0';
    R0.states[key('default')] = await page.evaluate(measureForm);
    if (vw !== 320) await shot(page, 'default-' + vw, sel0);
    // lỗi ngắn
    await page.evaluate(injectError, 'Please enter a valid email.'); await page.waitForTimeout(200);
    R0.states[key('error')] = await page.evaluate(measureForm);
    if (vw !== 320) await shot(page, 'error-' + vw, sel0);
    // hover/focus ô lỗi giữ nguyên; lỗi dài
    await page.evaluate(() => document.querySelector('.site-footer .newsletter-form__error').remove());
    await page.evaluate(injectError, LONG); await page.waitForTimeout(200);
    R0.states[key('errorLong')] = await page.evaluate(measureForm);
    await shot(page, 'errorLong-' + vw, sel0);
    // thành công (reload sạch để thay form)
    await page.reload({ waitUntil: 'load' }); await page.evaluate(() => document.querySelector('newsletter-popup')?.remove()); await page.evaluate(setScheme, SCHEME);
    await page.evaluate(injectSuccess); await page.waitForTimeout(200);
    R0.states[key('success')] = await page.evaluate(measureForm);
    if (vw !== 320) await shot(page, 'success-' + vw, sel0);
    await page.reload({ waitUntil: 'load' }); await page.evaluate(() => document.querySelector('newsletter-popup')?.remove()); await page.evaluate(setScheme, SCHEME);

    if (vw !== 320) {
      // hover link (instance A hoặc B có link phẳng; ở 375 link nằm trong details nên mở trước)
      await page.evaluate(() => document.querySelectorAll('.site-footer details').forEach((d) => { d.open = true; }));
      const link = page.locator('.site-footer__link').first(); await link.scrollIntoViewIfNeeded();
      const css = () => link.evaluate((e) => { const c = getComputedStyle(e); return { td: c.textDecorationLine, tdt: c.textDecorationThickness, color: c.color, rect: (() => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((x) => +x.toFixed(1)); })(), hoverCap: matchMedia('(hover: hover)').matches }; });
      await page.mouse.move(2, 2); await page.waitForTimeout(150); const before = await css();
      await link.hover(); await page.waitForTimeout(200); const after = await css();
      const box = await link.boundingBox();
      const pad = 12; await page.screenshot({ path: path.join(out, 'hover-' + vw + '.png'), clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - 40), width: Math.min(vw, box.width + pad * 2 + 120), height: box.height + 80 } });
      await page.mouse.move(2, 2); await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(out, 'nohover-' + vw + '.png'), clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - 40), width: Math.min(vw, box.width + pad * 2 + 120), height: box.height + 80 } });
      R0.hover[vw] = { before, after, changed: before.td !== after.td || before.tdt !== after.tdt || before.color !== after.color };
    }
    if (vw === 375) {
      // accordion instance C = index 2
      await page.reload({ waitUntil: 'load' }); await page.evaluate(() => document.querySelector('newsletter-popup')?.remove()); await page.evaluate(setScheme, SCHEME); await page.waitForTimeout(300);
      const secC = '.site-footer >> nth=2';
      const st = () => page.evaluate(() => { const s = document.querySelectorAll('.site-footer')[2]; const ds = [...s.querySelectorAll('details')]; return ds.map((d) => { const sm = d.querySelector('summary'); const cs = getComputedStyle(sm, '::after'); const ul = d.querySelector('ul'); const lb = ul && ul.getBoundingClientRect(); const sb = sm.getBoundingClientRect(); return { open: d.open, chevron: cs.transform, list: lb && [lb.top, lb.bottom].map((x) => +x.toFixed(1)), sumBottom: +sb.bottom.toFixed(1), listOverSummary: lb && d.open ? lb.top < sb.bottom - 0.5 : false, listVisible: lb ? lb.height > 0 : false, transition: cs.transitionDuration, ae: sm.getAttribute('aria-expanded') }; }); });
      await page.evaluate(() => document.querySelectorAll('.site-footer')[2].querySelectorAll('details').forEach((d) => { d.open = false; }));
      R0.accordion.closed = await st(); await shot(page, 'accordion-closed-375', secC);
      await page.locator('.site-footer >> nth=2').locator('summary').first().click(); await page.waitForTimeout(300);
      R0.accordion.open = await st(); await shot(page, 'accordion-open-375', secC);
      R0.accordion.sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    }
    await browser.close();
  }

  // P1: CLS khi mở/đóng accordion x3 ở 375 (chuột thật, chặn font)
  for (const run of [1, 2]) {
    const { browser, context, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 375, height: 900 } });
    await page.addInitScript(prep); await page.evaluate(prep);
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await page.reload({ waitUntil: 'load' }); await page.evaluate(() => document.querySelector('newsletter-popup')?.remove());
    await page.evaluate(setScheme, SCHEME);
    await page.evaluate(() => { window.__ls = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: +e.startTime.toFixed(0), v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => (s.node && s.node.className ? String(s.node.className).slice(0, 40) : s.node && s.node.nodeName)) }); }).observe({ type: 'layout-shift' }); document.querySelectorAll('.site-footer')[2].scrollIntoView(); });
    await page.waitForTimeout(800);
    const phases = [];
    const sum = (a) => +a.reduce((x, e) => x + e.v, 0).toFixed(5);
    const mark = async (name) => { const d = await page.evaluate(() => window.__ls.slice()); phases.push({ name, n: d.length, all: sum(d), noInput: sum(d.filter((e) => !e.input)), withInput: sum(d.filter((e) => e.input)) }); };
    await mark('before');
    const sm = page.locator('.site-footer >> nth=2').locator('summary').first();
    for (let k = 1; k <= 3; k++) {
      await sm.scrollIntoViewIfNeeded(); let b = await sm.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(600); await mark('open' + k);
      await sm.scrollIntoViewIfNeeded(); b = await sm.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(600); await mark('close' + k);
    }
    const all = await page.evaluate(() => window.__ls);
    R0.cls.push({ run, phases, totalAll: sum(all), clsNoInput: sum(all.filter((e) => !e.input)), clsWithInput: sum(all.filter((e) => e.input)), entries: all });
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'fid.json'), JSON.stringify(R0, null, 1));
  console.log(JSON.stringify({ states: Object.fromEntries(Object.entries(R0.states).map(([k, v]) => [k, v && { sameRow: v.sameRow, errBelowInput: v.errBelowInput, errBelowButton: v.errBelowButton, errOverlapsInput: v.errOverlapsInput, errInsideForm: v.errInsideForm, btnInsideForm: v.btnInsideForm, hScroll: v.hScroll, errGapToInput: v.errGapToInput, input: v.input, button: v.button, error: v.error, success: v.success, errCss: v.errCss, sucCss: v.sucCss, inCss: v.inCss }])), hover: R0.hover, accordion: R0.accordion, cls: R0.cls.map((c) => ({ run: c.run, totalAll: c.totalAll, clsNoInput: c.clsNoInput, clsWithInput: c.clsWithInput, phases: c.phases })) }, null, 1));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
