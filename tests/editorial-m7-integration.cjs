'use strict';
// M7 #584: reproduce the complete editorial application from immutable source.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='792e0e31c26b291649e5e45f065bb828a9abd191';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const parse=h=>JSON.parse(h.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const before=parse(cp.execFileSync('git',['show',base+':quizz.html'],{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}));
// The approved M7 catalogue is an immutable Git object. Later HTML/UI releases
// need not retain its byte-identical shell. Compare the entire embedded object,
// permitting only the observed V22 -> V23 family relabel and the two
// independently pinned, explicitly reviewed changes below.
const after=parse(cp.execFileSync('git',['cat-file','blob','d8bf41c35a9307ffa2525c4671474bacb116a654'],{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024})),ed=require('../quizz-editorial-s1.js');
const current=parse(read('quizz.html')),expectedCurrent=structuredClone(after);
const relabel=expectedCurrent.exercises.find(q=>q.id==='SEF-L05-014');
assert.equal(relabel.caseFamily,'V22-1m-contre-punitif-sur-intervention-1SA-10H');
relabel.caseFamily='V23-1m-contre-punitif-sur-intervention-1SA-10H';
// The reviewed candidate is an immutable blob, not a mutable manifest or
// a projection of today's HTML. Only the exact authorised fields may differ.
const reviewed=parse(cp.execFileSync('git',['cat-file','blob','22bb64932d94e3c3097d10b9573a863da3fc4c02'],{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}));
const reviewedFields=new Map([
 ['SEF-L19-005',['answer','explain']],
 ['SEF-L27-001',['difficultyReason','explain','h','hand']]
]);
const {isDeepStrictEqual}=require('node:util');
for(const [id,fields] of reviewedFields){
 const index=expectedCurrent.exercises.findIndex(q=>q.id===id);
 assert(index>=0,id+' missing M7 exercise');
 assert.equal(reviewed.exercises.filter(q=>q.id===id).length,1,id+' exact reviewed ID');
 const prior=expectedCurrent.exercises[index],replacement=reviewed.exercises.find(q=>q.id===id);
 const changed=[...new Set([...Object.keys(prior),...Object.keys(replacement)])].filter(k=>!isDeepStrictEqual(prior[k],replacement[k])).sort();
 assert.deepEqual(changed,fields,id+' only approved fields changed');
 expectedCurrent.exercises[index]=structuredClone(replacement);
}
require('./durable-m6-approved-20261231.cjs').applyApproved(expectedCurrent);
assert.deepEqual(current,expectedCurrent,'Current embedded catalogue differs from M7 beyond the explicit, immutable published corrections');
assert.equal(before.exercises.length,3000);assert.equal(after.exercises.length,3000);
const sorted=before.exercises.map(q=>q.id).sort(),expected=new Map(before.exercises.map(q=>[q.id,q.explain])),seen=new Set();
assert.equal(new Set(sorted).size,3000);
for(let i=1;i<=5;i++){
 const raw=JSON.parse(read('audits/refonte-editoriale/lot-'+i+'.json')),p=raw.byId??raw;
 if(raw.byId){assert.equal(raw.base,base);assert.equal(raw.lot,i);assert.deepEqual(raw.range,[(i-1)*600+1,i*600]);}
 assert.deepEqual(Object.keys(p),sorted.slice((i-1)*600,i*600));
 for(const [id,v] of Object.entries(p)){
  assert(!seen.has(id),id);seen.add(id);
  assert.deepEqual(Object.keys(v).sort(),i<=2?['newExplain','oldExplain']:['new','old']);
  assert.equal(v.oldExplain??v.old,expected.get(id),id);
  const next=v.newExplain??v.new;assert.equal(typeof next,'string');assert(next.trim(),id);expected.set(id,next);
 }
}
assert.equal(seen.size,3000);
const edits=JSON.parse(read('audits/refonte-editoriale/harmonisation-m7.json'));
for(const [id,v] of Object.entries(edits)){assert(!ed.ids.includes(id),'V5 priority');assert.equal(v.old,expected.get(id),id);assert(v.new.trim());expected.set(id,v.new);}
const rawV5Ids=ed.ids.filter(id=>expected.has(id));
assert.equal(rawV5Ids.length,7);
for(const id of rawV5Ids){
 const i=ed.ids.indexOf(id);
 // Obtain exact V5 explanation from the effective module, with a copy of prerequisites.
 const prerequisites={byId:structuredClone(require('../quizz-prerequis.js').byId)};
 const effective=ed.prepare(before.exercises,prerequisites);
 expected.set(id,effective.find(q=>q.id===id).explain);
 assert(i>=0);
}
const unchanged=[];
for(let i=0;i<before.exercises.length;i++){
 const {explain:a,...restA}=before.exercises[i],{explain:b,...restB}=after.exercises[i];
 assert.deepEqual(restA,restB,restA.id+' other fields');
 assert.equal(b,expected.get(restA.id),restA.id+' explanation');
 assert.deepEqual(ed.diagnosticView(after.exercises[i]),before.exercises[i],restA.id+' diagnostic evidence');
 if(a!==b){const q=after.exercises[i];for(const altered of [{...q,explain:q.explain+' !'},{...q,answer:'9SA'},{...q,context:q.context+' !'},{...q,choices:[...q.choices,'9SA']},{...q,hand:[]}])assert.equal(ed.diagnosticView(altered),altered,'fail closed '+q.id);}
 if(a===b)unchanged.push(restA.id);
}
assert.deepEqual(unchanged,['SEF-Q685-D-146']);
const {exercises:oldEx,...oldMeta}=before,{exercises:newEx,...newMeta}=after;
assert.deepEqual(oldMeta,newMeta);
const chars=x=>x.exercises.reduce((n,q)=>n+q.explain.length,0);
console.log('PASS M7: 3000 unique IDs; all five patches; 7 V5 priorities; '+Object.keys(edits).length+' harmonisations; all other fields unchanged; '+chars(before)+' -> '+chars(after)+' characters.');
