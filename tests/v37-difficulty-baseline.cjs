/* V37 M1 — reproduction en lecture seule sur le site construit V36.
 * Usage: node tests/v37-difficulty-baseline.cjs /chemin/vers/QPJB [10]
 * VM: mêmes scripts et options que le site public, pas de DOM.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||'_public_site/QPJB');
const limit=Number(process.argv[3]||10);
assert(Number.isInteger(limit)&&limit>=1&&limit<=65);
const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8');
const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g))
  vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),ctx,{filename:m[1]});
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const meta=ctx.QPJBPrerequis.byId;
const cards=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis),meta);
assert.equal(cards.length,3008);
const m3=ctx.QPJB_COHERENCE_M3;
const opts={editorialS1V5:ctx.QPJBEditorialS1.ids,coherenceAtomic:ctx.QPJBReprise6D,
 coherenceM2:ctx.QPJBCoherenceM2,coherenceFullOrder:!!m3,
 transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
const P=ctx.QPJBParcours,api=ctx.QPJBRevisionsV17.create(P,cards,meta,opts);
const results={};
for(const choice of ['same','increase','decrease']){
 let s=api.empty(),seen=new Set();results[choice]=[];
 while(s.course.completed<limit){
  const deck=api.start(s),review=!!s.reviewActive,n=s.course.completed+1;
  assert.equal(deck.length,10);
  const dist=[0,0,0,0,0];let basic=0;const local=new Set();
  for(const q of deck){
   assert(meta[q.id]);dist[q.difficulty-1]++;
   if(q.theme==='ouv'&&q.difficulty<=2)basic++;
   if(!seen.has(meta[q.id].concept))local.add(meta[q.id].concept);
  }
  for(const c of local)seen.add(c);
  const adjust=s.course.difficultyAdjustment;
  for(let i=0;i<deck.length;i++)assert(api.record(s,deck[i],'correct',i,deck[i].answer,false,false));
  assert(api.finish(s));
  if(!review){
   results[choice].push({n,adjust,dist,basic,newConcepts:local.size,seen:seen.size,
    avg:dist.reduce((a,b,i)=>a+b*(i+1),0)/deck.length,ids:deck.map(q=>q.id)});
   assert(P.adjustDifficulty(s.course,choice));
  }
 }
}
console.log(JSON.stringify(results,null,2));
