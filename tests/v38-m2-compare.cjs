'use strict';
// M2-A: hard assertions on invariants, measured semantic contrasts for review.
// Do not treat an unavailable prerequisite as a failed editorial guarantee.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2];if(!dir)throw Error('comparison directory required');
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n+'.json'),'utf8'));
const base=read('baseline'),candidate=read('candidate');
assert.equal(candidate.profile,base.profile);assert.equal(candidate.seed,base.seed);
const courses=r=>r.timeline.filter(t=>!t.review),reviews=r=>r.timeline.filter(t=>t.review);
const c=courses(candidate),b=courses(base);assert.equal(c.length,65);assert.equal(b.length,65);assert.equal(reviews(candidate).length,13);
assert.deepEqual(c[0].questions.map(q=>q.id),b[0].questions.map(q=>q.id),'approved first lesson changed');
for(const t of candidate.timeline){assert.equal(t.questions.length,10);assert.equal(new Set(t.questions.map(q=>q.id)).size,10);}
for(const t of reviews(candidate)){
 const prior=new Set(c.filter(k=>k.n>t.after-5&&k.n<=t.after).flatMap(k=>k.questions.map(q=>q.concept)));
 assert(t.questions.every(q=>prior.has(q.concept)),'new concept in review '+t.after);
}
const has=(t,p)=>t.questions.some(p),ans=(concept,re)=>q=>q.concept===concept&&re.test(q.answer),key=(...ids)=>q=>ids.includes(q.id);
const firstSA=q=>q.concept==='sa1.seuil'&&q.auction[0]?.startsWith('Partenaire : 1SA')&&q.shape[0]<4&&q.shape[1]<4;
const texas=(a,strong)=>q=>q.concept==='sa1.texas_mineur'&&q.answer===a&&(strong?q.h>=12:q.h<=7);
const drury=q=>q.concept==='drury.suite'&&q.auction.some(a=>a.startsWith('Vous : 2♣'))&&q.auction.some(a=>a.startsWith('Partenaire : 2♦'));
const slots={
 3:{insuffisant:ans('majeur.soutien',/^Passe$/),simple:ans('majeur.soutien',/^2[♥♠]$/),invitant:ans('majeur.soutien',/^3[♥♠]$/),fit2SA:ans('fit.2sa',/^2SA$/)},
 4:{passe:q=>firstSA(q)&&q.answer==='Passe',invite:q=>firstSA(q)&&q.answer==='2SA',manche:q=>firstSA(q)&&q.answer==='3SA',minimum:key('SEF-EDITORIAL-S4-V16-MIN'),maximum:key('SEF-EDITORIAL-S4-V16-MAX')},
 5:{regulier:ans('red.base',/^1SA$/),six: q=>q.concept==='red.base'&&/^2[♣♦♥♠]$/.test(q.answer)&&q.auction[0]?.startsWith('Vous : 1'+q.answer.slice(-1)),fit: q=>q.concept==='red.base'&&/^2[♥♠]$/.test(q.answer)&&q.auction[1]?.startsWith('Partenaire : 1'+q.answer.slice(-1)),saut:key('SEF-V411-006','SEF-V412-001')},
 7:{sansMajeure:ans('sa1.stayman.reponse',/^2♦$/),uneMajeure:ans('sa1.stayman.reponse',/^2[♥♠]$/)},
 8:{fit:ans('sa1.stayman.suite',/^4[♥♠]$/),sansFit:ans('sa1.stayman.suite',/^(2SA|3SA)$/)},
 14:{trefleFaible:texas('2♠',false),carreauFaible:texas('3♣',false),trefleFort:texas('2♠',true),carreauFort:texas('3♣',true)},
 20:{refus:key('V1-M1-001','V2-M3-001'),cher:key('V2-M3-002','SEF-V44-020','SEF-V410-006','SEF-V410-007')},
 25:{truscott:q=>q.concept==='competitif.truscott'&&q.answer==='2SA'&&/^Partenaire : 1[♥♠]/.test(q.auction[0]||''),fit:ans('competitif.2sa_fitte',/^2SA$/)},
 32:{trois:q=>drury(q)&&/^2[♥♠]$/.test(q.answer),quatre:q=>drury(q)&&/^3[♥♠]$/.test(q.answer)}
};
const contrasts=Object.fromEntries(Object.entries(slots).map(([n,group])=>[n,Object.fromEntries(Object.entries(group).map(([label,p])=>[label,{before:has(b[n-1],p),after:has(c[n-1],p)}]))]));
const measure=r=>({average:r.rows.reduce((a,x)=>a+x.avg,0)/r.rows.length,transfer:r.transfer,objectiveDelay:r.objectiveDelay,proofConcepts:r.proofConcepts.length,missingObjectiveConcepts:r.missingObjectiveConcepts,recovered:r.recovered,unresolved:r.unresolved,s5Redemandes:courses(r)[4].questions.filter(q=>q.concept==='red.base').length,s5Target:courses(r)[4].questions.find(q=>q.id==='SEF-Q400-A-027')||null});
console.log(JSON.stringify({profile:base.profile,seed:base.seed,baseline:measure(base),candidate:measure(candidate),contrasts},null,2));
