/**
 * main-product-variant-change.cjs - PRD-17b AC-T03a-N1: doi bien the tren trang san pham (main-product).
 * Ve: click label that va ArrowRight tren radio -> gia, legend, o het (so voi /products/<h>.js), URL variant=<id> giu view,
 * 0 navigation, 0 loi console; slide hien tai cua gallery = featured_media.id cua bien the (/products/<h>.js).
 * Gallery do may chu loc theo mau va thay ca khoi (19a) nen doc lai moi lan. Ma thoat: 0 dat, 1 khong dat, 2 loi script/moi truong.
 * Chay (tu tools/, qua proxy): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 \
 *   node qa/main-product-variant-change.cjs <out.json> [handle=short-sequinned-strappy-dress] [gallery-handle=qa-ten-sizes]
 * (popup newsletter: chay qua wrapper dat stf-newsletter-dismissed, hoac script tu dat init script nhu duoi day.)
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const VIEW = 'qa-product-info';
const PICKER = '[data-product-region="picker"]';
const outFile = process.argv[2];
const handle = process.argv[3] || 'short-sequinned-strappy-dress';
const galleryHandle = process.argv[4] || 'qa-ten-sizes';

const digits = (s) => (s || '').replace(/\D/g, '');
const exact = (text) => new RegExp('^\\s*' + text.replace(/[.*+?^${}()|[\]\\]/g, (c) => '\\' + c) + '\\s*$'); // label text equals, not substring (XL vs 2XL)

async function readState(page) {
  return page.evaluate((PICKER) => {
    const p = document.querySelector(PICKER);
    const price = document.querySelector('[data-main-product] .product-price');
    const radios = [...p.querySelectorAll('input[type=radio]')].map((r) => ({
      name: r.name, value: r.value, id: r.id, checked: r.checked, disabled: r.disabled,
      label: (r.labels[0] && r.labels[0].textContent.trim()) || '',
      labelClass: r.labels[0] ? r.labels[0].className : '',
      aria: r.getAttribute('aria-disabled') || r.dataset.soldOut || ''
    }));
    const legends = [...p.querySelectorAll('fieldset')].map((f) => ({
      legend: f.querySelector('legend').firstChild.textContent.trim(),
      value: f.querySelector('.variant-options__legend-value').textContent.trim(),
      checked: (f.querySelector('input:checked').labels[0].textContent.trim())
    }));
    return {
      variantId: p.dataset.variantId,
      priceText: price ? price.textContent.replace(/\s+/g, ' ').trim() : null,
      priceCurrentDigits: (() => { const c = price && (price.querySelector('[class*="current"],[class*="sale"]') || price); return c ? c.textContent : ''; })(),
      legends, radios, url: location.href, active: document.activeElement && document.activeElement.id
    };
  }, PICKER);
}

async function productJs(page, h) {
  return page.evaluate(async (h) => (await fetch(`/products/${h}.js`)).json(), h);
}

function compare(st, pj) {
  const v = pj.variants.find((x) => String(x.id) === String(st.variantId));
  const res = { variantId: st.variantId, found: !!v };
  if (!v) return res;
  res.jsPrice = v.price / 100; res.jsCompare = v.compare_at_price ? v.compare_at_price / 100 : null;
  const pd = digits(st.priceText);
  res.priceHasCurrent = pd.includes(String(Math.round(v.price / 100)));
  res.priceHasCompare = v.compare_at_price ? pd.includes(String(Math.round(v.compare_at_price / 100))) : true;
  res.legendOk = st.legends.every((l, i) => l.value === l.checked && v.options[i] === l.value);
  res.legends = st.legends.map((l) => l.value); res.jsOptions = v.options;
  // o het: voi moi radio, bien the = lua chon hien tai thay gia tri option do
  const cur = st.legends.map((l) => l.value);
  const mism = []; let jsOutCount = 0, uiOutCount = 0;
  st.radios.forEach((r) => {
    const idx = Number(r.name.replace('option-', '')) - 1;
    const opts = cur.slice(); opts[idx] = r.label;
    const vv = pj.variants.find((x) => x.options.every((o, i) => o === opts[i]));
    const jsOut = !vv || !vv.available;
    const uiOut = r.disabled || /sold|unavail|out/i.test(r.labelClass) || !!r.aria;
    if (jsOut) jsOutCount++; if (uiOut) uiOutCount++;
    if (jsOut !== uiOut) mism.push({ r: r.label, jsOut, uiOut, cls: r.labelClass, disabled: r.disabled });
  });
  res.soldOutMismatch = mism; res.soldOutCounts = { js: jsOutCount, ui: uiOutCount, radios: st.radios.length, sample: st.radios.filter((r) => r.disabled || r.aria).map((r) => r.label + '|' + r.labelClass).slice(0, 3) };
  return res;
}

// Phim mui ten toi o khong co --sold-out (o het hang co bien the bam duoc tu PRD-19c)
const arrowKey = (page) => page.evaluate((PICKER) => {
  const checked = document.querySelector(PICKER + ' input[type=radio]:checked');
  const group = [...document.querySelectorAll(PICKER + ' input[type=radio]')].filter((r) => r.name === checked.name && !r.disabled);
  const next = group[(group.indexOf(checked) + 1) % group.length];
  return next.labels[0].classList.contains('variant-options__label--sold-out') ? 'ArrowLeft' : 'ArrowRight';
}, PICKER);

async function runChange(page, label, how, target, results, pj, consoleErrs) {
  const before = await page.evaluate(() => performance.getEntriesByType('navigation').length);
  let navs = 0;
  const onNav = () => { navs++; }; // 'load' fires on real navigations only (replaceState emits framenavigated but not load)
  page.on('load', onNav);
  const sect = page.waitForResponse((r) => r.url().includes('section_id') || r.url().includes('sections='), { timeout: 15000 });
  if (how === 'click') {
    await page.locator(PICKER + ' label').filter({ hasText: exact(target.text) }).first().click();
  } else {
    await page.locator(`${PICKER} input[type=radio]:checked`).first().focus();
    await page.keyboard.press(await arrowKey(page));
  }
  const resp = await sect.catch((e) => { throw new Error(label + ': no section response (' + e.message.split('\n')[0] + ')'); });
  await page.waitForFunction((prev) => { const p = document.querySelector('[data-product-region="picker"]'); return p && p.dataset.variantId !== prev && !document.querySelector('[aria-busy="true"]'); }, target.prevId, { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  await settle(page, '.main-product__info');
  page.off('load', onNav);
  const st = await readState(page);
  const after = await page.evaluate(() => performance.getEntriesByType('navigation').length);
  const u = new URL(st.url);
  const cmp = compare(st, pj);
  const r = {
    label, how, sectionStatus: resp.status(), sectionUrl: resp.url().replace(/\?.*/, '?…'),
    urlVariant: u.searchParams.get('variant'), urlView: u.searchParams.get('view'),
    urlOk: u.searchParams.get('variant') === String(st.variantId) && u.searchParams.get('view') === VIEW,
    variantChanged: String(st.variantId) !== String(target.prevId),
    navigations: navs, navEntries: [before, after],
    priceText: st.priceText, cmp, activeId: st.active, consoleErrors: consoleErrs.slice()
  };
  results.push(r);
  return st;
}

(async () => {
  const out = { handle, galleryHandle, steps: [], gallery: [] };
  const { browser, context, page, status } = await openPreview({ path: `/products/${handle}?view=${VIEW}`, viewport: { width: 1440, height: 900 } });
  out.status = status;
  await context.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} });
  await page.evaluate(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} const d = document.getElementById('NewsletterPopup'); if (d && d.open) d.close(); });
  const consoleErrs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleErrs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => consoleErrs.push('pageerror: ' + e.message));
  const reqs = [];
  page.on('response', (r) => { if (r.status() >= 400) reqs.push(r.status() + ' ' + r.url()); });

  const pj = await productJs(page, handle);
  out.productId = pj.id;
  await page.locator(PICKER).scrollIntoViewIfNeeded();
  // buoc 1: click mot gia tri khac cua option dau (mau), roi option 2 (size); buoc 2: ArrowRight tren radio dang chon
  let st = await readState(page);
  out.initial = { variantId: st.variantId, legends: st.legends.map((l) => l.value), cmp: compare(st, pj) };
  const labelOf = (opt, notChecked) => st.radios.filter((r) => r.name === opt && !r.checked && !r.disabled && !r.labelClass.includes('--sold-out')).map((r) => r.label)[0];
  const c1 = labelOf('option-1');
  if (c1) st = await runChange(page, 'click option-1 -> ' + c1, 'click', { text: c1, prevId: st.variantId }, out.steps, pj, consoleErrs).catch((e) => { out.steps.push({ label: 'click option-1', error: e.message }); return readState(page); });
  const c2 = labelOf('option-2');
  if (c2) st = await runChange(page, 'click option-2 -> ' + c2, 'click', { text: c2, prevId: st.variantId }, out.steps, pj, consoleErrs).catch((e) => { out.steps.push({ label: 'click option-2', error: e.message }); return readState(page); });
  st = await runChange(page, 'ArrowRight on checked radio', 'arrow', { prevId: st.variantId }, out.steps, pj, consoleErrs).catch((e) => { out.steps.push({ label: 'ArrowRight', error: e.message }); return st; });
  out.netErrors = reqs.slice();

  // gallery tren P-ten
  await page.goto(page.url().replace(/\/products\/[^?]+/, `/products/${galleryHandle}`).replace(/variant=\d+&?/, ''), { waitUntil: 'load' });
  await page.locator(PICKER).scrollIntoViewIfNeeded();
  const pjT = await productJs(page, galleryHandle);
  const readGal = () => page.evaluate(() => {
    const g = [...document.querySelectorAll('[data-main-product] carousel-slider')].find((s) => !s.closest('dialog'));
    const p = document.querySelector('[data-product-region="picker"]');
    return { index: g && g.index, slideMedia: g && g.slides && g.slides[g.index] && g.slides[g.index].dataset.mediaId, variantId: p.dataset.variantId, colorValue: p.querySelector('.variant-options__legend-value').textContent.trim(), slides: g && g.slides && g.slides.map((s) => s.dataset.mediaId) };
  });
  out.galleryInitial = await readGal();
  const featuredOf = (id) => { const v = pjT.variants.find((x) => String(x.id) === String(id)); return v && v.featured_media ? String(v.featured_media.id) : null; };
  for (const color of ['Black', 'Chocolate Floral Sequin', 'Black']) {
    const g0 = await readGal();
    if (g0.colorValue === color) { out.gallery.push({ color, skipped: 'already selected', g0 }); continue; }
    const sect = page.waitForResponse((r) => r.url().includes('section_id') || r.url().includes('sections='), { timeout: 15000 });
    await page.locator(PICKER + ' label').filter({ hasText: exact(color) }).first().click();
    await sect;
    await page.waitForFunction((c) => document.querySelector('.variant-options__legend-value').textContent.trim() === c, color, { timeout: 15000 });
    await page.waitForLoadState('networkidle').catch(() => {});
    await settle(page, '.main-product');
    const expect = featuredOf((await readGal()).variantId);
    await page.waitForFunction((e) => { const g = [...document.querySelectorAll('[data-main-product] carousel-slider')].find((s) => !s.closest('dialog')); return g && g.slides && g.slides[g.index].dataset.mediaId === e; }, expect, { timeout: 4000 }).catch(() => {});
    const g1 = await readGal();
    out.gallery.push({ color, expect, ...g1, ok: !!expect && g1.slideMedia === expect });
  }
  out.consoleErrors = consoleErrs;
  out.netErrors = reqs;
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();

  const fails = [];
  out.steps.forEach((s) => {
    const c = s.cmp || {};
    const isOk = !s.error && s.sectionStatus === 200 && s.urlOk && s.variantChanged && s.navigations === 0 && c.priceHasCurrent && c.priceHasCompare && c.legendOk && c.soldOutMismatch.length === 0;
    if (!isOk) fails.push('buoc ' + s.label + (s.error ? ': ' + s.error : ''));
  });
  if (out.steps.length < 3) fails.push('chi co ' + out.steps.length + '/3 buoc');
  const swaps = out.gallery.filter((g) => !g.skipped);
  if (!swaps.length) fails.push('gallery: khong doi mau nao');
  swaps.forEach((g) => { if (!g.ok) fails.push('gallery ' + g.color + ': slide ' + g.slideMedia + ', mong ' + g.expect); });
  if (consoleErrs.length) fails.push('console: ' + consoleErrs.length);
  if (reqs.length) fails.push('mang >= 400: ' + reqs.length);
  console.log((fails.length ? 'FAIL ' : 'PASS ') + JSON.stringify(fails));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
