'use strict';
// M7-F follow-up: exercise the exact public guided start, not the legacy two-argument API.
// The historical reference remains independent and retains its original thresholds.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
// The historical lab compares JSON strings at roundtrip; public coherence
// inserts orderReferenceIds last while the reader emits it before answers.
// Check every actual field (including all ordered arrays) without treating
// object-member insertion order as a change of stored evidence.
const labModule={exports:{}};
const labSource=fs.readFileSync(path.resolve(__dirname,'../quizz-durable-m6-lab.js'),'utf8');
const exportAnchor='JSON.stringify(restored.journal)!==JSON.stringify(state.journal)||JSON.stringify(restored.entries)!==JSON.stringify(state.entries)';
assert.equal(labSource.split(exportAnchor).length,2,'Exact roundtrip instrumentation anchor');
let roundtripChecks=[];
function sameExport(restored,state,s){
 const a=JSON.parse(JSON.stringify(state)),b=JSON.parse(JSON.stringify(restored));
 assert.deepEqual(b,a,'Actual state changed on export/import at S'+s);
 const reordered=a.journal.map((event,i)=>({session:event.session,before:Object.keys(event),after:Object.keys(b.journal[i])})).filter(x=>x.before.join('|')!==x.after.join('|'));
 roundtripChecks.push({session:s,reordered:reordered.length,example:reordered[0]??null});
 return true;
}
new Function('module','require','sameExport',labSource.replace(exportAnchor,'!sameExport(restored,state,s)'))(labModule,require,sameExport);
const LAB=labModule.exports;
const root=path.resolve(__dirname,'..'),prior='99f88cd62854b88309a070425b0051231aca1327';
const name=process.argv[2]||'intermediaire',seed=Number(process.argv[3]||47),horizon=Number(process.argv[4]||180);
const read=(p,ref)=>ref?cp.execFileSync('git',['show',ref+':'+p],{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}):fs.readFileSync(path.join(root,p),'utf8');
const parse=h=>JSON.parse(h.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const serial=x=>JSON.parse(JSON.stringify(x));
const roles=new Set(['objectif','transition','réinvestissement','transfert']);
function evaluate(ref){
 roundtripChecks=[];
 const html=read('quizz.html',ref),plan=JSON.parse(read('audits/programme-65-20261127/programme-normalise.json',ref)).sessions;
 const paths=[...html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g)].map(m=>m[1]).filter(p=>p!=='quizz-coherence-study-ui.js');
 let now=Date.UTC(2026,0,1);
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 const scope={Date:Clock};scope.window=scope;scope.self=scope;scope.globalThis=scope;vm.createContext(scope);
 for(const p of paths){
  let code=read(p,ref);
  if(p==='quizz-parcours.js'){
   const anchor='return {eligibility,adaptiveDiagnostics,createForTests:';
   assert.equal(code.split(anchor).length,2,'Exact eligibility instrumentation anchor');
   code=code.replace(anchor,'return {eligibilityBatch:(deck,state,exercises)=>{const e=evidence(state,exercises);return deck.map(q=>evaluate(q,state,e))},eligibility,adaptiveDiagnostics,createForTests:');
  }
  vm.runInContext(code,scope,{filename:p});
 }
 const fn=html.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/);
 assert(fn,'Public start options not found');
 vm.runInContext(fn[0],scope);
 const native=scope.QPJBParcours,ed=scope.QPJBEditorialS1,meta=scope.QPJBPrerequis,options=scope.coherenceOptions(),exercises=ed.prepare(parse(html),meta);
 assert.equal(exercises.length,3003);assert.equal(Object.keys(meta.byId).length,3003);
 const byId=new Map(exercises.map(q=>[q.id,q])),goals=[],first={},known=new Set();
 const api={...native,start(state,qs){
  const fresh=!state.active,s=state.completed+1;
  let candidates=[],eligible=[];
  if(fresh&&s<=65){
   candidates=[...new Set(plan[s-1].groups.filter(g=>roles.has(g.role)&&!/^report_S/.test(g.phase||'')).flatMap(g=>g.ids))].map(id=>byId.get(id)).filter(Boolean);
   const checks=native.eligibilityBatch(candidates,state,qs);
   eligible=candidates.filter((q,i)=>checks[i].eligible);
  }
  const deck=native.start(state,qs,options);
  if(fresh){
   if(s===1)assert.deepEqual(serial(deck.map(q=>q.id)),serial(ed.ids),'Actual public S1 V5');
   for(const q of deck){const c=meta.byId[q.id].concept;if(!known.has(c)){known.add(c);first[c]=s;}}
   if(s<=65){const goalIds=new Set(candidates.map(q=>q.id)),hit=deck.filter(q=>goalIds.has(q.id)).map(q=>q.id);
    goals.push({session:s,hit,eligible:eligible.length,eligibleConcepts:[...new Set(eligible.map(q=>meta.byId[q.id].concept))].sort(),blocked:candidates.length-eligible.length});
   }
  }
  return deck;
 }};
 const result=LAB.run({api,exercises,meta,name,seed,horizon,clock:ms=>{now=Date.UTC(2026,0,1)+ms;}});
 const summary=result.checkpoints.map(c=>({session:c.session,concepts:c.concepts,themes:c.themes,families:c.families,proof:c.proof,independent:c.independent,retention30:c.retention30,coreDebt:c.coreDebt,debt:c.debt,resumes:c.resumes,exports:c.exports,transferProof:c.transferProof}));
 const missingGoals=goals.filter(g=>!g.hit.length),unscheduled=[];
 for(const [concept,s] of Object.entries(first)){
  const planned=plan.findIndex(p=>p.groups.some(g=>roles.has(g.role)&&!/^report_S/.test(g.phase||'')&&g.ids.some(id=>meta.byId[id]?.concept===concept)))+1;
  if(planned&&s<planned)unscheduled.push({concept,first:s,planned});
 }
 return {summary,events:serial(result.events),violations:serial(result.violations),goals:serial(goals),first,missingGoals,unscheduled,roundtrips:serial(roundtripChecks)};
}
const runs={};
for(const [key,ref] of [['before',prior],['after',undefined]]){try{runs[key]=evaluate(ref)}catch(e){runs[key]={error:e.stack||String(e),roundtrips:roundtripChecks};}}
if(runs.before.error||runs.after.error){
 const errors={profile:name,seed,horizon,before:runs.before.error??null,after:runs.after.error??null,beforeRoundtrips:runs.before.roundtrips,afterRoundtrips:runs.after.roundtrips};
 fs.mkdirSync(path.join(root,'m7-public-output'),{recursive:true});fs.writeFileSync(path.join(root,'m7-public-output/report.json'),JSON.stringify(errors,null,2));
 console.error(JSON.stringify(errors,null,2));throw Error('Public trajectory failed (see both revisions above)');
}
const {before,after}=runs;
const invariant=JSON.stringify(before)===JSON.stringify(after);
const report={schema:'QPJB_M7_PUBLIC_LONGITUDINAL_V1',profile:name,seed,horizon,prior,invariant,summary:after.summary,violations:after.violations,first:after.first,missingGoals:after.missingGoals,earlyConcepts:after.unscheduled,allGoals:after.goals,roundtrips:after.roundtrips,limits:'Synthetic answers, not a measure of real student learning. Missing objectives with no eligible QCM remain explicit.'};
fs.mkdirSync(path.join(root,'m7-public-output'),{recursive:true});fs.writeFileSync(path.join(root,'m7-public-output/report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,allGoals:undefined},null,2));
// This is a separate regression test for editorial changes, not a replacement of historical alerts.
assert(invariant,'Public guided behaviour changed relative to pre-M7-F base');
assert.equal(after.violations.length,0,'Structural violations in the public guided journey');
assert.equal(after.missingGoals.filter(g=>g.eligible>0).length,0,'An eligible planned objective was omitted');
console.log('PASS M7 public V5 trajectory, historical editorial invariance, structural and eligible-objective checks');
