'use strict';
// Research only. No production module, saved state or catalogue is changed.
// Compare exact production browser engine with a temporary VM-only score bonus.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),html=read('quizz.html'),raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const engine=read('quizz-parcours.js'),anchor="      if(category==='maintenance'&&due(q)&&!bad(q))value+=40;";
assert.equal(engine.split(anchor).length,2);
assert.equal(raw.length,3000);
const profiles=['parfait','moyen','fragile','irregulier','progressif','stayman'];
const variants={base:'',freeStrong:"profile==='strong'",freeMiddle:"profile!=='weak'",lateStrong:"profile==='strong'&&e.seen.size>=99"};
function run(profile,seed,variant){
 let rng=seed,now=Date.UTC(2026,10,28,12),day=0;
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 const scope={Date:Clock};scope.window=scope;scope.self=scope;scope.globalThis=scope;vm.createContext(scope);
 const swapAnchor="      const q=durableSelection&&!explicitRecall&&!priority&&!forcedReason",localAnchor="    const atomicSlots=[];";
 const swap=`      // Experimental VM-only guarded swap, after existing ranks and composition.
      if(s>=26&&s<65&&(${variants[variant]})&&!priority&&!forcedReason&&!m1Choice&&!m4Choice&&!spacingChanged&&category==='maintenance'&&ranked.length>1){
        const old=ranked[0],om=mOf(old.q),core=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
        const proofSessions=q=>new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size;
        // Never displace a planned, unseen, due, fragile, foundational or overdue concept.
        if(classify(old.q)==='maintenance'&&fresh(old.q)&&novelFamily(old.q)&&!bad(old.q)&&!due(old.q)&&!core.has(om.concept)&&!currentIds.has(old.q.id)&&!e.weakConcept[om.concept]&&proofSessions(old.q)>=2&&oldConcept(old.q)<=8){
          const idx=ranked.findIndex((v,i)=>{const m=mOf(v.q);return i>0&&old.v-v.v<=48&&old.v>=v.v&&v.q.theme===old.q.theme&&v.q.difficulty===old.q.difficulty&&m.stage===om.stage&&m.concept!==om.concept&&openingPass(v.q)===openingPass(old.q)&&classify(v.q)==='maintenance'&&fresh(v.q)&&novelFamily(v.q)&&!bad(v.q)&&!e.weakConcept[m.concept]&&!concepts[m.concept]&&oldConcept(v.q)>=9&&proofSessions(v.q)===1;});
          if(idx>0){ranked.unshift(...ranked.splice(idx,1));spacingChanged=true;}
        }
      }
`;
 const injected=engine.replace(localAnchor,localAnchor+'\n    let spacingChanged=false;').replace(swapAnchor,swap+swapAnchor);
 for(const m of html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g))if(m[1]!=='quizz-coherence-study-ui.js'){
  const code=m[1]==='quizz-parcours.js'&&variant!=='base'?injected:read(m[1]);
  vm.runInContext(code,scope,{filename:m[1]});
 }
 vm.runInContext(html.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0],scope);
 const api=scope.QPJBParcours,ex=scope.QPJBEditorialS1.prepare(JSON.parse(JSON.stringify(raw)),scope.QPJBPrerequis),meta=scope.QPJBPrerequis.byId,options=scope.coherenceOptions();
 const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 let state=api.empty(),seen=new Set(),exposure=new Map(),cleanExposure=new Map(),correct=0,decks=[],events=[],errors=0;
 for(let s=1;s<=65;s++){
  if(s>1)day+=profile==='irregulier'&&s%5===0?8:1;now=Date.UTC(2026,10,28,12)+day*86400000;
  const deck=api.start(state,ex,options);assert.equal(deck.length,10,profile+' S'+s);assert.equal(new Set(deck.map(q=>q.id)).size,10);
  if(s>5)for(const q of deck)assert(api.eligibility(q,state,ex).eligible,profile+' S'+s+' '+q.id);
  decks.push(Array.from(deck,q=>q.id));
  const concepts=new Set(deck.map(q=>meta[q.id].concept)),clean=new Set();
  for(const c of concepts){if(!exposure.has(c))exposure.set(c,[]);exposure.get(c).push({session:s,day});}
  for(let i=0;i<deck.length;i++){
   const q=deck[i],m=meta[q.id];let p=profile==='moyen'?.7:profile==='fragile'?.4:profile==='irregulier'?.85:profile==='progressif'?.4+.55*(s-1)/64:profile==='stayman'&&m.concept.includes('stayman')?0:1;
   const ok=p===1||rand()<p;correct+=Number(ok);errors+=Number(!ok);seen.add(q.id);if(ok)clean.add(m.concept);
   events.push({s,id:q.id,concept:m.concept,family:q.caseFamily||q.id,correct:ok,reason:state.active.selection?.[i]?.reason});
   assert(api.record(state,q,ok?'correct':'wrong',i,ok?q.answer:q.choices.find(a=>a!==q.answer),false,false,null));
  }
  for(const c of clean){if(!cleanExposure.has(c))cleanExposure.set(c,[]);cleanExposure.get(c).push(s);}
  assert(api.finish(state,ex));assert(api.adjustDifficulty(state,'same'));state=api.load(JSON.stringify(state));
 }
 assert.equal(state.completed,65);
 const gaps=[...exposure.values()].flatMap(v=>v.slice(1).map((s,i)=>s.session-v[i].session)),days=[...exposure.values()].flatMap(v=>v.slice(1).map((s,i)=>s.day-v[i].day));
 const once=[...exposure].filter(([c,v])=>v.length===1),contrast={stayman:decks[26].includes('SEF-L25-001')&&decks[26].includes('SEF-L25-003'),cue:decks[62].includes('SEF-V473-009')&&decks[62].includes('SEF-V473-010')};
 return {profile,seed,variant,concepts:[...exposure.keys()].sort(),decks,events,contrast,metrics:{correct,errors,distinct:seen.size,once:once.length,onceEarly:once.filter(([c,v])=>v[0].session<=53).length,maxGap:Math.max(...gaps),over20:gaps.filter(g=>g>20).length,over14:gaps.filter(g=>g>14).length,maxDays:Math.max(...days),over20Days:days.filter(g=>g>20).length,independentTwice:[...cleanExposure.values()].filter(v=>v.length>=2).length,uniqueClean:cleanExposure.size,remediation:events.filter(e=>e.reason==='rappel_erreur_aide').length},exposure:Object.fromEntries(exposure)};
}
const profile=process.argv[2]||'parfait',seed=Number(process.argv[3]||47);assert(profiles.includes(profile));assert(Number.isInteger(seed)&&seed>=0);
const base=run(profile,seed,'base'),rows=[];
for(const variant of ['freeStrong','freeMiddle','lateStrong']){
 const r=run(profile,seed,variant);
 for(let i=0;i<26;i++)assert.deepEqual(r.decks[i],base.decks[i],profile+' '+seed+' '+variant+' S'+(i+1)+' must remain exact');
 const missing=base.concepts.filter(c=>!r.concepts.includes(c));
 const delta=Object.fromEntries(Object.keys(base.metrics).map(k=>[k,r.metrics[k]-base.metrics[k]]));
 const warnings=[];
 if(missing.length)warnings.push('coverage');
 if(base.contrast.stayman&&!r.contrast.stayman||base.contrast.cue&&!r.contrast.cue)warnings.push('contrast');
 for(const k of ['maxGap','over20','over14','once','onceEarly','maxDays','over20Days'])if(delta[k]>0)warnings.push(k);
 for(const k of ['independentTwice','uniqueClean','distinct','remediation'])if(delta[k]<0)warnings.push(k);
 rows.push({variant,missing,delta,warnings,result:r});console.log(JSON.stringify({profile,seed,variant,coverage:r.concepts.length,metrics:r.metrics,delta,warnings}));
}
fs.mkdirSync('spacing-output',{recursive:true});fs.writeFileSync('spacing-output/'+profile+'-'+seed+'.json',JSON.stringify({baseline:base,candidates:rows,note:'Synthetic success probabilities, not evidence of human retention. Warnings are retained; no candidate approved or activated.'},null,2));
