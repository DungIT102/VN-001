// PRD-03 announcement-bar a11y: A1 tuong phan (chu/link/icon/focus), A2 axe (+target-size, modal mo, 320 va 1280@400%), A3 vong focus chevron khep kin trong track.
// Chay: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/a11y-announcement-bar.cjs [urlPath="/?view=qa-announcement-bar"] [outDir=<tmp>/ab-a11y]
// Xuat trong outDir: out.json (A1/A2), a3.json (A3), a3-<w>-bar<i>(-zoom).png. Fixture can 5 thanh (scheme-1/2, co chevron). landmark-unique (5 thanh cung nhan) da biet, P2.
const fs = require('fs');
const path = require('path');
const T = path.resolve(__dirname, '..') + '/';
const URLPATH = process.argv[2] || '/?view=qa-announcement-bar';
const SP = path.resolve(process.argv[3] || path.join(require('os').tmpdir(), 'ab-a11y')) + '/';
fs.mkdirSync(SP, { recursive: true });
const { openPreview } = require(T + 'qa/preview.cjs');
const AxeBuilder = require(T + 'node_modules/@axe-core/playwright').default || require(T + 'node_modules/@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const fmt = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 100)) }));
const H = `
function parse(c){const m=c.match(/[\\d.]+/g).map(Number);return {r:m[0],g:m[1],b:m[2],a:m[3]===undefined?1:m[3]};}
function over(f,b){const a=f.a;return {r:f.r*a+b.r*(1-a),g:f.g*a+b.g*(1-a),b:f.b*a+b.b*(1-a),a:1};}
function lum(c){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);}
function cr(a,b){const x=lum(a),y=lum(b);return +((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)).toFixed(2);}
function bgOf(el){const stack=[];let e=el;while(e){const c=parse(getComputedStyle(e).backgroundColor);if(c.a>0)stack.push(c);if(c.a===1)break;e=e.parentElement;}
let base={r:255,g:255,b:255,a:1};for(let i=stack.length-1;i>=0;i--)base=over(stack[i],base);return base;}
function rgb(c){return 'rgb('+[c.r,c.g,c.b].map(Math.round)+')';}
function row(name,el,prop){const cs=getComputedStyle(el);const bg=bgOf(el);const col=cs[prop||'color'];const fg=over(parse(col),bg);return {name,fg:col,bg:rgb(bg),ratio:cr(fg,bg),fs:cs.fontSize,fw:cs.fontWeight,deco:cs.textDecorationLine};}
`;
async function runA11y() {
  const out = {};
  const { browser, page, status } = await openPreview({ path: URLPATH, viewport: { width: 1280, height: 900 } });
  out.status = status;
  out.sync = await page.evaluate(() => {
    const rules = [];
    for (const s of document.styleSheets) { try { for (const r of s.cssRules) { if (r.cssText.includes('announcement-bar__more') || r.cssText.includes('announcement-bar__list-link')) rules.push(r.cssText.slice(0, 200)); } } catch (e) {} }
    const m = document.querySelector('.announcement-bar__more'); const l = document.querySelector('.announcement-bar__list-link');
    return { rules, more: m && { w: getComputedStyle(m).width, h: getComputedStyle(m).height }, linkDec: l && getComputedStyle(l).textDecorationLine, fs: getComputedStyle(document.querySelector('.announcement-bar')).fontSize };
  });
  const bars = await page.locator('.announcement-bar').count();
  out.barCount = bars;
  for (let i = 0; i < bars; i++) await page.locator('.announcement-bar').nth(i).evaluate((e, i) => e.setAttribute('data-qa-i', i), i);
  out.contrast = [];
  for (let i = 0; i < bars; i++) {
    out.contrast.push(await page.evaluate(`(function(i){${H}
      const bar=document.querySelector('[data-qa-i="'+i+'"]');const res={cls:bar.className,rows:[]};
      const q=(s)=>bar.querySelector(s);
      const add=(n,s)=>{const el=typeof s==='string'?q(s):s;if(el)res.rows.push(row(n,el));};
      add('item text','.announcement-bar__text');add('heading','.announcement-bar__heading');add('bar link','.announcement-bar__link');
      add('chevron btn color','.announcement-bar__more');add('prev','.carousel__prev');add('next','.carousel__next');add('pause','.carousel__pause');
      const svg=q('.announcement-bar__more svg');if(svg)res.chevronSvg={stroke:getComputedStyle(svg).stroke,fill:getComputedStyle(svg).fill,color:getComputedStyle(svg).color};
      return res;})(${i})`));
  }
  out.bar = [];
  for (let i = 0; i < bars; i++) {
    const bar = page.locator('.announcement-bar').nth(i);
    const sel = `[data-qa-i="${i}"]`;
    const rec = { i };
    rec.axeClosed = fmt(await new AxeBuilder({ page }).include(sel).withTags(TAGS).analyze());
    const btn = bar.locator('.announcement-bar__more').first();
    if (await btn.count()) {
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      const id = await bar.locator('dialog').getAttribute('id');
      rec.axeOpen = fmt(await new AxeBuilder({ page }).include('#' + id).withTags(TAGS).analyze());
      rec.modal = await page.evaluate(`(function(id){${H}const d=document.getElementById(id);const rows=[];
        const add=(n,el)=>{if(el)rows.push(row(n,el));};
        add('heading',d.querySelector('.announcement-bar__list-heading'));add('text',d.querySelector('.announcement-bar__list-text'));add('link',d.querySelector('.announcement-bar__list-link'));
        const btns=d.querySelectorAll('button');btns.forEach((b,k)=>add('button'+k+' '+b.className,b));
        const li=d.querySelectorAll('.announcement-bar__list-item')[1];let rule=null;if(li){const cs=getComputedStyle(li);const bg=bgOf(li);rule={color:cs.borderTopColor,width:cs.borderTopWidth,bg:rgb(bg),ratio:cr(over(parse(cs.borderTopColor),bg),bg)};}
        return {open:d.open,modal:d.matches(':modal'),dlgBg:getComputedStyle(d).backgroundColor,backdrop:getComputedStyle(d,'::backdrop').backgroundColor,rows,rule,rects:[...d.querySelectorAll('button,a')].map(e=>{const r=e.getBoundingClientRect();return e.className.toString().slice(0,34)+' '+r.width.toFixed(1)+'x'+r.height.toFixed(1)})};})('${id}')`);
      rec.modalFocus = [];
      for (let k = 0; k < 5; k++) {
        await page.keyboard.press('Tab');
        rec.modalFocus.push(await page.evaluate(`(function(id){${H}const d=document.getElementById(id);const a=document.activeElement;if(!d.contains(a))return {out:a.tagName};const cs=getComputedStyle(a);const bg=bgOf(d);return {el:a.tagName+'.'+a.className.toString().slice(0,34),outline:cs.outlineStyle+' '+cs.outlineWidth+' '+cs.outlineColor,offset:cs.outlineOffset,ratioVsDialogBg:cr(over(parse(cs.outlineColor),bg),bg),fv:a.matches(':focus-visible')};})('${id}')`));
      }
      await page.keyboard.press('Escape');
    }
    out.bar.push(rec);
  }
  out.barFocus = [];
  for (let i = 0; i < bars; i++) {
    const sel = `[data-qa-i="${i}"]`;
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.locator(sel).evaluate((e) => e.scrollIntoView());
    const first = page.locator(`${sel} a, ${sel} button`).first();
    if (!(await first.count())) continue;
    await first.focus();
    for (let k = 0; k < 12; k++) {
      const info = await page.evaluate(`(function(s){${H}const a=document.activeElement;const bar=document.querySelector(s);if(!bar.contains(a)||a.closest('dialog'))return null;const cs=getComputedStyle(a);const r=a.getBoundingClientRect();const bg=bgOf(a);
        return {el:a.tagName+'.'+a.className.toString().slice(0,40),aria:a.getAttribute('aria-label'),rect:r.width.toFixed(1)+'x'+r.height.toFixed(1),outline:cs.outlineStyle+' '+cs.outlineWidth+' '+cs.outlineColor,offset:cs.outlineOffset,ratioOutlineVsBg:cr(over(parse(cs.outlineColor),bg),bg),fv:a.matches(':focus-visible'),ratioIcon:cr(over(parse(cs.color),bg),bg)};})('${sel}')`);
      if (info) out.barFocus.push({ bar: i, ...info });
      await page.keyboard.press('Tab');
    }
  }
  out.rects = await page.evaluate(() => [...document.querySelectorAll('.announcement-bar button,.announcement-bar a')].filter((e) => !e.closest('dialog')).map((e) => { const r = e.getBoundingClientRect(); return e.closest('.announcement-bar').getAttribute('data-qa-i') + ' ' + e.className.toString().slice(0, 34) + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1); }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  out.motionReduce = await page.evaluate(() => { const r = []; document.querySelectorAll('.announcement-bar, .announcement-bar *').forEach((e) => { const cs = getComputedStyle(e); if (cs.transitionDuration.split(',').some((x) => parseFloat(x) > 0) || cs.animationName !== 'none' || cs.scrollBehavior === 'smooth') r.push(e.tagName + '.' + e.className.toString().slice(0, 40) + ' t=' + cs.transitionProperty + '/' + cs.transitionDuration + ' a=' + cs.animationName + ' sb=' + cs.scrollBehavior); }); return r; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  out.motionNormal = await page.evaluate(() => { const r = []; document.querySelectorAll('.announcement-bar, .announcement-bar *').forEach((e) => { const cs = getComputedStyle(e); if (cs.transitionDuration.split(',').some((x) => parseFloat(x) > 0) || cs.animationName !== 'none') r.push(e.tagName + '.' + e.className.toString().slice(0, 40) + ' t=' + cs.transitionProperty + '/' + cs.transitionDuration); }); return r; });
  out.reflow = [];
  for (const [w, h, label] of [[320, 256, '320'], [320, 225, '1280@400%']]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
    const row = { label };
    row.closed = await page.evaluate(() => ({ docSW: document.documentElement.scrollWidth, docCW: document.documentElement.clientWidth, bars: [...document.querySelectorAll('.announcement-bar')].map((b) => b.scrollWidth - b.clientWidth) }));
    row.axe = fmt(await new AxeBuilder({ page }).include('.announcement-bar').withTags(TAGS).analyze());
    row.rects = await page.evaluate(() => [...document.querySelectorAll('.announcement-bar button,.announcement-bar a')].filter((e) => !e.closest('dialog') && e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return e.className.toString().slice(0, 30) + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1); }));
    for (let i = 0; i < bars; i++) {
      const b = page.locator('.announcement-bar').nth(i).locator('.announcement-bar__more').first();
      if (await b.count()) {
        await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(300);
        const id = await page.locator('.announcement-bar').nth(i).locator('dialog').getAttribute('id');
        row['modal' + i] = await page.evaluate((id) => { const d = document.getElementById(id); return { docSW: document.documentElement.scrollWidth, docCW: document.documentElement.clientWidth, dlgSW: d.scrollWidth, dlgCW: d.clientWidth, inner: [...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1).length, btns: [...d.querySelectorAll('button,a')].map((e) => { const r = e.getBoundingClientRect(); return e.className.toString().slice(0, 30) + ' ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1); }) }; }, id);
        row['axeModal' + i] = fmt(await new AxeBuilder({ page }).include('#' + id).withTags(TAGS).analyze());
        await page.keyboard.press('Escape');
      }
    }
    out.reflow.push(row);
  }
  fs.writeFileSync(SP + 'out.json', JSON.stringify(out, null, 1));
  console.log('done');
  await browser.close();
}

async function runA3() {
  const out = {};
  for (const [w, h] of [[1280, 900], [375, 700]]) {
    const { browser, page } = await openPreview({ path: URLPATH, viewport: { width: w, height: h } });
    out['sync' + w] = await page.evaluate(() => { const b = document.querySelector('.announcement-bar'); const m = document.querySelector('.announcement-bar__more'); return { cls: b.className, more: !!m }; });
    const bars = await page.locator('.announcement-bar').count();
    for (let i = 0; i < bars; i++) {
      const bar = page.locator('.announcement-bar').nth(i);
      if (!(await bar.locator('.announcement-bar__more').count())) continue;
      await bar.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await bar.locator('.carousel__slide').first().locator('a').first().focus().catch(() => {});
      let found = false;
      for (let k = 0; k < 10 && !found; k++) {
        found = await page.evaluate(() => document.activeElement.classList.contains('announcement-bar__more'));
        if (!found) await page.keyboard.press('Tab');
      }
      const rec = { w, bar: i, found };
      rec.cls = await bar.getAttribute('class');
      rec.m = await page.evaluate(() => {
        const a = document.activeElement; const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
        const bar = a.closest('.announcement-bar'); const track = bar.querySelector('.carousel__track') || a.parentElement;
        const tr = track.getBoundingClientRect(); const svg = a.querySelector('svg'); const sr = svg.getBoundingClientRect();
        const ow = parseFloat(cs.outlineWidth), oo = parseFloat(cs.outlineOffset);
        const ring = { l: r.left - oo - ow, t: r.top - oo - ow, r: r.right + oo + ow, b: r.bottom + oo + ow };
        const ringInner = { l: r.left - oo, t: r.top - oo, r: r.right + oo, b: r.bottom + oo };
        const clips = []; for (let e = a.parentElement; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const q = e.getBoundingClientRect(); clips.push({ cls: e.className.toString().slice(0, 30), ox: c.overflowX, oy: c.overflowY, l: q.left, t: q.top, r: q.right, b: q.bottom }); } }
        return { fv: a.matches(':focus-visible'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, offset: cs.outlineOffset, btn: { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }, track: { l: tr.left, t: tr.top, r: tr.right, b: tr.bottom }, ring, ringInner, svg: { l: sr.left, t: sr.top, r: sr.right, b: sr.bottom }, clips };
      });
      const m = rec.m;
      const insideAll = m.clips.every((c) => m.ring.l >= c.l - 0.01 && m.ring.t >= c.t - 0.01 && m.ring.r <= c.r + 0.01 && m.ring.b <= c.b + 0.01);
      const insideTrack = m.ring.l >= m.track.l - 0.01 && m.ring.t >= m.track.t - 0.01 && m.ring.r <= m.track.r + 0.01 && m.ring.b <= m.track.b + 0.01;
      const svgClear = m.svg.l >= m.ringInner.l && m.svg.t >= m.ringInner.t && m.svg.r <= m.ringInner.r && m.svg.b <= m.ringInner.b;
      rec.verdict = { insideAllClips: insideAll, insideTrack, svgInsideRingInner: svgClear };
      const bb = await bar.boundingBox();
      const file = SP + 'a3-' + w + '-bar' + i + '.png';
      await page.screenshot({ path: file, clip: { x: Math.max(0, bb.x), y: Math.max(0, bb.y - 4), width: Math.min(bb.width, w), height: bb.height + 8 } });
      rec.shot = file;
      const b = m.btn; const f2 = SP + 'a3-' + w + '-bar' + i + '-zoom.png';
      await page.screenshot({ path: f2, clip: { x: Math.max(0, b.l - 12), y: Math.max(0, b.t - 12), width: b.w + 24, height: b.h + 24 } });
      rec.zoom = f2;
      (out.a3 = out.a3 || []).push(rec);
    }
    await browser.close();
  }
  fs.writeFileSync(SP + 'a3.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

(async () => { await runA11y(); await runA3(); })().catch((e) => { console.error(e); process.exit(1); });
