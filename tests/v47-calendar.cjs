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
// Compare the retimed curriculum against the previous V47 build on the
// identical history, and replay both complete candidate/reference pathways.
const [mode='candidate',referenceFile]=process.argv.slice(6);
assert(['candidate','reference'].includes(mode));const reference=mode==='reference';
const original=referenceFile?JSON.parse(fs.readFileSync(referenceFile,'utf8')):null;
if(reference){assert(original);assert.equal(original.profile,profile);assert.equal(original.seed,seed);assert.equal(original.limit,limit);}
const baselineOpts={...opts,v47Calendar:false},baseline=R.create(P,cards,meta,baselineOpts);
const byId=new Map(cards.map(q=>[q.id,q])),family=q=>q.caseFamily||q.id;
const eq=(a,b,msg)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),msg);
const wrong=(n,i,review)=>{const j=(i+seed+7*n+(review?3:0))%10;return profile==='nearperfect'?(!review&&n===3&&i===7):profile==='good85'?j<(n%2?1:2):profile==='medium70'?j<3:profile==='weak50'?j<5:profile==='buttons'?j<1:profile==='reviewerror'?review&&i===0:false;};
const count=(groups,key)=>groups.filter(g=>g[key].length).length;
const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40']);
const groupKey=g=>JSON.stringify([g.role,g.ids.slice().sort(),g.timing]);
let state=api.empty(),rows=[],comparisons=[],checks=0,earlyActual=0;
while(state.course.completed<limit||api.reviewDue(state)){
 const n=state.course.completed+1,before=JSON.parse(JSON.stringify(state)),old=baseline.load(JSON.stringify(state)),next=api.load(JSON.stringify(state));
 const oldDeck=baseline.start(old),deck=api.start(next),review=!!next.reviewActive;
 assert.equal(review,!!old.reviewActive);assert.equal(deck.length,10);assert.equal(new Set(deck.map(q=>q.id)).size,10);
 const ids=deck.map(q=>q.id),oldIds=oldDeck.map(q=>q.id);
 if(review||n<=3)eq(ids,oldIds,'protected course or review changed '+n);
 if(!review){
  const lastReview=before.reviews.at(-1),pause=opts.difficultyV37===true&&lastReview?.after===before.course.completed&&lastReview.answers.some(a=>a.result!=='correct'||a.assisted||a.hadFreeError);
  const courseOpts=pause?{...opts,difficultyV37Pause:true}:opts;
  const oldOpts={...courseOpts,v47Calendar:false};
  const a=P.v47CoverageReceipt(before.course,cards,oldDeck,oldOpts);
  const b=P.v47CoverageReceipt(before.course,cards,deck,oldOpts);
  const c=P.v47CoverageReceipt(before.course,cards,oldDeck,courseOpts);
  const d=P.v47CoverageReceipt(before.course,cards,deck,courseOpts);
  const removed=oldIds.filter(id=>!ids.includes(id)),added=ids.filter(id=>!oldIds.includes(id));
  assert.equal(removed.length,added.length);
  for(const q of deck)assert(P.v47CalendarAllowed(q,before.course,courseOpts),'premature new convention '+n+' '+q.id);
  for(const id of added)assert(P.eligibility(byId.get(id),before.course,cards,courseOpts).eligible,'new ineligible card '+n+' '+id);
  if(n<=26&&!reference)earlyActual+=deck.filter(q=>['sa1.stayman.contre','sa1.texas.contre'].includes(meta[q.id].concept)).length;
  const protectedLost=removed.filter(id=>protectedReasons.has(old.course.active.selection.find(x=>x.id===id)?.reason)&&P.v47CalendarAllowed(byId.get(id),before.course,courseOpts));
  const common=c.filter(g=>a.some(x=>groupKey(x)===groupKey(g)));
  const losses=common.filter(g=>g.exact.length&&!d.find(x=>groupKey(x)===groupKey(g))?.exact.length).map(g=>g.index);
  assert.equal(protectedLost.length,0,'lost admissible explicit recall C'+n+' '+protectedLost.join(','));
  assert.equal(losses.length,0,'lost common objective C'+n+' '+losses.join(','));
  const lostEquivalent=common.filter(g=>g.equivalent.length&&!d.find(x=>groupKey(x)===groupKey(g))?.equivalent.length);
  assert.equal(lostEquivalent.length,0,'lost common decision group C'+n);
  comparisons.push({course:n,removed,added,protectedLost,commonGroupLosses:losses,oldIds,ids,
    originalBefore:a,originalAfter:b,retimedBefore:c,retimedAfter:d});
 }
 const chosen=reference?oldDeck:deck;
 state=reference?old:next;const chosenApi=reference?baseline:api;
 const expected=original?.rows[rows.length];
 if(reference){assert.equal(expected.n,n);assert.equal(expected.review,review);eq(chosen.map(q=>q.id),expected.questions.map(q=>q.id),'pinned V47 replay diverged '+n);}
 const questions=chosen.map((q,i)=>({id:q.id,concept:meta[q.id].concept,answer:q.answer,difficulty:q.difficulty,auction:q.auction,
  wrong:reference?expected.questions[i].wrong:wrong(n,i,review),assisted:reference?expected.questions[i].assisted:profile==='assisted'&&i===((seed+n)%10)}));
 for(let i=0;i<10;i++){
  const q=chosen[i],a=questions[i];assert(chosenApi.record(state,q,a.wrong?'wrong':'correct',i,a.wrong?q.choices.find(x=>x!==q.answer):q.answer,a.assisted,a.assisted));
  if(i===2){const active=state.reviewActive||state.course.active,loaded=chosenApi.load(JSON.stringify(state));eq((loaded.reviewActive||loaded.course.active).ids,chosen.map(q=>q.id),'resume ids');eq((loaded.reviewActive||loaded.course.active).answers,active.answers,'resume answers');state=loaded;checks++;}
 }
 assert(chosenApi.finish(state));assert.equal(state.course.completed,before.course.completed+(review?0:1));
 if(!review)assert(P.adjustDifficulty(state.course,profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same'));
 rows.push({n,review,questions});
}
assert.equal(state.course.completed,limit);assert.equal(comparisons.length,limit);
assert.equal(earlyActual,0,'new trajectory introduced opposed-SA convention too soon');
const sum=f=>comparisons.reduce((s,x)=>s+f(x),0);
const summary={profile,seed,mode,courses:comparisons.length,checks,changed:sum(x=>Number(x.added.length>0)),swaps:sum(x=>x.added.length),
 originalExactBefore:sum(x=>count(x.originalBefore,'exact')),originalExactAfter:sum(x=>count(x.originalAfter,'exact')),
 retimedExactBefore:sum(x=>count(x.retimedBefore,'exact')),retimedExactAfter:sum(x=>count(x.retimedAfter,'exact')),
 originalBlockedBefore:sum(x=>x.originalBefore.filter(g=>!g.equivalent.length&&!g.eligible.length).length),
 retimedBlockedAfter:sum(x=>x.retimedAfter.filter(g=>!g.equivalent.length&&!g.calendarEligible.length).length),
 protectedLost:sum(x=>x.protectedLost.length),commonGroupLosses:sum(x=>x.commonGroupLosses.length),earlyActual};
console.log(JSON.stringify({profile,seed,mode,limit,checks,comparisons,rows,summary,htmlSha256:crypto.createHash('sha256').update(html).digest('hex')},null,2));
