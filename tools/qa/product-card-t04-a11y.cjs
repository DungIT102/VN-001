/**
 * product-card-t04-a11y.cjs — PRD-08 AC-T04-A1: status aria-live (MutationObserver), dang them khong chi bang mau, axe, forced-colors, tuong phan.
 * Chay tu tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1; node qa/product-card-t04-a11y.cjs <outDir>
 * Pha: adding (route tre 3 s -> thanh cong, quan sat adding->added truoc dialog[open]), 422, abort; x 1440 / 375; axe (the + ca trang), forced-colors anh.
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const outDir = process.argv[2];
if (!outDir) { console.error('usage: node qa/product-card-t04-a11y.cjs <outDir>'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const lum = (c) => { const f = (u) => { u /= 255; return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parse = (s) => (s.match(/[\d.]+/g) || []).slice(0, 4).map(Number);

(async () => {
  const all = {};
  for (const [vw, vh, mobile] of [[1440, 900, false], [375, 812, true]]) {
    const { browser, context, page } = await openPreview({ path: '/?view=qa-product-card', browserName: 'chromium', viewport: { width: vw, height: vh }, contextOptions: mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
    const R = all[vw] = { phases: {} };
    try {
      const origin = new URL(page.url()).origin;
      await page.evaluate(() => { document.querySelector('newsletter-popup,#NewsletterPopup')?.remove(); });
      await context.request.post(origin + '/cart/clear.js');
      await page.evaluate(() => { const c = document.querySelector('.product-card:has(form[data-product-card-form])'); c.id = 'qa-card'; });
      const card = page.locator('#qa-card');
      const btn = card.locator('form[data-product-card-form] button.product-card__button');
      const installObs = () => page.evaluate(() => {
        window.__log = []; const t0 = performance.now(); window.__t0 = t0;
        const s = document.querySelector('#qa-card .product-card__status');
        const snap = (why) => { const cs = getComputedStyle(s); let hid = false, el = s; while (el) { if (el.getAttribute && (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('inert'))) hid = true; el = el.parentElement; } window.__log.push({ t: Math.round(performance.now() - t0), why, text: s.textContent.trim(), display: cs.display, visibility: cs.visibility, opacity: cs.opacity, ariaHiddenOrInertAncestor: hid, dialogOpen: document.querySelectorAll('dialog[open]').length, attrs: ['data-adding', 'data-added', 'data-failed'].filter((a) => s.hasAttribute(a)) }); };
        new MutationObserver(() => snap('status-mutation')).observe(s, { childList: true, characterData: true, subtree: true, attributes: true });
        new MutationObserver(() => { if (document.querySelector('dialog[open]')) snap('dialog-open'); }).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
      });
      const state = () => page.evaluate(() => {
        const c = document.querySelector('#qa-card'); const b = c.querySelector('button.product-card__button'); const s = c.querySelector('.product-card__status'); const a = c.querySelector('.product-card__action');
        const cs = getComputedStyle(s), bs = getComputedStyle(b);
        // effective background: walk up until non-transparent
        let el = s, bg = cs.backgroundColor; while (el && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { el = el.parentElement; bg = el ? getComputedStyle(el).backgroundColor : 'rgb(255,255,255)'; }
        const r = s.getBoundingClientRect(); let hid = false, e = s; while (e) { if (e.getAttribute && (e.getAttribute('aria-hidden') === 'true' || e.hasAttribute('inert'))) hid = true; e = e.parentElement; }
        return { text: s.textContent.trim(), role: s.getAttribute('role'), live: s.getAttribute('aria-live'), display: cs.display, visibility: cs.visibility, opacity: cs.opacity, color: cs.color, bgEffective: bg, border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, rect: { w: Math.round(r.width), h: Math.round(r.height) }, ariaHiddenOrInert: hid, btnAriaDisabled: b.getAttribute('aria-disabled'), btnLoading: b.hasAttribute('data-loading'), btnCursor: bs.cursor, btnOpacity: bs.opacity, actionError: a.hasAttribute('data-error'), btnText: b.textContent.trim() };
      });
      const axeRun = async (label) => {
        const scoped = await new AxeBuilder({ page }).include('#qa-card').withTags(TAGS).analyze();
        const whole = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const f = (v) => v.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
        return { cardViolations: f(scoped.violations), cardCount: scoped.violations.length, pageViolations: f(whole.violations), pageCount: whole.violations.length };
      };
      const shots = async (name) => {
        const clip = await card.boundingBox();
        await page.screenshot({ path: `${outDir}/t04-${vw}-${name}-normal.png`, clip });
        await page.emulateMedia({ forcedColors: 'active' }); await page.waitForTimeout(250);
        const clip2 = await card.boundingBox();
        await page.screenshot({ path: `${outDir}/t04-${vw}-${name}-forced.png`, clip: clip2 });
        const forced = await state();
        await page.emulateMedia({ forcedColors: 'none' }); await page.waitForTimeout(250);
        return forced;
      };
      const trigger = async () => { await card.scrollIntoViewIfNeeded(); if (!mobile) await card.hover(); await btn.click(); };

      // ---- adding / success
      await installObs();
      await page.route('**/cart/add.js', (r) => setTimeout(() => r.continue().catch(() => {}), 3000));
      await trigger();
      await page.waitForFunction(() => document.querySelector('#qa-card button.product-card__button').hasAttribute('data-loading'), null, { timeout: 3000 });
      await page.waitForTimeout(400);
      const P = R.phases.adding = {};
      P.state = await state();
      P.buttonAria = await btn.ariaSnapshot();
      P.cardAria = await card.ariaSnapshot();
      P.axe = await axeRun('adding');
      P.forcedState = await shots('adding');
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 8000 }).catch((e) => { P.dialogErr = String(e).slice(0, 100); });
      await page.waitForTimeout(500);
      P.timeline = await page.evaluate(() => window.__log);
      P.stateAfter = await state();
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      await page.unroute('**/cart/add.js');

      // ---- errors
      const cases = [
        ['422', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA sample: all 3 items are in your cart.' }) })],
        ['abort', (r) => r.abort('failed')],
      ];
      for (const [name, h] of cases) {
        const E = R.phases[name] = {};
        await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close && d.close()));
        await installObs();
        await page.route('**/cart/add.js', (r) => h(r));
        await trigger();
        await page.waitForFunction(() => document.querySelector('#qa-card .product-card__action[data-error]'), null, { timeout: 5000 });
        await page.waitForTimeout(600);
        E.state = await state();
        const sc = parse(E.state.color), bg = parse(E.state.bgEffective);
        E.contrast = { color: E.state.color, bg: E.state.bgEffective, ratio: +ratio(sc, bg).toFixed(2), bgAlpha: bg[3] };
        E.cardAria = await card.ariaSnapshot();
        E.axe = await axeRun(name);
        E.forcedState = await shots(name);
        E.timeline = await page.evaluate(() => window.__log);
        await page.unroute('**/cart/add.js');
      }
    } catch (e) { R.error = String(e).slice(0, 500); }
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/product-card-t04-a11y.json`, JSON.stringify(all, null, 1));
  for (const vw of Object.keys(all)) for (const [k, p] of Object.entries(all[vw].phases)) console.log(vw, k, JSON.stringify({ text: p.state.text, role: p.state.role, vis: p.state.visibility + '/' + p.state.display + '/' + p.state.opacity, hid: p.state.ariaHiddenOrInert, cardAxe: p.axe.cardCount, pageAxe: p.axe.pageCount, contrast: p.contrast && p.contrast.ratio, tl: (p.timeline || []).map((x) => x.t + ':' + x.why + ':' + x.text + ':d' + x.dialogOpen).join(' | ') }));
  for (const vw of Object.keys(all)) if (all[vw].error) console.log(vw, 'ERROR', all[vw].error);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
