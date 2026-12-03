'use strict';
// A longitudinal observation, not a change to the course engine.
// node tests/v45-review-followup.cjs <simulation.json> [...]
const fs=require('node:fs'),assert=require('node:assert/strict');
const key=q=>JSON.stringify([q.concept,q.answer,q.auction.map(a=>a.replace(/\s*\([^)]*\)/g,'').trim())]);
const autonomous=q=>!q.wrong&&!q.assisted;
function analyze(r){
 assert.equal(r.limit,65);assert.equal(r.rows.length,78);assert.equal(r.checks,78);
 let completed=0;const courses=[],events=[];
 for(const row of r.rows){
  assert.equal(row.questions.length,10);
  if(!row.review){completed++;courses.push({n:completed,questions:row.questions});}
  else{
   assert.equal(completed%5,0);
   for(const q of row.questions)if(!autonomous(q))events.push({after:completed,q});
  }
 }
 assert.equal(completed,65);
 const observations=events.map(({after,q})=>{
  const future=courses.filter(c=>c.n>after);
  const hits=future.flatMap(c=>c.questions.filter(x=>key(x)===key(q)).map(x=>({course:c.n,id:x.id,autonomous:autonomous(x)})));
  const concept=future.find(c=>c.questions.some(x=>x.concept===q.concept));
  const first=hits[0],correct=hits.find(x=>x.autonomous),variant=hits.find(x=>x.autonomous&&x.id!==q.id);
  return {after,id:q.id,concept:q.concept,answer:q.answer,auction:q.auction,
   outcome:q.wrong?'wrong':'assisted',observable:future.length>=5,firstConcept:concept?.n??null,
   firstEquivalent:first?.course??null,firstEquivalentSuccess:correct?.course??null,
   firstVariantSuccess:variant?.course??null,firstExactId:future.find(c=>c.questions.some(x=>x.id===q.id))?.n??null};
 });
 const observed=observations.filter(o=>o.observable),within=(o,k)=>o[k]!==null&&o[k]-o.after<=5;
 const summary={observable:observed.length,censored:observations.length-observed.length,
  conceptWithin5:observed.filter(o=>within(o,'firstConcept')).length,
  decisionWithin5:observed.filter(o=>within(o,'firstEquivalent')).length,
  successWithin5:observed.filter(o=>within(o,'firstEquivalentSuccess')).length,
  decisionEver:observed.filter(o=>o.firstEquivalent!==null).length,
  successEver:observed.filter(o=>o.firstEquivalentSuccess!==null).length,
  variantSuccessEver:observed.filter(o=>o.firstVariantSuccess!==null).length};
 return {profile:r.profile,seed:r.seed,htmlSha256:r.htmlSha256,summary,observations};
}
const reports=process.argv.slice(2).map(p=>analyze(JSON.parse(fs.readFileSync(p,'utf8'))));assert(reports.length);
const total=Object.fromEntries(Object.keys(reports[0].summary).map(k=>[k,reports.reduce((s,r)=>s+r.summary[k],0)]));
console.log(JSON.stringify({reports,total,method:'Each wrong or assisted review response is one observation; a matched decision is the same concept, answer and normalized auction. Search subsequent ordinary courses only. Last review is censored. Repeated errors may yield overlapping observations. This measures opportunity and simulated success, not causal learning.'},null,2));
