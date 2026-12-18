// slideshow-controls-geometry.cjs (PRD-11d T02-N1): cách mép phải controls end_on (16 < 48em / 32), cách đáy bottom_on, tâm dọc controls = tâm track, rotate icon prev/next.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 node qa/slideshow-controls-geometry.cjs  (F1 /?view=qa-slideshow-controls, 320/375 touch/768/1440, section 0 end_on, 1 bottom_on). Ghi log ra stdout.
const path=require('path');
const {openPreview,settle}=require(path.resolve('C:/Users/Le Dung/Desktop/VN-003/tools/qa/preview.cjs'));
(async()=>{
for(const [w,h,t] of [[320,640,0],[375,812,1],[768,1024,0],[1440,900,0]]){
 const {browser,page}=await openPreview({path:'/?view=qa-slideshow-controls',viewport:{width:w,height:h},contextOptions:{deviceScaleFactor:2,...(t?{hasTouch:true,isMobile:true}:{})},noPopup:true});
 for(const i of [0,1]){
  await page.evaluate(n=>document.querySelectorAll('carousel-slider.carousel--hero')[n].querySelector('.carousel__dots').scrollIntoView({block:'center'}),i);
  await page.mouse.move(2,2);await settle(page);
  const r=await page.evaluate(n=>{const c=document.querySelectorAll('carousel-slider.carousel--hero')[n];
   const R=e=>{const r=e.getBoundingClientRect();return {x:+r.x.toFixed(2),y:+r.y.toFixed(2),r:+r.right.toFixed(2),b:+r.bottom.toFixed(2),w:+r.width.toFixed(2),h:+r.height.toFixed(2)}};
   const ctl=c.querySelector('.carousel__controls'),tr=c.querySelector('.carousel__track'),d=c.querySelector('.carousel__dots');
   const dot=[...c.querySelectorAll('.carousel__dot')];
   const cs=getComputedStyle(ctl);
   const tf=s=>{const e=c.querySelector(s);const v=e.querySelector('svg')||e;return getComputedStyle(v).transform+' / '+getComputedStyle(e).transform};
   return {ctlCls:ctl.className,dir:cs.flexDirection,ctl:R(ctl),track:R(tr),dots:R(d),dotBox:R(dot[0]),prevTf:tf('.carousel__prev'),nextTf:tf('.carousel__next'),
    cur:dot.map(x=>{const b=getComputedStyle(x,'::before'),a=getComputedStyle(x,'::after');return x.getAttribute('aria-current')+'|'+b.width+'x'+b.height+'|'+a.width+'x'+a.height}),vw:innerWidth}},i);
  console.log(w,i?'bottom':'end',JSON.stringify(r));
  await page.screenshot({path:'C:/Users/Le Dung/Desktop/VN-003/docs/reports/slideshow-controls-all-t02/geo-'+w+'-'+i+'.png'});
 }
 await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
