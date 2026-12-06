/**
 * search-drawer-t06-p2.cjs - PRD-09 AC-T06-P2 (+ chan doan header dich khi mo overlay-dialog).
 * Mode p2  : CPU xN, N lan (reload moi lan): (1) anh Featured (img trong #SearchDrawer-Empty) KHONG co request truoc khi mo,
 *            (2) long task + event timing (click) khi mo, (3) go "a" (suggest gia lap bang page.route tu real.html) -> long task khi ap ket qua.
 * Mode diag: khong throttle; mo/dong x3 drawer search va cart: clientWidth/innerWidth, html overflow/scrollbar-gutter, rect header,
 *            layout-shift (hadRecentInput + sources + rect truoc/sau).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t06-p2.cjs <p2|diag> <real.html> <out.json> [runs=5] [cpu=4]
 */
const fs = require('fs');
const { openPreview } = require(__dirname + '/preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , mode = 'p2', realFile, outFile, runsArg = '5', cpuArg = '4'] = process.argv;
const html = fs.readFileSync(realFile, 'utf8').replace(/^\d+\n/, '');
const INIT = () => {
  window.__lt = []; window.__ev = []; window.__ls = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ start: +e.startTime.toFixed(1), dur: +e.duration.toFixed(1) }); }).observe({ type: 'longtask', buffered: true });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ev.push({ n: e.name, start: +e.startTime.toFixed(1), dur: e.duration, proc: +(e.processingEnd - e.processingStart).toFixed(1) }); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch {}
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).join('.') : '') : null);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: +e.startTime.toFixed(0), v: +e.value.toFixed(5), input: e.hadRecentInput, src: (e.sources || []).map((s) => ({ n: d(s.node), prev: s.previousRect && [s.previousRect.x, s.previousRect.y, s.previousRect.width, s.previousRect.height].map(Math.round), cur: s.currentRect && [s.currentRect.x, s.currentRect.y, s.currentRect.width, s.currentRect.height].map(Math.round) })) }); }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const out = { mode, runs: [] };
  const { browser, context, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  try {
    await page.addInitScript(INIT);
    await page.route(/search\/suggest/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: html }));
    if (mode === 'p2') {
      const cdp = await context.newCDPSession(page);
      for (let r = 0; r < +runsArg; r++) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const reqs = [];
        const onReq = (rq) => reqs.push({ t: Date.now(), url: rq.url(), type: rq.resourceType() });
        page.on('request', onReq);
        await page.goto(page.url().split('#')[0], { waitUntil: 'load' }); await sleep(2000);
        const injected = await page.evaluate(({ html, r }) => { const e = document.querySelector('#SearchDrawer-Empty'); const had = e.querySelectorAll('img').length; if (had) return { had, injected: 0 }; const cards = (html.match(/<li class="search-result-card">[\s\S]*?<\/li>/g) || []).slice(0, 4).map((c) => c.replace(/(width=\d+)/g, '$1&amp;fz=' + r)); const g = document.createElement('div'); g.className = 'search-drawer__group'; g.innerHTML = '<ul class="search-drawer__grid" role="list">' + cards.join('') + '</ul>'; e.appendChild(g); return { had, injected: cards.length }; }, { html, r });
        await sleep(1500);
        const featured = await page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Empty img')].map((i) => ({ src: i.currentSrc || i.src, raw: i.getAttribute('src'), loading: i.loading, complete: i.complete, nat: i.naturalWidth })));
        const keyOf = (u) => (u.split('?')[0].split('/').pop());
        const keys = featured.map((f) => keyOf(f.raw || f.src));
        const before = reqs.filter((q) => q.type === 'image' && keys.some((k) => k && q.url.includes(k))).map((q) => q.url);
        const nBefore = reqs.length;
        await page.evaluate(() => { window.__lt.length = 0; window.__ev.length = 0; });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpuArg });
        const t0 = reqs.length;
        await page.locator('[data-search-drawer-trigger]').first().click();
        await page.locator('#SearchDrawer-Input').waitFor({ state: 'visible' }); await sleep(1500);
        const openLT = await page.evaluate(() => ({ lt: window.__lt.slice(), ev: window.__ev.slice() }));
        const afterOpen = reqs.slice(t0).filter((q) => q.type === 'image' && keys.some((k) => k && q.url.includes(k))).map((q) => q.url);
        const modReq = reqs.slice(t0).filter((q) => /search-drawer-results\.js/.test(q.url)).length;
        await page.evaluate(() => { window.__lt.length = 0; window.__ev.length = 0; window.__t = {}; const of = window.fetch; window.fetch = async function (...a) { const x = await of.apply(this, a); if (/search\/suggest/.test(String(a[0]))) window.__t.resp = performance.now(); return x; }; const el = document.querySelector('#SearchDrawer-Results'); new MutationObserver(() => { window.__t.last = performance.now(); }).observe(el, { childList: true, subtree: true, attributes: true }); });
        await page.locator('#SearchDrawer-Input').pressSequentially('a', { delay: 20 }); await sleep(2000);
        const typeLT = await page.evaluate(() => ({ lt: window.__lt.slice(), ev: window.__ev.slice(), t: window.__t, cards: document.querySelectorAll('#SearchDrawer-Results .search-result-card').length }));
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        page.off('request', onReq);
        out.runs.push({ run: r + 1, injected, featuredImgs: featured.length, featuredLoading: featured.map((f) => f.loading), imgReqBeforeOpen: before.length, imgReqBeforeOpenUrls: before, totalReqBeforeOpen: nBefore, imgReqAfterOpen: afterOpen.length, moduleRequestsOnOpen: modReq,
          open: { longtasks: openLT.lt.map((x) => x.dur), maxLongtask: Math.max(0, ...openLT.lt.map((x) => x.dur)), events: openLT.ev },
          type: { longtasks: typeLT.lt.map((x) => x.dur), maxLongtask: Math.max(0, ...typeLT.lt.map((x) => x.dur)), events: typeLT.ev, cards: typeLT.cards, respToDomMs: typeLT.t.resp && typeLT.t.last ? +(typeLT.t.last - typeLT.t.resp).toFixed(1) : null } });
      }
      const mx = (f) => Math.max(...out.runs.map(f));
      out.summary = { cpu: +cpuArg, maxOpenLongtask: mx((r) => r.open.maxLongtask), maxTypeLongtask: mx((r) => r.type.maxLongtask), maxEventDur: mx((r) => Math.max(0, ...r.open.events.concat(r.type.events).map((e) => e.dur))), imgReqBeforeOpenMax: mx((r) => r.imgReqBeforeOpen), imgReqAfterOpen: out.runs.map((r) => r.imgReqAfterOpen) };
    } else {
      const state = () => page.evaluate(() => { const h = document.querySelector('.header, header'); const hr = h && h.getBoundingClientRect(); const icons = document.querySelector('.site-header__icons'); const ir = icons && icons.getBoundingClientRect(); const cs = getComputedStyle(document.documentElement); const bs = getComputedStyle(document.body); return { clientWidth: document.documentElement.clientWidth, innerWidth: innerWidth, scrollbarW: innerWidth - document.documentElement.clientWidth, scrollHeight: document.documentElement.scrollHeight, scrollY: Math.round(scrollY), htmlOverflow: cs.overflow, htmlGutter: cs.scrollbarGutter, bodyOverflow: bs.overflow, bodyGutter: bs.scrollbarGutter, header: hr && [hr.x, hr.y, hr.width, hr.height].map((v) => +v.toFixed(1)), icons: ir && [ir.x, ir.y, ir.width, ir.height].map((v) => +v.toFixed(1)) }; });
      for (const [name, trig, dlg] of [['search', '[data-search-drawer-trigger]', '#SearchDrawer-Dialog'], ['cart', '[data-cart-drawer-trigger]', '#CartDrawer-Dialog']]) {
        const res = { name, cycles: [] };
        await page.goto(page.url().split('#')[0], { waitUntil: 'load' }); await sleep(2000);
        res.closed0 = await state();
        for (let i = 0; i < 3; i++) {
          await page.evaluate(() => { window.__ls.length = 0; });
          await page.locator(trig).first().click(); await page.locator(dlg).waitFor({ state: 'visible' }); await sleep(900);
          const open = await state();
          await page.keyboard.press('Escape'); await sleep(900);
          const closed = await state();
          const ls = await page.evaluate(() => window.__ls.slice());
          res.cycles.push({ open, closed, ls });
        }
        out.runs.push(res);
      }
    }
  } finally { const s = JSON.stringify(out, null, 1); if (outFile) fs.writeFileSync(outFile, s); console.log(s.slice(0, 6000)); await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
