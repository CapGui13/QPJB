'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir='audits/refonte-editoriale/',read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const m=json(dir+'m7-parallele/INTEGRATION-F.json'),assign=json(dir+'m7-parallele/ASSIGNMENTS-F.json'),base=m.base;
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const parse=h=>JSON.parse(h.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const before=parse(git('show',base+':quizz.html')),after=parse(read('quizz.html'));
const prior=new Set(),byId=new Map(before.exercises.map(q=>[q.id,q])),changes=new Map(),seen=new Set();
for(let i=1;i<=5;i++){const j=json(dir+'REVUE-INDIVIDUELLE-M7-0'+i+'.json');for(const id of Object.values(j.themes??j.reviewedByTheme).flat()){assert(byId.has(id)&&!prior.has(id),id);prior.add(id);seen.add(id);}}
assert.equal(prior.size,1601);assert.equal(byId.size,3000);
const protectedEdits=JSON.parse(git('show',base+':'+dir+'harmonisation-m7.json')),harm=json(dir+'harmonisation-m7.json'),ed=require('../quizz-editorial-s1.js');
assert.equal(Object.keys(protectedEdits).length,98);
for(const [id,v] of Object.entries(protectedEdits))assert.deepEqual(harm[id],v,id);
const complement=[...byId.keys()].filter(id=>!prior.has(id)).sort();
for(const [i,l] of [...'abcde'].entries()){
 const file=dir+'m7-parallele/'+l+'/review.json',j=json(file),expected=complement.slice(i*280,(i+1)*280);
 assert.equal(git('hash-object',file).trim(),assign.summary[i].blob);assert.equal(j.base,base);
 assert.deepEqual(assign.assignments[l],expected);assert.deepEqual([...j.reviewedIds].sort(),expected);
 for(const id of j.reviewedIds){assert(!seen.has(id),id);seen.add(id);}
 for(const [id,v] of Object.entries(j.changes)){
  assert(expected.includes(id)&&!changes.has(id)&&!Object.hasOwn(protectedEdits,id)&&!ed.ids.includes(id),id);
  assert.equal(v.old,byId.get(id).explain,id);assert(v.new.trim()&&v.new!==v.old&&v.reason.trim(),id);
  assert.deepEqual(harm[id],{old:v.old,new:v.new});changes.set(id,v);
 }
}
assert.equal(seen.size,3000);assert.equal(changes.size,199);assert.equal(Object.keys(harm).length,297);
assert.deepEqual({...before,exercises:[]},{...after,exercises:[]});
assert.equal(after.exercises.length,3000);
for(let i=0;i<3000;i++){const a=before.exercises[i],b=after.exercises[i];assert.deepEqual(b,{...a,explain:changes.get(a.id)?.new??a.explain},a.id);}
assert.equal(git('hash-object','quizz.html').trim(),m.catalogueAfter);
console.log('PASS M7-F: 3000/3000 unique IDs, 199 changes, 98 protected harmonisations, all other data unchanged.');
