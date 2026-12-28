/**
 * quick-view-t04-func.cjs — PRD-14 T04: N1 (tre 2 s: 3 click = 1 request, fetch hong -> dieu huong href), N2 (422/abort add.js: status failed, dialog mo, Add bam lai),
 * + do chong hop status/nut o 375 va chenh kich thuoc noi dung khi doi bien the cham.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t04-func.cjs <outDir> [chromium]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outDir, engine = 'chromium'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const DLG = '[data-quick-view-root] dialog';
const BTN = '.product-card__icon--quick-view[data-quick-view]'; // hidden under 48em: the narrow case runs at 768
const ST = DLG + ' [data-quick-view-status]';
const ADD = DLG + ' [data-product-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])';
const PATH = '/collections/all?view=qa-quick-view&page=2';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';

async function session(w) {
  const s = await openPreview({ path: PATH, browserName: engine, viewport: { width: w, height: w < 500 ? 812 : 900 }, contextOptions: w < 500 ? { isMobile: true, hasTouch: false } : {} });
  s.errs = [];
  s.page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) s.errs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  s.page.on('pageerror', (e) => s.errs.push('pageerror: ' + String(e).slice(0, 200)));
  await s.page.addStyleTag({ content: hide });
  await sleep(1200);
  return s;
}
// the "Choose options" button is revealed on card hover: hover the card, then click by coordinates
const reveal = async (loc) => { await loc.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' })); await loc.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," product-card ")][1]').hover(); await sleep(400); return loc.boundingBox(); };
const click = async (page, loc) => { const b = await reveal(loc); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const reclick = async (page, loc) => { const b = await loc.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const stat = (page) => page.evaluate((sel) => { const e = document.querySelector(sel); return e && { state: e.getAttribute('data-state'), text: e.textContent.trim() }; }, ST);
const isOpen = (page) => page.evaluate((d) => { const e = document.querySelector(d); return e ? e.open : null; }, DLG);

(async () => {
  const out = { engine, at: new Date().toString() };
  let s;
  try {
    // ---------------- N1
    s = await session(1440);
    const { page } = s;
    out.n1 = {};
    const reqs = [];
    await page.route(/section_id=quick-view/, async (route) => { reqs.push(route.request().url()); await sleep(2000); try { await route.continue(); } catch (e) {} });
    const b0 = page.locator(BTN).nth(0);
    await click(page, b0); await reclick(page, b0); await reclick(page, b0);
    out.n1.busyDuring = await b0.getAttribute('aria-busy');
    out.n1.dialogOpenDuring = await isOpen(page);
    await page.screenshot({ path: path.join(outDir, 'n1-loading.png') });
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 });
    await settle(page, DLG); await sleep(500);
    out.n1.sectionRequests = reqs.length; out.n1.reqUrls = reqs.map((u) => u.replace(/^https?:\/\/[^/]+/, ''));
    out.n1.busyAfter = await b0.getAttribute('aria-busy');
    out.n1.dialogOpenAfter = await isOpen(page);
    out.n1.openDialogs = await page.evaluate(() => document.querySelectorAll('[data-quick-view-root] dialog[open]').length);
    await page.screenshot({ path: path.join(outDir, 'n1-opened.png') });
    await page.keyboard.press('Escape'); await sleep(500); await settle(page);
    await page.unroute(/section_id=quick-view/);
    for (const [i, mode] of [[1, '500'], [2, 'abort']]) {
      await page.goto(new URL(PATH, page.url()).href); await sleep(1200);
      await page.addStyleTag({ content: hide });
      const href = (await page.$$eval(BTN, (bs) => bs.map((b) => b.getAttribute('href'))))[i];
      await page.route(/section_id=quick-view/, (route) => (mode === '500' ? route.fulfill({ status: 500, body: 'err' }) : route.abort()));
      await click(page, page.locator(BTN).nth(i));
      await page.waitForURL((u) => u.pathname.startsWith('/products/'), { timeout: 8000 }).catch(() => {});
      out.n1['fail_' + mode] = { href, finalUrl: page.url().replace(/^https?:\/\/[^/]+/, ''), navigated: new URL(page.url()).pathname === new URL(href, page.url()).pathname, dialogOpen: await isOpen(page) };
      await page.screenshot({ path: path.join(outDir, 'n1-fail-' + mode + '.png') });
      await page.unroute(/section_id=quick-view/);
    }
    out.n1.console = s.errs.slice();
    await s.browser.close();

    // ---------------- N2
    s = await session(1440);
    const p2 = s.page; out.n2 = {};
    const adds = [];
    await p2.route(/\/cart\/add(\.js)?(\?|$)/, (route) => { adds.push(route.request().url()); return route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'All 5 of QA Item are in your cart.' }) }); });
    await click(p2, p2.locator(BTN).nth(0));
    await p2.waitForSelector(DLG + '[open]', { timeout: 10000 }); await settle(p2, DLG); await sleep(300);
    out.n2.drawerApi = await p2.evaluate(() => !!(window.productCardQuickAdd && window.productCardQuickAdd.drawer()));
    await p2.locator(ADD).first().click();
    await p2.waitForFunction((s2) => document.querySelector(s2).getAttribute('data-state') === 'failed', ST, { timeout: 6000 }).catch(() => {});
    await settle(p2, DLG);
    out.n2.s422 = { status: await stat(p2), dialogOpen: await isOpen(p2), addAria: await p2.locator(ADD).first().getAttribute('aria-disabled'), addLoading: await p2.locator(ADD).first().getAttribute('data-loading'), posts: adds.length };
    await p2.screenshot({ path: path.join(outDir, 'n2-422.png') });
    await p2.locator(ADD).first().click(); await sleep(800);
    out.n2.s422.postsAfterRetry = adds.length;
    out.n2.s422.statusAfterRetry = await stat(p2);
    await p2.unroute(/\/cart\/add(\.js)?(\?|$)/);
    const aborts = [];
    await p2.route(/\/cart\/add(\.js)?(\?|$)/, (route) => { aborts.push(1); return route.abort(); });
    await p2.locator(ADD).first().click();
    await p2.waitForFunction((s2) => document.querySelector(s2).getAttribute('data-state') === 'failed', ST, { timeout: 6000 }).catch(() => {});
    await settle(p2, DLG);
    out.n2.abort = { status: await stat(p2), expectedDataFailed: await p2.locator(ST).getAttribute('data-failed'), dialogOpen: await isOpen(p2), addAria: await p2.locator(ADD).first().getAttribute('aria-disabled'), posts: aborts.length };
    await p2.screenshot({ path: path.join(outDir, 'n2-abort.png') });
    out.n2.console = s.errs.slice();
    await s.browser.close();

    // ---------------- extra: 375 overlap + content size while variant loads
    s = await session(768);
    const p3 = s.page; out.extra = {};
    await p3.route(/\/cart\/add(\.js)?(\?|$)/, (route) => route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, description: 'All 5 of QA Item are in your cart.' }) }));
    await click(p3, p3.locator(BTN).nth(0));
    await p3.waitForSelector(DLG + '[open]', { timeout: 10000 }); await settle(p3, DLG); await sleep(300);
    await p3.locator(ADD).first().click();
    await p3.waitForFunction((s2) => document.querySelector(s2).getAttribute('data-state') === 'failed', ST, { timeout: 6000 }).catch(() => {});
    await settle(p3, DLG);
    out.extra.overlap = await p3.evaluate((dsel) => {
      const d = document.querySelector(dsel); const st = d.querySelector('[data-quick-view-status]');
      const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }; };
      const status = r(st);
      const targets = { add: d.querySelector('[data-product-form] button[type=submit]:not([name=return_to])'), buy: d.querySelector('.shopify-payment-button, [name=goto_pay], [data-buy-it-now], [name=return_to]'), details: Array.from(d.querySelectorAll('a')).find((a) => /details/i.test(a.textContent)) };
      const res = { status, statusPos: getComputedStyle(st).position, scrollH: d.scrollHeight, clientH: d.clientHeight, statusText: st.textContent.trim() };
      for (const k in targets) { const t = r(targets[k]); res[k] = t; if (t && status) { const ox = Math.min(t.right, status.right) - Math.max(t.left, status.left); const oy = Math.min(t.bottom, status.bottom) - Math.max(t.top, status.top); res[k + 'Overlap'] = ox > 0 && oy > 0 ? { w: ox, h: oy } : null; } }
      return res;
    }, DLG);
    await p3.screenshot({ path: path.join(outDir, 'extra-375-failed.png') });
    await p3.unroute(/\/cart\/add(\.js)?(\?|$)/);
    const box = () => p3.evaluate((d) => { const c = document.querySelector(d + ' [data-quick-view-content]'); const b = c.getBoundingClientRect(); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, busy: c.getAttribute('aria-busy'), state: document.querySelector(d + ' [data-quick-view-status]').getAttribute('data-state') }; }, DLG);
    const radios = await p3.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, checked: r.checked })));
    const alt = radios.find((r) => !r.checked);
    if (!alt) out.extra.variantNote = 'no alternative option'; else {
      await p3.route(/option_values=/, async (route) => { await sleep(2000); try { await route.continue(); } catch (e) {} });
      out.extra.before = await box();
      const lab = p3.locator(DLG + ' label[for="' + alt.id + '"]').first();
      await lab.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await lab.click();
      await sleep(300);
      out.extra.during = await box();
      await p3.screenshot({ path: path.join(outDir, 'extra-375-variant-loading.png') });
      await p3.waitForFunction((d) => !document.querySelector(d + ' [data-quick-view-content]').hasAttribute('aria-busy'), DLG, { timeout: 8000 }).catch(() => {});
      await settle(p3, DLG); await sleep(300);
      out.extra.after = await box();
      out.extra.deltaDuringPx = out.extra.during.h - out.extra.before.h; out.extra.deltaAfterPx = out.extra.after.h - out.extra.before.h;
    }
    out.extra.console = s.errs.slice();
    await s.browser.close();
  } catch (e) { out.error = String(e).slice(0, 600); try { await s.browser.close(); } catch (_) {} }
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  // prints facts for a reader to judge; a run that could not finish must not look like a pass
  if (out.error) process.exitCode = 2;
})();
