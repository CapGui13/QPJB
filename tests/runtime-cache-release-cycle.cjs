'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const type=process.env.PW_BROWSER||'chromium';
// Usage: PW_BROWSER=webkit node tests/runtime-cache-release-cycle.cjs <A archive> <B archive> [--legacy-forward] [--fast]
// Both directories must be complete, independently built/saved public archives.
// --legacy-forward verifies migration from the old cache scheme, without pretending
// a rollback to known-buggy code is safe. --fast only advances the page's polling
// clock; the service workers, HTTP responses, resource bytes and caches remain real.
assert(process.argv[2]&&process.argv[3],'Two public archives required');
const roots={A:path.resolve(process.argv[2]),B:path.resolve(process.argv[3])};
const fast=process.argv.includes('--fast'),legacyForward=process.argv.includes('--legacy-forward');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const releases=Object.fromEntries(Object.entries(roots).map(([v,r])=>[v,JSON.parse(fs.readFileSync(path.join(r,'site-version.json')))]));
const revisions=Object.fromEntries(Object.entries(releases).map(([v,r])=>[v,r.revision]));
assert.notEqual(revisions.A,revisions.B,'distinct releases required');
const appVersions=Object.fromEntries(Object.entries(roots).map(([v,r])=>[v,sha(path.join(r,'entrainement/training-app.js'))]));
const bootstrapVersions=Object.fromEntries(Object.entries(roots).map(([v,r])=>[v,sha(path.join(r,'entrainement/training-data-bootstrap.js'))]));
const oldUnified=fs.readFileSync(path.join(roots.A,'entrainement/training-app.js'),'utf8').includes('bidding-unified');
const projection=sha(path.join(roots.B,'entrainement/training-bidding-presentation.js'));
let active='A',requests=[],navs=0;
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://localhost'),route=decodeURIComponent(u.pathname);if(!route.startsWith('/QPJB/'))throw Error('outside');
 const v=active,root=roots[v];let f=path.resolve(root,route.slice(6));if(f!==root&&!f.startsWith(root+path.sep))throw Error('escape');if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 const bytes=fs.readFileSync(f),etag='"'+crypto.createHash('sha256').update(bytes).digest('hex')+'"';requests.push({v,path:route,at:Date.now(),conditional:req.headers['if-none-match']===etag});
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('etag',etag);
 res.setHeader('cache-control',/\/(?:site-version\.json|service-worker\.js)$/.test(route)?'no-cache':'public, max-age=600');
 if(req.headers['if-none-match']===etag){res.writeHead(304);res.end()}else{res.writeHead(200);res.end(bytes)}
}catch(e){requests.push({v:active,path:req.url,missing:true,at:Date.now()});res.writeHead(404);res.end()}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitRequest(v,after){const deadline=Date.now()+10000;while(Date.now()<deadline){if(requests.some(r=>r.v===v&&r.path==='/QPJB/site-version.json'&&r.at>=after))return;await sleep(100)}throw Error('No version request for '+v)}
(async()=>{let b;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/QPJB/';
 b=await ({chromium,webkit})[type].launch({headless:true,...(type==='chromium'?{...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{}),args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 const c=await b.newContext({...devices['iPhone 12'],viewport:{width:390,height:844},locale:'fr-FR',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE_ERROR',e.message));
 p.on('framenavigated',f=>{if(f===p.mainFrame())navs++});
 if(fast)await p.addInitScript(()=>{const original=Date.now.bind(Date);window.auditOffset=0;Date.now=()=>original()+window.auditOffset});
 const epoch=()=>p.evaluate(()=>sessionStorage.getItem('qpjb-pages-release-v2'));
 const trainingRecord=()=>p.evaluate(()=>localStorage.getItem('QPJB_TRAINING_QCM_V1'));
 const cacheHash=key=>p.evaluate(async k=>{for(const n of await caches.keys()){const r=await(await caches.open(n)).match(k);if(r){const digest=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')}}return null},key);
 const warm=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error('Warm timeout')),90000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data.ok)};navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2])}));
 const checkReady=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error('Check timeout')),10000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data.ok)};navigator.serviceWorker.controller.postMessage({type:'QPJB_CHECK_OFFLINE'},[channel.port2])}));
 const openBid=async target=>{await p.locator('.training-button[data-training-mode="bidding"]').click();await p.frameLocator('#training-frame').locator('.training-overview').waitFor({timeout:30000});const f=p.frames().find(x=>x.url().includes('qp-training-corrige.html'));await f.evaluate(()=>topic('all'));await f.locator('button.item[onclick="item(\''+target+'\')"]').click();await f.waitForFunction(x=>id===x,target);return f};
 const backHome=async()=>{await p.goBack();await p.locator('.training-button[data-training-mode="bidding"]').waitFor({timeout:30000})};
 const waitAuto=async v=>{await p.getByText('Exercices et documents disponibles hors ligne.').waitFor({state:'attached',timeout:120000});await p.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration('/QPJB/');return !r.installing&&!r.waiting&&r.active?.state==='activated'},{},{timeout:20000});const until=Date.now()+40000;while(Date.now()<until){if(await cacheHash('/QPJB/entrainement/training-app.js?v=20261219-integrated')===appVersions[v]&&await cacheHash('/QPJB/entrainement/training-data-bootstrap.js?v=20261219-integrated')===bootstrapVersions[v]&&(v!=='B'||await cacheHash('/QPJB/entrainement/training-bidding-presentation.js?v=20261222-bidding')===projection)){assert(await checkReady());if(releases[v].runtime){const keys=await p.evaluate(()=>caches.keys());assert.deepEqual(keys.filter(n=>n.startsWith('qpjb-v')),['qpjb-v133-runtime-'+releases[v].runtime],'old runtime cache must be removed after activation');assert(keys.includes('qpjb-media-v1'),'media cache preserved');}return}await sleep(250)}console.log('CACHE_DIAGNOSTIC',type,v,{app:await cacheHash('/QPJB/entrainement/training-app.js?v=20261219-integrated'),bootstrap:await cacheHash('/QPJB/entrainement/training-data-bootstrap.js?v=20261219-integrated'),projection:await cacheHash('/QPJB/entrainement/training-bidding-presentation.js?v=20261222-bidding'),expectedApp:appVersions[v],expectedBootstrap:bootstrapVersions[v],expectedProjection:projection,keys:await p.evaluate(()=>caches.keys()),ready:await checkReady(),requests:requests.filter(r=>r.v===v&&/training-app|training-data-bootstrap|training-bidding-presentation|service-worker/.test(r.path))});throw Error('Automatic prefetch cache not updated '+v)};
 const assertCache=async v=>{assert.equal(await cacheHash('/QPJB/entrainement/training-app.js?v=20261219-integrated'),appVersions[v],'exact cached app '+v);assert.equal(await cacheHash('/QPJB/entrainement/training-data-bootstrap.js?v=20261219-integrated'),bootstrapVersions[v],'exact cached bootstrap '+v);if(v==='B')assert.equal(await cacheHash('/QPJB/entrainement/training-bidding-presentation.js?v=20261222-bidding'),projection,'new projection cached without opening');};
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>navigator.serviceWorker.controller);await p.waitForFunction(v=>sessionStorage.getItem('qpjb-pages-release-v2')===v,revisions.A);await waitAuto('A');await assertCache('A');console.log('Initial runtime ready',type,revisions.A);
 let f=await openBid('EN-1m-001');await f.locator('.choices>.choice').filter({hasText:'1♥'}).click();await f.waitForFunction(()=>visibleAnswer(id)?.done===true);const initialTraining=await trainingRecord();assert(JSON.parse(initialTraining)['EN-1m-001'].ok);
 // Exit via the app's quit action, not an external reload.
 await f.evaluate(()=>quitTraining());await p.locator('.training-button[data-training-mode="quizz"]').waitFor();
 await p.locator('.training-button[data-training-mode="quizz"]').click();let q=p.frameLocator('#quizz-frame');await q.locator('#parcours-start').waitFor({timeout:30000});let qf=await(await p.locator('#quizz-frame').elementHandle()).contentFrame();assert(await qf.evaluate(()=>typeof navigator.locks?.request==='function'),'Real Web Locks required');
 await q.locator('#parcours-start').click();await q.locator('#show-choices').waitFor({timeout:30000});await q.locator('#show-choices').click();await q.locator('#answers button').first().waitFor();await q.locator('#answers button').first().click();await q.locator('#answer-feedback').waitFor();
 const v55=await qf.evaluate(()=>QPJBFixedPilot.state());const oldNavs=navs;const lastVersionA=Math.max(...requests.filter(r=>r.path==='/QPJB/site-version.json').map(r=>r.at));
 const flippedB=Date.now();active='B'; // real distinct archive, no substitution of individual resources.
 if(fast)await p.evaluate(()=>{window.auditOffset=181000});else await sleep(Math.max(0,lastVersionA+61000-Date.now()));const started=Date.now();await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitRequest('B',flippedB);await sleep(750);
 assert.equal(navs,oldNavs,'No automatic reload in active V55 during A→B');assert.equal(await epoch(),revisions.A);assert.deepEqual(await qf.evaluate(()=>QPJBFixedPilot.state()),v55);
 await q.locator('#back-home').click();await p.waitForFunction(v=>sessionStorage.getItem('qpjb-pages-release-v2')===v,revisions.B,{timeout:30000});
 await p.waitForFunction(n=>performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:30000});await p.waitForFunction(()=>navigator.serviceWorker.controller,{timeout:30000});
 await q.locator('#parcours-start').waitFor({timeout:40000});qf=await(await p.locator('#quizz-frame').elementHandle()).contentFrame();
 // The newly adopted runtime must use a distinct iframe URL, so an old HTTP
 // cache entry cannot pair A HTML/SRI with B's engine after reload.
 if(releases.B.runtime)assert.equal(new URL(qf.url()).searchParams.get('runtime'),releases.B.runtime,'iframe URL pinned to adopted B runtime');
 const fixedEngine=await qf.evaluate(()=>document.querySelector('script[src*="qpjb-fixed-engine-v55.js"]')?.integrity);
 const expectedEngine='sha256-'+crypto.createHash('sha256').update(fs.readFileSync(path.join(roots.B,'qpjb-fixed-engine-v55.js'))).digest('base64');
 assert.equal(fixedEngine,expectedEngine,'B iframe references the actual B engine SRI');
 assert.deepEqual(await qf.evaluate(()=>QPJBFixedPilot.state()),v55);assert.equal(await trainingRecord(),initialTraining);
 // Before opening the first B bidding exercise, verify the newly added projection
 // is in the actual worker cache and both shell code files belong to B.
 console.log('Adoption safe',type,await epoch(), 'navs',navs);await waitAuto('B');await assertCache('B');
 console.log('PASS',type,'A→B no interrupted V55; synthetic progression and new offline projection intact');
 await p.evaluate(()=>qpjbQuizzExit());await p.locator('.training-button[data-training-mode="bidding"]').waitFor({timeout:30000});
 await c.setOffline(true);f=await openBid('EN-BH-078-02');if(releases.B.runtime)assert.equal(new URL(f.url()).searchParams.get('runtime'),releases.B.runtime,'Training iframe URL pinned to adopted B runtime');assert.equal(await f.locator('.bidding-unified').count(),1);await f.locator('.choices>.choice').filter({hasText:'4♥'}).click();await f.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback h3')?.textContent==='✓ Bonne réponse');const updatedTraining=await trainingRecord();assert(JSON.parse(updatedTraining)['EN-BH-078-02'].ok);
 if(legacyForward){console.log('PASS',type,'Installed legacy A migrates to corrected B, offline bidding answer persisted');await c.close();return;}
 // Revert the served archive during an active B training quiz.
 const lastVersionB=Math.max(...requests.filter(r=>r.path==='/QPJB/site-version.json').map(r=>r.at)),beforeRollbackNavs=navs;
 const flippedA=Date.now();active='A';await c.setOffline(false);if(fast)await p.evaluate(()=>{window.auditOffset=181000});else await sleep(Math.max(0,lastVersionB+61000-Date.now()));const startedBack=Date.now();await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await waitRequest('A',flippedA);await sleep(750);
 assert.equal(navs,beforeRollbackNavs,'No automatic reload in active Training during B→A');assert.equal(await epoch(),revisions.B);assert.equal(await trainingRecord(),updatedTraining);
 await f.locator('.qpjb-quiz-nav .back').click();await p.waitForFunction(v=>sessionStorage.getItem('qpjb-pages-release-v2')===v,revisions.A,{timeout:30000});await p.waitForFunction(()=>navigator.serviceWorker.controller,{timeout:30000});
 await waitAuto('A');await assertCache('A');assert.equal(await trainingRecord(),updatedTraining);
 // Reopen the real restored list in A while offline. No B renderer may survive.
 await c.setOffline(true);const af=p.frames().find(x=>x.url().includes('qp-training-corrige.html'));await af.locator('.item').first().waitFor();await af.locator('button.item[onclick="item(\'EN-1m-002\')"]').click();await af.waitForFunction(()=>id==='EN-1m-002');assert.equal(await af.locator('.bidding-unified').count(),oldUnified?1:0);assert.equal(await af.locator('.qpjb-bid-quiz').count(),1);
 console.log('PASS',type,'B→A no interrupted Training, exact cached A renderer, historical answers preserved offline');
 console.log('CACHE_KEYS',type,await p.evaluate(()=>caches.keys()));console.log('Unused B projection retained after rollback?',!!(await cacheHash('/QPJB/entrainement/training-bidding-presentation.js?v=20261222-bidding')));
 await c.close();
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
