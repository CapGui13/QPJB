'use strict';
// A single editorial hypothesis, never written to the public engine or
// catalogue by this laboratory commit. Only the ephemeral CI checkout changes.
const fs=require('node:fs'),assert=require('node:assert/strict');
const id='SEF-LAB-V38-DAME-COEUR-ROI-PIQUE';
const original='V1-M6-006';
const card={
 id,theme:'chelem',hand:[['R','8','4'],['R','D','10','7'],['A','8','5'],['A','9','2']],
 h:16,shape:[3,4,3,3],
 auction:['Partenaire : 4SA (Blackwood cinq clés 30–41, atout Cœur)','Vous : 5♣ (trois clés)','Partenaire : 5♦ (question à la Dame de Cœur)'],
 context:'L’atout Cœur est agréé. Quelle est votre réponse ?',
 choices:['5♥','5♠','6♣','6♥'],answer:'5♠',
 explain:'Trois clés (♥R, ♦A, ♣A), la Dame de Cœur et un seul Roi annexe, ♠R. Sur 5♦, 5♠ montre la Dame et ce Roi. 5♥ serait négatif et 6♥ positif sans Roi annexe.',
 difficulty:3,difficultyReason:'Question explicite à la Dame ; un seul Roi annexe à identifier et à nommer, sans changement de palier imposé ni calcul de grand chelem.',
 caseFamily:'lab-v38-dame-coeur-roi-pique'
};
function validate(){
 const ranks=new Set(['A','R','D','V','10','9','8','7','6','5','4','3','2']);
 const points={A:4,R:3,D:2,V:1};
 assert.equal(card.hand.flat().length,13);
 assert.deepEqual(card.hand.map(s=>s.length),card.shape);
 for(const suit of card.hand){assert.equal(new Set(suit).size,suit.length);assert(suit.every(r=>ranks.has(r)));}
 assert.equal(card.hand.flat().reduce((s,r)=>s+(points[r]||0),0),card.h);
 assert.equal(card.hand.filter(s=>s.includes('A')).length+Number(card.hand[1].includes('R')),3,'three keys');
 assert(card.hand[1].includes('D')&&card.hand[0].includes('R'));
 assert(!card.hand[2].includes('R')&&!card.hand[3].includes('R'));
 assert.equal(new Set(card.choices).size,4);assert(card.choices.includes(card.answer));
}
function change(file,fn){const src=fs.readFileSync(file,'utf8'),next=fn(src);assert.notEqual(src,next,file+' unchanged');fs.writeFileSync(file,next);}
function patch(mode){
 assert(['foundation-card','foundation-spaced'].includes(mode));validate();
 // Preserve the frozen raw catalogue and the S1 editor's exact 3000-card
 // guard. The experimental question enters only in the candidate recipe,
 // between the existing S1 preparation and revision preparation.
 const html=fs.readFileSync('quizz.html','utf8');
 const m=html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/);
 assert(m,'catalogue anchor');
 const data=JSON.parse(m[1]);assert.equal(data.exercises.length,3000);
 assert(!data.exercises.some(q=>q.id===id||q.caseFamily===card.caseFamily));
 const reference=data.exercises.find(q=>q.id===original);
 assert(reference&&reference.difficulty===3&&reference.theme===card.theme,'reference case');
 change('quizz-prerequis.js',src=>{
  const m=src.match(/return (\{"schema":[\s\S]*?\});\s*\}\);?/);assert(m,'metadata anchor');
  const data=JSON.parse(m[1]),reference=data.byId[original];
  assert(reference&&reference.concept==='chelem.blackwood.dame_rois'&&reference.stage===3);
  assert(!data.byId[id]);
  // The new exercise inherits the exact same prerequisites as the existing
  // D3 situation: no calendar, exposure or evidence threshold lowered.
  data.byId[id]=JSON.parse(JSON.stringify(reference));
  return src.replace(m[1],()=>JSON.stringify(data));
 });
 if(mode==='foundation-spaced'){
  change('quizz-parcours.js',src=>{
   const m=src.match(/const PROGRAMME65=(\[.*\]);/);assert(m,'program anchor');
   const p=JSON.parse(m[1]);assert.equal(p.length,65);
   const initial=p[52].g.find(g=>g[0]==='objectif'&&g[2]==='initial'&&g[1].includes(original));
   assert(initial);initial[1].push(id);
   // No added mandatory goal, no extra lesson slot. Recall opportunity only;
   // native selection still decides whether the two situations are useful.
   for(const n of [56,59])p[n-1].g.push(['rappel',[original,id],'lab_rappel_dame_espace']);
   return src.replace(m[1],()=>JSON.stringify(p));
  });
 }
 // Exact new catalogue cardinality on the candidate ONLY. Reference runs use
 // the original 3008-card assertion; no other recipe assertion is edited.
 for(const file of ['tests/v38-baseline.cjs','tests/v38-chain-stable-errors.cjs'])change(file,s=>{
  const prep='const cards=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis),meta);';
  assert.equal(s.split(prep).length,2,'candidate preparation anchor');
  const injection='const prepared=ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis);'+
   'assert.equal(raw.exercises.length,3000);assert(!prepared.some(q=>q.id==='+JSON.stringify(id)+'));'+
   'const labCard=vm.runInContext('+JSON.stringify('('+JSON.stringify(card)+')')+',ctx);'+
   'const cards=ctx.QPJBRevisionsV17.prepare([...prepared,labCard],meta);';
  const anchor='assert.equal(cards.length,3008);';
  assert.equal(s.split(anchor).length,2,'candidate count anchor');
  return s.replace(prep,injection).replace(anchor,'assert.equal(cards.length,3009);assert(cards.some(q=>q.id==='+JSON.stringify(id)+'));');
 });
}
function report(a,b){
 const rows=r=>{
  const relevant=r.timeline.filter(t=>!t.review).flatMap(t=>t.questions.filter(q=>q.concept==='chelem.blackwood.dame_rois').map(q=>({lesson:t.n,id:q.id,family:q.family,d:q.difficulty,result:q.result,assisted:q.assisted})));
  const basic=relevant.filter(q=>q.d<=3),proof=basic.filter(q=>q.result==='correct'&&!q.assisted);
  return {basic,proofSessions:[...new Set(proof.map(q=>q.lesson))],proofFamilies:[...new Set(proof.map(q=>q.family))],advanced:relevant.filter(q=>q.d>=4)};
 };
 return {baseline:rows(a),candidate:rows(b)};
}
if(require.main===module){
 const [command,...args]=process.argv.slice(2);
 if(command==='patch')patch(args[0]);
 else if(command==='report')console.log(JSON.stringify(report(...args.map(p=>JSON.parse(fs.readFileSync(p,'utf8')))),null,2));
 else throw Error('usage: patch MODE | report baseline.json candidate.json');
}
module.exports={card,validate,patch,report};
