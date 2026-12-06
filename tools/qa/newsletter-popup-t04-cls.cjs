/**
 * newsletter-popup-t04-cls.cjs - PRD-10 AC-T04-P1: CLS (rieng hadRecentInput) 3 kich ban x 1440/375 x 3 lan, Chromium, chan font, chan POST /contact.
 * Kich ban: s1 "/" tu mo sau delay (cho that) -> Esc; s2 /?customer_posted=true mo ngay; s3 tiem DOM nhanh form.errors + data-posted=error roi thay element.
 * Chay: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t04-cls.cjs <outDir>
 */
const fs = require('fs'); const path = require('path');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');
const outDir = process.argv[2]; fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OBS = `window.__ls=[];window.__shows=[];const d=(n)=>n&&n.nodeType===1?n.tagName.toLowerCase()+(n.id?'#'+n.id:'')+(typeof n.className==='string'&&n.className?'.'+n.className.trim().split(/\\s+/).slice(0,3).join('.'):''):null;
new PerformanceObserver((l)=>{for(const e of l.getEntries())window.__ls.push({t:+e.startTime.toFixed(0),v:+e.value.toFixed(5),input:e.hadRecentInput,src:(e.sources||[]).map((s)=>d(s.node))})}).observe({type:'layout-shift',buffered:true});
const sm=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){sm.apply(this,arguments);window.__shows.push(performance.now())};
if(!sessionStorage.__qi){sessionStorage.__qi=1;localStorage.removeItem('stf-newsletter-dismissed');localStorage.removeItem('stf-newsletter-subscribed')}`;
(async () => {
  const out = []; const posts = [];
  for (const w of [1440, 375]) {
    const { browser, context, page } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: w, height: 900 } });
    await page.close();
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
    await context.route(/\/contact(\?|$)/, (r) => { if (r.request().method() === 'POST') { posts.push(r.request().url()); return r.abort(); } return r.continue(); });
    const res = { vw: w, runs: [], errors: [] };
    try {
      for (let i = 0; i < 3; i++) for (const sc of ['s1', 's2', 's3']) {
        const p = await context.newPage(); await p.addInitScript(OBS);
        const run = { sc, i };
        try {
          await safeGoto(p, STORE + (sc === 's2' ? '/?customer_posted=true' : '/'), { waitUntil: 'load' });
          if (sc === 's3') {
            await sleep(500);
            await p.evaluate(() => {
              const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true);
              const inp = c.querySelector('#NewsletterPopup-Email'); inp.setAttribute('value', 'bad@x'); inp.value = 'bad@x';
              inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'NewsletterPopup-Error'); inp.setAttribute('autofocus', '');
              const err = document.createElement('p'); err.id = 'NewsletterPopup-Error'; err.className = 'newsletter-popup__error body-xs'; err.textContent = 'Please enter a valid email.';
              inp.after(err); c.setAttribute('data-posted', 'error'); c.querySelector('dialog').setAttribute('open', ''); window.__shows = []; e.replaceWith(c);
            });
          }
          if (sc === 's1') await sleep(8000); else await sleep(2500);
          run.opened = await p.evaluate(() => ({ modal: !!document.querySelector('newsletter-popup dialog')?.matches(':modal'), shows: window.__shows.length, gutter: getComputedStyle(document.documentElement).scrollbarGutter }));
          await p.keyboard.press('Escape'); await sleep(1200);
          run.closed = await p.evaluate(() => !document.querySelector('newsletter-popup dialog')?.open);
          const ls = await p.evaluate(() => window.__ls);
          run.cls = +ls.filter((e) => !e.input).reduce((a, e) => a + e.v, 0).toFixed(5);
          run.clsAll = +ls.reduce((a, e) => a + e.v, 0).toFixed(5);
          run.shifts = ls;
        } catch (e) { run.err = String(e).slice(0, 200); res.errors.push(run.err); }
        res.runs.push(run); await p.close();
      }
    } catch (e) { res.errors.push(String(e).slice(0, 300)); }
    out.push(res); await browser.close();
  }
  out.push({ posts });
  fs.writeFileSync(path.join(outDir, 'cls.json'), JSON.stringify(out, null, 1));
  for (const r of out.filter((x) => x.vw)) for (const u of r.runs) console.log(r.vw, u.sc, u.i, 'cls', u.cls, 'all', u.clsAll, 'open', JSON.stringify(u.opened), 'closed', u.closed, u.err || '', JSON.stringify(u.shifts || []));
  console.log('posts', posts.length);
})().catch((e) => { console.error(e); process.exit(1); });
