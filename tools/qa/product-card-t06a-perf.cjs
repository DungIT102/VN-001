/**
 * product-card-t06a-perf.cjs — PRD-08 AC-T06-P1(b)(c)(d), AC-T06-P2, AC-T06a-P1 (vòng 2, markup T06a).
 * Pha tải (mỗi viewport runs lần, CPU xN, trace): phần tử LCP (thẻ/ảnh/loading/fetchpriority), thuộc tính loading+fetchpriority từng thẻ,
 * request ảnh tách: ảnh trong DOM vs ảnh slide 3..5 (URL lấy từ template.content, phải 0), request ngoài ảnh/JS, long task, CLS (+ chặn font).
 * Pha hover (1 lần mỗi viewport, không throttle): 4 thẻ đầu, số request ảnh mới sau hover 1 và hover 2, CLS trong cửa sổ hover.
 *   1440 dùng mouse.move; 375 dùng focus() trên link thẻ (focusin) vì không có hover.
 * Chạy từ tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239; node qa/product-card-t06a-perf.cjs <out.json> [runs=3] [cpu=4] ["/?view=qa-product-card"]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const [, , outFile = 'product-card-t06-perf-r2.json', runsArg = '3', cpuArg = '4', P = '/?view=qa-product-card'] = process.argv;
const VPS = [[375, 812, true], [1440, 900, false]];
const base = (u) => u.split('?')[0].split('/').pop();
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const INIT = () => {
  window.__m = { lt: [], ls: [], lcp: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lt.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput }); }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcpEl = e.element; window.__m.lcp.push({ t: Math.round(e.startTime), url: e.url, tag: e.element && e.element.tagName }); } }).observe({ type: 'largest-contentful-paint', buffered: true });
};
const DOMINFO = () => {
  const cards = [...document.querySelectorAll('.product-card')];
  const bases = (u) => (u || '').split('?')[0].split('/').pop();
  const srcsetBases = (s) => (s || '').split(',').map((x) => bases(x.trim().split(' ')[0])).filter(Boolean);
  const allImgs = [];
  const tpl = [];
  cards.forEach((c, ci) => {
    [...c.querySelectorAll('img')].forEach((i, ii) => allImgs.push({ ci, ii, loading: i.getAttribute('loading'), fp: i.getAttribute('fetchpriority'), bases: [bases(i.getAttribute('src')), ...srcsetBases(i.getAttribute('srcset'))].filter(Boolean) }));
    c.querySelectorAll('template').forEach((t, ti) => [...t.content.querySelectorAll('img')].forEach((i) => tpl.push({ ci, ti, bases: [bases(i.getAttribute('src')), ...srcsetBases(i.getAttribute('srcset'))].filter(Boolean) })));
  });
  let lcp = null;
  const el = window.__lcpEl;
  if (el) { const c = el.closest && el.closest('.product-card'); const ci = c ? cards.indexOf(c) : -1; lcp = { tag: el.tagName, ci, ii: c ? [...c.querySelectorAll('img')].indexOf(el) : -1, loading: el.getAttribute('loading'), fp: el.getAttribute('fetchpriority'), cls: String(el.className).slice(0, 60) }; }
  return { cards: cards.length, allImgs, tpl, lcp, slidesReady: cards.filter((c) => c.hasAttribute('data-slides-ready')).length, scripts: [...document.querySelectorAll('script[src]')].map((s) => bases(s.src)) };
};
(async () => {
  const result = {};
  for (const [w, h, mobile] of VPS) {
    const ctxOpt = mobile ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
    const runs = [];
    for (let r = 0; r < +runsArg * 2; r++) {
      const blockFont = r >= +runsArg;
      const { browser, context, page } = await openPreview({ path: P, viewport: { width: w, height: h }, contextOptions: ctxOpt });
      const R = { blockFont };
      try {
        await context.addInitScript(INIT);
        if (blockFont) await context.route(/\.(woff2?|ttf)(\?|$)/, (x) => x.abort());
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        const events = [];
        if (!blockFont) {
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpuArg });
          cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
          await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8', transferMode: 'ReportEvents' });
        }
        const reqs = [];
        page.on('request', (q) => reqs.push({ url: q.url(), type: q.resourceType() }));
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
        await page.waitForTimeout(2500);
        if (!blockFont) { const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res)); await cdp.send('Tracing.end'); await done; }
        const m = await page.evaluate(() => window.__m);
        const d = await page.evaluate(DOMINFO);
        const imgReqs = reqs.filter((q) => q.type === 'image' && /\/cdn\//.test(q.url)).map((q) => base(q.url));
        const reqSet = new Set(imgReqs);
        const domBases = new Set(d.allImgs.flatMap((i) => i.bases));
        const slide35 = d.tpl.filter((t) => t.bases.some((b) => !domBases.has(b)));
        const slide35Requested = d.tpl.filter((t) => t.bases.some((b) => reqSet.has(b) && !domBases.has(b))).map((t) => ({ ci: t.ci, ti: t.ti, bases: t.bases }));
        const nonImgJs = reqs.filter((q) => !/^(image|script|stylesheet|font|document)$/.test(q.type) || (q.type === 'document' && false)).map((q) => q.type + ' ' + q.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 90));
        const cardCount = {};
        const primaries = d.allImgs.filter((i) => i.ii === 0);
        Object.assign(R, {
          lcp: m.lcp, lcpLast: m.lcp[m.lcp.length - 1], lcpEl: d.lcp,
          cls: +m.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0).toFixed(5),
          cards: d.cards, scripts: d.scripts,
          primary: primaries.map((i) => `${i.ci + 1}:${i.loading}/${i.fp || '-'}`),
          imgRequestsTotal: imgReqs.length, imgRequestsUnique: reqSet.size, cdnImgReqs: imgReqs.length,
          tplImgs: d.tpl.length, tplDistinctNotInDom: slide35.length, slide35Requested,
          domImgs: d.allImgs.length, slidesReadyBeforeInteraction: d.slidesReady,
          nonImageNonJsRequests: nonImgJs, reqByType: reqs.reduce((a, q) => { a[q.type] = (a[q.type] || 0) + 1; return a; }, {}),
          cardJsReqs: reqs.filter((q) => q.type === 'script' && /product-card|carousel-slider/.test(q.url)).map((q) => base(q.url)),
        });
        if (!blockFont) {
          const rt = events.filter((e) => e.name === 'RunTask' && e.dur > 50000);
          R.tasksOver50 = rt.map((t) => {
            const kids = events.filter((e) => e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && e.dur > 3000 && e.name !== 'RunTask');
            const sum = {}; for (const k of kids) { const key = k.name + (k.args && k.args.data && k.args.data.url ? ' ' + base(k.args.data.url) : ''); sum[key] = Math.max(sum[key] || 0, Math.round(k.dur / 1000)); }
            return { ms: Math.round(t.dur / 1000), kids: sum };
          });
          R.tasksOver50Count = R.tasksOver50.length;
          R.tasksAttributedToCardJs = R.tasksOver50.filter((t) => Object.keys(t.kids).some((k) => /product-card\.js|carousel-slider\.js/.test(k))).length;
        }
      } catch (e) { R.fatal = String(e).slice(0, 300); }
      runs.push(R);
      await browser.close();
    }
    // pha hover
    const hover = { cards: [] };
    {
      const { browser, context, page } = await openPreview({ path: P, viewport: { width: w, height: h }, contextOptions: ctxOpt });
      try {
        await context.addInitScript(INIT);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        const reqs = [];
        page.on('request', (q) => { if (q.resourceType() === 'image' && /\/cdn\//.test(q.url())) reqs.push(base(q.url())); });
        await page.reload({ waitUntil: 'load' });
        await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); window.scrollTo(0, 0); });
        await page.waitForTimeout(2000);
        const d0 = await page.evaluate(DOMINFO);
        const domBases = new Set(d0.allImgs.flatMap((i) => i.bases));
        hover.slidesReadyBefore = d0.slidesReady;
        const clsTotal = () => page.evaluate(() => +window.__m.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0).toFixed(5));
        const cards = page.locator('.product-card');
        for (let i = 0; i < 4; i++) {
          const card = cards.nth(i);
          const info = { card: i + 1 };
          info.templates = await card.locator('template').count();
          const tplBases = new Set(d0.tpl.filter((t) => t.ci === i).flatMap((t) => t.bases).filter((b) => !domBases.has(b)));
          const act = async () => {
            await card.scrollIntoViewIfNeeded();
            const box = await card.boundingBox();
            if (mobile) { await page.evaluate((k) => { const c = document.querySelectorAll('.product-card')[k]; const a = c.querySelector('a[href]'); a.focus({ preventScroll: true }); }, i); }
            else { await page.mouse.move(2, 2); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3, { steps: 4 }); }
          };
          const away = async () => { if (mobile) await page.evaluate(() => document.activeElement && document.activeElement.blur()); else await page.mouse.move(2, 2, { steps: 3 }); await page.waitForTimeout(300); };
          const c0 = await clsTotal(); let n0 = reqs.length;
          await act(); await page.waitForTimeout(1500);
          const new1 = reqs.slice(n0);
          info.hover1NewImgReqs = new1.length; info.hover1New = new1; info.hover1FromTemplate = new1.filter((b) => tplBases.has(b)).length;
          info.slidesReadyAfter1 = await card.evaluate((c) => c.hasAttribute('data-slides-ready'));
          info.slideImgsInDomAfter1 = await card.locator('.carousel__slide img').count();
          const c1 = await clsTotal();
          await away(); n0 = reqs.length;
          await act(); await page.waitForTimeout(1200);
          info.hover2NewImgReqs = reqs.length - n0;
          const c2 = await clsTotal();
          info.clsDeltaHover1 = +(c1 - c0).toFixed(5); info.clsDeltaHover2 = +(c2 - c1).toFixed(5);
          await away();
          hover.cards.push(info);
        }
      } catch (e) { hover.fatal = String(e).slice(0, 300); }
      await browser.close();
    }
    const norm = runs.filter((x) => !x.blockFont), blk = runs.filter((x) => x.blockFont);
    result[w] = { runs, hover, summary: {
      lcpMsMedian: med(norm.map((x) => x.lcpLast && x.lcpLast.t)), lcpMsAll: norm.map((x) => x.lcpLast && x.lcpLast.t),
      lcpElAll: norm.map((x) => x.lcpEl && `${x.lcpEl.tag} card${x.lcpEl.ci + 1} img${x.lcpEl.ii + 1} ${x.lcpEl.loading}/${x.lcpEl.fp || '-'}`),
      clsNormalAll: norm.map((x) => x.cls), clsBlockFontAll: blk.map((x) => x.cls),
      tasksOver50All: norm.map((x) => x.tasksOver50Count), tasksAttributedToCardJsAll: norm.map((x) => x.tasksAttributedToCardJs),
      slide35RequestedAll: runs.map((x) => (x.slide35Requested || []).length), imgRequestsTotalAll: runs.map((x) => x.imgRequestsTotal),
    } };
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { summary: v.summary, primary: v.runs[0].primary, tpl: v.runs[0].tplImgs, tplNotInDom: v.runs[0].tplDistinctNotInDom, nonImgJs: v.runs[0].nonImageNonJsRequests, reqByType: v.runs[0].reqByType, jsReqs: v.runs[0].cardJsReqs, cards: v.runs[0].cards, slidesReady: v.runs[0].slidesReadyBeforeInteraction, fatal: v.runs.map((x) => x.fatal).filter(Boolean), hover: v.hover }])), null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
