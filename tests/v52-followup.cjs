'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [file,profile='perfect',rawSeed='11']=process.argv.slice(2),seed=Number(rawSeed);
assert(['perfect','nearperfect','good85','medium70','weak50','buttons','reviewerror','assisted'].includes(profile)&&Number.isInteger(seed));
const html=fs.readFileSync(file,'utf8'),blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const data=blocks.find(m=>/id="training-data"/.test(m[1])),ui=blocks.find(m=>m[2].includes('function coherenceOptions()'));
assert(data&&ui);const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of blocks)if(m!==data&&m!==ui)vm.runInContext(m[2],ctx);
const opts=vm.runInContext('('+ui[2].match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0]+')()',ctx);
assert.equal(opts.v50Curriculum,true);assert.equal(opts.v50Spacing,true);assert.equal(opts.v52ReviewFollowup,true);
const P=ctx.QPJBParcours,R=ctx.QPJBRevisionsV17,meta=ctx.QPJBPrerequis.byId;
const cards=R.prepare(ctx.QPJBEditorialS1.prepare(JSON.parse(data[2]).exercises,ctx.QPJBPrerequis),meta),byId=new Map(cards.map(q=>[q.id,q]));
const baseOpts={...opts,v52ReviewFollowup:false},events=[];
const base=R.create(P,cards,meta,baseOpts),api=R.create(P,cards,meta,{...opts,observe:e=>{if(e.v52ReviewFollowup)events.push(e)}});
const eq=(a,b,msg)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),msg),ids=d=>d.map(q=>q.id),weak=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39','contraste_v48','pertinence_v48']);
const wrong=(n,i,review)=>{const j=(i+seed+7*n+(review?3:0))%10;return profile==='nearperfect'?(!review&&n===3&&i===7):profile==='good85'?j<(n%2?1:2):profile==='medium70'?j<3:profile==='weak50'?j<5:profile==='buttons'?j<1:profile==='reviewerror'?review&&i===0:false;};
let state=api.empty(),rows=[],comparisons=[],checks=0;
while(state.course.completed<65||api.reviewDue(state)){
 const before=JSON.stringify(state),s=state.course.completed,n=s+1,old=base.load(before);
 const od=base.start(old),nd=api.start(state),review=!!state.reviewActive;
 assert.equal(review,!!old.reviewActive);assert.equal(nd.length,10);assert.equal(new Set(ids(nd)).size,10);
 const removed=ids(od).filter(id=>!ids(nd).includes(id)),added=ids(nd).filter(id=>!ids(od).includes(id));
 if(review||n<=6)eq(ids(nd),ids(od),'protected order C'+n);
 if(!review){
  const prior=JSON.parse(before),debts=P.v52ReviewDebts(prior.course,cards,prior.reviews);
  assert.equal(added.length,removed.length);assert(added.length<=1);
  if(added.length){
   const debt=debts.find(x=>x.id===added[0]);assert(debt&&debt.age>=2&&debt.age<=5);
   const target=byId.get(added[0]),donor=byId.get(removed[0]);
   assert(target.difficulty<=donor.difficulty);
   assert(P.eligibility(target,prior.course,cards).eligible,'native gate');
   assert(P.v47CalendarAllowed(target,prior.course,opts),'calendar gate');
   assert(!od.some(q=>P.v52ReviewKey(q)===debt.key),'already addressed');
   assert(state.course.active.selection.some(x=>x.id===target.id&&x.reason==='rappel_erreur_aide'));
   for(const v of old.course.active.selection)if(protectedReasons.has(v.reason)||prior.course.entries[v.id]&&weak(prior.course.entries[v.id]))assert(ids(nd).includes(v.id),'protected '+v.id);
   for(const o of [opts,{...opts,v47Calendar:false}]){
    const a=P.v47CoverageReceipt(prior.course,cards,od,o),b=P.v47CoverageReceipt(prior.course,cards,nd,o);
    for(let i=0;i<a.length;i++){if(a[i].exact.length)assert(b[i].exact.length,'lost exact group C'+n);if(a[i].equivalent.length)assert(b[i].equivalent.length,'lost decision C'+n);}
   }
   for(const g of P.v47DeferredGroups(prior.course,cards,opts))if(g.ids.some(id=>ids(od).includes(id)))assert(g.ids.some(id=>ids(nd).includes(id)),'lost deferred group C'+n);
   assert(new Set(nd.map(q=>q.caseFamily||q.id)).size>=new Set(od.map(q=>q.caseFamily||q.id)).size);
  }else eq(ids(nd),ids(od),'unexplained order change C'+n);
  comparisons.push({course:n,removed,added,debts,oldIds:ids(od),ids:ids(nd)});
 }
 const questions=nd.map((q,i)=>({id:q.id,concept:meta[q.id].concept,answer:q.answer,difficulty:q.difficulty,auction:q.auction,wrong:wrong(n,i,review),assisted:profile==='assisted'&&i===((seed+n)%10)}));
 for(let i=0;i<10;i++){
  const q=nd[i],a=questions[i];assert(api.record(state,q,a.wrong?'wrong':'correct',i,a.wrong?q.choices.find(x=>x!==q.answer):q.answer,a.assisted,a.assisted));
  if(i===2){const active=state.reviewActive||state.course.active,loaded=api.load(JSON.stringify(state)),rest=loaded.reviewActive||loaded.course.active;eq(ids(api.start(loaded)),ids(nd),'resume ids');eq(rest.answers,active.answers,'resume answers');state=loaded;checks++;}
 }
 assert(api.finish(state));assert.equal(state.course.completed,s+(review?0:1));
 if(!review)assert(P.adjustDifficulty(state.course,profile==='buttons'?['increase','same','decrease'][(n-1)%3]:'same'));
 rows.push({n,review,questions});
}
assert.equal(state.course.completed,65);assert.equal(rows.length,78);assert.equal(checks,78);
const swaps=comparisons.reduce((s,r)=>s+r.added.length,0);
console.log(JSON.stringify({profile,seed,mode:'candidate',limit:65,checks,swaps,events,comparisons,rows,htmlSha256:crypto.createHash('sha256').update(html).digest('hex')},null,2));
