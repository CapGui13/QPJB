'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),data=require('../v55-src/039.json'),backup=require('../qpjb-progress-backup.js');
const target='QPJB-V40-S27Q7',correct='2SA',historical='3♣';
assert.equal(data.cards[target].answer,correct);
function loadEngine(source){const ctx={};vm.createContext(ctx);vm.runInContext(source,ctx);return ctx}
const engineSource=fs.readFileSync(path.join(root,'qpjb-fixed-engine-v55.js'),'utf8'),nowModule=loadEngine(engineSource);
// Use the actual previous engine when supplied in a local proof run. The default
// regression fixture preserves the old card key, which disables revision logic.
const oldModule=process.env.QPJB_OLD_FIXED_ENGINE?loadEngine(fs.readFileSync(process.env.QPJB_OLD_FIXED_ENGINE,'utf8')):nowModule;
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>assert.deepEqual(clone(a),clone(b));
const oldCards=clone(data.cards);oldCards[target].answer=historical;oldCards["SEF-L19-005"].answer="4♣";
const key='qpjb-preview-v55:qpjb-fixed-interface-v53';
const backupRoundTrip=s=>{
 const raw=JSON.stringify(s),payload={format:backup.FORMAT,version:backup.VERSION,createdAt:new Date().toISOString(),entries:[{key,value:raw}]};
 const parsed=backup.parse(JSON.stringify(payload));
 assert.equal(parsed.entries[0].value,raw,'global backup preserves exact journal bytes');
};
const wrongBackup=s=>assert.throws(()=>backupRoundTrip(s),/Format de progression incompatible/);
function buildUntil(old,program,blockIndex){
 const s=old.empty();
 for(let i=0;i<blockIndex;i++){
  assert(old.start(s,'main'));
  for(const id of s.active.ids)assert(old.answer(s,'free',old.cards[id].answer));
  assert(old.finish(s));
 }
 assert(old.start(s,'main'));assert(s.active.ids.includes(target));
 return s;
}
function fillBefore(E,s,idsWrong=[]){
 while(s.active.ids[s.active.answers.length]!==target){
  const id=s.active.ids[s.active.answers.length],q=E.cards[id],choice=idsWrong.includes(id)?q.choices.find(x=>x!==q.answer):q.answer;
  assert(E.answer(s,idsWrong.includes(id)?'qcm':'free',choice));
 }
}
function fillAfter(E,s,idsWrong=[]){
 while(s.active.answers.length<s.active.ids.length){
  const id=s.active.ids[s.active.answers.length],q=E.cards[id],choice=idsWrong.includes(id)?q.choices.find(x=>x!==q.answer):q.answer;
  assert(E.answer(s,idsWrong.includes(id)?'qcm':'free',choice));
 }
 assert(E.finish(s));
}
let count=0;
const plans=new Map(Object.values(data).filter(x=>x?.id&&x.blocks&&x.blocks.some(b=>b.ids.includes(target))).map(p=>[p.id,p]));
for(const program of plans.values()){
 const old=oldModule.createFixedEngine(program,oldCards),now=nowModule.createFixedEngine(program,data.cards),oldMigration=nowModule.createFixedMigration(now,nowModule.createPrototypeEngine(program,data.cards),[]);
 const index=program.blocks.findIndex(b=>b.ids.includes(target)),base=buildUntil(old,program,index);
 // A historic completed correct/free result remains exactly identical on load.
 let s=clone(base);fillBefore(old,s);assert(old.answer(s,'free',historical));fillAfter(old,s);
 const restored=now.load(s);same(restored,s);same(now.facts(restored),old.facts(s));backupRoundTrip(restored);same(oldMigration.load(s),s);
 // A historic current-session result, including old first error, is unchanged.
 let draft=clone(base);fillBefore(old,draft);draft.active.draft=correct;
 const resumed=now.load(draft);same(resumed,draft);assert.equal(now.answerFor(target,resumed.active.draftRevision),historical);backupRoundTrip(resumed);
 assert(now.answer(resumed,'qcm',historical,correct));assert(!Object.hasOwn(resumed.active.answers.at(-1),'gradingRevision'));
 assert.equal(now.outcome(resumed.active.answers.at(-1)),'wrong');backupRoundTrip(resumed);
 // Old target wrong and four unrelated errors: the actual historical queue
 // must remain exactly the same and become a new corrected revision on reply.
 let wrong=clone(base),wrongIds=wrong.active.ids.filter(id=>id!==target).slice(0,4);
 fillBefore(old,wrong,wrongIds);assert(old.answer(wrong,'qcm',correct));fillAfter(old,wrong,wrongIds);
 const upgraded=now.load(wrong);same(upgraded,wrong);same(now.facts(upgraded),old.facts(wrong));backupRoundTrip(upgraded);
 assert(now.facts(upgraded).pending.includes(target));assert(now.start(upgraded,'remedy'));assert(upgraded.active.ids.includes(target));
 for(const id of upgraded.active.ids){assert(now.answer(upgraded,'free',data.cards[id].answer));const a=upgraded.active.answers.at(-1);if(id===target){assert.equal(a.gradingRevision,1);assert.equal(now.outcome(a),'correct')}}
 assert(now.finish(upgraded));assert(!now.facts(upgraded).pending.includes(target));same(now.load(upgraded),upgraded);backupRoundTrip(upgraded);
 // A compatible rollback of card data must also read new answers losslessly.
 const compatibility=nowModule.createFixedEngine(program,oldCards);same(compatibility.load(upgraded),upgraded);same(compatibility.facts(upgraded),now.facts(upgraded));
 // Fresh or old-unattempted target is immediately graded by the new convention.
 const fresh=now.load(clone(base));fillBefore(now,fresh);assert(!now.answer(fresh,'free',historical));assert(now.answer(fresh,'free',correct));
 const a=fresh.active.answers.at(-1);assert.equal(a.gradingRevision,1);assert.equal(now.outcome(a),'correct');backupRoundTrip(fresh);same(now.load(fresh),fresh);
 // New wrong free guess is versioned across reload and is preserved as an error.
 const newDraft=now.load(clone(base));fillBefore(now,newDraft);assert(now.setDraft(newDraft,historical));assert.equal(newDraft.active.draftRevision,1);backupRoundTrip(newDraft);
 const loaded=now.load(newDraft);assert(now.answer(loaded,'qcm',correct,historical));assert.equal(loaded.active.answers.at(-1).gradingRevision,1);assert.equal(now.outcome(loaded.active.answers.at(-1)),'wrong');assert(!Object.hasOwn(loaded.active,'draftRevision'));backupRoundTrip(loaded);
 // Tamper guards: neither version marker not in the whitelist nor mismatched draft is valid.
 const tampered=clone(fresh);tampered.active.answers.at(-1).gradingRevision=99;assert.throws(()=>now.load(tampered));wrongBackup(tampered);
 const tamperedDraft=clone(newDraft);tamperedDraft.active.draftRevision=99;assert.throws(()=>now.load(tamperedDraft));wrongBackup(tamperedDraft);
 const wrongKey=clone(fresh);wrongKey.active.answers.at(-1).choice=historical;assert.throws(()=>now.load(wrongKey));wrongBackup(wrongKey);
 count++;
}
console.log('PASS revised V55 key across '+count+' actual programmes, archived outcomes/queues, draft resume, new answers, and global backup');
// S15Q10: corrected hand, unchanged key. No historical grade is revised.
const handId='SEF-L27-001',hand=['9','8','7','5'];
const rawLive=require('./quizz-catalogue-live.cjs').readLive();
const meta=clone(require('../quizz-prerequis.js'));
const editorial=require('../quizz-editorial-s1.js'),revisions=require('../quizz-revisions-v17.js');
const prepared=revisions.prepare(editorial.prepare(clone(rawLive.exercises),meta),meta.byId);
const q=prepared.find(x=>x.id===handId);
const v55raw=require('../v55-src/012.json').exercises.find(x=>x.id===handId);
for(const card of [q,v55raw,data.cards[handId]]){
 assert.deepEqual(card.hand[0],hand);
 assert.equal(card.hand.flat().reduce((n,c)=>n+({A:4,R:3,D:2,V:1}[c]||0),0),16);
 assert.equal(card.h,16);assert.equal(card.answer,'Passe');assert.match(card.explain,/16 H/);assert.doesNotMatch(card.explain,/17 H|V987/);
}
assert.match(data.explanationOverrides[handId],/16 H/);
assert.match(editorial.diagnosticView(q).explain,/16 H/,'old signed diagnostic must not replace the new explanation');
assert.doesNotMatch(editorial.diagnosticView(q).explain,/17 H|V987/);
const historicalHand=clone(data.cards);historicalHand[handId].hand[0]=['V','9','8','7'];historicalHand[handId].h=17;historicalHand[target].answer=historical;historicalHand["SEF-L19-005"].answer="4♣";
const handPlans=new Map(Object.values(data).filter(x=>x?.id&&x.blocks&&x.blocks.some(b=>b.ids.includes(handId))).map(p=>[p.id,p]));
for(const program of handPlans.values()){
 const old=oldModule.createFixedEngine(program,historicalHand),now=nowModule.createFixedEngine(program,data.cards),s=old.empty();
 const block=program.blocks.findIndex(b=>b.ids.includes(handId));
 for(let b=0;b<=block;b++){
  assert(old.start(s,'main'));
  for(const id of s.active.ids){
   // Previous content used 3♣ for the separately revised card.
   const expected=id===target?historical:old.cards[id].answer;
   const choice=id===handId?'1SA':expected;
   assert(old.answer(s,id===handId?'qcm':'free',choice));
  }
  assert(old.finish(s));
 }
 same(now.load(s),s);same(now.facts(s),old.facts(s));backupRoundTrip(s);
}
console.log('PASS corrected hand 16 H in Libre/V55, Passe unchanged, historic journals in '+handPlans.size+' programmes');
// Archived guided variant: corrected 13 HL opening and preventive fit raise.
const variantId='QPJB-V35-S58Q3',variant=data.cards[variantId];
assert.deepEqual(variant.hand,[['R','8','3'],['A','D','10','9','7','4'],['D','6','2'],['5']]);
assert.equal(variant.hand.flat().length,13);
const h=variant.hand.flat().reduce((n,c)=>n+({A:4,R:3,D:2,V:1}[c]||0),0);
assert.equal(h,11);assert.equal(h+Math.max(0,variant.hand[1].length-4),13);
assert.equal(h+2+2,15);assert.equal(variant.h,11);assert.equal(variant.answer,'3♥');assert(variant.choices.includes('3♥'));
assert.match(variant.explain,/13 HL/);assert.match(variant.explain,/15 HLD/);assert.equal(variant.visibleContext,'Vulnérabilité favorable.');
const variantPlans=new Map(Object.values(data).filter(x=>x?.id&&x.blocks&&x.blocks.some(b=>b.ids.includes(variantId))).map(p=>[p.id,p]));
const previousVariant=clone(historicalHand);previousVariant[variantId].hand[0]=['V','8','3'];previousVariant[variantId].h=9;
for(const program of variantPlans.values()){
 const old=oldModule.createFixedEngine(program,previousVariant),now=nowModule.createFixedEngine(program,data.cards),s=old.empty();
 const block=program.blocks.findIndex(b=>b.ids.includes(variantId));
 for(let b=0;b<=block;b++){
  assert(old.start(s,'main'));
  for(const id of s.active.ids){
   const expected=id===target?historical:old.cards[id].answer;
   const choice=id===variantId?'Passe':expected;
   assert(old.answer(s,id===variantId?'qcm':'free',choice));
  }
  assert(old.finish(s));
 }
 same(now.load(s),s);same(now.facts(s),old.facts(s));backupRoundTrip(s);
}
console.log('PASS corrected archived variant 11 H/13 HL/15 HLD and preserved history in '+variantPlans.size+' programmes');
// Archived specific Michaels cue-bid: 5+5 known, no inferred sixth Heart.
const michaelId='QPJB-V35-S53Q4',michaels=data.cards[michaelId];
assert.deepEqual(michaels.hand,[['R','7','3'],['A','D','V','8','5'],['D','10','9','2'],['4']]);
const mh=michaels.hand.flat().reduce((n,c)=>n+({A:4,R:3,D:2,V:1}[c]||0),0);
assert.equal(mh,12);assert.equal(michaels.hand.flat().length,13);assert.equal(michaels.h,12);assert.equal(mh+2+3,17);
assert.equal(michaels.answer,'2♠');assert(michaels.choices.includes('2♠'));assert.match(michaels.auction[1],/cinq Piques et cinq Trèfles/);assert.match(michaels.explain,/17 HLD/);assert.match(michaels.explain,/fit au moins dixième/);
assert.match(michaels.explain,/cue-bid économique fitté et forcing de manche/);assert.match(michaels.explain,/trop fort.*Splinter/);
const michaelPlans=new Map(Object.values(data).filter(x=>x?.id&&x.blocks&&x.blocks.some(b=>b.ids.includes(michaelId))).map(p=>[p.id,p]));
for(const program of michaelPlans.values()){
 const old=oldModule.createFixedEngine(program,previousVariant),now=nowModule.createFixedEngine(program,data.cards),s=old.empty();
 const block=program.blocks.findIndex(b=>b.ids.includes(michaelId));
 for(let b=0;b<=block;b++){
  assert(old.start(s,'main'));
  for(const id of s.active.ids){
   const expected=id===target?historical:old.cards[id].answer;
   const choice=id===michaelId?'3♣':expected;
   assert(old.answer(s,id===michaelId?'qcm':'free',choice));
  }
  assert(old.finish(s));
 }
 same(now.load(s),s);same(now.facts(s),old.facts(s));backupRoundTrip(s);
}
console.log('PASS Michaels fit 10+, 12 H/17 HLD, 2♠ forcing and preserved history in '+michaelPlans.size+' archived programmes');

// Same situation in the primary SEF catalogue. Historic 4♣ remains valid in
// the historical journal; only a new answer uses 2♠.
const parentId='SEF-L19-005',parent=data.cards[parentId];
assert.equal(parent.answer,'2♠');assert.equal(parent.h,12);assert.deepEqual(parent.hand,michaels.hand);
assert.match(parent.explain,/17 HLD/);assert.match(parent.explain,/Splinter/);
for(const card of [prepared.find(x=>x.id===parentId),require('../v55-src/012.json').exercises.find(x=>x.id===parentId)]){
 assert.equal(card.answer,'2♠');assert.deepEqual(card.hand,parent.hand);assert.equal(card.h,12);assert.match(card.explain,/17 HLD/);
}
const parentPlans=new Map(Object.values(data).filter(x=>x?.id&&x.blocks&&x.blocks.some(b=>b.ids.includes(parentId))).map(p=>[p.id,p]));
for(const program of parentPlans.values()){
 const old=oldModule.createFixedEngine(program,oldCards),now=nowModule.createFixedEngine(program,data.cards),base=old.empty();
 const block=program.blocks.findIndex(b=>b.ids.includes(parentId));
 for(let b=0;b<=block;b++){
  assert(old.start(base,'main'));
  for(const id of base.active.ids){
   if(id===parentId)break;
   assert(old.answer(base,'free',old.cards[id].answer));
  }
  if(b<block)assert(old.finish(base));
 }
 assert.equal(base.active.ids[base.active.answers.length],parentId);
 let historicalState=clone(base);assert(old.answer(historicalState,'free','4♣'));fillAfter(old,historicalState);
 same(now.load(historicalState),historicalState);same(now.facts(historicalState),old.facts(historicalState));backupRoundTrip(historicalState);
 let oldDraft=clone(base);oldDraft.active.draft='2♠';let loaded=now.load(oldDraft);
 same(loaded,oldDraft);assert(now.answer(loaded,'qcm','4♣','2♠'));assert(!Object.hasOwn(loaded.active.answers.at(-1),'gradingRevision'));backupRoundTrip(loaded);
 let fresh=now.load(clone(base));assert(!now.answer(fresh,'free','4♣'));assert(now.answer(fresh,'free','2♠'));
 assert.equal(fresh.active.answers.at(-1).gradingRevision,1);assert.equal(now.outcome(fresh.active.answers.at(-1)),'correct');backupRoundTrip(fresh);same(now.load(fresh),fresh);
 let wrong=now.load(clone(base));assert(now.answer(wrong,'qcm','4♣'));assert.equal(now.outcome(wrong.active.answers.at(-1)),'wrong');backupRoundTrip(wrong);
}
console.log('PASS parent Michaels harmonized in Libre and '+parentPlans.size+' archived programmes; old grade/draft preserved, new key and backup verified');
