/**
 * search-drawer-t04-n2.cjs - PRD-09 T04-N2: loi (failed/500/429), khong retry 3 s, xoa het -> Empty + abort,
 * race khong hien loi, XSS q. Suggest gia lap bang page.route (real.html = phan hoi co ket qua); XSS dung 1 lan suggest that.
 * Chay (tu tools/): QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/search-drawer-t04-n2.cjs <chromium|firefox> <real.html> <out.json>
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const [engine, realFile, outFile] = process.argv.slice(2);
const html = fs.readFileSync(realFile, 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const XSS = '<img src=x onerror=window.__xss=1>';

async function fresh() {
  const { browser, page } = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
  const S = { mode: 'ok', delay: 0, reqs: [], dialogs: 0, errs: [], real: false };
  page.on('dialog', (d) => { S.dialogs++; d.dismiss().catch(() => 0); });
  page.on('pageerror', (e) => S.errs.push(String(e)));
  page.on('request', (r) => { if (/search\/suggest/.test(r.url())) S.reqs.push(Date.now()); });
  await page.addInitScript(() => {
    const f = window.fetch; window.__sigs = [];
    window.fetch = function (u, o) { if (/search\/suggest/.test(String(u)) && o && o.signal) window.__sigs.push(o.signal); return f.apply(this, arguments); };
  });
  await page.reload();
  await page.route(/search\/suggest/, async (route) => {
    if (S.mode === 'real') return route.continue();
    if (S.delay) await sleep(S.delay);
    if (S.mode === 'failed') return route.abort('failed').catch(() => 0);
    if (S.mode === '500') return route.fulfill({ status: 500, contentType: 'text/html', body: 'err' }).catch(() => 0);
    if (S.mode === '429') return route.fulfill({ status: 429, contentType: 'text/html', body: 'slow' }).catch(() => 0);
    if (S.mode === 'hang') { await sleep(6000); return route.fulfill({ status: 200, contentType: 'text/html', body: html }).catch(() => 0); }
    return route.fulfill({ status: 200, contentType: 'text/html', body: html }).catch(() => 0);
  });
  await page.locator('[data-search-drawer-trigger]').first().click();
  await page.locator('#SearchDrawer-Input').waitFor({ state: 'visible' });
  await page.evaluate(() => {
    window.__showErr = 0;
    const m = document.getElementById('SearchDrawer-Message');
    new MutationObserver(() => { if (!m.hidden) window.__showErr++; }).observe(m, { attributes: true, attributeFilter: ['hidden'] });
  });
  return { browser, page, S };
}
const snap = (page) => page.evaluate(() => {
  const el = document.getElementById('SearchDrawer'); const m = document.getElementById('SearchDrawer-Message');
  const e = document.getElementById('SearchDrawer-Empty');
  return { state: el.dataset.state, msgHidden: m.hidden, msg: m.textContent, errText: el.dataset.errorText, nodes: document.getElementById('SearchDrawer-Results').childNodes.length, q: document.getElementById('SearchDrawer-Input').value, emptyHidden: e.hidden, xss: window.__xss || 0 };
});

(async () => {
  const out = {};
  for (const mode of process.env.ONLY === 'xss' ? [] : ['failed', '500', '429']) {
    const { browser, page, S } = await fresh(); const r = {};
    const inp = page.locator('#SearchDrawer-Input');
    S.mode = 'ok'; await inp.click(); await page.keyboard.type('a');
    await page.waitForFunction(() => document.getElementById('SearchDrawer-Results').childNodes.length > 0 && document.getElementById('SearchDrawer').dataset.state === 'results');
    r.before = await snap(page);
    S.mode = mode; await page.keyboard.type('b');
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'error', null, { timeout: 5000 });
    const n0 = S.reqs.length; r.error = await snap(page);
    r.errorOk = !r.error.msgHidden && r.error.msg === r.error.errText && r.error.msg !== '' && r.error.nodes === 0 && r.error.q === 'ab';
    await sleep(3000); r.retries3s = S.reqs.length - n0;
    // typing again: message hidden immediately (< 100 ms)
    r.hideMs = await page.evaluate(async () => {
      const i = document.getElementById('SearchDrawer-Input'); const m = document.getElementById('SearchDrawer-Message');
      const t = performance.now(); i.value += 'c'; i.dispatchEvent(new Event('input', { bubbles: true }));
      return { hidden: m.hidden, ms: +(performance.now() - t).toFixed(1) };
    });
    // wait for retry-by-typing to fail again, then clear while pending
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'error');
    S.mode = 'hang'; await page.keyboard.type('d');
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'busy');
    await page.waitForFunction(() => window.__sigs.length >= 1 && !window.__sigs[window.__sigs.length - 1].aborted);
    await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace');
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'empty', null, { timeout: 2000 });
    r.cleared = await snap(page);
    r.lastAborted = await page.evaluate(() => window.__sigs[window.__sigs.length - 1].aborted);
    await sleep(500); r.afterClear = await snap(page);
    r.errs = S.errs; out[mode] = r; await browser.close();
  }
  // race: 2 fast keystrokes with slow ok responses, and intentional cancel -> no error shown
  if (process.env.ONLY !== 'xss') {
    const { browser, page, S } = await fresh(); const r = {};
    S.mode = 'ok'; S.delay = 700;
    await page.locator('#SearchDrawer-Input').click();
    await page.keyboard.type('a'); await sleep(400); await page.keyboard.type('b'); await sleep(400); await page.keyboard.type('c');
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'results', null, { timeout: 6000 });
    r.showErr = await page.evaluate(() => window.__showErr); r.snap = await snap(page); r.reqs = S.reqs.length; r.errs = S.errs;
    out.race = r; await browser.close();
  }
  // XSS (env XSS_REAL=1: 1 lan suggest that, ONLY=xss: chi XSS); error path too; Enter -> /search
  {
    const { browser, page, S } = await fresh(); const r = {};
    const inp = page.locator('#SearchDrawer-Input');
    S.mode = 'failed'; await inp.fill(XSS);
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'error');
    r.errorPath = await snap(page);
    S.mode = process.env.XSS_REAL ? 'real' : 'ok'; await inp.fill(XSS);
    await page.waitForFunction(() => document.getElementById('SearchDrawer').dataset.state === 'results', null, { timeout: 15000 });
    await sleep(500); r.realPath = await snap(page); r.realReqs = S.reqs.length;
    r.imgInResults = await page.evaluate(() => document.querySelectorAll('#SearchDrawer-Results img[src="x"]').length);
    await inp.press('Enter'); await page.waitForURL(/\/search/, { timeout: 15000 }); await sleep(800);
    r.searchPage = { url: page.url(), xss: await page.evaluate(() => window.__xss || 0), imgX: await page.evaluate(() => document.querySelectorAll('img[src="x"]').length) };
    r.dialogs = S.dialogs; r.errs = S.errs; out.xss = r; await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
