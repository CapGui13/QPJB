'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');

// Exercise the real CSS grid transition, not a mock of the scrolling helper.
// A paused transition represents a slow animation frame/UI, then resumes.
async function verifyMobileFeedbackScroll(browser,base){
 const outcomes=[];
 for(const cancel of [false,true]){
  const context=await browser.newContext({...devices['iPhone SE'],viewport:{width:375,height:667},locale:'fr-FR',reducedMotion:'no-preference',serviceWorkers:'allow'});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base);await page.locator('.training-button[data-training-mode="bidding"]').click();
   await page.frameLocator('#training-frame').locator('.training-overview').waitFor();
   const frame=page.frames().find(f=>f.url().includes('qp-training-corrige.html'));
   // The preloaded iframe can have rendered topics before the parent has
   // selected/activated it. Wait until it is genuinely open to the pupil.
   await frame.waitForFunction(()=>trainingOpened&&view==='topics'&&!trainingPendingNav&&window.parent.document.getElementById('training-loading')?.hidden===true);
   await frame.evaluate(()=>topic('all'));await frame.locator('.item').first().waitFor();
   await frame.locator('button.item[onclick="item(\'EN-1m-001\')"]').click();
   // The child can render its exercise before the parent receives the
   // qpjb-training-view message and removes the list toolbar. A footnav
   // anchored to that smaller temporary iframe is not the quiz viewport.
   await frame.waitForFunction(()=>{
    const outer=window.parent,doc=outer.document,workspace=doc.getElementById('training-workspace'),view=doc.getElementById('vtraining'),nav=document.querySelector('#root>.footnav');
    if(id!=='EN-1m-001'||trainingPendingNav||!doc.body.classList.contains('qpjb-training-in-quiz')||!workspace||!view||!nav)return false;
    const topPadding=parseFloat(outer.getComputedStyle(view).paddingTop)||0,expected=outer.innerHeight-topPadding;
    return Math.abs(workspace.getBoundingClientRect().height-expected)<2&&Math.abs(innerHeight-expected)<2&&Math.abs(nav.getBoundingClientRect().bottom-innerHeight)<2;
   });
   const start=await frame.evaluate(()=>{
    const area=document.querySelector('.qpjb-bidding-answer-area');
    const original=window.scrollTo;
    window.__feedbackScrollTest={trace:[],animation:null};
    window.scrollTo=function(arg,...rest){
     const content=area.querySelector('.qpjb-answer-content');
     window.__feedbackScrollTest.trace.push({top:typeof arg==='object'?arg.top:rest[0],behavior:arg?.behavior,client:content.clientHeight,full:content.scrollHeight});
     return original.call(window,arg,...rest);
    };
    area.addEventListener('transitionrun',e=>{
     if(e.target!==area||e.propertyName!=='grid-template-rows')return;
     const anim=area.getAnimations().find(a=>a.transitionProperty==='grid-template-rows');
     if(!anim)return;
     anim.pause();anim.currentTime=100;
     window.__feedbackScrollTest.animation=anim;
    },{once:true});
    const n=document.querySelector('#root>.footnav').getBoundingClientRect();return {top:n.top,bottom:n.bottom,h:innerHeight,y:scrollY};
   });
   assert.equal(start.y,0);
   await frame.locator('.choices>.choice').filter({hasText:'1♥'}).click();
   await frame.waitForFunction(()=>window.__feedbackScrollTest.animation?.playState==='paused');
   // Hold the real transition beyond the previous hardcoded 290ms timer.
   await page.waitForTimeout(500);
   const clipped=await frame.evaluate(()=>{const s=window.__feedbackScrollTest,c=document.querySelector('.qpjb-answer-content');return {client:c.clientHeight,full:c.scrollHeight,trace:s.trace.filter(t=>t.behavior==='smooth')};});
   assert(clipped.full>clipped.client+10,'Test must retain a visibly clipped response '+JSON.stringify(clipped));
   assert.equal(clipped.trace.length,0,'No automatic scroll during the clipped transition '+JSON.stringify(clipped));
   if(cancel)await frame.locator('.bidding-prompt').tap();
   await frame.evaluate(()=>window.__feedbackScrollTest.animation.play());
   await frame.waitForFunction(()=>{const c=document.querySelector('.qpjb-answer-content');return c.scrollHeight<=c.clientHeight+1;});
   if(!cancel)await frame.waitForFunction(()=>{const r=document.querySelector('.qpjb-answer-area.is-open .feedback')?.getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect();return r&&r.top>=-1&&r.top+Math.min(r.height,nav.top-16)<=nav.top+2;});
   else await page.waitForTimeout(400); // ensure the cancelled retry would otherwise have fired
   const done=await frame.evaluate(()=>{const s=window.__feedbackScrollTest,r=document.querySelector('.qpjb-answer-area.is-open .feedback').getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect(),p=JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')||'{}')['EN-1m-001'];return {trace:s.trace.filter(t=>t.behavior==='smooth'),top:nav.top,bottom:nav.bottom,h:innerHeight,y:scrollY,feedback:{top:r.top,bottom:r.bottom},attempts:p?.attempts,history:p?.history?.length};});
   assert.equal(done.trace.length,cancel?0:1,JSON.stringify(done));
   assert(done.trace.every(x=>x.full<=x.client+1),'Scroll only after full layout '+JSON.stringify(done));
   assert.equal(done.h,start.h,'Quiz viewport changed '+JSON.stringify({start,done}));
   assert(Math.abs(done.top-start.top)<2,'Navigation shifted '+JSON.stringify({start,done}));
   assert.equal(done.attempts,1);assert.equal(done.history,1);assert.deepEqual(errors,[]);
   outcomes.push({cancel,clipped,done});
  }finally{await context.close()}
 }
 console.log('PASS real delayed mobile feedback transition and gesture cancellation',JSON.stringify(outcomes));return outcomes;
}
module.exports={verifyMobileFeedbackScroll};
if(require.main===module)(async()=>{
 const type=process.env.PW_BROWSER||'chromium',browser=await ({chromium,webkit})[type].launch({headless:true,args:type==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 try{await verifyMobileFeedbackScroll(browser,process.argv[2]||'http://127.0.0.1:8765/QPJB/');}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
