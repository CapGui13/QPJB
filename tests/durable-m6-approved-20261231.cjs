'use strict';
// Exact published corrections in PR #767. Only this dated, immutable review
// is admitted to the historical M7 oracle. Never project unreviewed content.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {isDeepStrictEqual}=require('node:util');
const root=path.resolve(__dirname,'..');
const readBlob=sha=>cp.execFileSync('git',['cat-file','blob',sha],{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const parse=h=>JSON.parse(h.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const RAW_FIELDS=new Map([
 ['SEF-V44-067',['explain']],['SEF-V44-068',['explain']],['SEF-C2-001',['explain']],
 ['SEF-L36-005',['auction']],['SEF-Q685-C-027',['explain']]
]);
const OVERLAY_IDS=['SEF-V44-067','SEF-V44-068','SEF-C2-001','SEF-Q685-C-027','SEF-L08-023','V2-M4-026'];
function review(){
 const prior=parse(readBlob('d8bf41c35a9307ffa2525c4671474bacb116a654'));
 // Published commit e3a9a524431db4bac2c4fac74303dfcfe2e1e8f5 (PR #767).
 const approved=parse(readBlob('3c0fc0532f84771d248a93c01624aba94dff1a0e'));
 const byId=c=>new Map(c.exercises.map(q=>[q.id,q]));
 const a=byId(prior),b=byId(approved);
 assert.equal(a.size,3000);assert.equal(b.size,3000);
 assert.deepEqual([...a.keys()],[...b.keys()],'Published #767 preserves all catalogue IDs and order');
 const {exercises:ae,...am}=prior,{exercises:be,...bm}=approved;
 assert.deepEqual(am,bm,'Published #767 preserves catalogue metadata');
 const rows=new Map();
 for(const [id,fields] of RAW_FIELDS){
  const before=a.get(id),after=b.get(id);assert(before&&after,id+' exists');
  const changed=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>!isDeepStrictEqual(before[k],after[k])).sort();
  assert.deepEqual(changed,fields,id+' exact approved fields');
  rows.set(id,{before,after});
 }
 return rows;
}
function verifyOverlay(){
 const before=readBlob('002e26886931b1796b14e1259b1e1fa8a093a678').split('\n');
 const after=readBlob('afc6108e26271723de0cd91b68a931c725af8704').split('\n');
 assert.equal(before.length,after.length,'#767 overlay line count unchanged');
 const diffs=before.flatMap((line,i)=>line===after[i]?[]:[{before:line,after:after[i],i}]);
 assert.equal(diffs.length,OVERLAY_IDS.length,'#767 overlay exact change count');
 const seen=new Set();
 for(const d of diffs){
  // Four single-line editorialV35 values contain the ID in the changed line.
  // Two editorialV36 values are immediately below their unchanged ID.
  const key=(d.before.match(/^\s*"([^"]+)":\s*"/)||[])[1];
  const id=key==='explain'?(before[d.i-1].match(/^\s*"([^"]+)":\s*\{/)||[])[1]:key;
  assert(OVERLAY_IDS.includes(id)&&!seen.has(id),'Unexpected overlay field '+id);
  assert.equal((d.after.match(/^\s*"([^"]+)":\s*"/)||[])[1],key,id+' keeps the same field');
  seen.add(id);
 }
 assert.deepEqual([...seen].sort(),[...OVERLAY_IDS].sort());
 // This is a byte-for-byte oracle, including every untouched value.
 assert.equal(fs.readFileSync(path.join(root,'quizz-revisions-v17.js'),'utf8'),after.join('\n'),'Unapproved Quiz SEF overlay change');
}
function applyApproved(expected){
 const rows=review();
 for(const [id,{before,after}] of rows){
  const index=expected.exercises.findIndex(q=>q.id===id);
  assert(index>=0,id+' missing expected M7 exercise');
  assert.deepEqual(expected.exercises[index],before,id+' exact pre-#767 oracle');
  expected.exercises[index]=structuredClone(after);
 }
 // verify entire overlay, not just the six examples.
 verifyOverlay();
 return rows;
}
function historicalView(rows,q){
 if(!rows.has(q.id))return q;
 const {before,after}=rows.get(q.id);
 assert.deepEqual(q,after,q.id+' unapproved variation of published #767 exercise');
 return structuredClone(before);
}
module.exports={review,applyApproved,historicalView};
