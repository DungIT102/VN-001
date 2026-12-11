/**
 * pch-t03-perf.cjs — AC-T03-P2 (product-card-hover Task.03): ảnh vùng hover 2..n chỉ nạp khi chuột thật vào thẻ.
 * Chạy (từ tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/pch-t03-perf.cjs [/collections/all] [out.json]
 * Vế 1: 375+1440 load+2 s, không tương tác -> 0 ảnh 2..n. Vế 2: Tab qua 6 thẻ -> 0. Vế 3: hover chuột thật 1 thẻ <= n-1, hover lại 0.
 * Vế 4: 375 cảm ứng (tap, chặn điều hướng) -> 0. Vế 5: CPU x4 1440, hover 6 thẻ, longtask > 50 ms trùng hover.
 * "Ảnh 2..n" = tên file ảnh nằm trong <template> của .product-card__zone-image (lấy trước từ DOM) mà không xuất hiện ngoài template.
 */
const pv = require('./preview.cjs');
const fs = require('fs');
const path = process.argv[2] || '/collections/all';
const out = process.argv[3] || null;
const file = (u) => u.split('?')[0].split('/').pop();

async function setup(vp, ctxOpts, throttle) {
  const { browser, context, page } = await pv.openPreview({ path, viewport: vp, contextOptions: ctxOpts || {} });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const reqs = [];
  let t0 = Date.now();
  page.on('request', (r) => { if (/\/cdn\/shop\//.test(r.url()) && r.resourceType() === 'image') reqs.push({ file: file(r.url()), t: Date.now() - t0 }); });
  await page.addInitScript(() => {
    window.__lt = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push({ s: Math.round(e.startTime), d: Math.round(e.duration), a: (e.attribution || []).map((x) => x.containerType + ':' + (x.containerSrc || x.name)) }))).observe({ type: 'longtask', buffered: true });
  });
  if (throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  t0 = Date.now();
  await pv.safeGoto(page, (pv.QA_BASE || pv.STORE) + path, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  const info = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-product-card]')];
    const tmplFiles = []; const perCard = [];
    cards.forEach((c, i) => {
      const f = [...c.querySelectorAll('.product-card__zone-image > template')].flatMap((t) => [...t.content.querySelectorAll('img')].map((im) => (im.currentSrc || im.src || (im.srcset || '').split(' ')[0]).split('?')[0].split('/').pop()));
      perCard.push({ i, templates: f.length, zones: c.querySelectorAll('.product-card__zone').length, files: f });
      tmplFiles.push(...f);
    });
    const live = [...document.querySelectorAll('[data-product-card] img')].map((im) => (im.currentSrc || im.src).split('?')[0].split('/').pop());
    return { cards: cards.length, perCard, tmplFiles, live };
  });
  const set = new Set(info.tmplFiles);
  const inSet = (r) => set.has(r.file);
  return { browser, page, cdp, reqs, info, inSet, mark: () => reqs.length };
}

(async () => {
  const res = { path, date: new Date().toISOString(), runs: {} };
  // Vế 1 + 2
  for (const vp of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
    const s = await setup(vp);
    const key = vp.width + 'x' + vp.height;
    const loadReqs = s.reqs.slice();
    const r = { cards: s.info.cards, cardsWithTemplates: s.info.perCard.filter((c) => c.templates).length, templateFiles: s.info.tmplFiles.length, loadImageReqs: loadReqs.length, loadReqs2n: loadReqs.filter(s.inSet).map((x) => x.file), liveImgsOverlapTemplate: s.info.live.filter((f) => new Set(s.info.tmplFiles).has(f)).length };
    if (vp.width === 1440) {
      const before = s.mark();
      // Tab đến khi focus ra khỏi thẻ thứ 6 (tối đa 120 phím)
      let seen = new Set(); let tabs = 0;
      for (; tabs < 120; tabs++) {
        await s.page.keyboard.press('Tab');
        const idx = await s.page.evaluate(() => { const c = document.activeElement && document.activeElement.closest('[data-product-card]'); return c ? [...document.querySelectorAll('[data-product-card]')].indexOf(c) : -1; });
        if (idx >= 0) seen.add(idx);
        if (seen.size >= 7) break;
      }
      await s.page.waitForTimeout(1200);
      r.tab = { tabs, cardsFocused: [...seen], newImageReqs: s.reqs.slice(before).length, newReqs2n: s.reqs.slice(before).filter(s.inSet).map((x) => x.file) };
      // Vế 3
      const target = s.info.perCard.filter((c) => c.templates > 0).sort((a, b) => b.templates - a.templates)[0] || s.info.perCard[0];
      await s.page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].scrollIntoView({ block: 'center' }), target.i);
      await s.page.mouse.move(5, 5);
      await s.page.waitForTimeout(800);
      const box = await s.page.evaluate((i) => { const b = document.querySelectorAll('[data-product-card]')[i].getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, target.i);
      const b2 = s.mark();
      await s.page.mouse.move(box.x + box.w / 2, box.y + box.h / 3, { steps: 6 });
      await s.page.waitForTimeout(2000);
      const first = s.reqs.slice(b2);
      const ready = await s.page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].hasAttribute('data-slides-ready'), target.i);
      const b3 = s.mark();
      await s.page.mouse.move(5, 5, { steps: 4 });
      await s.page.waitForTimeout(500);
      await s.page.mouse.move(box.x + box.w / 2, box.y + box.h / 2, { steps: 6 });
      await s.page.waitForTimeout(1500);
      r.hover = { card: target.i, zones: target.zones, templates: target.templates, n_minus_1_budget: target.templates, slidesReady: ready, firstHoverImageReqs: first.length, firstHoverFiles: first.map((x) => x.file), rehoverNewReqs: s.reqs.slice(b3).length };
    }
    res.runs[key] = r;
    await s.browser.close();
  }
  // Vế 4: 375 cảm ứng
  {
    const s = await setup({ width: 375, height: 812 }, { hasTouch: true, isMobile: true });
    await s.page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault(), true));
    const before = s.mark();
    const taps = [];
    for (const i of [0, 1, 2]) {
      await s.page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].scrollIntoView({ block: 'center' }), i);
      await s.page.waitForTimeout(500);
      const box = await s.page.evaluate((k) => { const b = document.querySelectorAll('[data-product-card]')[k].getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, i);
      await s.page.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 3);
      await s.page.waitForTimeout(800);
      taps.push(await s.page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].hasAttribute('data-slides-ready'), i));
    }
    await s.page.waitForTimeout(1200);
    res.runs.touch375 = { tapped: 3, slidesReadyFlags: taps, newImageReqs: s.reqs.slice(before).length, newReqs2n: s.reqs.slice(before).filter(s.inSet).map((x) => x.file) };
    await s.browser.close();
  }
  // Vế 5: CPU x4
  {
    const s = await setup({ width: 1440, height: 900 }, {}, 4);
    const marks = [];
    for (let i = 0; i < 6; i++) {
      await s.page.evaluate((k) => document.querySelectorAll('[data-product-card]')[k].scrollIntoView({ block: 'center' }), i);
      await s.page.mouse.move(5, 5);
      await s.page.waitForTimeout(700);
      const box = await s.page.evaluate((k) => { const b = document.querySelectorAll('[data-product-card]')[k].getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, i);
      const t = await s.page.evaluate(() => Math.round(performance.now()));
      await s.page.mouse.move(box.x + box.w / 2, box.y + box.h / 3, { steps: 4 });
      const t2 = await s.page.evaluate(() => Math.round(performance.now()));
      await s.page.waitForTimeout(1200);
      marks.push({ card: i, hoverStart: t, hoverEnd: t2 });
    }
    const lt = await s.page.evaluate(() => window.__lt);
    const inHover = lt.filter((e) => marks.some((m) => e.s + e.d >= m.hoverStart && e.s <= m.hoverEnd + 1200));
    res.runs.cpu4x = { hovers: marks, longtasksAll: lt, longtasksNearHover: inHover, over50NearHover: inHover.filter((e) => e.d > 50).length, reqsAfter: s.reqs.length };
    await s.browser.close();
  }
  const j = JSON.stringify(res, null, 1);
  if (out) fs.writeFileSync(out, j);
  console.log(j);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
