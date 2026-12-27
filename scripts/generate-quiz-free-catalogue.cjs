'use strict';
// Read exactly the current V55 and free editorial pipelines without running either UI.
// The output is checked in so source-mode browsers and the public inliner share it.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),load=p=>JSON.parse(read(p));
const copy=x=>JSON.parse(JSON.stringify(x));
const freeMeta=require('../quizz-prerequis.js'),E=require('../quizz-editorial-s1.js'),R=require('../quizz-revisions-v17.js');
require('../quizz-auction-notes-v17.js');const A=globalThis.QPJBAuctionNotesV17;
const raw=JSON.parse(read('quizz.html').match(/<script[^>]+id="training-data"[^>]+>(.*?)<\/script>/s)[1]);
const rawMeta=copy(freeMeta);
const free=R.prepare(E.prepare(raw.exercises,freeMeta),freeMeta.byId);
const byFree=new Map(free.map(q=>[q.id,{...q,visibleContext:A.displayContext(q,E.displayContext(q)),visibleAuction:A.displayAuction({...q,displayContext:A.displayContext(q,E.displayContext(q))})}]));
const box={};vm.createContext(box);for(const n of ['036','037','038'])vm.runInContext(read('v55-src/'+n+'.js'),box);
const rawFixed=load('v55-src/012.json'),fixedData=load('v55-src/039.json');
const fixedMeta=copy(rawMeta),fixedBase=box.QPJBRevisionsV17.prepare(box.QPJBEditorialS1.prepare(rawFixed.exercises,fixedMeta),fixedMeta.byId);
const byFixed=new Map(fixedBase.map(q=>[q.id,q]));for(const [id,base] of Object.entries(fixedData.localVariantsV33))byFixed.set(id,{...byFixed.get(base),...fixedData.cards[id]});
const cx=JSON.parse(read('v55-src/041.js.before.js').match(/const fixedContextV26=Object.freeze\((\{.*?\})\);/s)[1]);
const active=fixedData.program.blocks.flatMap(b=>b.ids);
const hidden=q=>E.isVariant(q.id),selectable=[...byFree.values()].filter(q=>!hidden(q));
const normalize=x=>String(x).replace(/\uFE0F/g,'').trim().replace(/\s+/g,' ');
const signature=q=>JSON.stringify([q.hand,q.visibleAuction.map(normalize),normalize(q.visibleContext),normalize(q.answer),q.choices.map(normalize).sort()]);
const pick=q=>Object.fromEntries(['id','theme','hand','h','shape','auction','context','answer','choices','explain','difficulty','difficultyReason','caseFamily','visibleContext','visibleAuction'].map(k=>[k,q[k]]));
const parent=id=>{const seen=new Set();while(fixedData.localVariantsV33[id]){assert(!seen.has(id),'Cycle '+id);seen.add(id);id=fixedData.localVariantsV33[id]}return id};
const exact=new Map(selectable.map(q=>[signature(q),q.id]));assert.equal(exact.size,selectable.length,'existing free exact duplicate');
const additions=[],aliases={},coverage={},blocked={},metadata={},sharedView={};
// Same ID, same decision. Only these reviewed presentations move a known
// trump/Blackwood fact from a bid annotation to the explicit context.
const canonicalContextIds=new Set(['SEF-Q400-D-086','SEF-L41-005','SEF-L42-005','SEF-Q400-D-094']);
// A local variant can change the decision, not just its cards. Use reviewed
// reference metadata where the original parent taxonomy no longer applies.
const metadataReference={
 'QPJB-V37-S2Q1':'SEF-015-1',
 'QPJB-V33-S4Q4':'SEF-045-1',
 'QPJB-V33-S4Q9':'SEF-V44-007',
 'QPJB-V37-S6Q4':'SEF-031-1',
 'QPJB-V33-S8Q10':'SEF-V3-018-1',
 'QPJB-V37-S12Q7':'SEF-V4-007-1',
 'QPJB-V33-S12Q10':'SEF-V4-001-1',
 'QPJB-V39-S55Q1':'SEF-V410-006',
 'QPJB-V39-S62Q2':'SEF-V475-008',
 'QPJB-V48-S55Q4':'SEF-041-1',
 'QPJB-V38-S15Q3':'SEF-V482-003'
};
const gs=new Set();
for(const id of active){
 const c=byFixed.get(id),card=fixedData.cards[id];
 assert(c&&card,'fixed card '+id);
 const context=Object.hasOwn(cx,id)?cx[id]:box.QPJBAuctionNotesV17.displayContext(c,box.QPJBEditorialS1.displayContext(c));
 const q={...c,visibleContext:context,visibleAuction:box.QPJBAuctionNotesV17.displayAuction({...c,displayContext:context}),explain:fixedData.explanationOverrides[id]??c.explain};
 const s=signature(q);assert(!gs.has(s),'guided duplicate '+id);gs.add(s);
 const f=byFree.get(id);
 if(f&&!hidden(f)){
   for(const k of ['hand','auction','answer','choices','difficulty'])assert.deepEqual(copy(q[k]),copy(f[k]),'shared decision drift '+id+' '+k);
   if(canonicalContextIds.has(id))sharedView[id]={visibleContext:q.visibleContext,visibleAuction:q.visibleAuction};
   coverage[id]=id;continue;
 }
 if(exact.has(s)){aliases[id]=exact.get(s);coverage[id]=aliases[id];continue;}
 // This active historical key is known to contradict the newly approved Texas convention.
 // Do not silently introduce it in free mode before its fixed-course migration is approved.
 if(id==='QPJB-V40-S27Q7'&&q.answer==='3♣'){
   blocked[id]='Texas Trèfle: clé historique 3♣, convention actuelle 2SA avec gros honneur troisième';continue;
 }
 const familySource=byFree.get(parent(id))||f,reference=metadataReference[id]||parent(id);
 const source=byFree.get(reference)||f,meta=freeMeta.byId[reference]||freeMeta.byId[id];
 assert(source&&meta,'metadata absent '+id);
 const actual={...pick(q),theme:source.theme,caseFamily:familySource.caseFamily||familySource.id,
   h:q.hand.flat().reduce((n,r)=>n+({A:4,R:3,D:2,V:1}[r]||0),0),shape:q.hand.map(x=>x.length)};
 assert.equal(actual.shape.reduce((a,b)=>a+b),13,'13 cards '+id);assert(actual.choices.includes(actual.answer),'answer in choices '+id);
 additions.push(actual);metadata[id]=copy(meta);exact.set(s,id);coverage[id]=id;
}
// Older saved plans remain playable in V55. Retain their reviewed distinct
// situations in free mode, but prefer an existing fully specified equivalent
// when the older version omitted a convention or explicit fit condition.
const historical=new Set(Object.values(fixedData).filter(p=>p?.id&&p.blocks).flatMap(p=>p.blocks.flatMap(b=>b.ids)));
for(const id of active)historical.delete(id);
const archiveCoverage={},archiveAliases={},archiveBlocked={};
const archiveEquivalent={
 'QPJB-V35-S53Q4':'SEF-L19-005',
 'QPJB-V38-R9Q2':'SEF-L14-002',
 'QPJB-V39-S65Q10':'QPJB-V47-S65Q10',
 'QPJB-V46-S64Q5':'QPJB-V47-S64Q5'
};
const archiveReserve={};
const archiveReference={
 'SEF-ED-CONV-SEF-Q685-D-011':'SEF-Q685-D-011',
 'QPJB-V39-S62Q1':'SEF-V475-008'
};
for(const id of historical){
 if(byFree.has(id)&&!hidden(byFree.get(id))){archiveCoverage[id]=id;continue;}
 if(Object.hasOwn(archiveReserve,id)){archiveBlocked[id]=archiveReserve[id];continue;}
 if(id==='QPJB-V40-S27Q7'&&fixedData.cards[id].answer==='3♣'){archiveBlocked[id]='Ancienne clé Texas Trèfle préservée uniquement pour historique ; situation actuelle corrigée dans le nouveau plan.';continue;}
 const c=byFixed.get(id),card=fixedData.cards[id];assert(c&&card,'historical card '+id);
 const context=Object.hasOwn(cx,id)?cx[id]:box.QPJBAuctionNotesV17.displayContext(c,box.QPJBEditorialS1.displayContext(c));
 const q={...c,visibleContext:context,visibleAuction:box.QPJBAuctionNotesV17.displayAuction({...c,displayContext:context}),explain:fixedData.explanationOverrides[id]??c.explain};
 const s=signature(q);
 if(Object.hasOwn(archiveEquivalent,id)){
  const target=archiveEquivalent[id],existing=byFree.get(target)||additions.find(x=>x.id===target);
  assert(existing,'historical canonical '+id);
  for(const k of ['hand','answer'])assert.deepEqual(copy(q[k]),copy(existing[k]),id+' historical canonical '+k);
  if(id==='QPJB-V35-S53Q4'){
    assert.deepEqual(copy(q.auction),copy(existing.auction),id+' Michaël exact raw sequence/accord');
    assert.equal(q.explain,existing.explain,id+' revised explanation');
  }else{
    assert.deepEqual(copy(q.visibleAuction),copy(existing.visibleAuction),id+' visible sequence');
    assert.deepEqual([...q.choices].sort(),[...existing.choices].sort(),id+' choices');
  }
  archiveAliases[id]=target;archiveCoverage[id]=target;continue;
 }
 if(exact.has(s)){archiveAliases[id]=exact.get(s);archiveCoverage[id]=archiveAliases[id];continue;}
 const reference=archiveReference[id]||parent(id),source=byFree.get(reference);
 const familySource=byFree.get(parent(id))||source,meta=freeMeta.byId[reference];
 assert(source&&familySource&&meta,'historical metadata absent '+id);
 const actual={...pick(q),theme:source.theme,caseFamily:familySource.caseFamily||familySource.id,
  h:q.hand.flat().reduce((n,r)=>n+({A:4,R:3,D:2,V:1}[r]||0),0),shape:q.hand.map(x=>x.length)};
 assert.equal(actual.shape.reduce((a,b)=>a+b),13,'13 historical cards '+id);
 assert(actual.choices.includes(actual.answer),'historical answer in choices '+id);
 additions.push(actual);metadata[id]=copy(meta);exact.set(s,id);archiveCoverage[id]=id;
}
// Early approved S1 V5 was replaced by the 20H opening exercise in V15.
// This card still exists in the free runtime but its old guided-only filter
// hid it from both today's free and V55 modes. Restore only the free selection.
const legacyCoverage={};
for(const id of ['SEF-EDITORIAL-S1-V5-04']){
 const q=byFree.get(id);assert(q&&hidden(q),'early legacy variant absent '+id);
 const s=signature(q);
 if(exact.has(s)){legacyCoverage[id]=exact.get(s);continue;}
 assert.equal(q.hand.flat().reduce((n,r)=>n+({A:4,R:3,D:2,V:1}[r]||0),0),q.h,'legacy hand points');
 assert.equal(q.shape.reduce((a,b)=>a+b),13,'legacy hand size');
 additions.push(pick(q));metadata[id]=copy(freeMeta.byId[id]);exact.set(s,id);legacyCoverage[id]=id;
}
const published=[...selectable.map(q=>({...q,...(sharedView[q.id]||{})})),...additions];
const publishedSignatures=published.map(signature), decisions=publishedSignatures.map(s=>JSON.stringify(JSON.parse(s).slice(0,4)));
assert.equal(new Set(publishedSignatures).size,publishedSignatures.length,'global exact duplicate after reviewed view harmonisation');
assert.equal(new Set(decisions).size,decisions.length,'duplicate decision even without choices');
// Reviewed equivalent presentations: retain every ID/record, select one per pair.
const presentationPairs={
 'QPJB-V38-S50Q6':['SEF-L02-E-16','Atout Pique agréé, fit huitième, contrôles extérieurs vérifiés. Blackwood à cinq clés, réponses 30–41.'],
 'QPJB-V38-S25Q6':['SEF-L05-014','1SA adverse naturel (15–17 H). Tous non vulnérables. Vous n’avez pas passé d’entrée. Accord : 2♣ Landyk faible (majeures au moins 5–4), 2♥ naturel, Contre punitif.'],
 'QPJB-V38-R12Q6':['SEF-Q26-M5-004','1SA adverse naturel (15–17 H). Tous non vulnérables. Vous n’avez pas passé d’entrée. Accord : 2♣ Landyk faible (majeures au moins 5–4), 2♥ naturel, Contre punitif.'],
 'QPJB-V38-S25Q7':['V1-M3-005','1SA adverse naturel (15–17 H). Tous non vulnérables. Vous n’avez pas passé d’entrée. Accord : 2♣ Landyk faible (majeures au moins 5–4), 2♥ naturel, Contre punitif.'],
 'QPJB-V38-S45Q4':['V1-M4-006','Vulnérabilité favorable. Les bicolores précisés s’appliquent après un soutien mineur adverse.'],
 'QPJB-V38-S45Q5':['V1-M4-007','Vulnérabilité favorable. Les bicolores précisés s’appliquent après un soutien mineur adverse.'],
 'QPJB-V38-S50Q2':['V1-M6-004','Atout Pique agréé, contrôles extérieurs vérifiés. Blackwood à cinq clés, réponses 30–41. Le bilan de levées justifie le petit chelem si quatre clés et la Dame d’atout sont réunies.'],
 'QPJB-V47-S62Q8':['SEF-Q685-C-061','Tous non vulnérables. Intervention naturelle.']
};
const representatives={},reviewedViews={};
const publishedById=new Map(published.map(q=>[q.id,q]));
const plainAuction=q=>q.visibleAuction.map(v=>normalize(v.replace(/\s*\([^)]*\)/g,'')));
for(const [alias,[canonical,context]] of Object.entries(presentationPairs)){
 const a=publishedById.get(alias),b=publishedById.get(canonical);
 assert(a&&b&&a.id!==b.id,'reviewed pair missing '+alias);
 for(const k of ['hand','answer','theme','difficulty','caseFamily'])assert.deepEqual(a[k],b[k],alias+' reviewed '+k);
 assert.deepEqual([...a.choices].sort(),[...b.choices].sort(),alias+' reviewed choices');
 assert.deepEqual(plainAuction(a),plainAuction(b),alias+' reviewed auction');
 assert(!representatives[canonical]&&!Object.values(representatives).includes(canonical),alias+' overlapping reviewed pair');
 representatives[alias]=canonical;
 for(const id of [alias,canonical])reviewedViews[id]={visibleContext:context,visibleAuction:plainAuction(b),explain:a.explain};
}
const payload={schema:'QPJB_FIXED_FREE_V1',planId:fixedData.program.id,additions,aliases,coverage,blocked,metadata,archiveCoverage,archiveAliases,archiveBlocked,legacyCoverage,sharedView,representatives,reviewedViews};
const code='/* Generated by scripts/generate-quiz-free-catalogue.cjs. Do not edit by hand. */\n(function(root){\n\'use strict\';\nconst payload='+JSON.stringify(payload)+';\nconst create=(exercises,isVariant)=>{\n const base=exercises.filter(q=>!isVariant(q.id)).map(q=>payload.sharedView[q.id]?{...q,...payload.sharedView[q.id]}:q);\n const ids=new Set(base.map(q=>q.id));\n const cards=new Map(payload.additions.map(q=>[q.id,q]));\n for(const q of payload.additions){if(ids.has(q.id))throw Error(\'Duplicate free question \' +q.id);ids.add(q.id);base.push(q);}\n const projected=base.map(q=>payload.reviewedViews[q.id]?{...q,...payload.reviewedViews[q.id]}:q);\n const select=(saved={},pending=()=>false)=>{\n  const excluded=new Set();\n  const seen=r=>r&&typeof r===\'object\'&&(r.seen||r.ok||r.lastResult||r.history?.length);\n  const timestamp=r=>Date.parse(r?.last||r?.history?.at(-1)?.at||\'\')||0;\n  const needsReview=r=>r?.assisted||r?.lastResult===\'wrong\'||r?.lastResult===\'skipped\'||(r?.seen&&!r.ok&&r?.lastResult!==\'correct\');\n  for(const [alias,canonical] of Object.entries(payload.representatives)){\n   const a=saved[alias],b=saved[canonical];\n   const ap=pending(alias),bp=pending(canonical);\n   const useAlias=ap!==bp?ap:seen(a)&&(!seen(b)||timestamp(a)>timestamp(b)||(timestamp(a)===timestamp(b)&&needsReview(a)&&!needsReview(b)));\n   excluded.add(useAlias?canonical:alias);\n  }\n  return projected.filter(q=>!excluded.has(q.id));\n };\n return {cards:projected,select,addition:id=>cards.get(id),display:id=>payload.reviewedViews[id]||cards.get(id)||payload.sharedView[id]||null,resolve:id=>payload.coverage[id]||payload.archiveCoverage[id]||payload.legacyCoverage[id]||null};\n};\nconst api=Object.freeze({...payload,create});\nif(typeof module===\'object\'&&module.exports)module.exports=api;else root.QPJBFixeQuizLibre=api;\n})(typeof globalThis===\'object\'?globalThis:this);\n';
const target=path.join(root,'quizz-fixed-free.js');
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(target,'utf8'),code,'generated free supplement stale');
else fs.writeFileSync(target,code);
console.log('FIXED_FREE_CATALOGUE',JSON.stringify({active:active.length,covered:Object.keys(coverage).length,base:selectable.length,additions:additions.length,aliases:Object.keys(aliases).length,blocked:Object.keys(blocked),historical:Object.keys(archiveCoverage).length,archiveAliases:Object.keys(archiveAliases).length,archiveBlocked:Object.keys(archiveBlocked),legacy:Object.keys(legacyCoverage).length,total:selectable.length+additions.length}));
