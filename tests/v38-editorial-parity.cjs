'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const [before,after]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
assert.deepEqual(Object.keys(after).sort(),Object.keys(before).sort(),'Report schema changed');
// These two question fields are the rendered presentation, not raw auction
// or raw context. The separate mandatory inventory compares all 3008 cards,
// including the exact approved displayed text and notes, raw data and answers.
// Every other field of both reports, including question order, history,
// prerequisites, actual responses, explanations and hands, remains exact.
function selection(report){
 return {...report,timeline:report.timeline.map(t=>({...t,questions:t.questions.map(q=>{
  assert.equal(typeof q.context,'string');
  assert(Array.isArray(q.auction));
  const {context,auction,...rest}=q;
  return rest;
 })}))};
}
const a=selection(before),b=selection(after);
for(const k of Object.keys(a)){
 assert.deepEqual(b[k],a[k],'Editorial-only trajectory changed: '+k);
}
let changedContext=0,changedAuction=0;
for(let i=0;i<before.timeline.length;i++)for(let j=0;j<before.timeline[i].questions.length;j++){
 const p=before.timeline[i].questions[j],q=after.timeline[i].questions[j];
 if(p.context!==q.context)changedContext++;
 if(JSON.stringify(p.auction)!==JSON.stringify(q.auction))changedAuction++;
}
console.log(JSON.stringify({profile:after.profile,seed:after.seed,lessons:after.rows.length,revisions:after.rev,exactSelection:true,changedContext,changedAuction,transfer:after.transfer,unresolved:after.unresolved}));
