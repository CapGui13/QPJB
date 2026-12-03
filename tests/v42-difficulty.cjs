'use strict';
// Run the engine and options of the autonomous HTML, not a parallel mock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [file,profile='perfect',rawLimit='12',rawSeed='11']=process.argv.slice(2);
const limit=Number(rawLimit),seed=Number(rawSeed);
assert(file&&Number.isInteger(limit)&&limit>=1&&limit<=65&&Number.isInteger(seed));
assert(['perfect','increase','decrease','fragile','reviewerror','buttons'].includes(profile));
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
const baseline=R.create(P,cards,meta,{...opts,v42Spacing:false});
const seen=new Set(),introduced=new Set(),difficulty=[];
let state=api.empty(),rows=[],checks=0,comparisons=[];
const wrong=(n,i,review)=>profile==='fragile'&&i<4||profile==='reviewerror'&&review&&i===0||profile==='buttons'&&(i+seed+7*n+(review?3:0))%10<1;
const maxRun=xs=>{let best=0,run=0,prev;for(const x of xs){run=x===prev?run+1:1;best=Math.max(best,run);prev=x;}return best;};
while(state.course.completed<limit||api.reviewDue(state)){
 const n=state.course.completed+1,oldState=baseline.load(JSON.stringify(state)),oldDeck=baseline.start(oldState),deck=api.start(state),review=!!state.reviewActive;
 const eligibility=deck.map(q=>({id:q.id,verdict:P.eligibility(q,state.course,cards,opts)}));
 assert(eligibility.every(x=>x.verdict.eligible),JSON.stringify({n,review,eligibility:eligibility.filter(x=>!x.verdict.eligible)}));
 const ids=deck.map(q=>q.id),planned=review?null:(plan[n-1]||null);assert.equal(ids.length,10);assert.equal(new Set(ids).size,10);
 const oldIds=oldDeck.map(q=>q.id),same=JSON.stringify(oldIds)===JSON.stringify(ids);
 assert.equal(JSON.stringify([...oldIds].sort()),JSON.stringify([...ids].sort()),'same-history membership changed '+n);
 if(review||n<4)assert(same,'protected deck changed '+n);
 const metrics=qs=>{let answers=0,triples=0,auctionNear=0,conceptNear=0;
  for(let i=0;i<qs.length;i++){if(i&&qs[i].answer===qs[i-1].answer)answers++;
   if(i>=2&&qs[i].theme===qs[i-1].theme&&qs[i].theme===qs[i-2].theme)triples++;
   for(let d=1;d<=Math.min(i,3);d++){if(qs[i].auction?.length&&JSON.stringify(qs[i].auction)===JSON.stringify(qs[i-d].auction))auctionNear+=4-d;
    if(meta[qs[i].id].concept===meta[qs[i-d].id].concept)conceptNear+=4-d;}}
  return {answers,triples,auctionNear,conceptNear};};
 const before=metrics(oldDeck),after=metrics(deck);
 assert(after.answers<=before.answers&&after.triples<=before.triples&&after.auctionNear<=before.auctionNear&&after.conceptNear<=before.conceptNear,'spacing regression '+n);
 comparisons.push({n,review,changed:!same,before,after,oldIds,ids});
 const questions=deck.map((q,i)=>({id:q.id,concept:meta[q.id].concept,answer:q.answer,difficulty:q.difficulty,auction:q.auction,wrong:wrong(n,i,review)}));
 for(let i=0;i<10;i++){const q=deck[i],w=questions[i].wrong;assert(api.record(state,q,w?'wrong':'correct',i,w?q.choices.find(x=>x!==q.answer):q.answer,false,false));
 if(i===2){const loaded=api.load(JSON.stringify(state));assert.equal(JSON.stringify(api.start(loaded).map(q=>q.id)),JSON.stringify(ids));state=loaded;checks++;}}
 assert(api.finish(state));
 for(let i=0;i<oldDeck.length;i++){const q=oldDeck[i],w=questions.find(x=>x.id===q.id).wrong;assert(baseline.record(oldState,q,w?'wrong':'correct',i,w?q.choices.find(x=>x!==q.answer):q.answer,false,false));}
 assert(baseline.finish(oldState));
 const normalized=x=>Object.fromEntries(Object.entries(x||{}).sort(([a],[b])=>a.localeCompare(b)));
 assert.deepEqual(normalized(state.course.entries),normalized(oldState.course.entries),'entry evidence changed '+n);
 assert.deepEqual(normalized(state.course.skills),normalized(oldState.course.skills),'theme evidence changed '+n);
 if(!review){
  for(const q of questions){introduced.add(q.concept);if(!q.wrong)seen.add(q.concept);}
  const vote=profile==='increase'||profile==='fragile'||profile==='reviewerror'?'increase':profile==='decrease'?'decrease':profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same';
  assert(P.adjustDifficulty(state.course,vote));
  const pace=P.difficultyPace(state.course);
  const latest=state.course.difficultyFeedback.filter(v=>v.session===n);
  assert.equal(latest.length,1);assert.equal(latest[0].choice,vote);
  if(profile==='fragile')assert(pace.effective<=0&&pace.lookahead===0,'fragile acceleration '+n);
  difficulty.push({n,vote,pace,seen:seen.size,introduced:introduced.size,mean:questions.reduce((a,q)=>a+q.difficulty,0)/10});
 }
 rows.push({n,review,correct:questions.filter(q=>!q.wrong).length,plannedOverlap:!planned?null:ids.filter(id=>planned.includes(id)).length,identicalOrder:!planned?null:JSON.stringify(ids)===JSON.stringify(planned),answerRun:maxRun(questions.map(q=>q.answer)),conceptRun:maxRun(questions.map(q=>q.concept)),auctionRun:maxRun(questions.map(q=>JSON.stringify(q.auction))),meanDifficulty:questions.reduce((a,q)=>a+q.difficulty,0)/10,questions});
}
assert.equal(state.course.completed,limit);assert.equal(rows.filter(x=>x.review).length,Math.floor(limit/5));
console.log(JSON.stringify({profile,seed,limit,cards:cards.length,checks,comparisons,difficulty,seen:[...seen],introduced:[...introduced],htmlSha256:crypto.createHash('sha256').update(html).digest('hex'),rows},null,2));
