'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2];assert(dir);
function load(name){
 const r=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
 const exit=Number(fs.readFileSync(path.join(dir,name+'.exit'),'utf8'));
 assert([0,2].includes(exit));const out=[];
 const x=r.result??r;
 function row(label,part){
  const pair=part.result?.before?part.result:part;
  const checkpoints=pair.comparison??pair.checkpoints;
  assert(Array.isArray(checkpoints)&&checkpoints.length);
  const violations=pair.violations??{before:pair.before?.violations??[],after:pair.after?.violations??[]};
  out.push({label,violations,alerts:checkpoints.flatMap(c=>(c.review??[]).map(metric=>({session:c.session,metric,deltas:c.deltas,commonTransfer:c.commonTransfer??null,crossSessionNewFamilyDelta:c.crossSessionNewFamilyDelta??null})))});
 }
 if(Array.isArray(x))for(const e of x)row(e.label,e.result);
 else row('default',x);
 return {exit,rows:out};
}
const a=load('public'),b=load('candidate');
assert.deepEqual(a.rows.map(x=>x.label),b.rows.map(x=>x.label));
const flatten=x=>x.rows.flatMap(r=>r.alerts.map(v=>({...v,label:r.label,key:JSON.stringify([r.label,v.session,v.metric])})));
const aa=flatten(a),bb=flatten(b),A=new Map(aa.map(x=>[x.key,x])),B=new Map(bb.map(x=>[x.key,x]));
console.log(JSON.stringify({publicExit:a.exit,candidateExit:b.exit,publicAlerts:aa.length,candidateAlerts:bb.length,newAlerts:bb.filter(x=>!A.has(x.key)),existing:bb.filter(x=>A.has(x.key)).map(x=>({key:x.key,public:A.get(x.key),candidate:x})),removed:aa.filter(x=>!B.has(x.key)),violations:{public:a.rows.map(r=>({label:r.label,...r.violations})),candidate:b.rows.map(r=>({label:r.label,...r.violations}))}},null,2));
