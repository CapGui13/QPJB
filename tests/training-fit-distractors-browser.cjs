'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const revised=require('./training-fit-distractors.cjs');
const clean=s=>s.replace(/[\ufe0e\ufe0f]/g,'').replace(/\s+/g,' ').trim();
const sites=[['base',process.env.BASE_URL||'http://127.0.0.1:19021/QPJB/'],['candidate',process.env.CANDIDATE_URL||'http://127.0.0.1:19022/QPJB/']];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});try{
 for(const width of [320,375,1366]){const results=[];
 for(const [label,url] of sites){const p=await b.newPage({viewport:{width,height:820}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/,route=>route.abort());await p.goto(url);await p.locator('.training-button[data-training-mode="bidding"]').click();const f=await(await p.locator('#training-frame').elementHandle()).contentFrame();await f.waitForFunction(()=>typeof D!=='undefined'&&D.bidding.length===730&&view==='topics'&&trainingPendingNav===null,null,{timeout:35000});
 await f.locator('.training-all-button').click();await f.waitForFunction(()=>view==='quiz'&&randomMode&&sessionIds.length===730&&trainingPendingNav===null,null,{timeout:35000});
 const records={};for(const [id,bids] of Object.entries(revised)){
  await f.evaluate(k=>item(k),id);await f.waitForFunction(k=>window.document.querySelector('.bidding-unified')&&view==='quiz'&&trainingPendingNav===null&&id===k,id);
  console.log('checking',label,width,id);const x=await f.evaluate(k=>{const x=D.bidding.find(q=>q.id===k),panel=document.querySelector('.bidding-unified');return {hand:x.hand,auction:x.presentation.auction||x.auction,choices:biddingChoices(x),accepted:x.presentation.acceptedBids,forcing:x.forcingClassification||null,notes:x.presentation.distractorNotes||{},before:panel.querySelector('.feedback')?.innerText||''}},id);
  assert(!x.before,id);if(x.forcing)await f.locator('[data-forcing-value="'+x.forcing+'"]').click();const click=bid=>{const index=x.choices.indexOf(bid);assert(index>=0,id+' missing '+bid);return f.locator('.choices>.choice[data-answer-index="'+index+'"]').click();};
  let texts={};for(const bid of bids){
   await click(bid);await f.waitForFunction(()=>document.querySelector('.feedback h3')?.innerText.includes('Mauvaise réponse'));
   let t=await f.locator('.feedback p').innerText();texts[bid]=clean(t);
   if(label==='candidate')assert.equal(clean(t),clean(x.notes[bid]),id+' '+bid);
  }
  await click(x.accepted[0]);await f.waitForFunction(()=>document.querySelector('.feedback h3')?.innerText.includes('Bonne réponse'));await f.locator('.postsolution-trigger').click();await f.waitForFunction(()=>document.querySelector('.postsolution-body')?.getAttribute('aria-hidden')==='false');
  for(const bid of bids){const t=await f.locator('.postsolution-item').nth(x.choices.filter(c=>!x.accepted.includes(c)).indexOf(bid)).locator('p').innerText();assert.equal(clean(t),texts[bid],id+' same pre and post feedback');}
  const record=await f.evaluate(k=>{const r=saved[k];return {done:r.done,ok:r.ok,validated:r.validated,attempts:r.attempts,pick:r.pick,forcingPick:r.forcingPick||null,history:r.history.map(h=>({pick:h.pick,ok:h.ok})),overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2}},id);assert(record.ok&&record.validated===false&&record.attempts===1&&!record.overflow,id+' '+JSON.stringify(record));
  delete x.notes;records[id]={x,record};
 }assert.deepEqual(errors,[]);results.push(records);console.log(label,width,Object.keys(records).length,'exercises');await p.close();
 }assert.deepEqual(results[0],results[1],width+' unchanged data and progress');}
 console.log('PASS: 42 A/B screens, 66 incorrect choices, identical grading and pre/post feedback');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
