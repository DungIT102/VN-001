// PRD-12b T02b N1: nhip doc instance A (vi tri text theo Range, tinh tu dinh section) + font + mau form. 1440.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-footer-vrhythm.cjs [path=/?view=qa-site-footer] [width=1440]
const { openPreview } = require('./preview.cjs');
(async () => {
  const s = await openPreview({ path: process.argv[2] || '/?view=qa-site-footer', viewport: { width: +(process.argv[3] || 1440), height: 900 } }); const p = s.page;
  await p.evaluate(() => localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10))); await p.reload(); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const f = document.querySelector('.site-footer'); const T = f.getBoundingClientRect().top;
    const tr = (e) => { const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return [+(b.top - T).toFixed(1), +(b.bottom - T).toFixed(1)]; };
    const br = (e) => { const b = e.getBoundingClientRect(); return [+(b.top - T).toFixed(1), +(b.bottom - T).toFixed(1)]; };
    const q = (x) => f.querySelector(x); const cs = (e, p) => getComputedStyle(e)[p];
    return {
      font: { heading: cs(q('.site-footer__heading'), 'fontFamily'), body: cs(q('.site-footer__text'), 'fontFamily') },
      heading: tr(q('.site-footer__heading')), text: tr(q('.site-footer__text')), form: br(q('.newsletter-form--inline')), sec: tr(q('.site-footer__secondary')), link: tr(q('.site-footer__link')),
      bottomTop: br(q('.site-footer__bottom'))[0], copy: tr(q('.site-footer__copyright')), trig: br(q('.localization-form__trigger')), pay: br(q('.site-footer__payment')),
      aboutHead: tr(f.querySelector('.site-footer__block--text .site-footer__heading')), aboutText: tr(f.querySelector('.site-footer__block--text .site-footer__text')),
      inputBg: cs(q('input[type=email]'), 'backgroundColor'), inBorder: cs(q('input[type=email]'), 'border'), inR: cs(q('input[type=email]'), 'borderRadius'),
      btnBg: cs(q('.newsletter-form--inline button'), 'backgroundColor'), btnColor: cs(q('.newsletter-form--inline button'), 'color'), btnR: cs(q('.newsletter-form--inline button'), 'borderRadius'), btnFs: cs(q('.newsletter-form--inline button'), 'fontSize'),
      secColor: cs(q('.site-footer__secondary'), 'color'), ph: getComputedStyle(q('input[type=email]'), '::placeholder').color, phFs: cs(q('input[type=email]'), 'fontSize'),
      scheme: { bg: cs(f, 'backgroundColor'), cls: f.className },
    };
  });
  console.log(JSON.stringify(r)); await s.browser.close();
})();
