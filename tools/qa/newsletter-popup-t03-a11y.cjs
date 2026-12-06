/**
 * newsletter-popup-t03-a11y.cjs — PRD-10 AC-T03-A1: popup TU MO (page.clock.runFor 5200, khong openNow) khi focus dang o link header:
 * focus dau vao dialog, Esc/X/nen tra focus ve link cu, Tab/Shift+Tab vong (khong thoat nen), go email + Enter (chan POST bang page.route),
 * axe khi tu mo, reduced-motion (computed transition/animation).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t03-a11y.cjs <chromium|firefox|webkit> <out.json>
 */
const fs = require('fs');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const engine = process.argv[2] || 'chromium';
const out = process.argv[3] || 'result.json';
const R = { engine, checks: [] };
const rec = (id, pass, data) => { R.checks.push({ id, pass, data }); console.log(pass ? 'OK  ' : 'FAIL', id, JSON.stringify(data ?? '')); };
const INIT = `window.__qa={shows:0};const sm=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){window.__qa.shows++;return sm.apply(this,arguments)};`;
const desc = () => { const a = document.activeElement; return a ? a.tagName + (a.id ? '#' + a.id : '') + '.' + String(a.className).split(' ')[0] + (a.getAttribute('href') ? '[' + a.getAttribute('href') + ']' : '') + ' inDialog=' + !!a.closest('newsletter-popup dialog') : null; };
const isOpen = (p) => p.evaluate(() => !!document.querySelector('newsletter-popup dialog')?.open);

async function prepared(ctx, { reduced = false } = {}) {
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: Date.now() });
  await safeGoto(page, STORE + '/', { waitUntil: 'load' });
  await page.evaluate(() => { localStorage.removeItem('stf-newsletter-dismissed'); localStorage.removeItem('stf-newsletter-subscribed'); window.__qa.shows = 0; });
  await page.reload({ waitUntil: 'load' });
  // Tab toi link dau tien trong header (bo qua skip link neu khong nam trong header)
  let link = null;
  for (let i = 0; i < 12 && !link; i++) {
    await page.keyboard.press('Tab');
    link = await page.evaluate(() => { const a = document.activeElement; if (a && a.tagName === 'A' && a.closest('header, .shopify-section-group-header-group')) { a.setAttribute('data-qa-prev', '1'); return a.getAttribute('href') + ' | ' + (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30); } return null; });
  }
  return { page, link };
}
async function autoOpen(page) {
  for (let i = 0; i < 30 && !(await isOpen(page)); i++) { await page.clock.runFor(250); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); }
  return isOpen(page);
}
const back = (p) => p.evaluate(() => { const a = document.activeElement; return { prev: !!(a && a.hasAttribute('data-qa-prev')), active: a ? a.tagName + (a.getAttribute('href') ? '[' + a.getAttribute('href') + ']' : '') : null }; });

(async () => {
  let session;
  try {
    session = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
    await session.page.close();
    const ctx = session.context;
    for (const how of ['Esc', 'X', 'backdrop']) {
      const { page, link } = await prepared(ctx);
      const open = await autoOpen(page);
      const first = await page.evaluate(desc);
      const shows = await page.evaluate(() => window.__qa.shows);
      rec(`${how}:autoOpen+focus`, !!link && open && /inDialog=true/.test(first), { link, open, shows, firstFocus: first });
      if (how === 'Esc') {
        // Tab / Shift+Tab vong
        const seq = []; let leaked = 0;
        for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); const d = await page.evaluate(desc); seq.push(d); if (!/inDialog=true/.test(d) && !/^BODY/.test(d)) leaked++; }
        const seqS = [];
        for (let i = 0; i < 8; i++) { await page.keyboard.press('Shift+Tab'); const d = await page.evaluate(desc); seqS.push(d); if (!/inDialog=true/.test(d) && !/^BODY/.test(d)) leaked++; }
        rec('Tab/Shift+Tab trap', leaked === 0 && new Set(seq).size >= 2, { leaked, tab: seq, shiftTab: seqS });
        const ax = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).exclude('#preview-bar-iframe').exclude('iframe[id*=preview]').analyze();
        rec('axe autoOpen (toan trang, dialog mo)', ax.violations.length === 0, ax.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.map((n) => n.target.join(' ')).slice(0, 3) })));
        await page.screenshot({ path: out.replace(/\.json$/, '') + `-${engine}-open.png` });
      }
      if (how === 'Esc') await page.keyboard.press('Escape');
      else if (how === 'X') { await page.focus('newsletter-popup .overlay-dialog__close'); await page.keyboard.press('Enter'); }
      else await page.mouse.click(4, 4);
      await page.clock.runFor(300);
      const closed = !(await isOpen(page)); const b = await back(page);
      rec(`${how}:close -> focus tra link`, closed && b.prev, { closed, ...b, link });
      // Tab tiep sau khi dong: phan tu ke tiep sau link (2.4.3) - ghi lai
      await page.keyboard.press('Tab'); R.checks.at(-1).data.nextTab = await page.evaluate(desc);
      await page.close();
    }
    // Ban phim 100%: go email + Enter, chan POST
    {
      const { page, link } = await prepared(ctx);
      const posts = [];
      const all = []; await page.route('**/*', (route) => { const m = route.request().method(); if (m !== 'GET') all.push(m + ' ' + route.request().url()); if (m === 'POST') { posts.push(route.request().url() + ' ' + (route.request().postData() || '').replace(/authenticity_token=[^&]*/, 'tok=..').slice(0, 160)); return route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>ok</body></html>' }); } return route.continue(); });
      await autoOpen(page);
      const seq = [];
      for (let i = 0; i < 6; i++) { const d = await page.evaluate(desc); seq.push(d); if (/#NewsletterPopup-Email/.test(d)) break; await page.keyboard.press('Tab'); }
      const onEmail = /#NewsletterPopup-Email/.test(await page.evaluate(desc));
      await page.keyboard.type('qa@example.com');
      await Promise.all([page.waitForRequest((r) => r.method() === 'POST' && /contact/.test(r.url()), { timeout: 8000 }).catch(() => null), page.keyboard.press('Enter')]);
      rec('go email + Enter -> POST /contact (chan)', onEmail && posts.length >= 1, { onEmail, posts, allNonGet: all, action: await page.evaluate(() => document.getElementById('NewsletterPopup-Form')?.getAttribute('action')), tabSeqToEmail: seq, link });
      await page.close();
    }
    // reduced motion
    {
      const { page } = await prepared(ctx, { reduced: true });
      await autoOpen(page);
      const m = await page.evaluate(() => { const d = document.querySelector('newsletter-popup dialog'); const g = (el, pe) => { const c = getComputedStyle(el, pe); return { t: c.transitionDuration, ta: c.transitionProperty, a: c.animationName, ad: c.animationDuration }; }; return { dialog: g(d), backdrop: g(d, '::backdrop'), reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }; });
      const zero = (s) => String(s).split(',').every((x) => parseFloat(x) === 0 || x.trim() === '');
      rec('reduced-motion: 0 transition/animation', m.reduce && zero(m.dialog.t) && (m.dialog.a === 'none' || zero(m.dialog.ad)) && zero(m.backdrop.t) && (m.backdrop.a === 'none' || zero(m.backdrop.ad)), m);
      await page.close();
    }
  } catch (e) { R.error = String(e.stack || e); console.error('ERROR', R.error); }
  finally { fs.writeFileSync(out, JSON.stringify(R, null, 2)); if (session) await session.browser.close(); }
})();
