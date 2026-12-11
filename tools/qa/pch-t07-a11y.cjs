/**
 * PRD-08c product-card-hover Task.07 AC-T07-A1 (env BROWSER=firefox|chromium, mặc định chromium): axe nghỉ/hover/Tab-vào-ô, bàn phím thẻ→icon→ô→drawer→Esc, trạng thái role=status, reflow 320.
 * Chạy từ tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t07-a11y.cjs <outDir> <axe|kb|status|zoom>
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, mode = 'axe'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PATHS = process.env.ONLY ? [process.env.ONLY] : ['/collections/all', '/?view=qa-product-card-hover'];
const EXCLUDE = '#preview-bar-iframe, #PBarNextFrameWrapper, iframe[id*="preview-bar"]';

async function open(path, vp) {
  const m = await openPreview({ path, viewport: vp, browserName: process.env.BROWSER || 'chromium' });
  const p = m.page;
  await p.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {});
  await p.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  await p.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-product-card]')];
    const g = cards.find((c) => c.querySelector('.product-card__size'));
    if (g) g.setAttribute('data-qa-grid', '');
    const a = cards.find((c) => c.querySelector('.product-card__icon--add'));
    if (a) a.setAttribute('data-qa-add', '');
    const by = (slug, attr) => { const l = document.querySelector(`[data-product-card] a[href*="${slug}"]`); const c = l && l.closest('[data-product-card]'); if (c) c.setAttribute(attr, ''); };
    by('short-sequinned-strappy-dress', 'data-qa-dress'); by('seashell-clutch-bag', 'data-qa-seashell');
  });
  return m;
}
const axeAll = async (p) => (await new AxeBuilder({ page: p }).exclude(EXCLUDE).withTags(TAGS).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) }));
const center = async (p, sel) => { await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await settle(p, sel); };
const hover = async (p, sel) => { await center(p, sel); const b = await p.locator(`${sel} .product-card__media`).first().boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(300); await settle(p, sel); };
const describe = (p) => p.evaluate(() => {
  const a = document.activeElement; if (!a || a === document.body) return { body: true };
  const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
  const hdr = [...document.querySelectorAll('header, .site-header, .shopify-section-group-header-group')].filter((h) => { const c = getComputedStyle(h); return (c.position === 'fixed' || c.position === 'sticky') && h.getBoundingClientRect().height > 0; })[0];
  const hb = hdr ? hdr.getBoundingClientRect() : null;
  let op = 1; for (let n = a; n; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity);
  return { tag: a.tagName, cls: String(a.className).slice(0, 60), name: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 40), tabindex: a.getAttribute('tabindex'), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
    outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor + ' off ' + cs.outlineOffset, boxShadow: cs.boxShadow.slice(0, 80), ancestorOpacity: +op.toFixed(2), focusVisible: a.matches(':focus-visible'),
    inViewport: r.top >= 0 && r.bottom <= innerHeight, header: hb ? { bottom: Math.round(hb.bottom), hidden: hdr.hasAttribute('data-hidden'), overlap: hb.bottom > r.top && hb.top < r.bottom } : null };
});

async function runAxe() {
  const res = {};
  for (const path of PATHS) for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 800 }]) {
    const key = `${path}@${vp.width}`; const { browser, page: p } = await open(path, vp); const r = (res[key] = {});
    r.rest = await axeAll(p);
    const T = (await p.locator('[data-qa-grid]').count()) ? '[data-qa-grid]' : '[data-qa-add]'; const TARGET = T === '[data-qa-grid]' ? '.product-card__size:not(:disabled)' : '.product-card__icon--add'; r.target = T;
    if (await p.locator(T).count()) {
      await hover(p, T); r.hover = await axeAll(p);
      await p.screenshot({ path: `${outDir}/hover-${path.includes('view') ? 'fx' : 'col'}-${vp.width}.png` });
      await p.evaluate((t) => (document.querySelector(t + ' a') || document.body).focus(), T);
      let k = 0; for (; k < 20; k++) { await p.keyboard.press('Tab'); if (await p.evaluate(({ t, g }) => document.activeElement.matches(t + ' ' + g), { t: T, g: TARGET })) break; }
      await center(p, T); await settle(p, T); r.tabsToCell = k + 1; r.cellFocus = await describe(p);
      r.tabCell = await axeAll(p);
    } else r.note = 'no grid card on page';
    console.log(key, 'rest', r.rest.length, 'hover', r.hover && r.hover.length, 'tabCell', r.tabCell && r.tabCell.length);
    await browser.close();
  }
  return res;
}

async function tabCard(p, sel, shot) {
  const log = [];
  await center(p, sel);
  await p.evaluate((s) => { const c = document.querySelector(s); const all = [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter((e) => e.tabIndex >= 0 && e.getClientRects().length); const i = all.findIndex((e) => c.contains(e)); (all[i - 1] || document.body).focus(); }, sel);
  for (let k = 0; k < 25; k++) {
    await p.keyboard.press('Tab'); await settle(p, sel);
    const inCard = await p.evaluate((s) => document.querySelector(s).contains(document.activeElement), sel);
    if (!inCard) break;
    const d = await describe(p); log.push(d);
    await p.screenshot({ path: `${outDir}/${shot}-tab${log.length}.png` });
  }
  return log;
}
async function enterFlow(p, sel, targetSel, tag) {
  const out = {};
  await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
  let posts = 0; const on = (r) => { if (/\/cart\/add/.test(r.url()) && r.method() === 'POST') posts++; }; p.on('request', on);
  await center(p, sel);
  await p.evaluate(({ s, t }) => { const el = document.querySelector(s + ' ' + t); window.__opener = el; el.focus(); }, { s: sel, t: targetSel });
  out.openerBefore = await describe(p);
  await p.keyboard.press('Enter');
  const dlg = await p.waitForSelector('dialog[open]', { timeout: 8000 }).catch(() => null);
  await p.waitForTimeout(500); await settle(p);
  out.posts = posts; out.drawerOpen = !!dlg;
  out.focusInDrawer = await p.evaluate(() => { const a = document.activeElement; const d = document.querySelector('dialog[open]'); return { inside: !!(d && d.contains(a)), tag: a.tagName, name: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 40) }; });
  await p.screenshot({ path: `${outDir}/drawer-${tag}.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); await settle(p);
  out.afterEsc = await p.evaluate(() => { const a = document.activeElement; return { dialogOpen: !!document.querySelector('dialog[open]'), isOpener: a === window.__opener, openerConnected: window.__opener.isConnected, tag: a.tagName, cls: String(a.className).slice(0, 60), name: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 40), cardSelf: !!a.closest('[data-product-card]') }; });
  out.afterEscDesc = await describe(p);
  await p.screenshot({ path: `${outDir}/after-esc-${tag}.png` });
  p.off('request', on); return out;
}
async function runKb() {
  const res = {};
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 800 }]) {
    const { browser, page: p } = await open('/collections/all', vp); const r = (res[vp.width] = {});
    r.positiveTabindex = await p.evaluate(() => [...document.querySelectorAll('[tabindex]')].filter((e) => +e.getAttribute('tabindex') > 0).map((e) => e.outerHTML.slice(0, 80)));
    r.zoneFocusable = await p.evaluate(() => [...document.querySelectorAll('.product-card__zone')].filter((z) => z.tabIndex >= 0 || z.getAttribute('aria-hidden') !== 'true').length);
    for (const [key, sel] of [['dress', '[data-qa-dress]'], ['seashell', '[data-qa-seashell]']]) {
      if (!(await p.locator(sel).count())) { r[key] = 'card not found'; continue; }
      r[key] = { tabOrder: await tabCard(p, sel, `kb-${key}-${vp.width}`) };
    }
    if (await p.locator('[data-qa-dress]').count()) r.dressEnter = await enterFlow(p, '[data-qa-dress]', '.product-card__size:not(:disabled)', `dress-${vp.width}`);
    if (await p.locator('[data-qa-seashell]').count()) r.seashellEnter = await enterFlow(p, '[data-qa-seashell]', '.product-card__icon--add', `seashell-${vp.width}`);
    // ô hết hàng
    r.soldOut = await p.evaluate(() => [...document.querySelectorAll('.product-card__size')].filter((c) => c.disabled).slice(0, 3).map((c) => ({ disabled: c.disabled, tabIndex: c.tabIndex, cls: c.className.slice(0, 60), label: c.textContent.trim() })));
    if (r.soldOut.length) {
      let posts = 0; p.on('request', (q) => { if (/\/cart\/add/.test(q.url()) && q.method() === 'POST') posts++; });
      await p.evaluate(() => { const c = [...document.querySelectorAll('.product-card__size')].find((x) => x.disabled); c.setAttribute('data-qa-so', ''); c.closest('[data-product-card]').setAttribute('data-qa-so-card', ''); });
      r.soldOutTab = await tabCard(p, '[data-qa-so-card]', `kb-soldout-${vp.width}`);
      r.soldOutFocusedDisabled = r.soldOutTab.some((d) => /product-card__size--sold|disabled/.test(d.cls) && /sold/i.test(d.cls));
      await p.evaluate(() => { const c = document.querySelector('[data-qa-so]'); c.removeAttribute('disabled'); }).catch(() => {});
      r.soldOutPostsAfterTabAndEnter = posts;
    }
    await browser.close();
  }
  return res;
}
async function runStatus() {
  const res = {};
  const setupMO = (p, sel) => p.evaluate((s) => { const el = document.querySelector(s + ' .product-card__status'); const act = el.closest('.product-card__action'); const t0 = performance.now(); window.__mo = [{ t: 0, text: el.textContent, role: el.getAttribute('role'), live: el.getAttribute('aria-live'), error: act.hasAttribute('data-error') }]; const log = () => window.__mo.push({ t: Math.round(performance.now() - t0), text: el.textContent, error: act.hasAttribute('data-error') }); new MutationObserver(log).observe(el, { childList: true, characterData: true, subtree: true }); new MutationObserver(log).observe(act, { attributes: true, attributeFilter: ['data-error'] }); }, sel);
  for (const kind of ['success', 'error']) {
    const { browser, page: p } = await open('/collections/all', { width: 1440, height: 900 }); const r = (res[kind] = {});
    await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    if (kind === 'success') await p.route('**/cart/add.js', async (route) => { await new Promise((x) => setTimeout(x, 1200)); await route.continue(); });
    else await p.route('**/cart/add.js', (route) => route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA khong du ton kho' }) }));
    const sel = '[data-qa-dress]'; await center(p, sel); await setupMO(p, sel);
    await p.evaluate((s) => document.querySelector(s + ' .product-card__size:not(:disabled)').focus(), sel);
    await p.keyboard.press('Enter'); await p.waitForTimeout(2500); await settle(p);
    r.mo = await p.evaluate(() => window.__mo);
    r.final = await p.evaluate((s) => { const el = document.querySelector(s + ' .product-card__status'); const act = el.closest('.product-card__action'); const cs = getComputedStyle(el); const rc = el.getBoundingClientRect(); return { text: el.textContent, hasDataError: act.hasAttribute('data-error'), display: cs.display, visibility: cs.visibility, opacity: cs.opacity, rect: [Math.round(rc.x), Math.round(rc.y), Math.round(rc.width), Math.round(rc.height)], color: cs.color, bg: cs.backgroundColor }; }, sel);
    await p.screenshot({ path: `${outDir}/status-${kind}.png` });
    if (kind === 'error') { r.axe = await new AxeBuilder({ page: p }).include(sel).withTags(TAGS).analyze().then((x) => x.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length }))); }
    await browser.close();
  }
  return res;
}
async function runZoom() {
  const res = {};
  for (const path of PATHS) {
    const { browser, page: p } = await open(path, { width: 320, height: 700 }); const r = (res[path] = {});
    r.rest = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bodySw: document.body.scrollWidth }));
    if (await p.locator('[data-qa-grid]').count()) {
      let posts = 0; p.on('request', (q) => { if (/\/cart\/add/.test(q.url()) && q.method() === 'POST') posts++; });
      await p.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
      await center(p, '[data-qa-grid]'); await p.evaluate(() => (document.querySelector('[data-qa-grid] a') || document.body).focus());
      let k = 0; for (; k < 20; k++) { await p.keyboard.press('Tab'); if (await p.evaluate(() => document.activeElement.matches('[data-qa-grid] .product-card__size:not(:disabled)'))) break; }
      await settle(p, '[data-qa-grid]'); r.tabsToCell = k + 1; r.cell = await describe(p);
      r.afterFocus = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      await p.screenshot({ path: `${outDir}/zoom-320-${path.includes('view') ? 'fx' : 'col'}.png` });
      await p.keyboard.press('Enter'); await p.waitForTimeout(1500); await settle(p);
      r.postsAfterEnter = posts; r.drawerOpen = await p.evaluate(() => !!document.querySelector('dialog[open]'));
      r.afterEnter = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    } else r.note = 'no grid card';
    await browser.close();
  }
  return res;
}

(async () => {
  const fn = { axe: runAxe, kb: runKb, status: runStatus, zoom: runZoom }[mode];
  const res = await fn();
  fs.writeFileSync(`${outDir}/result-${mode}.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
