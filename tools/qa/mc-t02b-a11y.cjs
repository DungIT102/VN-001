/**
 * mc-t02b-a11y.cjs — PRD-16 main-collection T02b AC-A1/A2: tuong phan scheme 1-2 (doi class), focus ring (radio co luoi, drawer),
 * axe trang+drawer 375/1440, vung cham, scrollWidth 320. Chi Chromium.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-t02b-a11y.cjs <outDir> [path=/collections/all-dresses]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs'), np = require('path');
const out = process.argv[2] || '.';
const PATH = process.argv[3] || '/collections/all-dresses';
fs.mkdirSync(out, { recursive: true });
const res = {};
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];

const prep = async (page) => {
  await page.evaluate(() => { document.querySelectorAll('newsletter-popup,#NewsletterPopup').forEach(e => e.remove()); });
  for (const t of ['Decline', 'Reject all', 'Decline all']) {
    const b = page.getByRole('button', { name: t });
    if (await b.count()) { try { await b.first().click({ timeout: 1500 }); } catch (e) {} }
  }
};
const axe = async (page, include) => {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include);
  const r = await b.analyze();
  return { n: r.violations.length, v: r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 160), s: (n.failureSummary || '').slice(0, 200) })) })) };
};
const openDrawer = async (page) => {
  await page.locator('.main-collection__filter-button').first().click();
  await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
  for (const s of await page.locator('dialog[open] details.facet-filters__group').all()) {
    if (!(await s.evaluate(e => e.open))) await s.locator('summary').click();
  }
  await settle(page, 'dialog[open]');
};

// in-page helpers (string so we can reuse)
const HELP = `
window.__rgba = (c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0,0,1,1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0,0,1,1); const d = x.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; };
window.__lin = (v) => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
window.__L = (c) => 0.2126*__lin(c[0])+0.7152*__lin(c[1])+0.0722*__lin(c[2]);
window.__ratio = (a,b) => { const x=__L(a), y=__L(b); return +((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)).toFixed(2); };
window.__over = (f,b) => { const a=f[3]; return [f[0]*a+b[0]*(1-a), f[1]*a+b[1]*(1-a), f[2]*a+b[2]*(1-a), 1]; };
window.__bg = (el) => { const stack=[]; for (let e=el; e; e=e.parentElement) { const c=__rgba(getComputedStyle(e).backgroundColor); if (c[3]>0) { stack.push(c); if (c[3]>=1) break; } } let base=[255,255,255,1]; for (let i=stack.length-1;i>=0;i--) base=__over(stack[i],base); return base; };
`;

(async () => {
  const sw = {};
  for (const [w, h] of [[1440, 900], [375, 812], [320, 700]]) {
    const { browser, page } = await openPreview({ path: PATH, viewport: { width: w, height: h } });
    await page.addScriptTag({ content: HELP });
    await prep(page); await settle(page);
    const k = String(w); res[k] = {};
    res[k].schemeClass = await page.evaluate(() => [...document.querySelectorAll('[class*="color-scheme-"]')].map(e => e.tagName + '.' + [...e.classList].filter(c => /scheme/.test(c)).join('.')).slice(0, 6));
    if (w !== 320) res[k].axePage = await axe(page);
    else res[k].scroll = { doc: await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]) };
    await openDrawer(page);
    if (w !== 320) {
      res[k].axeDrawer = await axe(page, 'dialog[open]');
      res[k].axePageDrawerOpen = await axe(page);
    } else {
      res[k].scroll.drawerOpenDoc = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      res[k].scroll.dialog = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const o = [...d.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 0.5).map(e => e.className + ':' + e.getBoundingClientRect().right); return { sw: d.scrollWidth, cw: d.clientWidth, overflow: o.slice(0, 8) }; });
    }
    // touch targets
    res[k].targets = await page.evaluate(() => {
      const sel = '.main-collection__size-option,.main-collection__size-input,.main-collection__filter-button,dialog[open] summary,dialog[open] input,dialog[open] select,dialog[open] button,dialog[open] a,dialog[open] label';
      return [...document.querySelectorAll(sel)].map(e => { const b = e.getBoundingClientRect(); return { el: e.tagName.toLowerCase() + '.' + (e.className || '').toString().split(' ')[0] + (e.type ? '[' + e.type + ']' : ''), w: +b.width.toFixed(1), h: +b.height.toFixed(1), name: (e.getAttribute('aria-label') || e.textContent || e.name || '').trim().slice(0, 30) }; });
    });
    if (w === 1440) {
      // contrast per scheme
      for (const n of [1, 2]) {
        const r = await page.evaluate((n) => {
          const holder = document.querySelector('[class*="color-scheme-"]');
          const lst = [...document.querySelectorAll('[class*="color-scheme-"]')];
          const hs = lst.filter(e => e.querySelector('.main-collection__toolbar') || e.contains(document.querySelector('dialog[open]')) || e.matches('dialog'));
          const cands = hs.length ? hs : lst;
          cands.forEach(e => { [...e.classList].filter(c => /^color-scheme-/.test(c)).forEach(c => e.classList.remove(c)); e.classList.add('color-scheme-' + n); });
          const T = (label, sel, root = document) => { const el = root.querySelector(sel); if (!el) return { label, miss: true }; const cs = getComputedStyle(el); const bg = __bg(el); const fg = __over(__rgba(cs.color), bg); return { label, fg: fg.slice(0,3).map(Math.round).join(','), bg: bg.slice(0,3).map(Math.round).join(','), ratio: __ratio(fg, bg), need: 4.5 }; };
          const U = (label, el, prop, bgEl) => { if (!el) return { label, miss: true }; const cs = getComputedStyle(el); const bgc = __bg(bgEl || el.parentElement); const c = __over(__rgba(cs[prop]), bgc); return { label, prop, color: c.slice(0,3).map(Math.round).join(','), bg: bgc.slice(0,3).map(Math.round).join(','), ratio: __ratio(c, bgc), need: 3, width: cs.borderTopWidth }; };
          const d = document.querySelector('dialog[open]'); const q = (s, r = d) => r.querySelector(s);
          const rows = [];
          rows.push(T('count', '.main-collection__count'));
          rows.push(T('filter-button', '.main-collection__filter-button'));
          const opts = [...document.querySelectorAll('.main-collection__size-option')];
          opts.forEach((o, i) => { const cs = getComputedStyle(o); const bg = __bg(o); const fg = __over(__rgba(cs.color), bg); rows.push({ label: 'size-icon-' + i + (o.querySelector(':checked') ? '-checked' : '-unchecked'), fg: fg.slice(0,3).map(Math.round).join(','), bg: bg.slice(0,3).map(Math.round).join(','), ratio: __ratio(fg, bg), need: 3 }); });
          rows.push(T('drawer-title', '.facet-filters__title, h2', d));
          rows.push(T('drawer-summary', 'summary', d));
          rows.push(T('drawer-label', '.facet-filters__label', d));
          rows.push(T('price-label', '.facet-filters__price-label', d));
          rows.push(T('price-input-text', '.facet-filters__price-input', d));
          rows.push(T('select-text', '.facet-filters__select', d));
          rows.push(T('apply-btn', '.main-collection__apply', d));
          rows.push(T('clear', '.main-collection__clear', d));
          const pin = q('.facet-filters__price-input'); if (pin) { const ph = getComputedStyle(pin, '::placeholder'); const bg = __bg(pin); const fg = __over(__rgba(ph.color), bg); rows.push({ label: 'price-placeholder', fg: fg.slice(0,3).map(Math.round).join(','), bg: bg.slice(0,3).map(Math.round).join(','), ratio: __ratio(fg, bg), need: 4.5 }); }
          rows.push(U('price-input-border', pin, 'borderTopColor', d));
          rows.push(U('select-border', q('.facet-filters__select'), 'borderTopColor', d));
          const sws = [...d.querySelectorAll('.facet-filters__input--switch')];
          sws.forEach((s, i) => { rows.push(U('switch-border-' + i + (s.checked ? '-on' : '-off'), s, 'borderTopColor', d)); const bgc = __bg(s); const dbg = __bg(d); rows.push({ label: 'switch-fill-' + i, fill: bgc.slice(0,3).map(Math.round).join(','), ratioVsDialog: __ratio(bgc, dbg), need: 3, note: 'track bg vs dialog' }); });
          const cbs = [...d.querySelectorAll('input[type=checkbox]:not(.facet-filters__input--switch)')]; rows.push({ label: 'checkbox-count', n: cbs.length });
          const sums = [...d.querySelectorAll('summary')]; const dd = d.querySelector('details'); if (dd) rows.push(U('group-divider', dd, 'borderBottomColor', d));
          const closeB = d.querySelector('button[aria-label], button'); rows.push(T('close-btn', 'button', d));
          return { cls: cands.map(e => e.tagName + '.' + e.className.toString().slice(0, 60)), rows, sw: sws.map(s => ({ checked: s.checked, bg: getComputedStyle(s).backgroundColor, bc: getComputedStyle(s).borderTopColor, bw: getComputedStyle(s).borderTopWidth, ap: getComputedStyle(s).appearance })) };
        }, n);
        res[k]['contrast_s' + n] = r;
      }
      // focus rings: scheme 1 and 2, drawer elements via keyboard
      for (const n of [1, 2]) {
        await page.evaluate((n) => { [...document.querySelectorAll('[class*="color-scheme-"]')].forEach(e => { if (!e.querySelector('.main-collection__toolbar') && !e.querySelector('dialog') && !e.matches('dialog')) return; [...e.classList].filter(c => /^color-scheme-/.test(c)).forEach(c => e.classList.remove(c)); e.classList.add('color-scheme-' + n); }); }, n);
        await settle(page, 'dialog[open]');
        const ring = [];
        await page.evaluate(() => document.querySelector('dialog[open]').querySelector('button,summary,input,a').focus());
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press('Tab'); await settle(page, 'dialog[open]');
          const info = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.matches(':focus-visible')) return { skip: e && e.tagName }; const cs = getComputedStyle(e); const b = e.getBoundingClientRect(); const bg = __bg(e.closest('dialog') || document.body); const oc = __over(__rgba(cs.outlineColor), bg); return { el: e.tagName + '.' + e.className.toString().split(' ')[0] + (e.type ? '[' + e.type + ']' : ''), rect: [b.width, b.height].map(x => +x.toFixed(1)), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' off ' + cs.outlineOffset, oc: oc.slice(0,3).map(Math.round).join(','), bg: bg.slice(0,3).map(Math.round).join(','), ratio: __ratio(oc, bg), boxShadow: cs.boxShadow.slice(0, 80) }; });
          ring.push(info);
        }
        res[k]['focus_dialog_s' + n] = ring;
      }
      await page.screenshot({ path: np.join(out, 'drawer-focus-1440.png') });
      // close drawer, radio focus on toolbar
      await page.keyboard.press('Escape'); await settle(page);
      await page.evaluate(() => { document.querySelector('.main-collection__filter-button').focus(); });
      const radioFocus = [];
      for (let n of [1, 2]) {
        await page.evaluate((n) => { [...document.querySelectorAll('[class*="color-scheme-"]')].forEach(e => { if (!e.querySelector('.main-collection__toolbar')) return; [...e.classList].filter(c => /^color-scheme-/.test(c)).forEach(c => e.classList.remove(c)); e.classList.add('color-scheme-' + n); }); document.querySelector('.main-collection__count').scrollIntoView({ block: 'center' }); }, n);
        await settle(page);
        await page.evaluate(() => { const t = document.querySelector('.main-collection__toolbar'); t.setAttribute('tabindex', '-1'); t.focus(); t.removeAttribute('tabindex'); });
        for (let i = 0; i < 6; i++) {
          await page.keyboard.press('Tab'); await settle(page);
          const info = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.matches('.main-collection__size-input,.main-collection__filter-button')) return null; const cs = getComputedStyle(e); const b = e.getBoundingClientRect(); const lb = e.closest('label') ? e.closest('label').getBoundingClientRect() : null; const bg = __bg(e.parentElement); const oc = __over(__rgba(cs.outlineColor), bg); return { el: e.className.toString(), fv: e.matches(':focus-visible'), inputRect: { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }, labelRect: lb && { x: +lb.x.toFixed(1), y: +lb.y.toFixed(1), w: +lb.width.toFixed(1), h: +lb.height.toFixed(1) }, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' off ' + cs.outlineOffset, oc: oc.slice(0,3).map(Math.round).join(','), bg: bg.slice(0,3).map(Math.round).join(','), ratio: __ratio(oc, bg), checked: e.checked }; });
          if (info) { info.scheme = n; radioFocus.push(info); if (n === 1 && info.el.includes('size-input')) await page.screenshot({ path: np.join(out, `radio-focus-s${n}-${radioFocus.length}.png`), clip: await page.evaluate(() => { const b = document.querySelector('.main-collection__size').getBoundingClientRect(); return { x: Math.max(0, b.x - 40), y: Math.max(0, b.y - 20), width: 200, height: b.height + 40 }; }) }); }
        }
      }
      res[k].radioFocus = radioFocus;
    }
    await browser.close();
  }
  fs.writeFileSync(np.join(out, 'result.json'), JSON.stringify(res, null, 1));
  console.log('done');
})().catch(e => { console.error(e.stack || e.message); fs.writeFileSync(np.join(out, 'partial.json'), JSON.stringify(res, null, 1)); process.exit(1); });
