'use strict';
// Same-history forks never record hypothetical answers. The native recipe alone
// advances history. This identifies immediate selection differences, not long-run
// causal effects or evidence of improved learning.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const {patch}=require('./v38-chain-bridges.cjs');
const {card:foundationCard,validate:validateFoundation}=require('./v38-chain-foundation.cjs');
const [dir,profile,variant='K',rawLimit='65',seed='11']=process.argv.slice(2);
assert(dir&&variant==='K'&&rawLimit==='65','fixed-history uses native K/65');
const model=process.env.QPJB_ERROR_MODEL||'positional';
const foundationOnly=process.env.QPJB_FIXED_MODE==='foundation';
const modes=foundationOnly?['foundation-card']:['plan-balanced','plan-slack-no-balance','same-concept','contrast-local','coverage-local','balance62'];
const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8');
const sources=[...html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g)].map(m=>({name:m[1],src:fs.readFileSync(path.join(dir,m[1]),'utf8')}));
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
function build(mode,flags){
 const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
 const observations=[];
 for(const file of sources){
  let src=file.src;
  if(file.name==='quizz-parcours.js'){
   if(mode!=='native'&&mode!=='foundation-card')src=patch(src,mode);
   const anchor='return {eligibility,adaptiveDiagnostics,';
   assert.equal(src.split(anchor).length,2);
   src=src.replace(anchor,'return {batchEligibility:(qs,state,exercises,options)=>{const e=evidence(state,exercises);return qs.map(q=>evaluate(q,state,e,options));},eligibility,adaptiveDiagnostics,');
  }
  vm.runInContext(src,ctx,{filename:file.name});
 }
 const meta=ctx.QPJBPrerequis.byId;
 const prepared=ctx.QPJBEditorialS1.prepare(JSON.parse(JSON.stringify(raw.exercises)),ctx.QPJBPrerequis);
 if(mode==='foundation-card'){
  validateFoundation();
  assert(!meta[foundationCard.id]&&!prepared.some(q=>q.id===foundationCard.id));
  const reference=meta['V1-M6-006'];
  assert.equal(reference.concept,'chelem.blackwood.dame_rois');
  meta[foundationCard.id]=JSON.parse(JSON.stringify(reference));
  prepared.push(vm.runInContext('('+JSON.stringify(foundationCard)+')',ctx));
 }
 const cards=ctx.QPJBRevisionsV17.prepare(prepared,meta);
 assert.equal(cards.length,mode==='foundation-card'?3009:3008);
 const P=ctx.QPJBParcours,m3=ctx.QPJB_COHERENCE_M3;
 const opts={observe:r=>{if(r&&(r.v38ChainBridge||r.v38Slot==='chain-diagnostic'))observations.push(r);},editorialS1V5:ctx.QPJBEditorialS1.ids,coherenceAtomic:ctx.QPJBReprise6D,coherenceM2:ctx.QPJBCoherenceM2,coherenceFullOrder:!!m3,transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
 const api=ctx.QPJBRevisionsV17.create(P,cards,meta,{...opts,...flags});
 return {api,P,cards,meta,observations};
}
const forks=new Map(),rows=[];
const idList=deck=>Array.from(deck,q=>q.id);
const window=n=>foundationOnly?n>=45&&n<=65:n>=32&&n<=39||n>=42&&n<=51||n>=53&&n<=63;
const relevant=g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2]);
const audit={
 sample({snapshot,deck,n,review,flags,pause,unresolved,program}){
  if(review||!window(n))return;
  const ids=idList(deck),nativeSet=new Set(ids);
  for(const mode of ['native',...modes]){
   if(mode==='balance62'&&n!==62)continue;
   if(!forks.has(mode))forks.set(mode,build(mode,flags));
   const f=forks.get(mode),s=f.api.load(snapshot);
   assert.equal(s.course.completed,n-1,'same completed history');
   assert(!s.course.active,'fork starts before selection');
   f.observations.length=0;
   const candidate=f.api.start(s),next=idList(candidate),nextSet=new Set(next);
   assert(!s.reviewActive,'fork selects same type of lesson');
   assert.equal(candidate.length,10,'fork lesson size');
   assert.equal(nextSet.size,10,'fork unique IDs');
   assert.equal(new Set(Array.from(candidate,q=>q.caseFamily||q.id)).size,10,'fork unique families');
   const es=f.P.batchEligibility(candidate,s.course,f.cards,{...flags,difficultyV37Pause:pause});
   assert(es.every(x=>x.eligible),'fork native eligibility '+mode+' S'+n);
   if(mode==='native'){assert.deepEqual(next,ids,'native fork parity S'+n);continue;}
   if(profile==='fragile'&&mode!=='foundation-card')assert.deepEqual(next,ids,'fragile same-history parity '+mode+' S'+n);
   const added=next.filter(id=>!nativeSet.has(id)),removed=ids.filter(id=>!nextSet.has(id));
   const concepts=x=>[...new Set(x.map(id=>f.meta[id].concept))];
   const nativeConcepts=concepts(ids),nextConcepts=concepts(next);
   const lostConcepts=nativeConcepts.filter(c=>!nextConcepts.includes(c));
   const groups=program[n-1].g.filter(relevant);
   const lostGroups=groups.filter(g=>g[1].some(id=>nativeSet.has(id))&&!g[1].some(id=>nextSet.has(id))).map(g=>g[2]);
   const lostDebt=removed.filter(id=>unresolved.has(id));
   const proposed=Array.from(f.observations.filter(x=>x.v38ChainBridge),x=>({id:x.id,oldId:x.oldId,mode:x.mode}));
   const bridges=[...new Map(proposed.filter(x=>added.includes(x.id)&&(!x.oldId||removed.includes(x.oldId))).map(x=>[x.id,x])).values()];
   const diagnostics=Array.from(f.observations.filter(x=>x.v38Slot==='chain-diagnostic'),x=>JSON.parse(JSON.stringify(x)));
   if((mode==='same-concept'||mode==='contrast-local')&&bridges.length){
    assert.equal(bridges.length,1,'one same-concept exchange');
    for(const b of bridges)assert.equal(f.meta[b.id].concept,f.meta[b.oldId].concept,'within concept');
   }
   if(mode==='same-concept'||mode==='contrast-local'||mode==='coverage-local'){assert.equal(lostConcepts.length,0,'local concept preservation');assert.equal(lostGroups.length,0,'local group preservation');assert.equal(lostDebt.length,0,'local debt preservation');}
   const foundation=mode==='foundation-card'?{
    selected:nextSet.has(foundationCard.id),
    eligible:f.P.batchEligibility([f.cards.find(q=>q.id===foundationCard.id)],s.course,f.cards,{...flags,difficultyV37Pause:pause})[0],
    before:Array.from(deck.filter(q=>f.meta[q.id].concept==='chelem.blackwood.dame_rois'),q=>({id:q.id,difficulty:q.difficulty})),
    after:Array.from(candidate.filter(q=>f.meta[q.id].concept==='chelem.blackwood.dame_rois'),q=>({id:q.id,difficulty:q.difficulty}))
   }:null;
   rows.push({mode,lesson:n,added,removed,addedConcepts:concepts(added),removedConcepts:concepts(removed),lostConcepts,lostGroups,lostDebt,bridges,proposed,diagnostics,foundation,orderChanged:JSON.stringify(ids)!==JSON.stringify(next)});
  }
 },
 finish(){
  const summary=modes.map(mode=>{
   const r=rows.filter(v=>v.mode===mode),changed=r.filter(v=>v.added.length||v.removed.length);
   return {mode,audited:r.length,changed:changed.length,bridges:r.reduce((a,v)=>a+v.bridges.length,0),lostConceptLessons:r.filter(v=>v.lostConcepts.length).length,lostGroupLessons:r.filter(v=>v.lostGroups.length).length,lostDebtLessons:r.filter(v=>v.lostDebt.length).length};
  });
  fs.writeFileSync(process.env.QPJB_FIXED_REPORT||'fixed-history.json',JSON.stringify({profile,seed:Number(seed),model,summary,rows},null,2));
  console.error('FIXED_HISTORY '+JSON.stringify(summary));
  if(foundationOnly)console.error('FOUNDATION_FIXED '+JSON.stringify(rows.filter(r=>r.orderChanged||r.foundation?.selected).map(({lesson,added,removed,lostConcepts,lostGroups,lostDebt,foundation})=>({lesson,added,removed,lostConcepts,lostGroups,lostDebt,foundation}))));
  const blockers={};
  for(const row of rows)for(const d of row.diagnostics){
   for(const concept of d.concepts.length?d.concepts:['unknown']){
    const k=row.mode+'|'+concept;
    const t=blockers[k]||={rules:0,noSource:0,noEligible:0,noFresh:0,noCatalogueEligible:0,eligibleOutsideSource:0,noSourceButCatalogueEligible:0,catalogueReasons:{},donors:{}};
    if(typeof d.catalogueEligible==='number'){
     if(!d.catalogueEligible)t.noCatalogueEligible++;
     if(d.catalogueEligibleOutsideSource)t.eligibleOutsideSource++;
     if(!d.inPool&&d.catalogueEligible)t.noSourceButCatalogueEligible++;
     for(const [why,n] of Object.entries(d.catalogueReasons||{}))t.catalogueReasons[why]=(t.catalogueReasons[why]||0)+n;
    }
    t.rules++;
    if(!d.inPool)t.noSource++;
    else if(!d.eligible)t.noEligible++;
    else if(!d.freshDistinct)t.noFresh++;
    for(const [why,n] of Object.entries(d.donors))t.donors[why]=(t.donors[why]||0)+n;
   }
  }
  console.error('LOCAL_BLOCKERS '+JSON.stringify(blockers));
 }
};
// Inject a narrow read-only hook into the original recipe, without editing it.
const recipe=path.join(__dirname,model==='positional'?'v38-baseline.cjs':'v38-chain-stable-errors.cjs');
let source=fs.readFileSync(recipe,'utf8');
function once(old,next){assert.equal(source.split(old).length,2,'recipe hook anchor');source=source.replace(old,next);}
once(' const n=s.course.completed+1,deck=api.start(s),review=!!s.reviewActive;',' const fixedSnapshot=JSON.stringify(s);\n const n=s.course.completed+1,deck=api.start(s),review=!!s.reviewActive;');
const pause=' const pause=flags.difficultyV37&&s.reviews.at(-1)?.after===s.course.completed&&s.reviews.at(-1).answers.some(weak);';
once(pause,pause+'\n audit.sample({snapshot:fixedSnapshot,deck,n,review,flags,pause:pause&&!review,unresolved,program});');
const moduleRef={exports:{}};
new Function('require','module','exports','__filename','__dirname','audit',source)(createRequire(recipe),moduleRef,moduleRef.exports,recipe,__dirname,audit);
audit.finish();
