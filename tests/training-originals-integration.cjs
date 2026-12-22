'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../entrainement');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const KEY='QPJB_TRAINING_QCM_V1';
const initial={'EN-1m-001':{done:true,ok:true,validated:true,attempts:4},'SRC-BH-001-S01-01':{done:true,ok:true,validated:true,attempts:3}};
const data=new Map([[KEY,JSON.stringify(initial)]]),loads=[];
const main={innerHTML:'',focus(){},setAttribute(){},querySelector(){return null},insertAdjacentHTML(){}};
const doc={documentElement:{classList:{toggle(){},add(){}}},getElementById:id=>id==='root'?main:null,querySelector:()=>null,
 createTreeWalker:()=>({nextNode:()=>null}),createElement:()=>({remove(){}}),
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
 assert.match(main.innerHTML,/Réponse libre/);
 assert.doesNotMatch(main.innerHTML,/id="original-analysis"/);
 run('revealPlay()');
 assert.match(main.innerHTML,/17 H réguliers/);
 run('assess(true);assess(false)');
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
 assert.equal(run("Object.values(ORIGINAL_PLAY_DIAGRAMS).every(d=>[d.north,d.south].every(h=>h.join(' ').match(/10|[ARDV2-9]/g).length===13)&&d.statement.length>0)"),true);
 assert.equal(run("new Set([...Object.keys(ORIGINAL_REVIEWED_HANDS),...Object.keys(ORIGINAL_ADDITIONAL_HANDS),...Object.keys(ORIGINAL_PLAY_DIAGRAMS),...Object.keys(ORIGINAL_LEAD_HANDS),...Object.keys(ORIGINAL_STRUCTURED_BIDDING),...Object.keys(ORIGINAL_PAIR_HANDS),...Object.keys(ORIGINAL_DEFENSE_DIAGRAMS)]).size"),139);
 assert.equal(run("Object.values(ORIGINAL_PAIR_HANDS).every(pair=>pair.length===2&&pair.every(h=>h.join(' ').match(/10|[ARDV2-9]/g).length===13)&&pair[0].every((s,i)=>!(s.match(/10|[ARDV2-9]/g)||[]).some(k=>(pair[1][i].match(/10|[ARDV2-9]/g)||[]).includes(k))))"),true);
 assert.equal(run("Object.values(ORIGINAL_STRUCTURED_BIDDING).every(d=>d.hand.join(' ').match(/10|[ARDV2-9]/g).length===13&&d.auction.at(-1)['SONE'.indexOf(d.seat)]==='?')"),true);
 // Test all 139 active renderer routes, both revealed and unrevealed.
 assert.equal(run(`(()=>{
  let n=0;
  for(const [mode,arr] of [['bidding',D.bidding],['play',D.play]])for(const x of arr.filter(x=>x.exerciseFormat==='original_free')){
   cat=mode==='bidding'?trainingBiddingTheme(x):'play';ptopic=mode==='play'?playTopicId(x):'all';id=x.id;sessionIds=[];view='quiz';redoAttempt=null;playSeen=false;
   render();if(document.getElementById('root').innerHTML.includes('id="original-analysis"'))throw Error(x.id);
   const before=document.getElementById('root').innerHTML;
   if(!/class="(?:original-hand|deal-seat|deal-viewer)|cartes connues/.test(before))throw Error('Missing structured presentation '+x.id);
   revealPlay();const after=document.getElementById('root').innerHTML;
   if(!after.includes('id="original-analysis"')||after.includes('Découvrir le corrigé →'))throw Error('Reveal '+x.id);
   n++;
  }
  return n;
 })()`),139);
 run("cat='1m';id='EN-1m-001';view='quiz';redoAttempt=null;render()");
 assert.match(main.innerHTML,/class="choice /);
 run("startRandomBidding()");
 assert.equal(run('sessionIds.length'),730);
 run("startRandomPlay()");
 assert.equal(run('sessionIds.length'),235);
 console.log('PASS : 965 exercices, tous thèmes, lazy loading, 139 rendus et corrigés, parcours aléatoire, progression historique conservée.');
})().catch(e=>{console.error(e);process.exitCode=1});
