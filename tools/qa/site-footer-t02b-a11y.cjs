// PRD-12b T02b AC-A1: tuong phan chu/link/copyright/chu thich theo scheme 1..4, kich thuoc cham, focus ring, reflow 320, forced-colors chevron.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-footer-t02b-a11y.cjs <out.json>
// Chi Chromium. Doi class color-scheme-N tren .site-footer. Khong sua file theme.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const L = (r) => 0.2126 * lin(r[0]) + 0.7152 * lin(r[1]) + 0.0722 * lin(r[2]);
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parse = (s) => { if (!s) return null; const m = s.match(/rgba?\(([^)]+)\)/) || s.match(/color\(srgb ([^)]+)\)/); if (!m) return null; let p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); if (s.startsWith('color(')) p = p.map((v, i) => (i < 3 ? v * 255 : v)); return { rgb: p.slice(0, 3), a: p[3] === undefined ? 1 : p[3] }; };
const over = (fg, bg) => fg.a >= 1 ? fg.rgb : fg.rgb.map((v, i) => v * fg.a + bg[i] * (1 - fg.a));
const r2 = (n) => Math.round(n * 100) / 100;
const SEL = { heading: '.site-footer__heading', text: '.site-footer__text', secondary: '.site-footer__secondary', link: '.site-footer__link', copyright: '.site-footer__copyright', toggle: '.localization-form__toggle', summary: '.site-footer__summary', follow: '.site-footer__follow', input: '.newsletter-form__input, .newsletter-form input[type=email]', note: '.newsletter-form__note, .newsletter-form [class*=note], .newsletter-form [class*=hint]' };
const sample = () => {
  const res = {};
  const f = document.querySelector('.site-footer');
  const chain = (e) => { const a = []; for (let x = e; x; x = x.parentElement) a.push(getComputedStyle(x).backgroundColor); return a; };
  for (const [k, sel] of Object.entries(window.__SEL)) {
    const e = f.querySelector(sel);
    if (!e) { res[k] = null; continue; }
    const c = getComputedStyle(e);
    res[k] = { color: c.color, opacity: c.opacity, bg: chain(e), size: c.fontSize, weight: c.fontWeight, text: (e.textContent || '').trim().slice(0, 30) };
  }
  return res;
};
(async () => {
  const out = { date: new Date().toISOString(), contrast: {}, targets: {}, reflow: {}, focus: {}, forced: {} };
  const dismiss = async (page) => { await page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} }); };
  // 1. contrast per scheme, 1440 instance A
  {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 1440, height: 900 } });
    await dismiss(page); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
    await page.evaluate((s) => { window.__SEL = s; }, SEL);
    for (const n of [1, 2, 3, 4]) {
      await page.evaluate((n) => { const f = document.querySelector('.site-footer'); f.className = f.className.replace(/color-scheme-\d+/g, 'color-scheme-' + n); }, n);
      await page.waitForTimeout(150);
      const m = await page.evaluate(sample);
      const row = {};
      for (const [k, v] of Object.entries(m)) {
        if (!v) { row[k] = null; continue; }
        const chain = v.bg.map(parse).filter((p) => p && p.a > 0); let base = [255, 255, 255]; for (let i = chain.length - 1; i >= 0; i--) base = over(chain[i], base);
        const fg = parse(v.color); const fgc = over({ rgb: fg.rgb, a: fg.a * Number(v.opacity) }, base);
        row[k] = { color: v.color, bg: base.map(Math.round).join(','), ratio: r2(ratio(fgc, base)), size: v.size, text: v.text };
      }
      out.contrast[n] = row;
    }
    await browser.close();
  }
  // 2. targets (1440, 375) + focus ring + forced
  for (const vw of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: vw, height: 900 } });
    await dismiss(page); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
    out.targets[vw] = await page.evaluate(() => {
      const rows = [];
      document.querySelectorAll('.site-footer a, .site-footer button, .site-footer summary, .site-footer input').forEach((e) => {
        if (e.closest('dialog') || e.closest('.overlay-dialog')) return;
        const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
        rows.push({ cls: (e.className && e.className.baseVal === undefined ? e.className : '') , tag: e.tagName, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, text: (e.textContent || '').trim().slice(0, 20) });
      });
      const by = {};
      rows.forEach((r) => { const k = r.tag + '.' + String(r.cls).split(' ')[0]; const a = by[k] || (by[k] = { n: 0, minW: 1e9, minH: 1e9 }); a.n++; a.minW = Math.min(a.minW, r.w); a.minH = Math.min(a.minH, r.h); });
      return by;
    });
    // focus ring: tab through footer
    const foc = [];
    await page.evaluate(() => { const l = document.querySelector('.site-footer a, .site-footer summary, .site-footer button'); l && l.focus(); });
    await page.keyboard.press('Shift+Tab');
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const d = await page.evaluate(() => {
        const e = document.activeElement; if (!e || !e.closest('.site-footer')) return null;
        const c = getComputedStyle(e); const chain = []; for (let x = e; x; x = x.parentElement) chain.push(getComputedStyle(x).backgroundColor);
        const r = e.getBoundingClientRect();
        return { el: e.tagName + '.' + String(e.className).split(' ')[0], fv: e.matches(':focus-visible'), oc: c.outlineColor, os: c.outlineStyle, ow: c.outlineWidth, off: c.outlineOffset, bg: chain, y: Math.round(r.top), h: Math.round(r.height) };
      });
      if (d) { const chain = d.bg.map(parse).filter((p) => p && p.a > 0); let base = [255, 255, 255]; for (let k = chain.length - 1; k >= 0; k--) base = over(chain[k], base); const oc = parse(d.oc); d.ratio = oc ? r2(ratio(over(oc, base), base)) : null; delete d.bg; foc.push(d); }
    }
    out.focus[vw] = foc;
    await browser.close();
  }
  // 3. forced colors chevron (375, instance with summary)
  {
    const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 375, height: 900 } });
    await dismiss(page); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
    for (const fc of ['none', 'active']) {
      await page.emulateMedia({ forcedColors: fc });
      await page.waitForTimeout(200);
      out.forced[fc] = await page.evaluate(() => {
        const s = document.querySelector('.site-footer__summary'); if (!s) return null;
        const a = getComputedStyle(s, '::after'); const c = getComputedStyle(s);
        return { after: { content: a.content, w: a.width, h: a.height, bTop: a.borderTopWidth + ' ' + a.borderTopStyle + ' ' + a.borderTopColor, bRight: a.borderRightWidth + ' ' + a.borderRightStyle + ' ' + a.borderRightColor, bBottom: a.borderBottomWidth + ' ' + a.borderBottomStyle + ' ' + a.borderBottomColor, display: a.display }, color: c.color, h: s.getBoundingClientRect().height };
      });
    }
    await page.emulateMedia({ forcedColors: 'none' });
    await browser.close();
  }
  // 4. reflow
  for (const [w, h] of [[320, 568], [320, 256]]) {
    for (const p of ['/?view=qa-site-footer', '/']) {
      const { browser, page } = await openPreview({ path: p, viewport: { width: w, height: h } });
      await dismiss(page); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelectorAll('.site-footer details').forEach((d) => (d.open = true)));
      const m = await page.evaluate(() => {
        const wide = []; document.querySelectorAll('.site-footer *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 0.5 && !e.closest('dialog')) wide.push(e.tagName + '.' + String(e.className && e.className.baseVal === undefined ? e.className : '').split(' ')[0] + ' ' + Math.round(r.right)); });
        return { docScrollW: document.documentElement.scrollWidth, bodyScrollW: document.body.scrollWidth, iw: innerWidth, footers: document.querySelectorAll('.site-footer').length, wide: wide.slice(0, 6) };
      });
      out.reflow[w + 'x' + h + ' ' + p] = m;
      await browser.close();
    }
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log('written', process.argv[2]);
})().catch((e) => { console.error(e); process.exit(1); });
