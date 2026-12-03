'use strict';
// Run the engine and options of the autonomous HTML, not a parallel mock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [file,profile='perfect',rawLimit='12',rawSeed='11']=process.argv.slice(2);
const limit=Number(rawLimit),seed=Number(rawSeed);
assert(file&&Number.isInteger(limit)&&limit>=1&&limit<=65&&Number.isInteger(seed));
assert(['perfect','nearperfect','good85','medium70','weak50','buttons','reviewerror','assisted'].includes(profile));
const html=fs.readFileSync(file,'utf8');
const blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert(!blocks.some(m=>/\bsrc\s*=/.test(m[1])),'preview must be autonomous');
const data=blocks.find(m=>/id="training-data"/.test(m[1]));assert(data);
const ui=blocks.filter(m=>m[2].includes('function coherenceOptions()'));assert.equal(ui.length,1);
const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of blocks){if(m===data||m===ui[0])continue;vm.runInContext(m[2],ctx);}
const optionSource=ui[0][2].match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/);assert(optionSource,'UI options not found');
const opts=vm.runInContext('('+optionSource[0]+')()',ctx);
const meta=ctx.QPJBPrerequis.byId,P=ctx.QPJBParcours,R=ctx.QPJBRevisionsV17;
const cards=R.prepare(ctx.QPJBEditorialS1.prepare(JSON.parse(data[2]).exercises,ctx.QPJBPrerequis),meta);
const api=R.create(P,cards,meta,opts),plan=R.plan.decks;assert(Array.isArray(plan)&&plan.length>=3);
const baseline=R.create(P,cards,meta,{...opts,v44Revision:false}),byId=new Map(cards.map(q=>[q.id,q]));
const weak=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
const family=q=>q.caseFamily||q.id,auction=q=>q.auction.map(a=>a.replace(/\s*\([^)]*\)/g,'').trim()).join('|'),key=q=>meta[q.id].concept+'|'+q.answer+'|'+auction(q);
const wrong=(n,i,review)=>{const j=(i+seed+7*n+(review?3:0))%10;return profile==='nearperfect'?(!review&&n===3&&i===7):profile==='good85'?j<(n%2?1:2):profile==='medium70'?j<3:profile==='weak50'?j<5:profile==='buttons'?j<1:profile==='reviewerror'?review&&i===0:false;};
let state=api.empty(),rows=[],checks=0,comparisons=[];
const json=JSON.stringify, eq=(a,b,msg)=>assert.deepEqual(JSON.parse(json(a)),JSON.parse(json(b)),msg);
const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0);
while(state.course.completed<limit||api.reviewDue(state)){
 const n=state.course.completed+1,history=JSON.parse(json(state)),old=baseline.load(json(state)),oldDeck=baseline.start(old),deck=api.start(state),review=!!state.reviewActive;
 const ids=deck.map(q=>q.id),oldIds=oldDeck.map(q=>q.id);
 assert.equal(ids.length,10);assert.equal(new Set(ids).size,10);
 assert.equal(review,!!old.reviewActive);
 if(!review)eq(ids,oldIds,'course changed at same history '+n);
 if(review){
  const block=history.course.journal.filter(e=>e.mode==='parcours'&&e.session>history.course.completed-5&&e.session<=history.course.completed);
  const src=block.flatMap(e=>e.answers);
  const seen=new Set(history.course.journal.filter(e=>e.mode==='parcours').flatMap(e=>e.answers.map(a=>a.id)).concat(history.reviews.flatMap(e=>e.answers.map(a=>a.id))));
  const families=new Set([...seen].map(id=>byId.get(id)).filter(Boolean).map(family));
  const wk=new Set(src.filter(weak).map(a=>key(byId.get(a.id)))),wc=new Set(src.filter(weak).map(a=>meta[a.id].concept));
  const metrics=(qs,p)=>{
   const keys=new Set(qs.map(key)),cs=new Set(qs.map(q=>meta[q.id].concept));
   let adjacent=0,conceptNear=0,auctionNear=0,lessonAdjacent=0;
   for(let i=0;i<qs.length;i++)for(let d=1;d<=Math.min(i,3);d++){
    if(d===1&&qs[i].answer===qs[i-d].answer)adjacent++;
    if(meta[qs[i].id].concept===meta[qs[i-d].id].concept)conceptNear+=4-d;
    if(auction(qs[i])&&auction(qs[i])===auction(qs[i-d]))auctionNear+=4-d;
    if(d===1&&p.sources[i].lesson===p.sources[i-d].lesson)lessonAdjacent++;
   }
   return {weakDecision:[...wk].filter(k=>keys.has(k)).length,weakConcept:[...wc].filter(k=>cs.has(k)).length,uniqueDecision:keys.size,uniqueConcept:cs.size,unseen:qs.filter(q=>!seen.has(q.id)).length,unseenFamily:new Set(qs.filter(q=>!families.has(family(q))).map(family)).size,uniqueFamily:new Set(qs.map(family)).size,weakSource:p.sources.filter(x=>x.weak).length,adjacent,conceptNear,auctionNear,lessonAdjacent};
  };
  const before=metrics(oldDeck,old.reviewActive),after=metrics(deck,state.reviewActive);
  for(const k of ['weakDecision','weakConcept','uniqueDecision','uniqueConcept','unseen','unseenFamily','uniqueFamily','weakSource'])assert(after[k]>=before[k],json({n,k,before,after}));
  for(const k of ['adjacent','conceptNear','auctionNear','lessonAdjacent'])assert(after[k]<=before[k],json({n,k,before,after}));
  const sources=state.reviewActive.sources;
  for(const e of block)assert.equal(sources.filter(x=>x.lesson===e.session).length,2,'two source cards '+e.session);
  for(let i=0;i<10;i++){
   const q=deck[i],x=sources[i],a=block.find(e=>e.session===x.lesson).answers.find(a=>a.id===x.id);
   assert(a&&meta[q.id].concept===x.concept&&meta[a.id].concept===x.concept&&weak(a)===x.weak,'source trace');
   if(x.weak){const origin=byId.get(x.id);assert.equal(key(q),key(origin),'weak source decision changed');assert(q.difficulty<=origin.difficulty);}
   assert(P.eligibility(q,state.course,cards,opts).eligible,'review ineligible '+q.id);
  }
  assert.equal(new Set(deck.map(q=>q.hand.map(x=>x.join(',')).join('|'))).size,10);
  comparisons.push({after:history.course.completed,weakAvailable:wk.size,weakConceptAvailable:wc.size,changed:json(ids)!==json(oldIds),membershipChanged:json([...ids].sort())!==json([...oldIds].sort()),before,afterMetrics:after,oldIds,ids,sources});
 }
 const questions=deck.map((q,i)=>({id:q.id,concept:meta[q.id].concept,answer:q.answer,difficulty:q.difficulty,auction:q.auction,wrong:wrong(n,i,review),assisted:profile==='assisted'&&i===((seed+n)%10)}));
 for(let i=0;i<10;i++){
  const q=deck[i],a=questions[i];assert(api.record(state,q,a.wrong?'wrong':'correct',i,a.wrong?q.choices.find(x=>x!==q.answer):q.answer,a.assisted,a.assisted));
  if(i===2){const active=state.reviewActive||state.course.active,loaded=api.load(json(state));eq(api.start(loaded).map(q=>q.id),ids,'resume ids');eq((loaded.reviewActive||loaded.course.active).answers,active.answers,'resume answers');state=loaded;checks++;}
 }
 assert(api.finish(state));assert.equal(state.course.completed,history.course.completed+(review?0:1));
 if(review){assert.equal(state.reviews.length,history.reviews.length+1);const restoredBefore=api.load(json(history)).course,restoredAfter=api.load(json(state)).course;eq(restoredAfter.journal.filter(e=>e.mode==='parcours'),restoredBefore.journal.filter(e=>e.mode==='parcours'),'review changed ordinary course journal');eq(restoredAfter.difficultyFeedback,restoredBefore.difficultyFeedback,'review changed votes');}
 else assert(P.adjustDifficulty(state.course,profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same'));
 rows.push({n,review,questions});
}
assert.equal(state.course.completed,limit);assert.equal(comparisons.length,Math.floor(limit/5));
console.log(json({profile,seed,limit,checks,comparisons,rows,htmlSha256:crypto.createHash('sha256').update(html).digest('hex')},null,2));
