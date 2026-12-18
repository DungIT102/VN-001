/**
 * PRD-08d T02 AC-N3: "+N" swatch (a.product-card__swatch-more[data-quick-view]) mở quick view.
 * 4 ca JS bật {1440x900, 375x812 mobile+touch} x {click, Enter} + 1 ca JS tắt (1440, click -> pathname).
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-t02-func.cjs <outDir> [path=/collections/all]
 * Env ONLY_NOJS=1 chỉ chạy ca JS tắt.
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const P = require('path');
const outDir = process.argv[2] || '../docs/reports/product-card-refine-b0';
const path = process.argv[3] || '/collections/all';
fs.mkdirSync(outDir, { recursive: true });

const VPS = {
  D: { viewport: { width: 1440, height: 900 }, ctx: {} },
  M: { viewport: { width: 375, height: 812 }, ctx: { isMobile: true, hasTouch: true } },
};

async function findMore(page) {
  return page.evaluateHandle(() => {
    const links = [...document.querySelectorAll('a.product-card__swatch-more[data-quick-view]')];
    return links.find((a) => /qa-over-250/.test(a.getAttribute('href') || '')) || null;
  });
}

async function run(vp, mode, jsOn) {
  const cfg = VPS[vp];
  const log = { vp, mode, jsOn, console: [], badReq: [] };
  const { browser, page } = await openPreview({
    path, browserName: 'chromium', viewport: cfg.viewport, noPopup: true,
    contextOptions: { ...cfg.ctx, ...(jsOn ? {} : { javaScriptEnabled: false }) },
  });
  try {
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.console.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => log.console.push('pageerror: ' + e.message));
    page.on('response', (r) => { if (r.status() >= 400) log.badReq.push(r.status() + ' ' + r.url()); });
    const h = (await findMore(page)).asElement();
    if (!h) { log.result = 'CHƯA KIỂM: không thấy +N qa-over-250'; return log; }
    log.moreText = (await h.innerText()).trim();
    log.href = await h.getAttribute('href');
    await h.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await settle(page);
    const urlBefore = page.url();
    log.urlBefore = urlBefore;
    if (mode === 'click') {
      const b = await h.boundingBox();
      log.box = b;
      log.hit = await h.evaluate((el) => { const r = el.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === el || el.contains(e); });
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    } else {
      await h.evaluate((el) => el.focus({ preventScroll: true }));
      await page.keyboard.press('Enter');
    }
    if (!jsOn) {
      await page.waitForURL((u) => new URL(u).pathname !== '/collections/all', { timeout: 10000 }).catch(() => {});
      await page.waitForLoadState('load').catch(() => {});
      log.urlAfter = page.url();
      log.pathname = new URL(log.urlAfter).pathname;
      log.pass = log.pathname === '/products/qa-over-250';
      await page.screenshot({ path: P.join(outDir, `t02-n3-${vp}-nojs-${mode}.png`) }).catch(() => {});
      return log;
    }
    const dlg = page.locator('dialog[open]').first();
    try { await dlg.waitFor({ state: 'visible', timeout: 8000 }); } catch (e) { log.dialogOpen = false; }
    if (log.dialogOpen !== false) {
      log.dialogOpen = true;
      await page.locator('dialog[open] [id^="QuickViewTitle-"]').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await settle(page);
      log.title = (await page.locator('dialog[open] [id^="QuickViewTitle-"]').first().innerText().catch(() => '')).trim();
      log.labelledby = await dlg.getAttribute('aria-labelledby');
    }
    log.urlAfter = page.url();
    log.urlSame = log.urlAfter === urlBefore;
    log.pass = !!(log.dialogOpen && /QA Over 250/i.test(log.title || '') && log.urlSame);
    await page.screenshot({ path: P.join(outDir, `t02-n3-${vp}-${mode}.png`) });
    await page.keyboard.press('Escape');
    await settle(page);
    log.closed = (await page.locator('dialog[open]').count()) === 0;
    log.focusAfter = await page.evaluate(() => { const a = document.activeElement; return a ? (a.tagName + '.' + a.className + ' href=' + (a.getAttribute('href') || '')) : null; });
    return log;
  } catch (e) {
    log.error = String(e.message || e);
    return log;
  } finally { await browser.close(); }
}

(async () => {
  const all = [['D', 'click', true], ['D', 'enter', true], ['M', 'click', true], ['M', 'enter', true], ['D', 'click', false]];
  const cases = process.env.ONLY_NOJS === '1' ? all.slice(4) : all;
  const results = [];
  for (const [vp, mode, js] of cases) {
    const r = await run(vp, mode, js);
    console.log(JSON.stringify(r));
    results.push(r);
    if (r.error && /BLOCKED_429|429/.test(r.error)) break;
  }
  fs.writeFileSync(P.join(outDir, process.env.ONLY_NOJS === '1' ? 't02-n3-func-nojs.json' : 't02-n3-func.json'), JSON.stringify(results, null, 2));
})();
