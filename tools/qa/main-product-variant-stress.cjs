/**
 * main-product-variant-stress.cjs - PRD-17b AC-T03a-N2 + ve CDP cua AC-T03a-R1 (main-product, fixture qa-product-info).
 * Ve: (A) mang loader (loader tai luc vao trang, main-product.js/product-form.js chi sau intent), (B) 3 doi nhanh route tre 1 s -> 1 lan thay picker,
 * (C) loi mang (abort) -> radio ve cu + status data-error + URL khong doi, (D) shopify:section:load x3 mo phong -> moi lan doi 1 section request,
 * (E) CDP getEventListeners tren document / .main-product__info / radio truoc-sau moi lan section:load.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/main-product-variant-stress.cjs <out.json> [handle]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const outFile = process.argv[2];
const handle = process.argv[3] || 'short-sequinned-strappy-dress';
const PICKER = '[data-product-region="picker"]';
const exact = (t) => new RegExp('^\\s*' + t.replace(/[.*+?^${}()|[\]\\]/g, (c) => '\\' + c) + '\\s*$');
const isSection = (u) => u.includes('section_id=');

(async () => {
  const out = {};
  const { browser, context, page, status } = await openPreview({ path: `/products/${handle}?view=qa-product-info`, viewport: { width: 1440, height: 900 } });
  out.status = status;
  const consoleErrs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleErrs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => consoleErrs.push('pageerror: ' + e.message));
  const bad = [];
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  const jsReqs = [];
  page.on('request', (r) => { const m = r.url().match(/\/(main-product-loader|main-product|product-form)\.js/); if (m) jsReqs.push(m[1]); });
  const sectionReqs = [];
  let abortedReqs = 0;
  page.on('request', (r) => { if (isSection(r.url())) sectionReqs.push(r.url()); });
  page.on('requestfailed', (r) => { if (isSection(r.url())) abortedReqs++; });
  await page.evaluate(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} const d = document.getElementById('NewsletterPopup'); if (d && d.open) d.close(); });

  // (A) loader network: what loaded before any intent
  await page.reload({ waitUntil: 'networkidle' });
  out.A_beforeIntent = jsReqs.slice();
  jsReqs.length = 0; // reload re-fetched (cache): list above is the on-load set
  await page.locator(PICKER).scrollIntoViewIfNeeded();

  // lowest-level helpers
  const state = () => page.evaluate((P) => { const p = document.querySelector(P); return { variantId: p.dataset.variantId, checked: [...p.querySelectorAll('input:checked')].map((r) => r.value), legends: [...p.querySelectorAll('.variant-options__legend-value')].map((l) => l.textContent.trim()), url: location.href, status: (document.querySelector('[data-status]') || {}).textContent }; }, PICKER);
  const others = async () => page.evaluate((P) => { const p = document.querySelector(P); return [...p.querySelectorAll('fieldset')].map((f) => [...f.querySelectorAll('input[type=radio]:not(:checked):not(:disabled)')].filter((r) => !r.labels[0].classList.contains('variant-options__label--sold-out')).map((r) => r.labels[0].textContent.trim())); }, PICKER);
  const click = (t) => page.locator(PICKER + ' label').filter({ hasText: exact(t) }).first().click({ noWaitAfter: true });

  // (B) 3 quick changes with a 1 s delayed route. Observer counts picker node replacements.
  await page.evaluate(() => {
    window.__swaps = 0;
    new MutationObserver((ms) => ms.forEach((m) => m.removedNodes.forEach((n) => { if (n.nodeType === 1 && n.matches('[data-product-region="picker"]')) window.__swaps++; }))).observe(document.querySelector('.main-product__info'), { childList: true, subtree: true });
  });
  const init = await state();
  const opt = await others();
  out.B_initial = { ...init, others: opt };
  const targets = [opt[0][0], opt[1] && opt[1][0], opt[1] && opt[1][1]].filter(Boolean); // final target = last click
  const delayed = async (route) => { if (isSection(route.request().url())) await new Promise((r) => setTimeout(r, 1000)); await route.continue().catch(() => {}); };
  await page.route('**/*', delayed);
  sectionReqs.length = 0; abortedReqs = 0;
  const t0 = Date.now();
  for (const t of targets) await click(t); // each click awaits actionability only; no wait for response
  out.B_clickMs = Date.now() - t0;
  await page.waitForFunction(() => window.__swaps >= 1 && !document.querySelector('[aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  await settle(page, '.main-product__info');
  await page.unroute('**/*', delayed);
  const afterB = await state();
  out.B = { targets, requests: sectionReqs.length, abortedOrFailed: abortedReqs, pickerSwaps: await page.evaluate(() => window.__swaps), after: afterB, urlVariant: new URL(afterB.url).searchParams.get('variant'), variantMatchesUrl: new URL(afterB.url).searchParams.get('variant') === afterB.variantId };
  out.B.expectedLegendLast = null;

  // (C) network failure -> revert
  const beforeC = await state();
  const optC = await others();
  const tgtC = optC[0][0];
  await page.route('**/*', (r) => (isSection(r.request().url()) ? r.abort('failed') : r.continue()));
  await click(tgtC);
  await page.waitForFunction(() => document.querySelector('[data-status]') && document.querySelector('[data-status]').textContent.trim() !== '' && !document.querySelector('[aria-busy="true"]'), null, { timeout: 10000 }).catch(() => {});
  const afterC = await state();
  out.C = { target: tgtC, before: beforeC.checked, after: afterC.checked, reverted: JSON.stringify(beforeC.checked) === JSON.stringify(afterC.checked), urlSame: beforeC.url === afterC.url, status: afterC.status, dataError: await page.evaluate(() => document.querySelector('[data-status]').dataset.error), ariaBusy: await page.evaluate(() => !!document.querySelector('[aria-busy="true"]')) };
  await page.unroute('**/*');
  // recovery: same change works after the failure
  sectionReqs.length = 0;
  await click(tgtC);
  await page.waitForFunction((v) => document.querySelector('[data-product-region="picker"]').dataset.variantId !== v, beforeC.variantId, { timeout: 10000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  await settle(page, '.main-product__info');
  const rec = await state();
  out.C.recovery = { variantChanged: rec.variantId !== beforeC.variantId, checked: rec.checked, status: rec.status, requests: sectionReqs.length };

  // (D)+(E) section:load x3 with CDP
  const cdp = await context.newCDPSession(page);
  const countListeners = async () => {
    const res = {};
    const targetsExpr = { document: 'document', info: "document.querySelector('.main-product__info')", radio: "document.querySelector('[data-product-region=\"picker\"] input[type=radio]')" };
    for (const [k, expr] of Object.entries(targetsExpr)) {
      const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
      const by = {}; listeners.forEach((l) => { by[l.type] = (by[l.type] || 0) + 1; });
      res[k] = { total: listeners.length, by };
    }
    return res;
  };
  out.E_before = await countListeners();
  out.D = [];
  out.E_after = [];
  for (let i = 1; i <= 3; i++) {
    await page.evaluate(async () => {
      const el = document.querySelector('[data-main-product]').closest('.shopify-section');
      const id = el.id.replace('shopify-section-', '');
      const html = await (await fetch(`${location.pathname}?view=qa-product-info&section_id=${id}`)).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const fresh = document.importNode(doc.querySelector('.shopify-section') || doc.body.firstElementChild, true);
      fresh.id = el.id; // keep the host id the editor keeps
      el.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true, detail: { sectionId: id } }));
      el.replaceWith(fresh);
      fresh.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true, detail: { sectionId: id } }));
    });
    out.E_after.push(await countListeners());
    const o = await others();
    sectionReqs.length = 0;
    await page.route('**/*', (r) => r.continue()); await page.unroute('**/*');
    const pre = await state();
    await click(o[0][0]);
    await page.waitForFunction((v) => document.querySelector('[data-product-region="picker"]').dataset.variantId !== v, pre.variantId, { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState('networkidle').catch(() => {});
    await settle(page, '.main-product__info');
    const post = await state();
    out.D.push({ round: i, requests: sectionReqs.length, variantChanged: post.variantId !== pre.variantId, status: post.status });
  }
  out.E_afterChange = await countListeners();

  out.jsRequestsAfterIntent = jsReqs.slice();
  out.consoleErrors = consoleErrs;
  out.netErrors = bad;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
