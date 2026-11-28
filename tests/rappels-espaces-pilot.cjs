'use strict';
// Research: independent optional practice, NEVER writes production state or unlocks concepts.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),html=read('quizz.html');
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const profile=process.argv[2]||'parfait',seed=Number(process.argv[3]||47);
assert(['parfait','moyen','fragile','irregulier','progressif','stayman'].includes(profile));assert(Number.isInteger(seed));
let now=Date.UTC(2026,10,28,12),day=0,rng=seed;
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
const scope={Date:Clock};scope.window=scope;scope.self=scope;scope.globalThis=scope;vm.createContext(scope);
for(const m of html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g))if(m[1]!=='quizz-coherence-study-ui.js')vm.runInContext(read(m[1]),scope,{filename:m[1]});
vm.runInContext(html.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0],scope);
const api=scope.QPJBParcours,ex=scope.QPJBEditorialS1.prepare(JSON.parse(JSON.stringify(raw)),scope.QPJBPrerequis),meta=scope.QPJBPrerequis.byId,options=scope.coherenceOptions(),byId=new Map(ex.map(q=>[q.id,q]));
const fam=q=>q.caseFamily||q.id,concept=q=>meta[q.id].concept;
const probability=(s,c)=>profile==='moyen'?.7:profile==='fragile'?.4:profile==='irregulier'?.85:profile==='progressif'?.4+.55*(s-1)/64:profile==='stayman'&&c.includes('stayman')?0:1;
const variants=[{name:'short10',cadence:10,limit:4,min:2,seed:seed^0x4422,events:[]}];
const pilot=require('../audits/rappels-espaces-20261128/optional-recall-pilot.js'),revision='PR608-P4';
let save=pilot.empty(revision),resumes=0;
assert.throws(()=>pilot.load(JSON.stringify(save),'other-revision'));
assert.throws(()=>pilot.load('{"schema":"bad"}',revision));
const guided=[],decks=[],byConcept=new Map();
for(const q of ex){const c=concept(q);if(!byConcept.has(c))byConcept.set(c,[]);byConcept.get(c).push(q);}
const clean=a=>a.correct&&!a.assisted&&!a.hadFreeError;
function proposals(state,v,s){
 const before=JSON.stringify(state),observed=new Map(),normal=new Map(),usedIds=new Set(),usedFamilies=new Set();
 for(const a of [...guided,...v.events]){const c=a.concept;if(!observed.has(c))observed.set(c,[]);observed.get(c).push(a);usedIds.add(a.id);usedFamilies.add(a.family);}
 for(const a of guided){if(!normal.has(a.concept))normal.set(a.concept,[]);normal.get(a.concept).push(a);}
 const diag=new Map(api.adaptiveDiagnostics(state,ex).map(d=>[d.concept,d]));
 const targets=[];
 for(const [c,arr] of observed){
  const g=normal.get(c)||[],proof=g.filter(clean),latest=g[g.length-1],last=Math.max(...arr.map(x=>x.session));
  const sessions=new Set(arr.map(x=>x.session));
  // No future notion, no escalation, no competition with native remediation.
  // Last optional failure also defers a concept to avoid repeatedly drilling it.
  const lastOptional=v.events.filter(a=>a.concept===c).at(-1);
  if(!proof.length||!latest||!clean(latest)||diag.get(c)?.fragile||s-last<5||lastOptional&&!clean(lastOptional)&&lastOptional.session>=latest.session)continue;
  targets.push({c,age:s-last,once:sessions.size===1,maxDifficulty:Math.min(diag.get(c)?.target??1,Math.max(...proof.map(a=>a.difficulty)))});
 }
 targets.sort((a,b)=>Number(b.once)-Number(a.once)||b.age-a.age||a.c.localeCompare(b.c));
 const cards=[],families=new Set();
 for(const t of targets){
  if(cards.length>=v.limit)break;
  const pool=(byConcept.get(t.c)||[]).filter(q=>q.difficulty<=t.maxDifficulty&&!families.has(fam(q))&&(!q.id.startsWith('SEF-EDITORIAL-')||usedIds.has(q.id)));
  pool.sort((a,b)=>Number(usedFamilies.has(fam(a)))-Number(usedFamilies.has(fam(b)))||Number(usedIds.has(a.id))-Number(usedIds.has(b.id))||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
  const q=pool.find(q=>api.eligibility(q,state,ex).eligible);
  if(q){cards.push(q);families.add(fam(q));assert(normal.has(concept(q)));assert(q.difficulty<=t.maxDifficulty);}
 }
 assert.equal(JSON.stringify(state),before,'Optional planner changed the guided state');
 return cards.length>=v.min?cards:[];
}
function answer(q,s,correct){return {session:s,day,id:q.id,concept:concept(q),family:fam(q),difficulty:q.difficulty,correct,assisted:false,hadFreeError:false};}
let state=api.empty();
for(let s=1;s<=65;s++){
 if(s>1)day+=profile==='irregulier'&&s%5===0?8:1;now=Date.UTC(2026,10,28,12)+day*86400000;
 const deck=api.start(state,ex,options);assert.equal(deck.length,10);assert.equal(new Set(deck.map(q=>q.id)).size,10);if(s>5)for(const q of deck)assert(api.eligibility(q,state,ex).eligible);
 decks.push(Array.from(deck,q=>q.id));
 for(let i=0;i<deck.length;i++){const q=deck[i],p=probability(s,concept(q));if(p!==1)rng=(Math.imul(rng,1664525)+1013904223)>>>0;const ok=p===1||rng/4294967296<p;guided.push(answer(q,s,ok));assert(api.record(state,q,ok?'correct':'wrong',i,ok?q.answer:q.choices.find(a=>a!==q.answer),false,false,null));}
 assert(api.finish(state,ex));assert(api.adjustDifficulty(state,'same'));state=api.load(JSON.stringify(state));
 const before=JSON.stringify(state);
 if(s>=10&&s<65)for(const v of variants)if(s%v.cadence===0){
  const oracle=proposals(state,v,s);
  assert.deepEqual(pilot.plan(state,save,ex,meta,api),Array.from(oracle,q=>q.id),profile+' S'+s+' reference plan');
  const decline=pilot.load(JSON.stringify(save),revision);
  assert(pilot.decline(state,decline));assert.equal(pilot.begin(state,decline,ex,meta,api).length,0);
  const cards=pilot.begin(state,save,ex,meta,api);
  if(!cards.length)continue;
  assert.equal(pilot.finish(state,save),false);
  assert.equal(pilot.record(state,save,ex,1,cards[1].answer),false);
  const abandoned=pilot.load(JSON.stringify(save),revision);
  assert(pilot.abandon(abandoned));assert.equal(pilot.begin(state,abandoned,ex,meta,api).length,0);
  for(let i=0;i<cards.length;i++){
   const q=cards[i],p=probability(s,concept(q));if(p!==1)v.seed=(Math.imul(v.seed,1664525)+1013904223)>>>0;
   const ok=p===1||v.seed/4294967296<p,choice=ok?q.answer:q.choices.find(x=>x!==q.answer);
   assert(pilot.record(state,save,ex,i,choice));
   assert(!pilot.record(state,save,ex,i,choice));
   v.events.push(answer(q,s,ok));
   save=pilot.load(JSON.stringify(save),revision);
   assert.deepEqual(Array.from(pilot.resume(state,save,ex),q=>q.id),Array.from(cards,q=>q.id));resumes++;
  }
  assert(pilot.finish(state,save));assert(!pilot.finish(state,save));assert.equal(pilot.begin(state,save,ex,meta,api).length,0);
  save=pilot.load(JSON.stringify(save),revision);
 }
 assert.equal(JSON.stringify(state),before);assert.equal(state.completed,s);
}
assert.equal(guided.length,650);
const baseJournal=state.journal.filter(x=>x.mode==='parcours').flatMap(x=>x.answers.map(a=>a.id));
assert.equal(JSON.stringify(baseJournal),JSON.stringify(guided.map(a=>a.id)));
function metrics(events){
 const map=new Map();
 for(const a of events){if(!map.has(a.concept))map.set(a.concept,[]);map.get(a.concept).push(a);}
 const sessions=[...map.values()].map(a=>[...new Set(a.map(x=>x.session))].sort((a,b)=>a-b));
 const gaps=sessions.flatMap(a=>a.slice(1).map((s,i)=>s-a[i]));
 return {concepts:map.size,once:sessions.filter(a=>a.length===1).length,onceEarly:sessions.filter(a=>a.length===1&&a[0]<=53).length,maxGap:Math.max(0,...gaps),over20:gaps.filter(g=>g>20).length,over14:gaps.filter(g=>g>14).length,staleAt65:sessions.filter(a=>65-a.at(-1)>14).length,independentTwice:[...map.values()].filter(a=>new Set(a.filter(clean).map(x=>x.session)).size>=2).length};
}
const base=metrics(guided);
const rows=variants.map(v=>{const m=metrics([...guided,...v.events]);assert.equal(m.concepts,base.concepts);assert(m.once<=base.once);return {name:v.name,cadence:v.cadence,limit:v.limit,extra:v.events.length,extraSessions:new Set(v.events.map(a=>a.session)).size,extraCorrect:v.events.filter(clean).length,metrics:m,delta:Object.fromEntries(Object.keys(m).map(k=>[k,m[k]-base[k]])),events:v.events};});
const out={profile,seed,base,guided,decks,rows,note:'Optional practice is an experimental independent log; no promotion, no new evidence in the guided motor. Synthetic answers do not measure human memory.'};
fs.mkdirSync('optional-output',{recursive:true});fs.writeFileSync('optional-output/'+profile+'-'+seed+'.json',JSON.stringify(out,null,2));
console.log(JSON.stringify({profile,seed,base,resumes,optionalSessions:save.history.length,rows:rows.map(({events,...r})=>r)}));
