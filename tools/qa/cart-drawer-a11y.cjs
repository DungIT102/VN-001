/**
 * cart-drawer-a11y.cjs — PRD-07 AC-T01-A1: giỏ 3 dòng + rỗng; trang qa (showModal qua evaluate) và /cart:
 * id trùng, ariaSnapshot, tên nút/link/ảnh, heading, list, axe (tag wcag2a/2aa/21aa/22aa/best-practice).
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/cart-drawer-a11y.cjs <outFile.json> [engine]
 */
const fs = require('fs');
const { openPreview, STORE, THEME_ID } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const EXC = ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function axe(page, include) {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include); else for (const e of EXC) b = b.exclude(e);
  const r = await b.analyze();
  return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 160)) }));
}

async function inspect(page, rootSel) {
  return page.evaluate((rootSel) => {
    const root = document.querySelector(rootSel);
    if (!root) return null;
    const q = (s) => [...root.querySelectorAll(s)];
    const lbl = (e) => { const ids = e.getAttribute('aria-labelledby'); return e.getAttribute('aria-label') || (ids ? ids.split(' ').map(i => (document.getElementById(i) || {}).textContent || '').join(' ').trim() : null); };
    return {
      root: { tag: root.tagName, id: root.id, label: lbl(root), labelledby: root.getAttribute('aria-labelledby'), ariaModal: root.getAttribute('aria-modal') },
      headings: q('h1,h2,h3,h4,h5,h6,[role=heading]').map(h => h.tagName + ' ' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 60)),
      lists: q('ul,ol,[role=list]').map(l => l.tagName + (l.getAttribute('role') ? '[role=' + l.getAttribute('role') + ']' : '') + ' li=' + l.querySelectorAll(':scope>li').length),
      images: q('img').map(i => ({ alt: i.getAttribute('alt'), src: (i.currentSrc || i.src).slice(-40), w: i.getAttribute('width'), h: i.getAttribute('height'), loading: i.getAttribute('loading'), inLink: !!i.closest('a'), linkText: i.closest('a') ? i.closest('a').textContent.trim().slice(0, 40) : null })),
      buttons: q('button,[role=button],input[type=submit]').map(b => ({ html: b.outerHTML.slice(0, 260), name: lbl(b) || b.textContent.trim().replace(/\s+/g, ' '), type: b.type, hidden: !!b.closest('[hidden]') })),
      links: q('a').map(a => ({ href: a.getAttribute('href'), name: lbl(a) || a.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), html: a.outerHTML.slice(0, 200) })),
      inputs: q('input,textarea,select').map(i => ({ type: i.type, name: i.name, label: lbl(i) || (i.labels && [...i.labels].map(l => l.textContent.trim()).join('|')), id: i.id, describedby: i.getAttribute('aria-describedby') })),
      liveRegions: q('[aria-live],[role=status],[role=alert]').map(e => e.tagName + ' ' + (e.getAttribute('aria-live') || e.getAttribute('role'))),
    };
  }, rootSel);
}
const dups = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[id]').forEach(e => c[e.id] = (c[e.id] || 0) + 1); return Object.entries(c).filter(([, n]) => n > 1); });

async function go(page, path) {
  let r;
  for (let t = 0; t < 5; t++) {
    r = await page.goto(STORE + path + (path.includes('?') ? '&' : '?') + 'preview_theme_id=' + THEME_ID, { waitUntil: 'load' });
    if (r.status() !== 429) break;
    await sleep(15000);
  }
  return r.status();
}

(async () => {
  const out = process.argv[2], eng = process.argv[3] || 'chromium';
  const R = {};
  const { browser, page, status } = await openPreview({ path: '/?view=qa-cart-drawer', browserName: eng, viewport: { width: 1280, height: 900 } });
  R.status = status;
  for (const state of ['lines3', 'empty']) {
    const S = {};
    if (state === 'lines3') S.cart = (await seedCart(page, { lines: 3 })).items.map(i => i.product_title + '/' + i.variant_title + ' x' + i.quantity);
    else { await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })); S.cart = []; }
    await sleep(2000);
    S.qaStatus = await go(page, '/?view=qa-cart-drawer');
    S.qaDialogs = await page.evaluate(() => [...document.querySelectorAll('dialog')].map(d => d.id + ' | ' + d.className));
    S.qaDups = await dups(page);
    const dsel = await page.evaluate(() => { const d = [...document.querySelectorAll('dialog')].find(d => /cart/i.test(d.id + d.className)); return d ? (d.id ? 'dialog#' + CSS.escape(d.id) : 'dialog.' + d.className.split(' ')[0]) : null; });
    S.dialogSel = dsel;
    if (dsel) {
      S.beforeOpen = await inspect(page, dsel);
      await page.evaluate((s) => document.querySelector(s).showModal(), dsel);
      await sleep(500);
      S.open = await inspect(page, dsel);
      S.dialogAria = await page.locator(dsel).ariaSnapshot();
      S.axeDialogOpen = await axe(page, dsel);
      S.axePageDialogOpen = await axe(page);
      await page.evaluate((s) => document.querySelector(s).close(), dsel);
    }
    S.axePageClosed = await axe(page);
    await sleep(3000);
    S.cartStatus = await go(page, '/cart');
    S.cartDups = await dups(page);
    S.cartInspect = await inspect(page, 'main');
    S.cartAria = await page.locator('main').first().ariaSnapshot().catch(e => e.message);
    S.cartAllH = await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => h.tagName + ' ' + h.textContent.trim().slice(0, 50)));
    S.axeCart = await axe(page);
    R[state] = S;
    await sleep(3000);
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log('ok', out);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
