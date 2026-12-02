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
// M2-B: preserve the first corrected contrasts, measure newly targeted
// decisions and report blocked native candidates explicitly. Historical
// numeric snapshots remain separate from this semantic recipe.
Object.assign(slots,{
 21:{cher: key('V2-M3-002','SEF-V44-020','SEF-V410-006','SEF-V410-007','SEF-Q400-A-068','SEF-Q400-A-069','SEF-Q400-A-070'),moderateur:ans('second.bicolore_cher',/^2SA$/),manche:ans('second.bicolore_cher',/^3SA$/)},
 33:{fort2C:ans('fortes.ouverture',/^2♣$/),fort2K:ans('fortes.ouverture',/^2♦$/),naturel:ans('fortes.ouverture',/^2SA$/)},
 35:{regulier:ans('fortes.redemande',/^2SA$/),unicolore:ans('fortes.redemande',/^[23][♣♦♥♠]$/)},
 48:{invite:ans('chelem.quantitatif',/^4SA$/),manche:key('SEF-Q400-D-073'),sur2SA:key('SEF-L40-002')},
 53:{dameAvecRoi:key('V1-M6-006'),dameAbsente:key('SEF-V474-004','SEF-Q400-D-095','SEF-Q685-D-129','SEF-Q685-D-131'),dameSansRoi:key('SEF-V474-005','SEF-Q400-D-096','SEF-Q685-D-130','SEF-Q685-D-132')},
 56:{economique:ans('red.bicolore',/^2[♣♦♥]$/),cher:ans('red.bicolore_cher',/^2[♦♥♠]$/),suite:ans('second.bicolore_cher',/^(2SA|2♠|3♠|3SA)$/)},
 57:{stayman:ans('sa1.stayman.suite',/^(2SA|3SA|4[♥♠])$/),texas:ans('sa1.texas.suite',/^(Passe|2SA|3SA|4[♥♠])$/)},
 58:{invitant:ans('majeur.soutien',/^3[♥♠]$/),fit2SA:ans('fit.2sa',/^2SA$/),refus:ans('apres_fit.essai.suite',/^3[♥♠]$/),acceptation:ans('apres_fit.essai.suite',/^4[♥♠]$/)},
 60:{reveil:ans('reveil.base',/^(Contre|1SA|1[♥♠])$/),surDeuxFaible:ans('contre.deux_faible',/^(Contre|2SA|[23][♣♦♥♠])$/)},
 61:{troisieme:ans('forcing.troisieme',/^[12][♣♦♥♠]$/),quatrieme:ans('forcing.quatrieme',/^[12][♣♦♥♠]$/)},
 62:{controles:ans('chelem.controles',/^4[♣♦♥♠]$/),cles:ans('chelem.cles',/^5[♣♦♥♠]$/)},
 63:{cueBid1:key('SEF-V473-009'),cueBid2:key('SEF-V473-010')}
});
const contrasts=Object.fromEntries(Object.entries(slots).map(([n,group])=>[n,Object.fromEntries(Object.entries(group).map(([label,p])=>[label,{before:has(b[n-1],p),after:has(c[n-1],p)}]))]));
const measure=r=>({average:r.rows.reduce((a,x)=>a+x.avg,0)/r.rows.length,transfer:r.transfer,objectiveDelay:r.objectiveDelay,proofConcepts:r.proofConcepts.length,missingObjectiveConcepts:r.missingObjectiveConcepts,recovered:r.recovered,unresolved:r.unresolved,s5Redemandes:courses(r)[4].questions.filter(q=>q.concept==='red.base').length,s5Target:courses(r)[4].questions.find(q=>q.id==='SEF-Q400-A-027')||null});
// These slots were attained by every M2-A simulated profile. Guard them
// against the new reservations; do not require a fixed card or difficulty.
for(const n of [3,4,7,8,25]){
 for(const [label,result] of Object.entries(contrasts[n])){
  assert(result.after,'M2-A semantic regression S'+n+' '+label+' '+candidate.profile);
 }
}
assert.equal(candidate.missingObjectiveConcepts.length,0,'Missing objective concepts');
// Family siblings cannot occur in the same lesson. Measure the complete
// intended contrast across its explicit recovery window instead.
const windows=r=>{
 const deck=courses(r);
 const between=(from,to,p)=>deck.slice(from-1,to).some(t=>has(t,p));
 return {
   reverseModerator:between(21,22,ans('second.bicolore_cher',/^2SA$/)),
   reverseGame:between(21,22,ans('second.bicolore_cher',/^3SA$/)),
   druryLow:between(32,35,q=>drury(q)&&/^2[♥♠]$/.test(q.answer)),
   druryHigh:between(32,35,q=>drury(q)&&/^[34][♥♠]$/.test(q.answer)),
   queenNegative:between(53,57,key('SEF-V474-004','SEF-Q400-D-095','SEF-Q685-D-129','SEF-Q685-D-131')),
   queenWithoutKing:between(53,57,key('SEF-V474-005','SEF-Q400-D-096','SEF-Q685-D-130','SEF-Q685-D-132'))
 };
};
const actualDifficulty=r=>{
 const deck=courses(r),qs=deck.flatMap(t=>t.questions),early=deck.slice(4,20).flatMap(t=>t.questions);
 return {levels:[1,2,3,4,5].map(d=>qs.filter(q=>q.difficulty===d).length),
  earlyAverage:early.reduce((n,q)=>n+q.difficulty,0)/early.length,
  enrichment:(r.observations||[]).filter(o=>o.v38Enrichment).length,upgrades:(r.observations||[]).filter(o=>o.v38Upgrade).length};
};
const observations=candidate.observations||[];
const enrichment=observations.filter(o=>o.v38Enrichment);
for(const o of enrichment){
 assert(o.difficulty===o.previousMaximum+1,'invalid enrichment level');
 const lesson=c[o.session-1];
 assert(lesson.questions.some(q=>q.id===o.id),'reserved enrichment not actually presented');
}
for(const t of c)assert(enrichment.filter(o=>o.session===t.n).length<=2,'enrichment budget exceeded');
const upgrades=observations.filter(o=>o.v38Upgrade);
for(const o of upgrades){
 assert.equal(o.difficulty,o.oldDifficulty+1,'invalid upgrade increment');
 assert(o.previousMaximum>=o.oldDifficulty,'upgrade without lower-level proof');
 if(o.mode==='decision')assert(o.oldDecision&&o.oldDecision===o.newDecision,'decision not equivalent');
 const lesson=c[o.session-1];
 assert(lesson.questions.some(q=>q.id===o.id&&q.concept===o.concept&&q.difficulty===o.difficulty),'upgrade not presented');
 assert(!lesson.questions.some(q=>q.id===o.oldId),'replaced card still present');
 if(o.mode==='decision'){const q=lesson.questions.find(q=>q.id===o.id);assert(q.priorAutonomousFamilies>=2&&q.priorAutonomousLessons>=2,'upgrade without distributed autonomous evidence');}
}
for(const t of c)assert(upgrades.filter(o=>o.session===t.n).length<=2,'upgrade budget exceeded');

const relevant=observations.filter(o=>o.v38RelevantPractice);
for(const o of relevant){
 assert(o.proofFamilies>=2&&o.proofSessions>=2,'mastered decision not evidenced across sessions');
 assert(o.oldAge<=3&&o.oldDifficulty<=2&&o.difficulty>o.oldDifficulty&&o.difficulty<=3,'invalid relevant-practice replacement');
 const t=c[o.session-1],q=t.questions.find(q=>q.id===o.id);
 assert(q&&q.concept===o.concept&&q.priorAutonomousLessons>=1&&q.objectiveConcept,'replacement not a current evidenced objective');
 assert(!t.questions.some(q=>q.id===o.oldId),'redundant exercise still presented');
 assert(o.oldConcept!==o.concept,'same objective not protected');
}
for(const t of c)assert(relevant.filter(o=>o.session===t.n).length<=1,'relevant-practice budget exceeded');
const focus=observations.filter(o=>o.v38FocusSummary),focusSlots=observations.filter(o=>o.v38FocusSlot);
for(const o of focus){
 assert(o.goalLimit>=o.nativeGoalLimit&&o.goalLimit<=7,'invalid focused goal budget');
 assert(o.after>=o.beforeFill,'focused fill removed a selected goal');
}
for(const o of focusSlots){
 const t=c[o.session-1],q=t.questions.find(q=>q.id===o.id);
 assert(q&&q.activeGoalId&&q.concept===o.concept,'focused slot not a current eligible lesson goal');
 if(candidate.variant==='I')assert(q.difficulty>=3&&q.difficulty<=4&&q.objectiveConcept&&q.priorAutonomousLessons>=1,'evidence-focused slot not a demanding known objective');
}
if(['H','I','J'].includes(candidate.variant)&&['same','decrease','increase','fragile','good85same'].includes(candidate.profile))
 assert.deepEqual(candidate.events,base.events,'non-target profile changed');
if(candidate.variant==='I')for(const t of c)assert(focusSlots.filter(o=>o.session===t.n).length<=1,'evidence focus budget exceeded');
const composition=r=>{
 const ts=courses(r),qs=ts.flatMap(t=>t.questions);
 const summary=deck=>({meanGoals:deck.reduce((a,t)=>a+t.questions.filter(q=>q.activeGoalId).length,0)/deck.length,
  meanObjectiveConcept:deck.reduce((a,t)=>a+t.questions.filter(q=>q.objectiveConcept).length,0)/deck.length,
  belowFour:deck.filter(t=>t.questions.filter(q=>q.activeGoalId).length<4).length});
 return {early:summary(ts.slice(5,20)),middle:summary(ts.slice(20,55)),late:summary(ts.slice(55)),
  recentBasicOutsideGoals:qs.filter(q=>!q.activeGoalId&&q.difficulty<=2&&q.priorAutonomousFamilies>=3&&q.priorAutonomousLessons>=2&&q.lessonsSince!==null&&q.lessonsSince<=3).length};
};
const repairs=observations.filter(o=>o.v38EditorialRepair);
const repairIds={50:{old:'V2-M1-002',ids:['SEF-V483-006','SEF-V483-008','SEF-V483-009','SEF-V483-014','SEF-Q400-D-077','SEF-Q685-D-112']},61:{old:'SEF-C-010',ids:['SEF-V4-104-1','SEF-Q400-B-075','SEF-Q400-B-100','SEF-V480-003','SEF-Q400-D-014','SEF-Q685-D-009']}};
for(const o of repairs){
 const rule=repairIds[o.session],t=c[o.session-1];
 assert(rule&&o.oldId===rule.old&&rule.ids.includes(o.id),'unreviewed editorial repair');
 assert(o.proofSessions>=2&&o.proofFamilies>=2,'insufficient recovered decision evidence');
 assert(t.questions.some(q=>q.id===o.id&&q.scheduledId),'repair outside scheduled lesson');
 assert(!t.questions.some(q=>q.id===o.oldId),'replaced exercise still present');
}
for(const t of c)assert(repairs.filter(o=>o.session===t.n).length<=1,'editorial repair quota');
const fragileBudget=observations.filter(o=>o.v38FragileBudgetSummary);
for(const o of fragileBudget)assert(o.totalRecent>=20&&o.rate>=.70&&o.added<=1,'fragile contrast budget invariant');
if(candidate.variant==='L'&&['same','increase','decrease','good80','good85','good90','good85same','good85assisted','alternating','reviewerror'].includes(candidate.profile)){
 assert.equal(fragileBudget.length,0,'unexpected fragile-budget activation on non-target profile');
 assert.deepEqual(candidate.events,base.events,'non-target trajectory changed');
}
const blocked=observations.filter(o=>o.covered===false);
console.log(JSON.stringify({profile:base.profile,seed:base.seed,baseline:measure(base),candidate:measure(candidate),contrasts,actualDifficulty:{before:actualDifficulty(base),after:actualDifficulty(candidate)},windows:{before:windows(base),after:windows(candidate)},
 selectionDiagnostics:{observed:observations.length,blocked:blocked.map(o=>({session:o.session,slot:o.v38Slot,nativeCount:o.nativeCount,eligible:o.eligible,blocked:o.blocked})),recoveries:observations.filter(o=>o.v38Recovery),upgradeDiagnostics:observations.filter(o=>o.v38UpgradeDiagnostic),relevantPractice:relevant,relevantDiagnostics:observations.filter(o=>o.v38RelevantDiagnostic),focusedLessons:focus,focusedSlots:focusSlots,editorialRepairs:repairs,fragileBudget,fragileDeferred:observations.filter(o=>o.v38FragileDeferred),composition:{before:composition(base),after:composition(candidate)}}},null,2));
