// PRD-12b T02a AC-A1: tuong phan form newsletter inline (footer) theo scheme 1..4 + axe .site-footer.
// Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-inline-contrast.cjs <out.json>
// Doi class color-scheme-N tren phan tu mang class scheme gan nhat cua .site-footer. Chi Chromium. Khong sua file theme.
const fs = require('fs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview } = require('./preview.cjs');
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const L = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/) || s.match(/color\(srgb ([^)]+)\)/); if (!m) return null; let p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); if (s.startsWith('color(')) p = p.map((v, i) => (i < 3 ? v * 255 : v)); return { rgb: p.slice(0, 3), a: p[3] === undefined ? 1 : p[3] }; };
const over = (fg, bg) => fg.a >= 1 ? fg.rgb : fg.rgb.map((v, i) => v * fg.a + bg[i] * (1 - fg.a));
const r2 = (n) => Math.round(n * 100) / 100;
(async () => {
  const out = { date: new Date().toISOString(), schemes: {} };
  const { browser, page } = await openPreview({ path: '/?view=qa-site-footer', viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} });
  await page.route('**/contact**', (r) => r.request().method() === 'POST' ? r.abort() : r.continue());
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const form = page.locator('.site-footer .newsletter-form--inline').first();
  await form.scrollIntoViewIfNeeded();
  const input = form.locator('input[type=email]'), btn = form.locator('button[type=submit]');
  await input.fill('test@example.com');
  const info = await page.evaluate(() => { const f = document.querySelector('.site-footer'); const s = f.closest('[class*="color-scheme-"]') || f; return { cls: s.className, tag: s.tagName, self: s === f }; });
  out.schemeEl = info;
  for (const n of [1, 2, 3, 4]) {
    await page.evaluate((n) => { const f = document.querySelector('.site-footer'); const s = f.closest('[class*="color-scheme-"]') || f; s.className = s.className.replace(/color-scheme-\d+/g, 'color-scheme-' + n); }, n);
    await page.waitForTimeout(150);
    const m = await page.evaluate(() => {
      const f = document.querySelector('.site-footer'), i = f.querySelector('.newsletter-form--inline input[type=email]'), b = f.querySelector('.newsletter-form--inline button[type=submit]');
      const cs = (e, p, pe) => getComputedStyle(e, pe)[p];
      // nen footer thuc: di len den nen khong trong suot
      const bgOf = (e) => { const st = []; for (let x = e; x; x = x.parentElement) st.push(getComputedStyle(x).backgroundColor); return st; };
      return { footerBgChain: bgOf(f), inputColor: cs(i, 'color'), inputBg: cs(i, 'backgroundColor'), inputBorder: cs(i, 'borderTopColor'), ph: cs(i, 'color', '::placeholder'), btnBg: cs(b, 'backgroundColor'), btnColor: cs(b, 'color'), btnBorder: cs(b, 'borderTopColor'), outline: null };
    });
    let footBg = [255, 255, 255];
    for (const s of m.footerBgChain) { const p = parse(s); if (p && p.a > 0) { footBg = over(p, [255, 255, 255]); if (p.a >= 1) break; } }
    // bg chain: composite properly
    const chain = m.footerBgChain.map(parse).filter((p) => p && p.a > 0); let base = [255, 255, 255]; for (let k = chain.length - 1; k >= 0; k--) base = over(chain[k], base);
    footBg = base;
    const iBg = over(parse(m.inputBg), footBg), bBg = over(parse(m.btnBg), footBg);
    const iTxt = over(parse(m.inputColor), iBg), ph = over(parse(m.ph), iBg), bTxt = over(parse(m.btnColor), bBg);
    // focus ring
    const focus = {};
    for (const [k, loc, bg] of [['input', input, iBg], ['button', btn, bBg]]) {
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await loc.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); // focus-visible bang ban phim
      const fv = await loc.evaluate((e) => { const c = getComputedStyle(e); return { matches: e.matches(':focus-visible'), outlineColor: c.outlineColor, outlineStyle: c.outlineStyle, outlineWidth: c.outlineWidth, offset: c.outlineOffset, shadow: c.boxShadow }; });
      const oc = parse(fv.outlineColor);
      focus[k] = { ...fv, vsFooter: oc ? r2(ratio(over(oc, footBg), footBg)) : null, vsElem: oc ? r2(ratio(over(oc, footBg), bg)) : null };
    }
    out.schemes[n] = {
      raw: m, footBg, iBg, bBg,
      a_text: r2(ratio(iTxt, iBg)), b_placeholder: r2(ratio(ph, iBg)), c_fieldVsFooter: r2(ratio(iBg, footBg)), d_btnVsFooter: r2(ratio(bBg, footBg)), e_btnText: r2(ratio(bTxt, bBg)), f_focus: focus,
    };
    await page.screenshot({ path: require('path').join(require('path').dirname(process.argv[2]), 'inline-scheme' + n + '.png'), clip: await form.boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 80), width: 1440, height: Math.min(300, 900 - Math.max(0, b.y - 80)) })).catch(() => undefined) }).catch(() => {});
  }
  await browser.close();
  // axe scheme mac dinh
  out.axe = {};
  for (const [path, vw] of [['/?view=qa-site-footer', 1440], ['/?view=qa-site-footer', 375]]) {
    const o = await openPreview({ path, viewport: { width: vw, height: 900 } });
    await o.page.addInitScript(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} });
    await o.page.reload({ waitUntil: 'load' }); await o.page.waitForTimeout(1500);
    const r = await new AxeBuilder({ page: o.page }).include('.site-footer').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    out.axe[vw] = { violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((x) => x.target.join(' ') + ' :: ' + (x.failureSummary || '').split('\n').slice(0, 3).join(' | ')) })), incomplete: r.incomplete.map((v) => v.id + ':' + v.nodes.length) };
    await o.browser.close();
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log('written', process.argv[2]);
})().catch((e) => { console.error(e); process.exit(1); });
