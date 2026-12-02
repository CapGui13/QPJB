'use strict';
// A plan-only ablation, starting from the exact V37 engine in the temporary
// checkout. No selector code, quota, metadata, card, or eligibility change.
const fs=require('node:fs'),assert=require('node:assert/strict');
const file='quizz-parcours.js',src=fs.readFileSync(file,'utf8');
const anchor=/const PROGRAMME65=(\[.*\]);/;
const m=src.match(anchor);assert(m);
const plan=JSON.parse(m[1]);assert.equal(plan.length,65);
const raw=JSON.parse(fs.readFileSync('quizz.html','utf8').match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const byId=new Map(raw.exercises.map(q=>[q.id,q]));
const meta=JSON.parse(fs.readFileSync('quizz-prerequis.js','utf8').match(/return (\{"schema":[\s\S]*?\});\s*\}\);?/)[1]).byId;
const card=id=>{const q=byId.get(id);assert(q,'missing '+id);return q;};
const bid=id=>card(id).answer,concept=id=>meta[id]?.concept;
function regroup(n,fn){
 const p=plan[n-1],before=JSON.stringify(p),groups=p.g;
 const next=fn(groups);
 assert.deepEqual(next.flatMap(g=>g[1]).sort(),groups.flatMap(g=>g[1]).sort(),'same exact ID multiset S'+n);
 assert(next.every(g=>g[1].length),'empty group S'+n);
 p.g=next;
 assert.notEqual(JSON.stringify(p),before);
 console.error('PLAN_GROUPS '+JSON.stringify({lesson:n,before:groups.map(g=>[g[0],g[1].length,g[2]]),after:next.map(g=>[g[0],g[1].length,g[2]])}));
}
const make=(g,ids)=>[g[0],ids,g[2]];
const split=(g,p)=>[make(g,g[1].filter(p)),make(g,g[1].filter(id=>!p(id)))];
regroup(3,g=>{
 assert.equal(g.length,6);
 const [pass,simple1]=split(g[0],id=>bid(id)==='Passe');
 const [inv,simple2]=split(g[1],id=>/^3[♥♠]$/.test(bid(id)));
 const simple=make(g[0],[...simple1[1],...simple2[1]]);
 return [pass,simple,inv,g[5],g[2],g[3],g[4]];
});
regroup(4,g=>{
 assert.equal(g.length,3);
 const min='SEF-EDITORIAL-S4-V16-MIN',max='SEF-EDITORIAL-S4-V16-MAX';
 const main=g[0];
 const ids=main[1].filter(id=>id!==min&&id!==max);
 assert(main[1].includes(min)&&main[1].includes(max));
 return [...['Passe','2SA','3SA'].map(a=>make(main,ids.filter(id=>bid(id)===a))),make(main,[min]),make(main,[max]),...g.slice(1)];
});
regroup(7,g=>{
 assert.equal(g.length,10);
 assert(g[7][1].includes('SEF-V3-011-1')&&g[8][1].includes('SEF-V3-013-4'));
 // First the elementary Stayman contrast; Texas remains the following
 // group block. Logical order and prerequisite checks remain native.
 return [g[7],g[8],...g.slice(0,7),g[9]];
});
regroup(8,g=>{
 assert.equal(g.length,10);
 assert(g[1][1].includes('SEF-V3-005-1')&&g[2][1].includes('SEF-V3-002-1'));
 return [g[2],g[1],g[0],...g.slice(3)];
});
regroup(25,g=>{
 assert.equal(g.length,4);
 const [fit,otherFit]=split(g[0],id=>concept(id)==='competitif.2sa_fitte'&&bid(id)==='2SA');
 const [truscott,otherTruscott]=split(g[1],id=>concept(id)==='competitif.truscott'&&bid(id)==='2SA'&&/^Partenaire : 1[♥♠]/.test(card(id).auction[0]));
 return [fit,truscott,otherFit,otherTruscott,g[2],g[3]];
});
const next=src.replace(m[1],()=>JSON.stringify(plan));
assert.notEqual(next,src);
// Verify that literally nothing outside the plan array was changed.
assert.equal(next.replace(anchor,'const PROGRAMME65=PLAN;'),src.replace(anchor,'const PROGRAMME65=PLAN;'));
fs.writeFileSync(file,next);
