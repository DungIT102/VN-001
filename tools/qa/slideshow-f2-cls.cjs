const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const OBS = () => { window.__ls = { entries: [], marks: [] };
  const desc = (n) => { if (!n) return null; if (n.nodeType!==1) n=n.parentElement; const c = typeof n.className==='string'?n.className.trim().split(/\s+/).slice(0,2).join('.'):''; return n.tagName.toLowerCase()+(c?'.'+c:''); };
  new PerformanceObserver((l)=>{for(const e of l.getEntries()) window.__ls.entries.push({t:e.startTime,v:e.value,input:e.hadRecentInput,src:(e.sources||[]).map(s=>({node:desc(s.node),prev:s.previousRect&&[s.previousRect.x,s.previousRect.y,s.previousRect.width,s.previousRect.height].map(Math.round),cur:s.currentRect&&[s.currentRect.x,s.currentRect.y,s.currentRect.width,s.currentRect.height].map(Math.round)}))})}).observe({type:'layout-shift',buffered:true}); };
(async()=>{
 const res=[];
 for (const idx of [0,1,2,3]) for (const vw of [375]) {
  const { browser, context, page } = await openPreview({ path:'/?view=qa-slideshow-controls-all', viewport:{width:vw,height:812}, noPopup:true, contextOptions:{hasTouch:true,isMobile:true} });
  await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, r=>r.abort());
  await context.route(/(carousel-slider|slide-video)\.js/, async r=>{await new Promise(x=>setTimeout(x,2000)); r.continue().catch(()=>{});});
  await page.addInitScript(OBS);
  await page.reload({waitUntil:'load'}); await page.waitForTimeout(3000);
  await page.addStyleTag({content:'#PBarNextFrameWrapper{display:none!important}'});
  const root = page.locator('.slideshow').nth(idx);
  const info = await root.evaluate(e=>({cls:e.className, car:(e.querySelector('.carousel')||e).className, def:!!customElements.get('carousel-slider')}));
  await root.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const marks=[]; const mark=l=>page.evaluate(x=>window.__ls.marks.push({label:x,t:performance.now()}),l);
  for(let i=1;i<=3;i++){await mark('next'+i); await root.locator('.carousel__next').first().click({timeout:5000}).catch(e=>marks.push('nextfail'+i)); await page.waitForTimeout(1200);}
  if(await root.locator('.carousel__pause').count()){await mark('pause');await root.locator('.carousel__pause').first().click({timeout:5000}).catch(()=>{});await page.waitForTimeout(500);await mark('play');await root.locator('.carousel__pause').first().click({timeout:5000}).catch(()=>{});await page.waitForTimeout(500);}
  const {entries,marks:mk}=await page.evaluate(()=>window.__ls);
  const ph=e=>{let p='load';for(const m of mk) if(e.t>=m.t)p=m.label;return p;};
  res.push({idx,vw,info,marks,total:entries.reduce((a,e)=>a+e.v,0),noInput:entries.filter(e=>!e.input).reduce((a,e)=>a+e.v,0),entries:entries.map(e=>({...e,phase:ph(e)}))});
  await browser.close();
 }
 require('fs').writeFileSync(process.argv[2],JSON.stringify(res,null,1));
 for(const r of res)console.log(r.idx,r.vw,r.info.cls,'|',r.info.car,'def',r.info.def,'total',r.total.toFixed(5),'noInput',r.noInput.toFixed(5),'n',r.entries.length,r.marks.join());
})().catch(e=>{console.error(e);process.exit(1)});
