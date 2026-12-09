// PRD-08 C1-FIX2: Add x2 trên ?view=qa-product-card, so drawer vs /cart.js lúc dialog[open] và sau 1 s; status aria-live, data-loading, focus sau Esc, đếm add.js/?sections=, độ trễ.
// Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-c1-drawer.cjs [chromium|firefox] <outDir> [tag]
const path=require('path');
const { openPreview } = require('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs');
const eng=process.argv[2]||'chromium', outDir=process.argv[3], tag=process.argv[4]||'';
(async()=>{
const out={engine:eng,rounds:[]};
const { browser, context, page } = await openPreview({ path:'/?view=qa-product-card', browserName:eng, viewport:{width:1440,height:900}});
try{
out.console=[];out.failed=[];out.nav=0;out.posts=[];out.sections=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))out.console.push(m.text().slice(0,200))});
page.on('pageerror',e=>out.console.push('pageerror '+e));
page.on('response',r=>{if(r.status()>=400)out.failed.push(r.status()+' '+r.url())});
page.on('request',r=>{const u=r.url();if(u.includes('/cart/add.js'))out.posts.push(r.method());if(u.includes('sections='))out.sections.push(u.slice(-90));});
page.on('framenavigated',f=>{if(f===page.mainFrame())out.nav++});
const origin=new URL(page.url()).origin;
await page.evaluate(()=>{const n=document.querySelector('#NewsletterPopup, newsletter-popup');if(n)n.remove()});
await context.request.post(origin+'/cart/clear.js');
out.nav=0;
const form=page.locator('form[data-product-card-form]').first();
const btn=form.locator('button[type=submit]');
const card=page.locator('.product-card:has(form[data-product-card-form])').first();
await page.evaluate(()=>{const s=document.querySelector('form[data-product-card-form]').closest('.product-card').querySelector('.product-card__status');window.__st=s;window.__log=[];new MutationObserver(()=>{window.__log.push(s.textContent)}).observe(s,{childList:true,characterData:true,subtree:true});});
const snap=()=>page.evaluate(()=>({lines:document.querySelectorAll('cart-drawer [data-key]').length,qty:[...document.querySelectorAll('cart-drawer [data-quantity-field]')].map(i=>Number(i.value))}));
const cart=async()=>{const c=await(await context.request.get(origin+'/cart.js')).json();return{item_count:c.item_count,lines:c.items.length,qty:c.items.map(i=>i.quantity)}};
for(const n of [1,2]){
 const r={round:n};
 const p0=out.posts.length,s0=out.sections.length;
 await page.evaluate(()=>{window.__log=[]});
 await card.scrollIntoViewIfNeeded();await card.hover();
 const t0=Date.now();
 await btn.click();
 r.duringLoading=await btn.evaluate(b=>({dl:b.hasAttribute('data-loading'),ad:b.getAttribute('aria-disabled')}));
 await page.locator('cart-drawer dialog[open]').waitFor({timeout:5000});
 r.latencyMs=Date.now()-t0;
 r.drawerAtOpen=await snap();r.cartAtOpen=await cart();
 r.afterOpenBtn=await btn.evaluate(b=>({dl:b.hasAttribute('data-loading'),ad:b.getAttribute('aria-disabled')}));
 await page.screenshot({path:path.join(outDir,'fix2-'+eng+tag+'-round'+n+'-open.png')});
 await page.waitForTimeout(1000);
 r.drawerAfter1s=await snap();r.cartAfter1s=await cart();
 const m=(d,c)=>d.lines===c.lines&&d.qty.join()===c.qty.join()&&d.qty.reduce((a,b)=>a+b,0)===c.item_count;
 r.matchAtOpen=m(r.drawerAtOpen,r.cartAtOpen);r.matchAfter1s=m(r.drawerAfter1s,r.cartAfter1s);
 r.statusLog=await page.evaluate(()=>window.__log);
 r.statusFinal=await page.evaluate(()=>window.__st.textContent);
 r.posts=out.posts.length-p0;r.sectionsReq=out.sections.length-s0;
 await page.keyboard.press('Escape');
 await page.locator('cart-drawer dialog[open]').waitFor({state:'detached',timeout:3000}).catch(()=>{});
 r.btnIsActive=await btn.evaluate(b=>b===document.activeElement);
 r.active=await page.evaluate(()=>{const a=document.activeElement;return a.tagName+'.'+a.className});
 out.rounds.push(r);
}
}catch(e){out.error=String(e).slice(0,400)}
await browser.close();
require('fs').writeFileSync(path.join(outDir,'fix2-'+eng+tag+'.json'),JSON.stringify(out,null,1));
console.log(JSON.stringify(out));
})();
