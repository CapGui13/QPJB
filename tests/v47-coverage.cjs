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
// Compare the actual V47 selector with the V44 selector at identical history.
// The reference pass replays original saved trajectories, not a counterfactual
// answer pattern applied to different questions.
const [mode='candidate',referenceFile]=process.argv.slice(6);
assert(['candidate','reference','prep-reference','prep-candidate'].includes(mode));
const prep=mode.startsWith('prep-'),reference=mode.endsWith('reference');
const original=referenceFile?JSON.parse(fs.readFileSync(referenceFile,'utf8')):null;
if(reference){assert(original);assert.equal(original.profile,profile);assert.equal(original.seed,seed);assert.equal(original.limit,limit);}
const baseline=R.create(P,cards,meta,{...opts,...(prep?{v47Preparation:false}:{v47Coverage:false})});
const activeIds=s=>(s.reviewActive||s.course.active).ids;
const wrong=(n,i,review)=>{const j=(i+seed+7*n+(review?3:0))%10;return profile==='nearperfect'?(!review&&n===3&&i===7):profile==='good85'?j<(n%2?1:2):profile==='medium70'?j<3:profile==='weak50'?j<5:profile==='buttons'?j<1:profile==='reviewerror'?review&&i===0:false;};
let state=api.empty(),rows=[],checks=0,comparisons=[];
const json=JSON.stringify,eq=(a,b,msg)=>assert.deepEqual(JSON.parse(json(a)),JSON.parse(json(b)),msg);
const family=q=>q.caseFamily||q.id;
const count=(a,k)=>a.filter(g=>g[k].length).length;
const byId=new Map(cards.map(q=>[q.id,q]));
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
while(state.course.completed<limit||api.reviewDue(state)){
 const n=state.course.completed+1,before=JSON.parse(json(state)),old=baseline.load(json(state)),next=api.load(json(state));
 const oldDeck=baseline.start(old),deck=api.start(next),review=!!next.reviewActive;
 assert.equal(review,!!old.reviewActive);assert.equal(deck.length,10);assert.equal(new Set(deck.map(q=>q.id)).size,10);
 const ids=deck.map(q=>q.id),oldIds=oldDeck.map(q=>q.id);
 if(review||n<=3)eq(ids,oldIds,'protected course or review changed '+n);
 if(!review){
  const lastReview=before.reviews.at(-1),pause=opts.difficultyV37===true&&lastReview?.after===before.course.completed&&lastReview.answers.some(a=>a.result!=='correct'||a.assisted||a.hadFreeError);
  const courseOpts=pause?{...opts,difficultyV37Pause:true}:opts;
  const a=P.v47CoverageReceipt(before.course,cards,oldDeck,courseOpts),b=P.v47CoverageReceipt(before.course,cards,deck,courseOpts);
  assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i++){
   if(a[i].exact.length)assert(b[i].exact.length,'lost exact group '+n+'/'+a[i].index);
   if(a[i].equivalent.length)assert(b[i].equivalent.length,'lost decision group '+n+'/'+a[i].index);
   eq(a[i].eligible,b[i].eligible,'changed eligibility at same history');
  }
  const removed=oldIds.filter(id=>!ids.includes(id)),added=ids.filter(id=>!oldIds.includes(id));
  assert.equal(removed.length,added.length);assert(added.length<=2);
  const debts=P.v47DeferredGroups(before.course,cards);
  const oldDebt=debts.filter(g=>g.ids.some(id=>oldIds.includes(id)));
  const newDebt=debts.filter(g=>g.ids.some(id=>ids.includes(id)));
  for(const g of oldDebt)assert(newDebt.some(x=>x.origin===g.origin&&x.index===g.index),'lost already covered deferred group');
  const deferredAdded=added.filter(id=>next.course.active.selection.some(x=>x.id===id&&x.reason==='report_v47'));
  const preparationAdded=added.filter(id=>next.course.active.selection.some(x=>x.id===id&&x.reason==='preparation_v47'));
  const currentAdded=added.filter(id=>!deferredAdded.includes(id)&&!preparationAdded.includes(id));
  assert(preparationAdded.length<=1);
  if(preparationAdded.length){
   const initialDeck=deck.filter(q=>!preparationAdded.includes(q.id));
   const candidates=P.v47PreparationTargets(before.course,cards,initialDeck,courseOpts);
   for(const id of preparationAdded)assert(candidates.some(p=>p.ids.includes(id)&&p.course>n),'invalid preparation '+n+' '+id);
   if(prep)assert(removed.every(id=>!['couverture_v47','report_v47'].includes(old.course.active.selection.find(x=>x.id===id)?.reason)),'preparation displaced earlier recovery');
  }
  assert(deferredAdded.length<=1);
  if(currentAdded.length)assert(count(b,'exact')>count(a,'exact'),'changed current membership without coverage gain');
  if(deferredAdded.length){
   const actual=newDebt.filter(g=>!oldDebt.some(x=>x.origin===g.origin&&x.index===g.index));
   assert(actual.length,'changed deferred membership without new past group');
   for(const id of deferredAdded)assert(actual.some(g=>g.ids.includes(id)&&g.origin<n),'invalid deferred source '+id);
   const attempted=new Set(before.course.journal.filter(e=>e.mode==='parcours').flatMap(e=>e.answers.filter(a=>a.result!=='skipped').map(a=>a.id)));
   for(const id of deferredAdded)assert(!attempted.has(id),'repeated deferred question '+id);
  }
  if(added.length){
   const priorSelections=old.course.active.selection;
   for(const id of removed){
    const sel=priorSelections.find(x=>x.id===id);
    assert(!['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40'].includes(sel?.reason),'removed protected recall '+id);
   }
   for(const id of added){
    assert(P.eligibility(byId.get(id),before.course,cards).eligible,'inserted ineligible '+id);
    assert(next.course.active.selection.some(x=>x.id===id&&['couverture_v47','report_v47','preparation_v47'].includes(x.reason)));
   }
   assert(new Set(deck.map(family)).size>=new Set(oldDeck.map(family)).size);
   assert(deck.filter(q=>q.difficulty>=4).length<=oldDeck.filter(q=>q.difficulty>=4).length);
  }
  comparisons.push({course:n,removed,added,deferredAdded,currentAdded,preparationAdded,deferredGroups:debts.filter(g=>deferredAdded.some(id=>g.ids.includes(id))),before:a,after:b,oldIds,ids});
 }
 const chosen=reference?oldDeck:deck;
 state=reference?old:next;
 const chosenApi=reference?baseline:api;
 const expected=original?.rows[rows.length];
 if(reference){
   assert.equal(expected.n,n);assert.equal(expected.review,review);eq(chosen.map(q=>q.id),expected.questions.map(q=>q.id),'original trajectory diverged '+n);
 }
 const questions=chosen.map((q,i)=>({id:q.id,concept:meta[q.id].concept,answer:q.answer,difficulty:q.difficulty,auction:q.auction,
  wrong:reference?expected.questions[i].wrong:wrong(n,i,review),
  assisted:reference?expected.questions[i].assisted:profile==='assisted'&&i===((seed+n)%10)}));
 for(let i=0;i<10;i++){
  const q=chosen[i],a=questions[i];
  assert(chosenApi.record(state,q,a.wrong?'wrong':'correct',i,a.wrong?q.choices.find(x=>x!==q.answer):q.answer,a.assisted,a.assisted));
  if(i===2){const active=state.reviewActive||state.course.active,loaded=chosenApi.load(json(state));eq(activeIds(loaded),chosen.map(q=>q.id),'resume ids');eq((loaded.reviewActive||loaded.course.active).answers,active.answers,'resume answers');state=loaded;checks++;}
 }
 assert(chosenApi.finish(state));assert.equal(state.course.completed,before.course.completed+(review?0:1));
 if(!review)assert(P.adjustDifficulty(state.course,profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same'));
 rows.push({n,review,questions});
}
assert.equal(state.course.completed,limit);assert.equal(comparisons.length,limit);
const summary={profile,seed,mode,courses:comparisons.length,checks,
 changed:comparisons.filter(x=>x.added.length).length,swaps:sum(comparisons,x=>x.added.length),deferredSwaps:sum(comparisons,x=>x.deferredAdded.length),currentSwaps:sum(comparisons,x=>x.currentAdded.length),preparationSwaps:sum(comparisons,x=>x.preparationAdded.length),
 exactBefore:sum(comparisons,x=>count(x.before,'exact')),exactAfter:sum(comparisons,x=>count(x.after,'exact')),
 equivalentsBefore:sum(comparisons,x=>count(x.before,'equivalent')),equivalentsAfter:sum(comparisons,x=>count(x.after,'equivalent')),
 blockedGroups:sum(comparisons,x=>x.before.filter(g=>!g.equivalent.length&&!g.eligible.length).length),
 accessibleMissing:sum(comparisons,x=>x.before.filter(g=>!g.equivalent.length&&g.eligible.length).length)};
console.log(json({profile,seed,mode,limit,checks,comparisons,rows,summary,htmlSha256:crypto.createHash('sha256').update(html).digest('hex')},null,2));
