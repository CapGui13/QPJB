/* V37 M2/M3: compare two independently built public-site directories.
 * node tests/v37-difficulty-candidate.cjs <V36/QPJB> <candidate/QPJB> [10|65]
 * Opt-in test only; never activates the candidate in the public HTML.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const [baseDir,candidateDir,rawLimit='10']=process.argv.slice(2);
const limit=Number(rawLimit);
assert(baseDir&&candidateDir&&Number.isInteger(limit)&&limit>=1&&limit<=65);
function load(dir){
 const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8');
 const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
 for(const m of html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g))vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),ctx,{filename:m[1]});
 const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const cards=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis),ctx.QPJBPrerequis.byId);
 assert.equal(cards.length,3008);
 const m3=ctx.QPJB_COHERENCE_M3;
 const opts={editorialS1V5:ctx.QPJBEditorialS1.ids,coherenceAtomic:ctx.QPJBReprise6D,coherenceM2:ctx.QPJBCoherenceM2,coherenceFullOrder:!!m3,transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
 return {P:ctx.QPJBParcours,ctx,cards,opts,meta:ctx.QPJBPrerequis.byId};
}
const base=load(baseDir),can=load(candidateDir);
function run(env,profile,variant='off'){
 const {P,ctx,cards,opts,meta}=env;
 const flags=variant==='off'?{}:{difficultyV37:true,difficultyV37Calendar:variant==='B'};
 const api=ctx.QPJBRevisionsV17.create(P,cards,meta,{...opts,...flags});
 let s=api.empty(),seen=new Set(),rows=[],events=[],rev=0,early=0;
 while(s.course.completed<limit||api.reviewDue(s)){
  const deck=api.start(s),review=!!s.reviewActive,n=s.course.completed+1;
  assert.equal(deck.length,10,profile+' '+n);assert.equal(new Set(deck.map(q=>q.id)).size,10);
  let oldEarly=0;
  for(const q of deck){
   const el=P.eligibility(q,s.course,cards,flags);
   assert(el.eligible,JSON.stringify({profile,n,id:q.id,reasons:el.reasons}));
   if(!P.eligibility(q,s.course,cards).eligible){oldEarly++;assert(q.difficulty<=3);assert.equal(meta[q.id].stage,0);assert.notEqual(q.theme,'ouv');}
  }
  if(!review){assert(oldEarly<=2);early+=oldEarly;}
  let correct=0;
  for(let i=0;i<10;i++){
   const wrong=profile==='fragile'&&i<4||profile==='alternating'&&n%4===0&&i===0;
   const q=deck[i],bid=wrong?q.choices.find(x=>x!==q.answer):q.answer;
   assert(api.record(s,q,wrong?'wrong':'correct',i,bid,false,false));
   if(!wrong){correct++;seen.add(meta[q.id].concept);}
  }
  assert(api.finish(s));events.push([review,n,deck.map(q=>q.id),correct]);
  if(review)rev++;
  else{
   rows.push({n,avg:deck.reduce((a,q)=>a+q.difficulty,0)/10,seen:seen.size,basic:deck.filter(q=>q.theme==='ouv'&&q.difficulty<=2).length,early:oldEarly});
   const choice=profile==='same'?'same':profile==='decrease'?'decrease':profile==='alternating'?['increase','same','decrease'][(n-1)%3]:'increase';
   assert(P.adjustDifficulty(s.course,choice));
   if(P.difficultyPace&&profile==='fragile')assert(P.difficultyPace(s.course).effective<=0);
  }
 }
 return {rows,events,rev,early};
}
const cases=[['same','off',base],['same','B',can],['increase','B',can],['decrease','B',can],['fragile','B',can],['alternating','B',can]];
const out={};
for(const [p,v,e] of cases){
 const k=p+v;console.error('run',k);
 out[k]=run(e,p,v);
 console.error(k,'rev',out[k].rev,'early',out[k].early,'last',out[k].rows.at(-1));
}
assert.equal(JSON.stringify(out.sameoff.events),JSON.stringify(out.sameB.events),'standard changed');
console.error('PASS invariance',out.sameB.events.length*10);
console.log(JSON.stringify(out,null,2));
