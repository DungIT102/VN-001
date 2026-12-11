/**
 * PRD-08c product-card-hover Task.04 AC-T04-A1: status live region (MutationObserver, keyboard), reduced-motion, axe (loading + error, 1440/375), contrast, forced-colors.
 * Chạy từ tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t04-a11y.cjs <outDir> [cardIndex=17]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, cardArg = '17'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
const rgb = (s) => (String(s).match(/rgba?\(([^)]+)\)/) || [, '0,0,0'])[1].split(',').slice(0, 3).map((n) => parseFloat(n));
const SEL = '[data-qa17]';
const axe = async (page) => (await new AxeBuilder({ page }).include(SEL).withTags(TAGS).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 2).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 200) }));

async function setup(vp) {
  const m = await openPreview({ path: '/collections/all', viewport: vp });
  const p = m.page;
  await p.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {});
  await p.evaluate(() => { document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()); return fetch('/cart/clear.js', { method: 'POST' }); });
  const posts = [];
  p.on('request', (r) => { if (/\/cart\/add/.test(r.url()) && r.method() === 'POST') posts.push(Date.now()); });
  await p.evaluate((i) => { const c = document.querySelectorAll('[data-product-card]')[i]; c.setAttribute('data-qa17', ''); c.scrollIntoView({ block: 'center' }); }, +cardArg);
  await settle(p);
  return { ...m, posts };
}
const hoverCard = async (p) => {
  const media = await p.locator(`${SEL} .product-card__media`).first().boundingBox();
  await p.mouse.move(media.x + media.width / 2, media.y + media.height / 2);
  await p.waitForTimeout(300); await settle(p, SEL);
};
const cellInfo = (p) => p.evaluate(() => {
  const b = document.querySelector('[data-qa17] .product-card__size[data-loading]') || document.querySelector('[data-qa17] .product-card__size:not(:disabled)');
  const cs = getComputedStyle(b), bf = getComputedStyle(b, '::before'), af = getComputedStyle(b, '::after');
  return { loading: b.hasAttribute('data-loading'), ariaDisabled: b.getAttribute('aria-disabled'), disabledProp: b.disabled, bg: cs.backgroundColor, beforeBg: bf.backgroundColor, afterBg: af.backgroundColor, beforeAnim: bf.animationName, afterAnim: af.animationName, beforeAnimDur: bf.animationDuration, focused: document.activeElement === b };
});
const installMO = (p) => p.evaluate(() => {
  const s = document.querySelector('[data-qa17] .product-card__status'); window.__mo = [{ t: 0, text: s.textContent, init: true }]; const t0 = performance.now();
  new MutationObserver(() => { const a = document.activeElement; window.__mo.push({ t: Math.round(performance.now() - t0), text: s.textContent, focusOnSize: !!(a && a.matches && a.matches('.product-card__size')), focusLoading: !!(a && a.hasAttribute && a.hasAttribute('data-loading')) }); }).observe(s, { childList: true, characterData: true, subtree: true });
});
const tabToSize = async (p) => {
  await p.evaluate(() => (document.querySelector('[data-qa17] a') || document.querySelector('[data-qa17]')).focus());
  for (let k = 0; k < 20; k++) {
    await p.keyboard.press('Tab'); await settle(p, SEL);
    if (await p.evaluate(() => { const a = document.activeElement; return a.matches('[data-qa17] .product-card__size:not(:disabled)'); })) return k + 1;
  }
  return -1;
};

(async () => {
  const res = { card: +cardArg };
  // ---------- Vế 1 + 2 + axe loading @1440
  {
    const { browser, page: p, posts } = await setup({ width: 1440, height: 900 });
    let release; const gate = new Promise((r) => (release = r)); let hits = 0;
    await p.route('**/cart/add.js', async (route) => { hits++; await gate; await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
    await installMO(p);
    const v1 = (res.v1_success = {});
    v1.tabsToCell = await tabToSize(p);
    await settle(p, SEL);
    await p.screenshot({ path: `${outDir}/kb-focus-1440.png` });
    await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    v1.duringState = await cellInfo(p);
    await p.keyboard.press('Enter'); await p.keyboard.press('Space'); await p.waitForTimeout(150);
    v1.afterExtraKeys = { postsSoFar: posts.length, routeHits: hits, state: await cellInfo(p) };
    // reduced-motion trong khi loading (vế 2)
    const anims = () => p.evaluate(() => document.querySelector('[data-qa17]').getAnimations({ subtree: true }).map((a) => ({ name: a.animationName || a.transitionProperty || '', dur: a.effect.getTiming().duration, iter: a.effect.getTiming().iterations, state: a.playState })));
    res.v2 = { normalAnimations: await anims(), normalCell: await cellInfo(p) };
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(200);
    res.v2.reducedAnimations = await anims(); res.v2.reducedCell = await cellInfo(p);
    res.v2.longRunningAnim = res.v2.reducedAnimations.filter((a) => a.dur > 10 && a.state === 'running');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    // contrast + axe loading 1440
    const ci = await cellInfo(p);
    res.contrastDots = { cellBg: ci.bg, beforeBg: ci.beforeBg, afterBg: ci.afterBg, ratioBefore: cr(rgb(ci.beforeBg), rgb(ci.bg)), ratioAfter: cr(rgb(ci.afterBg), rgb(ci.bg)) };
    await p.evaluate(() => document.querySelector('[data-qa17]').scrollIntoView({ block: 'center' })); await settle(p, SEL);
    res.axeLoading1440 = await axe(p);
    await p.screenshot({ path: `${outDir}/loading-1440.png` });
    // forced-colors trong loading
    await p.emulateMedia({ forcedColors: 'active' }); await settle(p, SEL);
    const fc = await cellInfo(p);
    res.forcedLoading = { ...fc, ratioBefore: cr(rgb(fc.beforeBg), rgb(fc.bg)) };
    await p.screenshot({ path: `${outDir}/loading-forced-1440.png` });
    await p.emulateMedia({ forcedColors: 'none' });
    release();
    await p.waitForFunction(() => !document.querySelector('[data-qa17] [data-loading]'), null, { timeout: 12000 }).catch(() => {});
    await p.waitForTimeout(300);
    v1.mo = await p.evaluate(() => window.__mo);
    v1.postsTotal = posts.length; v1.routeHits = hits;
    await browser.close();
  }
  // ---------- Vế 1 lỗi 422 qua Space + hộp lỗi + axe error @1440 / 375
  for (const vp of [{ width: 1440, height: 900, n: '1440' }, { width: 375, height: 800, n: '375' }]) {
    const { browser, page: p, posts } = await setup(vp);
    let hits = 0;
    await p.route('**/cart/add.js', (route) => { hits++; route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA khong du ton kho' }) }); });
    await installMO(p);
    const r = (res['error_' + vp.n] = {});
    if (vp.n === '1440') { r.tabsToCell = await tabToSize(p); await p.keyboard.press('Space'); }
    else { await hoverCard(p); const c = p.locator(`${SEL} .product-card__size:not(:disabled)`).nth(1); const b = await c.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
    await p.locator(`${SEL} .product-card__action[data-error]`).first().waitFor({ timeout: 5000 }).catch(() => {});
    await p.evaluate(() => document.querySelector('[data-qa17]').scrollIntoView({ block: 'center' })); await settle(p, SEL);
    r.mo = await p.evaluate(() => window.__mo); r.hits = hits; r.posts = posts.length;
    r.focusAfter = await p.evaluate(() => ({ cls: document.activeElement.className.toString().slice(0, 50), onSize: document.activeElement.matches('.product-card__size') }));
    r.box = await p.evaluate(() => { const s = document.querySelector('[data-qa17] .product-card__status'); const c = getComputedStyle(s), b = s.getBoundingClientRect(), cb = document.querySelector('[data-qa17]').getBoundingClientRect(); return { text: s.textContent, color: c.color, bg: c.backgroundColor, border: c.borderTopColor, rect: [b.x, b.y, b.width, b.height], card: [cb.x, cb.y, cb.width, cb.height], fs: c.fontSize }; });
    r.contrast = { text: cr(rgb(r.box.color), rgb(r.box.bg)), borderVsBg: cr(rgb(r.box.border), rgb(r.box.bg)) };
    r.axe = await axe(p);
    await p.screenshot({ path: `${outDir}/error-${vp.n}.png` });
    if (vp.n === '1440') {
      await p.emulateMedia({ forcedColors: 'active' }); await settle(p, SEL);
      r.forced = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('[data-qa17] .product-card__status')); return { color: c.color, bg: c.backgroundColor, border: c.borderTopColor, bw: c.borderTopWidth, bs: c.borderTopStyle }; });
      await p.screenshot({ path: `${outDir}/error-forced-1440.png` });
      await p.emulateMedia({ forcedColors: 'none' });
    }
    await browser.close();
  }
  // ---------- axe loading @375
  {
    const { browser, page: p } = await setup({ width: 375, height: 800 });
    let release; const gate = new Promise((r) => (release = r));
    await p.route('**/cart/add.js', async (route) => { await gate; await route.continue(); });
    await hoverCard(p);
    const c = p.locator(`${SEL} .product-card__size:not(:disabled)`).nth(1); const b = await c.boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await p.locator(`${SEL} .product-card__size[data-loading]`).first().waitFor({ timeout: 3000 }).catch(() => {});
    await p.evaluate(() => document.querySelector('[data-qa17]').scrollIntoView({ block: 'center' })); await settle(p, SEL);
    res.loading375 = await cellInfo(p);
    res.axeLoading375 = await axe(p);
    await p.screenshot({ path: `${outDir}/loading-375.png` });
    release(); await browser.close();
  }
  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e.stack); process.exit(1); });
