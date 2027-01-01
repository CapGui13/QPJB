'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'..');
const base='d0fbe79c48061fa798455586578d8d042f6780b5';
const source=fs.readFileSync(root+'/qpjb-fixed-engine-v55.js','utf8');
const previous=execFileSync('git',['show',base+':qpjb-fixed-engine-v55.js'],{cwd:root,encoding:'utf8'});
const loadModule=code=>{const c=vm.createContext({});vm.runInContext(code,c);return c;};
const old=loadModule(previous),now=loadModule(source),v1=loadModule(execFileSync('git',['show','64bb1b7101745430ba9193c1a56e017628455ea0:qpjb-fixed-engine-v55.js'],{cwd:root,encoding:'utf8'}));
const data=require('../v55-src/039.json');
// Preserve V2's original certification; V3 is certified independently, including V2 replay.
const v2=loadModule(execFileSync('git',['show','cf40d549150eaa8ae74152cef4d1b2225ce34733:qpjb-fixed-engine-v55.js'],{cwd:root,encoding:'utf8'}));
const E=v2.createFixedEngine(data.program,data.cards),O=old.createFixedEngine(data.program,data.cards),V1=v1.createFixedEngine(data.program,data.cards);
const J=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>assert.deepEqual(J(a),J(b));
const mapping=J(vm.runInContext('fixedConceptDataV1',now));
const backup=require('../qpjb-progress-backup.js'),key='qpjb-preview-v55:qpjb-fixed-interface-v53';
for(const version of [1,2]){const canonical=fs.readFileSync(root+'/scripts/qpjb-concept-policy-v'+version+'.cjs','utf8').trimEnd();for(const name of ['qpjb-fixed-engine-v55.js','qpjb-progress-backup.js'])assert(fs.readFileSync(root+'/'+name,'utf8').includes(canonical),'Duplicated frozen selector diverged: '+name);}
function backupParse(s){const value=JSON.stringify(s),payload={format:backup.FORMAT,version:backup.VERSION,createdAt:new Date().toISOString(),entries:[{key,value}]};assert.equal(backup.parse(JSON.stringify(payload)).entries[0].value,value)}

const planIds=data.program.blocks.flatMap(x=>x.ids);
assert.equal(planIds.length,780);
assert.equal(new Set(planIds).size,780);
assert.equal(mapping.planId,data.program.id);
const registry=require('../quizz-apprentissage-concepts.js');
const norm=a=>JSON.stringify(a.filter(s=>!/^Adversaire\s*:\s*Passe(?:\s|$)/.test(s)).map(s=>s.replace(/[♠♥]/g,'M').replace(/[♣♦]/g,'m').replace(/\b(?:Piques?|Cœurs?|Coeurs?|Carreaux?|Trèfles?)\b/gi,'couleur')));
const contexts=new Map(),hands=new Map();
const manual=new Set(['SEF-Q685-B-004','SEF-Q400-A-018','SEF-EDITORIAL-S1-V15-20H','SEF-EDITORIAL-S1-V5-07','SEF-Q400-A-010','SEF-EDITORIAL-S1-V5-09','SEF-Q400-B-005','SEF-Q400-D-023']);
for(const [id,r] of Object.entries(mapping.rows)){
 const q=data.cards[id],m=registry.classify(id);assert(q&&planIds.includes(id));const context=norm(q.auction),hand=q.hand.map(x=>x.join(',')).sort().join('|');if(!contexts.has(context))contexts.set(context,contexts.size);if(!hands.has(hand))hands.set(hand,hands.size);assert.equal(r[2],contexts.get(context));assert.equal(r[3],q.difficulty);assert.equal(r[4],hands.get(hand));
 if(!manual.has(id)){assert.equal(r[0],m.concept);assert.equal(r[1],m.family);assert.equal(q.answer,m.answer);assert.equal(norm(JSON.parse(m.contextKey)),context);}
}
function wrong(e,s){const id=s.active.ids[s.active.answers.length],q=e.cards[id],key=e.answerFor(id,e.currentRevision(id));assert(e.answer(s,'qcm',q.choices.find(x=>x!==key)));}
function correct(e,s){const id=s.active.ids[s.active.answers.length];assert(e.answer(s,'free',e.answerFor(id,e.currentRevision(id))));}
function all(e,s,fail){for(let i=0;i<s.active.ids.length;i++)fail(i)?wrong(e,s):correct(e,s);assert(e.finish(s));}
function skip(e,s){assert(e.answer(s,'skip',null));}
function testPlan(s){
 const f=E.facts(s),p=E.conceptPlan(s),taught=new Set(s.history.filter(x=>x.kind==='main').flatMap(x=>x.ids)),pending=new Set(f.pending),ids=J(p.ids);
 assert(ids.length<=10);assert.equal(ids.length,new Set(ids).size);
 if(p.pairs.length){
  assert.equal(ids.length,Math.min(f.pending.length,10),'same visible length as exact remedy');
  assert(p.pairs.length<=3);
  assert.deepEqual(ids.filter(id=>pending.has(id)).sort(),J(f.pending.slice(0,ids.length-p.pairs.length)).sort(),'oldest source retests remain selected');
 }
 for(const pair of p.pairs){
  const a=mapping.rows[pair.source],b=mapping.rows[pair.analogue];
  assert(pending.has(pair.source));assert(!pending.has(pair.analogue));assert(taught.has(pair.analogue));
  assert.equal(a[0],b[0]);assert.equal(a[2],b[2]);assert.notEqual(a[1],b[1]);assert.notEqual(a[4],b[4]);assert(b[3]<=a[3]);assert(ids.indexOf(pair.source)-ids.indexOf(pair.analogue)>=3,'two intervening questions, analogue first');
 }
 return p;
}
// S1: same five slots and single familiar analogue; no student control.
const s=O.empty();assert(O.start(s,'main'));all(O,s,i=>i<5);const original=JSON.stringify(s);
same(E.load(s),s);same(E.facts(s),O.facts(s));same(E.expected(s,'legacy-remedy'),O.expected(s,'remedy'));
const p=testPlan(s);
assert.equal(p.pairs.length,1);assert.equal(p.ids.length,5);
const clone=E.load(s);assert(E.start(clone,'remedy'));assert.equal(clone.active.remedyPolicy,'concept-v2');same(clone.active.ids,p.ids);same(E.load(clone),clone);backupParse(clone);
const analogue=p.pairs[0].analogue,sourceId=p.pairs[0].source;
while(clone.active.ids[clone.active.answers.length]!==analogue)skip(E,clone);
correct(E,clone);same(E.load(clone),clone);backupParse(clone);
const corrupted=J(clone);corrupted.active.remedyPolicy='concept-v999';assert.throws(()=>E.load(corrupted));assert.throws(()=>backupParse(corrupted));
const unmarked=J(clone);delete unmarked.active.remedyPolicy;assert.throws(()=>E.load(unmarked));assert.throws(()=>backupParse(unmarked));
const reordered=J(clone);[reordered.active.ids[0],reordered.active.ids[1]]=[reordered.active.ids[1],reordered.active.ids[0]];assert.throws(()=>E.load(reordered));assert.throws(()=>backupParse(reordered));
while(clone.active.answers.length<clone.active.ids.length)skip(E,clone);
assert(E.finish(clone));assert(E.facts(clone).pending.includes(sourceId),'a correct analogue cannot validate the original even after finishing');same(E.load(clone),clone);backupParse(clone);same(E.facts(clone).pending,E.facts(s).pending);assert.equal(JSON.stringify(s),original);
const archived=O.load(s);assert(O.start(archived,'remedy'));wrong(O,archived);same(E.load(archived),archived);backupParse(archived);while(archived.active.answers.length<archived.active.ids.length)correct(O,archived);assert(O.finish(archived));same(E.load(archived),archived);same(E.facts(archived),O.facts(archived));backupParse(archived);
const candidateV1=V1.load(s);assert(V1.start(candidateV1,'concept'));wrong(V1,candidateV1);same(E.load(candidateV1),candidateV1);backupParse(candidateV1);while(candidateV1.active.answers.length<candidateV1.active.ids.length)correct(V1,candidateV1);assert(V1.finish(candidateV1));same(E.load(candidateV1),candidateV1);same(E.facts(candidateV1),V1.facts(candidateV1));backupParse(candidateV1);
const noAnalogue=O.empty();assert(O.start(noAnalogue,'main'));all(O,noAnalogue,()=>true);assert.equal(testPlan(noAnalogue).pairs.length,0);const expectedExact=O.expected(noAnalogue,'remedy');assert(E.start(noAnalogue,'remedy'));assert(!Object.hasOwn(noAnalogue.active,'remedyPolicy'));same(noAnalogue.active.ids,expectedExact);same(E.load(noAnalogue),noAnalogue);backupParse(noAnalogue);
const totals={histories:0,eligible:0,withAnalogue:0,fallback:0,analogues:0,sourceRetests:0,legacyChecks:0,candidateRestorations:0};
for(let pattern=0;pattern<5;pattern++){
 const oldState=O.empty();
 for(let pos=0;pos<E.blocks.length;pos++){
  assert(O.start(oldState,'main'));
  all(O,oldState,i=>pattern===0?i<5:pattern===1?(i+pos)%3===0:pattern===2?(i+2*pos)%4===0:pattern===3?(i+pos)%2===0:(i*17+pos*13)%11<4);
  const x=E.load(oldState);same(x,oldState);same(E.facts(x),O.facts(oldState));same(E.expected(x,'legacy-remedy'),O.expected(oldState,'remedy'));totals.legacyChecks+=3;
  const f=E.facts(x);totals.histories++;
  if(!f.allowed)continue;totals.eligible++;
  const q=testPlan(x);assert(E.start(x,'remedy'));assert.equal(x.active.ids.length,Math.min(f.pending.length,10));
  if(!q.pairs.length){totals.fallback++;same(x.active.ids,O.expected(oldState,'remedy'));assert(!Object.hasOwn(x.active,'remedyPolicy'));}
  else{totals.withAnalogue++;totals.analogues+=q.pairs.length;totals.sourceRetests+=q.ids.filter(id=>f.pending.includes(id)).length;assert.equal(x.active.remedyPolicy,'concept-v2');same(x.active.ids,q.ids);}
  same(E.load(x),x);backupParse(x);totals.candidateRestorations++;
  all(E,x,i=>i%4===0);same(E.load(x),x);backupParse(x);totals.candidateRestorations++;
  assert.equal(E.facts(x).cursor,f.cursor);same(E.facts(x).next,f.next);
 }
}
// Rolling practice: sparse mistakes, correct independent retests, all omitted
// originals must remain in the queue until individually passed.
const rolling={profiles:3,main:0,remedies:0,targeted:0,fallback:0,omittedStillPending:0};
for(let pattern=0;pattern<3;pattern++){
 const x=E.empty();
 function remedy(){
  const f=E.facts(x),q=testPlan(x);assert(E.start(x,'remedy'));rolling.remedies++;
  if(q.pairs.length)rolling.targeted++;else rolling.fallback++;
  const before=J(f.pending),selected=J(x.active.ids);
  all(E,x,()=>false);
  same(E.facts(x).pending,before.filter(id=>!selected.includes(id)));
  rolling.omittedStillPending+=before.filter(id=>!selected.includes(id)).length;
  same(E.load(x),x);backupParse(x);
 }
 for(let pos=0;pos<E.blocks.length;pos++){
  assert(E.start(x,'main'));all(E,x,i=>pattern===0?(i+pos)%7===0:pattern===1?(i+2*pos)%5===0:(i*17+pos*13)%11<3);rolling.main++;
  if(E.facts(x).allowed)remedy();
 }
 let bound=20;while(E.facts(x).allowed&&bound-->0)remedy();
 assert(bound>0);assert.equal(E.facts(x).pending.length,0);assert.equal(E.facts(x).cursor,78);
}
const remaining={mapped:Object.keys(mapping.rows).length,concepts:new Set(Object.values(mapping.rows).map(r=>r[0])).size};
// Each source at its position, assuming only it failed plus four other
// unmapped/other-notion errors. Census of distinct alternatives in past blocks.
let census=0;
for(const [i,id] of planIds.entries()){
 const r=mapping.rows[id];if(!r)continue;
 const previous=planIds.slice(0,Math.floor(i/10)*10+10);
 if(previous.some(x=>{const a=mapping.rows[x];return x!==id&&a&&a[0]===r[0]&&a[2]===r[2]&&a[1]!==r[1]&&a[4]!==r[4]&&a[3]<=r[3]}))census++;
}
console.log('CONCEPT_REMEDY_PASS',JSON.stringify({remaining,census,totals,rolling,firstSession:J(p)}));
