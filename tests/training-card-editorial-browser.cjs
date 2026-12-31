'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
// Run against two exact copies served at /QPJB/ on separate origins.
// Source index is the answer identity; CSS order / DOM order is visual only.
const modes=[['baseline',process.env.BASE_URL||'http://127.0.0.1:18911/QPJB/'],['candidate',process.env.CANDIDATE_URL||'http://127.0.0.1:18912/QPJB/']];
const type=process.env.BROWSER==='webkit'?webkit:chromium;
const launch=process.env.BROWSER==='webkit'?{}:{executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']};
const normalize=s=>s.replace(/[\uFE0E\uFE0F]/g,'').trim();
(async()=>{const browser=await type.launch({headless:true,...launch});let snapshots={};
for(const width of [1366,375]){
 let byVersion=[];
 for(const [kind,url] of modes){
  const page=await browser.newPage({viewport:{width,height:800}}),errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  await page.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/,route=>route.abort());
  await page.goto(url);await page.locator('.training-button[data-training-mode="play"]').click({timeout:30000});
  const handle=await page.locator('#training-frame').elementHandle(),frame=await handle.contentFrame();
  await frame.waitForFunction(()=>typeof D!=='undefined'&&D.play.length===235&&view==='playtopics',null,{timeout:30000});await frame.waitForFunction(()=>trainingPendingNav===null);await page.waitForTimeout(300);
  const data=await frame.evaluate(()=>D.play.filter(x=>x.exerciseFormat==='carte_qcm'&&x.reviewStatus!=='a_verifier').map(x=>({id:x.id,options:x.options,answerIndex:x.answerIndex,token:cardTokenChoices(x),guided:sourceGuided(x)})));
  assert.equal(data.length,84);
  // Start a real deck with the original topic-navigation code.
  await frame.locator('.training-all-button').click();await frame.waitForFunction(()=>view==='quiz'&&randomMode&&sessionIds.length===235&&trainingPendingNav===null);
  let stats={items:0,shuffled:0,firstHalf:0,positions:[0,0,0,0]},records={},orders={};
  for(const x of data){
   await frame.evaluate(k=>item(k),x.id);await frame.waitForFunction(k=>id===k&&view==='quiz'&&!!document.querySelector('.cq-stage .cq-option'),x.id);
   const getOrder=()=>frame.locator('.cq-options .cq-option').evaluateAll(nodes=>nodes.map(n=>({index:Number(n.dataset.answerIndex),text:n.textContent})));
   const order=await getOrder(),indices=order.map(o=>o.index),expected=x.options.map((_,i)=>i);
   assert.deepEqual(indices.slice().sort((a,b)=>a-b),expected,x.id);
   for(const o of order)assert.equal(normalize(o.text),normalize(x.options[o.index]),x.id);
   if(x.token||x.options.length!==4)assert.deepEqual(indices,expected,x.id);
   else if(indices.some((n,i)=>n!==i))stats.shuffled++;
   if(!x.token&&x.options.length===4){const pos=indices.indexOf(x.answerIndex);stats.positions[pos]++;if(pos<2)stats.firstHalf++;}
   assert.equal(await frame.locator('.cq-option.selected').count(),0,x.id);
   const wrong=expected.find(i=>i!==x.answerIndex),right=x.answerIndex;
   const control=i=>frame.locator('.cq-option[data-answer-index="'+i+'"]');
   await control(wrong).click();
   await frame.waitForFunction(()=>document.querySelector('.qpjb-card-answer-area')?.classList.contains('is-open'));
   assert.deepEqual(await getOrder(),order,x.id+' wrong click must not reorder');
   if(x.guided){
    assert.equal(await frame.locator('.cq-option.selected').getAttribute('data-answer-index'),String(wrong));
    await control(right).click();await frame.waitForFunction(()=>document.querySelector('.qpjb-card-answer-area')?.classList.contains('is-open'));
    const confirm=frame.getByRole('button',{name:'✓ Mon raisonnement correspond',exact:true});if(await confirm.count())await confirm.click();
   }else{
    let observed=await frame.evaluate(k=>({v:visibleAnswer(k),s:saved[k]}),x.id);
    assert.equal(observed.v.pick,wrong);assert.equal(observed.v.ok,false);assert.equal(observed.s.validated,false);
    await control(right).click();
    observed=await frame.evaluate(k=>({v:visibleAnswer(k),s:saved[k]}),x.id);
    assert.equal(observed.v.pick,right);assert.equal(observed.v.ok,true);assert.equal(observed.s.validated,false);
   }
   assert.deepEqual(await getOrder(),order,x.id+' correct click must not reorder');
   const feedback=await frame.locator('.qpjb-card-answer-area').innerText();
   assert(feedback.trim().length>20,x.id+' missing corrected feedback');
   // Force the normal renderer, as happens on navigation or responsive state.
   await frame.evaluate(()=>render());assert.deepEqual(await getOrder(),order,x.id+' render reordered');
   const ss=await frame.evaluate(k=>{const r=saved[k];return r?{done:r.done,ok:r.ok,pick:r.pick??null,validated:r.validated,attempts:r.attempts}:null;},x.id);
   records[x.id]=ss;orders[x.id]=indices;stats.items++;if(stats.items%21===0)console.log(kind,width,stats.items);
  }
  // Existing list/route state: return to two previously visited questions in
  // the same deck. Both the original selection and order must be restored.
  for(const x of [data.find(x=>!x.token&&x.options.length===4&&!x.guided),data.find(x=>x.token&&x.options.length===4)]){
   await frame.evaluate(k=>item(k),x.id);await frame.waitForFunction(k=>id===k&&view==='quiz',x.id);
   assert.deepEqual(await frame.locator('.cq-options .cq-option').evaluateAll(ns=>ns.map(n=>Number(n.dataset.answerIndex))),orders[x.id]);
   assert.equal(await frame.locator('.cq-option.selected').getAttribute('data-answer-index'),String(x.answerIndex));
  }
  // Independent repetitions: 600 fresh decks per sample, using the exact
  // rendering helper. Every source option must be reachable in every slot.
  {
   const distribution=await frame.evaluate(()=>{const q=D.play.find(x=>x.exerciseFormat==='carte_qcm'&&x.options.length===4&&!cardTokenChoices(x));const counts=Array.from({length:4},()=>[0,0,0,0]);for(let k=0;k<600;k++){cardChoiceOrder=null;cardChoiceEntries(q).forEach((e,i)=>counts[e.index][i]++);}return counts;});
   for(const row of distribution)assert(row.every(n=>n>90&&n<210),JSON.stringify(distribution));
   stats.distribution=distribution;
   assert(stats.shuffled>30,'No visual variation');
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({kind,width,stats}));
  byVersion.push(records); await page.close();
 }
 assert.deepEqual(byVersion[0],byVersion[1],'Storage-equivalent source answers at '+width);
 snapshots[width]=byVersion[1];
}
await browser.close();console.log('PASS EDITORIAL: all 84 QCM, unchanged source indices and progress at both widths.');
})().catch(err=>{console.error(err);process.exit(1)});
