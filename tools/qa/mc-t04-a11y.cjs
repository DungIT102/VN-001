/**
 * mc-t04-a11y.cjs — PRD-16 main-collection T04 AC-A1 + AC-X4(a11y): chip/empty/drawer-disabled (mo phong) axe, ten chip (on/off nhom, on = mo phong DOM),
 * target size, focus ring chip + Clear all, tuong phan chu chip, Tab order, forced-colors summary -/+ anh. Chi Chromium.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-t04-a11y.cjs <outDir>
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs'), np = require('path');
const out = process.argv[2] || '.';
fs.mkdirSync(out, { recursive: true });
const CHIP = '/collections/all-dresses?view=qa-main-collection&sort_by=price-ascending&filter.v.availability=1&filter.v.price.gte=100000&filter.v.price.lte=5000000';
const EMPTY = '/collections/all-dresses?view=qa-main-collection&filter.v.price.gte=999999999';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const res = {};
const axe = async (page, include) => {
  let b = new AxeBuilder({ page }).withTags(TAGS); if (include) b = b.include(include);
  const r = await b.analyze();
  return { n: r.violations.length, v: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 160), s: (n.failureSummary || '').slice(0, 220) })) })) };
};
const prep = async (page) => {
  await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup').forEach(e => e.remove()));
  for (const t of ['Decline', 'Reject all', 'Decline all']) { const b = page.getByRole('button', { name: t }); if (await b.count()) { try { await b.first().click({ timeout: 1500 }); } catch (e) {} } }
};
const HELP = `
window.__rgba=(c)=>{const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255];};
window.__lin=(v)=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
window.__L=(c)=>0.2126*__lin(c[0])+0.7152*__lin(c[1])+0.0722*__lin(c[2]);
window.__ratio=(a,b)=>{const x=__L(a),y=__L(b);return +((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)).toFixed(2);};
window.__over=(f,b)=>{const a=f[3];return [f[0]*a+b[0]*(1-a),f[1]*a+b[1]*(1-a),f[2]*a+b[2]*(1-a),1];};
window.__bg=(el)=>{const st=[];for(let e=el;e;e=e.parentElement){const c=__rgba(getComputedStyle(e).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break;}}let b=[255,255,255,1];for(let i=st.length-1;i>=0;i--)b=__over(st[i],b);return b;};
window.__probe=(el)=>{const cs=getComputedStyle(el);const bg=__bg(el);const fg=__over(__rgba(cs.color),bg);const oc=__over(__rgba(cs.outlineColor),bg);const b=el.getBoundingClientRect();return {txt:el.textContent.trim(),aria:el.getAttribute('aria-label'),w:+b.width.toFixed(1),h:+b.height.toFixed(1),textRatio:__ratio(fg,bg),fv:el.matches(':focus-visible'),outline:cs.outlineStyle+' '+cs.outlineWidth+' off '+cs.outlineOffset,outlineRatio:__ratio(oc,bg),bg:bg.slice(0,3).map(Math.round).join(',')};};
`;

(async () => {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const k = String(w); res[k] = {};
    // ---- chips
    let { browser, page } = await openPreview({ path: CHIP, viewport: { width: w, height: h } });
    await page.addScriptTag({ content: HELP }); await prep(page); await settle(page);
    const list = page.locator('ul.main-collection__active');
    await list.scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector('.main-collection__active').scrollIntoView({ block: 'center' })); await settle(page, '.main-collection');
    res[k].chipsAria = await list.ariaSnapshot();
    res[k].chipLinks = await page.evaluate(() => [...document.querySelectorAll('.main-collection__chip,.main-collection__active-clear')].map(a => __probe(a)));
    res[k].nameContainsVisible_off = res[k].chipLinks.map(c => ({ vis: c.txt, aria: c.aria, ok: c.aria ? c.aria.toLowerCase().includes(c.txt.toLowerCase()) : true }));
    res[k].chipByRole = await page.getByRole('link', { name: /Remove filter/ }).evaluateAll(a => a.map(e => e.getAttribute('aria-label')));
    res[k].groupNameSetting = await page.evaluate(() => 'off in fixture (chip text has no "Availability:" prefix?) ' + [...document.querySelectorAll('.main-collection__chip span')].map(s => s.textContent).join(' | '));
    res[k].axeSectionOff = await axe(page, '.main-collection');
    // simulate group name ON (mirror liquid: "<label>: <value>")
    await page.evaluate(() => document.querySelectorAll('.main-collection__chip').forEach(a => { const s = a.querySelector('span'); const m = /^Remove filter: (.+?): (.+)$/.exec(a.getAttribute('aria-label') || ''); if (m && !s.textContent.startsWith(m[1] + ':')) s.textContent = m[1] + ': ' + m[2]; }));
    await settle(page, '.main-collection');
    res[k].chipLinksNameOn_SIMULATED = await page.evaluate(() => [...document.querySelectorAll('.main-collection__chip')].map(a => ({ vis: a.textContent.trim(), aria: a.getAttribute('aria-label'), ok: a.getAttribute('aria-label').toLowerCase().includes(a.textContent.trim().toLowerCase()), w: +a.getBoundingClientRect().width.toFixed(1), h: +a.getBoundingClientRect().height.toFixed(1), sw: document.documentElement.scrollWidth })));
    res[k].axeSectionOnSim = await axe(page, '.main-collection');
    // Tab order + focus ring
    await page.reload(); await page.addScriptTag({ content: HELP }); await prep(page); await settle(page);
    await page.evaluate(() => { const l = document.querySelector('.main-collection__active'); l.scrollIntoView({ block: 'center' }); const t = document.querySelector('.main-collection__toolbar'); t.setAttribute('tabindex', '-1'); t.focus(); t.removeAttribute('tabindex'); });
    res[k].tabOrder = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab'); await settle(page, '.main-collection');
      const info = await page.evaluate(() => { const e = document.activeElement; const p = window.__probe(e); p.cls = e.className.toString().split(' ')[0]; return p; });
      res[k].tabOrder.push(info);
      if (info.cls === 'main-collection__chip' || info.cls === 'main-collection__active-clear') await page.screenshot({ path: np.join(out, `focus-${k}-${res[k].tabOrder.length}.png`) });
      if (info.cls === 'main-collection__active-clear') break;
    }
    await browser.close();

    // ---- empty
    ({ browser, page } = await openPreview({ path: EMPTY, viewport: { width: w, height: h } }));
    await page.addScriptTag({ content: HELP }); await prep(page); await settle(page);
    await page.evaluate(() => document.querySelector('.main-collection__empty').scrollIntoView({ block: 'center' })); await settle(page, '.main-collection');
    res[k].emptyAria = await page.locator('.main-collection__empty').ariaSnapshot();
    res[k].emptyProbe = await page.evaluate(() => ({ text: __probe(document.querySelector('.main-collection__empty-text')), clear: (document.querySelector('.main-collection__empty-clear') ? __probe(document.querySelector('.main-collection__empty-clear')) : null), chipList: !!document.querySelector('.main-collection__active') }));
    res[k].axeEmpty = await axe(page, '.main-collection');
    res[k].axeEmptyPage = await axe(page);
    await browser.close();

    // ---- drawer with simulated disabled
    ({ browser, page } = await openPreview({ path: '/collections/all-dresses?view=qa-main-collection&filter.v.availability=1', viewport: { width: w, height: h } }));
    await page.addScriptTag({ content: HELP }); await prep(page); await settle(page);
    await page.locator('.main-collection__filter-button').first().click();
    await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
    for (const s of await page.locator('dialog[open] details.facet-filters__group').all()) if (!(await s.evaluate(e => e.open))) await s.locator('summary').click();
    await settle(page, 'dialog[open]');
    res[k].drawerInputsReal = await page.evaluate(() => [...document.querySelectorAll('dialog[open] .facet-filters__input')].map(i => ({ t: i.type, dis: i.disabled, chk: i.checked })).slice(0, 12));
    res[k].axeDrawerReal = await axe(page, 'dialog[open]');
    const mim = await page.evaluate(() => { const i = [...document.querySelectorAll('dialog[open] input.facet-filters__input:not(:checked)')][0]; if (!i) return null; i.disabled = true; i.setAttribute('data-sim', '1'); const lab = i.closest('label') || document.querySelector('label[for="' + i.id + '"]'); const cs = lab ? getComputedStyle(lab) : null; const bg = __bg(lab || i); const fg = cs ? __over(__rgba(cs.color), bg) : null; return { id: i.id, labelText: lab && lab.textContent.trim().slice(0, 40), labelOpacity: cs && cs.opacity, labelColor: cs && cs.color, ratioLabel: fg && __ratio(fg, bg), inputOpacity: getComputedStyle(i).opacity, inputBorder: getComputedStyle(i).borderTopColor }; });
    res[k].drawerDisabledSim = mim;
    await settle(page, 'dialog[open]');
    res[k].axeDrawerDisabledSIMULATED = await axe(page, 'dialog[open]');
    await browser.close();
  }

  // ---- forced colors (1440): summary +/- open & closed
  {
    const { browser, page } = await openPreview({ path: '/collections/all-dresses?view=qa-main-collection', viewport: { width: 1440, height: 900 } });
    await page.emulateMedia({ forcedColors: 'active' }); await prep(page); await settle(page);
    await page.locator('.main-collection__filter-button').first().click();
    await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
    const dets = page.locator('dialog[open] details.facet-filters__group');
    const n = await dets.count();
    for (let i = 0; i < n; i++) { const d = dets.nth(i); const open = await d.evaluate(e => e.open); if (i === 0 && !open) await d.locator('summary').click(); if (i === 1 && open) await d.locator('summary').click(); }
    await settle(page, 'dialog[open]');
    res.forced = await page.evaluate(() => [...document.querySelectorAll('dialog[open] details.facet-filters__group')].slice(0, 3).map(d => { const s = d.querySelector('summary'); const b = getComputedStyle(s, '::before'), a = getComputedStyle(s, '::after'); return { open: d.open, attrOpen: d.hasAttribute('open'), label: s.textContent.trim().slice(0, 30), before: { content: b.content, w: b.width, h: b.height, bg: b.backgroundColor, color: b.color, disp: b.display }, after: { content: a.content, w: a.width, h: a.height, bg: a.backgroundColor, color: a.color, disp: a.display, opacity: a.opacity, trf: a.transform } }; }));
    res.forcedAria = await page.locator('dialog[open]').ariaSnapshot();
    for (let i = 0; i < Math.min(n, 2); i++) { const s = dets.nth(i); await s.scrollIntoViewIfNeeded(); await s.screenshot({ path: np.join(out, `forced-group-${i}-${await s.evaluate(e => e.open ? 'open' : 'closed')}.png`) }); }
    await page.emulateMedia({ forcedColors: 'none' }); await settle(page, 'dialog[open]');
    await dets.nth(0).screenshot({ path: np.join(out, 'normal-group-0.png') });
    await browser.close();
  }
  fs.writeFileSync(np.join(out, 'result.json'), JSON.stringify(res, null, 1));
  console.log('done');
})().catch(e => { console.error(e.stack || e.message); fs.writeFileSync(np.join(out, 'partial.json'), JSON.stringify(res, null, 1)); process.exit(1); });
