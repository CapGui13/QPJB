'use strict';
// Candidate UI options, fresh 65-course trajectory, paired at its own history.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [file,profile='perfect',rawSeed='11']=process.argv.slice(2),seed=Number(rawSeed);
assert(['perfect','nearperfect','good85','medium70','weak50','buttons','reviewerror','assisted'].includes(profile)&&Number.isInteger(seed));
const html=fs.readFileSync(file,'utf8'),blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert(!blocks.some(m=>/\bsrc\s*=/.test(m[1])),'offline HTML');
const data=blocks.find(m=>/id="training-data"/.test(m[1])),ui=blocks.find(m=>m[2].includes('function coherenceOptions()'));
assert(data&&ui);const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of blocks)if(m!==data&&m!==ui)vm.runInContext(m[2],ctx);
const opts=vm.runInContext('('+ui[2].match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0]+')()',ctx);
assert.equal(opts.v50Curriculum,true);assert.equal(opts.v50Spacing,true);
const P=ctx.QPJBParcours,R=ctx.QPJBRevisionsV17,meta=ctx.QPJBPrerequis.byId;
const cards=R.prepare(ctx.QPJBEditorialS1.prepare(JSON.parse(data[2]).exercises,ctx.QPJBPrerequis),meta),byId=new Map(cards.map(q=>[q.id,q]));
assert.equal(cards.length,3008);
const baseOpts={...opts,v50Curriculum:false,v50Spacing:false},middleOpts={...opts,v50Spacing:false};
const base=R.create(P,cards,meta,baseOpts),middle=R.create(P,cards,meta,middleOpts),api=R.create(P,cards,meta,opts);
const eq=(a,b,msg)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),msg),ids=d=>d.map(q=>q.id),sorted=d=>ids(d).sort();
const weak=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39','contraste_v48']);
const wrong=(n,i,review)=>{const j=(i+seed+7*n+(review?3:0))%10;return profile==='nearperfect'?(!review&&n===3&&i===7):profile==='good85'?j<(n%2?1:2):profile==='medium70'?j<3:profile==='weak50'?j<5:profile==='buttons'?j<1:profile==='reviewerror'?review&&i===0:false;};
let state=api.empty(),rows=[],comparisons=[],checks=0;
const normalized=x=>Object.fromEntries(Object.entries(x||{}).sort(([a],[b])=>a.localeCompare(b)));
while(state.course.completed<65||api.reviewDue(state)){
 const before=JSON.stringify(state),s=state.course.completed,n=s+1;
 const old=base.load(before),mid=middle.load(before);
 const od=base.start(old),md=middle.start(mid),nd=api.start(state),review=!!state.reviewActive;
 assert.equal(review,!!old.reviewActive);assert.equal(review,!!mid.reviewActive);
 assert.equal(nd.length,10);assert.equal(new Set(ids(nd)).size,10);eq(sorted(md),sorted(nd),'spacing changed composition C'+n);
 if(review||n<=3)eq(ids(nd),ids(od),'protected order C'+n);
 if(!review){
  const a=P.v50SpacingMetrics(md),b=P.v50SpacingMetrics(nd);
  for(const k of Object.keys(a))assert(b[k]<=a[k],'spacing regression C'+n+' '+k);
  const oldSet=new Set(ids(od)),newSet=new Set(ids(nd)),removed=ids(od).filter(id=>!newSet.has(id)),added=ids(nd).filter(id=>!oldSet.has(id));
  for(const x of old.course.active.selection)if(protectedReasons.has(x.reason)||state.course.entries[x.id]&&weak(state.course.entries[x.id]))assert(newSet.has(x.id),'lost protected card C'+n+' '+x.id);
  for(const id of added){assert(P.eligibility(byId.get(id),old.course,cards).eligible,'native gate C'+n+' '+id);assert(P.v47CalendarAllowed(byId.get(id),old.course,opts),'calendar gate C'+n);}
  if(removed.length){
   for(const o of [baseOpts,{...baseOpts,v47Calendar:false}]){
    const prior=P.v47CoverageReceipt(state.course,cards,od,o),after=P.v47CoverageReceipt(state.course,cards,nd,o);
    for(let i=0;i<prior.length;i++){
     if(n===49&&prior[i].ids.length===1&&prior[i].ids[0]==='V2-M5-038')continue;
     if(prior[i].exact.length)assert(after[i].exact.length,'lost historical group C'+n);
     if(prior[i].equivalent.length)assert(after[i].equivalent.length,'lost historical decision C'+n);
    }
   }
   for(const g of P.v47DeferredGroups(state.course,cards,baseOpts))if(g.ids.some(id=>oldSet.has(id)))assert(g.ids.some(id=>newSet.has(id)),'lost deferred group C'+n);
  }
  comparisons.push({course:n,removed,added,oldIds:ids(od),metadataIds:ids(md),ids:ids(nd),before:a,after:b,coverage:P.v47CoverageReceipt(state.course,cards,nd,opts).map(g=>({index:g.index,role:g.role,exact:g.exact.length,equivalent:g.equivalent.length,eligible:g.eligible.length}))});
 }
 const questions=nd.map((q,i)=>({id:q.id,concept:meta[q.id].concept,answer:q.answer,difficulty:q.difficulty,auction:q.auction,wrong:wrong(n,i,review),assisted:profile==='assisted'&&i===((seed+n)%10)}));
 const record=(a,st,q,i)=>{const r=questions.find(v=>v.id===q.id);assert(r);assert(a.record(st,q,r.wrong?'wrong':'correct',i,r.wrong?q.choices.find(x=>x!==q.answer):q.answer,r.assisted,r.assisted));};
 for(let i=0;i<10;i++){
  record(api,state,nd[i],i);
  if(i===2){const active=state.reviewActive||state.course.active,loaded=api.load(JSON.stringify(state)),rest=loaded.reviewActive||loaded.course.active;eq(ids(api.start(loaded)),ids(nd),'resume ids C'+n);eq(rest.answers,active.answers,'resume answers C'+n);state=loaded;checks++;}
 }
 for(let i=0;i<10;i++)record(middle,mid,md[i],i);
 assert(api.finish(state));assert(middle.finish(mid));
 eq(normalized(state.course.entries),normalized(mid.course.entries),'spacing altered card evidence C'+n);
 eq(normalized(state.course.skills),normalized(mid.course.skills),'spacing altered theme evidence C'+n);
 assert.equal(state.course.completed,s+(review?0:1));
 if(!review)assert(P.adjustDifficulty(state.course,profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same'));
 rows.push({n,review,questions});
}
assert.equal(state.course.completed,65);assert.equal(rows.length,78);assert.equal(checks,78);assert.equal(comparisons.length,65);
console.log(JSON.stringify({profile,seed,mode:'candidate',limit:65,checks,htmlSha256:crypto.createHash('sha256').update(html).digest('hex'),comparisons,rows},null,2));
