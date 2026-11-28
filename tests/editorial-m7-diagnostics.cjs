'use strict';
// M7: an editorial-only change cannot invalidate a previously signed diagnosis.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='792e0e31c26b291649e5e45f065bb828a9abd191';
const parse=h=>JSON.parse(h.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const before=parse(cp.execFileSync('git',['show',base+':quizz.html'],{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}));
const after=parse(fs.readFileSync(path.join(root,'quizz.html'),'utf8'));
const p=require('../quizz-professeur.js'),d=require('../quizz-durable-m2-remediation.js');
const strip=o=>{const{canonical,...r}=o;return r};
let n=0,baseTarget=0,newTarget=0;
for(let i=0;i<before.length;i++){
 const a=before[i],b=after[i];assert.equal(a.id,b.id);
 for(const choice of a.choices){
  if(choice===a.answer)continue;
  const answer={id:a.id,result:'wrong',choice,assisted:false,hadFreeError:false};
  const da=p.diagnose({exercise:a,choice,assisted:false,hadFreeError:false}),db=p.diagnose({exercise:b,choice,assisted:false,hadFreeError:false});
  assert.deepEqual(db,da,a.id+' '+choice+' diagnosis');
  const pa=p.feedback({exercise:a,answer}),pb=p.feedback({exercise:b,answer}),ra=d.explain({exercise:a,answer,diagnostic:da}),rb=d.explain({exercise:b,answer,diagnostic:db});
  assert.equal(pb.canonical,b.explain);assert.equal(rb.canonical,b.explain);
  assert.deepEqual(strip(pb),strip(pa),a.id+' '+choice+' remediation');
  assert.deepEqual(strip(rb),strip(ra),a.id+' '+choice+' durable remediation');
  if(ra.kind==='targeted')baseTarget++;if(rb.kind==='targeted')newTarget++;
  n++;
 }
}
assert.equal(n,9000);assert.equal(baseTarget,2065);assert.equal(newTarget,baseTarget);
console.log('PASS M7: '+n+' wrong choices, '+newTarget+' targeted durable responses, no diagnostic or remediation differences other than new canonical text.');
