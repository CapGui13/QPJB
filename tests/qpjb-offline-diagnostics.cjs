const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2];
(async()=>{let failures=0;for(const engine of [chromium,webkit])for(const viewport of [{width:1649,height:790},{width:390,height:844}]){
const browser=await engine.launch();try{
const context=await browser.newContext({viewport,hasTouch:viewport.width<500,reducedMotion:'reduce'});
const page=await context.newPage();await page.goto(base);
await page.evaluate(async()=>{await navigator.serviceWorker.register('./service-worker.js');await navigator.serviceWorker.ready;});
await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
const ready=await page.evaluate(()=>new Promise((resolve,reject)=>{const channel=new MessageChannel();channel.port1.onmessage=e=>resolve(e.data);setTimeout(()=>reject(Error('offline warm timeout')),120000);navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2]);}));
assert.equal(ready.ok,true);
await context.setOffline(true);
await page.goto(new URL('quizz-parcours-fixe-preview.html?v=55-ui3',base).href);
await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
await page.locator('#parcours-start').click();await page.locator('#show-choices').click();await page.locator('#answers button:not([disabled])').first().click();
const state=await page.evaluate(()=>QPJBFixedPilot.state());assert.equal(state.active.answers.length,1);
await page.reload();await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));assert.deepEqual(await page.evaluate(()=>QPJBFixedPilot.state()),state);
await page.goto(new URL('entrainement/qp-training-corrige.html',base).href);
await page.waitForFunction(()=>typeof ensureTrainingData==='function');
const counts=await page.evaluate(async()=>{await ensureTrainingData('bidding');await ensureTrainingData('play');return [...D.bidding,...D.play].filter(x=>x.exerciseFormat==='original_free').length});assert.equal(counts,139);
console.log(JSON.stringify({action:'offline-pass',browser:engine.name(),viewport,counts,progress:true}));
}catch(e){failures++;console.error(engine.name(),viewport,e)}finally{await browser.close()}}if(failures)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
