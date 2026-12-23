const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
(async()=>{for(const engine of process.env.PW_BROWSER?[({chromium,webkit})[process.env.PW_BROWSER]]:[chromium,webkit])for(const viewport of [{width:320,height:568},{width:375,height:667},{width:768,height:1024}]){
 const browser=await engine.launch(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE,args:engine===chromium?['--no-sandbox','--disable-dev-shm-usage']:[]}:{});try{
 const context=await browser.newContext({viewport,hasTouch:true,isMobile:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Wait for the actual interactive milestone, not an arbitrary sleep.
 await page.addInitScript(()=>{Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:'4g',saveData:false}});window.addEventListener('qpjb-splash-finished',()=>{window.__qpjbSplashEnd=performance.now()})});
 await page.goto(base);const button=page.locator('.training-button[data-training-mode="bidding"]');
 await button.waitFor();
 await page.waitForFunction(()=>window.__qpjbSplashEnd!==undefined&&document.querySelector('#splash').classList.contains('fade-out'));
 const timings=await page.evaluate(()=>{
   const ms=(s)=>parseFloat(s)*(s.endsWith('ms')?1:1000);
   const overlay=document.querySelector('#fade-overlay');
   const out=ms(getComputedStyle(overlay).transitionDuration);
   const splash=ms(getComputedStyle(document.querySelector('#splash')).transitionDuration);
   // Read the actual entering transition while preserving the original state.
   overlay.classList.add('fade-in');
   const enter=ms(getComputedStyle(overlay).transitionDuration);
   overlay.classList.remove('fade-in');
   return {startup:Math.round(window.__qpjbSplashEnd),minimum:_SPLASH_MIN,enter,out,splash};
 });
 assert(timings.minimum>=1200&&timings.minimum<=1600,'Splash retains the chosen pause');
 assert(timings.enter<=150&&timings.out<=200&&timings.splash<=900,'Animations must stay within the short transition budget');
 // The lock still rejects a duplicate action and stays active until the first swap completes.
 const lock=await page.evaluate(()=>{
  window.__qpjbSwapCount=0;
  const first=fadeSwap(()=>{window.__qpjbSwapCount++});
  const second=fadeSwap(()=>{window.__qpjbSwapCount++});
  return {first,second,busy:_viewFadeBusy};
 });
 assert.deepEqual(lock,{first:true,second:false,busy:true});
 await page.waitForFunction(()=>!_viewFadeBusy);
 assert.equal(await page.evaluate(()=>window.__qpjbSwapCount),1,'Exactly one action executed');
 // On a normal connection the single hidden iframe is ready before the first click.
 await page.waitForFunction(()=>qpjbTrainingReady&&document.getElementById('training-frame').contentWindow.trainingDataReady?.('play'),null,{timeout:30000});
 assert(await page.evaluate(()=>document.getElementById('vtraining').style.display==='none'&&!history.state?.qpjbTraining),'Background warm must not open training or change history');
 // The hidden iframe must not resurrect stale progress or amend fresh data.
 const progress='{"EN-1m-001":{"done":true,"ok":true,"attempts":2}}';
 await page.evaluate(progress=>localStorage.setItem('QPJB_TRAINING_QCM_V1',progress),progress);
 await page.waitForTimeout(80);
 await page.evaluate(()=>localStorage.setItem('QPJB_TRAINING_QCM_V1','{}'));
 await page.waitForTimeout(80);
 assert.equal(await page.evaluate(()=>localStorage.getItem('QPJB_TRAINING_QCM_V1')),'{}');
 await page.evaluate(progress=>localStorage.setItem('QPJB_TRAINING_QCM_V1',progress),progress);
 // All real lesson deals, including long suits, must fit their own rectangles.
 // Use the ordinary renderer and inventory; no fixture changes to card data.
 const boards=await page.evaluate(async()=>{
   const catalogue=await(await fetch('./catalogue.json')).json(),all=[];
   for(const session of catalogue.seances)for(const file of session.fichiers){
     const name=file.name.replace(/\.pbn$/i,'');
     const link=catalogue.playLinks[session.folder+'/'+file.name]||catalogue.playLinks[session.folder+'/'+name.split(' - ')[0].trim()]||catalogue.playLinks[file.name]||'';
     for(const board of parsePBN(await(await fetch(file.download_url)).text())){
       board._filename=name;board._playLink=link;all.push(board);
     }
   }
   document.querySelector('#vhome').style.display='none';
   document.querySelector('#vdeal').style.display='block';
   deals=all;return all.length;
 });
 assert(boards>=121,'real published lesson inventory');
 for(const size of [viewport,{width:viewport.height,height:viewport.width}]){
   await page.setViewportSize(size);
   const broken=await page.evaluate(()=>{
     const bad=[],root=document.documentElement;
     for(let i=0;i<deals.length;i++){
       idx=i;render(i);
       for(const span of document.querySelectorAll('.hand .cds')){
         const hand=span.closest('.hand').getBoundingClientRect(),box=span.getBoundingClientRect();
         const range=document.createRange();range.selectNodeContents(span);
         if(box.right>hand.right+1||[...range.getClientRects()].some(r=>r.right>hand.right+1||r.left<hand.left-1))
           bad.push([deals[i]._filename,'suit outside hand',span.textContent]);
       }
       const play=document.querySelector('.btn-play-diag'),north=document.querySelector('.hand-ns');
       if(play&&north){const p=play.getBoundingClientRect(),n=north.getBoundingClientRect();
         if(p.left<n.right-1&&p.bottom>n.top+1&&p.top<n.bottom)bad.push([deals[i]._filename,'play overlaps north']);
       }
       const title=document.querySelector('.board-num');
       if(parseFloat(getComputedStyle(title).fontSize)<12||title.scrollHeight>title.clientHeight+2)
         bad.push([deals[i]._filename,'title shrunk or clipped']);
       if(root.scrollWidth>root.clientWidth+2)bad.push([deals[i]._filename,'page overflow']);
     }
     return bad;
   });
   assert.deepEqual(broken,[],'lesson diagrams '+JSON.stringify(size));
   console.log('PASS lesson diagrams',engine.name(),size,boards);
 }
 await page.setViewportSize(viewport);
 await page.evaluate(()=>{
   deals=[];idx=0;document.querySelector('#vdeal').style.display='none';
   document.querySelector('#vhome').style.display='block';window.scrollTo(0,0);
 });
 console.log('UI timings',engine.name(),viewport,JSON.stringify(timings));
 await button.scrollIntoViewIfNeeded();
 const before=await page.evaluate(()=>window.scrollY);
 await button.click();const frame=page.frameLocator('#training-frame');
 await frame.locator('.training-overview').waitFor({timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#training-loading').hidden);
 assert.equal(await frame.locator('body').evaluate(()=>JSON.stringify(saved)),progress,'First opening reads the latest exact progress');
 assert.equal(await page.evaluate(()=>localStorage.getItem('QPJB_TRAINING_QCM_V1')),progress,'Opening cannot write a progress record');
 const activeBid=page.locator('.training-tab[data-mode="bidding"]'),activePlay=page.locator('.training-tab[data-mode="play"]');
 assert.equal(await activeBid.isEnabled(),false);assert.equal(await activePlay.isEnabled(),true);
 const historyBefore=await page.evaluate(()=>({state:history.state,length:history.length,y:scrollY}));
 await page.evaluate(()=>{document.querySelector('.training-tab[data-mode="bidding"]').click();qpjbTrainingShow('bidding')});
 assert.deepEqual(await page.evaluate(()=>({state:history.state,length:history.length,y:scrollY})),historyBefore,'Click active mode must not reload or reset');
 await activePlay.click();
 await page.waitForFunction(()=>qpjbTrainingMode==='play'&&document.querySelector('#training-loading').hidden);
 assert.equal(await activePlay.isEnabled(),false);assert.equal(await activeBid.isEnabled(),true);
 assert.match(await frame.locator('.training-overview').innerText(),/Jeu de la carte/i);
 const playHistory=await page.evaluate(()=>({state:history.state,length:history.length,y:scrollY}));
 await page.evaluate(()=>{document.querySelector('.training-tab[data-mode="play"]').click();qpjbTrainingShow('play')});
 assert.deepEqual(await page.evaluate(()=>({state:history.state,length:history.length,y:scrollY})),playHistory);
 await activeBid.click();
 await page.waitForFunction(()=>qpjbTrainingMode==='bidding'&&document.querySelector('#training-loading').hidden);
 assert.match(await frame.locator('.training-overview').innerText(),/Enchères/i);
 await page.locator('.training-return').click();await page.locator('#vhome').waitFor({state:'visible'});
 await page.waitForTimeout(900);
 assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-before)<=3,'home scroll restoration');
 await button.click();await frame.locator('.training-overview').waitFor({timeout:30000});
 for(const size of [viewport,{width:viewport.height,height:viewport.width},viewport]){
 await page.setViewportSize(size);await page.waitForTimeout(300);
 assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'training horizontal overflow '+JSON.stringify(size));
 }
 await page.locator('.training-return').click();await page.locator('#vhome').waitFor({state:'visible'});
 // Tactile clients keep the verified network warm; the hidden Quiz engine is not initialized.
 assert.equal(await page.locator('#quizz-frame').getAttribute('src'),'about:blank');
 let latestFixed=null;
 if(viewport.width===320){
   await page.waitForFunction(()=>!!navigator.serviceWorker?.controller);
   await page.evaluate(()=>qpjbQuizzWarm());
   await page.waitForFunction(()=>qpjbQuizWarmAt>0&&!qpjbQuizWarmPending);
   const other=await page.context().newPage();
   try{
     await other.goto(new URL('quizz-parcours-fixe-preview.html',base).href);
     await other.waitForFunction(()=>!!window.QPJBFixedPilot);
     if(await other.evaluate(()=>typeof navigator.locks?.request==='function')){
       await other.locator('#parcours-start').click();
       await other.locator('#pass').waitFor({state:'visible'});
       await other.locator('#pass').click();
       await other.waitForFunction(()=>QPJBFixedPilot.state().active?.answers.length===1);
       latestFixed=await other.evaluate(()=>localStorage.getItem('qpjb-preview-v55:qpjb-fixed-interface-v53'));
     }
   }finally{await other.close()}
   assert.equal(await page.locator('#quizz-frame').getAttribute('src'),'about:blank');
 }
 await page.locator('.training-button[data-training-mode="quizz"]').click();
 await page.frameLocator('#quizz-frame').locator('#qpjb-v55-free-return').waitFor({timeout:30000});
 if(latestFixed){
   const f=page.frames().find(frame=>frame.url().includes('quizz-parcours-fixe-preview.html'));
   assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),JSON.parse(latestFixed),'Quiz opens with newest progress after network warm');
   assert.equal(await page.evaluate(()=>localStorage.getItem('qpjb-preview-v55:qpjb-fixed-interface-v53')),latestFixed,'Opening did not change saved V55 progress');
 }
 assert.ok(await page.frameLocator('#quizz-frame').locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'quiz horizontal overflow');

 // A fresh start really initializes V55 during the logo, without changing
 // existing quiz progression. Promotion reuses the exact document.
 if(viewport.width===320){
   const warm=await browser.newPage({viewport,serviceWorkers:'block'});
   const release=await (await warm.request.get(new URL('site-version.json',base).href)).json();
   await warm.addInitScript(release=>{
    Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:'4g',saveData:false}});
    // Same exact published-runtime fingerprint, not a bypass of a runtime change.
    if(window===window.top){sessionStorage.setItem('qpjb-pages-runtime-v1',release.runtime);sessionStorage.setItem('qpjb-pages-runtime-expected-v1',release.runtime);}else{window.__specWrites=[];for(const method of ['setItem','removeItem','clear']){const native=Storage.prototype[method];Storage.prototype[method]=function(...args){window.__specWrites.push([method,args[0]]);return native.apply(this,args)}}}
   },release);
   try{
    await warm.goto(base);await warm.waitForFunction(()=>qpjbQuizzReady&&document.querySelector('#quizz-frame').dataset.qpjbSpeculative==='1',null,{timeout:30000});
    assert(await warm.evaluate(()=>!document.querySelector('#training-frame').dataset.started&&!history.state?.qpjbQuizz&&!Object.keys(localStorage).some(k=>k.startsWith('qpjb-preview-v55:'))));
    const q=warm.frameLocator('#quizz-frame');
    assert.deepEqual(await q.locator('html').evaluate(()=>window.__specWrites),[],'no speculative storage writes, including transient probes');
    await q.locator('html').evaluate(()=>window.__qpjbWarmInstance='proof');
    const t=Date.now();await warm.locator('.training-button[data-training-mode="quizz"]').click();await q.locator('#qpjb-v55-free-return').waitFor({state:'visible'});
    assert.equal(await q.locator('html').evaluate(()=>window.__qpjbWarmInstance),'proof','exact speculative instance is reused');
    assert(await warm.evaluate(()=>!document.querySelector('#quizz-frame').dataset.qpjbSpeculative&&document.querySelector('#quizz-loading').hidden));
    console.log('QUIZ_WARM_REUSED_MS',Date.now()-t);
   }finally{await warm.close()}
   const migration=await browser.newPage({viewport,serviceWorkers:'block'});
   const key='qpjb-preview-v55:qpjb-sef-entrainement-v25',legacy=JSON.stringify({'SEF-V49-016':{seen:true,ok:true,attempts:1}});
   await migration.addInitScript(({key,legacy,release})=>{
     Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:'4g',saveData:false}});
     if(window===window.top){localStorage.setItem(key,legacy);sessionStorage.setItem('qpjb-pages-runtime-v1',release.runtime);sessionStorage.setItem('qpjb-pages-runtime-expected-v1',release.runtime);}
   },{key,legacy,release});
   try{
    await migration.goto(base);await migration.waitForFunction(()=>qpjbQuizzReady&&document.querySelector('#quizz-frame').dataset.qpjbSpeculative==='1',null,{timeout:30000});
    assert.equal(await migration.evaluate(k=>localStorage.getItem(k),key),legacy,'speculative boot must not archive or mutate old saved responses');
    const q=migration.frameLocator('#quizz-frame');await q.locator('html').evaluate(()=>window.__qpjbWarmInstance='discard');
    await migration.locator('.training-button[data-training-mode="quizz"]').click();await q.locator('#qpjb-v55-free-return').waitFor({state:'visible'});
    assert.equal(await q.locator('html').evaluate(()=>window.__qpjbWarmInstance),undefined,'pending migration requires normal fresh load');
    const after=JSON.parse(await migration.evaluate(k=>localStorage.getItem(k),key));
    assert.equal(after['SEF-V49-016'].pedagogicalRevision,'SEF-2026-11-01-stayman-6H');
    assert.deepEqual(after['SEF-V49-016'].archivedPreRevision,JSON.parse(legacy)['SEF-V49-016']);
   }finally{await migration.close()}
   const stale=await browser.newPage({viewport,serviceWorkers:'block'});
   await stale.addInitScript(release=>{if(window===window.top){sessionStorage.setItem('qpjb-pages-runtime-v1',release.runtime);sessionStorage.setItem('qpjb-pages-runtime-expected-v1',release.runtime)}},release);
   try{
    await stale.goto(base);await stale.waitForFunction(()=>qpjbQuizzReady&&document.querySelector('#quizz-frame').dataset.qpjbSpeculative==='1',null,{timeout:30000});
    await stale.evaluate(()=>{sessionStorage.setItem('qpjb-pages-runtime-expected-v1','a'.repeat(64));window.dispatchEvent(new Event('qpjb-runtime-expected'))});
    assert.equal(await stale.locator('#quizz-frame').getAttribute('src'),'about:blank','new runtime expectation invalidates speculative document');
   }finally{await stale.close()}
 }

 // Cold transition from V55 to the free quiz: its HTML can paint long before
 // the data and click handlers are ready. Keep the existing loader above it.
 if(viewport.width===320){
  const cold=await browser.newPage({viewport,hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const coldErrors=[];cold.on('pageerror',e=>coldErrors.push(e.message));
  try{
   await cold.addInitScript(()=>Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:'2g',saveData:true}}));
   await cold.goto(base);await cold.waitForFunction(()=>document.querySelector('#splash').classList.contains('fade-out'));
   assert(await cold.evaluate(()=>!qpjbTrainingCanWarm()&&qpjbQuizWarmAt===0&&document.querySelector('#quizz-frame').getAttribute('src')==='about:blank'));
   await cold.locator('.training-button[data-training-mode="quizz"]').click();
   const q=cold.frameLocator('#quizz-frame'),free=q.locator('#qpjb-v55-free-return');
   await free.waitFor({timeout:30000});
   let release,entered=false;const gate=new Promise(resolve=>release=resolve);
   await cold.route(url=>url.pathname.endsWith('/quizz.html')&&url.searchParams.get('embedded')==='1',async route=>{
    entered=true;await gate;await route.continue();
   });
   const click=free.click({noWaitAfter:true});
   try{
    await cold.waitForFunction(()=>qpjbQuizzRoute==='free'&&!qpjbQuizzReady&&!document.querySelector('#quizz-loading').hidden);
    assert.match(await cold.locator('#quizz-loading-text').textContent(),/Chargement du Quizz/);
   }finally{release()}
   await click;
   await cold.waitForFunction(()=>qpjbQuizzReady&&document.querySelector('#quizz-loading').hidden);
   assert(entered,'cold free route was really requested');
   await q.locator('#new').waitFor({state:'visible'});
   const freeFrame=cold.frames().find(f=>f.url().includes('/quizz.html'));
   assert(await freeFrame.locator('#topic option').count()>20,'all themes loaded before first possible click');
   await q.locator('#new').click();
   await freeFrame.waitForFunction(()=>document.body.classList.contains('session-mode'));
   await q.locator('#back-home').click();
   await freeFrame.waitForFunction(()=>!document.body.classList.contains('session-mode'));
   await cold.evaluate(()=>qpjbQuizzLoad(true));
   await cold.waitForFunction(()=>qpjbQuizzReady&&document.querySelector('#quizz-loading').hidden);
   const retryUrl=new URL(await cold.locator('#quizz-frame').getAttribute('src'));
   assert(retryUrl.pathname.endsWith('/quizz.html')&&retryUrl.searchParams.has('retry'),'retry must remain on free route');
   await q.locator('#qpjb-fixed-start').click();
   await cold.waitForFunction(()=>qpjbQuizzRoute==='fixed'&&qpjbQuizzReady&&document.querySelector('#quizz-loading').hidden);
   await q.locator('#qpjb-v55-free-return').waitFor();
   // An interrupted cross-document announcement must not leave the retry
   // route pointing to the wrong quiz after the destination actually loads.
   await q.locator('#qpjb-v55-free-return').click();
   await cold.waitForFunction(()=>qpjbQuizzRoute==='free'&&qpjbQuizzReady&&document.querySelector('#quizz-loading').hidden);
   await cold.evaluate(()=>{
     window.__qpjbDropDeparture=e=>{
       if(e.source===document.querySelector('#quizz-frame').contentWindow&&e.data?.type==='qpjb-quizz-loading-fixed')e.stopImmediatePropagation();
     };
     window.addEventListener('message',window.__qpjbDropDeparture,true);
   });
   await q.locator('#qpjb-fixed-start').click();
   await cold.waitForFunction(()=>qpjbQuizzRoute==='fixed'&&qpjbQuizzReady&&document.querySelector('#quizz-loading').hidden);
   await q.locator('#qpjb-v55-free-return').waitFor();
   await cold.evaluate(()=>{
     window.removeEventListener('message',window.__qpjbDropDeparture,true);
     // Simulate an announcement delivered late after the real document loaded.
     dispatchEvent(new MessageEvent('message',{source:document.querySelector('#quizz-frame').contentWindow,origin:location.origin,data:{type:'qpjb-quizz-loading-fixed'}}));
   });
   assert(await cold.evaluate(()=>qpjbQuizzRoute==='fixed'&&qpjbQuizzReady&&document.querySelector('#quizz-loading').hidden));
   assert.deepEqual(coldErrors,[]);console.log('PASS cold free quiz route, retry and return '+engine.name());
  }finally{await cold.close()}
 }
 assert.deepEqual(errors,[]);console.log(engine.name(),viewport,'PASS');
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
