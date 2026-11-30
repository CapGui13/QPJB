/* V37 M3 — compare all six reports; fail rather than mask a regression. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2]||'reports';
const profiles=['same','increase','decrease','fragile','alternating','reviewerror'];
const get=(p,v)=>JSON.parse(fs.readFileSync(path.join(dir,'v37-'+p,v+'.json'),'utf8'));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const subset=(a,b)=>a.every(x=>b.includes(x));
const avg=r=>r.rows.slice(1,10).reduce((a,b)=>a+b.avg,0)/9;
const report={};
for(const p of profiles){
 const a=get(p,'off'),b=get(p,'B');
 assert(a.profile===p&&b.profile===p&&a.variant==='off'&&b.variant==='B');
 for(const r of [a,b]){assert.equal(r.rows.length,65);assert.equal(r.events.length,78);assert.equal(r.rev,13);assert.equal(r.checks,12);}
 assert(subset(a.presented,b.presented),p+' presented concepts lost');
 assert(subset(a.seenConcepts,b.seenConcepts),p+' successful concepts lost');
 assert(subset(a.proofConcepts,b.proofConcepts),p+' autonomous course concepts lost');
 assert.equal(b.missingObjectiveConcepts.length,0,p+' objective concept never presented');
 assert(b.objectiveDelay<=a.objectiveDelay,p+' delayed objective groups increased');
 assert(b.transfer>=a.transfer,p+' cross-session new-family successes decreased');
 assert(b.recovered>=a.recovered,p+' fewer exact-error recoveries');
 if(['same','fragile'].includes(p)){assert(same(a.events,b.events),p+' native trajectory changed');assert.equal(b.early,0);}
 report[p]={avgS2S10:[avg(a),avg(b)],conceptsS5:[a.rows[4].seen,b.rows[4].seen],conceptsS8:[a.rows[7].seen,b.rows[7].seen],conceptsS20:[a.rows[19].seen,b.rows[19].seen],conceptsS65:[a.rows[64].seen,b.rows[64].seen],transfer:[a.transfer,b.transfer],families:[a.rows[64].proofFamilies,b.rows[64].proofFamilies],delayed:[a.objectiveDelay,b.objectiveDelay],early:b.early,exact:same(a.events,b.events)};
}
const standard=get('same','off'),inc=get('increase','B'),oldInc=get('increase','off'),dec=get('decrease','B');
assert(avg(inc)-avg(standard)>=.20,'accelerated difficulty gain below M2 threshold');
assert(avg(standard)-avg(dec)>=.20,'prudent difficulty reduction below M2 threshold');
for(const i of [4,7])assert(inc.rows[i].seen-standard.rows[i].seen>=2,'early progress gain below M2 threshold');
for(const i of [19,64])assert(inc.rows[i].seen>=standard.rows[i].seen,'accelerated coverage below standard');
const basic=r=>r.rows.slice(1,10).reduce((a,b)=>a+b.basic,0);
assert(basic(inc)<basic(oldInc),'elementary openings not reduced');
console.log(JSON.stringify({verdict:'PASS',report},null,2));
