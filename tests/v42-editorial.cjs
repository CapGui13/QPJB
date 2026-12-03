'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),html=read('quizz.html');
// Separate historical fixture receipt from the live candidate's pedagogical contract.
const mode=process.argv[2]||'current';assert(['historical','current'].includes(mode));
const historical=mode==='historical';
const program=JSON.parse(read('quizz-parcours.js').match(/const PROGRAMME65=(\[.*\]);/)[1]);
const scope={};scope.window=scope;scope.self=scope;scope.globalThis=scope;vm.createContext(scope);
for(const m of html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g))if(m[1]!=='quizz-coherence-study-ui.js')vm.runInContext(read(m[1]),scope,{filename:m[1]});
vm.runInContext(html.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0],scope);
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
// V35: use the same prepared catalogue and revision envelope as quizz.html.
const api=scope.QPJBParcours,ed=scope.QPJBEditorialS1,rev=scope.QPJBRevisionsV17,meta=scope.QPJBPrerequis.byId;
const previous=rev.prepare(ed.prepare(raw,scope.QPJBPrerequis),meta,{v49Editorial:false}),previousById=new Map(previous.map(q=>[q.id,q]));
const ex=rev.prepare(ed.prepare(raw,scope.QPJBPrerequis),meta),options={...scope.coherenceOptions(),...(historical?{v39EarlyReview:false,v40Relevance:false,v42Spacing:false}:{})},byId=new Map(ex.map(q=>[q.id,q])),guided=rev.create(api,ex,meta,options);
// Frozen production V33 deck order (unchanged by the V35 explanation-only release).
const expected=[["SEF-N023-1","SEF-Q685-B-004","SEF-Q400-A-018","SEF-N012-1","SEF-EDITORIAL-S1-V15-20H","SEF-PN26-M1-001","SEF-EDITORIAL-S1-V5-07","SEF-Q400-A-010","SEF-EDITORIAL-S1-V5-09","SEF-006-1"],["SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-Q400-A-026","SEF-EDITORIAL-S2-V2-04","SEF-022-1","SEF-028-1","SEF-016-1","SEF-EDITORIAL-S2-V2-08","SEF-V410-022","SEF-PN26-M1-005"],["SEF-PN26-M1-021","SEF-PN26-M1-032","SEF-Q400-A-041","SEF-Q400-A-039","SEF-N074-1","SEF-N076-2","SEF-Q26-M1-012","SEF-N045-1","SEF-V44-010","SEF-PN26-M1-022"],["SEF-002-1","SEF-004-1","SEF-V44-003","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-Q400-B-015","SEF-EDITORIAL-S4-V16-MIN","SEF-EDITORIAL-S4-V16-MAX"],["SEF-044-1","SEF-N107-2","SEF-Q685-A-100","SEF-N124-1","SEF-048-1","SEF-Q400-A-062","SEF-043-1","SEF-V411-006","SEF-V49-036","SEF-050-2"],["SEF-N082-2","SEF-034-1","SEF-V44-016","SEF-036-1","SEF-039-2","SEF-040-2","SEF-045-1","SEF-V411-003","SEF-Q685-A-113","SEF-049-1"]];
const historicalFixture=[{"number":3,"objective":"Évaluer le fit majeur, choisir le niveau du soutien et distinguer 1SA du changement de couleur au palier de deux.","items":[{"id":"SEF-PN26-M1-021","theme":"Réponses à l’ouverture majeure","hand":[["R","8","4"],["D","9","5"],["9","7","3","2"],["8","6","4"]],"h":5,"shape":[3,3,4,3],"auction":["Partenaire : 1♥"],"displayContext":"","answer":"Passe","explain":"5 HLD avec trois atouts : il manque un point pour soutenir. Passe.","repeat":false},{"id":"SEF-PN26-M1-032","theme":"Réponses à l’ouverture majeure","hand":[["R","8"],["D","9","5"],["9","7","3","2"],["8","6","4","3"]],"h":5,"shape":[2,3,4,4],"auction":["Partenaire : 1♥"],"displayContext":"","answer":"2♥","explain":"5 H et un doubleton : 6 HLD. Le fit est connu, soutien simple à 2♥.","repeat":false},{"id":"SEF-027-1","theme":"Réponses à l’ouverture majeure","hand":[["R","9","5","3"],["9","4","3"],["A","8","7","5"],["4","3"]],"h":7,"shape":[4,3,4,2],"auction":["Partenaire : 1♠"],"displayContext":"","answer":"2♠","explain":"7 H + 2 pour le neuvième atout + 1 pour le doubleton = 10 HLD. Soutien simple à 2♠.","repeat":false},{"id":"SEF-V44-010","theme":"Réponses à l’ouverture majeure","hand":[["R","9","6","5"],["7","3","2"],["A","D","9","6"],["9","7"]],"h":9,"shape":[4,3,4,2],"auction":["Partenaire : 1♠"],"displayContext":"","answer":"3♠","explain":"9 H + 2 pour le neuvième atout + 1 pour le doubleton = 12 HLD. Soutien invitant à 3♠.","repeat":false},{"id":"SEF-Q400-A-041","theme":"Réponses à l’ouverture majeure","hand":[["8"],["R","D","10","7","4"],["V","9","6","3"],["D","8","5"]],"h":8,"shape":[1,5,4,3],"auction":["Partenaire : 1♠"],"displayContext":"","answer":"1SA","explain":"8 H et cinq Cœurs : pas la force pour répondre 2♥, pas de fit à Pique. 1SA de recours.","repeat":false},{"id":"SEF-N074-1","theme":"Réponses à l’ouverture majeure","hand":[["A","8"],["V","10","7","6","3"],["R","10","2"],["R","V","3"]],"h":12,"shape":[2,5,3,3],"auction":["Partenaire : 1♠"],"displayContext":"Vous n’avez pas passé d’entrée.","answer":"2♥","explain":"12 H et cinq Cœurs : réponse naturelle de 2♥, forcing et auto-forcing.","repeat":false},{"id":"SEF-N076-2","theme":"Réponses à l’ouverture majeure","hand":[["V","8"],["D","V","6","4"],["A","5"],["R","V","10","5","3"]],"h":12,"shape":[2,4,2,5],"auction":["Partenaire : 1♠"],"displayContext":"Vous n’avez pas passé d’entrée.","answer":"2♣","explain":"12 H mais quatre Cœurs seulement. 2♥ promettrait cinq cartes : on annonce les Trèfles.","repeat":false},{"id":"SEF-Q400-A-039","theme":"Réponses à l’ouverture majeure","hand":[["R","8","2"],["7","4"],["A","D","9","5","2"],["V","6","3"]],"h":10,"shape":[3,2,5,3],"auction":["Partenaire : 1♥"],"displayContext":"","answer":"1SA","explain":"10 H et cinq Carreaux : 11 HL, insuffisant pour un 2 sur 1 (11 H ou 12 HL). 1SA de recours.","repeat":false},{"id":"SEF-Q26-M1-012","theme":"Réponses à l’ouverture majeure","hand":[["8","4"],["R","7","2"],["R","6"],["A","10","9","7","5","3"]],"h":10,"shape":[2,3,2,6],"auction":["Partenaire : 1♠"],"displayContext":"Vous n’avez pas passé d’entrée.","answer":"2♣","explain":"10 H et six Trèfles : 12 HL. La force pour un changement de couleur au palier de deux est atteinte.","repeat":false},{"id":"SEF-N045-1","theme":"Réponses à l’ouverture mineure","hand":[["A","D","3"],["D","V","7"],["5","2"],["R","7","6","5","2"]],"h":12,"shape":[3,3,2,5],"auction":["Partenaire : 1♦"],"displayContext":"Vous n’avez pas passé d’entrée.","answer":"2♣","explain":"12 H et cinq Trèfles, sans majeure quatrième ni fit Carreau : 2♣ naturel, forcing et auto-forcing.","repeat":false}]},{"number":4,"objective":"Distinguer Passe, invitation et manche sur 1SA ; comparer les réponses naturelles à SA sur mineure et affiner les seuils d’ouverture.","items":[{"id":"SEF-Q400-B-007","theme":"Réponses à 1SA","hand":[["V","8","3"],["D","7"],["R","8","4","2"],["V","9","5","2"]],"h":7,"shape":[3,2,4,4],"auction":["Partenaire : 1SA"],"displayContext":"","answer":"Passe","explain":"7 H face à 15–17 H : au maximum 24 H. Sans majeure à rechercher, Passe.","repeat":false},{"id":"SEF-Q400-B-008","theme":"Réponses à 1SA","hand":[["D","8","3"],["R","7"],["V","9","4","2"],["D","8","6","2"]],"h":8,"shape":[3,2,4,4],"auction":["Partenaire : 1SA"],"displayContext":"","answer":"2SA","explain":"8 H sans majeure quatrième : la manche est possible si le partenaire est maximum. Proposition à 2SA.","repeat":false},{"id":"SEF-Q400-B-010","theme":"Réponses à 1SA","hand":[["R","7","3"],["D","8","6"],["A","V","9","4"],["8","6","2"]],"h":10,"shape":[3,3,4,3],"auction":["Partenaire : 1SA"],"displayContext":"","answer":"3SA","explain":"10 H face à 15–17 H : au moins 25 H dans le camp. Sans majeure quatrième, 3SA.","repeat":false},{"id":"SEF-N091-3","theme":"Réponses à 1SA","hand":[["9","3","2"],["R","5","3"],["A","V","6","5","3"],["9","6"]],"h":8,"shape":[3,3,5,2],"auction":["Partenaire : 1SA"],"displayContext":"","answer":"2SA","explain":"8 H et cinq Carreaux : 9 HL. Sans majeure quatrième, proposition de manche à 2SA.","repeat":false},{"id":"SEF-002-1","theme":"Choisir son ouverture","hand":[["10","7","5","2"],["A","R","5"],["A","5","4"],["A","D","6"]],"h":17,"shape":[4,3,3,3],"auction":[],"displayContext":"","answer":"1SA","explain":"17 H réguliers, sans majeure cinquième : ouverture de 1SA (15–17 H).","repeat":false},{"id":"SEF-004-1","theme":"Choisir son ouverture","hand":[["R","V","10","4"],["R","D","3"],["A","D","6"],["A","D","7"]],"h":21,"shape":[4,3,3,3],"auction":[],"displayContext":"","answer":"2SA","explain":"21 H réguliers : ouverture de 2SA (20–21 H).","repeat":false},{"id":"SEF-V44-005","theme":"Réponses à l’ouverture mineure","hand":[["D","5","4"],["D","5","3"],["A","7","2"],["R","8","6","5"]],"h":11,"shape":[3,3,3,4],"auction":["Partenaire : 1♣"],"displayContext":"","answer":"2SA","explain":"11 H réguliers sans majeure quatrième ni quatre Carreaux : 2SA naturel, proposition de manche (11–12 H).","repeat":false},{"id":"SEF-V44-006","theme":"Réponses à l’ouverture mineure","hand":[["V","3","2"],["D","4","3"],["A","V","10","5"],["A","7","4"]],"h":12,"shape":[3,3,4,3],"auction":["Partenaire : 1♦"],"displayContext":"","answer":"2SA","explain":"12 H dans une main régulière, sans majeure quatrième. On privilégie 2SA naturel plutôt qu’un soutien mineur.","repeat":false},{"id":"SEF-V44-007","theme":"Réponses à l’ouverture mineure","hand":[["R","5","2"],["A","V","5"],["8","6","3"],["A","D","9","3"]],"h":14,"shape":[3,3,3,4],"auction":["Partenaire : 1♣"],"displayContext":"","answer":"3SA","explain":"14 H réguliers, sans majeure quatrième et avec les deux majeures arrêtées : 3SA naturel.","repeat":false},{"id":"SEF-V44-003","theme":"Choisir son ouverture","hand":[["10","7"],["A","D","V","9","5","3"],["A","10","4"],["5","3"]],"h":11,"shape":[2,6,3,2],"auction":[],"displayContext":"","answer":"1♥","explain":"11 H et six Cœurs : 13 HL. La force d’ouverture est atteinte, on ouvre de 1♥.","repeat":false}]},{"number":5,"objective":"Choisir la redemande minimale de l’ouvreur : 1SA, soutien, répétition sixième ou nouvelle majeure au palier de un.","items":[{"id":"SEF-044-1","theme":"Redemande de l’ouvreur","hand":[["V","9","5"],["R","D","4"],["A","6","3"],["D","10","9","6"]],"h":12,"shape":[3,3,3,4],"auction":["Vous : 1♣","Partenaire : 1♠"],"displayContext":"","answer":"1SA","explain":"12 H réguliers et trois Piques : le fit n’est pas connu. Redemande à 1SA (12–14 H).","repeat":false},{"id":"SEF-N107-2","theme":"Redemande de l’ouvreur","hand":[["10","9","8","6"],["A","V","9"],["A","R","2"],["V","6","2"]],"h":13,"shape":[4,3,3,3],"auction":["Vous : 1♣","Partenaire : 1♠"],"displayContext":"","answer":"2♠","explain":"Le répondant promet au moins quatre Piques. Avec quatre Piques et 13 HLD, soutien simple à 2♠.","repeat":false},{"id":"SEF-Q685-A-100","theme":"Redemande de l’ouvreur","hand":[["A","D","9"],["9","3"],["A","R","8","5","3"],["7","3","2"]],"h":13,"shape":[3,2,5,3],"auction":["Vous : 1♦","Partenaire : 1♥"],"displayContext":"","answer":"1SA","explain":"13 H réguliers et seulement deux Cœurs. Cinq Carreaux ne justifient pas de les répéter : 1SA.","repeat":false},{"id":"SEF-N124-1","theme":"Redemande de l’ouvreur","hand":[["4","2"],["A","R","10","6","5"],["A","6","5"],["D","8","5"]],"h":13,"shape":[2,5,3,3],"auction":["Vous : 1♥","Partenaire : 1♠"],"displayContext":"","answer":"1SA","explain":"13 H réguliers, cinq Cœurs seulement et pas de fit Pique : 1SA (12–14 H).","repeat":false},{"id":"SEF-048-1","theme":"Redemande de l’ouvreur","hand":[["6","4"],["D","V","8","7","6","3"],["A","R","8"],["R","3"]],"h":13,"shape":[2,6,3,2],"auction":["Vous : 1♥","Partenaire : 1♠"],"displayContext":"","answer":"2♥","explain":"13 H, six Cœurs et pas de fit Pique : répétition simple à 2♥.","repeat":false},{"id":"SEF-Q400-A-062","theme":"Redemande de l’ouvreur","hand":[["R","D","9","4"],["A","V","8","6","2"],["8","3"],["D","5"]],"h":12,"shape":[4,5,2,2],"auction":["Vous : 1♥","Partenaire : 1♠"],"displayContext":"","answer":"2♠","explain":"Quatre Piques face aux quatre promis : priorité au fit Pique, même avec cinq Cœurs. Soutien à 2♠.","repeat":false},{"id":"SEF-043-1","theme":"Redemande de l’ouvreur","hand":[["A","V","10","3"],["R","7","6"],["8","6","5","3"],["A","10"]],"h":12,"shape":[4,3,4,2],"auction":["Vous : 1♦","Partenaire : 1♥"],"displayContext":"","answer":"1♠","explain":"Trois Cœurs ne suffisent pas à garantir le fit. Quatre Piques : on recherche le fit à 1♠.","repeat":false},{"id":"SEF-V49-042","theme":"Redemande de l’ouvreur","hand":[["A","3"],["V","10","9","7"],["A","R","V","10","3"],["10","8"]],"h":13,"shape":[2,4,5,2],"auction":["Vous : 1♦","Partenaire : 1♥"],"displayContext":"","answer":"2♥","explain":"Quatre Cœurs face aux quatre promis. 16 HLD : soutien simple à 2♥, prioritaire sur les Carreaux.","repeat":false},{"id":"SEF-V49-036","theme":"Redemande de l’ouvreur","hand":[["7","6","2"],["A","6"],["A","8"],["A","V","9","8","4","2"]],"h":13,"shape":[3,2,2,6],"auction":["Vous : 1♣","Partenaire : 1♦"],"displayContext":"","answer":"2♣","explain":"13 H et six Trèfles : répétition naturelle à 2♣, sans supplément de force.","repeat":false},{"id":"SEF-050-2","theme":"Redemande de l’ouvreur","hand":[["R","9","7","6","5","3"],["D","3"],["A","6","3"],["A","4"]],"h":13,"shape":[6,2,3,2],"auction":["Vous : 1♠","Partenaire : 1SA"],"displayContext":"","answer":"2♠","explain":"13 H et six Piques : répétition simple à 2♠. Un saut à 3♠ montrerait davantage de force.","repeat":false}]}];
const json=x=>JSON.stringify(x),ids=d=>Array.from(d,q=>q.id);
assert.equal(raw.length,3000);assert.equal(ex.length,3008);assert.equal(byId.size,3008);
for(const q of ex.filter(x=>/^SEF-EDITORIAL-S2/.test(x.id))){assert.equal(q.hand.flat().length,13);assert.equal(q.h,q.hand.flat().reduce((n,c)=>n+({A:4,R:3,D:2,V:1}[c]||0),0));assert(q.hand.every(s=>new Set(s).size===s.length));assert(q.choices.includes(q.answer));}
// Preserve the independent historical hand/shape/answer expectations. Explanations have a new independent V35 reference below.
for(const s of historicalFixture)for(const q of s.items){const a=byId.get(q.id);assert(a,q.id);for(const k of ['hand','h','shape','answer'])assert.equal(json(a[k]),json(q[k]),q.id+' '+k);}
for(const [id,h,answer] of [['SEF-EDITORIAL-S1-V15-20H',20,'2SA'],['SEF-PN26-M1-022',12,'2SA'],['SEF-Q400-B-015',5,'3SA'],['SEF-EDITORIAL-S4-V16-MIN',15,'Passe'],['SEF-EDITORIAL-S4-V16-MAX',17,'3SA'],['SEF-V411-006',15,'3♥']]){
 const q=byId.get(id);assert(q,id);assert.equal(q.h,h,id);assert.equal(q.answer,answer,id);
}
// Compare the effective explanations to the accepted independent 16-lot delivery manifests, including reserves.
const manifests=['L01-L04','L05-L08','L09-L12','L13-L16'].flatMap(n=>JSON.parse(read('audit/v35/consolidation/'+n+'.json')));
assert.equal(manifests.length,16);
const v36=JSON.parse(read('audit/v36/reserves.json'));
const v38Context=JSON.parse(read('audit/v38/v36-context-expectations.json'));assert.equal(v36.rows.length,34);const deltas=new Map(v36.rows.map(r=>[r.id,r]));assert.equal(deltas.size,34);
const delivered=new Set();let rewritten=0,kept=0,reserved=0;
for(const lot of manifests)for(const row of lot.results){
 assert(!delivered.has(row.id),'Duplicate delivery '+row.id);delivered.add(row.id);
 assert(previousById.has(row.id),'Missing effective card '+row.id);
 const change=deltas.get(row.id);if(change){assert.equal(row.statut,'reserve');assert.equal(change.avant,row.apres);assert.equal(previousById.get(row.id).explain,change.apres,row.id+' V36 explanation');if(Object.hasOwn(change,'context')){assert.equal(previousById.get(row.id).context,change.context);assert(Object.hasOwn(v38Context,row.id),row.id+' missing V38 display fixture');assert.equal(scope.QPJBAuctionNotesV17.displayContext(previousById.get(row.id),ed.displayContext(previousById.get(row.id)),{v49Editorial:false}),v38Context[row.id],row.id+' visible context');}}else assert.equal(previousById.get(row.id).explain,row.apres,row.id+' V35 explanation');
 if(row.statut==='reformuler'){assert.notEqual(row.avant,row.apres,row.id);rewritten++;}
 else {assert.equal(row.avant,row.apres,row.id);if(row.statut==='conserver')kept++;else {assert.equal(row.statut,'reserve');reserved++;}}
}
assert.equal(delivered.size,3008);assert.deepEqual([rewritten,kept,reserved],[2839,135,34]);assert.equal([...deltas.keys()].filter(id=>delivered.has(id)).length,34);
function answer(state,deck,wrong=false){for(let i=0;i<deck.length;i++){const q=deck[i],bad=wrong&&i===0;const choice=bad?q.choices.find(c=>c!==q.answer):q.answer;assert(guided.record(state,q,bad?'wrong':'correct',i,choice,false,false,null));}assert(guided.finish(state));}
const clean=guided.empty(),cleanDecks=[];
function actualContract(d,state,n){
 assert.equal(d.length,10,'deck size C'+n);assert.equal(new Set(ids(d)).size,10,'distinct cards C'+n);
 for(const q of d)assert(api.eligibility(q,state.course,ex,options).eligible,'ineligible C'+n+' '+q.id);
 if(n===4||n===5){
  const groups=program[n-1].g.filter(g=>g[0]==='objectif'||g[0]==='transition');
  for(const g of groups)assert(d.some(q=>g[1].includes(q.id)),'current objective not covered C'+n+' '+g[1][0]);
 }
 if(n===6){
  const texas=d.filter(q=>q.auction[0]==='Partenaire : 1SA'&&['2♦','2♥'].includes(q.answer)&&meta[q.id].concept==='sa1.texas');
  assert(texas.some(q=>q.h<8)&&texas.some(q=>q.h>=10),'C6 weak and game Texas');
  assert(new Set(texas.map(q=>q.answer)).size===2,'C6 both major Texas directions');
  assert(d.some(q=>meta[q.id].concept==='sa1.stayman'),'C6 Stayman');
  assert(d.some(q=>meta[q.id].concept.startsWith('red.')),'C6 natural rebids');
 }
}
function checkDeck(d,state,n){
 if(historical||n<=3)assert.equal(json(ids(d)),json(expected[n-1]),'frozen C'+n);
 actualContract(d,state,n);
}
for(let s=0;s<5;s++){
 const d=guided.start(clean);checkDeck(d,clean,s+1);cleanDecks.push(ids(d));
 assert.equal(json(ids(guided.start(clean))),json(ids(d)),'resume S'+(s+1));
 // Mirror the real UI guard: an active guided deck is resumed, never replaced by consolidation.
 const active=clean.reviewActive||clean.course.active;assert(active,'active guided deck');
 const dFromUI=!clean.reviewActive&&!guided.reviewDue(clean)&&!clean.course.active?api.startConsolidation(clean.course,ex,options):guided.start(clean);
 assert.equal(json(ids(dFromUI)),json(ids(d)),'active deck before consolidation S'+(s+1));
 const restored=guided.load(JSON.stringify(clean));assert.equal(json(ids(guided.start(restored))),json(ids(d)),'reload S'+(s+1));answer(clean,d);
}
assert(guided.reviewDue(clean),'Scheduled review after S5');const review=guided.start(clean);
assert.equal(review.length,10);assert.equal(new Set(ids(review)).size,10);
assert.equal(json(ids(guided.start(guided.load(JSON.stringify(clean))))),json(ids(review)),'resume scheduled review');
answer(clean,review);assert.equal(clean.course.completed,5);assert(!guided.reviewDue(clean));
const next=guided.start(clean);checkDeck(next,clean,6);cleanDecks.push(ids(next));assert(next.some(q=>['2♦','2♥'].includes(q.answer)&&q.auction[0]==='Partenaire : 1SA'&&q.h<8&&(q.shape[0]>=5||q.shape[1]>=5)),'S6 Texas');
for(let s=0;s<4;s++){const weak=guided.empty();for(let i=0;i<=s;i++){const d=guided.start(weak);answer(weak,d,i===s);}const rem=guided.start(weak);assert.equal(rem.length,10);assert.notEqual(json(ids(rem)),json(cleanDecks[s+1]),'adaptive after error in S'+(s+1));}
console.log('PASS',mode,'catalogue and pedagogical contract, S1–S6, scheduled review, clean resume and adaptive errors');
// Actual UI writes difficulty feedback to the native course inside the guided envelope.
let neutral=guided.empty();
for(let s=0;s<5;s++){const d=guided.start(neutral);assert.equal(json(ids(d)),json(cleanDecks[s]),'neutral UI feedback S'+(s+1));answer(neutral,d);assert(api.adjustDifficulty(neutral.course,'same'));neutral=guided.load(JSON.stringify(neutral));}
for(const choice of ['increase','decrease']){const changed=guided.empty();answer(changed,guided.start(changed));assert(api.adjustDifficulty(changed.course,choice));const d=guided.start(changed);assert.equal(d.length,10);assert.notEqual(json(ids(d)),json(expected[1]),'real difficulty change '+choice);}
console.log('PASS real UI neutral feedback, persisted sessions S1–S5, explicit difficulty changes remain adaptive');

// #679: signed diagnostics can survive approved text-only V35 changes, but never
// another change of hand, context, bid, choices or explanation. Check every alias.
const rawById=new Map(raw.map(q=>[q.id,q]));let aliasCount=0;
for(const q of previous){
 if(!rev.diagnosticAlias(q.id))continue;
 aliasCount++;const original=rawById.get(q.id),row=manifests.flatMap(l=>l.results).find(x=>x.id===q.id);
 assert(original&&row?.statut==='reformuler'&&!deltas.has(q.id),q.id+' alias eligibility');
 assert.equal(original.explain,row.avant);assert.equal(q.explain,row.apres);
 const {explain:a,...restA}=original,{explain:b,...restB}=q;assert.equal(json(restA),json(restB),q.id+' text-only');
 const prior=ed.diagnosticView(original);assert.notEqual(prior,original,q.id+' original signed');
 assert.equal(json(ed.diagnosticView(q)),json(prior),q.id+' same signed evidence');
 for(const altered of [{...q,explain:q.explain+' !'},{...q,answer:'9SA'},{...q,context:q.context+' !'},{...q,choices:[...q.choices,'9SA']},{...q,hand:[]}])assert.equal(ed.diagnosticView(altered),altered,q.id+' fail closed');
}
assert.equal(aliasCount,2604,'Approved text-only aliases');
const opening=byId.get('SEF-001-1');const feedback=scope.QPJBProfesseur.feedback({exercise:opening,answer:{result:'wrong',choice:'2SA',assisted:true},history:guided.empty().course});
assert.equal(feedback.canonical,opening.explain);assert.match(feedback.feedback||feedback.reminder||'',/20–21 H/);
console.log('PASS 2604 exact signed diagnostic aliases, mutation rejection, current canonical feedback');

// V49 is layered on the unchanged V35/V36 signed baseline, not a rewrite of it.
const v49=JSON.parse(read('audit/v49/approved-text.json'));
assert.equal(Object.keys(v49.explanations).length,7);assert.equal(Object.keys(v49.contexts).length,3);
const changedEx=[],changedContext=[];
for(const q of ex){
 const prior=previousById.get(q.id),row=v49.explanations[q.id];assert(prior,q.id);
 if(row){assert.equal(prior.explain,row.before,q.id);assert.equal(q.explain,row.after,q.id);changedEx.push(q.id);}
 const {explain:a,...restA}=prior,{explain:b,...restB}=q;
 assert.equal(json(restA),json(restB),q.id+' nontext data changed');
 if(!row)assert.equal(a,b,q.id+' unapproved explanation');
 const priorContext=scope.QPJBAuctionNotesV17.displayContext(prior,ed.displayContext(prior),{v49Editorial:false});
 const currentContext=scope.QPJBAuctionNotesV17.displayContext(q,ed.displayContext(q));
 const contextRow=v49.contexts[q.id];
 if(contextRow){assert.equal(priorContext,contextRow.before,q.id);assert.equal(currentContext,contextRow.after,q.id);changedContext.push(q.id);}
 else assert.equal(currentContext,priorContext,q.id+' unapproved visible context');
 if(row&&rev.diagnosticAlias(q.id))assert.equal(ed.diagnosticView(q),q,q.id+' stale alias must not apply');
}
assert.deepEqual(changedEx.sort(),Object.keys(v49.explanations).sort());
assert.deepEqual(changedContext.sort(),Object.keys(v49.contexts).sort());
for(const id of expected.slice(0,3).flat())assert(!v49.explanations[id]&&!v49.contexts[id],id+' protected historical course');
assert.equal(byId.get('SEF-V49-022').h,6);assert.equal(byId.get('SEF-V49-022').answer,'Passe');assert.match(byId.get('SEF-V49-022').explain,/9 HLD/);
console.log('PASS V49 seven exact justification fixes, three visible context fixes, full nontext invariance and protected early courses');
