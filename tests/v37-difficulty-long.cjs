/* V37 M3: one profile, exact effective catalogue and production options.
 * node tests/v37-difficulty-long.cjs <built-public-dir> <profile> <off|B> [65]
 * Test-only VM export reuses one read-only evidence snapshot per block.
 * Neither the public HTML nor any runtime option is changed by this test.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,profile,variant='off',rawLimit='65']=process.argv.slice(2),limit=Number(rawLimit);
assert(dir&&['same','increase','decrease','fragile','alternating','reviewerror'].includes(profile)&&['off','B'].includes(variant));
assert(Number.isInteger(limit)&&limit>=1&&limit<=65);
const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8');
const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
let program;
const sourceHtml=fs.readFileSync(path.join(__dirname,"..","quizz.html"),"utf8");
const external=[...html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g)];
const scripts=external.length?external:[...sourceHtml.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g)];
for(const m of scripts){
 if(["qpjb-fixed-entry-v55.js","quizz-coherence-study-ui.js"].includes(m[1]))continue;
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
const m3=ctx.QPJB_COHERENCE_M3,opts={editorialS1V5:ctx.QPJBEditorialS1.ids,coherenceAtomic:ctx.QPJBReprise6D,coherenceM2:ctx.QPJBCoherenceM2,coherenceFullOrder:!!m3,transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
const P=ctx.QPJBParcours,flags=variant==='off'?{}:{difficultyV37:true,difficultyV37Calendar:true};
const api=ctx.QPJBRevisionsV17.create(P,cards,meta,{...opts,...flags});
let s=api.empty(),seen=new Set(),presented=new Set(),attempted=new Set(),proof=new Map(),rows=[],events=[],rev=0,early=0,transfer=0,checks=0,objectiveDelay=0,objectiveExact=0,objectiveCount=0,recovered=0,unresolved=new Set();
const checkpoints=[2,3,5,10,20,65],weak=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
const json=JSON.stringify;
const choice=n=>profile==='same'?'same':profile==='decrease'?'decrease':profile==='alternating'?['increase','same','decrease'][(n-1)%3]:'increase';
const wrongAt=(n,i,review)=>profile==='fragile'&&i<4||profile==='alternating'&&n%4===0&&i===0||profile==='reviewerror'&&review&&i===0;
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
 let correct=0;
 for(let i=0;i<10;i++){
  const q=deck[i],wrong=wrongAt(n,i,review),bid=wrong?q.choices.find(x=>x!==q.answer):q.answer,c=meta[q.id].concept;
  assert(api.record(s,q,wrong?'wrong':'correct',i,bid,false,false));
  if(!review){presented.add(c);attempted.add(q.id);if(wrong)unresolved.add(q.id);}
  if(!wrong){
   correct++;seen.add(c);
   if(!review){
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
 if(review)rev++;
 else{
  const ids=new Set(deck.map(q=>q.id));
  for(const g of program[n-1].g){
   if(!['objectif','transition'].includes(g[0]))continue;
   objectiveCount++;if(g[1].some(id=>ids.has(id)))objectiveExact++;
   if(!g[1].some(id=>meta[id]&&presented.has(meta[id].concept)))objectiveDelay++;
  }
  rows.push({n,avg:deck.reduce((a,q)=>a+q.difficulty,0)/10,seen:seen.size,basic:deck.filter(q=>q.theme==='ouv'&&q.difficulty<=2).length,early:oldEarly,transfer,proofConcepts:proof.size,proofFamilies:new Set([...proof.values()].flatMap(x=>x.map(y=>y.f))).size});
  assert(P.adjustDifficulty(s.course,choice(n)));
  if(P.difficultyPace&&profile==='fragile')assert(P.difficultyPace(s.course).effective<=0);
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
console.log(json({profile,variant,rows,events,rev,early,transfer,checks,proofConcepts:[...proof.keys()],seenConcepts:[...seen],presented:[...presented],objectiveCount,objectiveExact,objectiveDelay,missingObjectiveConcepts:[...required].filter(c=>!presented.has(c)),recovered,unresolved:unresolved.size},null,2));
