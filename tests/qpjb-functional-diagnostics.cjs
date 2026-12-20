const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
const expected={encheres:92,jeu_carte:27,entame:17,flanc:3};
async function guided(engine,viewport){
 const browser=await engine.launch();
 try{
 const page=await browser.newPage({viewport,hasTouch:viewport.width<500,acceptDownloads:true,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(new URL('quizz-parcours-fixe-preview.html',base).href);
 await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
 const state=()=>page.evaluate(()=>QPJBFixedPilot.state());
 const initial=await state();
 await page.locator('#parcours-start').click();
 let active=await state();assert.equal(active.active.answers.length,0);
 const size=active.active.ids.length;
 for(let i=0;i<size;i++){
   await page.locator('#show-choices').click();
   const answer=await page.evaluate(i=>QPJBFixedPilot.card(QPJBFixedPilot.state().active.ids[i]).answer,i);
   const choices=page.locator('#answers button:not([disabled])');
   const labels=await choices.evaluateAll(buttons=>buttons.map(b=>b.getAttribute('aria-label').replace(/^Proposition \d+ : /,'')));
   const correct=labels.findIndex(l=>l===answer);
   assert(correct>=0,`Correct answer absent: ${answer} / ${labels}`);
   await choices.nth(i<5?(correct+1)%labels.length:correct).click();
   const answered=await state();assert.equal(answered.active.answers.length,i+1);
   await page.locator('#next').click();
 }
 await page.locator('#session-summary-title').waitFor();
 const completed=await state();assert.equal(completed.history.length,initial.history.length+1);
 const facts=await page.evaluate(()=>QPJBFixedPilot.facts());assert(facts.pending.length>=Math.min(5,size));
 await page.locator('#done-home').click();
 const download=page.waitForEvent('download');await page.locator('#progress-export').click();
 const file=await download;const exported=JSON.parse(await fs.readFile(await file.path(),'utf8'));assert.deepEqual(exported,completed);
 await page.reload();await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
 assert.deepEqual(await state(),completed,'completed state must survive reload');
 if(facts.allowed){await page.locator('#parcours-catchup').click();assert.equal((await state()).active.kind,'remedy');await page.locator('#back-home').click();}
 await page.locator('#fixed-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
 const beforeRestore=await state();assert(beforeRestore.history.length===completed.history.length);
 await page.locator('#fixed-import-file').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré'));
 assert.deepEqual(await state(),completed,'restore must recreate exact exported state');assert.deepEqual(errors,[]);
 console.log(JSON.stringify({action:'guided-roundtrip',browser:engine.name(),viewport,questions:size,pending:facts.pending.length,remedyAllowed:facts.allowed,export:true,restore:true,invalidImportRejected:true}));
 }finally{await browser.close()}
}
async function originals(engine,viewport){
 const browser=await engine.launch();
 try{
 const page=await browser.newPage({viewport,hasTouch:viewport.width<500,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('.training-button[data-training-mode="bidding"]').click();
 const frame=page.frameLocator('#training-frame');
 await frame.locator('.training-overview').waitFor({timeout:30000});
 const root=frame.locator('#root');
 const result=await root.evaluate(async()=>{
  await ensureTrainingData('bidding');await ensureTrainingData('play');
  const all=[...D.bidding,...D.play].filter(x=>x.exerciseFormat==='original_free');
  const counts={},failures=[],ids=[];
  for(const [i,x] of all.entries()){
    try{
      cat=x.category==='encheres'?x.theme:'play';ptopic=x.category==='encheres'?'all':x.playTopic;status='all';sessionQuizStates.clear();id=x.id;
      if(!rel().some(q=>q.id===x.id))throw Error('missing from theme');
      trainingApplyPage('quiz',false,false);
      if(!document.querySelector('.play-free-panel')||!document.querySelector('.play-free-panel .q').textContent.includes(x.prompt))throw Error('question not displayed');
      document.querySelector('button[onclick="revealPlay()"]').click();
      const correction=document.querySelector('#original-analysis');if(!correction||!correction.textContent.includes(x.solution))throw Error('solution not displayed');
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
 console.log(JSON.stringify({action:'all-originals',browser:engine.name(),viewport,counts:result.counts,successful:result.ids.length,reload:true,reviewFilters:true}));
 }finally{await browser.close()}
}
(async()=>{let failures=0;for(const engine of [chromium,webkit])for(const viewport of [{width:1649,height:790},{width:390,height:844}])for(const fn of [guided,originals]){try{await fn(engine,viewport)}catch(e){failures++;console.error(fn.name,engine.name(),viewport,e)}}console.log(JSON.stringify({action:'functional-summary',failures}));if(failures)process.exitCode=1;})();
