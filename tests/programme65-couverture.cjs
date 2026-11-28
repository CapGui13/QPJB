'use strict';
// Exact browser engine and options, with a deterministic clock; no human learning claim.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),html=read('quizz.html');
const plan=JSON.parse(read('audits/programme-65-20261127/programme-normalise.json')).sessions;
const embedded=JSON.parse(read('quizz-parcours.js').match(/const PROGRAMME65=(\[.*?\]);/s)[1]);
assert.deepEqual(embedded,plan.map(s=>({o:s.objective,g:s.groups.map(g=>[g.role,g.ids,g.phase||'']),r:s.reference})));
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
assert.equal(raw.length,3000);
const profiles=['parfait','moyen','fragile','irregulier','progressif','stayman'];
const added=['sa1.stayman.contre','chelem.splinter.variante','chelem.blackwood.suite','chelem.blackwood.dame_rois','michaels.defense'];
for(const profile of profiles){
 let now=Date.UTC(2026,10,28,12),day=0,rng=47;
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 const scope={Date:Clock};scope.window=scope;scope.self=scope;scope.globalThis=scope;vm.createContext(scope);
 for(const m of html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g))if(m[1]!=='quizz-coherence-study-ui.js')vm.runInContext(read(m[1]),scope,{filename:m[1]});
 vm.runInContext(html.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0],scope);
 const api=scope.QPJBParcours,ex=scope.QPJBEditorialS1.prepare(JSON.parse(JSON.stringify(raw)),scope.QPJBPrerequis),meta=scope.QPJBPrerequis.byId,options=scope.coherenceOptions();
 const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 let state=api.empty(),seen=new Set(),concepts=new Set(),correct=0;
 const exposure=new Map();
 // Reclassification affects selection only; a historical answer remains unchanged.
 const old=api.empty(),legacy=ex.find(q=>q.id==='SEF-L25-001');
 assert.equal(legacy.difficulty,3);
 assert.equal(raw.find(q=>q.id===legacy.id).difficulty,4);
 assert.equal(legacy.answer,raw.find(q=>q.id===legacy.id).answer);
 old.completed=30;old.active={ids:[legacy.id],index:0,answers:{0:{result:'correct',choice:legacy.answer,assisted:false,hadFreeError:false}},createdAt:30};
 old.journal=[{mode:'parcours',session:30,recordedAt:'2026-11-28T12:00:00.000Z',answers:[{id:legacy.id,result:'correct',choice:legacy.answer,assisted:false,hadFreeError:false,theme:legacy.theme,difficulty:4,family:legacy.caseFamily||legacy.id,micro:null,axis:null}]}];
 const restored=api.load(JSON.stringify(old));
 assert.equal(restored.journal[0].answers[0].difficulty,4);
 assert.equal(restored.journal[0].answers[0].result,'correct');
 assert.equal(api.start(restored,ex,options)[0].id,legacy.id);
 assert.equal(restored.active.answers[0].choice,legacy.answer);

 for(let s=1;s<=65;s++){
  if(s>1)day+=profile==='irregulier'&&s%5===0?8:1;
  now=Date.UTC(2026,10,28,12)+day*86400000;
  const deck=api.start(state,ex,options);
  assert.equal(deck.length,10,profile+' S'+s);assert.equal(new Set(deck.map(q=>q.id)).size,10);
  if(s>5)for(const q of deck)assert(api.eligibility(q,state,ex).eligible,profile+' S'+s+' '+q.id);
  for(let i=0;i<deck.length;i++){
   const q=deck[i],m=meta[q.id];let p=profile==='moyen'?.7:profile==='fragile'?.4:profile==='irregulier'?.85:profile==='progressif'?.4+.55*(s-1)/64:profile==='stayman'&&m.concept.includes('stayman')?0:1;
   const ok=p===1||rand()<p;correct+=Number(ok);seen.add(q.id);concepts.add(m.concept);
   assert(api.record(state,q,ok?'correct':'wrong',i,ok?q.answer:q.choices.find(a=>a!==q.answer),false,false,null));
  }
  for(const c of new Set(deck.map(q=>meta[q.id].concept))){if(!exposure.has(c))exposure.set(c,[]);exposure.get(c).push(s);}
  assert(api.finish(state,ex));assert(api.adjustDifficulty(state,'same'));state=api.load(JSON.stringify(state));
  if(profile==='parfait'&&s===27)assert(deck.some(q=>q.id==='SEF-L25-001')&&deck.some(q=>q.id==='SEF-L25-003'),'Stayman contre: contraste QPJB');
  if(profile==='parfait'&&s===63)assert(deck.some(q=>q.id==='SEF-V473-009')&&deck.some(q=>q.id==='SEF-V473-010'),'Michaels: deux cue-bids');
  if(profile==='parfait'&&s===52){
   const a=deck.filter(q=>meta[q.id].concept==='chelem.cles').map(q=>q.answer);
   assert(a.includes('5♥')&&a.includes('5♠'),'Blackwood contrast S52');
  }
 }
 assert.equal(state.completed,65);for(const c of added)assert(concepts.has(c),profile+' absent '+c);
 assert(concepts.size>=99,profile+' concepts');
 const gaps=[...exposure.values()].flatMap(v=>v.slice(1).map((s,i)=>s-v[i]));
 console.log(JSON.stringify({profile,correct,questions:650,distinct:seen.size,concepts:concepts.size,staymanContre:concepts.has('sa1.stayman.contre'),spacing:{max:Math.max(...gaps),over20:gaps.filter(g=>g>20).length,over14:gaps.filter(g=>g>14).length,once:[...exposure.values()].filter(v=>v.length===1).length}}));
}
