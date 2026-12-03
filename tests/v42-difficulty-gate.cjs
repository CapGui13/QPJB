'use strict';
const fs=require('node:fs'),path=require('node:path');
const dir=process.argv[2]||'reports';
const profiles=['perfect','increase','decrease','fragile','reviewerror','buttons'];
const R=Object.fromEntries(profiles.map(p=>[p,JSON.parse(fs.readFileSync(path.join(dir,'difficulty-'+p,p+'.json'),'utf8'))]));
const failures=[],checks=[];
function gate(name,pass,details){checks.push({name,pass,details});if(!pass)failures.push(name);}
const avg=r=>r.difficulty.slice(1,10).reduce((a,b)=>a+b.mean,0)/9;
const a=R.perfect,b=R.increase,c=R.decrease;
for(const p of profiles){const r=R[p];gate(p+' complete',r.rows.length===78&&r.difficulty.length===65&&r.checks===78,{rows:r.rows.length,courses:r.difficulty.length,resume:r.checks});}
gate('accelerated difficulty gain >= 0.20',avg(b)-avg(a)>=.20-1e-9,{same:avg(a),increase:avg(b)});
gate('prudent difficulty reduction >= 0.20',avg(a)-avg(c)>=.20-1e-9,{same:avg(a),decrease:avg(c)});
for(const n of [5,8])gate('early progress gain >= 2 at C'+n,b.difficulty[n-1].seen-a.difficulty[n-1].seen>=2,{same:a.difficulty[n-1].seen,increase:b.difficulty[n-1].seen});
for(const n of [20,65])gate('accelerated coverage at C'+n,b.difficulty[n-1].seen>=a.difficulty[n-1].seen,{same:a.difficulty[n-1].seen,increase:b.difficulty[n-1].seen});
gate('fragile protection',R.fragile.difficulty.every(d=>d.pace.effective<=0&&d.pace.lookahead===0),R.fragile.difficulty.slice(0,5));
const verdict={status:failures.length?'REVIEW_REQUIRED':'PASS',failures,checks};
console.log(JSON.stringify(verdict,null,2));
if(failures.length)process.exitCode=1;
