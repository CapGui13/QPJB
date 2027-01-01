'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const d=require('../v55-src/039.json');const root=require('node:path').resolve(__dirname,'..'),{execFileSync}=require('node:child_process');
const read=v=>{const c=vm.createContext({});vm.runInContext(v==='base'?execFileSync('git',['show','cf40d549150eaa8ae74152cef4d1b2225ce34733:qpjb-fixed-engine-v55.js'],{cwd:root,encoding:'utf8'}):fs.readFileSync(root+'/qpjb-fixed-engine-v55.js','utf8'),c);return c;};
const old=read('base'),now=read('candidate'),O=old.createFixedEngine(d.program,d.cards),E=now.createFixedEngine(d.program,d.cards),B=require('../qpjb-progress-backup.js'),BO=(()=>{const m={exports:{}};vm.runInNewContext(execFileSync('git',['show','cf40d549150eaa8ae74152cef4d1b2225ce34733:qpjb-progress-backup.js'],{cwd:root,encoding:'utf8'}),{module:m,globalThis:{},Date,JSON,Map,Set});return m.exports})();
const J=x=>JSON.parse(JSON.stringify(x));const same=(a,b)=>assert.deepEqual(J(a),J(b));
const mapping=J(vm.runInContext('fixedConceptDataV3',now)),v1=J(vm.runInContext('fixedConceptDataV1',now)),fine=require('../docs/concept-v3-review.json').criteria;
const p3=fs.readFileSync(root+'/scripts/qpjb-concept-policy-v3.cjs','utf8').trimEnd();for(const n of ['qpjb-fixed-engine-v55.js','qpjb-progress-backup.js'])assert(fs.readFileSync(root+'/'+n,'utf8').includes(p3));
const norm=a=>JSON.stringify(a.filter(s=>!/^Adversaire\s*:\s*Passe(?:\s|$)/.test(s)).map(s=>s.replace(/[♠♥]/g,'M').replace(/[♣♦]/g,'m').replace(/\b(?:Piques?|Cœurs?|Coeurs?|Carreaux?|Trèfles?)\b/gi,'couleur')));
const ctx=new Map(),hands=new Map();for(const [id,r] of Object.entries(v1.rows)){ctx.set(norm(d.cards[id].auction),r[2]);hands.set(d.cards[id].hand.map(s=>s.join(',')).sort().join('|'),r[4]);}
for(const [id,r] of Object.entries(mapping.rows)){
 const q=d.cards[id],orig=v1.rows[id];assert(q);assert.equal(r[2],ctx.get(norm(q.auction)));assert.equal(r[3],q.difficulty);const h=q.hand.map(s=>s.join(',')).sort().join('|');if(hands.has(h))assert.equal(r[4],hands.get(h));else hands.set(h,r[4]);
 if(orig) same(r.slice(1),orig.slice(1));else assert(fine[id]);
 if(fine[id]) assert.equal(r[0],fine[id]);
}
assert.equal(new Set(hands.values()).size,hands.size);
function backupParse(s,backup=B){const value=JSON.stringify(s),payload={format:backup.FORMAT,version:backup.VERSION,createdAt:new Date().toISOString(),entries:[{key:'qpjb-preview-v55:qpjb-fixed-interface-v53',value}]};assert.equal(backup.parse(JSON.stringify(payload)).entries[0].value,value)}
function answer(e,s,wrong=false,skip=false){const id=s.active.ids[s.active.answers.length],q=e.cards[id],key=e.answerFor(id,e.currentRevision(id));assert(e.answer(s,skip?'skip':wrong?'qcm':'free',skip?null:wrong?q.choices.find(x=>x!==key):key));}
function all(e,s,fail){for(let i=0;i<s.active.ids.length;i++)answer(e,s,fail(i));assert(e.finish(s));}
function check(s){const p=J(E.conceptPlan(s)),f=E.facts(s),taught=new Set(s.history.filter(x=>x.kind==='main').flatMap(x=>x.ids)),pending=new Set(f.pending),ids=p.ids;
 assert(ids.length<=10);assert.equal(ids.length,new Set(ids).size);
 if(p.pairs.length){assert.equal(ids.length,Math.min(f.pending.length,10));assert(p.pairs.length<=3);same(ids.filter(id=>pending.has(id)).sort(),J(f.pending.slice(0,ids.length-p.pairs.length)).sort())}
 for(const pair of p.pairs){const a=mapping.rows[pair.source],b=mapping.rows[pair.analogue];assert(pending.has(pair.source)&&!pending.has(pair.analogue)&&taught.has(pair.analogue));assert.equal(a[0],b[0]);assert.equal(a[2],b[2]);assert.notEqual(a[1],b[1]);assert.notEqual(a[4],b[4]);assert(b[3]<=a[3]);assert(ids.indexOf(pair.source)-ids.indexOf(pair.analogue)>=3);if(fine[pair.source])assert.equal(fine[pair.source],fine[pair.analogue]);}
 return p;
}
let count={oldHistories:0,oldV2:0,newV3:0,newExact:0,pairs:0,newAdditions:0,reviewedPairs:0,active:0,complete:0,oldRestored:0};
for(let profile=0;profile<6;profile++){
 let s=O.empty();
 for(let b=0;b<O.blocks.length;b++){
  assert(O.start(s,'main'));all(O,s,i=>((i*17+b*13+profile*7)%11)<(profile%4+2));
  count.oldHistories++;same(E.load(s),s);same(E.facts(s),O.facts(s));same(E.conceptPlan(s,2),O.conceptPlan(s,2));
  if(!O.facts(s).allowed)continue;
  const legacy=O.load(s);assert(O.start(legacy,'remedy'));if(legacy.active.remedyPolicy==='concept-v2')count.oldV2++;
  answer(O,legacy,true);same(E.load(legacy),legacy);backupParse(legacy);backupParse(legacy,BO);count.oldRestored++;
  while(legacy.active.answers.length<legacy.active.ids.length)answer(O,legacy,false);
  assert(O.finish(legacy));same(E.load(legacy),legacy);backupParse(legacy);same(E.facts(legacy),O.facts(legacy));
  const cand=E.load(s),p=check(cand);assert(E.start(cand,'remedy'));assert.equal(cand.active.ids.length,Math.min(E.facts(s).pending.length,10));
  if(p.pairs.length){assert.equal(cand.active.remedyPolicy,'concept-v3');same(cand.active.ids,p.ids);count.newV3++;count.pairs+=p.pairs.length;count.newAdditions+=p.pairs.filter(x=>!v1.rows[x.source]||!v1.rows[x.analogue]).length;count.reviewedPairs+=p.pairs.filter(x=>fine[x.source]).length}
  else {assert(!Object.hasOwn(cand.active,'remedyPolicy'));same(cand.active.ids,O.expected(s,'legacy-remedy'));count.newExact++;}
  // Mid-lot restore, then no retest validation for skipped source.
  answer(E,cand,false);same(E.load(cand),cand);backupParse(cand);count.active++;
  while(cand.active.answers.length<cand.active.ids.length)answer(E,cand,false,true);
  assert(E.finish(cand));same(E.load(cand),cand);backupParse(cand);count.complete++;
  if(b%3===0){s=legacy;} // actual V2 histories, including prior remediations
 }
}
console.log(JSON.stringify(count));
const basic=O.empty();assert(O.start(basic,'main'));all(O,basic,i=>i<5);
const targeted=E.load(basic),plan=J(E.conceptPlan(targeted));assert(plan.pairs.length);assert(E.start(targeted,'remedy'));assert.equal(targeted.active.remedyPolicy,'concept-v3');
const one=plan.pairs[0];while(targeted.active.ids[targeted.active.answers.length]!==one.analogue)answer(E,targeted,false,true);
answer(E,targeted,false);same(E.load(targeted),targeted);backupParse(targeted);
for(const act of [x=>{x.active.remedyPolicy='concept-v999'},x=>{delete x.active.remedyPolicy},x=>{[x.active.ids[0],x.active.ids[1]]=[x.active.ids[1],x.active.ids[0]]}]){const bad=J(targeted);act(bad);assert.throws(()=>E.load(bad));assert.throws(()=>backupParse(bad));}
while(targeted.active.answers.length<targeted.active.ids.length)answer(E,targeted,false,true);assert(E.finish(targeted));assert(E.facts(targeted).pending.includes(one.source));backupParse(targeted);same(E.load(targeted),targeted);
console.log('PASS source not falsely validated, tampered marker/order rejected by both validators');
