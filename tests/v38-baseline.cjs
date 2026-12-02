/* V38 M1: audit baseline, including good nonperfect pupils; derived from the validated V37 longitudinal recipe.
 * node tests/v37-difficulty-long.cjs <built-public-dir> <profile> <off|B> [65]
 * Test-only VM export reuses one read-only evidence snapshot per block.
 * Neither the public HTML nor any runtime option is changed by this test.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,profile,variant='B',rawLimit='65',rawSeed='11']=process.argv.slice(2),limit=Number(rawLimit),seed=Number(rawSeed);
assert(Number.isInteger(seed));
assert(dir&&['same','increase','decrease','fragile','alternating','reviewerror','good80','good85','good90','good85assisted','good85same'].includes(profile)&&['off','B','C','D','E','F','G','H','I','J','K'].includes(variant));
assert(Number.isInteger(limit)&&limit>=1&&limit<=65);
const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8');
const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
let program;
for(const m of html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g)){
 let src=fs.readFileSync(path.join(dir,m[1]),'utf8');
 if(m[1]==='quizz-parcours.js'){
  const anchor='return {eligibility,adaptiveDiagnostics,';
  assert.equal(src.split(anchor).length,2);
  program=JSON.parse(src.match(/const PROGRAMME65=(\[.*\]);/)[1]);
  src=src.replace(anchor,'return {batchEligibility:(qs,state,exercises,options)=>{const e=evidence(state,exercises);return qs.map(q=>evaluate(q,state,e,options));},eligibility,adaptiveDiagnostics,');
 }
 vm.runInContext(src,ctx,{filename:m[1]});
}
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const meta=ctx.QPJBPrerequis.byId;
const cards=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis),meta);
assert.equal(cards.length,3008);assert.equal(program.length,65);
const observations=[];
const m3=ctx.QPJB_COHERENCE_M3,opts={observe:r=>{if(r&&('v38Slot' in r||'v38Recovery' in r||'v38Enrichment' in r||'v38Upgrade' in r||'v38UpgradeDiagnostic' in r||'v38RelevantPractice' in r||'v38RelevantDiagnostic' in r||'v38FocusSlot' in r||'v38FocusSummary' in r||'v38EditorialRepair' in r))observations.push(r);},editorialS1V5:ctx.QPJBEditorialS1.ids,coherenceAtomic:ctx.QPJBReprise6D,coherenceM2:ctx.QPJBCoherenceM2,coherenceFullOrder:!!m3,transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
const P=ctx.QPJBParcours,flags=variant==='off'?{}:{difficultyV37:true,difficultyV37Calendar:true,...(['C','D','E','F'].includes(variant)?{difficultyV38:true}:{}),...(variant==='D'?{difficultyV38Enrichment:true}:{}),...(variant==='E'?{difficultyV38Upgrade:true}:{}),...(variant==='F'?{difficultyV38DecisionUpgrade:true}:{}),...(variant==='G'?{difficultyV38RelevantPractice:true}:{}),...(variant==='H'?{difficultyV38FocusedLesson:true}:{}),...(variant==='I'?{difficultyV38EvidenceFocus:true}:{}),...(variant==='J'?{difficultyV38BalancedFocus:true}:{}),...(variant==='K'?{difficultyV38EditorialRepair:true}:{})};
const api=ctx.QPJBRevisionsV17.create(P,cards,meta,{...opts,...flags});
let s=api.empty(),seen=new Set(),presented=new Set(),attempted=new Set(),proof=new Map(),rows=[],events=[],rev=0,early=0,transfer=0,checks=0,objectiveDelay=0,objectiveExact=0,objectiveCount=0,recovered=0,unresolved=new Set();
const checkpoints=[2,3,5,10,20,65],weak=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
const json=JSON.stringify;
const timeline=[],lastSeen=new Map(),successHistory=new Map();
const good=profile.startsWith('good');
const errorsFor=n=>profile==='good80'?2:profile==='good90'?1:n%2===0?2:1;
const rotatingError=(n,i,review)=>{const first=((n*7+seed+(review?3:0))%10+10)%10;return i===first||(errorsFor(n)===2&&i===(first+4)%10);};
const choice=n=>profile==='same'||profile==='good85same'?'same':profile==='decrease'?'decrease':profile==='alternating'?['increase','same','decrease'][(n-1)%3]:'increase';
const wrongAt=(n,i,review)=>good&&profile!=='good85assisted'&&rotatingError(n,i,review)||profile==='fragile'&&i<4||profile==='alternating'&&n%4===0&&i===0||profile==='reviewerror'&&review&&i===0;
while(s.course.completed<limit||api.reviewDue(s)){
 const n=s.course.completed+1,deck=api.start(s),review=!!s.reviewActive;
 assert.equal(deck.length,10,profile+' '+n);assert.equal(new Set(deck.map(q=>q.id)).size,10);
 const pause=flags.difficultyV37&&s.reviews.at(-1)?.after===s.course.completed&&s.reviews.at(-1).answers.some(weak);
 const es=P.batchEligibility(deck,s.course,cards,{...flags,difficultyV37Pause:pause&&!review}),ns=P.batchEligibility(deck,s.course,cards,{});
 let oldEarly=0;
 for(let i=0;i<10;i++){
  const q=deck[i];assert(es[i].eligible,json({profile,n,id:q.id,reasons:es[i].reasons}));
  if(!ns[i].eligible){
   oldEarly++;assert.equal(json(ns[i].reasons),json(['calendar']));assert(q.difficulty<=3);assert.equal(meta[q.id].stage,0);assert.notEqual(q.theme,'ouv');
   if(!review&&pause)assert(attempted.has(q.id),'new early card after failed review');
  }
 }
 if(!review){assert(oldEarly<=2);early+=oldEarly;}
 const scheduled=program[Math.min(n-1,64)];
 const objectiveConcepts=new Set(scheduled.g.filter(g=>['objectif','transition'].includes(g[0])).flatMap(g=>g[1]).filter(id=>meta[id]).map(id=>meta[id].concept));
 const allScheduled=new Set(scheduled.g.flatMap(g=>g[1]));
 const activeGoalIds=new Set(scheduled.g.filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2])).flatMap(g=>g[1]));
 const previousAnswers=new Map([...successHistory].map(([c,a])=>[c,a.slice()]));
 const priorSeen=new Map(lastSeen);
 const trace={review,n,after:review?s.course.completed:null,objective:review?'Révision du bloc précédent':scheduled.o,groups:review?[]:scheduled.g.map(g=>({kind:g[0],label:g[2],concepts:[...new Set(g[1].filter(id=>meta[id]).map(id=>meta[id].concept))]})),pace:typeof P.difficultyPace==='function'?P.difficultyPace(s.course,flags):null,questions:[]};
 let correct=0,autonomous=0;
 for(let i=0;i<10;i++){
  const q=deck[i],wrong=wrongAt(n,i,review),bid=wrong?q.choices.find(x=>x!==q.answer):q.answer,c=meta[q.id].concept;
  const assisted=profile==='good85assisted'&&rotatingError(n,i,review);
  const aBefore=previousAnswers.get(c)||[];
  const knownFamilies=new Set(aBefore.filter(x=>x.correct&&!x.assisted).map(x=>x.family));
  const knownSessions=new Set(aBefore.filter(x=>x.correct&&!x.assisted).map(x=>x.n));
  const last=priorSeen.get(c)||null;
  const context=ctx.QPJBAuctionNotesV17.displayContext(q,ctx.QPJBEditorialS1.displayContext(q));
  trace.questions.push({q:i+1,id:q.id,theme:q.theme,concept:c,difficulty:q.difficulty,stage:meta[q.id].stage,requires:meta[q.id].requires,answer:q.answer,auction:ctx.QPJBAuctionNotesV17.displayAuction({...q,displayContext:context}),context:context||'',explain:q.explain,hand:q.hand,h:q.h,shape:q.shape,family:q.caseFamily||q.id,result:wrong?'wrong':'correct',assisted,previousLesson:last,lessonsSince:last==null?null:n-last,priorAutonomousFamilies:knownFamilies.size,priorAutonomousLessons:knownSessions.size,priorWeakCount:aBefore.filter(x=>!x.correct||x.assisted).length,scheduledId:allScheduled.has(q.id),activeGoalId:activeGoalIds.has(q.id),objectiveConcept:objectiveConcepts.has(c)});
  assert(api.record(s,q,wrong?'wrong':'correct',i,bid,assisted,false));
  if(!review){lastSeen.set(c,n);const a=successHistory.get(c)||[];a.push({n,correct:!wrong,assisted,family:q.caseFamily||q.id});successHistory.set(c,a);}
  if(!wrong&&!assisted)autonomous++;
  if(!review){presented.add(c);attempted.add(q.id);if(wrong)unresolved.add(q.id);}
  if(!wrong){
   correct++;if(!assisted)seen.add(c);
   if(!review&&!assisted){
    const f=q.caseFamily||q.id,old=proof.get(c)||[];
    if(old.some(x=>x.n<n)&&!old.some(x=>x.f===f))transfer++;
    old.push({n,f});proof.set(c,old);
    if(unresolved.delete(q.id))recovered++;
   }
  }
  if(!review&&i===2&&checkpoints.includes(n)){
   const before=s.course.active,restored=api.load(json(s));
   assert.equal(json(restored.course.active.ids),json(before.ids));assert.equal(json(restored.course.active.answers),json(before.answers));
   assert.equal(restored.course.completed,s.course.completed);assert.equal(json(api.start(restored).map(x=>x.id)),json(before.ids));
   s=restored;checks++;
  }
 }
 assert(api.finish(s));events.push([review,n,deck.map(q=>q.id),correct]);
 trace.correct=correct;trace.autonomous=autonomous;timeline.push(trace);
 if(review)rev++;
 else{
  const ids=new Set(deck.map(q=>q.id));
  for(const g of program[n-1].g){
   if(!['objectif','transition'].includes(g[0]))continue;
   objectiveCount++;if(g[1].some(id=>ids.has(id)))objectiveExact++;
   if(!g[1].some(id=>meta[id]&&presented.has(meta[id].concept)))objectiveDelay++;
  }
  rows.push({n,correct,autonomous,avg:deck.reduce((a,q)=>a+q.difficulty,0)/10,seen:seen.size,basic:deck.filter(q=>q.theme==='ouv'&&q.difficulty<=2).length,early:oldEarly,transfer,proofConcepts:proof.size,proofFamilies:new Set([...proof.values()].flatMap(x=>x.map(y=>y.f))).size});
  assert(P.adjustDifficulty(s.course,choice(n)));
  rows.at(-1).paceAfter=typeof P.difficultyPace==='function'?P.difficultyPace(s.course,flags):null;
  if(P.difficultyPace&&profile==='fragile')assert(P.difficultyPace(s.course,flags).effective<=0);
  if(['C','D','E','F'].includes(variant)&&n>=4&&['good80','good85','good90','good85assisted'].includes(profile)){
    assert(rows.at(-1).paceAfter.effective>=2,'stable nonperfect profile must not remain capped at +1');
    assert(rows.at(-1).paceAfter.effective<=(profile==='good90'?3:2),'bounded nonperfect acceleration');
  }
  if(checkpoints.includes(n)){
   const backup=P.exportProgress(s.course,cards,{});backup.guidedV17=s;
   const imported=P.importProgress(json(backup)),guided=api.load(json(backup.guidedV17));
   assert.equal(imported.completed,s.course.completed);assert.equal(json(imported.difficultyFeedback),json(s.course.difficultyFeedback));
   assert.equal(imported.journal.length,s.course.journal.length);assert.equal(json(guided.course.difficultyFeedback),json(s.course.difficultyFeedback));
   assert.equal(json(guided.reviews),json(s.reviews));checks++;
   console.error(profile,variant,n,json(rows.at(-1)));
  }
 }
}
assert.equal(s.course.completed,limit);assert.equal(rev,Math.floor(limit/5));
const required=new Set(program.slice(0,limit).flatMap(p=>p.g.filter(g=>['objectif','transition'].includes(g[0])).flatMap(g=>g[1]).filter(id=>meta[id]).map(id=>meta[id].concept)));
console.log(json({profile,variant,seed,rows,events,timeline,rev,early,transfer,checks,proofConcepts:[...proof.keys()],seenConcepts:[...seen],presented:[...presented],objectiveCount,objectiveExact,objectiveDelay,observations,missingObjectiveConcepts:[...required].filter(c=>!presented.has(c)),recovered,unresolved:unresolved.size},null,2));
