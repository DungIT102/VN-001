/**
 * product-card-t07.cjs — PRD-08 AC-T07-A1 (Chromium; doi engine bang tham so 3): axe + luong ban phim.
 * Chay tu tools/: export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239; node qa/product-card-t07.cjs <outJson> [chromium|firefox]
 * Ma tran: 375/1440 x scheme (mac dinh + scheme thu hai: doi class .color-<id> tren the bao) x
 * mac dinh / focus (Tab vao the) / dang them (route add.js tre 2 s) / loi (route 422). Axe: the [data-product-card] + ca trang, moi muc + best-practice.
 * Ban phim: thu tu Tab tren the co carousel + Add, the "Choose options"; Enter/Space; Esc dong drawer, focus tra ve.
 */
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const out = process.argv[2];
const engine = process.argv[3] || 'chromium';
if (!out) { console.error('usage: node qa/product-card-t07.cjs <outJson> [engine]'); process.exit(2); }
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const fmt = (v) => v.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) }));

(async () => {
  const R = { engine, date: new Date().toISOString(), matrix: [], keyboard: {}, notes: {} };
  for (const [vw, vh, mobile] of [[1440, 900, false], [375, 812, true]]) {
    const { browser, context, page } = await openPreview({ path: '/?view=qa-product-card', browserName: engine, viewport: { width: vw, height: vh }, contextOptions: mobile && engine === 'chromium' ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
    try {
      const origin = new URL(page.url()).origin;
      await page.evaluate(() => { document.querySelector('newsletter-popup,#NewsletterPopup')?.remove(); });
      await context.request.post(origin + '/cart/clear.js');
      const info = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('.product-card')];
        const quick = cards.find((c) => c.querySelector('form[data-product-card-form]'));
        const carQ = cards.find((c) => c.querySelector('.carousel__track') && c.querySelector('form[data-product-card-form]'));
        const opts = cards.find((c) => !c.querySelector('form[data-product-card-form]') && c.querySelector('a.product-card__button, .product-card__button'));
        (carQ || quick).id = 'qa-card'; if (opts) opts.id = 'qa-opts';
        const ids = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch (e) { return []; } }).map((r) => r.selectorText).filter((t) => t && /\.color-[\w-]+/.test(t)).map((t) => (t.match(/\.color-[\w-]+/) || [])[0]);
        const cur = [...new Set(ids)];
        const wrap = document.querySelector('#qa-card').closest('[class*="color-"]');
        return { schemes: cur, wrapClass: wrap && wrap.className, hasCarousel: !!carQ, hasOpts: !!opts };
      });
      R.notes[vw] = info;
      const schemes = [{ name: 'scheme-default', cls: null }];
      const other = info.schemes.find((c) => !(info.wrapClass || '').includes(c.slice(1)));
      if (other) schemes.push({ name: 'scheme-alt ' + other, cls: other.slice(1) });
      for (const sc of schemes) {
        await page.evaluate(({ cls, orig }) => {
          const el = document.body; const target = document.querySelector('#qa-card').closest('[class*="color-"]') || document.body;
          if (cls) { target.dataset.qaOrig = target.className; target.className = target.className.replace(/color-[\w-]+/g, '') + ' ' + cls; }
          else if (target.dataset.qaOrig) target.className = target.dataset.qaOrig;
        }, { cls: sc.cls });
        const card = page.locator('#qa-card');
        const axe = async () => {
          const a = await new AxeBuilder({ page }).include('#qa-card').withTags(TAGS).analyze();
          const w = await new AxeBuilder({ page }).withTags(TAGS).analyze();
          return { card: fmt(a.violations), cardCount: a.violations.length, page: fmt(w.violations), pageCount: w.violations.length };
        };
        const rec = async (state, extra) => { const r = await axe(); R.matrix.push({ viewport: vw, scheme: sc.name, state, cardViolations: r.cardCount, pageViolations: r.pageCount, cardIds: r.card.map((x) => x.id), pageIds: r.page.map((x) => x.id), detail: r.pageCount || r.cardCount ? { card: r.card, page: r.page } : undefined, ...extra }); };
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await rec('default');
        // focus: Tab vao the
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); });
        await page.evaluate(() => { const c = document.querySelector('#qa-card'); const f = c.querySelector('a,button,[tabindex="0"]'); f.focus({ focusVisible: true }); });
        await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
        await rec('focus', { focused: await page.evaluate(() => { const e = document.activeElement; return e.tagName + '.' + e.className; }) });
        // adding
        const btn = card.locator('form[data-product-card-form] button.product-card__button');
        if (await btn.count()) {
          await page.route('**/cart/add.js', (r) => setTimeout(() => r.continue().catch(() => {}), 2000));
          if (!mobile) await card.hover();
          await btn.click();
          await page.waitForFunction(() => document.querySelector('#qa-card button.product-card__button')?.hasAttribute('data-loading'), null, { timeout: 3000 }).catch(() => {});
          await rec('adding', { loading: await btn.evaluate((b) => b.hasAttribute('data-loading')) });
          await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 8000 }).catch(() => {});
          await page.keyboard.press('Escape'); await page.waitForTimeout(500);
          await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close && d.close()));
          await page.unroute('**/cart/add.js');
          // error 422
          await page.route('**/cart/add.js', (r) => r.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'QA sample: all 3 items are in your cart.' }) }));
          if (!mobile) await card.hover();
          await btn.click();
          await page.waitForFunction(() => document.querySelector('#qa-card .product-card__action[data-error]'), null, { timeout: 5000 }).catch(() => {});
          await page.waitForTimeout(500);
          await rec('error', { errText: await page.evaluate(() => document.querySelector('#qa-card .product-card__status')?.textContent.trim()) });
          await page.unroute('**/cart/add.js');
          await page.reload(); await page.evaluate(() => { document.querySelector('newsletter-popup,#NewsletterPopup')?.remove(); document.querySelector('.product-card:has(form[data-product-card-form] ):has(.carousel__track)') || 0; const cards = [...document.querySelectorAll('.product-card')]; const q = cards.find((c) => c.querySelector('.carousel__track') && c.querySelector('form[data-product-card-form]')) || cards.find((c) => c.querySelector('form[data-product-card-form]')); q.id = 'qa-card'; const o = cards.find((c) => !c.querySelector('form[data-product-card-form]')); if (o) o.id = 'qa-opts'; });
        }
      }
      // ---- keyboard (chi 1440 + 375 deu chay; tren viewport hien tai)
      const K = R.keyboard[vw] = {};
      const tabOrder = async (sel, max) => {
        await page.evaluate((s) => { const c = document.querySelector(s); c.scrollIntoView({ block: 'center' }); document.getElementById('qa-anchor')?.remove(); const an = document.createElement('button'); an.id = 'qa-anchor'; an.textContent = 'anchor'; an.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0'; c.parentElement.insertBefore(an, c); an.focus(); }, sel);
        const seq = [];
        for (let i = 0; i < max; i++) {
          await page.keyboard.press('Tab');
          const d = await page.evaluate((s) => { const e = document.activeElement; const c = document.querySelector(s); const r = e.getBoundingClientRect(); const hh = (document.querySelector('header')?.getBoundingClientRect().bottom) || 0; return { inside: c.contains(e), tag: e.tagName.toLowerCase(), cls: (e.className + '').slice(0, 50), name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), top: Math.round(r.top), headerBottom: Math.round(hh), role: e.getAttribute('role') }; }, sel);
          if (!d.inside && seq.length) { seq.push({ left: true, ...d }); break; }
          if (d.inside) seq.push(d);
        }
        return seq;
      };
      K.cardTab = await tabOrder('#qa-card', 12);
      K.cardTabInsideCount = K.cardTab.filter((x) => x.inside).length;
      if (await page.locator('#qa-opts').count()) { K.optsTab = await tabOrder('#qa-opts', 10); K.optsTabInsideCount = K.optsTab.filter((x) => x.inside).length; }
      // Shift+Tab back out
      const back = await page.evaluate(() => { const c = document.querySelector('#qa-card'); const f = c.querySelector('a,button,[tabindex="0"]'); f.focus(); return 1; });
      await page.keyboard.press('Shift+Tab');
      K.shiftTabLeaves = await page.evaluate(() => !document.querySelector('#qa-card').contains(document.activeElement));
      // Enter/Space on Add + drawer + Esc
      const btn = page.locator('#qa-card form[data-product-card-form] button.product-card__button');
      for (const key of ['Enter', 'Space']) {
        await context.request.post(origin + '/cart/clear.js');
        await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close && d.close()));
        await btn.focus();
        await page.keyboard.press(key === 'Space' ? ' ' : 'Enter');
        const opened = await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
        const inDrawer = await page.evaluate(() => document.querySelector('cart-drawer dialog[open]')?.contains(document.activeElement) || false);
        // trap check: Tab 12 times, focus stays in dialog
        let stays = true; for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); const s = await page.evaluate(() => document.querySelector('cart-drawer dialog[open]')?.contains(document.activeElement)); if (!s) { stays = await page.evaluate(() => 'LEFT->' + document.activeElement.tagName + '.' + document.activeElement.className); break; } }
        await page.keyboard.press('Escape'); await page.waitForTimeout(600);
        const after = await page.evaluate(() => { const e = document.activeElement; return { closed: !document.querySelector('dialog[open]'), tag: e.tagName, cls: (e.className + '').slice(0, 60), inCard: !!e.closest('#qa-card'), text: (e.textContent || '').trim().slice(0, 30) }; });
        K['add' + key] = { opened, focusInDrawer: inDrawer, tabCyclesInsideDialog: stays, afterEsc: after };
      }
      // carousel track name
      K.track = await page.evaluate(() => { const t = document.querySelector('#qa-card .carousel__track'); if (!t) return null; return { tabindex: t.getAttribute('tabindex'), role: t.getAttribute('role'), ariaLabel: t.getAttribute('aria-label'), live: t.getAttribute('aria-live') }; });
      K.trackAria = await page.locator('#qa-card').ariaSnapshot();
    } catch (e) { R.notes['err' + vw] = String(e).slice(0, 400); }
    await browser.close();
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  for (const m of R.matrix) console.log(m.viewport, m.scheme, m.state, 'card', m.cardViolations, 'page', m.pageViolations, (m.pageIds || []).join(','));
  console.log(JSON.stringify(R.keyboard, null, 0).slice(0, 3500));
  console.log(JSON.stringify(R.notes));
})().catch((e) => { console.error('ERR', e); process.exit(1); });
