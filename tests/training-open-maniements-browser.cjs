'use strict';
const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
const browser=process.env.BROWSER==='webkit'?webkit:chromium;
const launch=process.env.BROWSER==='webkit'?{}:{executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']};
const modes=[['base',process.env.BASE_URL||'http://127.0.0.1:19021/QPJB/'],['candidate',process.env.CANDIDATE_URL||'http://127.0.0.1:19022/QPJB/']];
const ids=['JC-BH-091-P2-1','JC-BH-080-P2','JC-BH-132-M01','JC-BH-079-P2','JC-BH-088-P2-A','JC-013'];
const expected={'JC-BH-091-P2-1':'60,90 %','JC-BH-080-P2':'77,05 %','JC-BH-132-M01':'28,26 %','JC-BH-079-P2':'13,57 %','JC-BH-088-P2-A':'7,11 %'};
(async()=>{const b=await browser.launch({headless:true,...launch});try{
 for(const width of [320,375,1366]){let versions=[];
 for(const [label,url] of modes){
  const p=await b.newPage({viewport:{width,height:800}}),errors=[];p.on('pageerror',err=>errors.push(String(err)));await p.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/,route=>route.abort());
  await p.goto(url);await p.locator('.training-button[data-training-mode="play"]').click({timeout:30000});
  const f=await(await p.locator('#training-frame').elementHandle()).contentFrame();await f.waitForFunction(()=>typeof D!=='undefined'&&D.play.length===235&&view==='playtopics'&&trainingPendingNav===null,null,{timeout:30000});
  await f.locator('.training-all-button').click();await f.waitForFunction(()=>view==='quiz'&&randomMode&&sessionIds.length===235&&trainingPendingNav===null);
  const records={};for(const [i,id] of ids.entries()){
   await f.evaluate(k=>item(k),id);await f.waitForFunction(k=>id===k&&view==='quiz'&&!!document.querySelector('.play-free-panel .deal-seat'),id);
   let snap=await f.evaluate(k=>{const x=D.play.find(q=>q.id===k),panel=document.querySelector('.play-free-panel'),shell=panel.querySelector('.deal-viewer-shell'),note=panel.querySelector('.auction-context');
    return {shape:[...panel.querySelectorAll('.deal-seat')].map(e=>[e.dataset.seat,e.innerText]),prompt:x.prompt,contract:panel.querySelector('.deal-contract')?.innerText??null,auction:panel.querySelector('.auction-table')?.innerText??null,lead:panel.querySelector('.deal-played')?.dataset.seat??null,note:note?.innerText??'',over:!!shell&&shell.scrollWidth>shell.clientWidth+2||document.documentElement.scrollWidth>document.documentElement.clientWidth+2};
   },id);assert.equal(snap.over,false,label+' '+id+' '+width);
   if(id==='JC-013'){assert.equal(snap.lead,'west');if(label==='candidate')assert.match(snap.note,/Incohérence de la source/);else assert.equal(snap.note,'');}
   delete snap.note;
   await f.locator('.play-free-panel button').filter({hasText:/Découvrir l’analyse/}).click();await f.locator('.play-free-panel .analysis-body').waitFor();
   if(label==='candidate'&&expected[id])assert((await f.locator('.play-free-panel .analysis-body').innerText()).includes(expected[id]),id);
   const correct=i%2===0;
   await f.locator('.play-free-panel .gamecheck button').filter({hasText:correct?/J’avais bon/:/À revoir/}).click();
   await f.waitForFunction(k=>saved[k]?.done===true,id);const record=await f.evaluate(k=>{const r=saved[k];return {done:r.done,ok:r.ok,pick:r.pick,validated:r.validated,attempts:r.attempts}},id);
   assert.equal(record.ok,correct,id);records[id]={snap,record};
  }assert.deepEqual(errors,[]);versions.push(records);console.log(JSON.stringify({label,width,count:ids.length,errors}));await p.close();
 }assert.deepEqual(versions[0],versions[1],width+' hands, prompts, auction rows, answers and progress');}
 console.log('PASS 36 screens: known hands, original sequence, auto-assessment and progress unchanged.');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
