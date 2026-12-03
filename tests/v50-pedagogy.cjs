'use strict';
// Candidate V50: paired identical-history checks with the pinned V49 trajectory.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [file,refFile]=process.argv.slice(2),reference=JSON.parse(fs.readFileSync(refFile,'utf8'));
const html=fs.readFileSync(file,'utf8'),blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const data=blocks.find(m=>/id="training-data"/.test(m[1])),ui=blocks.find(m=>m[2].includes('function coherenceOptions()'));
assert(data&&ui);const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of blocks)if(m!==data&&m!==ui)vm.runInContext(m[2],ctx);
const opts=vm.runInContext('('+ui[2].match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0]+')()',ctx);
const meta=ctx.QPJBPrerequis.byId,P=ctx.QPJBParcours,R=ctx.QPJBRevisionsV17;
const cards=R.prepare(ctx.QPJBEditorialS1.prepare(JSON.parse(data[2]).exercises,ctx.QPJBPrerequis),meta),byId=new Map(cards.map(q=>[q.id,q]));
const baseOpts={...opts,v50Curriculum:false,v50Spacing:false},metadataOpts={...baseOpts,v50Curriculum:true},candidateOpts={...metadataOpts,v50Spacing:true};
const base=R.create(P,cards,meta,baseOpts),curr=R.create(P,cards,meta,metadataOpts),candidate=R.create(P,cards,meta,candidateOpts);
const eq=(a,b,msg)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),msg);
const ids=d=>d.map(q=>q.id),sorted=d=>ids(d).sort();
assert.equal(reference.seed,11);assert.equal(reference.limit,65);assert.equal(reference.mode,'candidate');
for(const [id,n,role] of [['SEF-042-2',11,'recherche_majeure_sans_5_4'],['SEF-Q400-A-064',11,'recherche_majeure_sans_5_4'],['SEF-Q26-M2-006',14,'texas_mineur_fort'],['SEF-V424-003',20,'bicolore_cher_apres_2_sur_1'],['V2-M5-038',49,'rappel_michaels']])assert.equal(P.v50TeachingRole(byId.get(id),n),role);
let state=base.empty(),rows=[],checks=0;
for(const expected of reference.rows){
 const before=JSON.stringify(state),s=state.course.completed,n=s+1;
 const old=base.load(before),middle=curr.load(before),next=candidate.load(before);
 const od=base.start(old),md=curr.start(middle),nd=candidate.start(next),review=!!old.reviewActive;
 assert.equal(review,expected.review);assert.equal(n,expected.n);eq(ids(od),expected.questions.map(q=>q.id),'pinned V49 replay '+n);
 assert.equal(!!next.reviewActive,review);assert.equal(nd.length,10);eq(sorted(md),sorted(nd),'spacing changed composition C'+n);
 if(review||n<=3)eq(ids(nd),ids(od),'protected order C'+n);
 if(!review){
  const a=P.v50SpacingMetrics(md),b=P.v50SpacingMetrics(nd);
  for(const k of Object.keys(a))assert(b[k]<=a[k],'spacing regression C'+n+' '+k);
  const oldSet=new Set(ids(od)),newSet=new Set(ids(nd)),removed=ids(od).filter(id=>!newSet.has(id)),added=ids(nd).filter(id=>!oldSet.has(id));
  const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39','contraste_v48']);
  for(const x of old.course.active.selection)if(protectedReasons.has(x.reason))assert(newSet.has(x.id),'lost explicit recall C'+n);
  for(const id of added)assert(P.eligibility(byId.get(id),old.course,cards).eligible,'native gate C'+n+' '+id);
  if(removed.length){
   for(const g of P.v47DeferredGroups(state.course,cards,baseOpts))if(g.ids.some(id=>oldSet.has(id)))assert(g.ids.some(id=>newSet.has(id)),'lost deferred group C'+n);
   const prior=P.v47CoverageReceipt(state.course,cards,od,baseOpts),after=P.v47CoverageReceipt(state.course,cards,nd,baseOpts);
   for(let i=0;i<prior.length;i++){
    if(n===49&&prior[i].ids.length===1&&prior[i].ids[0]==='V2-M5-038')continue;
    if(prior[i].exact.length)assert(after[i].exact.length,'lost historical group C'+n);
    if(prior[i].equivalent.length)assert(after[i].equivalent.length,'lost historical decision C'+n);
   }
  }
  const receipt=[11,14,20,49].includes(n)?P.v47CoverageReceipt(state.course,cards,nd,candidateOpts):null;
  if(n===11)assert(receipt.some(g=>g.role==='transition'&&g.ids.includes('SEF-Q400-A-064'))&&!receipt[0].ids.includes('SEF-Q400-A-064'));
  if(n===14)assert(receipt.some(g=>g.ids.includes('SEF-Q26-M2-006')));
  if(n===20)assert(receipt.some(g=>g.ids.includes('SEF-V424-003')));
  if(n===49)assert(!receipt.some(g=>g.ids.includes('V2-M5-038')));
  rows.push({course:n,removed,added,oldIds:ids(od),metadataIds:ids(md),ids:ids(nd),before:a,after:b,receipt});
 }
 // Continue the pinned history with its exact per-card results; separately
 // exercise the candidate save/reload after three answers.
 for(let i=0;i<10;i++){
  const q=od[i],a=expected.questions[i];assert(base.record(old,q,a.wrong?'wrong':'correct',i,a.wrong?q.choices.find(x=>x!==q.answer):q.answer,a.assisted,a.assisted));
 }
 for(let i=0;i<3;i++){const q=nd[i];assert(candidate.record(next,q,'correct',i,q.answer,false,false));}
 const saved=candidate.load(JSON.stringify(next));eq(ids(candidate.start(saved)),ids(nd),'resume C'+n);
 const act=next.reviewActive||next.course.active,rest=saved.reviewActive||saved.course.active;
 eq(rest.answers,act.answers,'resume answers C'+n);checks++;
 assert(base.finish(old));if(!review)assert(P.adjustDifficulty(old.course,reference.profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same'));state=old;
}
assert.equal(state.course.completed,65);assert.equal(rows.length,65);
const sum=f=>rows.reduce((s,r)=>s+f(r),0);
console.log(JSON.stringify({profile:reference.profile,checks,metadataChanged:sum(r=>Number(r.added.length>0)),substitutions:sum(r=>r.added.length),reordered:sum(r=>Number(r.metadataIds.join('|')!==r.ids.join('|'))),before:Object.fromEntries(Object.keys(rows[0].before).map(k=>[k,sum(r=>r.before[k])])),after:Object.fromEntries(Object.keys(rows[0].after).map(k=>[k,sum(r=>r.after[k])])),rows},null,2));
