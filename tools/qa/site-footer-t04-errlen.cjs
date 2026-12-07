// PRD-12b T04 N1: lỗi inline với chuỗi THẬT (en.default.json error_email / error_generic) x 1440/375/320: rect ô/nút/lỗi, cuộn ngang (tiêm DOM, không POST).
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/site-footer-t04-errlen.cjs <outDir>
const fs = require('fs'), path = require('path');
const { openPreview } = require('./preview.cjs');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
(async () => {
  const res = {};
  for (const vw of [1440, 375, 320]) for (const [k, txt] of [['none', null], ['email', 'Enter a valid email address.'], ['generic', 'We could not sign you up. Please try again.']]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: vw, height: 900 } });
    await page.evaluate(() => { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); document.querySelector('newsletter-popup')?.remove(); });
    res[k + '@' + vw] = await page.evaluate((txt) => {
      const f = document.querySelector('.site-footer .newsletter-form--inline'); const i = f.querySelector('input[type=email]');
      if (txt) { const p = document.createElement('p'); p.id = 'x'; p.className = 'body-xs newsletter-form__error'; p.textContent = txt; i.setAttribute('aria-invalid', 'true'); i.after(p); }
      const b = f.querySelector('button'); const r = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height].map((n) => +n.toFixed(1)); };
      const e = f.querySelector('.newsletter-form__error');
      return { input: r(i), btn: r(b), err: e && r(e), form: r(f), hs: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    }, txt);
    if (k === 'generic') { const el = await page.$('.site-footer'); await el.screenshot({ path: path.join(out, 'errorGeneric-' + vw + '.png') }); }
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'generic.json'), JSON.stringify(res, null, 1));
  for (const [k, v] of Object.entries(res)) console.log(k, 'input', v.input[2], 'btn', v.btn[2], 'err', v.err && v.err[2] + 'x' + v.err[3], 'hscroll', v.hs);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
