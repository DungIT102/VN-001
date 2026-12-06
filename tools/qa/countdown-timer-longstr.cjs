/**
 * countdown-timer-longstr.cjs — PRD-05c AC-T05-A1: chuỗi dài 1,5x (heading, nhãn nút, 4 nhãn đơn vị) + heading 40 ký tự không dấu cách, ở 320x568 và 320x256.
 * Đo scrollWidth/clientWidth (document, root), phần tử tràn, bị cắt; ariaSnapshot trước/sau; ảnh.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-longstr.cjs <outDir> [path=/?view=qa-countdown-timer]
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');

(async () => {
  const [outDir, path = '/?view=qa-countdown-timer'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const out = { runs: [] }; const EXACT = process.env.UNITS === 'exact';
  const { browser, page, status } = await openPreview({ path, viewport: { width: 320, height: 568 } });
  out.status = status;
  const prep = async () => { await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"], #preview-bar-iframe').forEach((e) => e.remove())); await page.waitForTimeout(400); };
  await prep();
  const snap = async () => { const o = []; const n = await page.locator('.countdown-timer').count(); for (let i = 0; i < n; i++) o.push(await page.locator('.countdown-timer').nth(i).ariaSnapshot()); return o; };
  const measure = () => page.evaluate(() => {
    const de = document.documentElement, vw = window.innerWidth;
    const roots = [...document.querySelectorAll('.countdown-timer')].map((root, i) => {
      const b = root.getBoundingClientRect();
      const els = [...root.querySelectorAll('*')].filter((e) => getComputedStyle(e).display !== 'none');
      const over = els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5); }).map((e) => `${e.className || e.tagName}:${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)}`);
      const clipped = els.filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && !/svg|path/i.test(e.tagName) && /(hidden|clip)/.test(getComputedStyle(e).overflowX)).map((e) => e.className || e.tagName);
      const vis = (s) => { const e = root.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), text: (e.textContent || '').trim().slice(0, 60) }; };
      const btn = root.querySelector('.countdown-timer__button');
      const lab = btn && (btn.querySelector('.text-link__label, .button__label') || btn);
      return { i, rootW: +b.width.toFixed(1), rootH: +b.height.toFixed(1), root_scrollW: root.scrollWidth, root_clientW: root.clientWidth, overflowing: over, clipped, heading: vis('.countdown-timer__heading'), button: vis('.countdown-timer__button'), toggle: vis('.countdown-timer__toggle'), clock: vis('.countdown-timer__clock'), units: [...root.querySelectorAll('.countdown-timer__unit')].map((u) => u.textContent), btnVisibleText: lab && lab.textContent.trim(), btnAriaLabel: btn && btn.getAttribute('aria-label') };
    });
    return { doc_scrollW: de.scrollWidth, doc_clientW: de.clientWidth, body_scrollW: document.body.scrollWidth, hscroll: de.scrollWidth > de.clientWidth, roots };
  });
  const orig = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer')].map((r) => ({ heading: r.querySelector('.countdown-timer__heading')?.textContent, label: (r.querySelector('.countdown-timer__button .text-link__label, .countdown-timer__button .button__label') || r.querySelector('.countdown-timer__button'))?.textContent.trim() })));
  out.orig = orig; await page.evaluate((x) => { window.__EXACT = x; }, EXACT); out.origUnits = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer')[0].querySelectorAll('.countdown-timer__unit')].map((e) => e.textContent));
  out.axBefore = await snap();

  for (const [w, h] of [[320, 568], [320, 256]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
    out.runs.push({ w, h, pass: 'baseline', ...(await measure()) });
    // pass A: 1.5x
    await page.evaluate(() => {
      const ext = (t) => { t = (t || '').trim(); const add = t.slice(0, Math.ceil(t.length / 2)); return t + ' ' + add; };
      document.querySelectorAll('.countdown-timer').forEach((r) => {
        const hd = r.querySelector('.countdown-timer__heading'); if (hd) hd.textContent = ext(hd.dataset.o || hd.textContent);
        const lab = r.querySelector('.countdown-timer__button .text-link__label, .countdown-timer__button .button__label'); if (lab) lab.textContent = ext(lab.textContent);
        r.querySelectorAll('.countdown-timer__unit').forEach((e) => { const t = e.textContent.trim(); e.dataset.o = t; e.textContent = window.__EXACT ? t + t.slice(0, Math.ceil(t.length / 2)) : ({days:'Tage',hrs:'Stunden',min:'Minuten',sec:'Sekunden'}[t] || t); });
      });
    });
    await page.waitForTimeout(200);
    const a = await measure(); out.runs.push({ w, h, pass: '1.5x', ...a });
    await page.screenshot({ path: `${outDir}/cd-longstr-1p5x-${w}x${h}.png`, fullPage: false });
    await page.locator('.countdown-timer').first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${outDir}/cd-longstr-1p5x-${w}x${h}-full.png`, fullPage: true });
    if (w === 320 && h === 568) out.axAfter1p5 = await snap();
    // pass B: 40-char heading no spaces
    await page.evaluate(() => document.querySelectorAll('.countdown-timer__heading').forEach((hd) => { hd.textContent = 'Supercalifragilisticexpialidocious40'.padEnd(40, 'x').slice(0, 40); }));
    await page.waitForTimeout(200);
    out.runs.push({ w, h, pass: '40ch-nospace', ...(await measure()) });
    await page.screenshot({ path: `${outDir}/cd-longstr-40ch-${w}x${h}-full.png`, fullPage: true });
    await page.reload({ waitUntil: 'load' }); await prep(); await page.evaluate((x) => { window.__EXACT = x; }, EXACT);
  }
  fs.writeFileSync(`${outDir}/countdown-longstr.json`, JSON.stringify(out, null, 1));
  console.log('ok');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
