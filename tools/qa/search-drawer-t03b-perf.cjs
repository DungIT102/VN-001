/**
 * search-drawer-t03b-perf.cjs — PRD-09 AC-T03b-P1: (a) debounce: go 10 ky tu delay 20 ms -> dem request suggest;
 * (b) long task khi ap 8 the (replaceChildren #SearchDrawer-Results), CPU x4; response THAT (real.html) nhan ban the cho du 8, phuc vu bang page.route.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t03b-perf.cjs <real.html> <out.json> [runs=5] [cpu=4]
 * real.html: phan hoi that cua /search/suggest?q=a&section_id=predictive-search&... (tuy chon: bo qua dong dau "200").
 * Do: PerformanceObserver longtask + thoi gian tu fetch tra ve (headers) -> mutation cuoi trong #SearchDrawer-Results.
 */
const fs = require('fs');
const { openPreview } = require(__dirname + '/preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , realFile, outFile, runsArg = '5', cpu = '4'] = process.argv;
(async () => {
  let html = fs.readFileSync(realFile, 'utf8').replace(/^\d+\n/, '');
  const cards = html.match(/<li class="search-result-card">[\s\S]*?<\/li>/g) || [];
  const out = { cpu: +cpu, realCards: cards.length, runs: [] };
  if (cards.length && cards.length < 8) {
    const extra = []; for (let i = cards.length; i < 8; i++) extra.push(cards[i % cards.length]);
    html = html.replace(cards[cards.length - 1], cards[cards.length - 1] + extra.join(''));
  }
  out.cardsApplied = (html.match(/search-result-card"/g) || []).length; out.htmlBytes = html.length;
  const { browser, context, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  try {
    await page.addInitScript(() => {
      window.__lt = []; window.__t = {};
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ start: e.startTime, dur: e.duration }); }).observe({ type: 'longtask', buffered: true });
      const of = window.fetch;
      window.fetch = async function (...a) { const r = await of.apply(this, a); if (/search\/suggest/.test(String(a[0]))) window.__t.resp = performance.now(); return r; };
    });
    await page.reload({ waitUntil: 'load' }); await sleep(1500);
    let n = 0; let lastQ = [];
    await page.route(/search\/suggest/, async (route) => { n++; lastQ.push(new URL(route.request().url()).searchParams.get('q')); await route.fulfill({ status: 200, contentType: 'text/html', body: html }); });
    await page.locator('[data-search-drawer-trigger]').first().click();
    const inp = page.locator('#SearchDrawer-Input'); await inp.waitFor({ state: 'visible' }); await sleep(800);
    // (a) debounce: 10 ky tu, delay 20 ms
    n = 0; lastQ = [];
    await inp.pressSequentially('abcdefghij', { delay: 20 });
    await sleep(1500);
    out.debounce = { chars: 10, delayMs: 20, suggestRequests: n, queries: lastQ };
    // (b) ap 8 the
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
    for (let r = 0; r < +runsArg; r++) {
      await inp.fill(''); await sleep(500);
      await page.evaluate(() => {
        window.__lt.length = 0; window.__t = {};
        const el = document.querySelector('#SearchDrawer-Results');
        if (window.__mo) window.__mo.disconnect();
        window.__mo = new MutationObserver(() => { window.__t.last = performance.now(); });
        window.__mo.observe(el, { childList: true, subtree: true, attributes: true });
      });
      const key = 'ab'[r % 2] + 'x'.repeat(r + 1); // moi lan mot q khac -> khong bi cache
      await inp.fill(key); // 1 su kien input
      await sleep(1500);
      const pg = await page.evaluate(() => ({ lt: window.__lt, t: window.__t, cards: document.querySelectorAll('#SearchDrawer-Results .search-result-card').length, state: document.querySelector('search-drawer').dataset.state }));
      out.runs.push({ run: r + 1, q: key, cards: pg.cards, state: pg.state, longtasks: pg.lt.map((x) => +x.dur.toFixed(1)), respToDomMs: pg.t.resp && pg.t.last ? +(pg.t.last - pg.t.resp).toFixed(1) : null });
    }
    const ms = out.runs.map((x) => x.respToDomMs).filter((x) => x != null).sort((a, b) => a - b);
    const lt = out.runs.map((x) => Math.max(0, ...x.longtasks));
    const med = (a) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
    out.summary = { respToDom: { median: med(ms), max: ms[ms.length - 1] }, maxLongtaskPerRun: lt, longtaskMax: Math.max(...lt), longtaskMedian: med(lt) };
  } finally { const s = JSON.stringify(out, null, 1); if (outFile) fs.writeFileSync(outFile, s); console.log(s); await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
