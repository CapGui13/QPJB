const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
(async()=>{for(const engine of process.env.PW_BROWSER?[({chromium,webkit})[process.env.PW_BROWSER]]:[chromium,webkit])for(const viewport of [{width:320,height:568},{width:375,height:667},{width:768,height:1024}]){
 const browser=await engine.launch(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE,args:engine===chromium?['--no-sandbox','--disable-dev-shm-usage']:[]}:{});try{
 const page=await browser.newPage({viewport,hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Wait for the actual interactive milestone, not an arbitrary sleep.
 await page.addInitScript(()=>window.addEventListener('qpjb-splash-finished',()=>{window.__qpjbSplashEnd=performance.now()}));
 await page.goto(base);const button=page.locator('.training-button[data-training-mode="bidding"]');
 await button.waitFor();
 await page.waitForFunction(()=>window.__qpjbSplashEnd!==undefined&&document.querySelector('#splash').classList.contains('fade-out'));
 const timings=await page.evaluate(()=>{
   const ms=(s)=>parseFloat(s)*(s.endsWith('ms')?1:1000);
   const overlay=document.querySelector('#fade-overlay');
   const out=ms(getComputedStyle(overlay).transitionDuration);
   const splash=ms(getComputedStyle(document.querySelector('#splash')).transitionDuration);
   // Read the actual entering transition while preserving the original state.
   overlay.classList.add('fade-in');
   const enter=ms(getComputedStyle(overlay).transitionDuration);
   overlay.classList.remove('fade-in');
   return {startup:Math.round(window.__qpjbSplashEnd),minimum:_SPLASH_MIN,enter,out,splash};
 });
 assert(timings.minimum<=1000,'Splash must not impose a two-second delay');
 assert(timings.enter<=150&&timings.out<=200&&timings.splash<=350,'Animations must stay within the short transition budget');
 // The lock still rejects a duplicate action and stays active until the first swap completes.
 const lock=await page.evaluate(()=>{
  window.__qpjbSwapCount=0;
  const first=fadeSwap(()=>{window.__qpjbSwapCount++});
  const second=fadeSwap(()=>{window.__qpjbSwapCount++});
  return {first,second,busy:_viewFadeBusy};
 });
 assert.deepEqual(lock,{first:true,second:false,busy:true});
 await page.waitForFunction(()=>!_viewFadeBusy);
 assert.equal(await page.evaluate(()=>window.__qpjbSwapCount),1,'Exactly one action executed');
 console.log('UI timings',engine.name(),viewport,JSON.stringify(timings));
 await button.scrollIntoViewIfNeeded();
 const before=await page.evaluate(()=>window.scrollY);
 await button.click();const frame=page.frameLocator('#training-frame');
 await frame.locator('.training-overview').waitFor({timeout:30000});
 await page.locator('.training-return').click();await page.locator('#vhome').waitFor({state:'visible'});
 await page.waitForTimeout(900);
 assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-before)<=3,'home scroll restoration');
 await button.click();await frame.locator('.training-overview').waitFor({timeout:30000});
 for(const size of [viewport,{width:viewport.height,height:viewport.width},viewport]){
 await page.setViewportSize(size);await page.waitForTimeout(300);
 assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'training horizontal overflow '+JSON.stringify(size));
 }
 await page.locator('.training-return').click();await page.locator('#vhome').waitFor({state:'visible'});
 await page.locator('.training-button[data-training-mode="quizz"]').click();
 await page.frameLocator('#quizz-frame').locator('#qpjb-v55-free-return').waitFor({timeout:30000});
 assert.ok(await page.frameLocator('#quizz-frame').locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'quiz horizontal overflow');
 assert.deepEqual(errors,[]);console.log(engine.name(),viewport,'PASS');
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
