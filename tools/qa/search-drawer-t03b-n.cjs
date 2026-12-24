/* PRD-09 Task.03b AC-N1/N2 (search drawer suggest). Chạy từ tools/:
   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t03b-n.cjs <n1|n2> [chromium|firefox] <out.json>
   n1: "a" thật (đo ms từ phím cuối, tham số), "áo" thật (mã hóa), Enter -> /search?q=...  (3 request suggest thật)
   n2: giả lập page.route: "a" trễ 1 s, gõ "b" sau 350 ms x20; xóa rỗng khi chờ; đóng drawer khi chờ. */
const fs = require('fs');
const { openPreview } = require(__dirname + '/preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const frag = (q) => '<div id="shopify-section-predictive-search" class="shopify-section"><div class="predictive-search"><div role="tabpanel" id="PredictiveSearch-Panel-products">res-' + q + '</div></div></div>';
const [mode = 'n1', engine = 'chromium', outFile] = process.argv.slice(2);
(async () => {
  const out = { mode, engine, at: new Date().toISOString() };
  const { browser, page } = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
  await page.addInitScript(() => {
    window.__f = [];
    const of = window.fetch;
    window.fetch = function (u, o) {
      const rec = { u: String(u), abortedAt: null, t: Date.now() };
      window.__f.push(rec);
      if (o && o.signal) o.signal.addEventListener('abort', () => { rec.abortedAt = Date.now(); });
      return of.apply(this, arguments);
    };
  });
  await page.reload();
  const reqs = []; const failed = [];
  page.on('request', (r) => { if (r.url().includes('search/suggest')) reqs.push({ t: Date.now(), url: r.url() }); });
  page.on('requestfailed', (r) => { if (r.url().includes('search/suggest')) failed.push({ url: r.url(), err: r.failure() && r.failure().errorText }); });
  const resp = [];
  page.on('response', (r) => { if (r.url().includes('search/suggest')) resp.push({ url: r.url(), status: r.status() }); });
  await page.locator('[data-search-drawer-trigger]:visible').first().click();
  const inp = page.locator('#SearchDrawer-Input');
  await inp.waitFor({ state: 'visible' });
  await sleep(600);
  const st = () => page.evaluate(() => document.querySelector('search-drawer').dataset.state);
  const resText = () => page.locator('#SearchDrawer-Results').innerText();
  const mock = async (delayA) => page.route(/search\/suggest/, async (route) => {
    const q = new URL(route.request().url()).searchParams.get('q');
    if (q === 'a' && delayA) await sleep(delayA);
    await route.fulfill({ status: 200, contentType: 'text/html', body: frag(q) }).catch(() => 0);
  });

  if (mode === 'n1') {
    await inp.click();
    reqs.length = 0;
    await page.keyboard.type('a');
    const last = Date.now();
    await page.waitForFunction(() => document.querySelector('search-drawer').dataset.state === 'results', null, { timeout: 8000 }).catch(() => 0);
    await sleep(500);
    const u = reqs[0] && new URL(reqs[0].url);
    out.a = { count: reqs.length, msAfterLastKey: reqs[0] && reqs[0].t - last, params: u && Object.fromEntries(u.searchParams), path: u && u.pathname, rawQuery: u && u.search, status: resp.map((r) => r.status), state: await st(), resultsLen: (await resText()).length, resultsHtmlLen: await page.locator('#SearchDrawer-Results').evaluate((e) => e.innerHTML.length) };
    // áo thật
    await inp.fill(''); await sleep(200);
    reqs.length = 0; resp.length = 0;
    await inp.click();
    await page.keyboard.type('áo');
    const last2 = Date.now();
    await page.waitForFunction(() => document.querySelector('search-drawer').dataset.state === 'results', null, { timeout: 8000 }).catch(() => 0);
    await sleep(500);
    out.ao = { count: reqs.length, ms: reqs[0] && reqs[0].t - last2, rawQuery: reqs[0] && new URL(reqs[0].url).search, status: resp.map((r) => r.status), state: await st(), resultsLen: (await resText()).length };
    // Enter
    await inp.press('Enter');
    await page.waitForURL(/\/search/, { timeout: 15000 }).catch(() => 0);
    out.enter = { url: page.url() };
  } else {
    await mock(1000);
    await page.evaluate(() => { window.__f = []; });
    // 20 lượt race
    out.race = [];
    for (let i = 0; i < 20; i++) {
      await inp.fill(''); await sleep(150);
      reqs.length = 0; failed.length = 0;
      await page.evaluate(() => { window.__f = []; });
      await inp.click();
      await page.keyboard.type('a');
      await sleep(350);
      await page.keyboard.type('b');
      await page.waitForFunction(() => /res-ab/.test(document.querySelector('#SearchDrawer-Results').innerText), null, { timeout: 5000 }).catch(() => 0);
      await sleep(1200); // cho phản hồi "a" muộn (nếu có) có cơ hội ghi đè
      const f = await page.evaluate(() => window.__f.map((x) => ({ q: new URL(x.u, location.href).searchParams.get('q'), aborted: x.abortedAt !== null })));
      const txt = await resText();
      out.race.push({ i, reqQs: reqs.map((r) => new URL(r.url).searchParams.get('q')), fetches: f, final: txt.trim(), ok: /res-ab/.test(txt) && !/res-a(?!b)/.test(txt) && f.find((x) => x.q === 'a') && f.find((x) => x.q === 'a').aborted, st: await st() });
    }
    out.raceBad = out.race.filter((r) => !r.ok).length;
    out.failedSample = failed.slice();
    // xóa rỗng khi chờ
    await inp.fill(''); await sleep(200);
    reqs.length = 0;
    await page.evaluate(() => { window.__f = []; });
    await inp.click(); await page.keyboard.type('a'); await sleep(350);
    const before = reqs.length;
    await inp.fill('');
    await sleep(1500);
    out.clear = { reqBefore: before, reqAfter: reqs.length, aborted: await page.evaluate(() => window.__f.map((x) => x.abortedAt !== null)), state: await st(), results: (await resText()).trim() };
    // đóng khi chờ
    await inp.fill(''); await sleep(200);
    reqs.length = 0;
    await inp.click(); await page.keyboard.type('a'); await sleep(350);
    await page.locator('dialog[open] .overlay-dialog__close').first().click();
    await sleep(1500);
    out.close = { open: await page.evaluate(() => !!document.querySelector('dialog[open]')), inputVal: await inp.inputValue().catch(() => null), state: await st(), results: (await resText()).trim(), reqs: reqs.length };
  }
  out.errs = errs; out.failed = failed;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1).slice(0, 6000));
  await browser.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
