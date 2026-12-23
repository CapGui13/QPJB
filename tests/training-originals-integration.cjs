'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../entrainement');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const KEY='QPJB_TRAINING_QCM_V1';
const initial={'EN-1m-001':{done:true,ok:true,validated:true,attempts:4},'SRC-BH-001-S01-01':{done:true,ok:true,validated:true,attempts:3}};
const data=new Map([[KEY,JSON.stringify(initial)]]),loads=[];
const main={innerHTML:'',focus(){},setAttribute(){},querySelector(){return null},insertAdjacentHTML(){}};
const doc={documentElement:{classList:{toggle(){},add(){}}},getElementById:id=>id==='root'?main:null,querySelector:()=>null,
 createTreeWalker:()=>({nextNode:()=>null}),createElement:()=>({remove(){},setAttribute(){}}),body:{appendChild(){}},
 head:{appendChild(script){queueMicrotask(()=>{try{const file=script.src.split('?')[0];loads.push(file);vm.runInContext(read(file),ctx);script.onload()}catch(e){script.onerror();throw e}})}}};
const window={addEventListener(){},scrollTo(){},scrollY:0};window.parent=window;
const ctx=vm.createContext({window,document:doc,location:{search:'?mode=bidding'},URLSearchParams,NodeFilter:{SHOW_TEXT:4},console,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},requestAnimationFrame:fn=>fn()});
const run=code=>vm.runInContext(code,ctx);
(async()=>{
 for(const file of ['training-data-bootstrap.js','training-originals-integration.js','training-app.js'])run(read(file));
 await run("ensureTrainingData('bidding')");
 assert.equal(run('D.bidding.length'),730);
 assert.equal(run('D.play.length'),0);
 assert.match(run("trainingOverview('bidding')"),/730/);
 assert.equal(loads.filter(x=>x.includes('originals-data')).length,1);
 assert.equal(run("D.categories.flatMap(c=>counted(c.id)).length"),730);
 run("topic('1sa');item('SRC-BH-001-S01-01')");
 assert.match(main.innerHTML,/bidding-keyboard/);
 assert.doesNotMatch(main.innerHTML,/id="bidding-free-analysis"/);
 run("biddingSequenceDraft=['1SA','2SA'];biddingDraft='3SA';biddingSubmitFree();if(biddingSubmitted?.ambiguity)biddingAssessFree(true);");
 assert.match(main.innerHTML,/17 H réguliers/);
 run('biddingAssessFree(false)');
 const progress=JSON.parse(data.get(KEY));
 assert.deepEqual(progress['EN-1m-001'],initial['EN-1m-001']);
 assert.equal(progress['SRC-BH-001-S01-01'].attempts,4);
 assert.equal(progress['SRC-BH-001-S01-01'].validated,true);
 run("go('list');status='ok';redrawList()");
 assert.match(main.innerHTML,/SRC-BH-001-S01-01/);
 await run("ensureTrainingData('play')");
 assert.equal(run('D.play.length'),235);
 assert.equal(loads.filter(x=>x.includes('originals-data')).length,1);
 assert.equal(run("PLAY_TOPICS.flatMap(t=>D.play.filter(x=>playTopicId(x)===t.id)).length"),235);
 run("typ('play');playTopic('entames');item('SRC-BH-079-S01-01');revealPlay();assess(false)");
 assert.equal(JSON.parse(data.get(KEY))['SRC-BH-079-S01-01'].validated,false);
 assert.match(run("originalContext('Main : ♠ D 9 2 | ♥ 8 4 3 2 | ♦ 7 5 | ♣ A 9 4 3 ; Enchères : N 1♠ | E passe | S ?')"),/class="original-hand"/);
 assert.match(run("originalContext('Enchères : N 1♠ | E passe | S ?')"),/class="auc"/);
 assert.doesNotMatch(run("originalContext('Enchères : N 1♠ | S ?')"),/class="auc"/);
 assert.match(run("originalStructuredHand('♠ R D 10 9 8 6 3 2 | ♥ chicane | ♦ D 6 | ♣ 7 5 2')"),/class="original-hand"/);
 assert.doesNotMatch(run("originalStructuredHand('♠ A | ♥ R | ♦ D | ♣ V')"),/class="original-hand"/);
 assert.equal(run("Object.keys(ORIGINAL_REVIEWED_HANDS).length+Object.keys(ORIGINAL_ADDITIONAL_HANDS).length"),51);
 assert.equal(run("Object.values({...ORIGINAL_REVIEWED_HANDS,...ORIGINAL_ADDITIONAL_HANDS}).every(h=>{const suits=h.split(' | ').map(s=>s.match(/10|[ARDV2-9]/g)||[]);return suits.length===4&&suits.flat().length===13&&suits.every(s=>new Set(s).size===s.length)})"),true);
 assert.equal(run("Object.values(ORIGINAL_LEAD_HANDS).every(h=>h.join(' ').match(/10|[ARDV2-9]/g).length===13)"),true);
 assert.equal(run("Object.keys(ORIGINAL_PLAY_DIAGRAMS).length"),21);
 assert.equal(run("Object.values(ORIGINAL_PLAY_DIAGRAMS).every(d=>[d.north,d.south].every(h=>h.join(' ').match(/10|[ARDV2-9]/g).length===13))"),true);
 assert.equal(run("new Set([...Object.keys(ORIGINAL_REVIEWED_HANDS),...Object.keys(ORIGINAL_ADDITIONAL_HANDS),...Object.keys(ORIGINAL_PLAY_DIAGRAMS),...Object.keys(ORIGINAL_LEAD_HANDS),...Object.keys(ORIGINAL_STRUCTURED_BIDDING),...Object.keys(ORIGINAL_PAIR_HANDS),...Object.keys(ORIGINAL_DEFENSE_DIAGRAMS)]).size"),139);
 assert.equal(run("Object.values(ORIGINAL_PAIR_HANDS).every(pair=>pair.length===2&&pair.every(h=>h.join(' ').match(/10|[ARDV2-9]/g).length===13)&&pair[0].every((s,i)=>!(s.match(/10|[ARDV2-9]/g)||[]).some(k=>(pair[1][i].match(/10|[ARDV2-9]/g)||[]).includes(k))))"),true);
 assert.equal(run("Object.values(ORIGINAL_STRUCTURED_BIDDING).every(d=>d.hand.join(' ').match(/10|[ARDV2-9]/g).length===13&&d.auction.at(-1)['SONE'.indexOf(d.seat)]==='?')"),true);
 assert.equal(run("displayHandRanks('ARV1082')"),'A R V 10 8 2');
 assert.equal(run("displayHandRanks('')"),'—');
 assert.equal(run("displayHandRanks('A R 10')"),'A R 10');
 assert.equal(run("biddingPlayerHeading({auction:[['','2SA','passe','?']]})"),'Vous êtes en Est');
 assert.equal(run("biddingPlayerHeading({playerSeat:'Nord',auction:[['?','','','']]})"),'Vous êtes en Nord');
 assert.match(run("hand({hand:['ARV1082','7','R65','AV9']})"),/A R V 10 8 2/);
 // Independent content assertions: actual East cards must be visible, not merely a diagram shell.
 for(const id of ['SRC-BH-113-S02-01','SRC-BH-121-S02-01']){
  const markup=run("originalDefenseDiagram({id:'"+id+"'})");
  assert.match(markup,/data-seat="east"/,id+' east seat absent');
  assert.match(markup,/data-seat="north"/,id+' north seat absent');
  assert.match(markup,/class="deal-seat [^"]+" data-seat="east"/,id+' east hand hidden behind marker');
  assert.match(markup,/class="deal-seat [^"]+" data-seat="north"/,id+' north hand hidden behind marker');
 }
 assert.match(run("originalDefenseDiagram({id:'SRC-BH-113-S02-01'})"),/V 10 3/);
 assert.match(run("originalDefenseDiagram({id:'SRC-BH-113-S02-01'})"),/10 9 6 4 2/);
 assert.match(run("originalDefenseDiagram({id:'SRC-BH-121-S02-01'})"),/6 4 3 2/);
 assert.match(run("originalDefenseDiagram({id:'SRC-BH-121-S02-01'})"),/V 9 5/);
 assert.equal(run("Object.values(ORIGINAL_DEFENSE_DIAGRAMS).filter(d=>!d.partial).every(d=>{const s=buildCardSeats({north:d.north,east:d.east});return s.north.rows.length===4&&s.east.rows.length===4})"),true);
 assert.equal(run("pedagogicText('Tirer les atouts d’emblée conduirait, selon le corrigé, à perdre quatre levées.',{id:'JC-BH-047-01'})"),'Tirer les atouts d’emblée conduirait à perdre quatre levées.');
 assert.match(run("ORIGINAL_CLARIFIED_SOLUTIONS['SRC-BH-135-S01-05']"),/2SA.*1♦.*Roi de Pique/);
 // Test all 139 active renderer routes, both revealed and unrevealed.
 assert.equal(run(`(()=>{
  let n=0;
  for(const [mode,arr] of [['bidding',D.bidding],['play',D.play]])for(const x of arr.filter(x=>x.exerciseFormat==='original_free')){
   cat=mode==='bidding'?trainingBiddingTheme(x):'play';ptopic=mode==='play'?playTopicId(x):'all';id=x.id;sessionIds=[];view='quiz';redoAttempt=null;playSeen=false;biddingDraft='';biddingSequenceDraft=[];biddingSubmitted=null;
   render();if(document.getElementById('root').innerHTML.includes('id="original-analysis"'))throw Error(x.id);
   const before=document.getElementById('root').innerHTML;
   if(/Sources et références|SHA-256 sujet|Extrait du corrigé original|Précision éditoriale/.test(before))throw Error('Visible provenance '+x.id);
   if(mode==='bidding'){
    if(!before.includes('bidding-unified')||!before.includes('bidding-keyboard')||before.includes('Énoncé détaillé'))throw Error('Bidding layout '+x.id);
    biddingSubmitted={pick:'Passe',ambiguity:true};render();
    const after=document.getElementById('root').innerHTML;
    if(!after.includes('id="bidding-free-analysis"')||after.includes('bidding-keyboard'))throw Error('Bidding reveal '+x.id);
   }else{
    if(!/class="(?:original-hand|deal-seat|deal-viewer)|cartes connues/.test(before))throw Error('Missing structured presentation '+x.id);
    revealPlay();const after=document.getElementById('root').innerHTML;
    if(/Sources et références|SHA-256 sujet|Extrait du corrigé original|Précision éditoriale|selon le corrigé/i.test(after))throw Error('Visible provenance '+x.id);
    if(!after.includes('id="original-analysis"')||after.includes('Découvrir le corrigé →'))throw Error('Reveal '+x.id);
   }
   n++;
  }
  return n;
 })()`),139);
 // Exercise-by-exercise actual renderer check for all 235 card items.
 assert.equal(run(`(()=>{
  for(const x of D.play){
    cat='play';ptopic=playTopicId(x);id=x.id;sessionIds=[];view='quiz';redoAttempt=null;playSeen=false;chosen=null;render();
    const before=document.getElementById('root').innerHTML;
    if(!/class="(?:deal-seat|deal-viewer|game-img)|cartes connues/.test(before))throw Error('Missing cards '+x.id);
    if(/Énoncé détaillé|Note de source|Répondez librement|Indice :|Mains strictement reprises du SUJET/.test(before))throw Error('Editorial leak '+x.id);
    if(x.exerciseFormat==='original_free' && !before.includes(esc(x.prompt)))throw Error('Missing original prompt '+x.id);
    if(x.exerciseFormat==='carte_qcm'){
      if(sourceGuided(x)){chosen=x.answerIndex;playSeen=true;render();}
      else {pickCard(x.answerIndex);render();}
    }else{revealPlay();render();}
    const after=document.getElementById('root').innerHTML;
    if(/le corrigé (?:préconise|recommande|retient)|selon le corrigé|Le fascicule|Note de source|Précautions :|plan initial gelé/i.test(after))throw Error('Editorial feedback leak '+x.id);
    if(!/analysis-body|Analyse du plan de jeu|Analyse de la défense/.test(after))throw Error('Missing feedback '+x.id);
  }
  return D.play.length;
 })()`),235);
 run("cat='1m';id='EN-1m-001';view='quiz';redoAttempt=null;render()");
 assert.match(main.innerHTML,/class="choice /);
 run("startRandomBidding()");
 assert.equal(run('sessionIds.length'),730);
 run("startRandomPlay()");
 assert.equal(run('sessionIds.length'),235);
 console.log('PASS : 965 exercices, tous thèmes, lazy loading, 139 rendus et corrigés, parcours aléatoire, progression historique conservée.');
})().catch(e=>{console.error(e);process.exitCode=1});
