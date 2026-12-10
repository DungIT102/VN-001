/**
 * mc-t07-a11y.cjs — PRD-16 main-collection T07 A1/A2 (Chromium): Tab order that su (radio -> nut loc -> drawer: select, summary, checkbox, gia -> submit -> chip),
 * Esc tra focus, focus bi che (elementFromPoint) + tuong phan ring, axe 4 trang thai x 1440/375, scrollWidth 320 (trang + drawer), forced-colors anh.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/mc-t07-a11y.cjs <outDir> [engine]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs'), np = require('path');
const out = process.argv[2] || '.';
const engine = process.argv[3] || 'chromium';
fs.mkdirSync(out, { recursive: true });
const V = '?view=qa-main-collection';
const BASE = '/collections/all-dresses' + V;
const CHIP = '/collections/all-dresses' + V + '&filter.v.availability=1&filter.v.price.lte=1500000';
const EMPTY = '/collections/all-dresses' + V + '&filter.v.price.gte=999999999';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const res = {};
const axe = async (page, include) => {
  let b = new AxeBuilder({ page }).withTags(TAGS); for (const i of include || []) b = b.include(i);
  const r = await b.analyze();
  return { n: r.violations.length, v: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 160), s: (n.failureSummary || '').slice(0, 200) })) })) };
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
window.__focusInfo=()=>{const el=document.activeElement;if(!el||el===document.body)return {body:true};const cs=getComputedStyle(el);const bg=__bg(el);const oc=__over(__rgba(cs.outlineColor),bg);const r=el.getBoundingClientRect();
 const pts=[[.5,.5],[.1,.1],[.9,.9]].map(([x,y])=>{const t=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);return !!t&&(t===el||el.contains(t)||t.contains(el)||(t.tagName==='LABEL'&&t.control===el)||(el.tagName==='INPUT'&&el.closest('label')&&el.closest('label').contains(t)));});
 const hdr=document.querySelector('header,.site-header');const hb=hdr?hdr.getBoundingClientRect():null;const hs=hdr?getComputedStyle(hdr).position:null;
 return {tag:el.tagName.toLowerCase(),type:el.type||null,name:el.name||null,cls:(el.className&&el.className.toString().split(' ')[0])||null,txt:(el.textContent||'').trim().slice(0,30),aria:el.getAttribute('aria-label'),inDialog:!!el.closest('dialog'),fv:el.matches(':focus-visible'),outline:cs.outlineStyle+' '+cs.outlineWidth+' off '+cs.outlineOffset,outlineRatio:__ratio(oc,bg),inViewport:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,visiblePts:pts,hdrPos:hs,hdrBottom:hb?Math.round(hb.bottom):null,top:Math.round(r.top),w:+r.width.toFixed(1),h:+r.height.toFixed(1)};};
`;
const fi = (page) => page.evaluate(() => window.__focusInfo());
const open = async (path, w, h, forced) => {
  const o = await openPreview({ path, browserName: engine, viewport: { width: w, height: h } });
  if (forced) await o.page.emulateMedia({ forcedColors: 'active' });
  await o.page.addScriptTag({ content: HELP }); await prep(o.page); await settle(o.page);
  return o;
};
const tabs = async (page, n, stopFn) => {
  const a = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab'); await settle(page, 'body', { timeout: 800 });
    const f = await fi(page); a.push(f);
    if (stopFn && stopFn(f)) break;
  }
  return a;
};

(async () => {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const k = String(w); res[k] = {};
    try {
      // ---- keyboard flow
      let { browser, page } = await open(BASE, w, h);
      await page.evaluate(() => { const t = document.querySelector('.main-collection__toolbar'); t.setAttribute('tabindex', '-1'); t.focus(); t.removeAttribute('tabindex'); });
      res[k].tabToolbar = await tabs(page, 6, f => f.cls === 'main-collection__filter-button');
      res[k].filterBtnFocused = res[k].tabToolbar.some(f => f.cls === 'main-collection__filter-button');
      await page.keyboard.press('Enter'); await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
      res[k].afterOpen = await fi(page);
      res[k].drawerTab = await tabs(page, 40, null);
      // trap check: do all tab stops stay in dialog?
      res[k].drawerAllInside = res[k].drawerTab.every(f => f.inDialog);
      res[k].drawerHasSubmit = res[k].drawerTab.some(f => f.type === 'submit');
      await page.screenshot({ path: np.join(out, `drawer-tab-${k}.png`) });
      await page.keyboard.press('Escape'); await settle(page, 'body');
      res[k].afterEsc = await fi(page);
      res[k].dialogOpenAfterEsc = await page.locator('dialog[open]').count();
      // reopen, operate by keyboard: summary toggle via Enter/Space, price fill, submit via Enter
      await page.locator('.main-collection__filter-button').first().focus();
      await page.keyboard.press('Space'); await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
      const kb = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab'); await settle(page, 'dialog[open]', { timeout: 600 });
        const f = await fi(page);
        if (f.tag === 'summary') { const before = await page.evaluate(() => document.activeElement.parentElement.open); await page.keyboard.press(i % 2 ? 'Enter' : 'Space'); await settle(page, 'dialog[open]'); const after = await page.evaluate(() => document.activeElement.parentElement.open); f.toggled = before !== after; f.stillFocused = (await fi(page)).tag === 'summary'; }
        if (f.tag === 'input' && f.type === 'checkbox') { await page.keyboard.press('Space'); f.checkedAfterSpace = await page.evaluate(() => document.activeElement.checked); }
        if (f.name === 'filter.v.price.lte') { await page.keyboard.type('1500000'); f.typed = await page.evaluate(() => document.activeElement.value); }
        kb.push(f);
        if (f.type === 'submit') break;
      }
      res[k].drawerKeyboardOps = kb;
      await page.screenshot({ path: np.join(out, `drawer-ops-${k}.png`) });
      await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.keyboard.press('Enter')]);
      await settle(page);
      res[k].afterSubmitUrl = page.url().replace(/^.*\/collections/, '/collections');
      res[k].chipsCount = await page.locator('ul.main-collection__active li').count();
      await page.addScriptTag({ content: HELP });
      await page.evaluate(() => { const l = document.querySelector('.main-collection__active'); if (l) { l.scrollIntoView({ block: 'center' }); const t = document.querySelector('.main-collection__toolbar'); t.setAttribute('tabindex', '-1'); t.focus(); t.removeAttribute('tabindex'); } });
      res[k].tabToChips = await tabs(page, 12, f => f.cls === 'main-collection__active-clear');
      await browser.close();

      // ---- axe 4 states
      res[k].axe = {};
      ({ browser, page } = await open(BASE, w, h));
      res[k].axe.s1_default = await axe(page, ['.main-collection']);
      await page.locator('.main-collection__filter-button').first().click(); await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
      for (const s of await page.locator('dialog[open] details.facet-filters__group').all()) if (!(await s.evaluate(e => e.open))) await s.locator('summary').click();
      await settle(page, 'dialog[open]');
      res[k].axe.s2_drawerOpen = await axe(page, ['.main-collection', 'dialog[open]']);
      res[k].axe.s2_drawerOpen_fullPage = await axe(page);
      await browser.close();
      ({ browser, page } = await open(CHIP, w, h));
      await page.evaluate(() => document.querySelector('.main-collection__active')?.scrollIntoView({ block: 'center' })); await settle(page, '.main-collection');
      res[k].axe.s3_chips = await axe(page, ['.main-collection']);
      res[k].axe.s3_chips_fullPage = await axe(page);
      await browser.close();
      ({ browser, page } = await open(EMPTY, w, h));
      await page.evaluate(() => document.querySelector('.main-collection__empty')?.scrollIntoView({ block: 'center' })); await settle(page, '.main-collection');
      res[k].axe.s4_empty = await axe(page, ['.main-collection']);
      res[k].axe.s4_empty_fullPage = await axe(page);
      await browser.close();
    } catch (e) { res[k].error = e.stack || e.message; }
    fs.writeFileSync(np.join(out, 'result.json'), JSON.stringify(res, null, 1));
  }

  // ---- A2
  res.a2 = {};
  try {
    for (const [name, path] of [['default', BASE], ['chips', CHIP], ['empty', EMPTY], ['best-sellers', '/collections/best-sellers' + V]]) {
      const { browser, page } = await open(path, 320, 640);
      res.a2['page_' + name] = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, over: [...document.querySelectorAll('.main-collection *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 5).map(e => e.className.toString().slice(0, 50) + ' r=' + Math.round(e.getBoundingClientRect().right)) }));
      if (name === 'default') {
        await page.locator('.main-collection__filter-button').first().click(); await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
        for (const s of await page.locator('dialog[open] details.facet-filters__group').all()) if (!(await s.evaluate(e => e.open))) await s.locator('summary').click();
        await settle(page, 'dialog[open]');
        res.a2.drawer320 = await page.evaluate(() => ({ docSw: document.documentElement.scrollWidth, docCw: document.documentElement.clientWidth, scrollers: [...document.querySelectorAll('dialog[open], dialog[open] *')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline').slice(0, 6).map(e => e.tagName + '.' + e.className.toString().slice(0, 40) + ' sw=' + e.scrollWidth + ' cw=' + e.clientWidth) }));
        await page.screenshot({ path: np.join(out, 'drawer-320.png') });
      }
      if (name === 'chips') await page.screenshot({ path: np.join(out, 'chips-320.png') });
      await browser.close();
    }
    // zoom-400 equiv at 1280: viewport 320 done above; also 1280 deviceScaleFactor not emulated by layout; note.
    // forced colors
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      let { browser, page } = await open(CHIP, w, h, true);
      await page.evaluate(() => document.querySelector('.main-collection__toolbar').scrollIntoView({ block: 'center' })); await settle(page, '.main-collection');
      await page.locator('.main-collection__toolbar').screenshot({ path: np.join(out, `forced-toolbar-${w}.png`) });
      await page.evaluate(() => { const t = document.querySelector('.main-collection__toolbar'); t.setAttribute('tabindex', '-1'); t.focus(); t.removeAttribute('tabindex'); });
      const ft = await tabs(page, 4, null); res.a2['forcedToolbarFocus_' + w] = ft.map(f => ({ cls: f.cls, type: f.type, outline: f.outline, fv: f.fv }));
      await page.screenshot({ path: np.join(out, `forced-focus-radio-${w}.png`) });
      await page.evaluate(() => { document.querySelector('.main-collection__active').scrollIntoView({ block: 'center' }); }); await settle(page, '.main-collection');
      await page.locator('.main-collection__chip').first().focus(); await settle(page, '.main-collection');
      res.a2['forcedChipFocus_' + w] = await fi(page);
      await page.screenshot({ path: np.join(out, `forced-chips-${w}.png`) });
      await page.locator('.main-collection__filter-button').first().click(); await page.locator('dialog[open]').waitFor(); await settle(page, 'dialog[open]');
      for (const s of await page.locator('dialog[open] details.facet-filters__group').all()) if (!(await s.evaluate(e => e.open))) await s.locator('summary').click();
      await settle(page, 'dialog[open]');
      await page.locator('dialog[open] input[type=checkbox]').first().focus().catch(() => {}); await settle(page, 'dialog[open]');
      res.a2['forcedDrawerFocus_' + w] = await fi(page);
      await page.screenshot({ path: np.join(out, `forced-drawer-${w}.png`) });
      await browser.close();
    }
  } catch (e) { res.a2.error = e.stack || e.message; }
  fs.writeFileSync(np.join(out, 'result.json'), JSON.stringify(res, null, 1));
  console.log('done');
})().catch(e => { console.error(e.stack || e.message); fs.writeFileSync(np.join(out, 'partial.json'), JSON.stringify(res, null, 1)); process.exit(1); });
