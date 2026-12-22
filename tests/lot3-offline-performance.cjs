const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8765/QPJB/';
(async()=>{
 const engine=process.env.PW_BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch();
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
   const results=[];
   for(const route of ['quizz.html','quizz-parcours-fixe-preview.html']){
    const context=await browser.newContext({viewport,serviceWorkers:'block'});
    const page=await context.newPage();
    const start=Date.now();
    await page.goto(new URL(route+'?embedded=1',base).href);
    if(route==='quizz.html'){
     await page.locator('#qpjb-fixed-start').waitFor({state:'visible'});
     await page.locator('#qpjb-fixed-start').click();
    }
    await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'),null,{timeout:30000});
    const bytes=await page.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,e)=>n+(e.transferSize||0),0));
    results.push({route,wallMs:Date.now()-start,finalDocumentTransferBytes:bytes});
    await context.close();
   }
   console.log(JSON.stringify({browser:engine.name(),viewport,results}));
  }
  const context=await browser.newContext({viewport:{width:390,height:844}});
  const page=await context.newPage();
  await page.goto(base);
  const ready=await page.evaluate(async()=>{
   const registration=await navigator.serviceWorker.ready;
   return new Promise(resolve=>{
    const channel=new MessageChannel();
    const timeout=setTimeout(()=>resolve(false),90000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data.ok)};
    (navigator.serviceWorker.controller||registration.active).postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2]);
   });
  });
  assert.equal(ready,true,'Offline resources cached');
  // Preserve a real active V55 session across export, reload and restoration.
  await page.goto(new URL('quizz-parcours-fixe-preview.html',base).href);
  await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
  await page.locator('#parcours-start').click();
  await page.waitForFunction(()=>QPJBFixedPilot.state().active);
  // Complete an actual session through the UI before testing an active second session.
  const first=await page.evaluate(()=>QPJBFixedPilot.state());
  assert.ok(first.active.ids.length>0,'First session has cards');
  for(let i=0;i<first.active.ids.length;i++){
   const previous=await page.locator('#pass').elementHandle();
   await page.locator('#pass').click();
   await page.waitForFunction(n=>{const s=QPJBFixedPilot.state();return !s.active||s.active.answers.length===n},i+1);
   // The answer is persisted before the asynchronous fade renders the next card.
   await previous.waitForElementState('hidden');
   await previous.dispose();
  }
  await page.locator('#session-summary-title').waitFor({state:'visible'});
  const completed=await page.evaluate(()=>QPJBFixedPilot.state());
  assert.ok(completed.history.length>0&&!completed.active,'Completed session retained in history');
  await page.locator('#done-home').click();
  await page.locator('#parcours-start').click();
  await page.waitForFunction(()=>QPJBFixedPilot.state().active);
  const saved=await page.evaluate(()=>QPJBFixedPilot.state());
  assert.deepEqual(saved.history,completed.history,'Starting another session retains completed history');
  console.log('PASS completed session and active successor');
  await page.reload();
  await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
  assert.deepEqual(await page.evaluate(()=>QPJBFixedPilot.state()),saved,'Active progress survives reload');
  // Exercise the real export handler and use its downloaded bytes for restoration.
  const exported=await page.evaluate(async()=>{
   const button=document.querySelector('#progress-export');
   const original=URL.createObjectURL;
   let blob;
   URL.createObjectURL=function(value){blob=value;return original.call(URL,value)};
   try{button.click();if(!blob)throw Error('Export did not create a file');return await blob.text()}
   finally{URL.createObjectURL=original}
  });
  assert.deepEqual(JSON.parse(exported),saved,'Export contains the complete active state');
  page.on('dialog',d=>d.accept());
  await page.locator('#fixed-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{')});
  await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
  assert.deepEqual(await page.evaluate(()=>QPJBFixedPilot.state()),saved,'Invalid import preserves progress');
  await page.locator('#fixed-import-file').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(exported)});
  await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré'));
  assert.deepEqual(await page.evaluate(()=>QPJBFixedPilot.state()),saved,'Valid import restores active progress');
  console.log('PASS progress reload, invalid import and restoration');
  // Open the actual archive route and capture its native export without altering storage.
  const beforeArchive=await page.evaluate(()=>localStorage.getItem('qpjb-fixed-interface-v53'));
  await page.locator('a[href*="legacy=1"]').click();
  await page.waitForURL(/legacy=1/);
  await page.locator('#progress-export').waitFor({state:'attached'});
  const historical=await page.evaluate(async()=>{
   const original=URL.createObjectURL;let blob;
   URL.createObjectURL=function(value){blob=value;return original.call(URL,value)};
   try{document.querySelector('#progress-export').click();if(!blob)throw Error('Archive export missing');return await blob.text()}
   finally{URL.createObjectURL=original}
  });
  assert.equal(JSON.parse(historical).format,'QPJB_PROGRESS_EXPORT_1');
  await page.goto(new URL('quizz-parcours-fixe-preview.html',base).href);
  await page.waitForFunction(()=>window.QPJBFixedPilot);
  assert.equal(await page.evaluate(()=>localStorage.getItem('qpjb-fixed-interface-v53')),beforeArchive,'Archive navigation preserves V55 storage');
  await page.locator('#fixed-import-file').setInputFiles({name:'historical.json',mimeType:'application/json',buffer:Buffer.from(historical)});
  await page.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
  assert.deepEqual(await page.evaluate(()=>QPJBFixedPilot.state()),saved,'Historical import cannot overwrite active V55');
  console.log('PASS historical export and active progress protection');
  // A separate fresh profile verifies migration without touching the active profile.
  const fresh=await browser.newContext({viewport:{width:390,height:844}});
  try{
   const target=await fresh.newPage();
   target.on('dialog',d=>d.accept());
   await target.goto(new URL('quizz-parcours-fixe-preview.html',base).href);
   await target.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
   await target.locator('#fixed-import-file').setInputFiles({name:'historical.json',mimeType:'application/json',buffer:Buffer.from(historical)});
   await target.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Parcours restauré'));
   const migrated=await target.evaluate(()=>QPJBFixedPilot.state());
   assert.deepEqual(migrated.migration.source,JSON.parse(historical),'Original historical export preserved');
   await target.reload();
   await target.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
   assert.deepEqual(await target.evaluate(()=>QPJBFixedPilot.state()),migrated,'Migration persists after reload');
   console.log('PASS historical migration into fresh profile');
  }finally{await fresh.close()}
  await context.setOffline(true);
  await page.goto(new URL('quizz-parcours-fixe-preview.html?embedded=1',base).href);
  await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'),null,{timeout:30000});
  await page.locator('#qpjb-v55-free-return').click();
  await page.locator('#new').waitFor({state:'visible',timeout:30000});
  console.log('PASS offline V55 and legacy quiz');
  await context.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
