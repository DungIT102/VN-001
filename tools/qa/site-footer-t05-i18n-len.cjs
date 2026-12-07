// PRD-12b T05 AC-T05-A1: chuỗi 1,5x (tiêm DOM) x 320/375: cuộn ngang, bề rộng ô email, ariaSnapshot gốc.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-t05-i18n-len.cjs <outDir>
const fs = require('fs'), path = require('path');
const { openPreview } = require('./preview.cjs');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const grow = (s) => { const n = Math.ceil(s.length * 1.5); let r = s; while (r.length < n) r += ' ' + s; return r.slice(0, n); };
(async () => {
  const res = {};
  for (const vw of [320, 375]) for (const mode of ['baseline', 'btn-only', 'all']) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: vw, height: 900 } });
    await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
    if (mode === 'baseline' && vw === 320 || mode === 'baseline' && vw === 375) {
      const snap = await page.locator('.site-footer').first().ariaSnapshot();
      fs.writeFileSync(path.join(out, 'ariaSnapshot-' + vw + '.txt'), snap);
    }
    res[mode + '@' + vw] = await page.evaluate(({ mode, G }) => {
      const grow = new Function('s', 'return (' + G + ')(s)');
      const q = (s) => [...document.querySelectorAll(s)];
      const forms = q('.site-footer .newsletter-form'); const f = forms[0];
      const i = f.querySelector('input[type=email]');
      const btn = f.querySelector('button');
      const log = [];
      if (mode !== 'baseline') forms.forEach((ff) => { const b = ff.querySelector('button'); b.textContent = grow(b.textContent.trim() || 'Subscribe'); }); log.push('btn x' + forms.length);
      if (mode === 'all') {
        i.placeholder = grow(i.placeholder || 'Email'); log.push('ph');
        const e = document.createElement('p'); e.className = 'body-xs newsletter-form__error'; e.textContent = grow('We could not sign you up. Please try again.'); i.after(e);
        const s = document.createElement('p'); s.className = 'body-sm newsletter-form__success'; s.textContent = grow('Thanks for subscribing!'); f.append(s);
        q('.site-footer__copyright').forEach((n) => { n.textContent = grow(n.textContent.trim()); });
        q('ul.site-footer__payment').forEach((n) => n.setAttribute('aria-label', grow(n.getAttribute('aria-label') || '')));
        q('.social-icons__link').forEach((n) => n.setAttribute('aria-label', grow(n.getAttribute('aria-label') || '')));
        q('.localization-form__trigger--footer .localization-form__toggle').forEach((t) => {
          t.querySelectorAll('.visually-hidden, .localization-form__currency').forEach((n) => { n.textContent = grow(n.textContent.trim()); });
        });
        log.push('rest');
      }
      const r = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height].map((n) => +n.toFixed(1)); };
      const de = document.documentElement;
      return { btnText: btn.textContent.trim().length, btnH: r(btn)[3], input: r(i), btn: r(btn), sw: de.scrollWidth, cw: de.clientWidth, hs: de.scrollWidth > de.clientWidth, log,
        overflowers: q('.site-footer *').filter((n) => n.getBoundingClientRect().right > de.clientWidth + 0.5).slice(0, 6).map((n) => n.className || n.tagName) };
    }, { mode, G: grow.toString() });
    if (mode === 'all') await (await page.$('.site-footer')).screenshot({ path: path.join(out, 'all-' + vw + '.png') });
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 1));
  for (const [k, v] of Object.entries(res)) console.log(k, 'sw/cw', v.sw + '/' + v.cw, 'hscroll', v.hs, 'input w', v.input[2], 'btn w', v.btn[2], v.overflowers.join('|'));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
