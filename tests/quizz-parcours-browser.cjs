'use strict';
/* Test réel du parcours intégré, sur une page QPJB servie localement. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.env.PW_BROWSER||'chromium';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
const historical=require('./progression-guidee-historical.cjs');
const useHistorical=process.env.QPJB_HISTORICAL_BROWSER==='1'||!fs.existsSync(path.join(root,'quizz-prerequis.js'));
const server=http.createServer((req,res)=>{
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith('/QPJB/')){res.writeHead(404);res.end();return}
  let file=path.resolve(root,p.slice('/QPJB/'.length));
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
  try{
    if(useHistorical&&p==='/QPJB/quizz.html'){res.writeHead(200,{'content-type':mime['.html']});return res.end(historical.html())}
    if(useHistorical&&p==='/QPJB/quizz-parcours.js'){res.writeHead(200,{'content-type':mime['.js']});return res.end(historical.source())}
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  }catch(_){res.writeHead(404);res.end()}
});
(async()=>{
 assert.ok(['chromium','webkit'].includes(engine));
 await new Promise(resolve=>server.listen(8801,'127.0.0.1',resolve));
 const browser=await ({chromium,webkit})[engine].launch({headless:true,
   args:engine==='chromium'?['--no-sandbox']:[]});
 try{
   const context=await browser.newContext(engine==='webkit'?
     {...devices['iPhone 12'],locale:'fr-FR',reducedMotion:'reduce'}:
     {viewport:{width:1365,height:768},locale:'fr-FR',reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8801/QPJB/quizz.html',{waitUntil:'domcontentloaded'});
   await page.locator('#parcours-start').waitFor({state:'visible'});
   assert.match(await page.locator('#parcours-status').textContent(),useHistorical?/Séances terminées : 0/:/0\/65 apprentissages/);
   const dash=page.locator('#parcours-dashboard');
   assert.equal(await dash.getAttribute('open'),null,'Progress dashboard starts collapsed');
   await page.locator('#parcours-dashboard > summary').click();
   assert.ok(await page.locator('#parcours-dashboard-content').isVisible());
   await page.locator('#parcours-dashboard-themes > summary').click();
   assert.equal(await page.locator('#parcours-dashboard-themes li').count(),22);
   assert.match(await page.locator('#parcours-dashboard-themes [data-item="ouv"]').textContent(),/Disponible/);
   assert.match(await page.locator('#parcours-dashboard-themes [data-item="chelem"]').textContent(),/À découvrir/);
   await page.locator('#parcours-dashboard-axes > summary').click();
   assert.equal(await page.locator('#parcours-dashboard-axes li').count(),3);
   await page.locator('#parcours-dashboard > summary').click();
   await page.locator('#parcours-start').click();
   await page.waitForFunction(()=>document.body.classList.contains('parcours-session'));
   let state=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
   assert.equal(state.active.ids.length,10);
   const themeMap=await page.evaluate(()=>{
     const raw=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     const all=window.QPJBPilotV17?raw.map(x=>QPJBPilotV17.getCard(x.id)).filter(Boolean).concat(['SEF-EDITORIAL-S1-V15-20H','SEF-EDITORIAL-S1-V5-07','SEF-EDITORIAL-S1-V5-09'].map(id=>QPJBPilotV17.getCard(id)).filter(Boolean)):window.QPJBEditorialS1?window.QPJBEditorialS1.prepare(raw,{byId:{...window.QPJBPrerequis.byId}}):raw;
     return Object.fromEntries(all.map(x=>[x.id,x.theme]));
   });
   assert.ok(state.active.ids.every(id=>themeMap[id]==='ouv'),'First session opens only');
   const openingBids=await page.evaluate(ids=>{
     const raw=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     const all=window.QPJBPilotV17?raw.map(x=>QPJBPilotV17.getCard(x.id)).filter(Boolean).concat(['SEF-EDITORIAL-S1-V15-20H','SEF-EDITORIAL-S1-V5-07','SEF-EDITORIAL-S1-V5-09'].map(id=>QPJBPilotV17.getCard(id)).filter(Boolean)):window.QPJBEditorialS1?window.QPJBEditorialS1.prepare(raw,{byId:{...window.QPJBPrerequis.byId}}):raw;
     const byId=new Map(all.map(x=>[x.id,x.answer]));
     return ids.map(id=>byId.get(id));
   },state.active.ids);
   const bidCount=openingBids.reduce((acc,bid)=>(acc[bid]=(acc[bid]||0)+1,acc),{});
   if(useHistorical){
     assert.ok((bidCount['1♣']||0)>=2&&(bidCount['1♦']||0)>=2,'Historical minor balance');
     assert.ok(Object.entries(bidCount).every(([bid,n])=>n<=2),'Historical repeated openings');
   }else{
     assert.deepEqual(openingBids,['Passe','1SA','1♥','1♣','2SA','1♣','Passe','1♦','1♣','1♠']);
     assert.deepEqual(state.active.ids,["SEF-N023-1","SEF-Q685-B-004","SEF-Q400-A-018","SEF-N012-1","SEF-EDITORIAL-S1-V15-20H","SEF-PN26-M1-001","SEF-EDITORIAL-S1-V5-07","SEF-Q400-A-010","SEF-EDITORIAL-S1-V5-09","SEF-006-1"]);
     assert.ok(await page.evaluate(()=>window.QPJBPrerequis?.schema==='QPJB_PREREQUIS_V1'));
     assert.equal(await page.locator('#body .context-note').count(),0,'S1 V5: no redundant context');
   }
   assert.ok(await page.locator('#restart-session').isHidden(),'Classic restart must not reset a guided deck');
   for(let i=0;i<10;i++){
     if(!useHistorical)assert.equal(await page.locator('#body .context-note').count(),0,'S1 V5 context '+(i+1));
     await page.locator('#pass').click();
     if(i<9)await page.waitForFunction(index=>document.querySelector('#step')?.textContent.includes((index+2)+' / 10'),i);
     else await page.locator('[data-difficulty-feedback="same"]').waitFor({state:'visible'});
   }
   state=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
   assert.equal(state.completed,1);
   assert.equal(state.active,null);
   assert.equal(state.skills.ouv.level,1,'Skipped exercises cannot raise opening mastery');
   assert.equal(state.skills.ouv.clean,0,'Skipped exercises reset proof of mastery');
   assert.ok(Object.keys(state.micros).length>=3,'Micro-skill progress is persisted after session 1');
   assert.ok(Object.values(state.micros).every(x=>x.score<=0),
     'Skipped exercises cannot count as independent mastery');
   await page.locator('[data-difficulty-feedback="same"]').click();
   await page.waitForFunction(()=>document.body.classList.contains('parcours-session')&&
     document.querySelector('#step')?.textContent.includes('1 / 10'));
   state=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
   if(!useHistorical){
     const passes=await page.evaluate(ids=>{
       const raw=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     const all=window.QPJBPilotV17?raw.map(x=>QPJBPilotV17.getCard(x.id)).filter(Boolean).concat(['SEF-EDITORIAL-S1-V15-20H','SEF-EDITORIAL-S1-V5-07','SEF-EDITORIAL-S1-V5-09'].map(id=>QPJBPilotV17.getCard(id)).filter(Boolean)):window.QPJBEditorialS1?window.QPJBEditorialS1.prepare(raw,{byId:{...window.QPJBPrerequis.byId}}):raw;
       const byId=new Map(all.map(x=>[x.id,x]));
       return ids.flatMap((id,i)=>byId.get(id).theme==='ouv'&&byId.get(id).answer==='Passe'?[i+1]:[]);
     },state.active.ids);
     assert.ok(passes.length>=1&&passes.length<=2&&passes[0]<=4&&(passes.length===1||passes[1]<=7),'S2 early opening Passes: '+passes);
   }
   const secondTopics=state.active.ids.map(id=>themeMap[id]);
   assert.ok(secondTopics.includes('majeur')&&secondTopics.includes('mineur'),
     'Second session mixes opening responses: '+secondTopics.join(','));
   const responseOpeners=await page.evaluate(ids=>{
     const raw=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     const all=window.QPJBPilotV17?raw.map(x=>QPJBPilotV17.getCard(x.id)).filter(Boolean).concat(['SEF-EDITORIAL-S1-V15-20H','SEF-EDITORIAL-S1-V5-07','SEF-EDITORIAL-S1-V5-09'].map(id=>QPJBPilotV17.getCard(id)).filter(Boolean)):window.QPJBEditorialS1?window.QPJBEditorialS1.prepare(raw,{byId:{...window.QPJBPrerequis.byId}}):raw;
     const byId=new Map(all.map(x=>[x.id,x]));
     return ids.map(id=>byId.get(id))
       .filter(x=>x.theme==='mineur'||x.theme==='majeur')
       .map(x=>({theme:x.theme,opening:String(x.auction?.[0]||'').match(/:\s*(1[♣♦♥♠])/)?.[1]}));
   },state.active.ids);
   for(const [theme,expected] of [['mineur',['1♣','1♦']],['majeur',['1♥','1♠']]]){
     const got=responseOpeners.filter(x=>x.theme===theme).map(x=>x.opening);
     assert.ok(expected.every(x=>got.includes(x)),theme+' opening mix '+got);
   }
   await page.locator('#pass').click();
   await page.waitForFunction(()=>document.querySelector('#step')?.textContent.includes('2 / 10'));
   const pending=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
   assert.equal(pending.active.index,1);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#parcours-start').waitFor({state:'visible'});
   assert.match(await page.locator('#parcours-start').textContent(),/Reprendre/);
   await page.locator('#parcours-start').click();
   await page.waitForFunction(()=>document.querySelector('#step')?.textContent.includes('2 / 10'));
   state=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
   assert.deepEqual(state.active.ids,pending.active.ids,'Resume same guided session and deck');
   await page.locator('#back-home').click();
   await page.locator('#new').waitFor({state:'visible'});
   await page.locator('#new').click();
   await page.waitForFunction(()=>document.body.classList.contains('session-mode')&&
      !document.body.classList.contains('parcours-session'));
   state=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
   assert.deepEqual(state.active.ids,pending.active.ids,'Classic Quiz does not erase guided progress');
   if(!useHistorical){
     // Resume an actually generated pre-change save, not a fabricated selection.
     const old=historical.engine(),all=historical.catalogue().exercises,legacy=old.empty();
     const deck=old.start(legacy,all);
     old.record(legacy,deck[0],'wrong',0,null,false,false);legacy.active.index=1;
     await page.evaluate(s=>{localStorage.removeItem('qpjb-sef-parcours-v22');localStorage.setItem('qpjb-sef-parcours-01',JSON.stringify(s))},legacy);
     await page.reload({waitUntil:'domcontentloaded'});
     await page.locator('#parcours-start').click();
     await page.waitForFunction(()=>document.querySelector('#step')?.textContent.includes('2 / 10'));
     const resumed=await page.evaluate(legacy=>legacy?JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')):JSON.parse(localStorage.getItem('qpjb-sef-parcours-v22')).course,useHistorical);
     for(const key of ['ids','index','answers','selection'])assert.deepEqual(resumed.active[key],legacy.active[key],'Legacy active '+key);
     assert.deepEqual(errors,[],'No browser JS errors');
     console.log('PROGRESSION CANDIDATE BROWSER '+engine+' PASS: opening distribution, resume, classic quiz, exact legacy deck');
     await context.close();return;
   }
   // Le profil transverse est chargé sans affecter la séance interrompue.
   await page.evaluate(()=>{
     const key='qpjb-sef-parcours-01',progress=JSON.parse(localStorage.getItem(key));
     progress.axes={force:{score:-2,attempts:3,independent:0,lastSession:0,
       lastScoredSession:0,sessionBase:-1,sessionResult:'weak'}};
     localStorage.setItem(key,JSON.stringify(progress));
   });
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#parcours-status').waitFor({state:'visible'});
   assert.match(await page.locator('#parcours-status').textContent(),/Évaluation de la force/,
     'An audited weak transversal skill is visible on guided home');
   await page.locator('#parcours-dashboard > summary').click();
   await page.locator('#parcours-dashboard-axes > summary').click();
   assert.match(await page.locator('#parcours-dashboard-axes [data-item="force"]').textContent(),/À retravailler/);
   await page.locator('#parcours-dashboard-themes > summary').click();
   assert.match(await page.locator('#parcours-dashboard-themes [data-item="ouv"]').textContent(),/0 sans aide/);
   assert.match(await page.locator('#parcours-dashboard-themes [data-item="ouv"]').textContent(),/passés/);
   await page.locator('#parcours-dashboard-micros > summary').click();
   assert.equal(await page.locator('#parcours-dashboard-micros li').count(),25);
   assert.equal(await page.locator('#parcours-dashboard-content').evaluate(el=>el.scrollWidth>el.clientWidth+2),false,
     'Dashboard fits mobile and desktop viewports');
   const withAxis=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
   assert.deepEqual(withAxis.active.ids,pending.active.ids,
     'Axis status must not modify the saved active session');
   // V1.6 : l'interface ne propose une séance ciblée que sur faiblesse étayée.
   await page.evaluate(()=>{
     const learner=window.QPJBParcours.empty();
     learner.completed=5;
     learner.micros['mineur:1♣']={score:-3,attempts:4,independent:0,lastSession:4,
       lastScoredSession:4,sessionBase:-2,sessionResult:'weak'};
     localStorage.setItem('qpjb-sef-parcours-01',JSON.stringify(learner));
   });
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#parcours-consolidation').waitFor({state:'visible'});
   assert.match(await page.locator('#parcours-consolidation-note').textContent(),/Répondre à 1♣/);
   assert.match(await page.locator('#parcours-start').textContent(),/Séance 6/);
   await page.locator('#parcours-consolidation').click();
   await page.waitForFunction(()=>document.body.classList.contains('parcours-session'));
   const targeted=await page.evaluate(()=>{
     const state=JSON.parse(localStorage.getItem('qpjb-sef-parcours-01'));
     const raw=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     const all=window.QPJBEditorialS1?window.QPJBEditorialS1.prepare(raw,{byId:{...window.QPJBPrerequis.byId}}):raw;
     const byId=new Map(all.map(x=>[x.id,x]));
     return {state,keys:state.active.ids.map(id=>window.QPJBParcours.microKey(byId.get(id)))};
   });
   assert.equal(targeted.state.active.mode,'consolidation');
   assert.equal(targeted.state.active.ids.length,10);
   assert.ok(targeted.keys.every(key=>key==='mineur:1♣'));
   assert.match(await page.locator('#parcours-session-banner').textContent(),/Consolidation ciblée/);
   assert.match(await page.locator('#parcours-session-banner').textContent(),/sans validation du niveau/);
   await page.reload({waitUntil:'domcontentloaded'});
   assert.match(await page.locator('#parcours-start').textContent(),/Reprendre ma consolidation/);
   assert.ok(await page.locator('#parcours-consolidation').isHidden(),
     'A targeted session in progress must not be restarted');
   await page.locator('#parcours-start').click();
   await page.waitForFunction(()=>document.body.classList.contains('parcours-session'));
   assert.deepEqual((await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')))).active.ids,
     targeted.state.active.ids,'Targeted deck survives reload and resumes unchanged');
   for(let i=0;i<10;i++){
     await page.locator('#pass').click();
     if(i<9)await page.waitForFunction(index=>
       document.querySelector('#step')?.textContent.includes((index+2)+' / 10'),i);
     else await page.locator('#repeat').waitFor({state:'visible'});
   }
   assert.match(await page.locator('#body h2').textContent(),/Consolidation terminée/);
   const focusFinished=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
   assert.equal(focusFinished.completed,5,'Targeted session cannot unlock normal lessons');
   assert.equal(focusFinished.lastConsolidatedAt,5,'Limited to one targeted session per main-session milestone');
   assert.equal(focusFinished.micros['mineur:1♣'].score,-3,
     'A focused practice must not create mastery points');
   assert.equal(focusFinished.micros['mineur:1♣'].attempts,4,
     'A focused practice is not an additional assessed attempt');
   assert.deepEqual(focusFinished.skills,{},
     'Focused training does not change the theme difficulty');
   assert.equal(focusFinished.lastConsolidation.counts.skipped,10);
   assert.equal(focusFinished.active,null);
   await page.locator('#done-home').click();
   await page.waitForFunction(()=>!document.body.classList.contains('session-mode'));
   assert.ok(await page.locator('#parcours-consolidation').isHidden(),
     'After finishing, consolidation is held until the next normal session');
   assert.match(await page.locator('#parcours-start').textContent(),/Séance 6/);
   await page.locator('#parcours-start').click();
   await page.waitForFunction(()=>document.body.classList.contains('parcours-session'));
   assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')))).active.mode,
     undefined,'The regular session remains the normal parcours');

   // V1.7 : le catalogue peut ne proposer que cinq variantes originales.
   await page.evaluate(()=>{
     const learner=window.QPJBParcours.empty();
     learner.completed=14;
     learner.micros['intervenir:barrage']={score:-3,attempts:4,independent:0,
       lastSession:13,lastScoredSession:13,sessionBase:-2,sessionResult:'weak'};
     localStorage.setItem('qpjb-sef-parcours-01',JSON.stringify(learner));
   });
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#parcours-consolidation').waitFor({state:'visible'});
   assert.match(await page.locator('#parcours-consolidation-note').textContent(),/5 situations ciblées/);
   await page.locator('#parcours-consolidation').click();
   await page.waitForFunction(()=>document.body.classList.contains('parcours-session'));
   const shortState=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
   assert.equal(shortState.active.ids.length,5);
   assert.equal(shortState.active.mode,'consolidation');
   assert.match(await page.locator('#parcours-session-banner').textContent(),/5 situations adaptées/);
   for(let i=0;i<5;i++){
     await page.locator('#pass').click();
     if(i<4)await page.waitForFunction(index=>
       document.querySelector('#step')?.textContent.includes((index+2)+' / 5'),i);
     else await page.locator('#repeat').waitFor({state:'visible'});
   }
   const afterShort=await page.evaluate(()=>JSON.parse(localStorage.getItem('qpjb-sef-parcours-01')));
   assert.equal(afterShort.completed,14,'Short targeted practice cannot advance main itinerary');
   assert.equal(afterShort.lastConsolidatedAt,14);
   assert.equal(afterShort.micros['intervenir:barrage'].score,-3,
     'Five skipped focused QCM cannot lower mastery level');
   assert.equal(afterShort.micros['intervenir:barrage'].attempts,4,
     'The test still counts four prior assessed answers');
   assert.deepEqual(afterShort.skills,{},'No fake difficulty downgrade');
   assert.deepEqual(afterShort.lastConsolidation.counts,
     {total:5,independent:0,helped:0,wrong:0,skipped:5});
   assert.equal(afterShort.lastConsolidation.parts.length,1);
   assert.equal(afterShort.lastConsolidation.parts[0].target,'micro:intervenir:barrage');
   assert.match(await page.locator('#body .parcours-report').textContent(),
     /Bilan ciblé/);
   assert.match(await page.locator('#body .parcours-report').textContent(),
     /Intervenir sur un deux faible/);
   assert.match(await page.locator('#body .parcours-report').textContent(),
     /Il ne confirme pas/);
   await page.locator('#done-home').click();
   await page.waitForFunction(()=>!document.body.classList.contains('session-mode'));
   assert.ok(await page.locator('#parcours-consolidation-report').isVisible(),
     'Last focused result is readable on guided home');
   assert.match(await page.locator('#parcours-consolidation-report').textContent(),
     /5 question\(s\) passée\(s\)/);
   await page.reload({waitUntil:'domcontentloaded'});
   assert.ok(await page.locator('#parcours-consolidation-report').isVisible(),
     'Focused result survives reload');
   assert.ok(await page.locator('#parcours-consolidation').isHidden(),
     'No repeat consolidation at same milestone');

   // Deux cas ne suffisent pas : ne pas fabriquer huit questions de complément.
   await page.evaluate(()=>{
     const learner=window.QPJBParcours.empty();
     learner.completed=20;
     learner.micros['reveil:barrage']={score:-3,attempts:4,independent:0,
       lastSession:19,lastScoredSession:19,sessionBase:-2,sessionResult:'weak'};
     localStorage.setItem('qpjb-sef-parcours-01',JSON.stringify(learner));
   });
   await page.reload({waitUntil:'domcontentloaded'});
   assert.ok(await page.locator('#parcours-consolidation').isHidden(),
     'Insufficient original cases must not generate false consolidation');
   assert.equal(await page.evaluate(()=>{
     const s=window.QPJBParcours.load(localStorage.getItem('qpjb-sef-parcours-01'));
     const x=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     return window.QPJBParcours.consolidationPlan(s,x).reason;
   }),'pool-insufficient');

   // V1.10 : un entraînement ciblé ne doit pas rétablir par accident
   // l'étiquette « Acquis confirmés » après une erreur de séance normale.
   const badgeAudit=await page.evaluate(()=>{
     const P=window.QPJBParcours;
     const ex=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     const cards=ex.filter(x=>x.theme==='ouv')
       .filter((x,i,a)=>a.findIndex(y=>(y.caseFamily||y.id)===(x.caseFamily||x.id))===i)
       .slice(0,7);
     if(cards.length<7)throw Error('Seven independent opening situations required');
     const s=P.empty();
     for(let i=0;i<4;i++){
       s.active={ids:[cards[i].id],index:0,answers:{},createdAt:s.completed};
       P.record(s,cards[i],i<3?'correct':'wrong',0,
         i<3?cards[i].answer:null,false,false);
       P.finish(s);
     }
     const before=P.dashboard(s,ex).themes.find(t=>t.id==='ouv').status;
     const selected=cards.slice(3,7);
     s.active={ids:selected.map(x=>x.id),index:0,answers:{},
       createdAt:s.completed,mode:'consolidation'};
     selected.forEach((x,i)=>P.record(s,x,'correct',i,x.answer,false,false));
     P.finish(s);
     const after=P.dashboard(s,ex).themes.find(t=>t.id==='ouv').status;
     localStorage.setItem('qpjb-sef-parcours-01',JSON.stringify(s));
     return {before,after,last:s.entries[cards[3].id]};
   });
   assert.equal(badgeAudit.before,'consolidating');
   assert.equal(badgeAudit.after,'consolidating');
   assert.equal(badgeAudit.last.result,'correct');
   assert.equal(badgeAudit.last.assessment.result,'wrong');
   await page.reload({waitUntil:'domcontentloaded'});
   const badge=page.locator('#parcours-dashboard-content [data-item="ouv"] .parcours-dashboard-state');
   assert.equal(await badge.textContent(),'À consolider',
     'A focused correction must not restore a confirmed-acquisition badge');
   assert.equal(await page.locator('#parcours-dashboard-content > .parcours-dashboard-note').count(),0,
     'Le paragraphe technique est retiré sans supprimer le tableau');
   assert.equal(await page.evaluate(()=>{
     const P=window.QPJBParcours,ex=JSON.parse(document.querySelector('#training-data').textContent).exercises;
     return P.dashboard(P.load(localStorage.getItem('qpjb-sef-parcours-01')),ex)
       .themes.find(t=>t.id==='ouv').status;
   }),'consolidating','A browser reload must preserve the assessed error');
   
   assert.deepEqual(errors,[],'No browser JS errors');
   console.log('PARCOURS BROWSER '+engine+' PASS: varied openings incl 1♣/1♦, answers in second session, resume after reload, free Quiz preserved');
   await context.close();
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack||err);process.exitCode=1}).finally(()=>server.close());
