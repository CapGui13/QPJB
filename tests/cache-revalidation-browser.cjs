const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{for(const [name,engine] of Object.entries({chromium,webkit})){
 const browser=await engine.launch();try{
 const context=await browser.newContext(),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const base=process.argv[2]||'http://localhost:8000/QPJB/';
 await page.goto(base);
 const result=await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;return await new Promise((resolve,reject)=>{const channel=new MessageChannel();const timer=setTimeout(()=>reject(Error('Offline warm timeout')),180000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data)};reg.active.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2])})});
 assert.equal(result.type,'QPJB_OFFLINE_READY');assert.equal(result.ok,true);
 await context.setOffline(true);
 for(const path of ['quizz.html','quizz.html?legacy=1&rev=55-recovery1','quizz-parcours-fixe-preview.html?v=55-ui3']){
 const response=await page.goto(base+path,{waitUntil:'load'});assert.ok(response?.ok(),path);
 await page.locator(path.includes('legacy=1')?'#parcours-start':path.includes('preview')?'body':'#qpjb-fixed-start').waitFor({state:'visible',timeout:30000});
 if(path.includes('preview'))await page.waitForFunction(()=>!!window.QPJBFixedPilot,{timeout:30000});
 assert.deepEqual(errors,[],path);console.log(name+' OFFLINE PASS '+path);
 }
 await context.close();
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
