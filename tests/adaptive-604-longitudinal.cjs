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
const variant=process.argv[5]||'core-transfer';assert(['core','core-transfer'].includes(variant));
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
 const byId=new Map(exercises.map(q=>[q.id,q])),goals=[],first={},known=new Set(),decisions=[],opportunities=[];
 const api={...native,start(state,qs){
  const fresh=!state.active,s=state.completed+1;
  let candidates=[],eligible=[];
  if(fresh&&s<=65){
   candidates=[...new Set(plan[s-1].groups.filter(g=>roles.has(g.role)&&!/^report_S/.test(g.phase||'')).flatMap(g=>g.ids))].map(id=>byId.get(id)).filter(Boolean);
   const checks=native.eligibilityBatch(candidates,state,qs);
   eligible=candidates.filter((q,i)=>checks[i].eligible);
  }
  const deck=native.start(state,qs,ref?options:{...options,adaptive604:variant,observe:d=>{if(d.adaptive604)decisions.push(serial(d));if(d.adaptive604Opportunity)opportunities.push(serial(d));}});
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
 const summary=result.checkpoints.map(c=>({...c,selectionP50:undefined,selectionP95:undefined}));
 const core=['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base'];
 const last=new Map(),proof=new Map(),seenFamilies=new Map(),recall=Object.fromEntries(core.map(c=>[c,{overdue:0,neverAnswered:0,answered:0,autonomous:0,maxGap:0}]));
 let crossSessionNewProof=0,novelTransferOpportunities=0,novelTransferSuccesses=0;
 const actual=[];
 for(const ev of result.events){
  if(ev.s>=66)for(const c of core){
   if(!last.has(c)){recall[c].neverAnswered++;continue;}
   const gap=ev.s-last.get(c);
   if(gap>8)recall[c].overdue++;
   recall[c].maxGap=Math.max(recall[c].maxGap,gap);
  }
  for(const [id,res,assisted,hadFreeError] of ev.answers){
   const q=byId.get(id),c=meta.byId[id].concept,f=String(q.caseFamily||q.id),rows=proof.get(c)||new Map();
   const clean=LAB.independent({result:res,assisted,hadFreeError}),answered=res==='correct'||res==='wrong';
   const previousOther=[...rows].some(([fam,session])=>fam!==f&&session<ev.s);
   const novel=!(seenFamilies.get(c)||new Set()).has(f);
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
  if([65,153,180].includes(ev.s)||ev.s===horizon)actual.push({session:ev.s,recall:serial(recall),overdue:Object.values(recall).reduce((n,c)=>n+c.overdue,0),neverAnswered:Object.values(recall).reduce((n,c)=>n+c.neverAnswered,0),crossSessionNewProof,novelTransferOpportunities,novelTransferSuccesses});
 }
 const missingGoals=goals.filter(g=>!g.hit.length),unscheduled=[];
 for(const [concept,s] of Object.entries(first)){
  const planned=plan.findIndex(p=>p.groups.some(g=>roles.has(g.role)&&!/^report_S/.test(g.phase||'')&&g.ids.some(id=>meta.byId[id]?.concept===concept)))+1;
  if(planned&&s<planned)unscheduled.push({concept,first:s,planned});
 }
 return {summary,events:serial(result.events),violations:serial(result.violations),goals:serial(goals),first,missingGoals,unscheduled,roundtrips:serial(roundtripChecks),actual,decisions,opportunities,lab:{profile:result.profile,seed:result.seed,model:result.model,parameters:result.parameters,horizon:result.horizon,checkpoints:summary}};
}
const runs={};
for(const [key,ref] of [['before',prior],['after',undefined]]){try{runs[key]=evaluate(ref)}catch(e){runs[key]={error:e.stack||String(e),roundtrips:roundtripChecks};}}
if(runs.before.error||runs.after.error){
 const errors={profile:name,seed,horizon,before:runs.before.error??null,after:runs.after.error??null,beforeRoundtrips:runs.before.roundtrips,afterRoundtrips:runs.after.roundtrips};
 fs.mkdirSync(path.join(root,'m7-public-output'),{recursive:true});fs.writeFileSync(path.join(root,'m7-public-output/report.json'),JSON.stringify(errors,null,2));
 console.error(JSON.stringify(errors,null,2));throw Error('Public trajectory failed (see both revisions above)');
}
const {before,after}=runs;
const sameUntil65=JSON.stringify(before.events.filter(x=>x.s<=65))===JSON.stringify(after.events.filter(x=>x.s<=65))&&JSON.stringify(before.goals)===JSON.stringify(after.goals);
const compare=LAB.compare(before.lab,after.lab);
const pairedActual=before.actual.map((a,i)=>{const b=after.actual[i];assert.equal(a.session,b.session);return {session:a.session,before:a,after:b,delta:{overdue:b.overdue-a.overdue,neverAnswered:b.neverAnswered-a.neverAnswered,crossSessionNewProof:b.crossSessionNewProof-a.crossSessionNewProof,novelTransferOpportunities:b.novelTransferOpportunities-a.novelTransferOpportunities,novelTransferSuccesses:b.novelTransferSuccesses-a.novelTransferSuccesses}};});
const opportunityTotals=after.opportunities.reduce((acc,d)=>{for(const [k,v] of Object.entries(d.adaptive604Opportunity))acc[k]=(acc[k]||0)+Number(v);return acc;},{});
const report={schema:'QPJB_ADAPTIVE_604_V3',variant,profile:name,seed,horizon,prior,sameUntil65,compare,pairedActual,decisions:after.decisions,opportunities:after.opportunities,opportunityTotals,before:before.summary,after:after.summary,violations:after.violations,missingGoals:after.missingGoals,earlyConcepts:after.unscheduled,roundtrips:after.roundtrips,limits:'Synthetic answers, not measured learning; historical comparison remains independent and unchanged.'};
fs.mkdirSync(path.join(root,'m7-public-output'),{recursive:true});fs.writeFileSync(path.join(root,'m7-public-output/report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({variant,profile:name,seed,sameUntil65,compare,actual:pairedActual.map(x=>({session:x.session,delta:x.delta})),decisions:after.decisions.length,opportunityTotals,violations:after.violations},null,2));
assert(sameUntil65,'S1–65 changed');
assert.equal(before.violations.length,0,'Baseline structural violation');
assert.equal(after.violations.length,0,'Candidate structural violation');
assert.equal(after.missingGoals.filter(g=>g.eligible>0).length,0,'Eligible planned objective omitted');
assert.equal(after.unscheduled.length,0,'Premature introduction');
// V2 deliberately abstains where the native deck has no safe donor. An
// unchanged trajectory is acceptable per profile, but not a global benefit.
if(!after.decisions.length)assert.deepEqual(after.events,before.events,'No reported intervention but trajectory changed');
for(const d of after.decisions){
 const deck=after.events.find(ev=>ev.s===d.session);
 assert(deck&&deck.ids.includes(d.actualId)&&!deck.ids.includes(d.oldId),'Reported replacement not in actual native deck');
 assert(d.oldId&&d.actualId!==d.oldId,'Invalid replacement');
 assert.equal(d.nativeIds.length,10,'Native deck length');
 assert.equal(new Set(d.nativeIds).size,10,'Native deck IDs');
 assert(d.donorIndex>=d.fillStart&&d.nativeIds[d.donorIndex]===d.oldId,'Protected slot replaced');
 assert.deepEqual(deck.ids.filter(id=>!d.nativeIds.includes(id)),[d.actualId],'More than one actual insertion');
 assert.deepEqual(d.nativeIds.filter(id=>!deck.ids.includes(id)),[d.oldId],'More than one actual removal');
}
assert(after.decisions.every(d=>d.session>=66),'Early experiment decision');
assert.equal(opportunityTotals.swapped||0,after.decisions.length,'Opportunity telemetry and actual swaps disagree');
assert.equal(new Set(after.decisions.map(d=>d.session)).size,after.decisions.length,'More than one intervention per session');
const final=pairedActual.at(-1),last=compare.at(-1);
assert(final.delta.overdue<=0,'Answered-core debt worsened');
assert(final.delta.neverAnswered<=0,'Never-answered core debt worsened');
assert(final.delta.crossSessionNewProof>=0,'Autonomous cross-session new-family proofs worsened');
assert.equal(last.review.length,0,'Existing comparative thresholds flagged candidate: '+last.review.join(', '));
console.log('PASS candidate structural and individual non-regression gates; aggregate improvement must still be verified');
