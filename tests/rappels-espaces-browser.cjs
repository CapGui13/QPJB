'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]||'_public_site'),engine=process.env.PW_BROWSER||'chromium',read=p=>fs.readFileSync(path.join(root,p),'utf8'),html=read('quizz.html');
const timeAt=s=>Date.UTC(2026,10,28,12)+(s-1)*86400000;
let now=timeAt(1);
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
const scope={Date:Clock};scope.window=scope;scope.self=scope;scope.globalThis=scope;vm.createContext(scope);
for(const m of html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g))if(m[1]!=='quizz-coherence-study-ui.js')vm.runInContext(read(m[1]),scope,{filename:m[1]});
vm.runInContext(html.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/)[0],scope);
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const api=scope.QPJBParcours,ex=scope.QPJBEditorialS1.prepare(raw,scope.QPJBPrerequis),meta=scope.QPJBPrerequis.byId,options=scope.coherenceOptions(),byId=new Map(ex.map(q=>[q.id,q]));
const pilot=scope.QPJBOptionalRecallPilot,expected={};
let state=api.empty(),active20=null,complete10=null,complete20=null,complete30=null;
for(let s=1;s<=30;s++){
 now=timeAt(s);
 const deck=api.start(state,ex,options);assert.equal(deck.length,10);
 for(let i=0;i<deck.length;i++)assert(api.record(state,deck[i],'correct',i,deck[i].answer,false,false,null));
 if(s===20){api.move(state,9);active20=JSON.stringify(state);}
 assert(api.finish(state,ex));assert(api.adjustDifficulty(state,'same'));state=api.load(JSON.stringify(state));
 if([10,20,30].includes(s)){expected[s]=Array.from(pilot.plan(state,pilot.empty('test'),ex,meta,api));if(s===10)complete10=JSON.stringify(state);else if(s===20)complete20=JSON.stringify(state);else complete30=JSON.stringify(state);}
}
// Phase 4 parfait/47 has no eligible offer at S10, then four at S20 and S30.
assert.equal(expected[10].length,0,'S10 must not invent an eligible recall');
assert.equal(expected[20].length,4,'S20 reference fixture');
assert(expected[30].length>=2,'S30 reference fixture');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),prefix='/QPJB/';if(!u.pathname.startsWith(prefix)){res.writeHead(404);return res.end();}
 let p=path.resolve(root,decodeURIComponent(u.pathname.slice(prefix.length)));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');res.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch(e){res.writeHead(404);res.end();}
});
const G='qpjb-sef-parcours-01',K='qpjb-sef-rappels-pilote-01';
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/QPJB/',browser=await ({chromium,webkit})[engine].launch({headless:true,args:engine==='chromium'?['--no-sandbox']:[]});
 try{
  const context=await browser.newContext(engine==='webkit'?{...devices['iPhone 12'],serviceWorkers:'allow',acceptDownloads:true}:{serviceWorkers:'allow',acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const get=key=>page.evaluate(k=>localStorage.getItem(k),key),put=(key,value)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,value]),saved=async()=>JSON.parse(await get(K));
  const home=page.locator('#optional-recall-home'),summary=page.locator('#optional-recall-summary');
  const recall=(host,action)=>host.locator('[data-recall="'+action+'"]');
  await page.clock.setFixedTime(new Date(timeAt(10)));
  await page.goto(url+'quizz.html?rappels-pilote=1');await page.locator('#parcours-start').waitFor();
  await put(G,complete10);await page.reload();await page.locator('#parcours-start').waitFor();assert.equal(await home.isVisible(),false,'No offer at an ineligible slot');assert.equal(await get(K),null);
  await page.clock.setFixedTime(new Date(timeAt(20)));
  await put(G,complete20);await page.goto(url+'quizz.html');await page.locator('#parcours-start').waitFor();assert.equal(await home.isVisible(),false,'Pilot must be disabled by default at an eligible slot');assert.equal(await get(K),null);
  await page.evaluate(async()=>{await navigator.serviceWorker.register('/QPJB/service-worker.js');await navigator.serviceWorker.ready;});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const warm=await page.evaluate(()=>new Promise(resolve=>{const c=new MessageChannel();c.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[c.port2]);}));
  assert.equal(warm.ok,true);
  await put(G,active20);await page.goto(url+'quizz.html?rappels-pilote=1');
  await page.locator('#parcours-start').click();await page.locator('#next').waitFor();await page.locator('#next').click();
  await recall(summary,'begin').waitFor();const before=await get(G);assert.equal(JSON.parse(before).completed,20);
  await recall(summary,'begin').click();
  let s=await saved();assert.equal(s.active.session,20);assert.deepEqual(s.active.ids,expected[20]);assert.equal(await get(G),before);
  // One free answer and a reload, then resume the feedback in the home panel.
  const first=byId.get(s.active.ids[0]);await summary.locator('[data-recall-input]').fill(first.answer);await summary.locator('[data-recall-form] button').click();
  await recall(summary,'next').waitFor();assert.equal((await saved()).active.answers[0].result,'correct');assert.equal((await saved()).active.answers[0].assisted,false);
  await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});
  await recall(home,'next').waitFor();assert.equal(await get(G),before);await recall(home,'next').click();
  s=await saved();const second=byId.get(s.active.ids[1]);await recall(home,'choices').click();
  await home.locator('[data-recall-choice]').first().waitFor();
  await home.locator('[data-recall-choice]').filter({hasText:second.answer}).first().click();
  await recall(home,'next').waitFor();assert.equal((await saved()).active.answers[1].assisted,true);
  while((await saved()).active){
   await recall(home,'next').click();
   if(!(await saved()).active)break;
   await recall(home,'skip').click();await recall(home,'next').waitFor();
  }
  const done=await saved();assert.equal(done.history.length,1);assert.equal(done.history[0].status,'completed');assert.equal(done.history[0].answers.length,expected[20].length);assert.equal(await get(G),before);
  await context.setOffline(false);
  // Refusal is persisted, does not alter guided state, and is not proposed again.
  await page.clock.setFixedTime(new Date(timeAt(30)));
  now=timeAt(30);
  assert(pilot.plan(api.load(complete30),done,ex,meta,api).length>=2,'S30 remains eligible after actual S20 responses');
  await put(G,complete30);await page.reload();await recall(home,'decline').waitFor();const b30=await get(G);await recall(home,'decline').click();
  assert.equal((await saved()).history.find(h=>h.session===30).status,'declined');assert.equal(await get(G),b30);await page.reload();assert.equal(await home.isVisible(),false);
  // Incompatible save is retained, no automatic overwrite.
  const original=await get(K),incompatible=JSON.parse(original);incompatible.revision='obsolete';await put(K,JSON.stringify(incompatible));await page.reload();await home.waitFor();
  assert((await home.textContent()).includes('incompatible'));assert.equal(await get(K),JSON.stringify(incompatible));assert.equal(await get(G),b30);
  // The actual export includes optional history, and reset removes both keys.
  await put(K,original);await page.reload();await page.evaluate(()=>{const original=URL.createObjectURL;URL.createObjectURL=function(b){b.text().then(x=>window.__recallExport=JSON.parse(x));return original.call(URL,b);};});
  await page.locator('#progress-export').click();await page.waitForFunction(()=>!!window.__recallExport);
  assert.deepEqual(await page.evaluate(()=>window.__recallExport.optionalRecallPilot),JSON.parse(original));
  page.once('dialog',d=>d.accept());await page.locator('#progress-reset').click();await page.locator('#parcours-start').waitFor();
  assert.equal(await get(K),null);assert.equal(await get(G),null);
  assert.deepEqual(errors,[]);console.log('PASS '+engine+' gated pilot, summary, free answer, assisted answer, offline resume, decline, revision, export, reset, byte-identical guided state');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
