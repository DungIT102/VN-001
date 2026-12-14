// PRD-17a T01b AC-A1: id trùng, tên truy cập, heading, placeholder, iframe title của main-product.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:PORT MSYS_NO_PATHCONV=1 node qa/a11y-main-product.cjs <thư-mục-ra>
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const dir = process.argv[2] || '.';
fs.mkdirSync(dir, { recursive: true });
const out = {};
const clean = (page) => page.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog,#shopify-pc__banner,newsletter-popup,.newsletter-popup').forEach((e) => e.remove()));
const slim = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 200)) }));
async function axe(page, sel) {
  const run = () => new AxeBuilder({ page }).include(sel).withTags(TAGS).analyze();
  let r = await run(); let retry = false;
  if (r.violations.some((v) => v.nodes.some((n) => /obscured/i.test(JSON.stringify(n.any))))) { await settle(page); r = await run(); retry = true; }
  return { retry, violations: slim(r), incomplete: r.incomplete.map((v) => v.id) };
}
const dupIds = (page) => page.evaluate(() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.entries(m).filter(([, c]) => c > 1); });
const headings = (page) => page.evaluate(() => [...document.querySelectorAll('.main-product h1,.main-product h2,.main-product h3,.main-product h4,.main-product h5,.main-product h6,.main-product [role=heading]')].map((h) => ({ tag: h.tagName, id: h.id, text: h.textContent.trim().slice(0, 60), inDialog: !!h.closest('dialog'), visible: h.getBoundingClientRect().width > 1 && h.getBoundingClientRect().height > 1 })));

(async () => {
  // Vế 1
  {
    const { browser, page } = await openPreview({ path: '/products/short-sequinned-strappy-dress?view=qa-main-product-2x', viewport: { width: 1440, height: 900 } });
    await clean(page);
    const o = (out.v1 = {});
    o.sections = await page.evaluate(() => [...document.querySelectorAll('.main-product')].map((e) => e.id));
    o.blocks = await page.evaluate(() => [...document.querySelectorAll('.product-media')].map((e) => e.id));
    o.dupIds = await dupIds(page);
    o.headings = await headings(page);
    await page.evaluate(() => document.querySelector('.main-product').scrollIntoView({ block: 'center' })); await settle(page);
    o.axe = await axe(page, '.main-product');
    await browser.close();
  }
  // Vế 2, 3
  for (const w of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/products/short-sequinned-strappy-dress?view=qa-main-product', viewport: { width: w, height: 900 } });
    await clean(page);
    const o = (out['v2@' + w] = {});
    o.dupIds = await dupIds(page);
    o.headings = await headings(page);
    o.dialogLabel = await page.evaluate(() => { const d = document.querySelector('dialog.product-media__dialog'); const l = d.getAttribute('aria-labelledby'); const t = l && document.getElementById(l); return { labelledby: l, text: t && t.textContent.trim(), tag: t && t.tagName, ariaLabel: d.getAttribute('aria-label') }; });
    o.names = await page.evaluate(() => [...document.querySelectorAll('.main-product button, .main-product a')].filter((e) => !e.closest('dialog')).map((e) => ({ cls: e.className.slice(0, 50), name: e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent.trim() || (e.querySelector('img') && e.querySelector('img').alt) || '', hidden: e.offsetParent === null && getComputedStyle(e).position !== 'fixed' })));
    o.namesEmpty = o.names.filter((n) => !n.name).length;
    o.dupNames = (() => { const c = {}; o.names.forEach((n) => { c[n.name] = (c[n.name] || 0) + 1; }); return Object.entries(c).filter(([, v]) => v > 1); })();
    o.aria = await page.locator('.main-product').first().ariaSnapshot();
    await page.evaluate(() => document.querySelector('.main-product').scrollIntoView({ block: 'center' })); await settle(page);
    o.axeClosed = await axe(page, '.main-product');
    // mở dialog
    const btn = page.locator('button.product-media__zoom').first();
    await btn.scrollIntoViewIfNeeded();
    await btn.focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('dialog.product-media__dialog')?.open); await settle(page);
    o.dialogNames = await page.evaluate(() => [...document.querySelectorAll('dialog.product-media__dialog button, dialog.product-media__dialog a')].map((e) => ({ cls: e.className.slice(0, 50), name: e.getAttribute('aria-label') || e.textContent.trim() })));
    o.dialogNamesEmpty = o.dialogNames.filter((n) => !n.name).length;
    o.dialogHeadings = await headings(page);
    o.dialogAria = await page.locator('dialog.product-media__dialog').first().ariaSnapshot();
    o.dupIdsOpen = await dupIds(page);
    o.axeOpen = await axe(page, 'dialog.product-media__dialog');
    await page.screenshot({ path: `${dir}/dialog-${w}.png` });
    await browser.close();
  }
  // Vế 4
  {
    const { browser, page } = await openPreview({ path: '/products/qa-no-media?view=qa-main-product', viewport: { width: 1440, height: 900 } });
    await clean(page);
    out.v4nomedia = await page.evaluate(() => { const p = document.querySelector('.product-media__placeholder'); return { placeholder: !!p, ariaHidden: p && p.getAttribute('aria-hidden'), zoomBtn: document.querySelectorAll('button.product-media__zoom').length, dialog: document.querySelectorAll('dialog.product-media__dialog').length, html: p && p.outerHTML.slice(0, 200) }; });
    out.v4nomedia.axe = await axe(page, '.main-product');
    await browser.close();
  }
  {
    const { browser, page } = await openPreview({ path: '/products/qa-video?view=qa-main-product', viewport: { width: 1440, height: 900 } });
    await clean(page);
    out.v4video = await page.evaluate(() => [...document.querySelectorAll('.main-product iframe')].map((f) => ({ src: (f.getAttribute('src') || f.getAttribute('data-src') || '').slice(0, 90), title: f.getAttribute('title'), ariaLabel: f.getAttribute('aria-label'), inDialog: !!f.closest('dialog') })));
    out.v4videoAll = await page.evaluate(() => ({ videos: document.querySelectorAll('.main-product video').length, video_tags: [...document.querySelectorAll('.main-product video')].map((v) => v.getAttribute('aria-label') || v.getAttribute('title')) }));
    await page.evaluate(() => document.querySelector('.main-product').scrollIntoView({ block: 'center' })); await settle(page);
    out.v4video_axe = await axe(page, '.main-product');
    await browser.close();
  }
  fs.writeFileSync(`${dir}/result.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, (k, v) => (/aria|Aria/.test(k) && typeof v === 'string' ? undefined : v), 1).slice(0, 9000));
})().catch((e) => { console.error(e); process.exit(1); });
