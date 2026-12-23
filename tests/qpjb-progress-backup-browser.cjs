'use strict';
// Browser roundtrip through the actual home screen; no test-only app hooks.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.env.PW_BROWSER||'chromium';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname.replace(/^\/QPJB\//,'')));
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);res.end();return;}
 try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);}
 catch(_){res.writeHead(404);res.end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(8912,'127.0.0.1',resolve));
 const browser=await ({chromium,webkit})[engine].launch({headless:true,...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{}),args:engine==='chromium'?['--no-sandbox']:[]});
 try{
   const context=await browser.newContext({...devices['iPhone 12'],acceptDownloads:true});
   const page=await context.newPage();page.on('dialog',d=>d.accept());
   await page.goto('http://127.0.0.1:8912/QPJB/quizz-parcours-fixe-preview.html',{waitUntil:'domcontentloaded'});
   await page.locator('#parcours-start').waitFor({state:'visible',timeout:30000});
   await page.locator('#parcours-start').click();
   await page.locator('#show-choices').click();
   await page.locator('#answers button:not([disabled])').first().click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qpjb-preview-v55:qpjb-fixed-interface-v53')||'null')?.active?.answers?.length===1);
   const realFixed=await page.evaluate(()=>localStorage.getItem('qpjb-preview-v55:qpjb-fixed-interface-v53'));
   assert(realFixed,'Real V55 progress must persist to localStorage');
   assert.equal(JSON.parse(realFixed).active.answers.length,1);
   await page.goto('http://127.0.0.1:8912/QPJB/',{waitUntil:'domcontentloaded'});
   await page.locator('#splash.fade-out').waitFor({state:'attached',timeout:15000});
   const sample={'QPJB_TRAINING_QCM_V1':JSON.stringify({'EN-1m-001':{done:true,ok:true,attempts:2}}),
    'qpjb-preview-v55:qpjb-fixed-interface-v53':realFixed,
    'qpjb-sef-entrainement-v22':JSON.stringify({'SEF-001-1':{seen:true,ok:true,attempts:5}}),
    'unrelated-key':'do not export'};
   await page.evaluate(sample=>{for(const [k,v] of Object.entries(sample))localStorage.setItem(k,v)},sample);
   assert.equal(await page.locator('#qpjb-backup-controls').isVisible(),false,'Backup controls are not exposed on the home screen');
   assert.equal(await page.getByRole('button',{name:'Sauvegarder / restaurer ma progression'}).count(),0,'Hidden backup is excluded from accessibility tree');
   // Re-enable presentation only in the test, then exercise the original real buttons.
   await page.locator('#qpjb-backup-controls').evaluate(el=>el.removeAttribute('data-qpjb-feature-hidden'));
   await page.getByRole('button',{name:'Sauvegarder / restaurer ma progression'}).click();
   await page.locator('#qpjb-global-backup-panel').waitFor({state:'visible'});
   const exported=page.waitForEvent('download');
   await page.locator('#qpjb-global-backup-export').click();
   const file=fs.readFileSync(await (await exported).path(),'utf8'),payload=JSON.parse(file);
   assert(payload.entries.length>=3);assert(!file.includes('unrelated-key'));assert(payload.entries.some(e=>e.key==='qpjb-preview-v55:qpjb-fixed-interface-v53'&&e.value===realFixed));
   // Interrupted restoration in another tab cannot be approved as a normal export.
   const other=await context.newPage();await other.goto('http://127.0.0.1:8912/QPJB/',{waitUntil:'domcontentloaded'});
   await other.evaluate(()=>localStorage.setItem('qpjb-progress-restore-inflight','interrupted-test'));
   await page.locator('#qpjb-global-backup-export:disabled').waitFor();
   assert.match(await page.locator('#qpjb-global-backup-status').innerText(),/interrompue/);
   let unexpectedDownloads=0;const onDownload=()=>unexpectedDownloads++;page.on('download',onDownload);
   await page.locator('#qpjb-global-backup-export').dispatchEvent('click');
   await page.waitForFunction(()=>document.querySelector('#qpjb-global-backup-status').textContent.includes('interrompue'));
   assert.equal(unexpectedDownloads,0,'No incomplete snapshot may download');
   await other.evaluate(()=>localStorage.removeItem('qpjb-progress-restore-inflight'));
   await page.locator('#qpjb-global-backup-export:not([disabled])').waitFor();
   page.off('download',onDownload);await other.close();

   await page.evaluate(()=>{localStorage.setItem('QPJB_TRAINING_QCM_V1','{}');localStorage.setItem('qpjb-sef-entrainement-01','{}');localStorage.setItem('unrelated-key','local value');});
   const input=page.locator('#qpjb-global-backup-file');
   await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
   await page.waitForFunction(()=>document.querySelector('#qpjb-global-backup-status').textContent.includes('incompatible'));
   assert(await page.locator('#qpjb-global-backup-restore').isDisabled());
   await input.setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(file)});
   await page.waitForFunction(()=>document.querySelector('#qpjb-global-backup-status').textContent.includes('1 remplacés, 1 supprimés'));
   assert(await page.locator('#qpjb-global-backup-restore').isDisabled());
   await page.locator('#qpjb-global-backup-close-tabs').check();
   const locks=await page.evaluate(()=>typeof navigator.locks?.request==='function');
   if(!locks){assert(await page.locator('#qpjb-global-backup-restore').isDisabled());console.log('PASS '+engine+' export only: Web Locks unavailable');return;}
   assert(await page.locator('#qpjb-global-backup-restore').isEnabled());
   await page.locator('#qpjb-global-backup-restore').click();
   await page.waitForFunction(()=>localStorage.getItem('qpjb-progress-restore-revision')&&localStorage.getItem('QPJB_TRAINING_QCM_V1')!=='{}');
   const actual=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),[...Object.keys(sample),'qpjb-sef-entrainement-01','qpjb-progress-restore-inflight']);
   assert.deepEqual(actual,{...sample,'unrelated-key':'local value','qpjb-sef-entrainement-01':null,'qpjb-progress-restore-inflight':null});
   console.log('PASS '+engine+' home export/import, refusal, preview and full restore');
   await context.close();
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
