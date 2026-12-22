const {reviewedBidding,exerciseOriginalBidding,reviewedText}=require('./qpjb-original-bidding-diagnostic.cjs');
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
 await page.waitForFunction(()=>QPJBFixedPilot.state().active?.answers.length===0);
 let active=await state();assert.equal(active.active.answers.length,0);
 const size=active.active.ids.length;
 for(let i=0;i<size;i++){
   await page.locator('#show-choices').click();
   const answer=await page.evaluate(i=>QPJBFixedPilot.card(QPJBFixedPilot.state().active.ids[i]).answer,i);
   const choices=page.locator('#answers button:not([disabled])');await choices.first().waitFor();
   const labels=await choices.evaluateAll(buttons=>buttons.map(b=>b.getAttribute('aria-label').replace(/^Proposition \d+ : /,'')));
   const correct=labels.findIndex(l=>l===answer);
   assert(correct>=0,`Correct answer absent: ${answer} / ${labels}`);
   await choices.nth(i<5?(correct+1)%labels.length:correct).click();
   await page.waitForFunction(n=>QPJBFixedPilot.state().active?.answers.length===n,i+1);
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
 if(facts.allowed){await page.locator('#parcours-catchup').click();await page.waitForFunction(()=>QPJBFixedPilot.state().active?.kind==='remedy');assert.equal((await state()).active.kind,'remedy');await page.locator('#back-home').click();}
 await page.locator('#fixed-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
 const beforeRestore=await state();assert(beforeRestore.history.length===completed.history.length);
 await page.locator('#fixed-import-file').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré'));
 assert.deepEqual(await state(),completed,'restore must recreate exact exported state');
 // Deliberately reveal a question then reset: a new course must not inherit its reveal flag.
 await page.locator('#parcours-start').click();await page.locator('#show-choices').click();await page.locator('#back-home').click();
 await page.locator('#progress-reset').click();await page.waitForFunction(()=>QPJBFixedPilot.state().active===null&&QPJBFixedPilot.state().history.length===0);assert.equal((await state()).history.length,0);assert.equal((await state()).active,null);
 await page.locator('#parcours-start').click();await page.locator('#show-choices').click();await page.locator('#back-home').click();await page.locator('#progress-reset').click();await page.waitForFunction(()=>QPJBFixedPilot.state().active===null&&QPJBFixedPilot.state().history.length===0);
 await page.locator('#parcours-start').click();await page.locator('#show-choices').waitFor();await page.locator('#back-home').click();await page.locator('#progress-reset').click();await page.waitForFunction(()=>QPJBFixedPilot.state().active===null&&QPJBFixedPilot.state().history.length===0);
 // Build a valid legacy export fixture from the real V55 card IDs; do not invent completed fixed blocks.
 const legacy=await page.evaluate(()=>{const ids=QPJBFixedPilot.plan().blocks[0].ids;return {schema:'QPJB_V15_LOCAL',course:{version:1,completed:1,journal:[{mode:'parcours',session:1,answers:ids.map(id=>({id,result:'correct',choice:QPJBFixedPilot.card(id).answer,assisted:false}))}],entries:{}},reviews:[]}});
 const summary=await page.evaluate(legacy=>QPJBFixedPilot.migrationPreview(legacy,'position'),legacy);assert.equal(summary.historicalPosition,1);assert.equal(summary.transferredBlocks,0);
 await page.locator('#fixed-migration-policy').selectOption('position');
 await page.locator('#fixed-import-file').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré')&&QPJBFixedPilot.state().migrationStart===1);
 const migrated=await state();assert.equal(migrated.migrationStart,1);assert.equal(migrated.history.length,0);assert.deepEqual(migrated.migration.source,legacy);
 await page.reload();await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));assert.deepEqual(await state(),migrated);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({action:'guided-roundtrip',browser:engine.name(),viewport,questions:size,pending:facts.pending.length,remedyAllowed:facts.allowed,export:true,restore:true,invalidImportRejected:true,migration:true,resetReveal:true}));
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
 const bidding=await root.evaluate(exerciseOriginalBidding,reviewedBidding);
 const play=await root.evaluate(async(_,reviewedText)=>{
  await ensureTrainingData('bidding');await ensureTrainingData('play');
  const all=D.play.filter(x=>x.exerciseFormat==='original_free');
  const counts={},failures=[],ids=[];
  const canonical=s=>String(s).replace(/[\uFE0E\uFE0F]/g,'').replace(/\s+/g,' ').trim();
  for(const [i,x] of all.entries()){
    try{
      cat=x.category==='encheres'?x.theme:'play';ptopic=x.category==='encheres'?'all':x.playTopic;status='all';sessionQuizStates.clear();id=x.id;
      if(!rel().some(q=>q.id===x.id))throw Error('missing from theme');
      trainingApplyPage('quiz',false,false);
      const expectedPrompt=x.category==='entame'?'Quelle carte entamez-vous en Sud ?':reviewedText.prompts[x.id]||x.prompt;
      const expectedSolution=reviewedText.solutions[x.id]||x.solution;
      const prompt=document.querySelector('.play-free-panel > .q');
      if(!prompt||canonical(prompt.textContent)!==canonical(expectedPrompt))throw Error('question not displayed');
      if(document.querySelector('#original-analysis'))throw Error('premature solution');
      document.querySelector('button[onclick="revealPlay()"]').click();
      const correction=document.querySelector('#original-analysis .analysis-body');
      if(!correction||canonical(correction.textContent)!==canonical(expectedSolution))throw Error('solution not displayed');
      const ok=i%2===0;document.querySelector(`button[onclick="assess(${ok})"]`).click();
      const savedRecord=JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[x.id];
      if(!savedRecord?.done||savedRecord.validated!==ok||savedRecord.attempts!==1)throw Error('incorrect saved result');
      status=ok?'ok':'failed';if(!filtered().some(q=>q.id===x.id))throw Error('missing from review/validated filter');
      counts[x.category]=(counts[x.category]||0)+1;ids.push({id:x.id,ok});
    }catch(error){failures.push({id:x.id,error:String(error)})}
  }
  return {counts,failures,ids};
 },reviewedText);
 const result={counts:{...bidding.counts,...play.counts},failures:[...bidding.failures,...play.failures],ids:[...bidding.ids,...play.ids]};
 assert.deepEqual(result.failures,[]);assert.deepEqual(result.counts,expected);
 const persisted=await root.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
 await root.evaluate(()=>location.reload());await frame.locator('.training-overview').waitFor({timeout:30000});
 const restored=await frame.locator('#root').evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
 for(const row of result.ids)assert.deepEqual(restored[row.id],persisted[row.id]);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({action:'all-originals',browser:engine.name(),viewport,counts:result.counts,successful:result.ids.length,reload:true,reviewFilters:true}));
 }finally{await browser.close()}
}
(async()=>{let failures=0;const selected=process.env.PW_BROWSER;assert(!selected||['chromium','webkit'].includes(selected));for(const engine of selected?[{chromium,webkit}[selected]]:[chromium,webkit])for(const viewport of [{width:1649,height:790},{width:390,height:844}])for(const fn of [guided,originals]){try{await fn(engine,viewport)}catch(e){failures++;console.error(fn.name,engine.name(),viewport,e)}}console.log(JSON.stringify({action:'functional-summary',failures}));if(failures)process.exitCode=1;})();
