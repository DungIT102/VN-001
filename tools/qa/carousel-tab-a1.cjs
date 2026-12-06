// AC-T03-A1 carousel: chuỗi Tab/Shift+Tab xuyên mỗi carousel-slider (không bẫy) + Tab tới link slide ẩn -> cuộn + chấm.
// Chạy từ tools/: STORE_PASSWORD=… node qa/carousel-tab-a1.cjs "/?view=qa-carousel" [chromium|webkit] [width]
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
(async () => {
  const [, , path = '/', browserName = 'chromium', w = '1440'] = process.argv;
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: +w, height: 900 } });
  const desc = () => page.evaluate(() => {
    const a = document.activeElement; const c = a.closest('carousel-slider');
    const cls = typeof a.className === 'string' ? a.className.split(' ')[0] : '';
    return a.tagName.toLowerCase() + '.' + cls + (a.getAttribute('aria-label') ? '[' + a.getAttribute('aria-label') + ']' : '') + (a.id ? '#' + a.id : '') + (a.tagName === 'A' ? '{' + a.textContent.trim().slice(0, 20) + '}' : '') + (c ? '' : ' (OUT)');
  });
  const count = await page.evaluate(() => document.querySelectorAll('carousel-slider').length);
  const res = {};
  for (let k = 0; k < count; k++) {
    const key = 'c' + k;
    const info = await page.evaluate((k) => {
      const el = document.querySelectorAll('carousel-slider')[k];
      el.setAttribute('data-qa', 'x' + k);
      const t = el.querySelector('.carousel__track');
      const a = document.createElement('button'); a.id = '__probe'; a.textContent = 'p'; el.before(a);
      const b = document.createElement('button'); b.id = '__probe2'; b.textContent = 'q'; el.after(b);
      el.scrollIntoView({ block: 'center' });
      return { id: el.id || (el.closest('[id]') || {}).id, snap: getComputedStyle(t).scrollSnapType, slides: el.querySelectorAll('.carousel__slide').length, pause: !!el.querySelector('.carousel__pause') };
    }, k);
    const r = (res[key] = { info });
    await page.evaluate(() => document.getElementById('__probe').focus());
    const fwd = [];
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const d = await desc(); fwd.push(d); if (d.includes('__probe2')) break; }
    const back = [];
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Shift+Tab'); const d = await desc(); back.push(d); if (d.includes('#__probe') && !d.includes('__probe2')) break; }
    r.fwd = fwd; r.back = back;
    r.slideFocus = [];
    for (let s = 1; s < Math.min(info.slides, 3); s++) {
      const q = (fn) => page.evaluate(fn, [k, s]);
      await page.evaluate((k) => { const t = document.querySelectorAll('carousel-slider')[k].querySelector('.carousel__track'); t.scrollTo({ left: 0, top: 0, behavior: 'instant' }); }, k);
      await page.waitForTimeout(500);
      const state = ([k, s]) => { const el = document.querySelectorAll('carousel-slider')[k]; const t = el.querySelector('.carousel__track'); const sl = el.querySelectorAll('.carousel__slide')[s]; const tr = t.getBoundingClientRect(), sr = sl.getBoundingClientRect(); return { l: Math.round(t.scrollLeft), t: Math.round(t.scrollTop), cur: [...el.querySelectorAll('.carousel__dot')].map((d) => d.getAttribute('aria-current') === 'true' ? 1 : 0).join(''), inView: sr.left >= tr.left - 2 && sr.right <= tr.right + 2 && sr.top >= tr.top - 2 && sr.bottom <= tr.bottom + 2 }; };
      const before = await q(state);
      await page.evaluate(() => document.getElementById('__probe').focus());
      let hit = null; const seq = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        const d = await desc(); seq.push(d);
        const h = await page.evaluate(([k, s]) => { const a = document.activeElement; const sl = a.closest('.carousel__slide'); return !!sl && a.tagName === 'A' && [...document.querySelectorAll('carousel-slider')[k].querySelectorAll('.carousel__slide')].indexOf(sl) === s; }, [k, s]);
        if (h) { hit = i + 1; break; }
        if (d.includes('__probe2')) break;
      }
      const t0 = Date.now(); let after = await q(state);
      for (let i = 0; i < 10 && !(after.inView && after.cur[s] === '1'); i++) { await page.waitForTimeout(100); after = await q(state); }
      r.slideFocus.push({ slide: s, tabsToLink: hit, ms: Date.now() - t0, before, after, seqTail: seq.slice(-3) });
    }
    await page.evaluate(() => { document.getElementById('__probe').remove(); document.getElementById('__probe2').remove(); });
  }
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  res.axe = axe.violations.map((v) => v.id + ':' + v.nodes.map((n) => n.target.join(' ')).join(' ; '));
  console.log(JSON.stringify(res));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
