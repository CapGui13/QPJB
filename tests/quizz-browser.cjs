'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..');
// FULL runs this test directly from the repository. Its V55 HTML is only a
// historical source stub; DOMAINS runs the same test from a built Pages archive.
// Serve the exact production compiler output in either case, never the stub.
const v55File='quizz-parcours-fixe-preview.html';
const builder=path.join(root,'scripts','build_public_site.py');
const v55Bytes=fs.existsSync(builder)
 ? require('node:child_process').execFileSync('python3',['-c',
    'import contextlib, pathlib, runpy, sys; root=pathlib.Path(sys.argv[1]); compile=runpy.run_path(str(root/"scripts/build_public_site.py"))["compile_v55"];\nwith contextlib.redirect_stdout(sys.stderr): data=compile(root)\nsys.stdout.buffer.write(data)',root],
    {maxBuffer:32*1024*1024})
 : fs.readFileSync(path.join(root,v55File));
assert.ok(v55Bytes.includes(Buffer.from('id="qpjb-packed-runtime"')),'Real packed V55 runtime, not historical source stub');
console.log('QUIZZ_V55_RUNTIME_SHA256',require('node:crypto').createHash('sha256').update(v55Bytes).digest('hex'));

const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(!pathname.startsWith('/QPJB/')){res.writeHead(404);res.end();return}
 let file=path.resolve(root,pathname.slice('/QPJB/'.length));
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
 try{
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});
  if(file===path.join(root,v55File)){res.end(v55Bytes);return;}
  // Test-only observation of the exact selected card, inside the private runtime scope.
  if(path.basename(file)==='quizz.html' && new URL(req.url,'http://localhost').searchParams.get('test-observe')==='1'){
   const html=fs.readFileSync(file,'utf8');
   const marker='function render(){\n const x=deck[position];stats();';
   if(!html.includes(marker))throw Error('Missing quiz observation point');
   const catalogMarker='const FREE_EXERCISES=freeCatalogue.cards;';
   if(!html.includes(catalogMarker))throw Error('Missing free catalogue observation point');
   res.end(html.replace(catalogMarker,catalogMarker+'\n window.__qpjbTestCatalog={count:FREE_EXERCISES.length,base:DATA.exercises.length,ids:FREE_EXERCISES.map(q=>q.id),added:QPJBFixeQuizLibre.additions,aliases:QPJBFixeQuizLibre.aliases,blocked:QPJBFixeQuizLibre.blocked,representatives:QPJBFixeQuizLibre.representatives}; window.__qpjbTestPool=()=>themePool().map(q=>q.id);').replace(marker,marker+'\n window.__qpjbTestCurrent=x?JSON.parse(JSON.stringify(x)):null;'));
   return;
  }
  fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(404);res.end()}
});
(async()=>{
 await new Promise(resolve=>server.listen(8766,'127.0.0.1',resolve));
 const engine=process.env.PW_BROWSER||'chromium';
 assert.ok(['chromium','webkit'].includes(engine));
 const browser=await ({chromium,webkit})[engine].launch({headless:true,...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{}),args:engine==='chromium'?['--no-sandbox']:[]});
 const errors=[];
 try{
  const context=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR',reducedMotion:'reduce'});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  // Exercices mobiles : composer les enchères avec les touches dédiées.
  const tapBid=async(bid)=>{
    const input=page.locator('#free-answer');
    await input.click();
    await page.locator('#bid-keypad.is-open').waitFor({state:'visible',timeout:2500});
    assert.equal(await page.locator('#bid-keypad').isVisible(),true,'Clavier bridge ouvert sur iPhone');
    const m=String(bid).match(/^([1-7])(SA|[♣♦♥♠])$/);
    const keys=m?[m[1],m[2]]:[bid];
    for(const key of keys)await page.locator('#bid-keypad [data-bid-key="'+key+'"]').click();
    assert.equal(await input.inputValue(),bid,'Enchère composée avec les touches bridge');
  };
  // Un changement d'ecran peut etre visible avant la fin de la transition.
  // Attendre l'etat stable avant de demander l'affichage des propositions.
  const revealChoicesAndWait=async(label)=>{
    await page.waitForFunction(()=>document.body.classList.contains('session-mode')
      && !document.querySelector('#qpjb-quiz-local-fade')?.classList.contains('fade-in')
      && !!document.querySelector('#show-choices'),
      null,{timeout:15000});
    await page.locator('#show-choices').waitFor({state:'visible',timeout:10000});
    await page.locator('#show-choices').click();
    try{
      await page.waitForFunction(()=>document.querySelectorAll('#answers button').length===4,
        null,{timeout:12000});
    }catch(error){
      const diagnostic=await page.evaluate(()=>({
        mode:document.body.className,
        selection:document.querySelector('#selection-mode')?.value,
        buttonVisible:!!document.querySelector('#show-choices'),
        answerButtons:document.querySelectorAll('#answers button').length,
        overlay:document.querySelector('#qpjb-quiz-local-fade')?.className
      }));
      console.error('QUIZZ_CHOICES_DIAGNOSTIC',label,JSON.stringify(diagnostic));
      throw error;
    }
  };
  const setInvalidRawBid=async(value)=>{
    // Sécurité : simuler une entrée invalide, que le clavier dédié ne peut produire.
    await page.locator('#free-answer').evaluate((input,value)=>{
      input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
    },value);
  };

  await page.goto('http://127.0.0.1:8766/QPJB/quizz.html?legacy=1&test-observe=1',{waitUntil:'domcontentloaded'});
  // Reprise de progression après la correction du seuil Stayman : archiver le passé,
  // réinitialiser uniquement la question rectifiée et éviter les migrations répétées.
  await page.evaluate(()=>{
    localStorage.setItem('qpjb-sef-entrainement-01',JSON.stringify({
      'SEF-V49-016':{seen:true,ok:true,lastResult:'correct',assisted:false,attempts:2,correct:2,
        history:[{at:'2026-10-31T11:00:00Z',result:'correct',choice:'2♣',mode:'qcm'}],streak:2},
      ...Object.fromEntries(['SEF-V4-097-1','SEF-V4-103-1','SEF-V44-067','SEF-V44-068','SEF-V421-004','SEF-V410-025','SEF-V418-005','SEF-V420-009','SEF-V44-060','SEF-V416-012','SEF-V416-013','SEF-C-005','SEF-001-1']
        .map(id=>[id,{seen:true,ok:true,lastResult:'correct',assisted:false,attempts:1,correct:1,
          history:[{at:'2026-10-31T10:00:00Z',result:'correct',choice:'2♣',mode:'qcm'}],streak:1}])),
      ...Object.fromEntries([['SEF-047-1','1SA'],['SEF-N112-2','1SA'],['SEF-N113-1','1SA'],['SEF-V49-005','1♦']]
        .map(([id,choice])=>[id,{seen:true,ok:true,lastResult:'correct',assisted:false,attempts:1,correct:1,
          history:[{at:'2026-11-04T10:00:00Z',result:'correct',choice,mode:'qcm'}],streak:1}]))
    }));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  const migrated=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))['SEF-V49-016']);
  assert.equal(migrated.seen,false,'The corrected Stayman exercise is available again');
  assert.equal(migrated.lastResult,null,'An outdated success is no longer counted as mastered');
  assert.equal(migrated.archivedPreRevision?.history?.[0]?.choice,'2♣','Earlier answers are archived, not lost');
  const newRules=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22')));
  for(const id of ['SEF-V4-097-1','SEF-V4-103-1','SEF-V44-067','SEF-V44-068','SEF-V421-004','SEF-V410-025','SEF-V418-005','SEF-V420-009']){
    assert.equal(newRules[id].seen,false,'Revised SEF exercise is available for reattempt: '+id);
    assert.equal(newRules[id].lastResult,null,'Old assessment no longer counts: '+id);
    assert.equal(newRules[id].archivedPreRevision?.history.length,1,'Prior SEF history archived: '+id);
  }
  for(const id of ['SEF-V410-025','SEF-V418-005','SEF-V420-009']){
    assert.equal(newRules[id].archivedPreRevision?.lastResult,'correct','Old Spoutnik mastery kept in archive: '+id);
    // SEF-V420-009 received a second material revision in AUDIT3000.
    // The other Spoutnik cases must still retain their historical revision tags.
    const expectedPrefix=id==='SEF-V420-009'?'audit3000-':'sef24-spoutnik-';
    assert.equal(newRules[id].pedagogicalRevision.startsWith(expectedPrefix),true,'Current SEF revision tag: '+id);
  }
  // V4.88 : quatre bonnes réponses corrigées, sans perdre la trace des anciens essais.
  const revisedV488=['SEF-V44-060','SEF-V416-012','SEF-V416-013','SEF-C-005'];
  for(const id of revisedV488){
    assert.equal(newRules[id].seen,false,'V4.88 corrected exercise must be studied again: '+id);
    assert.equal(newRules[id].ok,false,'V4.88 previous mastery cleared: '+id);
    assert.equal(newRules[id].lastResult,null,'V4.88 old result no longer counted: '+id);
    assert.equal(newRules[id].archivedPreRevision?.history?.length,1,'V4.88 past answer archived: '+id);
    assert.equal(newRules[id].archivedPreRevision?.ok,true,'V4.88 former success retained historically: '+id);
    assert.match(newRules[id].pedagogicalRevision,/^sef-2026-11-05-v488-/,'V4.88 revision marker: '+id);
  }
  // Les trois réponses rectifiées depuis V4.87 et SEF-V49-005 (V4.106).
  const correctedAfterWalsh=[['SEF-047-1','1SA'],['SEF-N112-2','1SA'],['SEF-N113-1','1SA'],['SEF-V49-005','1♦']];
  for(const [id,oldChoice] of correctedAfterWalsh){
    assert.equal(newRules[id].seen,false,'Corrected bidding exercise must become available again: '+id);
    assert.equal(newRules[id].ok,false,'Outdated success must no longer count: '+id);
    assert.equal(newRules[id].lastResult,null,'Outdated result cleared: '+id);
    assert.equal(newRules[id].archivedPreRevision?.history?.[0]?.choice,oldChoice,
      'Historical choice is archived, not deleted: '+id);
    assert.equal(newRules[id].archivedPreRevision?.ok,true,'Former mastery kept historically: '+id);
    assert.ok(newRules[id].pedagogicalRevision?.startsWith('sef-2026-11-05-'),
      'Version tag is recorded: '+id);
  }
  assert.equal(newRules['SEF-001-1'].ok,true,'Unchanged exercise progress must remain mastered');
  await page.reload({waitUntil:'domcontentloaded'});
  const migratedAgain=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))['SEF-V49-016']);
  assert.ok(migratedAgain.archivedPreRevision&&!migratedAgain.archivedPreRevision.archivedPreRevision,
    'Migration happens once rather than recursively archiving itself');
  const newRulesAgain=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22')));
  assert.ok(!newRulesAgain['SEF-V44-067'].archivedPreRevision.archivedPreRevision,
    'Drury migration also runs only once');
  assert.ok(!newRulesAgain['SEF-V410-025'].archivedPreRevision.archivedPreRevision,
    'Spoutnik migration runs only once');
  assert.deepEqual(newRulesAgain['SEF-V420-009'],newRules['SEF-V420-009'],
    'AUDIT3000 Spoutnik revision is idempotent and preserves its archive');
  for(const id of revisedV488){
    assert.ok(newRulesAgain[id].archivedPreRevision&&!newRulesAgain[id].archivedPreRevision.archivedPreRevision,
      'V4.88 migration must happen only once: '+id);
  }
  for(const [id] of correctedAfterWalsh){
    assert.ok(newRulesAgain[id].archivedPreRevision&&!newRulesAgain[id].archivedPreRevision.archivedPreRevision,
      'Corrected response migration is applied exactly once: '+id);
  }
  await page.evaluate(()=>localStorage.removeItem('qpjb-sef-entrainement-v22'));
  await page.reload({waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('.stage').count(),0,'Requested removal of the introductory panel (#365)');
   assert.ok(!(await page.locator('main').innerText()).includes('accord de paire'),'No pair settings are advertised');
  assert.equal(await page.locator('#selection-mode option').count(),5);
  assert.equal(await page.locator('#topic option').count(),23);
  const dimensions=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
  assert.ok(dimensions.width<=dimensions.viewport+2,'No horizontal overflow on iPhone: '+JSON.stringify(dimensions));
  // A known convention case must retain its decision-relevant note.
  await page.locator('#selection-mode').selectOption('all');
  await page.locator('#topic').selectOption('roudi');
  // Après le recalibrage, les cas de Roudi à inférences multiples sont au niveau 4.
  await page.locator('#difficulty').selectOption('4');
  await page.locator('#mode').selectOption('0');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  // V17+ deliberately hides standard convention definitions before answering.
  // Ensure the maximum-fit case is still in the pool and its auction is visible,
  // but no redundant answer hint is displayed before the learner answers.
  const maxCase=await page.evaluate(()=>QPJBPilotV17.getCard('SEF-V44-065'));
  assert.equal(maxCase.theme,'roudi');assert.equal(maxCase.difficulty,4);
  assert(maxCase.auction.some(a=>/fit, maximum/i.test(a)));
  const totalRoudi=Number(await page.locator('#total').textContent());
  assert.ok(totalRoudi>=5,'Roudi level-four pool exists after recalibration');
  let seenMaxAuction=false;
  for(let i=0;i<totalRoudi;i++){
   const notes=(await page.locator('#body .context-note').allTextContents()).join(' ');
   assert(!notes.includes('fit, maximum'),'Standard Roudi meaning is not disclosed before answering');
   const auction=await page.locator('#body .auc').textContent();
   if(auction.includes('2♠')&&auction.includes('2♣'))seenMaxAuction=true;
   await page.locator('#pass').click();
  }
  assert(seenMaxAuction,'Roudi maximum-response auction remains visible');
  await page.locator('#done-home').click();
  await page.locator('#topic').selectOption('ouv');
  await page.locator('#difficulty').selectOption('1');
  await page.locator('#mode').selectOption('10');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  assert.equal(await page.locator('#body .hand .suit').count(),4,'Hand displays four suits');
  assert.equal(await page.locator('#answers button').count(),0,'No propositions before choosing to display them');
  assert.equal(await page.locator('#free-answer').count(),1,'A free-response field comes first');
  assert.equal(await page.locator('#free-answer').getAttribute('readonly'),'','No native AZERTY on touch iPhone');
  const fontSize=await page.locator('#body .hand .suit').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  assert.ok(fontSize>=19,'Readable hand cards on iPhone: '+fontSize);
  await page.locator('#free-answer').click();
  await page.locator('#bid-keypad.is-open').waitFor({state:'visible',timeout:2500});
   assert.equal(await page.locator('#bid-keypad').isVisible(),true,'Bridge keypad opens on tap');
  assert.equal(await page.locator('#bid-keypad [data-bid-key]').count(),16,'All bridge keys present');
  await page.locator('#bid-keypad [data-bid-key="2"]').click();
  await page.locator('#bid-keypad [data-bid-key="♠"]').click();
  assert.equal(await page.locator('#free-answer').inputValue(),'2♠','Compose a contract');
  await page.locator('#bid-keypad [data-bid-key="⌫"]').click();
  assert.equal(await page.locator('#free-answer').inputValue(),'2','Backspace removes denomination');
  await page.locator('#bid-keypad [data-bid-key="Passe"]').click();
  assert.equal(await page.locator('#free-answer').inputValue(),'Passe','Compose Passe');
  await page.locator('#bid-keypad [data-bid-key="⌫"]').click();
  assert.equal(await page.locator('#free-answer').inputValue(),'','Backspace clears call');
  // Régression iPhone : le repli du clavier ne doit pas déclencher de défilement programmatique brutal.
  await page.evaluate(()=>{
    window.__keypadScrollCalls=[];
    const originalBy=window.scrollBy.bind(window);
    const originalTo=window.scrollTo.bind(window);
    window.scrollBy=function(...args){window.__keypadScrollCalls.push({method:'by',args});return originalBy(...args)};
    window.scrollTo=function(...args){window.__keypadScrollCalls.push({method:'to',args});return originalTo(...args)};
  });
  await page.locator('#bid-key-toggle').click();
  await page.locator('#bid-keypad').waitFor({state:'hidden',timeout:2500});
  const keypadScrollCalls=await page.evaluate(()=>window.__keypadScrollCalls);
  assert.deepEqual(keypadScrollCalls,[],'Closing bridge keypad must not force a programmatic scroll');
   assert.equal(await page.locator('#bid-keypad').isVisible(),false,'Close the bridge keypad');
  assert.equal(await page.locator('#show-choices').count(),1,'The learner may request four choices');
  assert.equal(await page.locator('.feedback').count(),0,'No answer is revealed in advance');
  assert.equal(await page.locator('#next').isDisabled(),true,'Next is blocked until answered');
  assert.equal(await page.locator('#done').textContent(),'0','A viewed card is not a completed card');
  await revealChoicesAndWait('QCM disponible après transition');
  assert.equal(await page.locator('#answers button').count(),4,'All four choices appear on request');
  const initialOrder=(await page.locator('#answers button').allTextContents()).map(x=>x.trim());
  const orderScore=v=>{
    const special={Passe:0,Contre:1,Surcontre:2};
    if(Object.prototype.hasOwnProperty.call(special,v))return special[v];
    const m=v.match(/^([1-7])(♣|♦|♥|♠|SA)$/);
    return m?10+(Number(m[1])-1)*5+['♣','♦','♥','♠','SA'].indexOf(m[2]):1000;
  };
  assert.deepEqual(initialOrder,initialOrder.slice().sort((a,b)=>orderScore(a)-orderScore(b)),
    'Choices sorted by bid cost like Training');
  // Upgrade 11 : le corrigé ne doit pas provoquer de retour brutal vers le haut.
  await page.evaluate(()=>{
    window.__quizScrollCalls=[];
    const original=window.scrollBy.bind(window);
    window.scrollBy=function(options){
      window.__quizScrollCalls.push({top:options?.top||0,behavior:options?.behavior});
      return original(options);
    };
  });
  await page.locator('#answers button').first().click();
  await page.locator('.feedback').waitFor({state:'visible',timeout:2500});
  await page.waitForTimeout(180);
  const scrollCalls=await page.evaluate(()=>window.__quizScrollCalls);
  assert.ok(scrollCalls.every(call=>call.top>=0),'Feedback must never scroll upward: '+JSON.stringify(scrollCalls));
  const feedbackPosition=await page.locator('.feedback').evaluate(el=>el.getBoundingClientRect().top);
  assert.ok(feedbackPosition<=await page.evaluate(()=>window.innerHeight+3),
    'Feedback start must be visible after assisted answer: '+feedbackPosition);
  assert.equal(await page.locator('#done').textContent(),'1','Answered card counts as completed');
  assert.equal(await page.locator('#next').isEnabled(),true,'Next becomes available');
  const before=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22')||'{}')).reduce((s,x)=>s+(x.history?.length||0),0));
  await page.locator('#next').click();
  assert.equal(await page.locator('#next').isDisabled(),true,'New card needs its own response');
  await page.locator('#previous').click();
  assert.deepEqual(await page.locator('#answers button').allTextContents(),initialOrder,'Choices are stable when returning');
  assert.equal(await page.locator('.feedback').count(),1,'Previous answer is preserved');
  await page.locator('#next').click();
  const after=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22')||'{}')).reduce((s,x)=>s+(x.history?.length||0),0));
  assert.equal(after,before,'Navigating backward does not add an attempt');
  await page.locator('#pass').click();
  assert.equal(await page.locator('#done').textContent(),'2','Skipped question counts as processed');
  assert.equal(await page.locator('#progressbar').evaluate(el=>el.style.width),'20%','Progress follows processed questions');
  for(let i=2;i<10;i++)await page.locator('#pass').click();
  assert.ok((await page.locator('#body').textContent()).includes('Fin de la séance'),'Session ends after ten treated questions');
  const summaryCounts=await page.locator('.session-summary-stats').evaluate(el=>
    Object.fromEntries([...el.querySelectorAll('div')].map(row=>[
      row.querySelector('dt')?.textContent.trim(),
      row.querySelector('dd')?.textContent.trim()
    ]))
  );
  assert.equal(summaryCounts['Questions passées'],'9',
    'Le bilan doit distinguer les neuf questions passées');
  const summaryTotals=['Réussis sans propositions','Réussis avec propositions',
    'Erreurs définitives','Questions passées'];
  assert.ok(summaryTotals.every(label=>/^\d+$/.test(summaryCounts[label]||'')),
    'Chaque catégorie du bilan doit comporter un compteur entier');
  assert.equal(summaryTotals.reduce((sum,label)=>sum+Number(summaryCounts[label]),0),10,
    'Les quatre catégories sont disjointes et couvrent les dix réponses');
  assert.ok(Number(summaryCounts['Erreurs définitives'])<=1,
    'Seule la première réponse peut avoir été évaluée ; les neuf autres sont passées');
  await page.locator('#done-home').click();
  await page.locator('#selection-mode').selectOption('review');
  await page.locator('#mode').selectOption('0');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  assert.ok(Number(await page.locator('#total').textContent())>=9,'Skipped questions appear in review mode');
  // New users start their smart session at the easiest level.
  await page.locator('#back-home').click();
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  assert.ok((await page.locator('#level-name').textContent()).includes('Niveau 1'),'New learner starts at level one');

  // A successful exercise becomes a revision, but a later error removes that mastery.
  await page.locator('#back-home').click();
  // Important sous WebKit : attendre aussi la fin du fondu avant de préparer
  // les filtres du prochain quiz, sinon une action peut rester différée.
  await page.locator('body:not(.session-mode)').waitFor({state:'attached',timeout:12000});
  await page.waitForFunction(()=>!document.querySelector('#qpjb-quiz-local-fade')?.classList.contains('fade-in'));
  await page.locator('#topic').selectOption('ouv');
  await page.locator('#difficulty').selectOption('1');
  await page.locator('#selection-mode').selectOption('all');
  await page.locator('#mode').selectOption('10');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  const source=await page.evaluate(()=>{const data=JSON.parse(document.querySelector('#training-data').textContent);data.exercises=window.QPJBRevisionsV17.prepare(window.QPJBEditorialS1.prepare(data.exercises,window.QPJBPrerequis),window.QPJBPrerequis.byId);return data;});
  // Identify the exact in-memory exercise selected by this session.
  const chosen=await page.evaluate(()=>window.__qpjbTestCurrent);
  assert.ok(chosen&&chosen.id&&chosen.theme==='ouv','Opening case is identifiable');
  assert.equal((await page.locator('#body .hand .suit .rank').allTextContents()).join('|'),chosen.hand.map(v=>v.join('')).join('|'),'Rendered opening hand matches selected exercise');
  assert.equal(await page.locator('#answers button').count(),0,'Free entry precedes QCM on a fresh question');
  await tapBid(chosen.answer);
  await page.locator('#free-form button[type=submit]').click();
  assert.equal(await page.locator('#answers button').count(),0,'Successful free response never reveals QCM');
  let record=await page.evaluate(id=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],chosen.id);
  assert.equal(record.lastResult,'correct','First successful attempt is retained');
  assert.equal(record.ok,true,'Independent mastery is current after an unassisted success');
  assert.equal(record.assisted,false,'A free correct answer is not assisted');
  await page.locator('#back-home').click();
  // Les réglages restent dans le DOM pendant le fondu : attendre la sortie effective
  // de session avant de modifier les filtres, surtout sur WebKit iPhone.
  await page.locator('body:not(.session-mode)').waitFor({state:'attached',timeout:12000});
  await page.locator('#selection-mode').waitFor({state:'visible',timeout:10000});
  await page.locator('#selection-mode').selectOption('revision');
  await page.locator('#mode').selectOption('0');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  assert.equal(await page.locator('#total').textContent(),'1','Revision proposes the successful exercise');
  assert.equal(await page.locator('#answers button').count(),0,'Revisions also start without choices');
  await revealChoicesAndWait('QCM disponible après transition');
  // Le clic lance un fondu asynchrone : attendre les quatre propositions avant
  // de calculer l'index (sinon -1 pointe vers .last() sur une liste vide).
  await page.locator('#answers button').first().waitFor({state:'visible',timeout:12000});
  await page.waitForFunction(()=>document.querySelectorAll('#answers button').length===4);
  const revisionChoices=(await page.locator('#answers button').allTextContents()).map(s=>s.trim());
  const wrongIndex=revisionChoices.findIndex(s=>s!==chosen.answer);
  assert.ok(wrongIndex>=0,'Revision QCM must offer at least one incorrect choice');
  await page.locator('#answers button').nth(wrongIndex).click();
  record=await page.evaluate(id=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],chosen.id);
  assert.equal(record.lastResult,'wrong','Later mistake updates last result');
  assert.equal(record.ok,false,'Incorrect new attempt cancels current mastery');
  assert.equal(record.attempts,2,'Exactly two attempts were recorded');
  assert.equal(record.correct,1,'Previous correct answer is still remembered');
  assert.equal(record.wrong,1,'New error is counted');
  await page.locator('#back-home').click();
  await page.locator('#selection-mode').waitFor({state:'visible',timeout:10000});
  await page.locator('#selection-mode').selectOption('review');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  assert.equal(await page.locator('#total').textContent(),'1','The failed revision is eligible for review');

  // Les corrigés justifient uniquement la bonne enchère, sans comparaisons.
  const dataC01=JSON.parse(await page.locator('#training-data').textContent());
  assert.ok(dataC01.exercises.length>=993,'All exercises are available');
  assert.ok(dataC01.exercises.every(x=>!x.whyNot&&!x.takeaway),'No obsolete comparative explanations');
  await revealChoicesAndWait('QCM disponible après transition');
  await page.locator('#answers button').first().click();
  assert.equal(await page.locator('.feedback').count(),1,'Correct-answer feedback is visible');
  assert.equal(await page.locator('.feedback-contrast').count(),0,'No comparative feedback');
  assert.equal(await page.locator('.feedback-lesson').count(),0,'No additional takeaway');

  // Audit C02 : la couleur d'atout est indispensable au comptage des cinq clés.
  // Vérifier son rendu et la réponse au Blackwood dans la version iPhone.
  await page.locator('#back-home').click();
  await page.locator('#selection-mode').waitFor({state:'visible',timeout:10000});
  await page.locator('#selection-mode').selectOption('all');
  await page.locator('#topic').selectOption('chelem');
  await page.locator('#difficulty').selectOption('4');
  await page.locator('#mode').selectOption('0');
  await page.locator('#new').click();
  // Attendre le montage de la séance, pas seulement le clic pendant le fondu.
  await page.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
  const blackwoodData=JSON.parse(await page.locator('#training-data').textContent());
  const desired=blackwoodData.exercises.find(x=>x.id==='SEF-C2-009');
  assert.ok(desired,'Blackwood coeur C02 example is present');
  assert.equal(desired.answer,'5♥','Two keys without queen must answer 5♥ under agreed RKCB');
  let validatedBlackwood=false;
  const chelemCount=Number(await page.locator('#total').textContent());
  for(let i=0;i<chelemCount;i++){
   const handShown=(await page.locator('#body .hand .suit .rank').allTextContents()).join('|');
   if(handShown===desired.hand.map(x=>x.join('')).join('|')){
    const contextText=await page.locator('#body .context-note').textContent();
    assert.ok(contextText.includes('Atout Cœur agréé'),
      'The agreed trump suit is visible before choosing a Blackwood reply');
    assert.equal(await page.locator('#answers button').count(),0,'Blackwood opens without candidate answers');
    await revealChoicesAndWait('QCM disponible après transition');
    const options=(await page.locator('#answers button').allTextContents()).map(x=>x.trim());
    await page.locator('#answers button').nth(options.indexOf('5♥')).click();
    assert.ok((await page.locator('#body .feedback').textContent()).includes('Bonne réponse'),
      'The agreed two-key response is accepted');
    assert.equal(await page.locator('.feedback-contrast').count(),0,'No RKCB comparative feedback');
    validatedBlackwood=true;break;
   }
   await page.locator('#pass').click();
  }
  assert.ok(validatedBlackwood,'C02 agreed-trump Blackwood is testable on an iPhone-sized screen');



  // Nouvelle mécanique : une réponse erronée libre affiche les quatre pièges,
  // sans révéler la bonne réponse, et ne donne pas la maîtrise autonome.
  // WebKit peut encore traiter un fondu du dernier « Passer » de la séance
  // précédente. Ne pas enchaîner retour aux paramètres et nouvelle séance
  // avant que le corps de page ET le fondu soient revenus au repos.
  await page.locator('#back-home').click();
  await page.waitForFunction(()=>!document.body.classList.contains('session-mode')
    && !document.querySelector('#qpjb-quiz-local-fade')?.classList.contains('fade-in'),
    null,{timeout:20000});
  await page.waitForTimeout(550);
  await page.locator('#topic').selectOption('ouv');
  await page.locator('#difficulty').selectOption('1');
  await page.locator('#mode').selectOption('10');
  await page.locator('#selection-mode').selectOption('all');
  await page.locator('#new').click();
  // Attendre le montage et conserver des diagnostics exploitables en cas de régression.
  try{await page.locator('body.session-mode').waitFor({state:'visible',timeout:15000});}
  catch(error){
    const info=await page.evaluate(()=>({body:document.body.className,topic:document.getElementById('topic')?.value,difficulty:document.getElementById('difficulty')?.value,mode:document.getElementById('mode')?.value,selection:document.getElementById('selection-mode')?.value,fade:document.getElementById('qpjb-quiz-local-fade')?.className}));
    console.error('QUIZZ_WEBKIT_TRANSITION_DIAGNOSTIC',JSON.stringify(info));
    throw error;
  }
  const observeOpening=async()=>{
    await page.waitForFunction(()=>{
      const x=window.__qpjbTestCurrent;
      return document.body.classList.contains('session-mode')
        && !document.querySelector('#qpjb-quiz-local-fade')?.classList.contains('fade-in')
        && x?.theme==='ouv' && x.auction.length===0
        && Array.from(document.querySelectorAll('#body .hand .suit .rank'),el=>el.textContent).join('|')===x.hand.map(s=>s.join('')).join('|');
    },null,{timeout:15000});
    const x=await page.evaluate(()=>window.__qpjbTestCurrent);
    assert.ok(x?.id&&x.theme==='ouv'&&x.auction.length===0,'Opening question is identifiable');
    assert.ok(source.exercises.some(e=>e.id===x.id),'Selected opening exists in prepared catalog');
    assert.equal((await page.locator('#body .hand .suit .rank').allTextContents()).join('|'),x.hand.map(s=>s.join('')).join('|'),'Rendered opening hand matches selected exercise');
    return x;
  };
  const case2=await observeOpening();
  assert.equal(await page.locator('#answers button').count(),0);
  await setInvalidRawBid('2ZZ');
  await page.locator('#free-form button[type=submit]').click();
  assert.equal(await page.locator('#answers button').count(),0,'Malformed bid does not trigger suggestions');
  assert.equal(await page.locator('#done').textContent(),'0','Malformed bid is not graded');
  assert.ok(await page.locator('.free-entry-error').count(),'Invalid input has accessible feedback');
  const wrong=case2.choices.find(c=>c!==case2.answer);
  await tapBid(wrong);
  await page.locator('#free-form button[type=submit]').click();
  assert.equal(await page.locator('#answers button').count(),4,'Incorrect free bid reveals four choices');
  assert.equal(await page.locator('.feedback').count(),0,'The solution is not disclosed before choosing from the four');
  assert.equal(await page.locator('#done').textContent(),'0','A wrong free guess is not a completed graded question');
  const fourOptions=(await page.locator('#answers button').allTextContents()).map(s=>s.trim());
  assert.ok(fourOptions.includes(case2.answer),'Correct bid is among plausible suggestions');
  await page.locator('#answers button').nth(fourOptions.indexOf(case2.answer)).click();
  let assistedRecord=await page.evaluate(id=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],case2.id);
  assert.equal(assistedRecord.lastResult,'correct','Correct assisted answer is tracked');
  assert.equal(assistedRecord.assisted,true,'Four-choice success is assisted');
  assert.equal(assistedRecord.ok,false,'Assisted success is not considered independent mastery');
  assert.equal(assistedRecord.history.at(-1).firstGuess,wrong,'First free bid is retained in history');
  assert.ok((await page.locator('.feedback').textContent()).includes('À retravailler'),'Assisted questions are earmarked for review');
  await page.locator('#next').click();
  assert.equal(await page.locator('#answers button').count(),0,'Each new card again hides the four options');
  await revealChoicesAndWait('QCM disponible après transition');
  assert.equal(await page.locator('#answers button').count(),4,'Choices may be requested without a failed bid');
  assert.equal(await page.locator('.feedback').count(),0,'Requesting choices does not reveal the correct option');
  const directOptions=(await page.locator('#answers button').allTextContents()).map(s=>s.trim());
  const case3=await observeOpening();
  assert.notEqual(case3.id,case2.id,'Second independent opening question differs from the first');
  await page.locator('#answers button').nth(directOptions.indexOf(case3.answer)).click();
  const directRecord=await page.evaluate(id=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],case3.id);
  assert.equal(directRecord.assisted,true,'Direct choice mode also records assistance');
  assert.equal(directRecord.ok,false,'Direct assisted answers remain reviewable');


  // Vérifier l'intégration dans QPJB : pas de navigation vers quizz.html,
  // même iframe après retour, état de l'exercice et quatre choix conservés.
  const integratedContext=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR'});
  try{
    const app=await integratedContext.newPage();
    await app.goto('http://127.0.0.1:8766/QPJB/',{waitUntil:'domcontentloaded'});
    await app.addStyleTag({content:'#splash{opacity:0!important;visibility:hidden!important;pointer-events:none!important}'});
    await app.locator('.training-button-quizz').click();
    await app.waitForFunction(()=>document.getElementById('vquizz').style.display==='block',null,{timeout:12000});
    const embedded=app.frameLocator('#quizz-frame');
    await embedded.locator('#qpjb-v55-free-return').waitFor({state:'visible',timeout:20000});
    assert.ok(app.frames().some(f=>new URL(f.url()).pathname.endsWith('/quizz-parcours-fixe-preview.html')),'Home opens V55 directly');
    await embedded.locator('#qpjb-v55-free-return').click();
    await embedded.locator('#new').waitFor({state:'visible',timeout:12000});
    // #new existe dans le HTML avant la fin du chargement et de l'initialisation de l'iframe.
    // Attendre le signal prêt et la classe intégrée avant d'évaluer les règles CSS.
    await embedded.locator('html.quizz-embedded').waitFor({state:'attached',timeout:12000});
    await app.waitForFunction(()=>document.getElementById('quizz-loading').hidden===true,null,{timeout:12000});
    assert.equal(new URL(app.url()).pathname,'/QPJB/','The Quizz opens inside the parent app URL');
    assert.equal(await app.locator('#main-header').isVisible(),true,'Quizz settings share the normal QPJB header');
    assert.equal(await embedded.locator('.app-top').isVisible(),false,'No duplicate header in embedded Quizz');
    assert.equal(await embedded.locator('html.quizz-parent-scroll').count(),0,'Mobile retains its native internal scroll');
    await app.evaluate(()=>{
      document.getElementById('quizz-frame').dataset.persistenceProbe='same-iframe';
      window.__quizzInternalFadeSeen=false;
      const layer=document.getElementById('fade-overlay');
      new MutationObserver(()=>{
        if(layer.classList.contains('fade-in'))window.__quizzInternalFadeSeen=true;
      }).observe(layer,{attributes:true,attributeFilter:['class']});
    });
    await embedded.locator('#new').click();
    await embedded.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
    await app.waitForFunction(()=>document.getElementById('main-header').style.display==='none',null,{timeout:12000});
    assert.equal(await app.evaluate(()=>window.__quizzInternalFadeSeen),true,'Quizz page transitions reuse the QPJB fade overlay');
    await embedded.locator('#show-choices').click();
    assert.equal(await embedded.locator('#answers button').count(),4,'Embedded Quizz keeps four choices on demand');
    await embedded.locator('#qpjb-quiz-return').click();
    await app.waitForFunction(()=>document.getElementById('vquizz').style.display==='none',null,{timeout:12000});
    assert.equal(new URL(app.url()).pathname,'/QPJB/','Back returns to the app without a document navigation');
    await app.locator('.training-button-quizz').click();
    await app.waitForFunction(()=>document.getElementById('vquizz').style.display==='block',null,{timeout:12000});
    assert.equal(await app.locator('#quizz-frame').getAttribute('data-persistence-probe'),'same-iframe','The iframe DOM is reused rather than reloaded');
    assert.equal(await embedded.locator('body.session-mode').count(),1,'An ongoing Quizz session survives returning to the app');
    assert.equal(await embedded.locator('#answers button').count(),4,'Previously revealed proposals remain visible');
    // Les boutons Retour/Avancer du navigateur ne doivent pas recharger la page non plus.
    await app.evaluate(()=>history.back());
    await app.waitForFunction(()=>document.getElementById('vquizz').style.display==='none',null,{timeout:12000});
    await app.evaluate(()=>history.forward());
    await app.waitForFunction(()=>document.getElementById('vquizz').style.display==='block',null,{timeout:12000});
    assert.equal(await app.locator('#quizz-frame').getAttribute('data-persistence-probe'),'same-iframe','Browser history restores the same Quizz document');
    assert.equal(await embedded.locator('#answers button').count(),4,'Browser history preserves the active question');
    await embedded.locator('#back-home').click();
    await embedded.locator('body:not(.session-mode)').waitFor({state:'visible',timeout:12000});
    await app.waitForFunction(()=>document.getElementById('main-header').style.display!=='none',null,{timeout:12000});
    assert.equal(await embedded.locator('#new').isVisible(),true,'The settings screen reappears without reload');
    await embedded.locator('#qpjb-quiz-return').click();
    await app.waitForFunction(()=>document.getElementById('vquizz').style.display==='none',null,{timeout:12000});
    await app.close();
  }finally{await integratedContext.close()}

  // PC : vraie molette au-dessus de l'iframe, pas un scrollTo de substitution.
  // La page des paramètres est suffisamment haute à 600px pour vérifier les deux sens.
  const desktopContext=await browser.newContext({viewport:{width:1280,height:600},
    locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
    const app=await desktopContext.newPage();
    app.on('pageerror',e=>errors.push(e.message));
    await app.goto('http://127.0.0.1:8766/QPJB/',{waitUntil:'domcontentloaded'});
    await app.addStyleTag({content:'#splash{opacity:0!important;visibility:hidden!important;pointer-events:none!important}'});
    await app.locator('.training-button-quizz').click();
    const embedded=app.frameLocator('#quizz-frame');
    await embedded.locator('#qpjb-v55-free-return').waitFor({state:'visible',timeout:20000});
    await embedded.locator('#qpjb-v55-free-return').click();
    await embedded.locator('html.quizz-parent-scroll').waitFor({state:'attached'});
    await app.waitForFunction(()=>{
      const f=document.getElementById('quizz-frame'),d=f.contentDocument;
      return document.getElementById('quizz-loading').hidden&&
        d?.documentElement.scrollHeight<=f.clientHeight+2&&
        document.documentElement.scrollHeight>innerHeight+250;
    });
    const child=app.frames().find(f=>f.url().includes('/quizz.html'));
    assert.ok(child);
    await app.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await app.mouse.move(640,350);
    await app.mouse.wheel(0,240);
    await app.waitForFunction(()=>scrollY>100);
    assert.equal(await child.evaluate(()=>scrollY),0,'PC: the iframe does not scroll independently');
    await app.mouse.wheel(0,-240);
    await app.waitForFunction(()=>scrollY<20);
    assert.equal(await child.evaluate(()=>scrollY),0);
    await embedded.locator('#qpjb-fixed-start').waitFor({state:'visible'});
    await embedded.locator('a[href*="legacy=1"]').click();
    await embedded.locator('#parcours-start').waitFor({state:'visible'});
    const settingsHeight=await app.locator('#quizz-frame').evaluate(el=>el.clientHeight);
    await embedded.locator('#parcours-start').click();
    await embedded.locator('body.parcours-session').waitFor({state:'visible'});
    try{await app.waitForFunction(old=>{
      const f=document.getElementById('quizz-frame'),shell=f.contentDocument.querySelector('.app-shell');
      return Math.abs(f.clientHeight-Math.max(innerHeight,Math.ceil(shell.getBoundingClientRect().bottom)+2))<=4;
    },settingsHeight);}catch(e){console.log('IFRAME_DIAGNOSTIC',JSON.stringify(await app.evaluate(old=>{const f=document.getElementById('quizz-frame'),d=f.contentDocument,shell=d.querySelector('.app-shell');return {old,height:f.clientHeight,viewport:innerHeight,shellBottom:shell.getBoundingClientRect().bottom,documentHeight:d.documentElement.scrollHeight,bodyHeight:d.body.scrollHeight,url:f.src,parentScroll:scrollY,childScroll:f.contentWindow.scrollY}},settingsHeight)));throw e;}
    await embedded.locator('#show-choices').click();
    await embedded.locator('#answers button').first().click();
    await embedded.locator('#answer-feedback').waitFor({state:'visible'});
    await app.waitForFunction(()=>document.documentElement.scrollHeight>innerHeight+80);
    await app.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await app.mouse.move(640,350);
    await app.mouse.wheel(0,180);
    await app.waitForFunction(()=>scrollY>40);
    assert.equal(await child.evaluate(()=>scrollY),0,'PC: scroll through the answered question stays on the parent');
    await app.goto('http://127.0.0.1:8766/QPJB/quizz.html?legacy=1',{waitUntil:'domcontentloaded'});
    await app.locator('#topic').waitFor({state:'attached'});
    assert.equal(await app.locator('html.quizz-parent-scroll').count(),0,'Standalone desktop retains native scroll');
    console.log('QUIZZ EMBEDDED PC WHEEL PASS '+engine);
  }finally{await desktopContext.close()}

  // Animation du clavier Bridge — ouverture, repli et corrigé, avec mouvements autorisés.
  // Les autres parcours de ce fichier restent en reducedMotion='reduce' pour leur stabilité.
  const motionContext=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR',reducedMotion:'no-preference'});
  try{
    const motion=await motionContext.newPage();
    motion.on('pageerror',e=>errors.push(e.message));
    await motion.goto('http://127.0.0.1:8766/QPJB/quizz.html?legacy=1&test-observe=1',{waitUntil:'domcontentloaded'});
    await motion.locator('#topic').selectOption('ouv');
    await motion.locator('#difficulty').selectOption('1');
    await motion.locator('#mode').selectOption('10');
    await motion.locator('#new').click();
    await motion.locator('body.session-mode').waitFor({state:'visible',timeout:12000});
    const motionExercise=await motion.evaluate(()=>window.__qpjbTestCurrent);
    assert.ok(motionExercise&&motionExercise.id&&motionExercise.theme==='ouv','An opening exercise is identifiable for keyboard animation');
    assert.equal((await motion.locator('#body .hand .suit .rank').allTextContents()).join('|'),motionExercise.hand.map(v=>v.join('')).join('|'),'Rendered animation hand matches selected exercise');
    await motion.locator('#free-answer').click();
    await motion.locator('#bid-keypad.is-open').waitFor({state:'visible',timeout:1500});
    // A visible transitioning element is not necessarily at its final height.
    // Wait for the real expanded geometry, not an arbitrary wall-clock sleep.
    const waitForOpenHeight=()=>motion.waitForFunction(()=>{
      const k=document.querySelector('#bid-keypad.is-open');
      return k&&k.getBoundingClientRect().height>170&&
        Math.abs(k.getBoundingClientRect().height-k.scrollHeight)<=4;
    },null,{polling:'raf',timeout:3500});
    await waitForOpenHeight();
    const fullHeight=await motion.locator('#bid-keypad').evaluate(el=>el.getBoundingClientRect().height);
    assert.ok(fullHeight>170,'Bridge keyboard opens to its real content height: '+fullHeight);
    // Recliquer sur le bouton ne doit pas masquer instantanément le clavier.
    await motion.locator('#bid-key-toggle').click();
    assert.equal(await motion.locator('#bid-key-toggle').getAttribute('aria-expanded'),'false','Closing actually requested');
    // Observe an intermediate rendered frame, not an arbitrary wall-clock instant.
    // A jump from full height straight to hidden still fails.
    await motion.waitForFunction(full=>{
      const el=document.getElementById('bid-keypad');
      if(!el||el.hidden)return false;
      const height=el.getBoundingClientRect().height;
      return height>0&&height<full-3;
    },fullHeight,{polling:'raf',timeout:900});
    await motion.locator('#bid-keypad').waitFor({state:'hidden',timeout:1600});
    assert.equal(await motion.locator('#free-form').count(),1,'Closing keyboard keeps the question and free entry');
    assert.equal(await motion.locator('#answers button').count(),0,'Closing keyboard does not reveal proposals');
    // Une validation réussie remplace le formulaire par le corrigé; le repli manuel reste testé séparément.
    await motion.locator('#free-answer').click();
    await motion.locator('#bid-keypad.is-open').waitFor({state:'visible',timeout:1500});
    await waitForOpenHeight();
    const m=String(motionExercise.answer).match(/^([1-7])(SA|[♣♦♥♠])$/);
    const keys=m?[m[1],m[2]]:[motionExercise.answer];
    for(const key of keys)await motion.locator('#bid-keypad [data-bid-key="'+key+'"]').click();
    assert.equal(await motion.locator('#free-answer').inputValue(),motionExercise.answer);
    await motion.evaluate(()=>{window.__foldTrace=[];const start=performance.now();const tick=()=>{const k=document.getElementById('bid-keypad');window.__foldTrace.push({t:performance.now()-start,height:k?.getBoundingClientRect().height,hidden:k?.hidden,feedback:!!document.querySelector('.feedback')});if(performance.now()-start<1800)requestAnimationFrame(tick)};requestAnimationFrame(tick)});
    await motion.locator('#free-form button[type=submit]').click();
    await motion.waitForFunction(()=>{const body=document.getElementById('body');return !!document.querySelector('.feedback')&&(!document.getElementById('bid-keypad'))},{polling:'raf',timeout:2000});
    console.log('FOLD_DIAGNOSTIC',JSON.stringify(await motion.evaluate(()=>window.__foldTrace)));
    await motion.locator('.feedback').waitFor({state:'visible',timeout:2000});
    assert.equal(await motion.locator('#bid-keypad').count(),0,'Keyboard removed when corrected content replaces the form');
    const motionRecord=await motion.evaluate(id=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],motionExercise.id);
    assert.equal(motionRecord.lastResult,'correct','Answer remains recorded after animated folding');
    await motion.close();
  }finally{await motionContext.close()}

  const extensionContext=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR',reducedMotion:'reduce'});
  try{
    const extension=await extensionContext.newPage();extension.on('pageerror',e=>errors.push(e.message));
    const url='http://127.0.0.1:8766/QPJB/quizz.html?legacy=1&test-observe=1';
    await extension.goto(url,{waitUntil:'domcontentloaded'});
    await extension.locator('#new').waitFor();
    const catalogue=await extension.evaluate(()=>window.__qpjbTestCatalog);
    assert.equal(new Set(catalogue.ids).size,catalogue.count);
    assert.equal(catalogue.count,3105,'historical free IDs retained');
    const selectIds=await extension.evaluate(()=>window.__qpjbTestPool());
    assert.equal(selectIds.length,3097,'only distinct free presentations selectable');
    for(const [alias,canonical] of Object.entries(catalogue.representatives)){
      assert(catalogue.ids.includes(alias)&&catalogue.ids.includes(canonical));
      assert(!selectIds.includes(alias)&&selectIds.includes(canonical),'default canonical '+alias);
    }
    assert.equal(catalogue.base,3008,'legacy programme bootstrap unchanged');
    assert(catalogue.added.length>0&&Object.keys(catalogue.aliases).length>0);
    for(const alias of Object.keys(catalogue.aliases))assert(!catalogue.ids.includes(alias)&&catalogue.ids.includes(catalogue.aliases[alias]));
    for(const id of Object.keys(catalogue.blocked))assert(!catalogue.ids.includes(id));
    // Select any added question in the ordinary 'À retravailler' filter. Existing
    // records are separate; an old fixed journal must remain byte-identical.
    const q=catalogue.added.find(q=>q.id.startsWith('QPJB-'));
    const fixedKey='qpjb-preview-v55:qpjb-fixed-interface-v53',oldFixed='{"old-journal-test":true}';
    await extension.evaluate(({q,fixedKey,oldFixed})=>{
      localStorage.setItem('qpjb-sef-entrainement-v22',JSON.stringify({[q.id]:{seen:true,ok:false,lastResult:'wrong',attempts:1}}));
      localStorage.setItem(fixedKey,oldFixed);
    },{q,fixedKey,oldFixed});
    await extension.reload({waitUntil:'domcontentloaded'});
    await extension.locator('#topic').selectOption(q.theme);
    await extension.locator('#difficulty').selectOption(String(q.difficulty));
    await extension.locator('#selection-mode').selectOption('review');
    await extension.locator('#new').click();
    await extension.waitForFunction(()=>window.__qpjbTestCurrent);
    assert.equal(await extension.evaluate(()=>window.__qpjbTestCurrent.id),q.id);
    assert.equal((await extension.locator('#body .hand .suit .rank').allTextContents()).join('|'),q.hand.map(x=>x.join('')).join('|'));
    await extension.locator('#free-answer').click();
    await extension.locator('#bid-keypad.is-open').waitFor();
    const parsed=String(q.answer).match(/^([1-7])(SA|[♣♦♥♠])$/);
    for(const key of parsed?[parsed[1],parsed[2]]:[q.answer])await extension.locator('#bid-keypad [data-bid-key="'+key+'"]').click();
    assert.equal(await extension.locator('#free-answer').inputValue(),q.answer);
    await extension.locator('#free-form button[type=submit]').click();
    await extension.locator('.feedback').waitFor();
    const record=await extension.evaluate(({id,fixedKey})=>({free:JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],fixed:localStorage.getItem(fixedKey)}),{id:q.id,fixedKey});
    assert.equal(record.free.lastResult,'correct');assert.equal(record.free.assisted,false);assert.equal(record.free.attempts,2);assert.equal(record.fixed,oldFixed);
    // Actual Libre selection after restoring two historical records for an equivalent pair.
    const [reviewAlias,reviewCanon]=Object.entries(catalogue.representatives)[0];
    const reviewKey='qpjb-sef-entrainement-v22';
    const oldPair=JSON.stringify({[reviewCanon]:{seen:true,ok:true,lastResult:'correct',attempts:2,last:'2026-12-20T11:00:00Z'},[reviewAlias]:{seen:true,ok:false,lastResult:'wrong',attempts:1,last:'2026-12-21T11:00:00Z'}});
    await extension.evaluate(({reviewKey,oldPair})=>localStorage.setItem(reviewKey,oldPair),{reviewKey,oldPair});
    await extension.reload({waitUntil:'domcontentloaded'});
    await extension.locator('#topic').selectOption('all');
    const reviewPool=await extension.evaluate(()=>window.__qpjbTestPool());
    assert.equal(reviewPool.length,3097);
    assert(reviewPool.includes(reviewAlias)&&!reviewPool.includes(reviewCanon),'newer historical weakness is selectable');
    assert.equal(await extension.evaluate(key=>localStorage.getItem(key),reviewKey),oldPair,'navigation never rewrites historic records');
    console.log('FIXED_FREE_BROWSER_PASS '+selectIds.length+' selectable; '+catalogue.count+' retained IDs; filters, answer, legacy records unchanged');
  }finally{await extensionContext.close()}

  assert.deepEqual(errors,[],'No JavaScript runtime exceptions');
  console.log('Quizz browser: PASS ('+engine+')');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
