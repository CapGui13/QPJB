'use strict';
// Current data invariants. Historical proofs belong to their own immutable edition.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const H=require('./progression-guidee-historical.cjs');
const root=path.resolve(__dirname,'..');
function readLive(){return JSON.parse(H.payload(fs.readFileSync(path.join(root,'quizz.html'),'utf8')));}
function validate(data,meta,reference=H.catalogue()){
 assert(Array.isArray(data.exercises)&&Array.isArray(data.themes),'catalogue schema');
 const themes=new Set(data.themes.map(x=>x.id)),ids=new Set(data.exercises.map(q=>q.id));
 assert.equal(themes.size,data.themes.length,'unique themes');
 assert.equal(ids.size,data.exercises.length,'unique QCM IDs');
 for(const q of reference.exercises)assert(ids.has(q.id),'historical ID removed: '+q.id);
 for(const theme of reference.themes)assert(themes.has(theme.id),'historical theme removed: '+theme.id);
 assert.equal(meta.schema,'QPJB_PREREQUIS_V1');
 assert(meta.byId&&typeof meta.byId==='object');
 assert.equal(Object.keys(meta.byId).length,ids.size,'exact prerequisite coverage');
 const concepts=new Set(Object.values(meta.byId).map(m=>m.concept));
 for(const q of data.exercises){
  assert(typeof q.id==='string'&&q.id&&themes.has(q.theme),'known ID/theme');
  assert(!q.whyNot&&!q.takeaway,'only correct-bid explanation '+q.id);
  const m=meta.byId[q.id];assert(m&&typeof m.concept==='string'&&m.concept.length,'concept '+q.id);
  assert([0,1,2,3].includes(m.stage)&&Number.isInteger(m.minSession)&&m.minSession>=0,'stage '+q.id);
  assert(Array.isArray(m.requires),'requirements '+q.id);
  for(const r of m.requires)assert(concepts.has(r.concept)&&Number.isInteger(r.minExposure)&&r.minExposure>0,'known prerequisite '+q.id);
 }
 return data;
}
function openingPassPositions(deck){
 return deck.flatMap((q,i)=>q.theme==='ouv'&&q.answer==='Passe'?[i+1]:[]);
}
function checkEarlyPasses(deck,s){
 if(s>2)return;
 const p=openingPassPositions(deck);
 if(s===0){
  assert.equal(p.length,3,'S1 three opening Passes');
  assert(p[0]<=2&&p[1]<=5&&p[2]<=7,'S1 opening Pass deadlines 2/5/7: '+p);
  assert(deck.filter(q=>q.theme==='ouv'&&q.answer==='Passe').every(q=>q.h<12&&q.difficulty===1),'S1 elementary Passes');
 }else if(s===1){
  assert(p.length>=1&&p.length<=2,'S2 one or two opening Passes');
  assert(p[0]<=4&&(p.length===1||p[1]<=7),'S2 early opening Passes: '+p);
 }else{
  assert(p.length<=1,'S3 at most one opening Pass');
  assert(!p.length||p[0]<=4,'S3 early opening Pass: '+p);
 }
 assert(p.every((pos,i)=>!i||pos-p[i-1]>=2),'separated opening Passes');
}
function verifyEarlyProfiles(data,api){
 const xs=data.exercises;
 for(const profile of ['correct','wrong','mixed','assisted','passwrong','skipped']){
  const state=api.empty();
  for(let s=0;s<3;s++){
   const deck=api.start(state,xs);
   assert.equal(deck.length,10);
   checkEarlyPasses(deck,s);
   console.log('EARLY_PASSES '+profile+' S'+(s+1)+' '+openingPassPositions(deck).join(','));
   deck.forEach((q,i)=>{
    const correct=profile==='correct'||profile==='assisted'||profile==='mixed'&&i%3!==0||profile==='passwrong'&&q.answer!=='Passe';
    assert(api.record(state,q,profile==='skipped'?'skipped':correct?'correct':'wrong',i,null,profile==='assisted',false));
   });
   assert(api.finish(state,xs));
  }
 }
 // Simulate a saved old order with Passes at the end, never played.
 const pending=api.empty(),deck=api.start(pending,xs);
 const late=[...deck.filter(q=>q.answer!=='Passe'),...deck.filter(q=>q.answer==='Passe')];
 const byId=new Map(pending.active.selection.map(x=>[x.id,x]));
 pending.active.ids=late.map(q=>q.id);
 pending.active.selection=pending.active.ids.map(id=>byId.get(id));
 const untouched=api.load(JSON.stringify(pending));
 checkEarlyPasses(api.start(untouched,xs),0);
 // The same old order, after an answer, cannot be rearranged.
 assert(api.record(pending,late[0],'correct',0,null,false,false));
 api.move(pending,1);
 const played=api.load(JSON.stringify(pending)),original=JSON.stringify(played.active);
 assert.deepEqual(api.start(played,xs).map(q=>q.id),late.map(q=>q.id));
 assert.equal(JSON.stringify(played.active),original,'answered old session unchanged');
 console.log('EARLY_PASSES_RESUME_PASS');
}
function simulate(data,api,horizon=65){
 const xs=data.exercises,known=new Set(xs.map(q=>q.id)),state=api.empty();
 for(let s=0;s<horizon;s++){
  const deck=api.start(state,xs);
  assert.equal(deck.length,10,'complete live session '+s);
  assert.equal(new Set(deck.map(q=>q.id)).size,10,'distinct live IDs');
  assert(deck.every(q=>known.has(q.id)),'live catalogue IDs only');
  checkEarlyPasses(deck,s);
  if(s===0){
   const counts=Object.fromEntries([...new Set(deck.map(q=>q.answer))].map(a=>[a,deck.filter(q=>q.answer===a).length]));
   assert.equal(counts.Passe,3,'opening Pass balance');
   assert((counts['1♣']||0)>=2&&(counts['1♦']||0)>=2,'opening minor balance');
   assert(deck.every(q=>q.theme==='ouv'),'initial openings');
  }
  deck.forEach((q,i)=>assert(api.record(state,q,i%4===0?'wrong':'correct',i,null,false,false),'live answer'));
  assert(api.finish(state,xs),'finish live session');
  assert.equal(state.completed,s+1,'completed live session');
 }
 assert.deepEqual(api.load(JSON.stringify(state)).completed,horizon,'live resume');
 console.log('LIVE_GUIDED_PASS '+horizon+' sessions');
}
if(require.main===module){
 const data=validate(readLive(),require('../quizz-prerequis.js'));
 console.log('LIVE_CATALOGUE_PASS '+data.exercises.length+' QCM, stable IDs and exact prerequisites');
 // Verify the exact generated bridge from the fixed programme to the selectable free pool,
 // with the single documented historical-key exception until its migration is approved.
 require('node:child_process').execFileSync(process.execPath,[path.join(root,'scripts/generate-quiz-free-catalogue.cjs'),'--check'],{stdio:'inherit'});
 const supplement=require('../quizz-fixed-free.js'),fixed=require('../v55-src/039.json');
 const meta=JSON.parse(JSON.stringify(require('../quizz-prerequis.js')));
 const editor=require('../quizz-editorial-s1.js'),rev=require('../quizz-revisions-v17.js');
 const prior=rev.prepare(editor.prepare(JSON.parse(JSON.stringify(data.exercises)),meta),meta.byId);
 const oldIds=prior.map(q=>q.id),pool=supplement.create(prior,editor.isVariant);
 assert.deepEqual(prior.map(q=>q.id),oldIds,'legacy adaptive pool unchanged');
 assert.equal(new Set(pool.cards.map(q=>q.id)).size,pool.cards.length,'unique selectable IDs');
 const known=new Map(pool.cards.map(q=>[q.id,q])),active=fixed.program.blocks.flatMap(b=>b.ids);
 const legacyId='SEF-EDITORIAL-S1-V5-04',legacyCard=known.get(pool.resolve(legacyId));
 assert(legacyCard&&!active.includes(legacyId),'approved V5 early variant restored only in free pool');
 assert.equal(legacyCard.answer,'1SA');assert.equal(legacyCard.h,16);
 assert.deepEqual(legacyCard.hand,[['D','8','4'],['R','7','3'],['A','D','9','5'],['A','V','6']]);

 assert.deepEqual(active.filter(id=>!known.has(pool.resolve(id))),Object.keys(supplement.blocked),'only explicit historic-key exception');
 for(const id of active){
  const q=known.get(pool.resolve(id));if(!q)continue;
  const c=fixed.cards[id];assert.deepEqual(q.hand,c.hand,id+' hand');assert.equal(q.answer,c.answer,id+' answer');
  assert.deepEqual([...q.choices].sort(),[...c.choices].sort(),id+' four choices');
 }
 for(const q of supplement.additions){
  assert(known.has(q.id)&&data.themes.some(t=>t.id===q.theme));
  assert([1,2,3,4,5].includes(q.difficulty));assert.equal(q.shape.reduce((a,b)=>a+b),13);
  assert(supplement.metadata[q.id]?.concept);
 }
 // All archive-only questions are either selectable, represented by a reviewed
 // canonical equivalent, or explicitly reserved rather than silently omitted.
 const historical=[...new Set(Object.values(fixed).filter(p=>p?.id&&p.blocks).flatMap(p=>p.blocks.flatMap(b=>b.ids)))].filter(id=>!active.includes(id));
 assert.deepEqual(new Set(historical),new Set([...Object.keys(supplement.archiveCoverage),...Object.keys(supplement.archiveBlocked)]));
 for(const id of historical){
  const q=known.get(pool.resolve(id));if(!q){assert(supplement.archiveBlocked[id]);continue;}
  const c=fixed.cards[id];assert.deepEqual(q.hand,c.hand,id+' archived hand');assert.equal(q.answer,c.answer,id+' archived answer');
  if(id==='QPJB-V35-S53Q4'){assert.equal(q.id,'SEF-L19-005');assert.deepEqual(q.auction,c.auction);assert.equal(q.explain,c.explain);}else assert.deepEqual([...q.choices].sort(),[...c.choices].sort(),id+' archived choices');
 }
 // New records remain exportable/restorable under their own stable ID.
 const backup=require('../qpjb-progress-backup.js');
 const entries=[{key:'qpjb-sef-entrainement-v22',value:JSON.stringify(Object.fromEntries(supplement.additions.map(q=>[q.id,{seen:true,ok:true,attempts:1,lastResult:'correct'}])))}];
 const snapshot={format:backup.FORMAT,version:backup.VERSION,createdAt:new Date().toISOString(),entries};
 assert.deepEqual(backup.parse(JSON.stringify(snapshot)).entries,entries,'new records preserved by backup format');
 // Pick an actual old plan containing each history-only ID and seed complete
 // preceding main lots plus a valid partial active lot; import must preserve
 // the old ID/answer/plan byte for byte, regardless of free canonical aliases.
 const archivedKey='qpjb-preview-v55:qpjb-fixed-interface-v53';
 for(const id of historical){
  const plan=Object.values(fixed).find(p=>p?.id&&p.blocks?.some(b=>b.ids.includes(id)));
  const at=plan.blocks.findIndex(b=>b.ids.includes(id)),b=plan.blocks[at],pos=b.ids.indexOf(id);
  const completed=lot=>({kind:'main',ids:lot.ids,answers:lot.ids.map(x=>({id:x,mode:'free',choice:({'QPJB-V40-S27Q7':'3♣','SEF-L19-005':'4♣'}[x]||fixed.cards[x].answer),firstGuess:null})),draft:null});
  const old={schema:'QPJB_FIXE_INTERFACE_1',planId:plan.id,history:plan.blocks.slice(0,at).map(completed),active:{...completed(b),answers:completed(b).answers.slice(0,pos+1)}};
  const item={key:archivedKey,value:JSON.stringify(old)};
  assert.deepEqual(backup.parse(JSON.stringify({...snapshot,entries:[item]})).entries,[item],'historic import exact '+id);
 }
 console.log('FIXED_FREE_ARCHIVE_PASS '+Object.keys(supplement.archiveCoverage).length+'/'+historical.length+' historical decisions ; exact old-plan imports retained');

 console.log('FIXED_FREE_COVERAGE_PASS '+Object.keys(supplement.coverage).length+'/'+active.length+' ; '+pool.select().length+' selectable ('+pool.cards.length+' retained IDs), '+Object.keys(supplement.aliases).length+' aliases');

 require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'quiz-free-reviewed-pairs.cjs')],{stdio:'inherit'});
 if(process.argv.includes('--early'))verifyEarlyProfiles(data,require('../quizz-parcours.js'));
 if(process.argv.includes('--simulate')){
  const api=require('../quizz-parcours.js');verifyEarlyProfiles(data,api);simulate(data,api);
 }
}
module.exports={readLive,validate,simulate,verifyEarlyProfiles};
