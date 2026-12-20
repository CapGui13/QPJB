const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
const expected={encheres:92,jeu_carte:27,entame:17,flanc:3};
const fixed=new URL('quizz-parcours-fixe-preview.html?v=55-ui3',base).href;
async function offline(engine,viewport){
 const browser=await engine.launch();
 try{
 const context=await browser.newContext({viewport,hasTouch:viewport.width<500,reducedMotion:'reduce',acceptDownloads:true});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const stage=action=>console.log(JSON.stringify({action,browser:engine.name(),viewport}));
 await page.goto(base);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./service-worker.js');await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const ready=await page.evaluate(()=>new Promise((resolve,reject)=>{const channel=new MessageChannel();channel.port1.onmessage=e=>resolve(e.data);setTimeout(()=>reject(Error('offline warm timeout')),120000);navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2]);}));
 assert.equal(ready.ok,true);stage('offline-cache-ready');
 await context.setOffline(true);
 await page.waitForFunction(()=>!navigator.onLine);
 const warm=await page.evaluate(async url=>{const response=await fetch(url,{headers:{'X-QPJB-Prewarm':'1'}});return {status:response.status,length:(await response.text()).length}},fixed);
 assert.equal(warm.status,200);assert(warm.length>100000);stage('offline-prewarm');
 await page.goto(fixed);
 const boot=()=>page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
 await boot();
 await page.locator('#parcours-start').click();await page.locator('#show-choices').click();await page.locator('#answers button:not([disabled])').first().click();
 const state=()=>page.evaluate(()=>QPJBFixedPilot.state());
 const active=await state();assert.equal(active.active.answers.length,1);
 await page.reload();await boot();assert.deepEqual(await state(),active);
 // Reload deliberately returns to the dashboard with the active session saved.
 await page.locator('#parcours-start').click();
 await page.locator('#show-choices').waitFor();
 await page.locator('#back-home').click();
 const saved=await state();assert.deepEqual(saved,active);
 const download=page.waitForEvent('download');await page.locator('#progress-export').click();
 const file=await download;const exported=JSON.parse(await fs.readFile(await file.path(),'utf8'));assert.deepEqual(exported,saved);
 await page.locator('#fixed-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
 assert.deepEqual(await state(),saved);
 await page.locator('#progress-reset').click();assert.equal((await state()).active,null);
 await page.locator('#fixed-import-file').setInputFiles({name:'offline-restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré'));
 assert.deepEqual(await state(),saved);stage('offline-guided-roundtrip');
 // The training page intentionally redirects outside its same-origin iframe.
 await page.goto(base);await page.locator('.training-button[data-training-mode="bidding"]').click();
 const frame=page.frameLocator('#training-frame');
 await frame.locator('.training-overview').waitFor({timeout:30000});
 const root=frame.locator('#root');
 const result=await root.evaluate(async()=>{
  await ensureTrainingData('bidding');await ensureTrainingData('play');
  const all=[...D.bidding,...D.play].filter(x=>x.exerciseFormat==='original_free');
  const counts={},failures=[],ids=[];
  const canonical=s=>String(s).replace(/[\uFE0E\uFE0F]/g,'').replace(/\r\n?/g,'\n');
  for(const [i,x] of all.entries()){
    try{
      cat=x.category==='encheres'?x.theme:'play';ptopic=x.category==='encheres'?'all':x.playTopic;status='all';sessionQuizStates.clear();id=x.id;
      if(!rel().some(q=>q.id===x.id))throw Error('missing from theme');
      trainingApplyPage('quiz',false,false);
      if(!document.querySelector('.play-free-panel')||canonical(document.querySelector('.play-free-panel .q').textContent)!==canonical(x.prompt))throw Error('question not displayed');
      document.querySelector('button[onclick="revealPlay()"]').click();
      const correction=document.querySelector('#original-analysis');if(!correction||!canonical(correction.textContent).includes(canonical(x.solution)))throw Error('solution not displayed');
      const ok=i%2===0;document.querySelector(`button[onclick="assess(${ok})"]`).click();
      const savedRecord=JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[x.id];
      if(!savedRecord?.done||savedRecord.validated!==ok||savedRecord.attempts!==1)throw Error('incorrect saved result');
      status=ok?'ok':'failed';if(!filtered().some(q=>q.id===x.id))throw Error('missing from review/validated filter');
      counts[x.category]=(counts[x.category]||0)+1;ids.push({id:x.id,ok});
    }catch(error){failures.push({id:x.id,error:String(error)})}
  }
  return {counts,failures,ids};
 });
 assert.deepEqual(result.failures,[]);assert.deepEqual(result.counts,expected);
 const persisted=await root.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
 await root.evaluate(()=>location.reload());await frame.locator('.training-overview').waitFor({timeout:30000});
 const restored=await frame.locator('#root').evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
 for(const row of result.ids)assert.deepEqual(restored[row.id],persisted[row.id]);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({action:'offline-pass',browser:engine.name(),viewport,counts:result.counts,successful:result.ids.length,progress:true,export:true,restore:true,invalidImportRejected:true,reviewFilters:true}));
 }finally{await browser.close()}
}
(async()=>{let failures=0;for(const engine of [chromium,webkit])for(const viewport of [{width:1649,height:790},{width:390,height:844}]){
 try{await offline(engine,viewport)}catch(e){failures++;console.error(engine.name(),viewport,e)}
}console.log(JSON.stringify({action:'offline-summary',failures}));if(failures)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
