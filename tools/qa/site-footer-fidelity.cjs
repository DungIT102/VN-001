// PRD-12b T02b N1/N2: rect/computed .site-footer theo instance x viewport (+ chuoi 1,5x DOM tam), anh tung instance.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-footer-fidelity.cjs <outDir> [widths=1440,1200,1024,768,375,320] [long=0|1]
const fs = require('fs'), path = require('path');
const { openPreview, safeGoto, STORE } = require('./preview.cjs');
const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const widths = (process.argv[3] || '1440,1200,1024,768,375,320').split(',').map(Number);
const LONG = process.argv[4] === '1';
const M = (long) => {
  const f = (n) => +n.toFixed(1);
  const R = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: f(b.left), t: f(b.top), r: f(b.right), b: f(b.bottom), w: f(b.width), h: f(b.height) }; };
  const cs = (e, ps) => { if (!e) return null; const c = getComputedStyle(e); return Object.fromEntries(ps.map((p) => [p, c[p]])); };
  if (long) {
    document.querySelectorAll('.site-footer').forEach((s) => {
      const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT); const ns = []; while (w.nextNode()) ns.push(w.currentNode);
      ns.forEach((n) => { const t = n.nodeValue.trim(); if (!t || n.parentElement.closest('dialog,script,style,.visually-hidden')) return; n.nodeValue = n.nodeValue.replace(t, t + ' ' + t.slice(0, Math.ceil(t.length / 2))); });
      s.querySelectorAll('input').forEach((i) => { i.placeholder = (i.placeholder + ' ').repeat(2).trim(); });
    });
  }
  const root = document.documentElement;
  const res = { docScrollW: root.scrollWidth, clientW: root.clientWidth, innerW: innerWidth, sections: [] };
  document.querySelectorAll('.site-footer').forEach((s, i) => {
    const blocks = s.querySelector('.site-footer__blocks'), bottom = s.querySelector('.site-footer__bottom');
    const o = { i, rect: R(s), blocksCss: cs(blocks, ['display', 'gridTemplateColumns', 'columnGap', 'rowGap', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom']),
      sCss: cs(s, ['backgroundColor', 'color']), bottomRect: R(bottom),
      bottomCss: cs(bottom, ['display', 'flexDirection', 'borderTopWidth', 'borderTopColor', 'borderTopStyle', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'justifyContent', 'alignItems', 'gap']),
      blockRects: [...s.querySelectorAll('.site-footer__block')].map((b) => ({ cls: b.className.replace('site-footer__block ', ''), ...R(b) })),
      bottomKids: bottom ? [...bottom.children].map((c) => ({ cls: (c.className || c.tagName).toString().slice(0, 40), ...R(c) })) : [],
      copyright: R(s.querySelector('.site-footer__copyright')), copyCss: cs(s.querySelector('.site-footer__copyright'), ['textAlign', 'fontSize', 'lineHeight', 'textTransform']),
      payment: R(s.querySelector('.site-footer__payment')), logos: [...s.querySelectorAll('.site-footer__payment-item')].slice(0, 2).map(R),
      heading: R(s.querySelector('.site-footer__heading')), headCss: cs(s.querySelector('.site-footer__heading'), ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform', 'color']),
      text: cs(s.querySelector('.site-footer__text'), ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform', 'color']),
      secondary: cs(s.querySelector('.site-footer__secondary'), ['fontSize', 'lineHeight', 'color', 'textTransform']), secondaryRect: R(s.querySelector('.site-footer__secondary')),
      link: cs(s.querySelector('.site-footer__link'), ['fontSize', 'lineHeight', 'textTransform', 'color']), linkRects: [...s.querySelectorAll('.site-footer__link')].slice(0, 3).map(R),
      form: R(s.querySelector('.newsletter-form--inline')), input: R(s.querySelector('.newsletter-form--inline input[type=email]')), btn: R(s.querySelector('.newsletter-form--inline button')),
      borderVar: getComputedStyle(s).getPropertyValue('--stf-scheme-border'), };
    // tran: phan tu con vuot mep phai section hoac scrollWidth > clientWidth
    const sr = s.getBoundingClientRect(); const over = [];
    s.querySelectorAll('*').forEach((e) => { const b = e.getBoundingClientRect(); if (!b.width) return; if (b.right > sr.right + 0.5 || b.left < sr.left - 0.5) over.push((e.className || e.tagName).toString().slice(0, 40) + ' ' + f(b.left) + '..' + f(b.right)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && e.clientWidth) over.push('scrollW ' + (e.className || e.tagName).toString().slice(0, 40) + ' ' + e.scrollWidth + '>' + e.clientWidth); });
    o.overflow = [...new Set(over)].slice(0, 8);
    // chong: leaf elements trong cac khoi / cac con hang duoi
    const leaves = [...s.querySelectorAll('h2,.site-footer__text,.site-footer__secondary,.site-footer__link,.site-footer__copyright,.newsletter-form--inline input,.newsletter-form--inline button,.site-footer__payment,.site-footer__bottom > *:not(dialog)')].filter((e) => e.getBoundingClientRect().width && !(e.closest('details:not([open])') && !e.closest('summary')));
    const ov = []; const rects = leaves.map((e) => [e, e.getBoundingClientRect()]);
    for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) { const [ea, A] = rects[a], [eb, B] = rects[b]; if (ea.contains(eb) || eb.contains(ea)) continue; const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top); if (w > 1 && h > 1) ov.push((ea.className || ea.tagName).toString().slice(0, 25) + ' x ' + (eb.className || eb.tagName).toString().slice(0, 25) + ' ' + f(w) + 'x' + f(h)); }
    o.overlap = ov.slice(0, 8);
    res.sections.push(o);
  });
  return res;
};
(async () => {
  const R = {}; let s;
  try {
    s = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 1440, height: 900 } });
    await s.page.close();
    for (const w of widths) {
      const p = await s.context.newPage(); await p.setViewportSize({ width: w, height: 900 });
      await p.addInitScript("localStorage.setItem('stf-newsletter-dismissed', String(Date.now()+1e10))");
      await p.route(/\/contact(\?|$)/, (rt) => rt.request().method() === 'POST' ? rt.abort() : rt.continue());
      await safeGoto(p, STORE + '/?view=qa-site-footer', { waitUntil: 'load' }); await p.addStyleTag({ content: '#shopify-pc__banner,#shopify-privacy-banner,.shopify-pc__banner__dialog{display:none!important}' }); await p.waitForTimeout(800);
      const key = w + (LONG ? 'L' : ''); R[key] = await p.evaluate(M, LONG);
      const n = await p.locator('.site-footer').count();
      for (let i = 0; i < n; i++) await p.locator('.site-footer').nth(i).screenshot({ path: path.join(out, `sf-${String.fromCharCode(65 + i)}-${key}.png`) });
      await p.close();
    }
  } catch (e) { R.error = String(e.stack || e); console.error(R.error); }
  finally { fs.writeFileSync(path.join(out, `fid${LONG ? '-long' : ''}.json`), JSON.stringify(R, null, 1)); if (s) await s.browser.close(); }
})();
