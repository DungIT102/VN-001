/**
 * menu-drawer-t04-a11y.cjs — PRD-05 AC-T04-A1: reduced-motion, forced-colors, ariaSnapshot expanded, axe với cấp con mở.
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/menu-drawer-t04-a11y.cjs <outDir> ["/?view=qa-menu-drawer"]
 */
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const rmCookie = p => p.evaluate(() => document.querySelectorAll('[id*=cookie],#shopify-pc__banner').forEach(e => e.remove())).catch(() => {});
(async () => {
  const out = process.argv[2]; const url = process.argv[3] || '/?view=qa-menu-drawer';
  fs.mkdirSync(out, { recursive: true }); const res = {};
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const r = {};
    const { browser, page } = await openPreview({ path: url, viewport: { width: w, height: h }, contextOptions: { reducedMotion: 'reduce', forcedColors: 'active' } });
    await rmCookie(page);
    await page.locator('.site-header__menu').first().click(); await page.waitForTimeout(600);
    const dlg = page.locator('dialog[open]').first();
    r.snapClosed = await dlg.ariaSnapshot();
    r.counts = await page.evaluate(() => ({ details: document.querySelectorAll('dialog[open] .menu-drawer__details').length, current: document.querySelectorAll('dialog[open] [aria-current=page]').length }));
    const s1 = dlg.locator('summary').first(); await s1.click(); await page.waitForTimeout(300);
    r.snapL1Open = await dlg.ariaSnapshot();
    const s2 = dlg.locator('.menu-drawer__sublist summary').first(); r.l2count = await s2.count();
    if (r.l2count) { await s2.click(); await page.waitForTimeout(300); }
    r.snapL2Open = await dlg.ariaSnapshot();
    r.motion = await page.evaluate(() => {
      const d = document.querySelector('dialog[open]');
      const t = e => getComputedStyle(e).transitionDuration + ' / anim ' + getComputedStyle(e).animationDuration;
      return { dialog: t(d), backdrop: getComputedStyle(d, '::backdrop').transitionDuration, arrows: [...d.querySelectorAll('.menu-drawer__arrow')].map(t) };
    });
    r.forced = await page.evaluate(() => {
      const d = document.querySelector('dialog[open]');
      const c = e => { const s = getComputedStyle(e); return { color: s.color, bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor, opacity: s.opacity, deco: s.textDecorationLine, transform: s.transform, fill: s.fill, stroke: s.stroke, display: s.display }; };
      const sm = d.querySelector('summary'); const ar = d.querySelector('.menu-drawer__arrow');
      const cur = d.querySelector('[aria-current=page]');
      return { dialog: c(d), summary: c(sm), arrow: ar && c(ar), arrowHtml: ar && ar.outerHTML.slice(0, 300), arrowPath: ar && ar.querySelector('path') ? c(ar.querySelector('path')) : null, arrowBox: ar && JSON.stringify(ar.getBoundingClientRect()), current: cur ? c(cur) : null };
    });
    await s1.focus();
    await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    r.focusSummary = await page.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return { el: a.tagName + '.' + a.className, focusVisible: a.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, offset: s.outlineOffset }; });
    await page.screenshot({ path: path.join(out, 'forced-' + w + '.png') });
    const axe = await new AxeBuilder({ page }).include('dialog[open]').withTags(TAGS).analyze();
    r.axeForced = axe.violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).join(' | '));
    await browser.close();

    const o = await openPreview({ path: url, viewport: { width: w, height: h } });
    const p = o.page; await rmCookie(p);
    await p.locator('.site-header__menu').first().click(); await p.waitForTimeout(600);
    const dl = p.locator('dialog[open]').first();
    await dl.locator('summary').first().click(); await p.waitForTimeout(300);
    const t2 = dl.locator('.menu-drawer__sublist summary').first(); if (await t2.count()) { await t2.click(); await p.waitForTimeout(300); }
    r.opened = await p.evaluate(() => [...document.querySelectorAll('dialog[open] details')].map(d => d.open));
    const ax = await new AxeBuilder({ page: p }).include('dialog[open]').withTags(TAGS).analyze();
    r.axe = ax.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) }));
    r.axeIncomplete = ax.incomplete.map(v => v.id + ':' + v.nodes.map(n => n.target.join(' ')).join('|'));
    r.motionNormal = await p.evaluate(() => getComputedStyle(document.querySelector('dialog[open] .menu-drawer__arrow')).transitionDuration);
    await p.screenshot({ path: path.join(out, 'open-' + w + '.png') });
    await dl.locator('summary').first().hover(); await p.waitForTimeout(500);
    r.hover = await p.evaluate(() => {
      const d = document.querySelector('dialog[open]'); const s = d.querySelector('summary'); const cs = getComputedStyle(s);
      const lum = a => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(a[0]) + 0.7152 * f(a[1]) + 0.0722 * f(a[2]); };
      let el = s, bg; while (el) { bg = getComputedStyle(el).backgroundColor; if (!/, 0\)$|transparent/.test(bg)) break; el = el.parentElement; }
      const op = parseFloat(cs.opacity); const fg = cs.color.match(/[\d.]+/g).map(Number), b = bg.match(/[\d.]+/g).map(Number);
      const mix = [0, 1, 2].map(i => fg[i] * op + b[i] * (1 - op));
      const rt = (a, c) => ((Math.max(lum(a), lum(c)) + 0.05) / (Math.min(lum(a), lum(c)) + 0.05)).toFixed(2);
      return { opacity: op, color: cs.color, bg, ratioHover: rt(mix, b), ratioNormal: rt(fg, b) };
    });
    await o.browser.close();
    res[w] = r;
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res, null, 2)); console.log(JSON.stringify(res, null, 2));
})().catch(e => { console.error(e.message); process.exit(1); });
