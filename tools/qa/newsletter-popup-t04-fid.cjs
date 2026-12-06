// PRD-10 T04 AC-T04-N3: do khớp nhịp trạng thái thành công/lỗi. Chạy từ tools/: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t04-fid.cjs <outDir>
const fs = require('fs'), path = require('path');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const measure = () => {
  const q = (s) => document.querySelector(s); const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: +b.top.toFixed(1), b: +b.bottom.toFixed(1), l: +b.left.toFixed(1), r: +b.right.toFixed(1), h: +b.height.toFixed(1), w: +b.width.toFixed(1) }; };
  const d = q('newsletter-popup dialog'), txt = q('.newsletter-popup__text'), form = q('#NewsletterPopup-Form'), suc = q('#NewsletterPopup-Success'), sec = q('.newsletter-popup__secondary'), inp = q('#NewsletterPopup-Email'), err = q('#NewsletterPopup-Error'), btn = q('.newsletter-popup__submit');
  const o = { dialog: r(d), text: r(txt), form: r(form), success: r(suc), secondary: r(sec), input: r(inp), error: r(err), button: r(btn) };
  const gap = (a, b) => o[a] && o[b] ? +(o[b].t - o[a].b).toFixed(1) : null;
  o.gaps = { text_to_block: gap('text', suc ? 'success' : 'form'), block_to_secondary: gap(suc ? 'success' : 'form', 'secondary'), input_to_error: gap('input', 'error'), error_to_button: gap('error', 'button'), input_to_button: gap('input', 'button') };
  o.overflowX = d ? d.scrollWidth > d.clientWidth : null; o.docOverflow = document.documentElement.scrollWidth > innerWidth;
  const cs = (e, ps) => e ? Object.fromEntries(ps.map((p) => [p, getComputedStyle(e)[p]])) : null;
  o.css = { success: cs(suc, ['fontSize', 'lineHeight', 'color', 'textAlign', 'fontWeight', 'textTransform']), error: cs(err, ['fontSize', 'lineHeight', 'color', 'fontWeight']), input: cs(inp, ['borderTopWidth', 'borderTopColor', 'height']) };
  if (d) o.dialogInViewport = o.dialog.t >= 0 && o.dialog.b <= innerHeight && o.dialog.l >= 0 && o.dialog.r <= innerWidth;
  return o;
};
(async () => {
  const R = {}; let s;
  try {
    s = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: 1440, height: 900 } }); await s.page.close();
    for (const [vn, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 800 }]]) {
      for (const kind of ['success', 'error', 'success-long', 'error-long']) {
        const p = await s.context.newPage(); await p.setViewportSize(vp);
        await p.route(/\/contact(\?|$)/, (rt) => rt.request().method() === 'POST' ? rt.abort() : rt.continue());
        const succ = kind.startsWith('success'), long = kind.endsWith('long');
        if (succ) await safeGoto(p, STORE + '/?customer_posted=true', { waitUntil: 'load' });
        else {
          await p.addInitScript("localStorage.removeItem('stf-newsletter-dismissed');localStorage.removeItem('stf-newsletter-subscribed')");
          await safeGoto(p, STORE + '/', { waitUntil: 'load' });
          await p.evaluate(() => { const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true); const i = c.querySelector('#NewsletterPopup-Email'); i.setAttribute('value', 'bad@x'); i.value = 'bad@x'; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'NewsletterPopup-Error'); const er = document.createElement('p'); er.id = 'NewsletterPopup-Error'; er.className = 'newsletter-popup__error body-xs'; er.textContent = 'Please enter a valid email.'; i.after(er); c.querySelector('dialog').setAttribute('open', ''); e.replaceWith(c); });
        }
        await p.waitForSelector('newsletter-popup dialog[open]', { timeout: 5000 });
        await p.waitForTimeout(700);
        if (long) await p.evaluate((sc) => { const e = document.querySelector(sc ? '#NewsletterPopup-Success' : '#NewsletterPopup-Error'); const t = e.textContent.trim(); e.textContent = (t + ' ').repeat(3).trim(); }, succ);
        await p.waitForTimeout(200);
        R[kind + '@' + vn] = await p.evaluate(measure);
        await p.screenshot({ path: path.join(out, kind + '-' + vn + '.png') });
        await p.close();
      }
    }
  } catch (e) { R.error = String(e.stack || e); console.error(R.error); }
  finally { fs.writeFileSync(path.join(out, 'fid.json'), JSON.stringify(R, null, 1)); if (s) await s.browser.close(); }
  for (const [k, v] of Object.entries(R)) console.log(k, JSON.stringify(v.gaps || v), 'ovf', v.overflowX, v.docOverflow, 'inVp', v.dialogInViewport, 'inpH', v.input?.h, 'btnH', v.button?.h);
})();
