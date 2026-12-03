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
// Compare V48 with the exact previous V47 policy at identical history.
const [mode='candidate',referenceFile]=process.argv.slice(6);
assert(['candidate','reference'].includes(mode));const reference=mode==='reference';
const original=referenceFile?JSON.parse(fs.readFileSync(referenceFile,'utf8')):null;
if(reference){assert(original);assert.equal(original.profile,profile);assert.equal(original.seed,seed);assert.equal(original.limit,limit);}
const baselineOpts={...opts,v48Relevance:false},baseline=R.create(P,cards,meta,baselineOpts);
const byId=new Map(cards.map(q=>[q.id,q])),family=q=>q.caseFamily||q.id;
const eq=(a,b,msg)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),msg);
const wrong=(n,i,review)=>{const j=(i+seed+7*n+(review?3:0))%10;return profile==='nearperfect'?(!review&&n===3&&i===7):profile==='good85'?j<(n%2?1:2):profile==='medium70'?j<3:profile==='weak50'?j<5:profile==='buttons'?j<1:profile==='reviewerror'?review&&i===0:false;};
const weak=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39']);
let state=api.empty(),rows=[],comparisons=[],checks=0;
while(state.course.completed<limit||api.reviewDue(state)){
 const n=state.course.completed+1,before=JSON.parse(JSON.stringify(state)),old=baseline.load(JSON.stringify(state)),next=api.load(JSON.stringify(state));
 const oldDeck=baseline.start(old),deck=api.start(next),review=!!next.reviewActive;
 assert.equal(review,!!old.reviewActive);assert.equal(deck.length,10);assert.equal(new Set(deck.map(q=>q.id)).size,10);
 const ids=deck.map(q=>q.id),oldIds=oldDeck.map(q=>q.id);
 if(review||n<=3||n>=64)eq(ids,oldIds,'protected course or review changed '+n);
 if(!review){
  const lastReview=before.reviews.at(-1),pause=opts.difficultyV37===true&&lastReview?.after===before.course.completed&&lastReview.answers.some(weak);
  const courseOpts=pause?{...opts,difficultyV37Pause:true}:opts;
  const removed=oldIds.filter(id=>!ids.includes(id)),added=ids.filter(id=>!oldIds.includes(id));
  assert.equal(removed.length,added.length);assert(added.length<=2);
  const history=P.v48RecallEvidence(before.course,cards),status=q=>P.v48RecallStatus(q,before.course,history);
  const simple=q=>q.difficulty<=2&&/^(ouv\.|mineur\.base|majeur\.base|majeur\.soutien|sa1\.seuil$|red\.base$)/.test(meta[q.id].concept)&&status(q).stable;
  const beforeSimple=oldDeck.filter(simple).length,afterSimple=deck.filter(simple).length;
  const removedEvidence=removed.map(id=>({id,...status(byId.get(id))}));
  const contrastAdded=added.filter(id=>next.course.active.selection.some(x=>x.id===id&&x.reason==='contraste_v48'));
  const pair={13:['SEF-L43-005','SEF-Q685-B-094'],30:['SEF-V4-099-2','SEF-V4-105-2'],49:['SEF-V483-005','SEF-Q400-D-076']}[n];
  let contrastRemoved=[];
  if(contrastAdded.length){
   assert.equal(contrastAdded.length,1);
   const q=byId.get(contrastAdded[0]);
   // Independently verify the explicit approved donor/target constraints.
   const extra=[{"course":5,"old":"SEF-N005-3","targets":["SEF-N011-2"],"min":3,"delta":0},{"course":12,"old":"SEF-Q400-A-033","targets":["SEF-V4-009-1","SEF-Q400-A-095"],"min":2,"delta":1,"current":true},{"course":30,"old":"SEF-V4-105-2","targets":["SEF-V4-103-1","SEF-Q685-B-149","SEF-Q26-M6-008"],"witness":"SEF-V4-099-2","delta":1},{"course":48,"old":"SEF-Q400-D-072","targets":["SEF-Q400-D-073"],"witness":"SEF-V44-013","delta":0},{"course":48,"old":"SEF-004-1","targets":["SEF-Q685-B-007","SEF-Q685-B-084","SEF-N021-1","SEF-N021-2","V2-M1-002"],"min":3,"delta":1},{"course":48,"old":"SEF-005-1","targets":["SEF-Q685-B-007","SEF-Q685-B-084","SEF-N021-2","SEF-N021-1","V2-M1-002"],"min":3,"delta":1},{"course":55,"old":"SEF-007-1","targets":["SEF-V44-003","SEF-Q400-A-020","SEF-L33-005"],"min":3,"delta":0},{"course":55,"old":"SEF-Q685-A-009","targets":["SEF-Q685-A-011","SEF-Q26-M1-002","SEF-Q26-M1-001","SEF-Q400-A-004","SEF-Q685-A-013"],"min":3,"delta":0},{"course":55,"old":"SEF-Q400-A-005","targets":["SEF-Q685-A-011","SEF-Q685-A-013"],"min":3,"delta":0}].find(r=>r.course===n&&removed.includes(r.old)&&r.targets.includes(q.id));
   if(extra){
    contrastRemoved=[extra.old];
    const donor=byId.get(extra.old),concept=meta[donor.id].concept;
    assert(q.difficulty>=donor.difficulty&&q.difficulty<=donor.difficulty+extra.delta);
    assert(!cards.some(v=>meta[v.id]?.concept===concept&&before.course.entries[v.id]&&weak(before.course.entries[v.id])&&before.course.entries[v.id].lastSession>=before.course.completed-5),'extra contrast must preserve recent weaknesses');
    if(extra.witness){
     assert(oldIds.includes(extra.witness)&&ids.includes(extra.witness),'duplicate witness lost');
    }else{
     const past=[...history.values()].flat().filter(r=>meta[r.id]?.concept===concept&&byId.get(r.id).answer===donor.answer);
     assert(past.length>=extra.min&&past.every(r=>!r.weak)&&new Set(past.map(r=>r.family)).size>=2&&new Set(past.map(r=>r.session)).size>=2,'insufficient clean evidence for extended contrast');
    }
   }else if(n===5){
    contrastRemoved=removed.filter(id=>id==='SEF-N022-1');
    assert.equal(contrastRemoved.length,1);
    assert(['SEF-Q26-M1-002','SEF-Q26-M1-001','SEF-Q400-A-004','SEF-Q400-A-005','SEF-Q400-A-006'].includes(q.id));
    assert.equal(meta[q.id].concept,'ouv.passe');assert.equal(q.answer,'Passe');
    assert(q.h>=9&&Math.max(...q.shape)===5);
    const prior=[...history.values()].flat().filter(r=>meta[r.id]?.concept==='ouv.passe');
    assert(prior.every(r=>!r.weak)&&new Set(prior.map(r=>r.family)).size>=2,'C5 needs two distinct clean pass examples');
    assert(!cards.some(v=>meta[v.id]?.concept==='ouv.passe'&&before.course.entries[v.id]&&weak(before.course.entries[v.id])&&before.course.entries[v.id].lastSession>=before.course.completed-5),'C5 must protect recent pass weaknesses');
   }else{
    assert(pair&&pair.every(id=>oldIds.includes(id)));
    contrastRemoved=removed.filter(id=>pair.includes(id));
    assert.equal(contrastRemoved.length,1);
    assert.equal(pair.filter(id=>ids.includes(id)).length,1);
   }
   if(!extra)assert.equal(q.difficulty,byId.get(contrastRemoved[0]).difficulty);
   if(n===13){assert.equal(meta[q.id].concept,'sa2.stayman.reponse');assert(['3♦','3♥','3SA'].includes(q.answer));assert(!oldDeck.some(v=>meta[v.id].concept===meta[q.id].concept&&v.answer===q.answer));}
   if(n===30&&!extra)assert.equal(q.id,'SEF-Q400-B-077');
   if(n===49)assert.equal(q.id,'SEF-V483-006');
  }
  for(const id of removed){
   const q=byId.get(id);
   if(!contrastRemoved.includes(id))assert(simple(q),'removed nonstable recall C'+n+' '+id);
   assert(!protectedReasons.has(old.course.active.selection.find(x=>x.id===id)?.reason),'removed protected recall C'+n+' '+id);
   const r=before.course.entries[id];assert(!r||!weak(r),'removed failed exact card '+id);
   for(const v of cards){
    const row=before.course.entries[v.id];
    if(row&&weak(row)&&row.lastSession>=before.course.completed-5&&P.v48RecallKey(v)===P.v48RecallKey(q))
     assert(!contrastRemoved.includes(id)&&row.lastSession<status(q).lastSession-1,'removed unresolved decision '+id);
   }
  }
  for(const id of added){
   const q=byId.get(id);assert(q.difficulty<=3);if(!contrastAdded.includes(id))assert(!status(q).stable);
   assert(P.eligibility(q,before.course,cards).eligible,'new ineligible card C'+n+' '+id);
   assert(P.v47CalendarAllowed(q,before.course,courseOpts),'calendar violation');
   assert(next.course.active.selection.some(x=>x.id===id&&['pertinence_v48','contraste_v48'].includes(x.reason)),'invalid provenance '+id);
  }
  if(added.length){
   if(added.length>contrastAdded.length)assert(afterSimple<beforeSimple,'no reduction in redundant recall '+n);
   assert(new Set(deck.map(family)).size>=new Set(oldDeck.map(family)).size,'lost family diversity');
   for(const o of [courseOpts,{...courseOpts,v47Calendar:false}]){
    const a=P.v47CoverageReceipt(before.course,cards,oldDeck,o),b=P.v47CoverageReceipt(before.course,cards,deck,o);
    for(let i=0;i<a.length;i++){
     if(a[i].exact.length)assert(b[i].exact.length,'lost objective C'+n);
     if(a[i].equivalent.length)assert(b[i].equivalent.length,'lost represented decision C'+n);
    }
   }
   for(const g of P.v47DeferredGroups(before.course,cards,courseOpts))if(g.ids.some(id=>oldIds.includes(id)))assert(g.ids.some(id=>ids.includes(id)),'lost deferred objective C'+n);
  }
  comparisons.push({course:n,removed,added,contrastAdded,contrastRemoved,removedEvidence,beforeSimple,afterSimple,oldIds,ids});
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
const sum=f=>comparisons.reduce((s,x)=>s+f(x),0);
const summary={profile,seed,mode,courses:comparisons.length,checks,changed:sum(x=>Number(x.added.length>0)),swaps:sum(x=>x.added.length),contrastSwaps:sum(x=>x.contrastAdded.length),stableSimpleBefore:sum(x=>x.beforeSimple),stableSimpleAfter:sum(x=>x.afterSimple)};
console.log(JSON.stringify({profile,seed,mode,limit,checks,comparisons,rows,summary,htmlSha256:crypto.createHash('sha256').update(html).digest('hex')},null,2));
