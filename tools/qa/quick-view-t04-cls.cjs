/**
 * quick-view-t04-cls.cjs — PRD-14 AC-T04-P1: CLS (tach hadRecentInput), chan font, 1440x900 + 375x812, Chromium.
 * Kich ban: a_open_close_x3, b_variant_x3, c_variant_delay1s (route tre 1 s), d_status_failed (422 add.js, hien/an status).
 * Moi shift: value, t, hadRecentInput, ms ke tu input gan nhat, nodes nguon.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t04-cls.cjs <out.json>
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DLG = '[data-quick-view-root] dialog';
const BTN = '.product-card__button--options[data-quick-view]';
const ST = DLG + ' [data-quick-view-status]';
const ADD = DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])';
const PATH = '/collections/all?view=qa-quick-view&page=2';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';
const OBS = () => {
  window.__ls = []; window.__inp = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).join('.') : '') : null);
  for (const t of ['pointerdown', 'click', 'keydown', 'change', 'input']) addEventListener(t, () => window.__inp.push(performance.now()), true);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const prior = window.__inp.filter((x) => x <= e.startTime); const last = prior.length ? prior[prior.length - 1] : null;
    window.__ls.push({ t: +e.startTime.toFixed(0), v: +e.value.toFixed(5), input: e.hadRecentInput, afterInputMs: last === null ? null : +(e.startTime - last).toFixed(0), src: (e.sources || []).map((s) => d(s.node)) });
  } }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const outFile = process.argv[2] || '';
  const out = [];
  for (const w of [1440, 375]) {
    const s = await openPreview({ path: PATH, viewport: { width: w, height: w < 500 ? 812 : 900 }, contextOptions: w < 500 ? { isMobile: true, hasTouch: false } : {} });
    const { browser, context, page } = s;
    const res = { vw: w, scenarios: {}, errors: [] };
    try {
      await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
      await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
      await page.addStyleTag({ content: hide });
      await page.evaluate(OBS); await sleep(1500);
      let prev = (await page.evaluate(() => window.__ls)).length;
      const end = async (name, extra = {}) => {
        const all = await page.evaluate(() => window.__ls); const sl = all.slice(prev); prev = all.length;
        const ni = sl.filter((e) => !e.input);
        res.scenarios[name] = { clsNoInput: +ni.reduce((a, e) => a + e.v, 0).toFixed(5), clsAll: +sl.reduce((a, e) => a + e.v, 0).toFixed(5), n: sl.length, shiftsNoInput: ni, shiftsWithInput: sl.filter((e) => e.input), ...extra };
      };
      const btn = page.locator(BTN).nth(0);
      const open = async () => {
        await btn.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' }));
        await btn.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," product-card ")][1]').hover(); await sleep(400);
        const b = await btn.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await settle(page, DLG); await sleep(500);
      };
      const close = async () => { await page.keyboard.press('Escape'); await sleep(600); await settle(page); };
      const loaded = () => page.waitForFunction((d) => !document.querySelector(d + ' [data-quick-view-content]').hasAttribute('aria-busy'), DLG, { timeout: 8000 }).catch(() => {});
      const flip = async () => {
        const radios = await page.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, checked: r.checked })));
        const alt = radios.find((r) => !r.checked); if (!alt) return false;
        const lab = page.locator(DLG + ' label[for="' + alt.id + '"]').first();
        await lab.evaluate((e) => e.scrollIntoView({ block: 'center' })); await lab.click(); await loaded(); await settle(page, DLG); await sleep(500); return true;
      };
      // a
      for (let i = 0; i < 3; i++) { await open(); await close(); }
      await end('a_open_close_x3');
      // b
      await open(); prev = (await page.evaluate(() => window.__ls)).length;
      const fl = []; for (let i = 0; i < 3; i++) fl.push(await flip());
      await end('b_variant_x3', { flips: fl });
      // c
      await page.route(/option_values=/, async (r) => { await sleep(1000); try { await r.continue(); } catch (e) {} });
      prev = (await page.evaluate(() => window.__ls)).length;
      const fc = []; for (let i = 0; i < 2; i++) fc.push(await flip());
      await page.unroute(/option_values=/);
      await end('c_variant_delay1s', { flips: fc });
      await close();
      // d
      await open();
      await page.route(/\/cart\/add(\.js)?(\?|$)/, (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, description: 'All 5 of QA Item are in your cart.' }) }));
      prev = (await page.evaluate(() => window.__ls)).length;
      const states = [];
      for (let i = 0; i < 2; i++) {
        await page.locator(ADD).first().click();
        await page.waitForFunction((s2) => document.querySelector(s2).getAttribute('data-state') === 'failed', ST, { timeout: 6000 }).catch(() => {});
        await settle(page, DLG); await sleep(500);
        states.push(await page.evaluate((s2) => document.querySelector(s2).getAttribute('data-state'), ST));
      }
      await page.unroute(/\/cart\/add(\.js)?(\?|$)/);
      await close();
      await end('d_status_failed_x2_close', { states });
    } catch (e) { res.errors.push(String(e).slice(0, 300)); }
    out.push(res);
    await browser.close();
  }
  const j = JSON.stringify(out, null, 1);
  if (outFile) { fs.mkdirSync(require('path').dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, j); }
  console.log(j);
})().catch((e) => { console.error(e.message); process.exit(1); });
