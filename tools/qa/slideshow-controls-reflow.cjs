/**
 * slideshow-controls-reflow.cjs — PRD-11c AC-T07-A1: reflow 1.4.10 (320x256, không cuộn ngang) + text spacing 1.4.12 cho section slideshow.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<mk> MSYS_NO_PATHCONV=1 node qa/slideshow-controls-reflow.cjs <outDir> [path=/]
 */
const path = require('path');
const fs = require('fs');
const { openPreview, settle } = require(path.resolve(__dirname, 'preview.cjs'));
const OUT = process.argv[2], P = process.argv[3] || '/';
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const chk = (ok, m) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const { browser, page } = await openPreview({ path: P, viewport: { width: 320, height: 256 } });
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  await settle(page);
  const m = () => page.evaluate(() => { const s = document.querySelector('.slideshow') || document.querySelector('carousel-slider').closest('.shopify-section'); const out = []; for (const e of s.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1 && !e.closest('.carousel__track')) out.push(e.className.toString().slice(0, 40) + ' right=' + Math.round(r.right)); } return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, over: out.slice(0, 6) }; });
  const a = await m();
  chk(a.sw <= a.cw, '1.4.10 320x256: scrollWidth ' + a.sw + ' <= clientWidth ' + a.cw + ' ' + JSON.stringify(a.over));
  await page.evaluate(() => document.querySelector('carousel-slider').scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: OUT + '/reflow-320.png' });
  await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}p{margin-bottom:2em!important}' });
  await settle(page);
  const b = await m();
  chk(b.sw <= b.cw, '1.4.12 text spacing 320: scrollWidth ' + b.sw + ' <= ' + b.cw + ' ' + JSON.stringify(b.over));
  const btns = await page.evaluate(() => [...document.querySelectorAll('carousel-slider button')].filter((x) => x.offsetParent).slice(0, 8).map((x) => { const r = x.getBoundingClientRect(); return x.className.replace('carousel__', '') + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }));
  console.log('buttons', JSON.stringify(btns));
  await page.screenshot({ path: OUT + '/spacing-320.png' });
  await browser.close();
  console.log(fails ? 'TỔNG: ' + fails + ' FAIL' : 'TỔNG: PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e.stack || e.message); process.exit(2); });
