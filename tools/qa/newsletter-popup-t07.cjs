// PRD-10 T07-A1. Run from C:/Users/Le Dung/Desktop/VN-003/tools: node <this> <engine> <outDir>
const fs = require('fs');
const path = require('path');
const T = 'C:/Users/Le Dung/Desktop/VN-003/tools/';
const { openPreview, STORE, safeGoto } = require(T + 'qa/preview.cjs');
const AxeBuilder = require(T + 'node_modules/@axe-core/playwright').default || require(T + 'node_modules/@axe-core/playwright');
const engine = process.argv[2] || 'chromium';
const outDir = process.argv[3];
fs.mkdirSync(outDir, { recursive: true });
const R = { engine, cells: [], posts: [] };
const INIT = `localStorage.removeItem('stf-newsletter-dismissed');localStorage.removeItem('stf-newsletter-subscribed');`;
const desc = () => { const a = document.activeElement; if (!a) return null; const r = a.getBoundingClientRect(); return a.tagName + (a.id ? '#' + a.id : '') + '.' + String(a.className).split(' ')[0] + ' inDialog=' + !!a.closest('newsletter-popup dialog') + ' visible=' + (r.width > 0 && r.height > 0); };
const isOpen = (p) => p.evaluate(() => !!document.querySelector('newsletter-popup dialog')?.open);

async function mk(ctx, state, { reduced } = {}) {
  const page = await ctx.newPage();
  await page.route(/\/contact(\?|$)/, (r) => r.request().method() === 'POST' ? r.abort() : r.continue());
  await page.addInitScript(INIT);
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: Date.now() });
  await safeGoto(page, STORE + (state === 'success' ? '/?customer_posted=true' : '/'), { waitUntil: 'load' });
  let link = null;
  if (state === 'open') {
    for (let i = 0; i < 12 && !link; i++) {
      await page.keyboard.press('Tab');
      link = await page.evaluate(() => { const a = document.activeElement; if (a && a.tagName === 'A' && a.closest('header, .shopify-section-group-header-group')) { a.setAttribute('data-qa-prev', '1'); return a.getAttribute('href'); } return null; });
    }
    for (let i = 0; i < 30 && !(await isOpen(page)); i++) { await page.clock.runFor(250); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); }
  } else if (state === 'error') {
    await page.evaluate(() => {
      const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true);
      const i = c.querySelector('#NewsletterPopup-Email');
      i.setAttribute('value', 'bad@x'); i.value = 'bad@x'; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'NewsletterPopup-Error'); i.setAttribute('autofocus', '');
      const err = document.createElement('p'); err.id = 'NewsletterPopup-Error'; err.className = 'newsletter-popup__error body-xs'; err.textContent = 'Please enter a valid email.';
      i.after(err); c.setAttribute('data-posted', 'error'); c.querySelector('dialog').setAttribute('open', ''); e.replaceWith(c);
    });
    await page.waitForFunction(() => document.querySelector('newsletter-popup dialog')?.matches(':modal'), null, { timeout: 4000 }).catch(() => {});
  } else {
    await page.waitForFunction(() => document.querySelector('newsletter-popup dialog')?.matches(':modal'), null, { timeout: 4000 }).catch(() => {});
  }
  return { page, link };
}

const forcedProbe = () => {
  const d = document.querySelector('newsletter-popup dialog'); const i = document.getElementById('NewsletterPopup-Email');
  const b = d.querySelector('button[type=submit]'); const x = d.querySelector('.overlay-dialog__close');
  const g = (el) => { if (!el) return null; const c = getComputedStyle(el); return { border: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, outline: c.outlineWidth + ' ' + c.outlineStyle + ' ' + c.outlineColor, bg: c.backgroundColor, color: c.color, shadow: c.boxShadow }; };
  return { forced: matchMedia('(forced-colors: active)').matches, dialog: g(d), input: g(i), submit: g(b), close: g(x), active: document.activeElement && document.activeElement.tagName + '#' + document.activeElement.id };
};

(async () => {
  let session;
  try {
    for (const vw of [1440, 375]) {
      session = await openPreview({ path: '/', browserName: engine, viewport: { width: vw, height: vw === 1440 ? 900 : 812 } });
      await session.page.close();
      const ctx = session.context;
      ctx.on('request', (r) => { if (r.method() === 'POST' && /\/contact/.test(r.url())) R.posts.push(r.url()); });
      for (const state of ['open', 'success', 'error']) {
        const cell = { vw, state, engine };
        try {
          const { page, link } = await mk(ctx, state);
          cell.modal = await page.evaluate(() => document.querySelector('newsletter-popup dialog')?.matches(':modal'));
          cell.initialFocus = await page.evaluate(desc);
          const ax = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).exclude('#preview-bar-iframe').exclude('iframe[id*=preview]').analyze();
          cell.axe = { n: ax.violations.length, v: ax.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 3) })), incomplete: ax.incomplete.map((v) => v.id) };
          const seq = [], seqS = []; let leaked = 0;
          for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); const d = await page.evaluate(desc); seq.push(d); if (!/inDialog=true/.test(d) && !/^BODY/.test(d)) leaked++; }
          for (let i = 0; i < 8; i++) { await page.keyboard.press('Shift+Tab'); const d = await page.evaluate(desc); seqS.push(d); if (!/inDialog=true/.test(d) && !/^BODY/.test(d)) leaked++; }
          cell.tab = { leaked, distinctInDialog: new Set(seq.filter((s) => /inDialog=true/.test(s))).size, seq, seqS };
          await page.screenshot({ path: path.join(outDir, `${state}-${vw}-${engine}-normal.png`) });
          // forced colors
          await page.emulateMedia({ forcedColors: 'active' });
          await page.focus('#NewsletterPopup-Email').catch(() => {});
          cell.forced = await page.evaluate(forcedProbe);
          await page.screenshot({ path: path.join(outDir, `${state}-${vw}-${engine}-forced-input.png`) });
          await page.focus('newsletter-popup button[type=submit]').catch(() => {});
          cell.forcedSubmit = await page.evaluate(forcedProbe);
          await page.screenshot({ path: path.join(outDir, `${state}-${vw}-${engine}-forced-submit.png`) });
          await page.emulateMedia({ forcedColors: 'none' });
          // Esc
          await page.keyboard.press('Escape'); await page.clock.runFor(400);
          cell.esc = { closed: !(await isOpen(page)), active: await page.evaluate(desc), linkPrev: await page.evaluate(() => !!document.activeElement?.hasAttribute('data-qa-prev')), link };
          await page.close();
          // reduced motion
          const rp = await mk(ctx, state, { reduced: true });
          cell.reduced = await rp.page.evaluate(() => {
            const d = document.querySelector('newsletter-popup dialog'); const out = [];
            const chk = (el, pe, name) => { const c = getComputedStyle(el, pe); const durs = (s) => String(s).split(',').map((x) => parseFloat(x) || 0); const t = Math.max(...durs(c.transitionDuration)), a = c.animationName !== 'none' ? Math.max(...durs(c.animationDuration)) : 0; if (t > 0 || a > 0) out.push({ name, t: c.transitionDuration, prop: c.transitionProperty, a: c.animationName, ad: c.animationDuration }); };
            chk(d, null, 'dialog'); chk(d, '::backdrop', 'backdrop'); chk(d, '::before', 'before'); chk(d, '::after', 'after');
            d.querySelectorAll('*').forEach((e) => chk(e, null, e.tagName + '.' + String(e.className).split(' ')[0]));
            return { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, moving: out };
          });
          await rp.page.close();
        } catch (e) { cell.error = String(e.message).slice(0, 300); }
        R.cells.push(cell);
        console.log(JSON.stringify({ vw, state, axe: cell.axe?.n, leaked: cell.tab?.leaked, esc: cell.esc, mov: cell.reduced?.moving.length, err: cell.error }));
      }
      await session.browser.close(); session = null;
    }
  } catch (e) { R.error = String(e.stack || e); console.error('ERROR', R.error); }
  finally { R.postCount = R.posts.length; fs.writeFileSync(path.join(outDir, `result-${engine}.json`), JSON.stringify(R, null, 2)); if (session) await session.browser.close(); }
})();
