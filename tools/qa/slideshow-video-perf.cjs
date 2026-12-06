/**
 * slideshow-video-perf.cjs — PRD-11 AC-T03-P1: mp4 khong tai truoc khi slide video hien; slide 1 video:
 * LCP = poster (img), mp4 bat dau SAU responseEnd cua poster; long task do slide-video.js.
 * Chay tu thu muc tools/ (Chromium):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-video-perf.cjs <out.json> [runs=5] [cpu=4] [default|realposter|nojs] [skipA]
 * Phan A: ?view=qa-slideshow (slide 4 video): 0 mp4 cho toi khi bam dot 4.
 * Phan B: ?view=qa-slideshow-video-1 (slide 1 video) x (mobile 375 4G cham / desktop 1440 4G nhanh) x runs:
 *   LCP (element, url, time), poster responseEnd vs mp4 startTime (Resource Timing), long task + giao cat voi
 *   cac loi goi connectedCallback/sync cua slide-video.js (page.route boc ham bang performance.now, khong sua nguon).
 */
const fs = require('fs');
const { openPreview, QA_BASE, STORE } = require('./preview.cjs');
const [outFile, runsArg = '5', cpuArg = '4', cond = 'default', skipA = ''] = process.argv.slice(2);
// cond: default | realposter (poster thumbnail thay bang anh that, entropy cao, qua page.route) | nojs (chan slide-video.js: baseline long task)
const RUNS = +runsArg, CPU = +cpuArg;
const results = { A: {}, B: [] };
const HIDE = '#PBarNextFrameWrapper,[id*=cookie],[class*=cookie-banner],[id*=shopify-pc]{display:none!important}';
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

const INIT = () => {
  localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10));
  window.__lcp = []; window.__lt = []; window.__sv = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push({
    t: e.startTime, size: e.size, tag: e.element && e.element.tagName, cls: e.element && e.element.className && String(e.element.className),
    url: e.url, inSlideVideo: !!(e.element && e.element.closest && e.element.closest('slide-video')),
  }))).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push({ s: e.startTime, d: e.duration, attr: (e.attribution || []).map((a) => a.containerType + ':' + (a.containerName || a.containerSrc || '')) })))
    .observe({ type: 'longtask', buffered: true });
};
const PRE = 'window.__svStart=performance.now();';
const POST = ';window.__svEnd=performance.now();';
const WRAP = `
;(()=>{const C=customElements.get('slide-video');if(!C)return;
 for(const k of ['connectedCallback','sync','disconnectedCallback','handleEvent']){const o=C.prototype[k];if(!o)continue;
  C.prototype[k]=function(...a){const s=performance.now();try{return o.apply(this,a)}finally{(window.__sv=window.__sv||[]).push({k,s,e:performance.now()})}}}
})();`;

async function mk(view, viewport, ctxOpts, net) {
  const o = await openPreview({ path: '/?view=blank-none', browserName: 'chromium', viewport, contextOptions: ctxOpts });
  const { context, page, browser } = o;
  await context.addInitScript(INIT);
  await context.route(/slide-video\.js/, async (route) => {
    const r = await route.fetch();
    if (cond === 'nojs') return route.abort();
    const body = PRE + (await r.text()) + WRAP + POST;
    await route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-length': String(Buffer.byteLength(body)) } });
  });
  const cdp = await context.newCDPSession(page);
  if (net) await cdp.send('Network.emulateNetworkConditions', net);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  return { ...o, cdp, view };
}

async function partA() {
  const o = await mk('qa-slideshow', { width: 1440, height: 900 }, {}, null);
  const { page } = o;
  const reqs = [];
  page.on('request', (r) => { if (/\.mp4/.test(r.url())) reqs.push({ t: Date.now(), u: r.url().split('?')[0].split('/').pop() }); });
  const base = QA_BASE ? STORE : STORE;
  await page.goto(`${base}/?view=qa-slideshow${QA_BASE ? '' : '&preview_theme_id=' + process.env.PREVIEW_THEME_ID}`, { waitUntil: 'load' });
  await page.addStyleTag({ content: HIDE });
  await page.waitForTimeout(4000);
  const before = reqs.length;
  const info = await page.evaluate(() => ({
    slides: document.querySelectorAll('.carousel__slide').length,
    videos: document.querySelectorAll('slide-video video').length,
    preload: [...document.querySelectorAll('slide-video video')].map((v) => v.preload),
    paused: [...document.querySelectorAll('slide-video video')].map((v) => v.paused),
    resMp4: performance.getEntriesByType('resource').filter((e) => /\.mp4/.test(e.name)).length,
    autoplayPaused: document.querySelector('carousel-slider')?.hasAttribute('data-paused'),
  }));
  // lướt qua slide 1..3 bằng dot (không phải 4)
  for (const n of [1, 2]) { await page.locator('carousel-slider .carousel__dot').nth(n).click().catch(() => {}); await page.waitForTimeout(900); }
  const midMp4 = reqs.length;
  const t0 = Date.now();
  await page.locator('carousel-slider .carousel__dot').nth(3).click();
  await page.waitForTimeout(3500);
  results.A = { info, mp4BeforeDot4_idle4s: before, mp4AfterDots2_3: midMp4, mp4AfterDot4: reqs.length, firstMp4MsAfterClick: reqs[0] ? reqs[0].t - t0 : null, files: reqs.map((r) => r.u) };
  console.log('A', JSON.stringify(results.A));
  await o.browser.close();
}

async function runB(label, viewport, ctxOpts, net) {
  const o = await mk('qa-slideshow-video-1', viewport, ctxOpts, net);
  const { page } = o;
  const ev = { poster: null, mp4: [] };
  page.on('requestfinished', (rq) => { if (/thumbnail\.0000000000\.jpg/.test(rq.url()) && !ev.poster) ev.poster = Date.now(); });
  page.on('request', (rq) => { if (/\.mp4/.test(rq.url())) ev.mp4.push(Date.now()); });
  if (cond === 'realposter' && global.__realPoster) await o.context.route(/thumbnail\.0000000000\.jpg/, (route) => route.fulfill({ status: 200, contentType: 'image/jpeg', body: global.__realPoster }));
  const t0 = Date.now();
  const url = `${QA_BASE || STORE}/?view=qa-slideshow-video-1${QA_BASE ? '' : '&preview_theme_id=' + process.env.PREVIEW_THEME_ID}`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(4500);
  const d = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource');
    const lcpAll = window.__lcp;
    const last = lcpAll[lcpAll.length - 1];
    const img = document.querySelector('.carousel__slide .slide__image');
    const imgUrl = img && (img.currentSrc || img.src);
    const poster = res.find((e) => imgUrl && e.name === imgUrl) || res.find((e) => e.initiatorType === 'img' && /cdn\.shopify/.test(e.name));
    const mp4 = res.filter((e) => /\.mp4/.test(e.name)).map((e) => ({ n: e.name.split('?')[0].split('/').pop(), start: e.startTime, reqStart: e.requestStart, rEnd: e.responseEnd, size: e.transferSize }));
    const nav = performance.getEntriesByType('navigation')[0];
    const js = res.filter((e) => /slide-video\.js/.test(e.name)).map((e) => ({ start: e.startTime, rEnd: e.responseEnd }));
    const v = document.querySelector('slide-video video');
    return {
      lcp: last, lcpCount: lcpAll.length,
      imgAttrs: img && { loading: img.loading, fetchpriority: img.getAttribute('fetchpriority'), currentSrc: imgUrl, w: img.naturalWidth, rendW: img.clientWidth },
      poster: poster && { start: poster.startTime, rEnd: poster.responseEnd, size: poster.transferSize, name: poster.name.split('?')[0].split('/').slice(-1)[0] },
      mp4, js, svStart: window.__svStart, svEnd: window.__svEnd, lt: window.__lt, sv: window.__sv, ttfb: nav.responseStart,
      video: v && { paused: v.paused, rs: v.readyState, preload: v.preload, hasPosterAttr: v.hasAttribute('poster') },
    };
  });
  const svMax = d.sv.reduce((m, c) => Math.max(m, c.e - c.s), 0);
  const ltOverlap = d.lt.filter((l) => d.sv.some((c) => c.s < l.s + l.d && c.e > l.s));
  const ltOverlapJs = d.lt.filter((l) => d.js.some((j) => j.rEnd >= l.s - 5 && j.rEnd <= l.s + l.d + 5)); // heuristic
  const r = { label, cond, evPosterMs: ev.poster && ev.poster - t0, evMp4Ms: ev.mp4.map((t) => t - t0), evGapMs: ev.poster && ev.mp4[0] ? ev.mp4[0] - ev.poster : null, svScriptMs: d.svEnd - d.svStart, ...d, svMaxMs: +svMax.toFixed(1), svCalls: d.sv.length, ltCount: d.lt.length, ltOver50: d.lt.filter((l) => l.d > 50).length, ltOverlapSv: ltOverlap, ltOverlapJsLoad: ltOverlapJs.length };
  r.mp4AfterPoster = d.poster && d.mp4[0] ? d.mp4[0].start >= d.poster.rEnd : null;
  r.gapMs = d.poster && d.mp4[0] ? +(d.mp4[0].start - d.poster.rEnd).toFixed(0) : null;
  await o.browser.close();
  return r;
}

(async () => {
  if (!skipA) await partA();
  if (cond === 'realposter') {
    const o = await openPreview({ path: '/?view=qa-slideshow', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
    const u = await o.page.evaluate(() => { const i = document.querySelector('.slide__image'); return i && i.currentSrc; });
    const resp = await o.context.request.get(u.replace(/width=\d+/, 'width=1500'));
    global.__realPoster = await resp.body();
    console.log('realPoster', u, global.__realPoster.length);
    await o.browser.close();
  }
  const confs = [
    ['mobile375', { width: 375, height: 667 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'no-preference' },
      { offline: false, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8, latency: 150 }],
    ['desktop1440', { width: 1440, height: 900 }, { reducedMotion: 'no-preference' },
      { offline: false, downloadThroughput: 10 * 1024 * 1024 / 8, uploadThroughput: 5 * 1024 * 1024 / 8, latency: 40 }],
  ];
  for (const [label, vp, co, net] of confs) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const r = await runB(label, vp, co, net);
      runs.push(r);
      console.log(label, i, JSON.stringify({ evPosterMs: r.evPosterMs, evMp4Ms: r.evMp4Ms, evGapMs: r.evGapMs, svScriptMs: r.svScriptMs, lcp: r.lcp, poster: r.poster, mp4: r.mp4.map((m) => [m.n, +m.start.toFixed(0)]), gap: r.gapMs, svMax: r.svMaxMs, lt: r.lt.map((l) => [+l.s.toFixed(0), +l.d.toFixed(0)]), imgAttrs: r.imgAttrs, video: r.video }));
    }
    results.B.push({ label, cpu: CPU, runs });
    console.log(label, 'MEDIAN lcp', median(runs.map((r) => r.lcp.t)), 'gap', median(runs.map((r) => r.gapMs)), 'svMax', median(runs.map((r) => r.svMaxMs)), 'maxLT', Math.max(...runs.flatMap((r) => r.lt.map((l) => l.d)), 0));
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
