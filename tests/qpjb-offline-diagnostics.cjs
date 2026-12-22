const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
const expected={encheres:92,jeu_carte:27,entame:17,flanc:3};
// Frozen editorial expectations from audited exercise commit ffeabad and reviewed direct explanations; do not read renderer constants as an oracle.
const reviewedText={
  "prompts": {
    "SRC-BH-049-S02-01": "Quel est votre plan de jeu ? Laissez-vous passer l’entame ? Si oui, combien de fois ?",
    "SRC-BH-051-S02-01": "Comment envisagez-vous de réaliser dix levées sur l’entame du 3 de Cœur ?",
    "SRC-BH-061-S02-01": "Comment envisagez-vous de réaliser dix levées sur l’entame de la Dame de Cœur ?",
    "SRC-BH-072-S02-01": "Ouest joue As, Roi et Dame de Cœur. À vous de prendre les choses en main…",
    "SRC-BH-090-S02-01": "Mission dix levées ! À vous.",
    "SRC-BH-122-S01-04": "Quelle est votre enchère ?",
    "SRC-BH-095-S02-01": "Il vous manque deux levées, comment les trouver ?",
    "SRC-BH-096-S02-01": "Neuf levées sont visibles, comment se procurer la dixième ?",
    "SRC-BH-097-S02-01": "Après avoir coupé le troisième tour de Trèfle, pouvez-vous assurer ce contrat ?",
    "SRC-BH-121-S02-01": "Votre partenaire entame de l’As de Carreau. Quelle carte fournissez-vous ?",
    "SRC-BH-134-S02-01": "Vous possédez sept levées immédiates. Où trouver les deux qui vous manquent ? Y a-t-il un danger qui vous guette ?"
  },
  "solutions": {
    "SRC-BH-040-S02-06": "4SA Blackwood. Le soutien à 4♥ montre ici 18–21 HLD. Avec vos 15 HLD, la recherche de chelem est justifiée ; interrogez le partenaire sur ses As selon le système convenu.",
    "SRC-BH-070-S01-03": "2♣. Vos deux petits Piques rendent le saut à 3SA inadapté. Le soutien direct à 3♦ serait non forcing et limité à 11–12 HLD. Le changement de couleur à 2♣ permet de montrer ensuite votre soutien fort à Carreau, sans annoncer une majeure que vous ne possédez pas.",
    "SRC-BH-135-S01-05": "2SA, montrant ici 11–12 HL. La réponse de 1♦ est également acceptable, mais 2SA décrit mieux la main et permet de recevoir l’entame en protégeant le Roi de Pique.",
    "SRC-BH-090-S02-01": "Vous disposez de sept levées immédiates : quatre Piques, deux Cœurs et l’As de Carreau. Pour atteindre dix levées, cherchez trois coupes de Carreau en Sud. Ne retirez pas prématurément les atouts adverses : vous avez besoin de vos atouts en Sud pour réaliser ces coupes.",
    "SRC-BH-001-S01-01": "Sud : 1SA (17 H réguliers) ; Nord : 2SA (9 H, invitation) ; Sud : 3SA.",
    "SRC-BH-001-C02-01": "Est joue la Dame de Pique en troisième position sur l'entame du 6 de Pique d'Ouest, après une petite carte du mort.",
    "SRC-BH-004-1-S01-01": "2♠ : intervention de Sud sur l’ouverture adverse de 1♥.",
    "SRC-BH-004-1-S01-02": "4♠ : soutien de Nord après l’intervention à 2♠ de Sud.",
    "SRC-BH-025-S01-04": "Votre partenaire montre 20–21 H avec 2SA. Vos 14 HL portent le total à 34–35 HL. Demandez 6SA.",
    "SRC-BH-033-S02-01": "Vos 11 H + 1 L, sans majeure quatrième, justifient une proposition de manche à 2SA sur 1♦ selon l’accord utilisé ici. L’ouvreur acceptera avec une main non minimale.",
    "SRC-BH-035-S02-04": "Après 2♣–2♦–2♥, vos trois Cœurs et le Roi de Pique constituent un fit utile en face de la main forte. Concluez à 4♥ plutôt que de vous arrêter à 2♥.",
    "SRC-BH-050-S01-03": "Sur l’ouverture de 1♦, le fit à Cœur est établi : concluez à 4♥.",
    "SRC-BH-053-S01-06": "Après 1♥–1♠–2♣, dites 3♣ : c’est un soutien différé à Trèfle.",
    "SRC-BH-071-S01-04": "Après 1♦–1♥–1♠, passez : vos 6 H et la force limitée de l’ouvreur rendent la manche peu probable. Vous avez déjà trouvé un fit Pique et pouvez jouer au palier de un.",
    "SRC-BH-072-S02-01": "Préservez les deux rentrées au 10 et au Valet de Pique en coupant haut le troisième Cœur. Vous pourrez alors jouer deux fois Trèfle vers les honneurs du mort. Ouest a ouvert.",
    "SRC-BH-078-S01-04": "Malgré sept Piques, V1087542 est une couleur trop médiocre pour un barrage constructif, et vos honneurs extérieurs apportent du potentiel défensif. Passez selon ce critère ; la décision de barrage dépend aussi de la position et de la vulnérabilité.",
    "SRC-BH-087-S01-03": "Malgré votre fit Trèfle, la main est plate et peu puissante. Ne faites pas 3♣, qui serait un soutien encourageant dans cette situation compétitive ; passez.",
    "SRC-BH-091-S01-01": "Vos couleurs latérales comportent des honneurs qu’il est risqué d’attaquer. Contre 2♠, choisissez l’entame neutre à l’atout dans 853. Le 3 est un petit atout possible.",
    "SRC-BH-091-S01-06": "L’ouvreur a cinq Piques et joue finalement à Cœur. Vous détenez AV103 à Pique : limitez les coupes adverses en entamant d’un petit atout. À la première reprise à Pique, jouez As de Cœur puis Cœur si la situation le permet.",
    "SRC-BH-098-S01-04": "Avec cinq Trèfles, 9 H et un singleton Cœur, le soutien à saut à 3♣ est ici constructif (9–11 H). La distribution est adaptée au contrat à l’atout.",
    "SRC-BH-105-S02-01": "À 4♥, vous disposez de huit levées immédiates ; une coupe de Trèfle au mort donne la neuvième. Pour la dixième, jouez petit Carreau de Sud vers la Dame du mort : la manœuvre réussit si le Roi est en Ouest. L’impasse à la Dame de Pique nécessiterait au contraire la Dame en Est.",
    "SRC-BH-111-S01-01": "Après la redemande à saut à 2SA (18–19 H), vos 6 H très plats offrent peu de communications vers la main faible. Le total est au mieux de 25 H : arrêtez-vous à 2SA.",
    "SRC-BH-126-S01-03": "Avec quatre Cœurs et 7 H, le Carreau cinquième, le singleton Pique et le neuvième atout valorisent la main : environ 12 HLD. Soutenez à 3♥, proposition non forcing selon l’accord utilisé ici.",
    "SRC-BH-126-S01-05": "Après 1♥–3♥, le soutien à saut est propositionnel dans cet accord (11–12 HLD). Votre ouverture est minimale, avec peu de potentiel supplémentaire : déclinez la proposition.",
    "SRC-BH-132-S01-03": "Contre 4♥, évitez d’entamer un As isolé à Carreau ou à Trèfle et sous le Roi de Pique. Choisissez l’entame neutre à l’atout du 7 de Cœur dans 753.",
    "SRC-BH-136-S01-01": "Avec 6 H et quatre Piques après 1♦–(1♥), passez si une enchère libre à 1♠ exige 7–8 H. Le partenaire pourra reparler. Avec un seuil de 6 H, 1♠ est également possible.",
    "SRC-BH-004-2-C02-01": "Est fournit le Roi de Carreau en troisième position après l'entame du 4 de Carreau d'Ouest, avec ♦RV3 en Est."
  }
};
const fixed=new URL('quizz-parcours-fixe-preview.html?v=55-ui3',base).href;
async function offline(engine,viewport){
 const browser=await engine.launch();
 try{
 const context=await browser.newContext({viewport,hasTouch:viewport.width<500,reducedMotion:'reduce',acceptDownloads:true});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const stage=action=>console.log(JSON.stringify({action,browser:engine.name(),viewport}));
 await page.goto(base);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('./service-worker.js');await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const ready=await page.evaluate(()=>new Promise((resolve,reject)=>{const channel=new MessageChannel();channel.port1.onmessage=e=>resolve(e.data);setTimeout(()=>reject(Error('offline warm timeout')),120000);navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2]);}));
 assert.equal(ready.ok,true);stage('offline-cache-ready');
 await context.setOffline(true);
 await page.waitForFunction(()=>!navigator.onLine);
 const warm=await page.evaluate(async url=>{const response=await fetch(url,{headers:{'X-QPJB-Prewarm':'1'}});return {status:response.status,length:(await response.text()).length}},fixed);
 assert.equal(warm.status,200);assert(warm.length>100000);stage('offline-prewarm');
 await page.goto(fixed);
 const boot=()=>page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
 await boot();
 await page.locator('#parcours-start').click();await page.locator('#show-choices').click();await page.locator('#answers button:not([disabled])').first().click();
 const state=()=>page.evaluate(()=>QPJBFixedPilot.state());
 // V55 serializes mutations through Web Locks; a DOM click can return before the write commits.
 await page.waitForFunction(()=>QPJBFixedPilot.state().active?.answers.length===1);
 const active=await state();assert.equal(active.active.answers.length,1);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-preview-v55:qpjb-fixed-interface-v53'))),active);
 await page.reload();await boot();assert.deepEqual(await state(),active);
 // Reload deliberately returns to the dashboard with the active session saved.
 await page.locator('#parcours-start').click();
 await page.locator('#show-choices').waitFor();
 await page.locator('#back-home').click();
 const saved=await state();assert.deepEqual(saved,active);
 const download=page.waitForEvent('download');await page.locator('#progress-export').click();
 const file=await download;const exported=JSON.parse(await fs.readFile(await file.path(),'utf8'));assert.deepEqual(exported,saved);
 await page.locator('#fixed-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
 assert.deepEqual(await state(),saved);
 await page.locator('#progress-reset').click();
 await page.waitForFunction(()=>QPJBFixedPilot.state().active===null);
 assert.equal((await state()).active,null);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-preview-v55:qpjb-fixed-interface-v53')).active),null);
 await page.locator('#fixed-import-file').setInputFiles({name:'offline-restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré'));
 assert.deepEqual(await state(),saved);stage('offline-guided-roundtrip');
 // The training page intentionally redirects outside its same-origin iframe.
 await page.goto(base);await page.locator('.training-button[data-training-mode="bidding"]').click();
 const frame=page.frameLocator('#training-frame');
 await frame.locator('.training-overview').waitFor({timeout:30000});
 const root=frame.locator('#root');
 const result=await root.evaluate(async (_,reviewedText)=>{
  await ensureTrainingData('bidding');await ensureTrainingData('play');
  const all=[...D.bidding,...D.play].filter(x=>x.exerciseFormat==='original_free');
  const counts={},failures=[],ids=[];
  const canonical=s=>String(s).replace(/[\uFE0E\uFE0F]/g,'').replace(/\s+/g,' ').trim();
  for(const [i,x] of all.entries()){
    try{
      cat=x.category==='encheres'?x.theme:'play';ptopic=x.category==='encheres'?'all':x.playTopic;status='all';sessionQuizStates.clear();id=x.id;
      if(!rel().some(q=>q.id===x.id))throw Error('missing from theme');
      trainingApplyPage('quiz',false,false);
      const expectedPrompt=x.category==='entame'?'Quelle carte entamez-vous en Sud ?':reviewedText.prompts[x.id]||x.prompt;
      const expectedSolution=reviewedText.solutions[x.id]||x.solution;
      const prompt=document.querySelector('.play-free-panel > .q');
      if(!prompt||canonical(prompt.textContent)!==canonical(expectedPrompt))throw Error('question not displayed');
      if(document.querySelector('#original-analysis'))throw Error('premature solution');
      document.querySelector('button[onclick="revealPlay()"]').click();
      const correction=document.querySelector('#original-analysis .analysis-body');
      if(!correction||canonical(correction.textContent)!==canonical(expectedSolution))throw Error('solution not displayed');
      const ok=i%2===0;document.querySelector(`button[onclick="assess(${ok})"]`).click();
      const savedRecord=JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[x.id];
      if(!savedRecord?.done||savedRecord.validated!==ok||savedRecord.attempts!==1)throw Error('incorrect saved result');
      status=ok?'ok':'failed';if(!filtered().some(q=>q.id===x.id))throw Error('missing from review/validated filter');
      counts[x.category]=(counts[x.category]||0)+1;ids.push({id:x.id,ok});
    }catch(error){failures.push({id:x.id,error:String(error)})}
  }
  return {counts,failures,ids};
 },reviewedText);
 assert.deepEqual(result.failures,[]);assert.deepEqual(result.counts,expected);
 const persisted=await root.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
 await root.evaluate(()=>location.reload());await frame.locator('.training-overview').waitFor({timeout:30000});
 const restored=await frame.locator('#root').evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
 for(const row of result.ids)assert.deepEqual(restored[row.id],persisted[row.id]);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({action:'offline-pass',browser:engine.name(),viewport,counts:result.counts,successful:result.ids.length,progress:true,export:true,restore:true,invalidImportRejected:true,reviewFilters:true}));
 }finally{await browser.close()}
}
(async()=>{let failures=0;for(const engine of [chromium,webkit])for(const viewport of [{width:1649,height:790},{width:390,height:844}]){
 try{await offline(engine,viewport)}catch(e){failures++;console.error(engine.name(),viewport,e)}
}console.log(JSON.stringify({action:'offline-summary',failures}));if(failures)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
