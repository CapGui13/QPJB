'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const parent=read('index.html'),html=read('entrainement/index.html');
const alternateHtml=read('entrainement/qp-training-corrige.html');
const app=read('entrainement/training-app.js');
const worker=read('service-worker.js');
const core=read('entrainement/training-core.css');
const integrated=read('entrainement/training-integrated.css');
const tokens=read('qpjb-design-tokens.css');
let checks=0;
function check(v,label){assert.ok(v,label);checks++}
check(html.includes('training-data-bootstrap.js?v=20261219-integrated')&&
 alternateHtml.includes('training-data-bootstrap.js?v=20261219-integrated'),
 'both integrated training entry points use the current bootstrap');
for(const [name,css] of Object.entries({core,integrated,tokens})){
 let level=0,min=0;
 for(const c of css){if(c==='{')level++;else if(c==='}'){level--;min=Math.min(min,level)}}
 check(level===0&&min===0,name+' CSS blocks are balanced');
}
new Function(app);checks++;
const playTopicsSource=app.slice(app.indexOf('function pagePlayTopics('),app.indexOf('function miniAuction('));
check(playTopicsSource.includes('onclick="startRandomPlay()">Exercices aléatoires →') &&
  playTopicsSource.indexOf('onclick="startRandomPlay()"')<playTopicsSource.lastIndexOf('$'+'{sections}'),
  'Random card exercises button appears above the first topic');
check(!app.includes('Tous les exercices de carte →'),
  'Obsolete all-card-exercises bottom button is absent');
check(app.includes("function playBackTarget(){return randomMode?'playtopics':'list'}") &&
  app.includes("randomMode?(cat==='play'?'playtopics':'topics'):'list'"),
  'Random card exercises return to card topics, not bidding topics');
const randomPlaySource=app.slice(app.indexOf('function startRandomPlay()'),app.indexOf('function biddingBackTarget()'));
const randomPlayScenario=[
  "const D={play:[{id:'newA'},{id:'seenB'},{id:'quarantine',reviewStatus:'a_verifier'},{id:'newC'}]};",
  "const saved={seenB:{done:true}};",
  "let id='',cat='',status='',ptopic='',randomMode=false,sessionIds=[];",
  "const trainingTopicsScroll={playtopics:0};const trainingScrollY=()=>42;",
  "const trainingNavigate=fn=>fn();const sessionQuizStates={clear:()=>{}};",
  "let nextPage='';const trainingApplyPage=page=>{nextPage=page};",
  "const shuffleExercises=items=>items;",
  randomPlaySource,
  "startRandomPlay();",
  "return cat==='play'&&status==='all'&&ptopic==='all'&&randomMode&&id==='newA'&&nextPage==='quiz'&&trainingTopicsScroll.playtopics===42&&sessionIds.join(',')==='newA,newC,seenB'&&playBackTarget()==='playtopics';"
].join('\n');
check(new Function(randomPlayScenario)(),
  'Random card sessions skip quarantine, prioritize uncompleted exercises and preserve card navigation');

check(app.includes('deal-player-group')&&core.includes('.deal-player-group>.deal-marker.south'),
 'The real player seat circle is placed just above the bottom hand');
check(app.includes('function screenSeat(')&&app.includes('data-perspective=')&&app.includes('function playerSeatFromExercise('),
 'Card viewers distinguish physical table seats from screen positions');
check(app.includes('perspective:playerSeatFromExercise(x,seats)')&&
      app.includes('perspective:playerSeatFromExercise(x,d.seats)'),
 'Both multiple-choice and free-play viewers use player-centered orientation');
check(!/restartExercise|restartControl|Refaire cet exercice|restart-exercise/.test(app),
 'The redo-exercise control and callback are absent from all training screens');
check(!/restart-exercise/.test(core+integrated),
 'No obsolete redo-exercise styles remain');
new Function(worker);checks++;
check(core.includes('#root .symbol-suit.suit-black')&&core.includes('#root .symbol-suit.suit-red'),
 'Suit color rules are explicit and scoped to Training');
check(core.includes('-webkit-text-stroke:0!important')&&!core.includes('-webkit-text-stroke:.65px')&&
 integrated.includes('--qpjb-spade-outline:1.6px')&&integrated.includes('--qpjb-spade-outline:0px')&&
 integrated.includes('-webkit-text-stroke:var(--qpjb-spade-outline) #c4b8ce!important')&&integrated.includes(':not(.suit-club)'),
 'Only spades receive the external grey-lilac outline on dark surfaces; light surfaces reset it');
check(!core.includes('#b8becb')&&core.includes('-webkit-text-stroke:0!important'),
 'Clubs are pure black without the former slate override or white outline');
check(!app.includes('Afficher le visuel source')&&!app.includes('Masquer le visuel source')&&
 !app.includes('<details class="play-source">'),'The optional original diagram toggle is removed');
check(app.includes('sessionQuizStates')&&app.includes('rememberCurrentQuiz')&&app.includes('restoreQuizDetails'),
 'Previous/next remembers selected answers without restarting a visit');
check(integrated.includes('suit-club')&&integrated.includes('suit-diamond'),'Four bridge suit colors are available');
check(app.includes('FE0E')&&app.includes('FE0F'),
 'Suit normalization handles the iPhone emoji variation selectors');
// Run the actual install handler with fresh/reused/corrupted resources; the
// former cache.addAll string is no longer an adequate behavioral assertion.
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'runtime-cache-install.cjs')],{stdio:'inherit'});
checks++;
check(worker.includes('BACKGROUND_TRAINING = [...TRAINING_MODULES, ...TRAINING_FACSIMILES]')&&
 worker.includes("event.data?.type !== 'QPJB_PREFETCH_OFFLINE'"),
 'Both exercise modules and 23 images are cached progressively in the background');
check(worker.includes('length:23')&&worker.includes("'entrainement/assets/JC-'"),'all 23 original WebP diagrams are scheduled for offline caching');
check(worker.includes("url.pathname === BASE + 'entrainement/'"),'offline training document handles dynamic mode and revision parameters');
check(app.includes('function focusTrainingPage()')&&app.includes('root.focus({preventScroll:true})'),'single-page navigation restores focus for keyboard and VoiceOver');
check(html.includes('<main id="root" tabindex="-1">'),'training main is programmatically focusable');
for(const script of parent.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){
 if(script[1].trim()){new Function(script[1]);checks++}
}
check(!html.includes('training-style.css'),'obsolete stylesheet is not loaded');
check(html.indexOf('qpjb-design-tokens.css')<html.indexOf('training-core.css'),'shared tokens load before base');
check(html.indexOf('training-core.css')<html.indexOf('training-integrated.css'),'integrated CSS loads last');
check(html.indexOf('training-data-bootstrap.js')<html.indexOf('training-app.js'),'lazy data bootstrap loads before the application');
check(/<script defer src="\.\/training-data-bootstrap\.js/.test(html)&&/<script defer src="\.\/training-app\.js/.test(html),
 'Training bootstrap and app execute in source order; exercises load on demand');
check(app.includes("ensureTrainingData(initialMode==='play'?'play':'bidding')")&&
 app.includes("if(!trainingDataReady('play'))"),
 'The correct exercise module loads first and switching modes loads the other');
check(parent.includes('qpjbTrainingFadeNavigate')&&parent.includes('fadeSwap(()=>new Promise'),'QPJB owns page fades');
check(app.includes('qpjb-training-nav-request')&&app.includes('qpjb-training-nav-apply'),'iframe uses coordinated transitions');
check(parent.includes('trainingDepth')&&app.includes('qpjb-training-route-restore'),'browser history can restore pages');
check(app.includes('trainingListScroll')&&app.includes('trainingListScope'),'list scroll is retained');
check(integrated.includes('grid-template-columns:repeat(2,minmax(0,1fr))'),'QCM answers remain in two columns');
check(integrated.includes('font-size:clamp(18px,5.45vw,21px)'),'single-line hand remains readable');
check(integrated.includes('overscroll-behavior-x:contain') && integrated.includes('min-width:max-content!important'),
 'Large iOS text can scroll the four suits without shrinking card ranks');
check(!integrated.includes('/* QPJB QCM mobile : une carte compacte'),
 'Superseded mobile bidding preset is removed, not overlaid');
check(app.includes('function syncCardLead(')&&app.includes('if(!guided)syncCardLead(x)'),
 'Card answer changes update played lead without recreating the card viewer');
check(app.includes("const seat=after?playerSeatFromExercise(x,seats):resolveLeadSeat(x)"),
 'A revealed opening lead uses the actual player, including East');
check(app.includes('function cardChoicesCompact(')&&integrated.includes('.cq-stage.cq-compact .cq-options'),
 'Short card choices are responsive, while long choices retain the one-column layout');
const ambiguousDefense=app.slice(app.indexOf("if(x.type==='defense'&&!['west','east'].some"),app.indexOf('if(!ok)return cardAuction(x)+'));
check(core.includes('.legacy-defense-source .game-img')&&ambiguousDefense.includes('legacy-defense-source')&&
      ambiguousDefense.includes('src="${x.image}"')&&ambiguousDefense.includes('alt="Diagramme original de défense')&&
      !ambiguousDefense.includes('dealViewer('),
 'Ambiguous historical diagrams retain the unrotated original source and accessible image text, never invented seats');
check(app.includes('function resultLabel(')&&app.includes('Validé au premier choix')&&
      app.includes('À retravailler : premier choix non validé')&&
      app.includes('REVIEW_AFTER_DAYS=30'),
 'Progress statuses distinguish first-choice validity, failed answers and 30-day revisions');
check(app.includes('class="muted training-count"')&&core.includes('.training-count')&&
      core.includes('.play-free-panel'),
 'Reused training list and exercise styles do not rely on inline declarations');
check(app.includes('function updateBiddingAnswer('),'answer feedback is updated in place');
check(app.includes('function updateCardAnswer(')&&app.includes('function uncheckCardAnswer('),'card QCM updates and unchecks without rerender');
check(app.includes('cardAnswerArea(x,true)')&&app.includes('cardAnswerArea(x)'),'regular and guided card corrections use in-place containers');
check(!app.includes('recordAnswer(id,index,ok);render()'),'answer handler must not force a full page render');
const seatFunction=app.match(/function seatFromLabel\(label,fallback='south'\)\{[^}]+\}/)?.[0];
check(!!seatFunction,'seat parser must be present');
const seatFromLabel=new Function(seatFunction+'; return seatFromLabel;')();
check(seatFromLabel('Vous · Ouest')==='west','Ouest must not be mistaken for Est');
check(seatFromLabel('Vous · Est')==='east','Est seat recognized correctly');
check(seatFromLabel('Mort · Nord')==='north','dummy remains North');
check(seatFromLabel('Mort · Sud')==='south'&&seatFromLabel('Mort · Ouest')==='west',
 'Explicit dummy compass position wins over the default North convention');
check(app.includes('defense-adjacent')&&app.includes('const defenseSide='),'adjacent defense layout implemented');
check(integrated.includes('prefers-reduced-motion'),'reduced motion is supported');
const raw=read('entrainement/training-data.js').trim();
check(raw.startsWith('const D=')&&raw.endsWith(';'),'data is separate from app');
// Seul le bootstrap est chargé à l'ouverture : le fichier maître sert aux audits
// et grandit naturellement avec les nouveaux exercices, sans ralentir l'accueil.
const lazyInit=read('entrainement/training-data-bootstrap.js');
check(lazyInit.length<8000&&!lazyInit.includes('data:image/'),
 'initial lazy-loaded metadata stays compact without embedded binary facsimiles');
check(raw.length<1500000&&!raw.includes('data:image/webp;base64,'),
 'complete source dataset remains bounded without embedded WebP facsimiles');
const data=JSON.parse(raw.slice(8,-1));

const lot02Bid=id=>data.bidding.find(x=>x.id===id);
const lot02Play=id=>data.play.find(x=>x.id===id);
check(lot02Bid('EN-BH-133-01').question.includes('sujet original indique 1♥')&&lot02Bid('EN-BH-133-01').correct==='1SA','Lot02 subject/correction divergence disclosed');
check(lot02Bid('EN-BH-136-06').question.includes('sans arrêt ♠')&&lot02Bid('EN-BH-136-06').correct==='1SA','Lot02 1NT without stopper scoped');
check(lot02Bid('EN-BH-140-06').question.includes('vulnérabilité favorable')&&lot02Bid('EN-BH-140-06').explanation.includes('Passe'),'Lot02 competitive bid conditions disclosed');
check(/Dans votre paire, quand la longueur à Pique est déjà connue, une haute carte demande préférentiellement la plus chère des deux couleurs restantes hors atout/.test(lot02Play('JC-BH-129-01').prompt)&&lot02Play('JC-BH-129-01').answerText.includes('hypothèse'),'Lot02 signal agreement explicit');
const lot02Clubs=lot02Play('JC-BH-132-M02');
check(lot02Clubs.holdings[0].rows[0].ranks==='ARV109'&&lot02Clubs.holdings[1].rows[0].ranks==='42'&&
 /quelle ligne privilégie(?:r|z-vous)/i.test(lot02Clubs.prompt)&&
 lot02Clubs.answerText.includes('oblige Sud à fournir ♣2 ou ♣4')&&
 lot02Clubs.answerText.includes('43,2 %')&&lot02Clubs.answerText.includes('28,3 %')&&
 lot02Clubs.answerText.includes('♣D quatrième en Ouest')&&
 !lot02Clubs.answerText.includes('ne consomme aucune'),
 'Lot02 clubs: two small South cards support two finesses; exact probability comparison verified');

const lot02Combinations=(n,k)=>{
 if(k<0||k>n)return 0;
 let c=1;
 for(let i=1;i<=k;i++)c=c*(n+1-i)/i;
 return Math.round(c);
};
const lot02Total=lot02Combinations(26,13);
const lot02QueenWest=k=>lot02Combinations(5,k-1)*lot02Combinations(20,13-k);
const lot02Double=[1,2,3,4].reduce((s,k)=>s+lot02QueenWest(k),0)/lot02Total;
const lot02Probe=([1,2,3].reduce((s,k)=>s+lot02QueenWest(k),0)+lot02QueenWest(1))/lot02Total;
check(Math.abs(lot02Double-0.43198757763975154)<1e-10&&
 Math.abs(lot02Probe-0.2826086956521739)<1e-10&&
 Math.round(lot02Double*1000)/10===43.2&&Math.round(lot02Probe*1000)/10===28.3,
 'Lot02 full 13-card combinatorial count independently verifies two fixed club lines');

check(lot02Play('JC-BH-091-P2-2').answerText.includes('aucune reprise extérieure'),'Lot02 unnecessary entry to South removed');
check(lot02Play('JC-BH-037-M03').answerText.includes('Nord → Sud')&&lot02Play('JC-BH-037-M03').answerText.includes('♥V de Sud'),'Lot02 correct direction of heart finesse');
check(!lot02Play('JC-BH-104-P2-1').answerText.includes(' ; ')&&!lot02Play('JC-BH-104-P2-1').answerText.includes('garantie..'),'Lot02 punctuation cleaned');

// Les enchères sont triées dans la vue seulement ; l'ordre source, la bonne
// réponse et les identifiants restent inchangés.
const bidStart=app.indexOf('function biddingChoiceEntries(');
const bidEnd=app.indexOf('\nfunction quizBSource(',bidStart);
check(bidStart>0&&bidEnd>bidStart,'price-ordering helper is available');
const bidEntries=new Function(app.slice(bidStart,bidEnd)+';return biddingChoiceEntries')();
check(JSON.stringify(bidEntries(['4SA','5SA','3SA','Passe']).map(x=>x.value))===
 JSON.stringify(['Passe','3SA','4SA','5SA']),
 'bidding replies order by increasing bid value');
check(JSON.stringify(bidEntries(['3SA','Passe','3♠','3♥']).map(x=>x.index))===
 JSON.stringify([1,3,2,0]),
 'source-guided answers keep their original choice indices after sorting');
check(JSON.stringify(bidEntries(['Main 1','Main 2','Main 3','Main 4']).map(x=>x.value))===
 JSON.stringify(['Main 1','Main 2','Main 3','Main 4'])&&
 JSON.stringify(bidEntries(['Oui','Non']).map(x=>x.value))===JSON.stringify(['Oui','Non']),
 'non-bidding QCM choices are never reordered');
check(JSON.stringify(bidEntries(['Contre','1♠','Passe','1SA']).map(x=>x.value))===
 JSON.stringify(['Passe','Contre','1♠','1SA']),
 'Pass and Double have an explicit stable position before bid values');

check(data.play.filter(x=>x.topic==='Entame'&&x.reviewStatus!=='a_verifier').length===32,
 'All 24 original opening-lead problems and four new Lot 05 lead lessons remain available');
check(data.bidding.length>=560&&data.play.length>=100,'bridge exercises remain available');
check(data.bidding.every(ex=>ex.choices.includes(ex.correct)&&
  bidEntries(ex.choices).length===ex.choices.length&&
  bidEntries(ex.choices).every(entry=>ex.choices[entry.index]===entry.value)),
 'all 563 bidding exercises retain original answers, indexes and corrections');
const facsimiles=JSON.parse(read('tests/training-image-checksums.json'));
check(facsimiles.files.length===23,'23 original image facsimiles externalized');
for(const {id,sha} of facsimiles.files){
 const exercise=data.play.find(x=>x.id===id);
 check(exercise?.image==='./assets/'+id+'.webp',id+' links its original image');
 const bytes=fs.readFileSync(path.join(root,'entrainement/assets',id+'.webp'));
 const actual=crypto.createHash('sha1').update('blob '+bytes.length).update(Buffer.from([0])).update(bytes).digest('hex');
 check(actual===sha,id+' image bytes preserved');
}
check(data.play.filter(x=>x.image?.startsWith('data:image/svg+xml;base64,')).length===7,
 'seven structural SVG diagrams remain inline');
const bh17=['JC-BH-017-Q01','JC-BH-017-Q02','JC-BH-017-Q03','JC-BH-017-Q04'].map(id=>data.play.find(x=>x.id===id));
check(bh17.length===4&&bh17.every(x=>x&&x.type==='declarant'&&x.topic==='Plan de jeu'),'BH-017 is a declarer plan-of-play series');
check(bh17.every(x=>x.holdings?.[0]?.label==='Mort · Nord'&&x.holdings?.[1]?.label==='Vous · Sud'),'BH-017 has North dummy and South declarer');
check(bh17.every(x=>x.options.length===2&&Number.isInteger(x.answerIndex)),'BH-017 answer options preserved');
// Le trio de QCM de carte est accessible avec un barème documentaire non automatique.
// Lot d'extension B/C : 17 enchères + 10 jeux de carte, réserves exclues.
const extensionBidIds=["EN-BH-134-05","EN-BH-135-02","EN-BH-084-01","EN-BH-084-02","EN-BH-084-03","EN-BH-084-04","EN-BH-084-05","EN-BH-084-06","EN-BH-111-02","EN-BH-111-03","EN-BH-111-05","EN-BH-032-P2-06","EN-BH-036-P2-05","EN-BH-036-P2-06","EN-BH-040-P2-01","EN-BH-040-P2-02","EN-BH-043-P2-02"];
const extensionPlayIds=["JC-BH-107-P2","JC-BH-108-P2","JC-BH-109-P2","JC-BH-110-P2","JC-BH-115-P2","JC-BH-116-P2","JC-BH-119-P2","JC-BH-122-P2","JC-BH-123-P2","JC-BH-125-P2"];
for(const key of extensionBidIds){const q=data.bidding.find(x=>x.id===key);
 check(!!q&&q.hand.length===4&&q.hand.join(' ').replace(/10/g,'T').replace(/\s/g,'').length===13,
 'extension bidding 13-card hand: '+key);
 check(q.auction.flatMap(row=>row.map((v,i)=>v==='?'?i:-1)).filter(i=>i>=0).length===1&&
  q.auction.some(row=>row[0]==='?')&&q.choices.includes(q.correct),
 'extension bidding South seat and single expected answer: '+key);
}
for(const key of extensionPlayIds){const q=data.play.find(x=>x.id===key);
 check(!!q&&q.sourceFormat==='two_known_hands_20261106'&&q.holdings.length===2&&
 q.holdings.every(h=>h.rows.length===4&&h.rows.map(r=>r.ranks).join(' ').replace(/10/g,'T').replace(/\s/g,'').length===13),
 'extension card: only two certified 13-card hands: '+key);
}
check(data.play.find(x=>x.id==='JC-BH-116-P2').holdings[1].label==='Vous · Est'&&
 app.includes('x.holdings.length===2')&&app.includes('buildCardSeats(x)'),
 'extension defense: explicit East seat remains East regardless of sourceFormat');
check(!data.bidding.some(x=>['EN-BH-129-04','EN-BH-032-P2-04','EN-BH-040-P2-06'].includes(x.id))&&
 !data.play.some(x=>x.id==='JC-BH-117-P2'),
 'extension blocked candidates remain excluded');
// Contre-expertise des corrections documentaires BH-070 et BH-014 (2026-11-06).
const bh70 = data.bidding.find(x=>x.id==='EN-BH-070-01');
check(!!bh70 && bh70.correct==='3SA' && !bh70.choices.includes('2♣') &&
 bh70.explanation.includes('2♣') && /meilleure/.test(bh70.question),
 'BH-070: do not mark admissible 2 clubs as wrong');
const jc14 = data.play.find(x=>x.id==='JC-BH-014-Q01');
check(!!jc14 && jc14.answerIndex===0 && jc14.options[0].includes('♥3') &&
 jc14.options[0].includes('♣D') && jc14.options[0].includes('♦R') &&
 jc14.explanation.includes('six levées'),
 'BH-014: complete six-trick source plan restored');
const playAdaptations=[
 ['JC-BH-014-Q01',0],['JC-BH-028-Q04',2],['JC-BH-036-Q02',1]
];
for(const [id,answer] of playAdaptations){
 const x=data.play.find(z=>z.id===id);
 check(!!x&&x.reviewStatus==='transcrit_source'&&x.answerIndex===answer&&
  !x.quarantineReason&&x.pedagogicalArbitration?.decision==='adaptation_pedagogique',
  'adapted card exercise is accessible in ungraded source-guided mode: '+id);
 check(x.sourceOriginalPrompt?.length>20&&x.sourceOriginalOptions?.length>=3&&
  Number.isInteger(x.sourceOriginalAnswerIndex)&&x.sourceOriginalExplanation?.length>15&&
  x.quarantineHistoryBeforeArbitration?.length>30,
  'all original card questions, answers and quarantine reasons archived: '+id);
 check(x.options.length>=3&&new Set(x.options).size===x.options.length&&
  Object.keys(x.playPretryHints||{}).length===x.options.length-1&&
  x.playPretryHints[String(x.answerIndex)]===undefined,
  'distinct options and correct alternate-answer hints: '+id);
}
check(data.play.find(x=>x.id==='JC-BH-014-Q01').explanation.includes('six levées') &&
 data.play.find(x=>x.id==='JC-BH-014-Q01').options[0].includes('♥3'),
 'BH-014 retains its six-trick source plan');
check(/3 de Cœur et le mort fournit le 2(?:♥)?[. ]/.test(data.play.find(x=>x.id==='JC-BH-028-Q04').prompt)&&
 data.play.find(x=>x.id==='JC-BH-028-Q04').options[2]==='♥9',
 'third-hand equivalence is explicitly conditioned on dummy playing the deuce');
check(data.play.find(x=>x.id==='JC-BH-036-Q02').prompt.includes('reprise extérieure')&&
 data.play.find(x=>x.id==='JC-BH-036-Q02').options.every(o=>!o.includes('Jouer immédiatement le 7')),
 'suit combination has an external return and no ambiguous Ace-first distractor');

// JC-021 : contre-exemple et archive du corrige historique.
const jc021=data.play.find(x=>x.id==='JC-021');
check(!!jc021&&jc021.reviewStatus==='a_relire'&&jc021.sourceOriginalAnswerText?.includes('Est n’a plus de Pique à rejouer')&&
 jc021.answerText.includes('♠109876')&&jc021.answerText.includes('cinq levées')&&
 !jc021.answerText.includes('Il ne peut rien lui arriver')&&
 jc021.strategicAuditStatus==='contre_exemple_complet_documente_mais_plan_optimal_non_certifie',
 'JC-021 documents East five spades counterexample and archives original source');
check(jc021.pedagogicalAudit_20261103h?.counterexample?.hcp?.east===4&&
 jc021.pedagogicalAudit_20261103h?.counterexample?.hcp?.north===13,
 'JC-021 40 HCP witness and matching visible hands');

check(data.play.length===188&&data.play.filter(x=>x.reviewStatus!=='a_verifier').length===188,
 '188 card exercises including 6 Lot 06 lessons, accessible');
const bh42=data.play.find(x=>x.id==='JC-BH-042-Q01');
check(bh42?.prompt.includes('Est a ouvert de 1♠')&&bh42?.answerIndex===1,'BH-042 preserves original auction context and answer');
check(app.includes("D.play.filter(x=>x.reviewStatus!=='a_verifier'"),'play lists exclude quarantined exercises');
check(app.includes("if(!availableExercise(v))return;"),'direct navigation rejects quarantined exercise IDs');
check(app.includes("if(next==='quiz'&&!availableExercise(id))"),'old routes to quarantined exercises return to the list');
check(app.includes("x&&x.reviewStatus!=='a_verifier'?x:null"),'all exercise access checks review status');

const start=app.indexOf('let trainingNavSeq=0');
const end=app.indexOf('function playTopicId(',start);
const i=app.indexOf('function item('),j=app.indexOf('function current(',i);
check(start>=0&&end>start&&i>=0&&j>i,'navigation handlers are present');
const nav=app.slice(start,end)+'\n'+app.slice(i,j);
const harness=[
 "const sent=[],scrolls=[];let renders=0;",
 "const window={scrollY:0,scrollTo:(x,y)=>scrolls.push(y),parent:{postMessage:msg=>sent.push(msg)}};", 
  "const trainingScrollY=()=>window.scrollY,trainingScrollTo=y=>window.scrollTo(0,y);let randomMode=false;",
 "const cancelBiddingScroll=()=>{},scheduleBiddingScroll=()=>{};",
 "const location={origin:'https://test.invalid'},embeddedMode=true,integratedMode=true;",
 "const trainingDataReady=()=>true;const ensureTrainingData=()=>Promise.resolve();",
 "const requestAnimationFrame=callback=>callback();",
 "let view='topics',cat='',status='all',ptopic='all',sessionIds=[],chosen=null;",
 "let redoAttempt=null,redoAnswered=false,revealed=false,playSeen=false,id='';",
 "const document={querySelector:()=>null,getElementById:()=>null};const sessionQuizStates=new Map();const restoreQuizDetails=()=>{};const rememberCurrentQuiz=()=>{};const render=()=>{renders++};const filtered=()=>[{id:'EX1'},{id:'EX2'}];const quitTraining=()=>{};const D={bidding:[{id:'EX1'},{id:'EX2'}],play:[]};",
 nav,
 "function complete(){const p=trainingPendingNav;if(!p)throw Error('missing transition');trainingPendingNav=null;p.action();const q=trainingQueuedNav;trainingQueuedNav=null;if(q)trainingNavigate(q)}",
 "topic('2sa');const queued=view==='topics'&&sent.at(-1).type==='qpjb-training-nav-request';complete();",
 "const list=view==='list'&&cat==='2sa';window.scrollY=418;item('EX2');complete();",
 "const quiz=view==='quiz'&&id==='EX2'&&sessionIds.length===2;go('list');complete();",
 "const priorOk=view==='list'&&scrolls.at(-1)===418&&sent.filter(x=>x.type==='qpjb-training-route').length===3;",
 "topic('ouverture');topic('2sa');const secondClickQueued=!!trainingQueuedNav;complete();",
 "const secondClickInFlight=!!trainingPendingNav;complete();",
 "return queued&&list&&quiz&&priorOk&&secondClickQueued&&secondClickInFlight&&cat==='2sa'&&view==='list';"
].join('\n');
check(new Function(harness)(),'navigation and scroll preservation scenario');
// B10 ambiguity regressions : never mark an author-approved alternative as wrong.
const splitBidding=read('entrainement/training-data-bidding.js').trim();
check(splitBidding.startsWith('D.bidding=')&&splitBidding.endsWith(';'),'lazy bidding module is valid JS data');
const splitItems=JSON.parse(splitBidding.slice('D.bidding='.length,-1));
check(JSON.stringify(data.bidding)===JSON.stringify(splitItems),
 'source master and lazy bidding module stay in sync');
const excludedAlternatives=[
 {id:'EN-1m-009',answer:'1SA',excluded:'2♣',alternative:'1♦'},
 {id:'EN-1m-011',answer:'1♦',excluded:'1♠',alternative:'2♦'}
];
for(const {id,answer,excluded,alternative} of excludedAlternatives){
 const x=splitItems.find(e=>e.id===id);
 check(!!x,'documented B10 exercise exists: '+id);
 check(x.correct===answer&&x.choices.includes(answer),'correct bid is unchanged: '+id);
 check(!x.choices.includes(excluded)&&x.choices.includes(alternative),
   'second defensible bid not penalised: '+id);
 check(x.choices.length===4&&new Set(x.choices).size===4,'four unique proposals: '+id);
 check(Object.keys(x.pretryHints||{}).every(k=>x.choices.includes(k)&&k!==answer),
   'pretry hints only refer to current wrong choices: '+id);
 check(Object.keys(x.distractorNotes||{}).every(k=>x.choices.includes(k)&&k!==answer),
   'distractor explanations only refer to current wrong choices: '+id);
}
// 2 Nov 2026: trois inversions de chassé-croisé corrigées selon SEF.
// Les 35 fiches historiques "transcrit_source" sont encore en auto-évaluation ; ne pas modifier le stockage.
const sefCross=[
 {id:'EN-1sa-011',before:'3♠',after:'3♥',choices:['3SA','3♥','3♠','Passe']},
 {id:'EN-2sa-005',before:'3♥',after:'3♠',choices:['3SA','Passe','3♠','3♥']},
 {id:'EN-BH-115-06',before:'4♥',after:'4♠',choices:['4♦','4♥','4♠','4♣']}
];
for(const {id,before,after,choices} of sefCross){
 const x=splitItems.find(x=>x.id===id);
 check(!!x&&x.correct===after&&JSON.stringify(x.choices)===JSON.stringify(choices),
   'SEF chasse croise expected choices and new answer: '+id);
 check(x.sourceOriginalCorrect===before&&x.sourceOriginalExplanation?.length>0,
   'original documentary answer and explanation preserved: '+id);
 check(x.reviewStatus==='transcrit_source'&&x.pedagogicalArbitration?.decision==='correction_SEF',
   'source-guided self assessment and SEF arbitration documented: '+id);
 check(x.choices.length===4&&new Set(x.choices).size===4&&
   Object.keys(x.distractorNotes).length===3&&Object.keys(x.pretryHints).length===3&&
   Object.keys(x.distractorNotes).every(choice=>x.choices.includes(choice)&&choice!==after)&&
   Object.keys(x.pretryHints).every(choice=>x.choices.includes(choice)&&choice!==after),
   'exactly 3 distinct wrong options with aligned hints: '+id);
 check(!x.quarantineReason,'old convention caveat closed after SEF correction: '+id);
}
const cleared=['EN-1sa-008','EN-BH-048-03','EN-BH-115-05','EN-BH-092-05'];
for(const id of cleared){
 const x=splitItems.find(x=>x.id===id);
 check(!!x&&x.reviewStatus==='transcrit_source'&&
   x.pedagogicalReview_20261102?.decision==='reserve_levee'&&
   !!x.historicalQuarantineReason20261102&&!x.quarantineReason,
   'documentary SEF reservation resolved with history preserved: '+id);
}
check(splitItems.filter(x=>x.quarantineReason&&x.reviewStatus!=='a_verifier').length===0,
 'the three slam/competitive documentary caveats are no longer accessible');
check(read('entrainement/index.html').includes('training-data-bootstrap.js?v=20261219-integrated')&&
 read('entrainement/qp-training-corrige.html').includes('training-data-bootstrap.js?v=20261219-integrated'),
 'both entry points load the current pedagogical module');
// Production inlines all quiz scripts. The worker must prefetch the compiled
// HTML and the four separately served V55 runtime resources, not stale script URLs.
const cachedQuiz=worker.match(/const BACKGROUND_QUIZZ\s*=\s*\[([^\]]+)\]/)?.[1]||'';
const cachedFixed=worker.match(/const BACKGROUND_FIXED\s*=\s*\[([^\]]+)\]/)?.[1]||'';
const quizSource=read('quizz.html');
check(/const CACHE = 'qpjb-v\d+(?:-[^']+)?'/.test(worker) &&
 cachedQuiz.includes("BASE + 'quizz.html'")&&
 ['quizz-parcours-fixe-preview.html?v=55-ui3','qpjb-fixed-engine-v55.js?v=55-fast1',
  'qpjb-fixed-entry-v55.js','qpjb-fixed-nav-v55.js?v=55-fast1'].every(p=>cachedFixed.includes("BASE + '"+p+"'"))&&
 /\.\.\.BACKGROUND_QUIZZ\s*,\s*\.\.\.BACKGROUND_FIXED/.test(worker)&&
 /<script src="\.\/quizz-parcours\.js\?v=[^"]+"><\/script>/.test(quizSource)&&
 /<script src="\.\/quizz-prerequis\.js\?v=[^"]+"><\/script>/.test(quizSource)&&
 read('scripts/build_public_site.py').includes('target.write_bytes(compile_quizz(root))'),
 'PWA cache revision, compiled Quiz and fixed guided runtime included for offline use');
// Résolution SEF documentée de deux dernières réserves Texas / réponse naturelle à 2SA.
for(const {id,answer} of [{id:'EN-BH-019-04',answer:'2♥'},{id:'EN-BH-025-01',answer:'4♥'}]){
 const x=splitItems.find(x=>x.id===id);
 check(!!x&&x.correct===answer&&x.reviewStatus==='transcrit_source'&&
   x.pedagogicalReview_20261102?.decision==='reserve_levee'&&
   !!x.historicalQuarantineReason20261102&&!x.quarantineReason,
   'FFB source verifies historical bidding reserve: '+id);
}
const d25=splitItems.find(x=>x.id==='EN-BH-025-01');
check(d25.pretryHints['4♦'].includes('bicolore majeur 5–5')&&
 d25.distractorNotes['4♦'].includes('5–5')&&
 d25.sourceOriginalExplanation?.length>0,
 '4-diamond distractor must be conventionally explained and original source text retained');
check(splitItems.filter(x=>x.quarantineReason&&x.reviewStatus!=='a_verifier').length===0,
 'no unresolved historical source caveat is still accessible');
// 3 Nov : corriger explicitement B19-Q6 en 5SA quantitatif et restituer la fiche guidée.
const b19=splitItems.find(e=>e.id==='EN-2sa-006');
check(!!b19&&b19.hand.join('|')==='RD104|AD5|D7|DV84'&&b19.correct==='5SA',
 'B19-6 holds 16 H and the quantitative grand-slam invitation 5SA');
check(b19.reviewStatus==='transcrit_source'&&b19.sourceOriginalCorrect==='4SA'&&
 b19.sourceOriginalExplanation?.length>0&&
 b19.pedagogicalArbitration?.decision==='correction_SEF'&&
 b19.pedagogicalReview_20261103?.decision==='reserve_levee_apres_correction',
 'B19-6 corrected SEF answer explicitly distinct from original PDF with progress preserved');
check(b19.choices.length===4&&b19.choices.includes('5SA')&&
 Object.keys(b19.distractorNotes||{}).length===3&&
 Object.keys(b19.pretryHints||{}).length===3&&!b19.quarantineReason,
 'B19-6 original four choices remain unambiguous and SEF hints are synchronized');
const b90=splitItems.find(e=>e.id==='EN-BH-090-06');
check(!!b90&&b90.correct==='4SA'&&b90.choices.includes('4SA')&&
 b90.choices.includes('6♠')&&b90.sourceOriginalCorrect==='6♠'&&
 JSON.stringify(b90.sourceOriginalChoices)==='["6♥","6♠","6SA","6♦"]',
 'BH090-6 asks 4SA RKCB instead of a premature 6 spades, original PDF retained');
check(b90.reviewStatus==='transcrit_source'&&
 b90.pedagogicalArbitration?.decision==='correction_SEF'&&
 b90.pedagogicalReview_20261103?.decision==='reserve_levee_apres_correction'&&
 b90.sourceOriginalExplanation?.length>0&&b90.choices.length===4&&
 new Set(b90.choices).size===4&&!b90.quarantineReason,
 'BH090-6 source-guided mode remains non automatically graded with original history');
check(Object.keys(b90.pretryHints||{}).length===3&&
 Object.keys(b90.distractorNotes||{}).length===3&&
 Object.keys(b90.distractorNotes).every(choice=>b90.choices.includes(choice)&&choice!==b90.correct),
 'BH090-6 distractors match the new answer 4SA');
for(const id of ['EN-BH-075-04','EN-BH-102-01']){
 const x=splitItems.find(e=>e.id===id);
 check(!!x&&x.correct==='3♠'&&x.reviewStatus==='transcrit_source'&&
 x.pedagogicalReview_20261103?.decision==='reserve_levee'&&
 x.historicalReviewReason20261103?.length>0&&
 Object.keys(x.distractorNotes||{}).length===3&&
 !x.quarantineReason,
 'SEF direct major 3-spades support with four trumps and 12 HLD: '+id);
}
check(splitItems.filter(x=>x.reviewStatus==='a_verifier').length===0,
 'the three adapted SEF QCM are accessible in documentary guided mode');
// Les trois anciens corrigés demeurent archivés ; nouvelles réponses sans notation automatique.
const adapted=[
 ['EN-suite-repondant-003','6♠','5♥'],
 ['EN-BH-077-04','6♥','3♥'],
 ['EN-BH-078-05','4♠','4♠']
];
for(const [id,originalAnswer,answer] of adapted){
 const x=splitItems.find(ex=>ex.id===id);
 check(!!x&&x.correct===answer&&x.sourceOriginalCorrect===originalAnswer&&
  x.sourceOriginalChoices?.length===4&&x.sourceOriginalExplanation?.length>25,
  'original exercise answer, choices and explanation archived: '+id);
 check(x.reviewStatus==='transcrit_source'&&!x.quarantineReason&&
  x.quarantineHistoryBeforeArbitration?.length>30&&
  x.pedagogicalReviewBeforeAdaptation20261103?.decision==='quarantaine'&&
  x.pedagogicalArbitration?.sourceOriginalCorrect===originalAnswer,
  'source-led self-assessment with quarantine history retained: '+id);
 check(x.choices.length===4&&new Set(x.choices).size===4&&x.choices.includes(answer)&&
  Object.keys(x.distractorNotes||{}).length===3&&Object.keys(x.pretryHints||{}).length===3&&
  Object.keys(x.pretryHints).every(choice=>x.choices.includes(choice)&&choice!==answer),
  'four distinct choices with three relevant distractors: '+id);
}
const adaptedBarrage=splitItems.find(x=>x.id==='EN-BH-078-05');
check(adaptedBarrage.choices.includes('Passe')&&/non vulnérable/.test(adaptedBarrage.question),
 'barrage question supplies favorable vulnerability and Pass choice');
check(data.bidding.length===638&&data.bidding.filter(x=>x.reviewStatus!=='a_verifier').length===638,
 '638 bidding exercises including Lot 09 QCM, accessible');
check(splitItems.filter(x=>x.quarantineReason&&x.reviewStatus!=='a_verifier').length===0,
 'no newly accessible card retains a quarantine warning');
const lazyData=read('entrainement/training-data-bootstrap.js');
const baseMatch=lazyData.match(/const D=([^\n]+);\nconst trainingDataLoads=/);
check(!!baseMatch,'lazy bootstrap still declares its categories and counts');
const lazyBase=JSON.parse(baseMatch[1]);
check(lazyBase.counts.bidding===730&&lazyBase.counts.play===235,
 'bootstrap count reflects unavailable bidding and card exercises');
check(lazyBase.categories.find(c=>c.id==='2sa').count===14&&
 lazyBase.categories.find(c=>c.id==='suite-repondant').count===87&&
 lazyBase.categories.find(c=>c.id==='rep-barrage').count===14&&
 lazyBase.categories.find(c=>c.id==='rep1M').count===23&&
 lazyBase.categories.find(c=>c.id==='suite-ouvreur').count===16,
 'topic counters include Lot 08 candidates and preserve the earlier distribution');
const bh120=data.play.find(x=>x.id==='JC-BH-120-01');
check(!!bh120&&bh120.sourceOriginalAnswerText?.includes('Revenez au mort')&&
 bh120.answerText.includes('10 de Pique')&&bh120.answerText.includes('Dame se trouve en Ouest')&&
 bh120.pedagogicalAudit_20261103?.verdict?.includes('erreur de formulation certaine')&&
 bh120.reviewStatus!=='a_verifier',
 'BH-120 precision: preserve PDF source, use South ten as sole entry toward A-J');
const cc13=data.play.find(x=>x.id==='JC-013');
check(!!cc13&&cc13.sourceOriginalAnswerText?.includes('Il ne peut plus rien vous arriver')&&
 cc13.answerText.includes('Ouest est chicane Pique')&&
 cc13.answerText.includes('ne sont pas, à elles seules, des atouts maîtres')&&
 cc13.pedagogicalAudit_20261103?.verdict?.includes('affirmation universelle erronée')&&
 cc13.reviewStatus!=='a_verifier',
 'JC-013 counterexample: preserve source and correct non-guaranteed cross-ruff claim');

const defense12=data.play.find(x=>x.id==='JC-012');
check(!!defense12&&defense12.sourceOriginalAnswerText?.includes('As de Coeur est forcément en Ouest')&&
 defense12.answerText.includes('ne prouve pas que sa couleur est commandée par Roi-Dame-Valet')&&
 defense12.answerText.includes('9 H')&&defense12.answerText.includes('le 2♣')&&
 defense12.pedagogicalAudit_20261103b?.verdict?.includes('As de Coeur non localisable')&&
 defense12.reviewStatus!=='a_verifier',
 'JC-012: heart Ace placement is conditional; original answer archived');
const deal12=defense12.pedagogicalAudit_20261103b.counterexample;
const ranks12='ARDVT98765432',points12={A:4,R:3,D:2,V:1};
const suits12=['spades','hearts','diamonds','clubs'],seats12=['north','east','south','west'];
let total12=0,south12=0,valid12=true;
for(const seat of seats12){
 let cards=0,score=0;
 for(const suit of suits12){
  const holding=String(deal12[seat][suit]).replace(/10/g,'T');
  cards+=holding.length;
  for(const rank of holding){valid12=valid12&&ranks12.includes(rank);score+=points12[rank]||0;}
 }
 valid12=valid12&&cards===13;
 total12+=score;
 if(seat==='south')south12=score;
}
for(const suit of suits12){
 const all=seats12.map(seat=>String(deal12[seat][suit]).replace(/10/g,'T')).join('');
 valid12=valid12&&all.length===13&&new Set(all).size===13;
}
check(valid12&&total12===40&&south12===9&&deal12.south.hearts==='A'&&
 deal12.firstTrick.includes('E ♠D'),
 'JC-012: valid 52-card counterexample South has nine H including Heart Ace');

const slam007=data.play.find(x=>x.id==='JC-007');
const correctedHearts=data.bidding.find(x=>x.id==='EN-BH-077-04');
check(!!slam007&&!!correctedHearts&&correctedHearts.correct==='3♥'&&
 slam007.sourceOriginalAnswerText?.includes('Cela lui suffit pour sauter directement au petit chelem')&&
 slam007.pedagogicalAudit_20261103c?.verdict?.includes('33 HLD')&&
 slam007.pedagogicalAudit_20261103c?.verdict?.includes('ne suffisent pas à imposer 6♥ directement')&&
 slam007.answerText.includes('3♥ forcing après 1♣–1♥–2SA')&&
 slam007.answerText.includes('explorer les contrôles et les cartes clés avant de conclure')&&
 slam007.questionText.includes('6♥')&&
 slam007.pedagogicalAudit_20261103c?.internalReference?.includes('EN-BH-077-04')&&
 slam007.reviewStatus!=='a_verifier',
 'JC-007 SEF: historical direct slam preserved, pedagogical guidance corrected');
// Lot 03 : seuls les 13 candidats à double expertise concordante sont importés.
const lot03ImportedBidIds=['EN-BH-029-03','EN-BH-095-06','EN-BH-108-06'];
const lot03ImportedCardIds=[
 'JC-BH-056-P2','JC-BH-057-P2','JC-BH-063-P2','JC-BH-065-P2',
 'JC-BH-066-P2','JC-BH-068-P2','JC-BH-074-P2','JC-BH-075-P2',
 'JC-BH-076-P2','JC-BH-078-P2'
];
check(lot03ImportedBidIds.every(id=>data.bidding.some(x=>x.id===id))&&
 lot03ImportedCardIds.every(id=>data.play.some(x=>x.id===id)),
 'All thirteen independently confirmed Lot 03 exercises exist in the app');
check(data.play.filter(x=>x.playEditorialStatus==='lot03_double_lecture_20261106').length===10&&
 lot03ImportedBidIds.every(id=>data.bidding.find(x=>x.id===id)?.reviewStatus==='relecture_pedagogique_necessaire'),
 'Lot 03 new exercises have explicit documentary review status');
const lot03Excluded=['EN-BH-029-04','EN-BH-029-06','JC-BH-085-P2'];
check(lot03Excluded.every(id=>![...data.bidding,...data.play].some(x=>x.id===id)),
 'Unresolved Lot 03 discrepancies must not be imported');
check(lazyBase.categories.find(c=>c.id==='2sa')?.count===14&&
 lazyBase.categories.find(c=>c.id==='reveil')?.count===6&&
 lazyBase.categories.find(c=>c.id==='suite-repondant')?.count===87,
 'Lot 03 categories retain exact expected counts');
check(data.play.find(x=>x.id==='JC-BH-074-P2')?.lead==='♠5 (Ouest)'&&
 data.play.find(x=>x.id==='JC-BH-074-P2')?.prompt.includes('♠9 d’Est'),
 'BH-074 lead appears alone on the diagram while the complete first trick is described');


const lot05BidIds=["EN-BH-136-03","EN-BH-139-05","EN-BH-126-06","EN-BH-129-05"];
const lot05PlayIds=["JC-BH-132-Q01","JC-BH-132-Q05","JC-BH-132-Q06","JC-BH-077-P2","JC-BH-086-P2","JC-BH-114-P2-01","JC-BH-114-P2-02","JC-BH-114-P2-03","JC-BH-114-P2-04","JC-BH-104-05"];
check(lot05BidIds.every(id=>{const x=data.bidding.find(q=>q.id===id);
 return x&&x.reviewStatus==='valide_edition_lot05_20261107'&&x.hand?.length===4&&
 x.choices?.length===4&&x.choices.includes(x.correct);}),
 'Lot 05 four edited bidding QCM: complete hands and four choices');
check(lot05PlayIds.every(id=>{const x=data.play.find(q=>q.id===id);
 return x&&x.playEditorialStatus==='lot05_editorial_final_20261107'&&
 x.prompt?.trim()&&x.answerText?.trim()&&x.holdings?.length>=1&&
 x.holdings.length<=2&&x.sourceAudit?.hidden_defender_hands_not_shown;}),
 'Lot 05 ten edited open card lessons: only source-proven hands');
const lot05Excluded=['EN-BH-136-02','EN-BH-136-04','EN-BH-139-03',
 'JC-BH-104-01','JC-BH-079-01','EN-BH-127-02','JC-BH-132-Q02',
 'JC-BH-090-P2','JC-BH-121-P2'];
check(lot05Excluded.every(id=>![...data.bidding,...data.play].some(x=>x.id===id)),
 'Lot 05 refused and unresolved exercises excluded');


const lot05CorrectAuctions={"EN-BH-136-03":[["","","1♣","1♠"],["?","","",""]],"EN-BH-139-05":[["","","1♦","passe"],["1♠","passe","1SA","passe"],["?","","",""]],"EN-BH-126-06":[["","","1♠","passe"],["2♠","passe","3♠","passe"],["?","","",""]],"EN-BH-129-05":[["","1♥","1♠","passe"],["?","","",""]]};
check(Object.entries(lot05CorrectAuctions).every(([id,rows])=>
 JSON.stringify(data.bidding.find(x=>x.id===id)?.auction)===JSON.stringify(rows)&&
 rows.flat().filter(x=>x==='?').length===1&&
 rows.flatMap(row=>row.map((value,seat)=>value==='?'?seat:-1)).filter(seat=>seat>=0)[0]===0),
 'Lot 05 auction chronology and the South seat to play are faithfully reconstructed');


for(const [qid,answer,level] of [['EN-BH-126-01','Passe',1],['EN-BH-127-04','3♥',2]]){
 const q=data.bidding.find(x=>x.id===qid);
 check(!!q&&q.correct===answer&&q.level===level&&
  q.hand.length===4&&q.hand.flatMap(s=>s.trim().split(/\s+/)).length===13&&
  q.choices.length===4&&new Set(q.choices).size===4&&q.choices.includes(answer)&&
  Object.keys(q.distractorNotes||{}).length===3&&
  Object.keys(q.pretryHints||{}).length===3&&
  q.reviewStatus==='valide_contre_expertise_independante_lot10_20261109',
  'Lot10 validated independent QCM: '+qid);
}

const p1Bh055=data.bidding.find(x=>x.id==='EN-BH-055-06');
check(!!p1Bh055&&p1Bh055.correct==='5♦'&&
 JSON.stringify(p1Bh055.choices)===JSON.stringify(['5♣','5♦','5♥','5♠'])&&
 p1Bh055.question.includes('Si vous envisagez')&&
 p1Bh055.question.includes('non vulnérable')&&
 p1Bh055.explanation.includes('Passe reste')&&
 p1Bh055.explanation.includes('au moins dix atouts')&&
 p1Bh055.explanation.includes('ne garantit'),
 'P1 BH055: sacrifice explicitly conditional, vulnerability specified and no guaranteed tricks');
check(JSON.stringify(Object.keys(p1Bh055.distractorNotes||{}).sort())===
 JSON.stringify(p1Bh055.choices.filter(c=>c!==p1Bh055.correct).sort()),
 'P1 BH055: distractor notes fit all three actual wrong choices');
const p1Bh061=data.bidding.find(x=>x.id==='EN-BH-061-05');
check(!!p1Bh061&&p1Bh061.correct==='1♠'&&
 JSON.stringify(p1Bh061.auction)===JSON.stringify([['','','','1♣'],['?','','','']])&&
 p1Bh061.question.includes('Nord–Sud vulnérables')&&
 p1Bh061.explanation.includes('1♥ chez Est')&&
 p1Bh061.explanation.includes('SUJET')&&
 p1Bh061.distractorNotes['1SA'].includes('selon les accords'),
 'P1 BH061: source 1 club retained, correction 1 heart disclosed, alternative 1NT qualified');
check(JSON.stringify(Object.keys(p1Bh061.distractorNotes||{}).sort())===
 JSON.stringify(p1Bh061.choices.filter(c=>c!==p1Bh061.correct).sort())&&
 JSON.stringify(Object.keys(p1Bh061.pretryHints||{}).sort())===
 JSON.stringify(p1Bh061.choices.filter(c=>c!==p1Bh061.correct).sort()),
 'P1 BH061: explanatory notes and hints correspond to choices');

for(const [qid,expected,sourceAnswer] of [
  ['EN-1sa-011','3♥','3♠'],
  ['EN-BH-115-06','4♠','4♥']
]){
  const q=lot02Bid(qid);
  check(q&&q.correct===expected&&q.choices.includes(sourceAnswer),
    qid+' conserve sa réponse SEF et la variante du fascicule parmi les choix');
  check(q.question?.includes('chassé-croisé')&&q.sourceContext?.includes('chassé-croisé'),
    qid+' annonce le système avant la question, même hors parcours de thème');
  check(q.explanation?.includes('corrigé')&&q.distractorNotes?.[sourceAnswer]?.includes('chassé-croisé'),
    qid+' explique pourquoi le traitement naturel du fascicule reste recevable');
}
check(app.includes('function biddingContext(x,p)')&&app.includes('function biddingQuestion(x)')&&app.includes('function biddingLayout(x,answer)'),
  'le rendu de la question contient le contexte pré-réponse et un énoncé éditorial');


const p1Bh049=data.bidding.find(x=>x.id==='EN-BH-049-04');
check(p1Bh049&&p1Bh049.correct==='3♦'&&
 JSON.stringify(p1Bh049.hand)===JSON.stringify(['6','8 5','D V 9 8 6 3 2','R 7 5'])&&
 JSON.stringify(p1Bh049.auction)===JSON.stringify([['','','Passe','Passe'],['?','','','']]),
 'P1 BH-049 retains original hand, sequence and answer');
check(p1Bh049.question?.includes('non vulnérable')&&
 p1Bh049.sourceContext?.includes('Non Vul.')&&
 p1Bh049.explanation?.includes('6 H')&&
 p1Bh049.explanation?.includes('Passe reste'),
 'P1 BH-049 explicitly announces vulnerability, points and acceptable alternatives');
const p1Bh049Wrong=p1Bh049.choices.filter(c=>c!==p1Bh049.correct).sort();
check(JSON.stringify(Object.keys(p1Bh049.distractorNotes||{}).sort())===JSON.stringify(p1Bh049Wrong)&&
 JSON.stringify(Object.keys(p1Bh049.pretryHints||{}).sort())===JSON.stringify(p1Bh049Wrong)&&
 p1Bh049.pretryHints['1♦'].includes('6 points H')&&
 !p1Bh049.pretryHints['1♦'].includes('Trois points H'),
 'P1 BH-049 has exactly three applicable notes and correct six-H count');
check(app.includes('function biddingContext(x,p)')&&app.includes('function biddingQuestion(x)')&&app.includes('function biddingLayout(x,answer)'),
 'P1 BH-049 context and question are rendered before the choice buttons');


const bh086ExpectedAnswers={"EN-BH-086-01":"2SA","EN-BH-086-02":"1♠","EN-BH-086-03":"1♠","EN-BH-086-04":"1♥","EN-BH-086-05":"1♣","EN-BH-086-06":"1♦"};
for(const [qid,answer] of Object.entries(bh086ExpectedAnswers)){
 const q=data.bidding.find(x=>x.id===qid);
 check(!!q && q.correct===answer && q.choices.length===4,
   'BH086 revised metadata retains original answer and four choices: '+qid);
 const wrong=q.choices.filter(choice=>choice!==q.correct).sort();
 check(JSON.stringify(Object.keys(q.distractorNotes||{}).sort())===JSON.stringify(wrong) &&
   wrong.every(choice=>typeof q.distractorNotes[choice]==='string' && q.distractorNotes[choice].length>40),
   'BH086 legacy explanatory notes cover exactly the visible wrong choices: '+qid);
 check(JSON.stringify(Object.keys(q.pretryHints||{}).sort())===JSON.stringify(wrong),
   'BH086 existing pretry hints remain aligned with the choices: '+qid);
}


const remainingLegacyMisalignments=data.bidding.filter(q=>
 Array.isArray(q.choices) && q.distractorNotes &&
 JSON.stringify(Object.keys(q.distractorNotes).sort())!==
 JSON.stringify(q.choices.filter(c=>c!==q.correct).sort())
);
check(remainingLegacyMisalignments.length===0,
 'All legacy bidding distractor notes correspond to the current wrong choices');
const currentPretryMisalignments=data.bidding.filter(q=>
 Array.isArray(q.choices) && q.pretryHints && Object.keys(q.pretryHints).length>0 &&
 JSON.stringify(Object.keys(q.pretryHints).sort())!==
 JSON.stringify(q.choices.filter(c=>c!==q.correct).sort())
);
check(currentPretryMisalignments.length===0,
 'All currently displayed pretry hints correspond to the current wrong choices');


const bh090=data.bidding.find(x=>x.id==='EN-BH-090-03');
check(!!bh090&&bh090.reviewStatus==='transcrit_source'&&bh090.correct==='3♥'&&
 JSON.stringify(bh090.choices)===JSON.stringify(['3♦','3♥','3♠','3♣']),
 'BH090-03: source answer retained, source-guided self-assessment preserved');
check(bh090.question.includes('novembre 2023')&&bh090.sourceContext.includes('AVANT')&&
 bh090.sourceContext.includes('2SA')&&bh090.sourceContext.includes('3♥')&&
 bh090.explanation.includes('2SA')&&bh090.explanation.includes('auto-évaluation'),
 'BH090-03: historic and current conventions distinguished before choices and in correction');
check(app.includes("function sourceExplanation(x){return pedagogicText(x.explanation||'',x)}")&&
 !app.includes("const clean=x.id==='EN-BH-090-03'"),
 'BH090-03: correction no longer hides the convention warning');


const bm003=data.bidding.find(x=>x.id==='EN-1m-003');
check(!!bm003 && bm003.reviewStatus==='transcrit_source'&&bm003.correct==='1SA'&&
 JSON.stringify(bm003.hand)===JSON.stringify(['D 8 3','R 10 5','V 4','R 8 6 3 2'])&&
 JSON.stringify(bm003.choices)===JSON.stringify(['2SA','1♠','Passe','1SA']),
 'BM003: editorial decision retains the correction hand and published answer/options');
check(bm003.sourceContext.includes('31 octobre 2026')&&bm003.sourceContext.includes('♥A85')&&
 bm003.sourceContext.includes('♥R105')&&bm003.question.includes('corrigé')&&
 bm003.explanation.includes('les deux versions'),
 'BM003: source/correction discrepancy is visible pre-choice and explained after response');


// BH103: historical vulnerability is now explicit in all five published questions.
const bh103Cases=[
 ['EN-BH-103-01','Personne n\'est vulnérable','Passe'],
 ['EN-BH-103-02','Tous vulnérables','1♠'],
 ['EN-BH-103-03','Est–Ouest vulnérables','2SA'],
 ['EN-BH-103-04','Personne n\'est vulnérable','4♠'],
 ['EN-BH-103-05','Est–Ouest vulnérables','3♠']
];
for(const [qid,vul,expected] of bh103Cases){
 const q=data.bidding.find(x=>x.id===qid);
 check(q&&q.question?.includes(vul)&&q.correct===expected&&q.choices.includes(expected),
  'BH103: source vulnerability shown without changing the key: '+qid);
}
const bh103NoShort=data.bidding.find(x=>x.id==='EN-BH-103-04');
check(bh103NoShort.explanation.includes('n\'affirme PAS')&&bh103NoShort.explanation.includes('Passe peut se défendre')&&
 bh103NoShort.pretryHints.Passe.includes('fascicule'),
 'BH103-04: no invented partner shortness or mandatory profitable sacrifice');
const bh103Ltt=data.bidding.find(x=>x.id==='EN-BH-103-05');
check(bh103Ltt.explanation.includes('NE garantissent PAS neuf levées')&&
 bh103Ltt.question.includes('Nord–Sud non')&&bh103Ltt.explanation.includes('fit précise'),
 'BH103-05: total trumps rule qualified and actual vulnerability given');


const bh112Cases=[
 ['EN-BH-112-01',"Personne n'est vulnérable",'Contre'],
 ['EN-BH-112-02','Nord–Sud vulnérables','Passe'],
 ['EN-BH-112-03',"Personne n'est vulnérable",'1♠'],
 ['EN-BH-112-04',"Personne n'est vulnérable",'2♠'],
 ['EN-BH-112-05','Tous vulnérables','2♥'],
 ['EN-BH-112-06','Est–Ouest vulnérables','Passe']
];
for(const [qid,vul,answer] of bh112Cases){
 const q=data.bidding.find(x=>x.id===qid);
 check(q&&q.question?.includes(vul)&&q.correct===answer&&q.choices.includes(answer),
  'BH112: source vulnerability visible before choice and unchanged answer: '+qid);
}
const bh112Two=data.bidding.find(x=>x.id==='EN-BH-112-02');
check(bh112Two.explanation.includes('cinq TRÈS belles')&&
 bh112Two.explanation.includes('six belles')&&bh112Two.explanation.includes('vulnérabilité'),
 'BH112-02: five exceptional cards alternative is not falsely excluded');
const bh112Six=data.bidding.find(x=>x.id==='EN-BH-112-06');
check(bh112Six.explanation.includes('pas garanti')&&bh112Six.explanation.includes('deux Cœurs'),
 'BH112-06: the missing heart support and lack of guaranteed second chance are explicit');

// BH-085 : retrouver les deux décisions du fascicule d'origine.
const bh085Targets=[
 ['EN-BH-085-01','non_forcing','Passe'],
 ['EN-BH-085-02','non_forcing','Passe'],
 ['EN-BH-085-03','non_forcing','6SA'],
 ['EN-BH-085-04','forcing','3SA'],
 ['EN-BH-085-05','non_forcing','Passe']
];
for(const [qid,nature,answer] of bh085Targets){
 const x=data.bidding.find(q=>q.id===qid);
 check(x?.forcingClassification===nature&&x.correct===answer&&x.choices.includes(answer),
  'BH085 classification obligatoire, enchère inchangée : '+qid);
}
check(data.bidding.filter(x=>x.forcingClassification).length===5,'BH085 limité aux cinq fiches déjà publiées');
check(app.includes('function chooseForcing(value)')&&app.includes('function biddingAnswerPanel(x,p,selected)')&&
 app.includes('if(x.forcingClassification&&!forcingChoice)return;')&&
 app.includes('const ok=biddingBidCorrect(x,b)&&classificationCorrect;')&&app.includes('forcingPick:forcingChoice'),
 'BH085 deux réponses notées ensemble dans la progression historique');

// BH-086 : deux compétences sources, distribution puis choix de l'ouverture.
const bh086Targets=[
 ['EN-BH-086-01','reguliere','2SA'],
 ['EN-BH-086-02','unicolore','1♠'],
 ['EN-BH-086-03','bicolore','1♠'],
 ['EN-BH-086-04','bicolore','1♥'],
 ['EN-BH-086-05','reguliere','1♣'],
 ['EN-BH-086-06','tricolore','1♦']
];
for(const [qid,classification,answer] of bh086Targets){
 const x=data.bidding.find(e=>e.id===qid);
 check(x?.distributionClassification===classification&&x.correct===answer&&
  x.choices.length===4&&x.choices.includes(answer),'BH086 distribution and unchanged opening '+qid);
}
check(data.bidding.filter(x=>x.distributionClassification).length===6,'exactly six BH086 distributions');
check(app.includes('function chooseDistribution(value)')&&
 app.includes('if(x.distributionClassification&&!distributionChoice)return;')&&
 app.includes('distributionPick:distributionChoice')&&app.includes('function distributionFeedback(x,p)'),
 'BH086 classifies the hand before grading its opening on the same historical ID');

// BH-061 (28 avril 2023) : restaurer les vulnérabilités du sujet et la discordance du corrigé q6.
const p1Bh061Ctx=[
 ['EN-BH-061-02','Tous vulnérables','Passe','1♣'],
 ['EN-BH-061-03','Est–Ouest vulnérables, Nord–Sud non vulnérables','1♠','1♥'],
 ['EN-BH-061-04','Tous vulnérables','Contre','1♣'],
 ['EN-BH-061-06',"Personne n'est vulnérable",'2♠','1♥']
];
for(const [qid,vul,bid,opening] of p1Bh061Ctx){
 const q=data.bidding.find(x=>x.id===qid);
 check(q&&q.question?.includes(vul)&&q.correct===bid&&q.choices.includes(bid),
   'BH061: original vulnerability stated before response with unchanged correct answer: '+qid);
 check(q.auction?.[0]?.[3]===opening&&q.question?.includes('Est ouvre '+opening),
   'BH061: original East opening preserved on the original auction: '+qid);
 check(q.pedagogicalRevisionP1==='BH061_contexte_source_20261111'&&q.sourceContext?.includes('sujet p. 1'),
   'BH061: source and editorial traceability: '+qid);
}
const bh061six=data.bidding.find(x=>x.id==='EN-BH-061-06');
check(bh061six.question.includes('CORRIGÉ imprime 1♣')&&
 bh061six.explanation.includes('sujet')&&
 bh061six.correct==='2♠'&&bh061six.auction[0][3]==='1♥',
 'BH061-06: original subject 1 heart and correction 1 club discrepancy disclosed before choice');
const bh061five=data.bidding.find(x=>x.id==='EN-BH-061-05');
check(bh061five.correct==='1♠'&&bh061five.auction[0][3]==='1♣'&&
 bh061five.question.includes('Nord–Sud vulnérables'),
 'BH061-05: previously reviewed exception from PR121 remains unchanged');

// BH-088-05 : les contradictions de la source sont explicitées AVANT réponse, sans changer la clé.
const p1Bh088=data.bidding.find(x=>x.id==='EN-BH-088-05');
check(p1Bh088&&p1Bh088.correct==='1♠'&&p1Bh088.auction[0][3]==='1♣'&&
 JSON.stringify(p1Bh088.hand)===JSON.stringify(['R V 10 8 5','7','D V 10 6 3','9 4']),
 'BH088-05 keeps original hand, subject opening and preferred bid');
check(p1Bh088.question.includes('SUJET')&&p1Bh088.question.includes('1♣')&&
 p1Bh088.question.includes('CORRIGÉ imprime 1♥')&&p1Bh088.question.includes('Vulnérabilité non précisée'),
 'BH088-05 subject/solution discrepancy and unknown vulnerability are visible before response');
check(p1Bh088.sourceContext.includes('Ouest')&&p1Bh088.sourceContext.includes('Sud')&&
 p1Bh088.explanation.includes('Sud possède 7 H')&&p1Bh088.explanation.includes('Passe peut rester raisonnable'),
 'BH088-05 corrects seat in original explanation and admits alternative');
check(p1Bh088.choices.length===4&&p1Bh088.choices.includes('Passe')&&
 p1Bh088.pretryHints.Passe.includes('Passe reste défendable')&&
 p1Bh088.distractorNotes.Passe===p1Bh088.pretryHints.Passe,
 'BH088-05 original choices and balanced alternative hint preserved');

// Audit P1 du 11 novembre 2026 : fidélité à la source BH093-01 et adaptation explicite BH078-05.
const bh093P1=data.bidding.find(x=>x.id==='EN-BH-093-01');
check(bh093P1&&bh093P1.correct==='1SA'&&
 JSON.stringify(bh093P1.hand)===JSON.stringify(['7 5','D 8 2','R 6 4 3','V 9 4 2'])&&
 bh093P1.question.includes('6 H')&&bh093P1.question.includes('1♠'),
 'BH093-01: six H and subject auction with original answer and hand preserved');
check(bh093P1.explanation.includes('6 à 10 HL')&&
 bh093P1.explanation.includes('ne garantit PAS une main régulière')&&
 bh093P1.explanation.includes('chicane')&&
 bh093P1.pretryHints.Passe.includes('6 HL ou plus'),
 'BH093-01: non-regular 1NT response and threshold are explained without inventing shape');
check(!bh093P1.sourceContext.includes('1SA')&&
 bh093P1.pedagogicalRevisionP1==='BH093_01_1SA_ne_promet_pas_regularite_20261111',
 'BH093-01: pretry warning without leaking correct answer');
const bh078P1=data.bidding.find(x=>x.id==='EN-BH-078-05');
check(bh078P1&&bh078P1.correct==='4♠'&&
 bh078P1.question.includes('Exercice ADAPTÉ')&&
 bh078P1.question.includes('ne précise aucune vulnérabilité')&&
 bh078P1.question.includes('Nord–Sud non vulnérables'),
 'BH078-05: hypothetical vulnerability explicitly distinguished from source');
check(bh078P1.sourceContext.includes('hypothèses éditoriales')&&
 !bh078P1.sourceContext.includes('4♠')&&
 bh078P1.explanation.includes('Passe reste défendable'),
 'BH078-05: source and editorial scenario distinguished before answer without leaking key');
check(bh078P1.pretryHints.Passe.includes('Hors de cette hypothèse')&&
 bh078P1.pretryHints.Passe===bh078P1.distractorNotes.Passe&&
 bh078P1.pedagogicalRevisionP1==='BH078_05_vulnerabilite_hypothetique_20261111',
 'BH078-05: passing is not declared universally false');
check(data.bidding.length===638&&data.play.length===188&&
 bh078P1.sourceOriginalCorrect==='4♠'&&bh093P1.choices.length===4,
 'P1 fidelity edits do not add any exercise or modify original keys');

// B12/B20/B22 : trois anciennes alertes P1 corrigées sans changer les réponses source.
const b12P1=data.bidding.find(x=>x.id==='EN-barrage-002');
check(b12P1&&b12P1.correct==='Passe'&&
 JSON.stringify(b12P1.hand)===JSON.stringify(['R 6','5','R 4 2','D 9 8 6 5 4 2'])&&
 b12P1.explanation.includes('8 H')&&b12P1.explanation.includes('Rois de Pique et de Carreau'),
 'B12-2: accurate eight H and two outside kings with unchanged hand/answer');
check(b12P1.explanation.includes('qualité de la couleur')&&
 !b12P1.explanation.includes('Même avec une force importante')&&
 b12P1.pedagogicalRevisionP1==='B12_2_qualite_couleur_et_honneurs_exterieurs_20261111',
 'B12-2: bad long suit, not excessive point count, justifies pass');
const b20P1=data.bidding.find(x=>x.id==='EN-suite-repondant-001');
check(b20P1&&b20P1.correct==='3♥'&&
 JSON.stringify(b20P1.hand)===JSON.stringify(['R75','D9872','R5','V42'])&&
 b20P1.auction[2][0]==='?'&&b20P1.explanation.includes('9 H'),
 'B20-4: same hand and three-heart invitation in original auction');
check(b20P1.explanation.includes('12 HLD')&&
 b20P1.explanation.includes('27 HLD')&&
 b20P1.explanation.includes('Nord minimum passera')&&b20P1.explanation.includes('4♥')&&
 !b20P1.explanation.includes('Cet espoir se 3♥.'),
 'B20-4: no broken sentence and clear invitation/points reconstructed');
const b22P1=data.bidding.find(x=>x.id==='EN-redemande-014');
check(b22P1&&b22P1.correct==='3♣'&&
 JSON.stringify(b22P1.hand)===JSON.stringify(['V','9 5 2','R D 3','R D V 10 7 3'])&&
 b22P1.question.includes('celle du CORRIGÉ')&&
 b22P1.sourceContext.includes('SUJET donne')&&b22P1.sourceContext.includes('CORRIGÉ donne'),
 'B22-6: historical correction hand retained and document discrepancy shown before choice');
check(b22P1.sourceContext.includes('♥D52')&&b22P1.sourceContext.includes('♥952')&&
 b22P1.explanation.includes('entame à Pique est une menace plausible')&&
 b22P1.explanation.includes('3♣'),
 'B22-6: precise source cards and overcertain spade lead corrected');
check(data.bidding.length===638&&data.play.length===188&&
 b12P1.choices.length===4&&b20P1.choices.length===4&&b22P1.choices.length===4,
 'P1 lot of three preserves all 826 exercises and four bidding choices');


// P1 jeu de la carte : fidélité au PDF B06 et B09, sans changement de mains ni de réponses.
const jc002P1=data.play.find(x=>x.id==='JC-002');
check(jc002P1&&jc002P1.sourceOriginalAnswerText.includes('100%')&&
 jc002P1.answerText.includes('ce plan n’est pas garanti')&&
 jc002P1.answerText.includes('Piques')&&
 jc002P1.sourceRef==='B02-carte'&&jc002P1.reviewStatus==='a_relire',
 'JC-002: original PDF is archived and absolute guarantee removed');
const jc015P1=data.play.find(x=>x.id==='JC-015');
check(jc015P1&&jc015P1.sourceOriginalAnswerText.includes('Roi de Trèfle')&&
 jc015P1.answerText.includes('au Roi de Cœur et à la Dame de Trèfle')&&
 jc015P1.answerText.includes('petit Trèfle du mort vers le Valet de Sud')&&
 jc015P1.answerText.includes('impasse à la Dame de Trèfle avant les atouts')&&
 jc015P1.sourceRef==='B15-carte'&&jc015P1.reviewStatus==='a_relire',
 'JC-015: missing queen of clubs and king of hearts accurately stated');
check(data.bidding.length===638&&data.play.length===188,
 'P1 two-card corrections preserve all 826 exercises');


// JC-016 : lignes de jeu vérifiées sur les 52 cartes du PDF, sans changer la question.
const jc016P1=data.play.find(x=>x.id==='JC-016');
check(jc016P1&&jc016P1.sourceOriginalAnswerText.includes('Il ne peut plus rien vous arriver')&&
 jc016P1.answerText.includes('rejouer immédiatement le ♦2')&&
 jc016P1.answerText.includes('dix levées')&&
 jc016P1.answerText.includes('quatre plis')&&
 jc016P1.answerText.includes('Le résultat dépend de la répartition des cartes adverses')&&
 jc016P1.strategicAuditStatus.includes('optimalite_non_certifiee')&&
 jc016P1.sourceRef==='B16-carte'&&
 jc016P1.reviewStatus==='a_relire',
 'JC-016: source explanation archived, ten-trick plan and four-defensive-trick trap explained');
check(jc016P1.questionText.includes('entame du Roi de Carreau')&&
 jc016P1.image==='./assets/JC-016.webp'&&
 jc016P1.pedagogicalRevisionP1==='JC016_tempo_atout_vs_carreau_source_full_deal_20261112'&&
 data.bidding.length===638&&data.play.length===188,
 'JC-016: unchanged question, image and 826 exercises');


// JC-020 : la défausse Carreau fonctionne dans le PDF, sans garantie universelle de l'impasse.
const jc020P1=data.play.find(x=>x.id==='JC-020');
check(jc020P1&&jc020P1.sourceOriginalAnswerText.includes('réussit à coup sûr')&&
 jc020P1.answerText.includes('Ouest possède ♦DV93')&&
 jc020P1.answerText.includes('♦6 vers ♦10')&&
 jc020P1.answerText.includes('♦V se trouve aussi en Ouest, mais ne le prouve pas')&&
 jc020P1.answerText.includes('♦D9 en Ouest')&&
 jc020P1.answerText.includes('♦V87532 en Est')&&
 jc020P1.answerText.includes('dix levées')&&
 jc020P1.sourceRef==='B20-carte'&&jc020P1.reviewStatus==='a_relire',
 'JC-020: documented 13-trick PDF plan and valid counterexample to guaranteed finesse');
check(jc020P1.questionText.includes('Entame : Dame de Carreau')&&
 jc020P1.image==='./assets/JC-020.webp'&&
 jc020P1.pedagogicalRevisionP1==='JC020_valet_carreau_hypothese_et_tempo_20261112'&&
 data.bidding.length===638&&data.play.length===188,
 'JC-020: diagram and all 826 exercises conserved');


// JC-023 : duplication matérielle de ♠6 dans le PDF d'origine et audit conditionnel.
const jc023P1=data.play.find(x=>x.id==='JC-023');
check(jc023P1&&
 jc023P1.sourceOriginalAnswerText.includes('Roi de Pique est protégé')&&
 jc023P1.quarantineReason.includes('deux ♠6 (Ouest et Sud) et absence de ♠3')&&
 jc023P1.quarantineReason.includes('reconstruction hypothétique')&&
 jc023P1.strategicAuditStatus.includes('deux_variantes_hypothetiques_verifiees_non_certifie_optimal')&&
 jc023P1.answerText.includes('♦D est en Est et ♣R en Ouest')&&
 jc023P1.answerText.includes("exemples conditionnels, pas une certification d'optimalité")&&
 jc023P1.answerText.includes("le ♠R de Sud n'est pas protégé par une règle absolue")&&
 jc023P1.sourceRef==='B23-carte',
 'JC-023: audit retains the exact documentary error; learner receives a conditional strategy, no invented complete deal');
check(jc023P1.questionText.includes('Quel est votre plan de jeu pour réaliser neuf levées')&&
 jc023P1.image==='./assets/JC-023.webp'&&
 jc023P1.reviewStatus==='transcrit_source'&&
 jc023P1.historicalReviewStatus==='a_verifier'&&
 jc023P1.quarantineReason.includes('Anomalie documentaire confirmée')&&
 jc023P1.sourceOriginalQuarantineReason.includes('Vérification indépendante en attente')&&
 jc023P1.pedagogicalRevisionP1==='JC023_pique_duplique_et_comparaison_impasses_20261112'&&
 data.bidding.length===638&&data.play.length===188,
 'JC-023: preserve original problem, review restrictions and catalogue counts');


// JC-009 : l'entame du Valet n'impose ♦D en Est que sous condition sur les points de l'ouvreur.
const jc009P1=data.play.find(x=>x.id==='JC-009');
check(jc009P1&&
 jc009P1.sourceOriginalAnswerText.includes('une douzaine en Est')&&
 jc009P1.answerText.includes('au moins 11 H')&&
 jc009P1.answerText.includes('six Cœurs et cinq Piques')&&
 jc009P1.answerText.includes('10 H')&&
 jc009P1.answerText.includes('♦D9')&&
 jc009P1.answerText.includes('♦D est en Ouest')&&
 jc009P1.answerText.includes('règle des 20')&&
 jc009P1.sourceRef==='B09-carte',
 'JC-009: original source archived and 11H force condition with 10H 6-5 counterexample explained');
check(jc009P1.questionText.includes('Les adversaires vous laissent réaliser la première levée')&&
 jc009P1.image==='./assets/JC-009.webp'&&
 jc009P1.reviewStatus==='a_relire'&&
 jc009P1.pedagogicalRevisionP1==='JC009_ouverture_10H_regle_20_dame_carreau_conditionnelle_20261112'&&
 data.bidding.length===638&&data.play.length===188,
 'JC-009: original question and all 826 exercises preserved');


// JC-BH-060-01 : source PDF archivée, deux lignes source et contre-exemple 3-5 conditionnel.
const bh060P1=data.play.find(x=>x.id==='JC-BH-060-01');
check(bh060P1&&bh060P1.sourceOriginalAnswerText.includes('As de Pique en Ouest')&&
 bh060P1.sourceOriginalTechnicalQA==='corrige_repris_du_pdf_analyse_de_bridge_independante_a_confirmer'&&
 bh060P1.answerText.includes('six levées immédiates')&&
 bh060P1.answerText.includes('partage 3-3')&&
 bh060P1.answerText.includes('la défense atteint cinq levées')&&
 bh060P1.answerText.includes('partage 4-4 des Cœurs')&&
 bh060P1.answerText.includes('dix plis')&&
 bh060P1.technicalQA==='contre_expertise_conditionnelle_52_cartes_2_lignes_pdf_et_3-5_coeurs_20261112'&&
 bh060P1.sourceRef==='BH-060:JC-01',
 'JC-BH-060-01: original correction archived, source and hypothetical lines identified');
check(bh060P1.prompt.startsWith('Ouest entame du Roi de Cœur')&&
 bh060P1.reviewStatus==='revu_source_et_corrige_v54'&&
 bh060P1.lessonTitle==='Éviter de rendre la main'&&
 bh060P1.image.startsWith('data:image/svg+xml;base64,')&&
 bh060P1.sourcePdfAudit.page===2&&
 data.bidding.length===638&&data.play.length===188,
 'JC-BH-060-01: card, source and all 826 exercises preserved');


const bh060Proof=require('./training-card-bh060-proof.cjs');
check(bh060Proof.originalSpades.tricks===13&&
 bh060Proof.originalSpades.declarer===9&&bh060Proof.originalSpades.defenders===4&&
 bh060Proof.originalDiamonds.tricks===8&&bh060Proof.originalDiamonds.defenders===5&&
 bh060Proof.hypotheticalThreeFiveHearts.tricks===13&&
 bh060Proof.hypotheticalThreeFiveHearts.declarer===10,
 'JC-BH-060-01: legal 52-card source and hypothetical proof cases revalidated');

// BH109 : contredit sur les 52 cartes originales ; BH110 : reconstruction explicitement hypothétique.
const proof109110=require('./training-card-bh109-bh110-proof.cjs');
check(proof109110.source109.tricks===13&&proof109110.source109.defenders>=5&&
 proof109110.reconstructed110.tricks===13&&proof109110.reconstructed110.declarer===9,
 'BH109: contre-exemple légal ; BH110: reconstruction seulement');
const bh109p2=data.play.find(x=>x.id==='JC-BH-109-P2');
const bh110p2=data.play.find(x=>x.id==='JC-BH-110-P2');
check(bh109p2&&bh109p2.sourceOriginalAnswerText.includes('♣R en Ouest')&&
 bh109p2.answerText.includes('sept levées sûres')&&
 bh109p2.answerText.includes('six levées')&&
 bh109p2.sourceAudit.original52CardsValid===true&&
 bh110p2&&bh110p2.sourceOriginalAnswerText.includes('Le sujet montre Nord ♣AV3')&&
 bh110p2.sourceAudit.printedFullDealInvalid===true&&
 bh110p2.holdings[0].rows.some(r=>r.suit==='♣'&&r.ranks==='AV3')&&
 data.bidding.length===638&&data.play.length===188,
 'BH109/BH110: explications archivées, provenance et 826 identifiants conservés');

// Audit indépendant BH116/119/122/123/125 : source intacte et communications légales.
const bh116to125=require('./training-card-bh116-125-proof.cjs').results;
check(bh116to125.BH116.defenders===4&&bh116to125.BH119.declarer===10&&
 bh116to125['BH123-retour-Dame'].declarer===11&&bh116to125.BH125.declarer===10,
 'BH116-125: 13 plis source, 52 cartes et défausse ♣7 sur ♠V valides');
check(data.play.find(x=>x.id==='JC-BH-123-P2')?.answerText.includes('puis exploiter ♠V devenu maître')&&
 data.bidding.length===638&&data.play.length===188,
 'BH123: corrigé source conservé et 826 exercices intacts');

// BH132 / BH135 : maniements, probabilités et coquille ♣6/♣7 du fascicule.
const bh132135=require('./training-card-bh132-bh135-proof.cjs');
check(bh132135.bh135.tricks===13&&bh132135.bh135.ns===9&&
 Math.abs(bh132135.pFinesses-0.43198757763975154)<1e-12&&
 Math.abs(bh132135.pProbe-0.2826086956521739)<1e-12,
 'BH132/BH135 : deux impasses, plan de 3SA et source défectueuse certifiés');
check(data.play.find(x=>x.id==='JC-BH-132-M01')?.answerText.includes('coup de sonde')&&
 data.play.find(x=>x.id==='JC-BH-132-M02')?.answerText.includes('43,2 %')&&
 data.play.find(x=>x.id==='JC-BH-135-J01')?.sourceAudit?.suitIssue.includes('♣6 dupliqué')&&
 data.bidding.length===638&&data.play.length===188,
 'BH132/BH135 : corrigés existants intacts, 826 exercices inchangés');

// BH079-084 : 13 Trèfles des maniements et 13 plis des donnes originales 082/084.
const bh079to084=require('./training-card-bh079-bh084-proof.cjs');
check(bh079to084.bh79WestSmall===4&&bh079to084.bh79WestKing===4&&
 bh079to084.bh80===4&&bh079to084.bh82King.ns===9&&
 bh079to084.bh82Duck.ns===9&&bh079to084.bh84.ns===11,
 'BH079/080/082/084: toutes les lignes sources validées sans renonce');
const x079=data.play.find(x=>x.id==='JC-BH-079-P2');
const x082=data.play.find(x=>x.id==='JC-BH-082-P2');
check(x079&&x079.sourceOriginalAnswerText.startsWith('Petit ♣ de Sud')&&
 x079.answerText.includes('Si Ouest intercale ♣R')&&
 x082&&x082.sourceOriginalAnswerText.startsWith('Prendre de ♥A')&&
 x082.answerText.includes('fournissez ♠2 du mort')&&
 data.bidding.length===638&&data.play.length===188,
 'BH079/BH082 : anciennes versions conservées et 826 exercices intacts');

// Audit BH037/039/056/057 : donnes originales, 13 plis et complément Dame sèche.
const proof037to057=require('./training-card-bh037-bh039-bh056-bh057-proof.cjs');
check(proof037to057['BH037-Q01'].declarer===9&&proof037to057['BH039-Q01'].declarer===10&&
 proof037to057['BH056-P2'].declarer===10&&proof037to057['BH057-P2'].declarer===10&&
 proof037to057['BH039-M01-8-sur-7'].declarer===4&&
 proof037to057['BH039-M01-V-sur-7'].declarer===3,
 'BH037/039/056/057: 13 plis légaux et fourchette RV8 démontrés');
const bh039m01=data.play.find(x=>x.id==='JC-BH-039-M01');
check(bh039m01&&bh039m01.sourceOriginalAnswerText.includes('si ♥D ne tombe pas')&&
 bh039m01.answerText.includes('mettez ♥8, et non ♥V')&&
 bh039m01.sourceAudit.original13HeartsValid===true&&
 data.bidding.length===638&&data.play.length===188,
 'BH039-M01: nouvelle branche archivée, 826 exercices préservés');

// Exercise the live presentation overrides rather than only the historical data.
require('./training-fit-distractors.cjs');checks++;
console.log('QPJB Training smoke: '+checks+' checks passed.');

