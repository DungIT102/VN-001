/**
 * newsletter-popup-t02-a11y.cjs — PRD-10 AC-T02-A1/A2: popup mo (#NewsletterPopup), doi scheme 1..7 bang cach thay class color-scheme-N tren dialog;
 * do tuuong phan chu/placeholder/nut/vien o/focus ring, vung cham, anh focus, reflow 320, axe 1440/375.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t02-a11y.cjs <outDir> [schemes=1,2,3,4,5,6,7]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = process.argv[2]; fs.mkdirSync(dir, { recursive: true });
const schemes = (process.argv[3] || '1,2,3,4,5,6,7').split(',').map(Number);
const axe = async (page) => { let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']); ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'].forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) })); };

const measure = (scheme) => {
  const d = document.getElementById('NewsletterPopup');
  d.className = d.className.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + scheme;
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const bgOf = (el) => { const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); let base = [255, 255, 255]; for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) base = over(c, base); } return base; };
  const q = (s) => d.querySelector(s);
  const txt = (el, pseudo) => { const cs = getComputedStyle(el, pseudo); const bg = bgOf(el); return { color: cs.color, ratio: ratio(over(parse(cs.color), bg), bg), fs: cs.fontSize }; };
  const r = {};
  const h = q('h2'); r.title = h && txt(h);
  r.text = q('.newsletter-popup__text') ? txt(q('.newsletter-popup__text')) : 'absent';
  r.secondary = q('.newsletter-popup__secondary') ? txt(q('.newsletter-popup__secondary')) : 'absent';
  const inp = q('.newsletter-popup__input'); r.placeholder = txt(inp, '::placeholder');
  const dbg = bgOf(inp.parentElement);
  const ib = getComputedStyle(inp); const inpBg = bgOf(inp);
  r.inputBorder = { color: ib.borderTopColor, width: ib.borderTopWidth, vsPopupBg: ratio(over(parse(ib.borderTopColor), dbg), dbg), inputFillVsPopup: ratio(parse(ib.backgroundColor).slice(0,3),dbg), vsInputBg: ratio(over(parse(ib.borderTopColor), inpBg), inpBg), inputBg: ib.backgroundColor };
  const btn = q('.newsletter-popup__submit'); const bs = getComputedStyle(btn);
  r.button = { label: ratio(over(parse(bs.color), bgOf(btn)), bgOf(btn)), color: bs.color, bg: bs.backgroundColor, border: bs.borderTopColor + ' ' + bs.borderTopWidth };
  const cb = q('[command="close"]'); const cs = getComputedStyle(cb); r.close = { icon: ratio(over(parse(cs.color), bgOf(cb)), bgOf(cb)) };
  r.popupBg = 'rgb(' + dbg.map(Math.round) + ')';
  return r;
};
const focusInfo = () => {
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])); let dbg = [255, 255, 255]; const ch = []; for (let e = document.activeElement.parentElement; e; e = e.parentElement) ch.push(e); for (const e of ch.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) dbg = over(c, dbg); }
  const e = document.activeElement; const cs = getComputedStyle(e);
  return { el: e.tagName + '.' + e.className.toString().slice(0, 40), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, shadow: cs.boxShadow, ringVsPopupBg: cs.outlineStyle !== 'none' ? ratio(parse(cs.outlineColor), dbg) : null };
};

(async () => {
  const out = { schemes: {}, a2: {} };
  const o = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  let { browser, page } = o;
  await sleep(800); await page.evaluate(() => document.getElementById('NewsletterPopup').showModal()); await sleep(500);
  for (const s of schemes) {
    await page.evaluate(measure, s).then((r) => (out.schemes[s] = r));
    // focus ring on input + button + close
    const f = {};
    await page.locator('.newsletter-popup__input').focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
    f.input = await page.evaluate(focusInfo);
    await page.keyboard.press('Tab'); f.button = await page.evaluate(focusInfo);
    out.schemes[s].focus = f;
    if (s === 1 || s === 3) { await page.locator('.newsletter-popup__input').focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.screenshot({ path: `${dir}/focus-input-s${s}.png` }); await page.keyboard.press('Tab'); await page.screenshot({ path: `${dir}/focus-button-s${s}.png` }); }
  }
  // restore scheme 1; targets + close focus
  await page.evaluate(measure, schemes[0]);
  out.a2.targets = await page.evaluate(() => [...document.querySelectorAll('#NewsletterPopup input:not([type=hidden]), #NewsletterPopup button')].map((e) => { const r = e.getBoundingClientRect(); return { el: e.tagName + '.' + e.className.toString().slice(0, 40), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; }));
  await page.locator('#NewsletterPopup [command="close"]').focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  out.a2.closeFocusProbe = await page.locator('#NewsletterPopup [command="close"]').evaluate((e) => ({ focused: document.activeElement === e, ...(() => { const cs = getComputedStyle(e); return { outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, shadow: cs.boxShadow }; })() }));
  out.a2.closeFocusInfo = await page.evaluate(focusInfo);
  await page.screenshot({ path: `${dir}/focus-close.png` });
  out.a2.axe1440 = await axe(page);
  await browser.close();

  for (const [name, w, h] of [['375', 375, 812], ['320', 320, 700]]) {
    const o2 = await openPreview({ path: '/', viewport: { width: w, height: h } }); page = o2.page;
    await sleep(800); await page.evaluate(() => document.getElementById('NewsletterPopup').showModal()); await sleep(500);
    out.a2['reflow' + name] = await page.evaluate(() => { const d = document.getElementById('NewsletterPopup'); const p = d.getBoundingClientRect(); return { docSW: document.documentElement.scrollWidth, innerW: innerWidth, dialogSW: d.scrollWidth, dialogCW: d.clientWidth, dialogRect: [p.left, p.right].map(Math.round), overflowers: [...d.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5).map((e) => e.tagName + '.' + e.className.toString().slice(0, 40)) }; });
    await page.screenshot({ path: `${dir}/popup-${name}.png` });
    if (w === 375) out.a2.axe375 = await axe(page);
    await o2.browser.close();
  }
  fs.writeFileSync(`${dir}/result.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
