#!/usr/bin/env node
'use strict';
// Candidate-only, against the public directory built from the same checkout.
// No network or publication; the worker really serves the cached first Quiz visit.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]||'_public_site'),engine=process.env.PW_BROWSER||'chromium';
assert(['chromium','webkit'].includes(engine));assert(fs.existsSync(path.join(root,'quizz-prerequis.js')),'Module not in public build');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
let networkRequests=0,offline=false;
const server=http.createServer((req,res)=>{
 if(offline){networkRequests++;res.writeHead(503);return res.end('offline')}
 const url=new URL(req.url,'http://localhost'),prefix='/QPJB/';
 if(!url.pathname.startsWith(prefix)){res.writeHead(404);return res.end()}
 let file=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length)));
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 try{
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(404);res.end()}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/QPJB/';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,args:engine==='chromium'?['--no-sandbox']:[]});
 try{
  const context=await browser.newContext(engine==='webkit'?{...devices['iPhone 12'],serviceWorkers:'allow'}:{serviceWorkers:'allow'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Warm solely from the public home: never visit Quiz online before this test.
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{await navigator.serviceWorker.register('/QPJB/service-worker.js');await navigator.serviceWorker.ready});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:35000});
  const warm=await page.evaluate(()=>new Promise(resolve=>{
   const channel=new MessageChannel();channel.port1.onmessage=e=>resolve(e.data);
   navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2]);
  }));
  assert.deepEqual(warm,{type:'QPJB_OFFLINE_READY',ok:true});
  const cached=await page.evaluate(async()=>{
   const keys=(await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>r.url)))).flat();
   return ['/QPJB/quizz-prerequis.js?v=5','/QPJB/quizz-pedagogie-initiation.js?v=1','/QPJB/quizz-pedagogie-intermediaire.js?v=1','/QPJB/quizz-pedagogie-avancee.js?v=1','/QPJB/quizz-session-plan.js?v=2','/QPJB/quizz-parcours.js?v=29','/QPJB/quizz-editorial-s1.js?v=3','/QPJB/quizz-optional-recall-pilot.js?v=1','/QPJB/quizz-optional-recall-ui.js?v=1','/QPJB/quizz-coherence-m3-prerequis.js?v=1','/QPJB/quizz-coherence-m2-ordre.js?v=2','/QPJB/quizz-coherence-m5-study.js?v=1','/QPJB/quizz-coherence-study-ui.js?v=1','/QPJB/quizz-apprentissage-concepts.js?v=1','/QPJB/quizz-diagnostic-erreurs.js?v=1','/QPJB/quizz-remediation.js?v=1','/QPJB/quizz-professeur.js?v=1','/QPJB/qpjb-bridge-ui.css?v=20261113e',...["quizz-durable-m1-adaptation.js","quizz-durable-m1-guard.js","quizz-durable-m2-data.js","quizz-durable-m2-remediation.js","quizz-durable-m3-maitrise.js","quizz-durable-m4-transfert.js","quizz-durable-m5-lecons.js","quizz-durable-integration.js"].map(n=>'/QPJB/'+n+'?v=2')]
    .every(required=>keys.some(x=>new URL(x).pathname+new URL(x).search===required));
  });
  assert(cached,'Prerequisite module or Quiz CSS was not warmed by the service worker');
  // Server is also forced to refuse network, for browsers whose offline
  // emulation is incomplete. Cached worker responses must be sufficient.
  offline=true;await context.setOffline(true);
  await page.goto(url+'quizz.html',{waitUntil:'domcontentloaded'});
  await page.locator('#parcours-start').waitFor({state:'visible'});
  assert(await page.evaluate(()=>window.QPJBPrerequis?.schema==='QPJB_PREREQUIS_V1'&&window.QPJBSessionPlan?.schema==='QPJB_SESSION_PLAN_V1'&&window.QPJBSessionPlan.pedagogyReady&&window.QPJBPedagogieInitiation?.schema==='QPJB_PEDAGOGIE_V1'&&window.QPJBPedagogieIntermediaire?.schema==='QPJB_PEDAGOGIE_V1'&&window.QPJBPedagogieAvancee?.schema==='QPJB_PEDAGOGIE_V1'&&typeof window.QPJBParcours?.adaptiveDiagnostics==='function'&&window.QPJBEditorialS1?.ids?.length===10&&window.QPJBDurableIntegration?.schema==='QPJB_DURABLE_INTEGRATION_V1'));
  assert(await page.evaluate(()=>Array.isArray(window.QPJB_COHERENCE_M3?.TEXAS)&&window.QPJBCoherenceM2?.schema==='QPJB_COHERENCE_M2_V1'&&window.QPJBCoherenceM5?.schema==='QPJB_COHERENCE_M5_V1'&&window.QPJBCoherenceStudyUI?.schema==='QPJB_COHERENCE_STUDY_UI_V1'));
  await page.locator('#coherence-study summary').click();
  await page.locator('#coherence-study [data-study-list] button').first().waitFor({state:'visible'});
  await page.locator('#coherence-study [data-study-list] button').first().click();
  assert.equal(await page.locator('#coherence-study [data-study-rule] p').count(),1);
  await page.locator('#parcours-start').click();
  await page.waitForFunction(()=>document.body.classList.contains('parcours-session'));
  assert(await page.locator('#coherence-study').isHidden());
  assert.equal(await page.locator('#coherence-study [data-study-rule]').textContent(),'');
  await page.locator('#pass').click();
  await page.waitForFunction(()=>document.querySelector('#step')?.textContent.includes('2 / 10'));
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#parcours-start').click();
  await page.waitForFunction(()=>document.querySelector('#step')?.textContent.includes('2 / 10'));
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
  assert.deepEqual(after.active,before.active);assert.deepEqual(errors,[]);
  console.log('PASS M3 offline '+engine+': public builder, first-ever offline Quiz, prerequisite module cached, exact resume; refused network='+networkRequests);
  await context.close();
  // Fresh desktop browser: exact public UI path; no preseeded progress.
  offline=false;
  const clean=await browser.newContext({serviceWorkers:'allow',reducedMotion:'reduce'});
  const live=await clean.newPage(),liveErrors=[];
  live.on('pageerror',e=>liveErrors.push(e.message));
  await live.goto(url+'quizz.html',{waitUntil:'domcontentloaded'});
  await live.locator('#parcours-start').click();
  async function answerCurrent(correct){
   await live.locator('#free-answer').waitFor({state:'visible'});
   await live.locator('#free-answer').fill(correct);
   await live.locator('#free-form').evaluate(form=>form.requestSubmit());
   await live.locator('#answer-verdict').waitFor({state:'visible'});
   assert.match(await live.locator('#answer-verdict').textContent(),/Bonne réponse sans aide/);
   await live.locator('#next').click();
  }
  for(const answer of ['Passe','1SA','1♣','1SA','1♣','1♥','Passe','1♦','1♣','1♠'])await answerCurrent(answer);
  await live.locator('[data-difficulty-feedback="same"]').click();
  await live.locator('#free-answer').waitFor({state:'visible'});
  const s2=await live.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
  assert.equal(s2.completed,1);assert.equal(s2.difficultyFeedback.at(-1).choice,'same');
  assert.deepEqual(s2.active.ids,['SEF-PN26-M1-002','SEF-PN26-M1-004','SEF-Q400-A-026','SEF-EDITORIAL-S2-V2-04','SEF-022-1','SEF-028-1','SEF-016-1','SEF-EDITORIAL-S2-V2-08','SEF-V410-022','SEF-PN26-M1-005']);
  for(const answer of ['1♣','1♦','1♥'])await answerCurrent(answer);
  assert.match(await live.locator('#body .meta').textContent(),/4 points H/);
  assert.equal(await live.locator('#body .hand').getAttribute('aria-label'),'Votre main : Pique 8 7 2, Coeur 10 8 5, Carreau A 9 7 4, Trèfle 10 8 5');
  assert.match((await live.locator('#body .auc').textContent()).replace(/\s/g,''),/1♦/);
  await answerCurrent('Passe');
  assert.deepEqual(liveErrors,[]);
  console.log('PASS '+engine+': actual free-entry UI, neutral feedback, exact approved S2 Q4.');
  await clean.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1}).finally(()=>server.close());
