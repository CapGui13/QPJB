'use strict';
/* #578 — actual browser modules, isolated storage-free simulation, no mocked selector. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'quizz.html'),'utf8');
const cat=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const manifest=require('../audits/editorial-20261128/m1/context-decisions.json');
const paths=[...html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g)].map(m=>m[1]).filter(p=>p!=='quizz-coherence-study-ui.js');
let now=Date.UTC(2026,10,28,12);
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
const scope={Date:Clock};scope.window=scope;scope.self=scope;scope.globalThis=scope;
vm.createContext(scope);
for(const p of paths)vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),scope,{filename:p});
const api=scope.QPJBParcours,ed=scope.QPJBEditorialS1,m3=scope.QPJB_COHERENCE_M3;
const equal=(a,b,msg)=>assert.equal(JSON.stringify(a),JSON.stringify(b),msg);
const original=JSON.stringify(cat.exercises),all=ed.prepare(cat.exercises,scope.QPJBPrerequis);
assert.equal(cat.exercises.length,3000);assert.equal(JSON.stringify(cat.exercises),original);
assert.equal(all.length,3003);assert.equal(new Set(all.map(q=>q.id)).size,3003);
const options={editorialS1V5:ed.ids,coherenceAtomic:scope.QPJBReprise6D,coherenceM2:scope.QPJBCoherenceM2,coherenceFullOrder:!!m3,transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
const expectedIds=["SEF-N023-1","SEF-Q685-B-004","SEF-N012-1","SEF-EDITORIAL-S1-V5-04","SEF-PN26-M1-001","SEF-Q400-A-018","SEF-EDITORIAL-S1-V5-07","SEF-Q400-A-010","SEF-EDITORIAL-S1-V5-09","SEF-006-1"];
const expectedHands=[[["10","9"],["R","D","V","6","4"],["9","5","4","2"],["5","4"]],[["R","D","7","4"],["A","8","3"],["D","9","2"],["R","V","8"]],[["A","V","8","2"],["A","10","9","3"],["10","2"],["A","V","3"]],[["D","8","4"],["R","7","3"],["A","D","9","5"],["A","V","6"]],[["A","D","V","6"],["8","5","2"],["R","D","7"],["V","9","4"]],[["V","8","4"],["A","R","D","9","2"],["7","6"],["R","8","5"]],[["R","V","8","4"],["D","9","7","3"],["A","8","5"],["V","6"]],[["A","8"],["V","7","3"],["9","7","5","2"],["A","R","D","6"]],[["R","D","8"],["6"],["A","V","8","4"],["A","D","9","7","3"]],[["A","V","10","6","3"],["D","10"],["10","9","6","3"],["A","R"]]];
const expectedExplanations=["Avec moins de 12 H, on passe.","15 points dans une main régulière. Ouverture de 1 SA (15–17).","14 points dans une main régulière, sans majeure cinquième, on ouvre de la meilleure mineure, donc 1♣ (3 cartes à trèfle contre 2 cartes à carreau).","16 points dans une main régulière, sans majeure cinquième : 1 SA.","13 points, pas de majeure cinquième, on ouvre de la meilleure mineure, donc 1♣ (avec 3 cartes dans chaque mineure, on ouvre de 1♣, conformément au système meilleure mineure).","13 points avec une majeure cinquième, on ouvre donc de 1♥.","11 points dans une main plate, il manque un point, donc Passe.","14 points, les deux mineures quatrièmes, on ouvre de 1♦, même si les trèfles sont beaucoup plus beaux (avec les mineures 4–4, on ouvre de 1♦, conformément au système meilleure mineure).","16 points dans une main irrégulière, on ne peut donc pas ouvrir de 1 SA. À défaut de majeure cinquième, on ouvre de la meilleure mineure : 1♣.","5 cartes à pique et 14 points, donc de quoi ouvrir : 1♠."];
const expectedAnswers=['Passe','1SA','1♣','1SA','1♣','1♥','Passe','1♦','1♣','1♠'];
const expectedH=[6,15,14,16,13,13,11,14,16,14];
function run(wrong){
 now=Date.UTC(2026,10,28,12);let state=api.empty(),deck=api.start(state,all,options);
 equal(deck.map(q=>q.id),expectedIds,'exact S1 order');
 equal(deck.map(q=>q.hand),expectedHands,'exact V5 hands');
 equal(deck.map(q=>q.answer),expectedAnswers,'exact answers');
 equal(deck.map(q=>q.h),expectedH,'exact points');
 equal(deck.map(q=>q.explain),expectedExplanations,'exact V5 explanations');
 for(const q of deck){
  assert.equal(q.hand.flat().length,13);equal(q.hand.map(s=>s.length),q.shape);
  assert.equal(q.hand.flat().reduce((n,c)=>n+({A:4,R:3,D:2,V:1}[c]||0),0),q.h);
  assert(q.choices.includes(q.answer));assert(ed.contextDecision(q).startsWith('masquer'));
 }
 equal(api.start(state,all,options).map(q=>q.id),expectedIds,'untouched resume');
 equal(api.start(state,all).map(q=>q.id),expectedIds,'V5 untouched resume without options');
 equal(api.startConsolidation(state,all).map(q=>q.id),expectedIds,'active V5 takes precedence over consolidation');
 for(let i=0;i<deck.length;i++){
  const q=deck[i],err=wrong&&[3,6,8].includes(i);
  assert(api.record(state,q,err?'wrong':'correct',i,err?q.choices.find(x=>x!==q.answer):q.answer,false,false,null));
  if(i===3){state=api.load(JSON.stringify(state));equal(api.start(state,all,options).map(q=>q.id),expectedIds,'partial resume');assert(Object.hasOwn(state.active.answers,3));}
 }
 assert(api.finish(state,all));assert.equal(state.completed,1);equal(state.journal[0].answers.map(x=>x.id),expectedIds);
 state=api.load(JSON.stringify(state));now+=86400000;
 const second=api.start(state,all,options);assert.equal(second.length,10);
 return {ids:second.map(q=>q.id),errors:state.journal[0].answers.filter(a=>a.result==='wrong').length,state};
}
const clean=run(false),weak=run(true);assert.equal(clean.errors,0);assert.equal(weak.errors,3);
 assert.notEqual(clean.ids.join(),weak.ids.join(),'native adaptation differs');
 assert(weak.ids.includes(expectedIds[6]),'wrong Passe is reviewed');
 for(const id of [expectedIds[3],expectedIds[6],expectedIds[8]])assert.equal(weak.state.entries[id].result,'wrong');
const legacy=api.empty(),legacyOpt={...options};delete legacyOpt.editorialS1V5;
const previous=api.start(legacy,cat.exercises,legacyOpt);
const restored=api.load(JSON.stringify(legacy));equal(api.start(restored,all,options).map(q=>q.id),previous.map(q=>q.id),'pre-V5 active preserved');
const d=cat.exercises.map(q=>{const decision=ed.contextDecision(q),display=ed.displayContext(q);return {id:q.id,decision,presentation:decision==='conserver'?(display===q.context.trim()?'intégrale':'abrégée'):'masquée',...(decision==='conserver'&&display!==q.context.trim()?{display}:{})};}).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
equal(d,manifest.decisions,'all 3000 IDs accounted for');
assert.equal(new Set(d.map(x=>x.id)).size,3000);
for(const q of cat.exercises.filter(x=>/blackwood|rkcb|atout.+agréé|vulnérable contre/i.test(x.context)))assert.equal(ed.contextDecision(q),'conserver',q.id);
assert.equal(ed.contextDecision({id:'test',theme:'chelem',auction:['Partenaire : 4SA'],context:'Atout Pique agréé. Blackwood cinq clés, réponses 30-41.'}),'conserver');
assert.equal(ed.contextDecision({id:'test',theme:'drury',auction:['Partenaire : 1♥'],context:'Vous avez passé en première position.'}),'conserver');
assert.equal(ed.contextDecision({id:'test',theme:'red',auction:['Vous : 1♦'],context:'Vous avez ouvert de 1♦ et votre partenaire a répondu 1♥. Quelle est votre redemande ?'}),'conserver','incomplete auction must keep text');
assert.equal(ed.contextDecision({id:'test',theme:'red',auction:['Vous : 1♦','Partenaire : 1♥'],context:'Vous avez ouvert de 1♦ et votre partenaire a répondu 1♥. Quelle est votre redemande ?'}),'masquer-sequence-redondante');
console.log('PASS S1 exact / histories / adaptation / 3000 contexts',JSON.stringify({counts:manifest.counts,cleanS2:clean.ids,wrongS2:weak.ids}));
assert.deepEqual(manifest.presentations,d.reduce((o,v)=>(o[v.presentation]=(o[v.presentation]||0)+1,o),{}));
const protectedTerms=[/blackwood/ig,/rkcb/ig,/30[–-]41/g,/non vulnérabl(?:e|es)/ig,/vulnérabilit[ée]/ig,/tous non vulnérables/ig,/n['’]avez pas passé/ig,/sans walsh/ig,/mini[ -]cue[ -]bid/ig,/auto[ -]forcing/ig,/non forcing/ig];
for(const q of cat.exercises){
 const decision=ed.contextDecision(q),display=ed.displayContext(q);
 if(decision==='conserver'){
  assert(display.length,q.id+' retained text is nonempty');
  for(const re of protectedTerms)if(q.context.match(re)?.length)assert(display.match(re)?.length,q.id+' lost '+re);
 }else assert.equal(display,'',q.id+' hidden text');
}
const incomplete={id:'fixture-incomplete',theme:'chelem',auction:['Partenaire : 4SA'],context:'Atout Pique agréé. Blackwood cinq clés, réponses 30-41. Quelle est votre réponse ?'};
assert.equal(ed.displayContext(incomplete),'Atout Pique agréé. Blackwood cinq clés, réponses 30-41.');
const complete={id:'fixture-complete',theme:'intervenir',auction:['Adversaire : 1♥'],context:'Votre adversaire de droite ouvre de 1♥. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?'};
assert.equal(ed.displayContext(complete),'');
const vulnerable={...complete,context:'L’adversaire de droite vient d’ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?'};
assert.equal(ed.displayContext(vulnerable),'Non vulnérable contre vulnérables.');
assert.equal(ed.displayContext({...complete,context:'La force est estimée à 1.5 levées. Quelle est votre enchère ?'}),'La force est estimée à 1.5 levées.');
console.log('PASS présentation',JSON.stringify(manifest.presentations));

assert.equal(ed.displayContext(cat.exercises.find(q=>q.id==='SEF-V410-018')),'','generic second turn');
assert.equal(ed.displayContext(cat.exercises.find(q=>q.id==='SEF-V3-025-1')),'','explicit Texas rectification');
assert.equal(ed.displayContext(cat.exercises.find(q=>q.id==='SEF-V4-100-2')),'','explicit initial pass and third position');
assert.equal(ed.displayContext(cat.exercises.find(q=>q.id==='SEF-Q400-D-085')),'Atout Pique fixé, réponses 30–41. Les enchères adverses non indiquées sont des Passes.','retain agreed trump and key count');

// Revue complémentaire : contrôle des 19 formulations sur les enchères réelles.
for(const [id,expected] of [["SEF-L01-C-01","Vous jouez Rubensohl. Personne n'est vulnérable."],["SEF-L01-C-02","Vous jouez Rubensohl. Personne n'est vulnérable."],["SEF-L01-C-03","Vous jouez Rubensohl. Personne n'est vulnérable."],["SEF-L01-C-04","Vous jouez la variante Rubensohl du cours."],["SEF-L01-D-01","Vous jouez Rubensohl."],["SEF-L01-D-02","Vous jouez Rubensohl."],["SEF-L01-D-03","Vous jouez Rubensohl."],["SEF-L01-F-03","Drury fitté."],["SEF-L01-F-05","Drury fitté."],["SEF-L01-F-06","Drury fitté."],["SEF-L13-002","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-L14-006","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-L14-016",""],["SEF-L17-011","Vous jouez Rubensohl."],["SEF-Q400-C-030","Tous non vulnérables."],["SEF-Q400-C-031","Tous non vulnérables."],["SEF-Q400-C-032","Tous non vulnérables."],["SEF-Q400-C-034","Tous non vulnérables."],["SEF-Q400-C-035","Tous non vulnérables."],["SEF-Q400-C-036","Tous non vulnérables."],["SEF-Q400-C-037","Tous non vulnérables."],["SEF-Q400-C-038","Tous non vulnérables."],["SEF-Q400-C-039","Tous non vulnérables."],["SEF-Q400-C-040","Tous non vulnérables."],["SEF-Q400-C-041","Tous non vulnérables."],["SEF-Q400-C-042","Tous non vulnérables."],["SEF-Q400-C-043","Tous non vulnérables."],["SEF-Q400-C-044","Tous non vulnérables."],["SEF-Q400-C-045","Tous non vulnérables."],["SEF-Q400-C-046","Tous non vulnérables."],["SEF-Q400-C-080","Non vulnérable contre vulnérables."],["SEF-Q400-C-081","Non vulnérable contre vulnérables."],["SEF-Q400-C-082","Non vulnérable contre vulnérables."],["SEF-Q400-C-083","Non vulnérable contre vulnérables."],["SEF-Q685-C-007","Tous non vulnérables."],["SEF-Q685-C-008","Tous non vulnérables."],["SEF-Q685-C-009","Tous non vulnérables."],["SEF-Q685-C-010","Tous non vulnérables."],["SEF-Q685-C-011","Tous non vulnérables."],["SEF-Q685-C-012","Tous non vulnérables."],["SEF-Q685-C-013","Tous non vulnérables. Intervention naturelle du partenaire."],["SEF-Q685-C-015","Tous non vulnérables. Intervention naturelle du partenaire."],["SEF-Q685-C-016","Tous non vulnérables. Intervention naturelle du partenaire."],["SEF-Q685-C-018","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-019","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-020","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-021","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-022","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-023","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-024","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-025","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-026","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-027","Tous non vulnérables. Réponses à 1SA d'intervention selon le cours."],["SEF-Q685-C-052","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-053","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-054","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-055","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-056","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-057","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-058","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-060","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-061","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-062","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-063","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-064","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-065","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-066","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-067","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-068","Tous non vulnérables."],["SEF-Q685-C-070","Tous non vulnérables."],["SEF-Q685-C-072","Tous non vulnérables."],["SEF-Q685-C-073","Tous non vulnérables."],["SEF-Q685-C-074","Tous non vulnérables."],["SEF-Q685-C-075","Tous non vulnérables."],["SEF-Q685-C-077","Tous non vulnérables."],["SEF-Q685-C-078","Tous non vulnérables. Intervention naturelle du partenaire."],["SEF-Q685-C-088","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-089","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-090","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-091","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-092","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-093","Tous non vulnérables."],["SEF-Q685-C-094","Tous non vulnérables."],["SEF-Q685-C-132","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-133","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-134","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-135","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-136","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-137","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-138","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-139","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-140","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-141","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-142","Tous non vulnérables. Intervention naturelle."],["SEF-Q685-C-157","Tous non vulnérables."],["SEF-Q685-C-158","Tous non vulnérables."],["SEF-Q685-C-159","Tous non vulnérables."],["SEF-Q685-C-160","Tous non vulnérables."],["SEF-Q685-C-162","Tous non vulnérables."],["SEF-V4-076-3","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-077-1","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-078-1","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-082-1","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-083-1","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-089-1","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-090-1","Redemande de 1SA : 12–14 H. Roudi à trois réponses."],["SEF-V4-102-1","Drury fitté."],["SEF-V483-001",""],["SEF-V483-002",""],["SEF-V483-003",""],["SEF-V483-004",""],["SEF-V483-005",""],["SEF-V483-006",""],["SEF-V483-007",""],["SEF-V483-008",""],["SEF-V485-001","Vous n'avez pas passé d'entrée."],["SEF-V485-002","Vous n'avez pas passé d'entrée. Votre camp est non vulnérable, les adversaires vulnérables."],["SEF-V485-003","Vous n'avez pas passé d'entrée."],["SEF-V485-004","Vous n'avez pas passé d'entrée."],["SEF-V485-005","Vous n'avez pas passé d'entrée."],["SEF-V485-006","Vous n'avez pas passé d'entrée."],["SEF-V485-007","Vous n'avez pas passé d'entrée."],["SEF-V485-008","Vous n'avez pas passé d'entrée."],["SEF-V485-009","Vous n'avez pas passé d'entrée."],["SEF-V485-010","Vous n'avez pas passé d'entrée."],["SEF-V485-011","Vous n'avez pas passé d'entrée. Votre camp est vulnérable, les adversaires non vulnérables."]])assert.equal(ed.displayContext(cat.exercises.find(q=>q.id===id)),expected,id+' reviewed context');
