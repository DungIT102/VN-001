/**
 * product-card-refine-perf.cjs — mốc B0/T06 PRD-08d: như product-card-t06-perf.cjs, thêm đếm request script/stylesheet theo tên (jsAll, cssAll) và status trang/URL cuối.
 * Chạy từ tools/: MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-refine-perf.cjs <out.json> [runs=3] [cpu=4] ["/collections/all"]
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const [, , outFile = 'product-card-t06-perf.json', runsArg = '3', cpuArg = '4', P = '/?view=qa-product-card'] = process.argv;
const VPS = [[375, 812, true], [1440, 900, false]];
const base = (u) => u.split('?')[0].split('/').pop();
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
(async () => {
  const result = {};
  for (const [w, h, mobile] of VPS) {
    const runs = [];
    for (let r = 0; r < +runsArg * 2; r++) {
      const blockFont = r >= +runsArg; // nửa sau: chặn font, không throttle, chỉ CLS
      const { browser, context, page } = await openPreview({ path: P, viewport: { width: w, height: h }, contextOptions: mobile ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {} });
      const R = { blockFont };
      try {
        await context.addInitScript(() => {
          window.__m = { lt: [], ls: [], lcp: [] };
          new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lt.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true });
          new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => String((s.node && (s.node.className || s.node.nodeName)) || '?').slice(0, 60)) }); }).observe({ type: 'layout-shift', buffered: true });
          new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp.push({ t: Math.round(e.startTime), url: e.url, size: e.size, tag: e.element && e.element.tagName, cls: e.element && String(e.element.className).slice(0, 80), loading: e.element && e.element.getAttribute && e.element.getAttribute('loading'), fp: e.element && e.element.getAttribute && e.element.getAttribute('fetchpriority'), cur: e.element && e.element.currentSrc, card: !!(e.element && e.element.closest && e.element.closest('.product-card')) }); }).observe({ type: 'largest-contentful-paint', buffered: true });
        });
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
        page.on('request', (q) => reqs.push({ url: q.url(), type: q.resourceType(), t: Date.now() }));
        const resp = await page.reload({ waitUntil: 'load' }); R.status = resp && resp.status(); R.finalUrl = page.url();
        await page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
        await page.waitForTimeout(2500);
        if (!blockFont) { const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res)); await cdp.send('Tracing.end'); await done; }
        const m = await page.evaluate(() => window.__m);
        const dom = await page.evaluate(() => {
          const cards = [...document.querySelectorAll('.product-card')];
          return {
            cards: cards.length,
            imgs: cards.map((c, ci) => [...c.querySelectorAll('img')].map((i, ii) => ({ ci, ii, loading: i.getAttribute('loading'), fp: i.getAttribute('fetchpriority'), src: (i.currentSrc || i.src || '').split('?')[0].split('/').pop(), srcAttr: (i.getAttribute('src') || '').split('?')[0].split('/').pop(), complete: i.complete && i.naturalWidth > 0, nw: i.naturalWidth, cw: Math.round(i.getBoundingClientRect().width), w: i.getAttribute('width'), h: i.getAttribute('height'), sizes: i.getAttribute('sizes'), inCarousel: !!i.closest('carousel-slider') }))).flat(),
            scripts: [...document.querySelectorAll('script[src]')].map((s) => ({ src: s.src.split('?')[0].split('/').pop(), defer: s.defer, type: s.type })),
          };
        });
        const reqSummary = {};
        for (const q of reqs) reqSummary[q.type] = (reqSummary[q.type] || 0) + 1;
        const xhr = reqs.filter((q) => /^(fetch|xhr)$/.test(q.type)).map((q) => q.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 100));
        const cdnImgs = reqs.filter((q) => q.type === 'image' && /\/cdn\//.test(q.url)).map((q) => base(q.url));
        const cdnSet = new Set(cdnImgs);
        const secondary = dom.imgs.filter((i) => i.ii > 0);
        const secondaryRequested = secondary.filter((i) => cdnSet.has(i.src) || cdnSet.has(i.srcAttr));
        const firstCardPrimary = dom.imgs.find((i) => i.ci === 0 && i.ii === 0);
        const jsReqs = reqs.filter((q) => q.type === 'script' && /product-card|carousel-slider/.test(q.url)).map((q) => base(q.url));
        R.jsAll = reqs.filter((q) => q.type === 'script').map((q) => q.url.replace(/^https?:\/\//, '').replace(/\?.*/, '').slice(0, 90)); R.cssAll = reqs.filter((q) => q.type === 'stylesheet').map((q) => q.url.replace(/^https?:\/\//, '').replace(/\?.*/, '').slice(0, 90));
        Object.assign(R, {
          lcp: m.lcp, lcpLast: m.lcp[m.lcp.length - 1], cls: +m.ls.filter((x) => !x.input).reduce((a, x) => a + x.v, 0).toFixed(5), lsEntries: m.ls.filter((x) => !x.input), longtaskApi: m.lt,
          reqSummary, fetchXhr: xhr, jsReqs, scripts: dom.scripts, cards: dom.cards, firstCardPrimary,
          secondaryImgs: secondary.length, secondaryRequestedBeforeInteraction: secondaryRequested.map((i) => ({ ci: i.ci, ii: i.ii, src: i.src })),
          primaryImgsLoading: dom.imgs.filter((i) => i.ii === 0).map((i) => ({ ci: i.ci, loading: i.loading, fp: i.fp, cw: i.cw, nw: i.nw, sizes: i.sizes, w: i.w, h: i.h, src: i.src, complete: i.complete })),
          imgCountByAttr: { eagerFetchHigh: dom.imgs.filter((i) => i.loading === 'eager' && i.fp === 'high').length, eager: dom.imgs.filter((i) => i.loading === 'eager').length, high: dom.imgs.filter((i) => i.fp === 'high').length },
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
          // sự kiện script của 2 file này (bất kỳ độ dài)
          R.cardJsEvents = events.filter((e) => e.args && e.args.data && /product-card\.js|carousel-slider\.js/.test(e.args.data.url || '') && e.dur).map((e) => ({ n: e.name, f: base(e.args.data.url), ms: +(e.dur / 1000).toFixed(1) })).filter((e) => e.ms >= 1);
        }
      } catch (e) { R.fatal = String(e).slice(0, 300); }
      runs.push(R);
      await browser.close();
    }
    const norm = runs.filter((x) => !x.blockFont), blk = runs.filter((x) => x.blockFont);
    result[w] = {
      runs,
      summary: {
        lcpMsMedian: med(norm.map((x) => x.lcpLast && x.lcpLast.t)), lcpMsAll: norm.map((x) => x.lcpLast && x.lcpLast.t),
        clsNormalAll: norm.map((x) => x.cls), clsBlockFontAll: blk.map((x) => x.cls),
        tasksOver50All: norm.map((x) => x.tasksOver50Count), tasksAttributedToCardJsAll: norm.map((x) => x.tasksAttributedToCardJs),
      },
    };
  }
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, { summary: v.summary, run0: { lcp: v.runs[0].lcpLast, fetchXhr: v.runs[0].fetchXhr, jsReqs: v.runs[0].jsReqs, reqSummary: v.runs[0].reqSummary, secondary: v.runs[0].secondaryImgs, secondaryRequested: v.runs[0].secondaryRequestedBeforeInteraction, first: v.runs[0].firstCardPrimary, imgCount: v.runs[0].imgCountByAttr, cards: v.runs[0].cards, fatal: v.runs.map((x) => x.fatal).filter(Boolean) } }])), null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
