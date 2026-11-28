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
const root=path.resolve(__dirname,'..'),prior='e04d3de8a0bda2981dd47fcfb589029427db1baa';
const name=process.argv[2]||'intermediaire',seed=Number(process.argv[3]||47),horizon=Number(process.argv[4]||180);
const variant='supplemental';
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
 const byId=new Map(exercises.map(q=>[q.id,q])),goals=[],first={},known=new Set(),supplements=[],learning={},profile=LAB.profile(name);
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
 },finish(state,qs){
  const done=native.finish(state,qs);if(!done)return false;
  const session=state.completed,day=(now-Date.UTC(2026,0,1))/LAB.DAY;
  // Separate synthetic practice model. Main LAB responses remain paired and
  // are not changed by extra learning: no claim of causal human retention.
  for(const a of state.journal.at(-1).answers){
   const q=byId.get(a.id),c=meta.byId[a.id].concept;
   const next=LAB.update(profile,c,seed,learning[c],q,a,day);if(next)learning[c]=next;
  }
  if(ref||session<65||session>=horizon)return true;
  const strip=x=>{const y=serial(x);delete y.foundationRecalls;return y;};
  const before=strip(state),logBefore=serial(state.foundationRecalls||[]);
  const deck=native.startSupplemental604(state,qs);
  if(!deck.length){assert.deepEqual(strip(state),before);return true;}
  assert(deck.length>=4&&deck.length<=6);
  assert.equal(new Set(deck.map(q=>q.id)).size,deck.length);
  assert.equal(new Set(deck.map(q=>q.caseFamily||q.id)).size,deck.length);
  assert.equal(new Set(deck.map(q=>meta.byId[q.id].concept)).size,deck.length);
  assert(native.eligibilityBatch(deck,state,qs).every(x=>x.eligible),'Supplement eligibility');
  const recorded=[];
  for(let i=0;i<deck.length;i++){
   const q=deck[i],c=meta.byId[q.id].concept;
   const a=LAB.answer(profile,c,seed,learning[c],q,10000+session,day);
   assert(native.record(state,q,a.result,i,a.choice,a.assisted,a.hadFreeError),'Supplement record');
   recorded.push([q.id,a.result,a.assisted,a.hadFreeError]);
   const next=LAB.update(profile,c,seed,learning[c],q,a,day);if(next)learning[c]=next;
   if(i===1){
    const restored=native.load(JSON.stringify(state));
    assert.deepEqual(serial(restored.active),serial(state.active),'Resume supplementary active data');
    assert.deepEqual(serial(native.start(restored,qs).map(x=>x.id)),serial(deck.map(x=>x.id)),'Resume supplemental IDs');
   }
  }
  assert(native.finish(state,qs),'Supplement finish');
  assert.deepEqual(strip(state),before,'Supplement changed main state or proof');
  const log=serial(state.foundationRecalls);
  assert.equal(log.length,logBefore.length+1);
  assert.deepEqual(log.slice(0,-1),logBefore);
  assert.equal(log.at(-1).session,session+1);
  assert.deepEqual(log.at(-1).answers.map(a=>[a.id,a.result,a.assisted,a.hadFreeError]),recorded);
  assert.deepEqual(serial(native.startSupplemental604(state,qs)),[],'Duplicate supplemental event');
  const restored=native.importProgress(JSON.stringify(native.exportProgress(state,qs,{})));
  assert.deepEqual(serial(restored),serial(state),'Supplement export roundtrip');
  supplements.push({afterSession:session,answers:recorded});
  return true;
 }};
 const result=LAB.run({api,exercises,meta,name,seed,horizon,clock:ms=>{now=Date.UTC(2026,0,1)+ms;}});
 const summary=result.checkpoints.map(c=>({...c,selectionP50:undefined,selectionP95:undefined,stateChars:undefined,exportChars:undefined}));
 const core=['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base'];
 const last=new Map(),proof=new Map(),seenFamilies=new Map(),recall=Object.fromEntries(core.map(c=>[c,{overdue:0,neverAnswered:0,answered:0,autonomous:0,maxGap:0}]));
 let crossSessionNewProof=0,novelTransferOpportunities=0,novelTransferSuccesses=0,extraAttempts=0,extraAutonomous=0,extraTransfer=0;
 const actual=[];
 for(const ev of result.events){
  if(ev.s>=66)for(const c of core){
   if(!last.has(c)){recall[c].neverAnswered++;continue;}
   const gap=ev.s-last.get(c);
   if(gap>8)recall[c].overdue++;
   recall[c].maxGap=Math.max(recall[c].maxGap,gap);
  }
  const extra=supplements.find(x=>x.afterSession===ev.s)?.answers||[];
  for(const [id,res,assisted,hadFreeError,isExtra] of [...ev.answers.map(a=>[...a,false]),...extra.map(a=>[...a,true])]){
   const q=byId.get(id),c=meta.byId[id].concept,f=String(q.caseFamily||q.id),rows=proof.get(c)||new Map();
   const clean=LAB.independent({result:res,assisted,hadFreeError}),answered=res==='correct'||res==='wrong';
   const previousOther=[...rows].some(([fam,session])=>fam!==f&&session<ev.s);
   const novel=!(seenFamilies.get(c)||new Set()).has(f);
   if(isExtra){extraAttempts+=+answered;extraAutonomous+=+clean;extraTransfer+=+(clean&&novel&&previousOther);}
   if(ev.s>=66&&novel&&previousOther){novelTransferOpportunities++;if(clean)novelTransferSuccesses++;}
   if(clean&&!rows.has(f)&&previousOther&&ev.s>=66)crossSessionNewProof++;
   if(clean&&!rows.has(f))rows.set(f,ev.s);
   if(clean)proof.set(c,rows);
   if(answered){
    if(core.includes(c)){last.set(c,ev.s);if(ev.s>=66){recall[c].answered++;recall[c].autonomous+=+clean;}}
   }
   if(!seenFamilies.has(c))seenFamilies.set(c,new Set());
   seenFamilies.get(c).add(f);
  }
  if([65,153,180].includes(ev.s)||ev.s===horizon)actual.push({session:ev.s,recall:serial(recall),overdue:Object.values(recall).reduce((n,c)=>n+c.overdue,0),neverAnswered:Object.values(recall).reduce((n,c)=>n+c.neverAnswered,0),crossSessionNewProof,novelTransferOpportunities,novelTransferSuccesses,extraAttempts,extraAutonomous,extraTransfer});
 }
 const missingGoals=goals.filter(g=>!g.hit.length),unscheduled=[];
 for(const [concept,s] of Object.entries(first)){
  const planned=plan.findIndex(p=>p.groups.some(g=>roles.has(g.role)&&!/^report_S/.test(g.phase||'')&&g.ids.some(id=>meta.byId[id]?.concept===concept)))+1;
  if(planned&&s<planned)unscheduled.push({concept,first:s,planned});
 }
 return {summary,events:serial(result.events),violations:serial(result.violations),goals:serial(goals),first,missingGoals,unscheduled,roundtrips:serial(roundtripChecks),actual,supplements,lab:{profile:result.profile,seed:result.seed,model:result.model,parameters:result.parameters,horizon:result.horizon,checkpoints:summary}};
}
const runs={};
for(const [key,ref] of [['before',prior],['after',undefined]]){try{runs[key]=evaluate(ref)}catch(e){runs[key]={error:e.stack||String(e),roundtrips:roundtripChecks};}}
if(runs.before.error||runs.after.error){
 const errors={profile:name,seed,horizon,before:runs.before.error??null,after:runs.after.error??null,beforeRoundtrips:runs.before.roundtrips,afterRoundtrips:runs.after.roundtrips};
 fs.mkdirSync(path.join(root,'m7-public-output'),{recursive:true});fs.writeFileSync(path.join(root,'m7-public-output/report.json'),JSON.stringify(errors,null,2));
 console.error(JSON.stringify(errors,null,2));throw Error('Public trajectory failed (see both revisions above)');
}
const {before,after}=runs;
const sameMain=JSON.stringify(before.events)===JSON.stringify(after.events)&&JSON.stringify(before.goals)===JSON.stringify(after.goals)&&JSON.stringify(before.summary)===JSON.stringify(after.summary);
const pairedActual=before.actual.map((a,i)=>{const b=after.actual[i];assert.equal(a.session,b.session);return {session:a.session,before:a,after:b,delta:{overdue:b.overdue-a.overdue,neverAnswered:b.neverAnswered-a.neverAnswered,crossSessionNewProof:b.crossSessionNewProof-a.crossSessionNewProof,novelTransferOpportunities:b.novelTransferOpportunities-a.novelTransferOpportunities,novelTransferSuccesses:b.novelTransferSuccesses-a.novelTransferSuccesses}};});
const report={schema:'QPJB_ADAPTIVE_604_SUPPLEMENT_V4',variant,profile:name,seed,horizon,prior,sameMain,pairedActual,supplements:after.supplements,violations:after.violations,missingGoals:after.missingGoals,earlyConcepts:after.unscheduled,roundtrips:after.roundtrips,limits:'Assumes optional exercises accepted; synthetic extra answers; main learning model deliberately unaffected; no causal human-learning claim.'};
fs.mkdirSync(path.join(root,'m7-public-output'),{recursive:true});fs.writeFileSync(path.join(root,'m7-public-output/report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({profile:name,seed,sameMain,extraSessions:after.supplements.length,actual:pairedActual.map(x=>({session:x.session,delta:x.delta,attempts:x.after.extraAttempts,autonomous:x.after.extraAutonomous,transfer:x.after.extraTransfer})),violations:after.violations},null,2));
assert(sameMain,'Main journey changed (IDs, answers, metrics or goals)');
assert.equal(before.violations.length,0);
assert.equal(after.violations.length,0);
assert.equal(after.missingGoals.filter(g=>g.eligible>0).length,0);
assert.equal(after.unscheduled.length,0);
assert(after.supplements.every((e,i,a)=>e.afterSession>=65&&(!i||e.afterSession-a[i-1].afterSession>=5)),'Supplement cadence');
const final=pairedActual.at(-1);
assert(final.delta.overdue<=0,'Recall debt worsened');
assert(final.delta.neverAnswered<=0,'Never-answered debt worsened');
assert(final.delta.crossSessionNewProof>=0,'Combined cross-session proofs worsened');
console.log('PASS isolated supplemental exercise, main exact invariance, and non-regression');
