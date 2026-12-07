// PRD-12b AC-T02a-N1/N2: popup trước/sau dời CSS form (computed + % pixel khác) và footer inline (rect ô/nút/gap, tràn 320).
// Chạy từ tools/: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-form-t02a-fid.cjs <outDir> [oldPopupCssFile]
// "Trước": page.route thay compiled_assets/styles.css = bỏ khối `/* snippets/newsletter-form.liquid */` + thêm luật popup cũ (oldPopupCssFile, mặc định = khối mới trong script).
const fs = require('fs'), path = require('path');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const OLD = `
.newsletter-popup__form{display:grid;gap:var(--stf-space-12)}
.newsletter-popup__input{width:100%;min-width:0;height:var(--stf-bh-md);padding:0 var(--stf-space-16);border:var(--stf-border-thin) solid var(--stf-input-border);border-radius:calc(var(--stf-input-radius-factor,1)*var(--stf-button-r));text-transform:none}
.newsletter-popup__input::placeholder{text-transform:uppercase}
.newsletter-popup__submit{--stf-bh:var(--stf-bh-md);width:100%}
.newsletter-popup__input[aria-invalid='true']{border-width:var(--stf-border-bold)}
`;
const P = ['display', 'gap', 'width', 'height', 'paddingLeft', 'paddingRight', 'borderTopWidth', 'borderTopColor', 'borderTopStyle', 'borderTopLeftRadius', 'color', 'backgroundColor', 'fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform', 'textAlign', 'minWidth', 'boxShadow', 'flex'];
const measure = (P) => {
  const q = (s) => document.querySelector(s);
  const dlg = q('newsletter-popup dialog');
  const els = { form: q('#NewsletterPopup-Form'), input: q('#NewsletterPopup-Email'), button: q('#NewsletterPopup-Form button'), error: q('#NewsletterPopup-Error'), success: q('#NewsletterPopup-Success') };
  const o = {};
  for (const [k, e] of Object.entries(els)) { if (!e) { o[k] = null; continue; } const cs = getComputedStyle(e), b = e.getBoundingClientRect(); o[k] = { rect: [b.left, b.top, b.width, b.height].map((x) => +x.toFixed(1)) }; for (const p of P) o[k][p] = cs[p]; if (k === 'input') { const ph = getComputedStyle(e, '::placeholder'); o[k].ph = [ph.color, ph.textTransform]; } }
  o.dialogRect = dlg ? (() => { const b = dlg.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((x) => +x.toFixed(1)); })() : null;
  return o;
};
const footer = (sel) => () => {
  const root = document.querySelector('.site-footer'); const f = root.querySelector('.newsletter-form--inline');
  const i = f.querySelector('input[type=email]'), b = f.querySelector('button');
  const r = (e) => { const x = e.getBoundingClientRect(); return { l: +x.left.toFixed(1), t: +x.top.toFixed(1), r: +x.right.toFixed(1), w: +x.width.toFixed(1), h: +x.height.toFixed(1) }; };
  const c = (e, ps) => Object.fromEntries(ps.map((p) => [p, getComputedStyle(e)[p]]));
  const ri = r(i), rb = r(b), rf = r(f);
  return { form: rf, input: ri, button: rb, gap: +(rb.l - ri.r).toFixed(1), sameRow: Math.abs(ri.t - rb.t) < 1, tokens: { space12: getComputedStyle(document.documentElement).getPropertyValue('--stf-space-12'), bhMd: getComputedStyle(document.documentElement).getPropertyValue('--stf-bh-md') },
    formCss: c(f, ['display', 'gap', 'flexDirection']), inputCss: c(i, ['color', 'backgroundColor', 'borderTopColor', 'height', 'flexGrow', 'flexBasis', 'fontSize']), btnCss: c(b, ['height', 'width', 'backgroundColor', 'color', 'paddingLeft', 'paddingRight']), btnFit: (()=>{const rg=document.createRange();rg.selectNodeContents(b);const tw=rg.getBoundingClientRect().width;const cs=getComputedStyle(b);return {scrollW:b.scrollWidth,clientW:b.clientWidth,textW:+tw.toFixed(1),textPlusPad:+(tw+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight)).toFixed(1)};})(), ratio: +(ri.w/rb.w).toFixed(3),
    docScrollW: document.documentElement.scrollWidth, innerW: innerWidth, footerScrollW: root.scrollWidth, footerClientW: root.clientWidth };
};
(async () => {
  const R = { popup: {}, footer: {} }; let s;
  try {
    s = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: 1440, height: 900 } }); await s.page.close();
    let bundle = null;
    const cssReq = async (route) => {
      if (!bundle) { const t = await (await route.fetch()).text(); const m = '/* snippets/newsletter-form.liquid */'; const idx = t.indexOf(m); if (idx < 0) throw new Error('marker not found'); const nxt = t.indexOf('\n/* ', idx + m.length); bundle = t.slice(0, idx) + (nxt < 0 ? '' : t.slice(nxt)) + (process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : OLD); R.bundleBeforeNote = { origLen: t.length, newLen: bundle.length, removed: (nxt < 0 ? t.length : nxt) - idx }; }
      await route.fulfill({ status: 200, contentType: 'text/css', body: bundle });
    };
    const open = async (vp, kind, mode) => {
      const p = await s.context.newPage(); await p.setViewportSize(vp);
      await p.route(/\/contact(\?|$)/, (rt) => rt.request().method() === 'POST' ? rt.abort() : rt.continue());
      if (mode === 'before') await p.route(/compiled_assets\/styles\.css/, cssReq);
      if (kind === 'success') await safeGoto(p, STORE + '/?customer_posted=true', { waitUntil: 'load' });
      else {
        await p.addInitScript("localStorage.removeItem('stf-newsletter-dismissed');localStorage.removeItem('stf-newsletter-subscribed')");
        await safeGoto(p, STORE + '/', { waitUntil: 'load' });
        if (kind === 'error') await p.evaluate(() => { const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true); const i = c.querySelector('#NewsletterPopup-Email'); i.setAttribute('value', 'bad@x'); i.value = 'bad@x'; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'NewsletterPopup-Error'); const er = document.createElement('p'); er.id = 'NewsletterPopup-Error'; er.className = 'newsletter-popup__error body-xs newsletter-form__error'; er.textContent = 'Please enter a valid email.'; i.after(er); e.replaceWith(c); c.querySelector('dialog').showModal(); /* modal như popup thật, nằm trong viewport */ });
      }
      await p.waitForSelector('newsletter-popup dialog[open]', { timeout: 6000 }); await p.waitForTimeout(800);
      return p;
    };
    for (const [vn, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) for (const kind of ['default', 'success', 'error']) {
      const key = kind + '@' + vn; R.popup[key] = {};
      for (const mode of ['before', 'after']) {
        const p = await open(vp, kind, mode);
        const sheet = await p.evaluate(() => [...document.styleSheets].map((x) => x.href && x.href.split('/').pop().slice(0, 12)).join(','));
        R.popup[key][mode] = await p.evaluate(measure, P); R.popup[key][mode].sheets = sheet;
        await p.screenshot({ path: path.join(out, `popup-${kind}-${vn}-${mode}.png`) }); await p.close();
      }
      // pixel diff in-page
      const a = fs.readFileSync(path.join(out, `popup-${kind}-${vn}-before.png`)).toString('base64'), b = fs.readFileSync(path.join(out, `popup-${kind}-${vn}-after.png`)).toString('base64');
      const dp = await s.context.newPage();
      R.popup[key].pixel = await dp.evaluate(async ([a, b]) => { const ld = (x) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + x; }); const [A, B] = await Promise.all([ld(a), ld(b)]); const g = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const da = g(A), db = g(B); let n = 0; for (let k = 0; k < da.length; k += 4) if (Math.abs(da[k] - db[k]) + Math.abs(da[k + 1] - db[k + 1]) + Math.abs(da[k + 2] - db[k + 2]) > 6) n++; return { diff: n, total: A.width * A.height, pct: +(100 * n / (A.width * A.height)).toFixed(4), size: [A.width, A.height, B.width, B.height] }; }, [a, b]);
      await dp.close();
    }
    // footer: fixture instance A + real "/"
    for (const [name, url, vw] of [['fixture@1440', '/?view=qa-site-footer', 1440], ['fixture@320', '/?view=qa-site-footer', 320], ['home@1440', '/', 1440], ['home@320', '/', 320]]) {
      const p = await s.context.newPage(); await p.setViewportSize({ width: vw, height: 900 });
      await p.addInitScript("localStorage.setItem('stf-newsletter-dismissed','1')");
      await p.route(/\/contact(\?|$)/, (rt) => rt.request().method() === 'POST' ? rt.abort() : rt.continue());
      await safeGoto(p, STORE + url, { waitUntil: 'load' }); if (process.env.FORCE_MW) await p.addStyleTag({ content: '.site-footer .newsletter-form--inline{max-width:' + process.env.FORCE_MW + '}' }); await p.waitForTimeout(600);
      R.footer[name] = await p.evaluate(footer()); await p.locator('.site-footer').first().screenshot({ path: path.join(out, `footer-${name.replace('@', '-')}.png`) }); await p.close();
    }
  } catch (e) { R.error = String(e.stack || e); console.error(R.error); }
  finally { fs.writeFileSync(path.join(out, 't02a.json'), JSON.stringify(R, null, 1)); if (s) await s.browser.close(); }
  console.log(JSON.stringify(R.bundleBeforeNote));
  for (const [k, v] of Object.entries(R.popup)) {
    const diffs = []; for (const el of ['form', 'input', 'button', 'error', 'success']) { const b = v.before?.[el], a = v.after?.[el]; if (!b && !a) continue; if (!b || !a) { diffs.push(el + ':presence'); continue; } for (const p of Object.keys(b)) if (JSON.stringify(b[p]) !== JSON.stringify(a[p])) diffs.push(`${el}.${p}: ${JSON.stringify(b[p])} -> ${JSON.stringify(a[p])}`); }
    console.log('POPUP', k, 'pixel', JSON.stringify(v.pixel), 'computedDiffs', diffs.length, diffs.join(' | '));
  }
  for (const [k, v] of Object.entries(R.footer)) console.log('FOOTER', k, JSON.stringify(v));
})();
