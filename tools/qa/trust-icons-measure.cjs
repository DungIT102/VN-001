/**
 * trust-icons-measure.cjs — PRD-12a T02 N1/N2: rect/computed .trust-icons nhiều viewport + ảnh.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 node qa/trust-icons-measure.cjs <outDir> [path=/?view=qa-trust-icons]
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const out = process.argv[2];
const path = process.argv[3] || '/?view=qa-trust-icons';
fs.mkdirSync(out, { recursive: true });
const measure = () => {
  const r = (e) => { const b = e.getBoundingClientRect(); return { x: +b.x.toFixed(2), y: +(b.y + scrollY).toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) }; };
  return [...document.querySelectorAll('.trust-icons')].map((root, i) => {
    const cs = getComputedStyle(root);
    const items = [...root.querySelectorAll('.trust-icons__item')].map((it) => {
      const c = getComputedStyle(it);
      const ic = it.querySelector('.trust-icons__icon');
      const h = it.querySelector('.trust-icons__heading');
      const p = it.querySelector('.trust-icons__text');
      const g = (e, props) => e ? Object.fromEntries(props.map((k) => [k, getComputedStyle(e)[k]])) : null;
      const bw = (k) => c['border' + k + 'Width'] + ' ' + c['border' + k + 'Color'];
      return {
        rect: r(it), pad: c.padding, bT: bw('Top'), bR: bw('Right'), bB: bw('Bottom'), bL: bw('Left'),
        icon: ic ? { ...r(ic), tag: ic.tagName } : null,
        heading: h ? { ...r(h), ...g(h, ['fontSize', 'lineHeight', 'fontWeight', 'fontFamily', 'letterSpacing', 'textTransform', 'color']) } : null,
        text: p ? { ...r(p), ...g(p, ['fontSize', 'lineHeight', 'fontWeight', 'color']) } : null,
        styleTags: it.querySelectorAll('style').length, scrollW: it.scrollWidth, clientW: it.clientWidth,
      };
    });
    return { i, inFooter: !!root.closest('footer'), root: r(root), bg: cs.backgroundColor, color: cs.color, bBottom: cs.borderBottomWidth + ' ' + cs.borderBottomColor, schemeBorder: cs.getPropertyValue('--stf-scheme-border'), docScrollW: document.documentElement.scrollWidth, innerW: innerWidth, items };
  });
};
(async () => {
  const res = {};
  for (const w of [1440, 1200, 1199, 1024, 768, 767, 375, 320]) {
    const { browser, page } = await openPreview({ path, browserName: 'chromium', viewport: { width: w, height: 900 } });
    await page.addStyleTag({ content: '#NewsletterPopup{display:none!important}' });
    await page.evaluate(() => document.fonts.ready);
    res[w] = await page.evaluate(measure);
    if ([1440, 768, 375, 320].includes(w)) {
      const els = await page.$$('.trust-icons');
      const names = ['a', 'b', 'c', 'd', 'e', 'f', 'footer'];
      for (let k = 0; k < els.length; k++) { try { await els[k].screenshot({ path: out + '/w' + w + '-' + (names[k] || k) + '.png' }); } catch (e) {} }
    }
    await browser.close();
  }
  fs.writeFileSync(out + '/result.json', JSON.stringify(res, null, 1));
  console.log('ok');
})().catch((e) => { console.error(e.message); process.exit(1); });
